import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../server/app.js";
import { period } from "../server/domain.js";

let pg, server, base, alice, bob;
async function request(path, method = "GET", cookie, body) {
  const headers = { "Content-Type": "application/json" };
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(base + path, {
    method,
    headers,
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    cookie: response.headers.get("set-cookie")?.split(";")[0],
    data: response.status === 204 ? null : await response.json(),
  };
}
const account = (name) => ({
  name,
  email: name + "@example.test",
  password: "test-password",
});
const reading = (date, slot, value) => ({ date, slot, value });
before(async () => {
  pg = new PGlite();
  await pg.exec(
    await readFile(new URL("../server/schema.sql", import.meta.url), "utf8"),
  );
  const db = {
    async query(sql, params) {
      const r = await pg.query(sql, params);
      return { ...r, rowCount: r.affectedRows };
    },
  };
  server = createApp(db, () => "2026-10-15").listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = "http://127.0.0.1:" + server.address().port + "/api";
  alice = (await request("/auth/register", "POST", null, account("Alice")))
    .cookie;
  bob = (await request("/auth/register", "POST", null, account("Bob"))).cookie;
});
after(async () => {
  await new Promise((r) => server.close(r));
  await pg.close();
});
test("registration, password verification and session revocation", async () => {
  assert.equal((await request("/me")).status, 401);
  assert.equal(
    (await request("/auth/register", "POST", null, account("Alice"))).status,
    409,
  );
  const { rows } = await pg.query("SELECT password_hash FROM users LIMIT 1");
  assert.match(rows[0].password_hash, /^\$2[aby]\$/);
  assert.equal(
    (
      await request("/auth/login", "POST", null, {
        ...account("Alice"),
        password: "wrong",
      })
    ).status,
    401,
  );
  const login = await request("/auth/login", "POST", null, account("Alice"));
  assert.equal(login.data.name, "Alice");
  assert.equal(
    (await request("/auth/logout", "POST", login.cookie)).status,
    204,
  );
  assert.equal((await request("/me", "GET", login.cookie)).status, 401);
});
test("invalid dates, slots, missing values, fractions and out-of-range numbers", async () => {
  const valid = reading("2026-10-12", 0, 100);
  for (const invalid of [
    { date: "2026-02-30" },
    { date: "2026-10-16" },
    { slot: 4 },
    { value: null },
    { value: 99.5 },
    { value: 39 },
    { value: 601 },
  ]) {
    const response = await request("/readings", "POST", alice, {
      ...valid,
      ...invalid,
    });
    assert.equal(response.status, 400);
    assert.ok(response.data.error);
  }
});
test("concurrent duplicate, all four slots, own edits and deletion", async () => {
  const day = "2026-10-11";
  const pair = await Promise.all(
    [1, 2].map(() => request("/readings", "POST", alice, reading(day, 0, 40))),
  );
  assert.deepEqual(pair.map((r) => r.status).sort(), [201, 409]);
  const id = pair.find((r) => r.status === 201).data.id;
  for (const slot of [1, 2, 3])
    assert.equal(
      (await request("/readings", "POST", alice, reading(day, slot, 600)))
        .status,
      201,
    );
  assert.match(
    (await request("/readings", "POST", alice, reading(day, 0, 41))).data.error,
    /only 4/,
  );
  assert.equal(
    (await request("/readings/" + id, "PUT", alice, reading(day, 1, 42)))
      .status,
    409,
  );
  assert.equal(
    (await request("/readings/" + id, "PUT", alice, reading(day, 0, 42))).data
      .value,
    42,
  );
  assert.equal(
    (await request("/readings/" + id, "PUT", bob, reading(day, 0, 42))).status,
    404,
  );
  assert.equal((await request("/readings/" + id, "DELETE", bob)).status, 404);
  assert.equal((await request("/readings", "GET", bob)).data.length, 0);
  assert.equal(
    (await request("/reports/daily?date=" + day, "GET", bob)).data.count,
    0,
  );
  assert.equal((await request("/readings/" + id, "DELETE", alice)).status, 204);
});
test("reports include correct endpoints, slot order, empty state and rounding", async () => {
  for (const data of [
    reading("2026-09-30", 1, 200),
    reading("2026-10-01", 2, 110),
    reading("2026-10-14", 1, 101),
    reading("2026-10-14", 0, 100),
    reading("2026-10-15", 3, 250),
  ]) {
    assert.equal((await request("/readings", "POST", bob, data)).status, 201);
  }
  const get = async (type, date) =>
    (await request("/reports/" + type + "?date=" + date, "GET", bob)).data;
  const day = await get("daily", "2026-10-14");
  assert.deepEqual(
    day.readings.map((r) => r.slot),
    [0, 1],
  );
  assert.equal(day.average, 100.5);
  const mtd = await get("mtd", "2026-10-14");
  assert.deepEqual(
    [mtd.lowest, mtd.highest, mtd.average, mtd.count],
    [100, 110, 103.7, 3],
  );
  assert.equal((await get("monthly", "2026-10-14")).count, 1);
  const empty = await get("daily", "2026-08-01");
  assert.deepEqual(
    [empty.count, empty.average, empty.lowest, empty.highest],
    [0, null, null, null],
  );
  assert.deepEqual(period("monthly", "2024-03-01"), [
    "2024-02-01",
    "2024-02-29",
  ]);
  assert.deepEqual(period("monthly", "2026-01-15"), [
    "2025-12-01",
    "2025-12-31",
  ]);
});
