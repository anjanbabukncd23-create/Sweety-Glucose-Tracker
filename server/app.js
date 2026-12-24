import express from "express";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  checkDate,
  fail,
  period,
  readingInput,
  slots,
  today,
} from "./domain.js";

const digest = (value) => createHash("sha256").update(value).digest("hex");
const fields = "id, day::text AS date, slot, value";
const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.COOKIE_SECURE === "true",
  path: "/",
};

export function createApp(db, calendar = today) {
  const app = express();
  const api = express.Router();
  app.disable("x-powered-by");
  app.use("/api", api);
  api.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  api.use(express.json({ limit: "8kb" }));
  api.use((req, _res, next) => {
    req.body ??= {};
    next();
  });

  async function signIn(res, user) {
    const token = randomBytes(32).toString("hex");
    await db.query(
      "INSERT INTO sessions VALUES ($1,$2,now()+interval '7 days')",
      [digest(token), user.id],
    );
    res.cookie("sweety_session", token, { ...cookie, maxAge: 7 * 86400000 });
    return { id: user.id, name: user.name, today: calendar(), slots };
  }
  api.post("/auth/register", async (req, res) => {
    const { name, email, password } = req.body;
    if (typeof name !== "string" || !name.trim() || name.trim().length > 80)
      fail("Enter a name of 1 to 80 characters.");
    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      email.length > 254
    )
      fail("Enter a valid email address.");
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    )
      fail("Use at least 8 characters and at most 72 bytes for your password.");
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await db.query(
      "INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT (email) DO NOTHING RETURNING id,name",
      [name.trim(), email.trim().toLowerCase(), hash],
    );
    if (!rows.length) fail("An account with this email already exists.", 409);
    res.status(201).json(await signIn(res, rows[0]));
  });
  api.post("/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const { rows } = await db.query(
      "SELECT id,name,password_hash FROM users WHERE email=$1",
      [
        String(email || "")
          .trim()
          .toLowerCase(),
      ],
    );
    if (
      !rows[0] ||
      typeof password !== "string" ||
      Buffer.byteLength(password) > 72 ||
      !(await bcrypt.compare(password, rows[0].password_hash))
    )
      fail("Email or password is incorrect.", 401);
    res.json(await signIn(res, rows[0]));
  });
  api.use(async (req, _res, next) => {
    const token = (req.headers.cookie || "").match(
      /(?:^|;\s*)sweety_session=([0-9a-f]{64})(?:;|$)/,
    )?.[1];
    if (!token) fail("Please sign in.", 401);
    req.tokenHash = digest(token);
    const { rows } = await db.query(
      "SELECT u.id,u.name FROM users u JOIN sessions s ON u.id=s.user_id WHERE token_hash=$1 AND expires_at>now()",
      [req.tokenHash],
    );
    if (!rows.length) fail("Please sign in again.", 401);
    req.patient = rows[0];
    next();
  });
  api.get("/me", (req, res) =>
    res.json({ ...req.patient, today: calendar(), slots }),
  );
  api.post("/auth/logout", async (req, res) => {
    await db.query("DELETE FROM sessions WHERE token_hash=$1", [req.tokenHash]);
    res.clearCookie("sweety_session", cookie).sendStatus(204);
  });
  api.get("/readings", async (req, res) => {
    const { rows } = await db.query(
      "SELECT " +
        fields +
        " FROM readings WHERE user_id=$1 ORDER BY day DESC,slot",
      [req.patient.id],
    );
    res.json(rows);
  });
  function idOf(req) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2147483647)
      fail("Reading not found.", 404);
    return id;
  }
  async function save(req, res) {
    const [day, slot, value] = readingInput(req.body, calendar());
    const user = req.patient.id;
    const id = req.method === "PUT" ? idOf(req) : null;
    try {
      const result =
        id === null
          ? await db.query(
              "INSERT INTO readings(user_id,day,slot,value) VALUES ($1,$2,$3,$4) RETURNING " +
                fields,
              [user, day, slot, value],
            )
          : await db.query(
              "UPDATE readings SET day=$2,slot=$3,value=$4 WHERE user_id=$1 AND id=$5 RETURNING " +
                fields,
              [user, day, slot, value, id],
            );
      if (!result.rowCount) fail("Reading not found.", 404);
      res.status(id === null ? 201 : 200).json(result.rows[0]);
    } catch (error) {
      if (error.code !== "23505") throw error;
      const { rows } = await db.query(
        "SELECT count(*)::int AS n FROM readings WHERE user_id=$1 AND day=$2 AND id<>$3",
        [user, day, id ?? 0],
      );
      if (rows[0].n === 4) fail("You can add only 4 readings per day.", 409);
      fail(
        "You already have a reading for " + slots[slot] + " on this date.",
        409,
      );
    }
  }
  api.post("/readings", save);
  api.put("/readings/:id", save);
  api.delete("/readings/:id", async (req, res) => {
    const result = await db.query(
      "DELETE FROM readings WHERE user_id=$1 AND id=$2",
      [req.patient.id, idOf(req)],
    );
    if (!result.rowCount) fail("Reading not found.", 404);
    res.sendStatus(204);
  });
  api.get("/reports/:type", async (req, res) => {
    const date = req.query.date;
    checkDate(date, calendar());
    const [start, end] = period(req.params.type, date);
    const { rows } = await db.query(
      "SELECT " +
        fields +
        " FROM readings WHERE user_id=$1 AND day BETWEEN $2 AND $3 ORDER BY day,slot",
      [req.patient.id, start, end],
    );
    const values = rows.map((r) => r.value);
    res.json({
      start,
      end,
      count: rows.length,
      highest: rows.length ? Math.max(...values) : null,
      lowest: rows.length ? Math.min(...values) : null,
      average: rows.length
        ? Number((values.reduce((a, b) => a + b, 0) / rows.length).toFixed(1))
        : null,
      readings: rows,
    });
  });
  api.use((_req, _res) => fail("Endpoint not found.", 404));
  app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err.message);
    res
      .status(status)
      .json({
        error:
          status >= 500
            ? "Something went wrong. Please try again."
            : err.message,
      });
  });
  return app;
}
