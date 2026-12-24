import bcrypt from "bcryptjs";
import { db } from "./db.js";
import { today, period } from "./domain.js";

const email = "demo@sweety.example";
const password = process.env.DEMO_PASSWORD || "";
if (password.length < 8 || Buffer.byteLength(password) > 72)
  throw new Error(
    "Set DEMO_PASSWORD to at least 8 characters and at most 72 bytes.",
  );
const client = await db.connect();
try {
  await client.query("BEGIN");
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await client.query(
    "INSERT INTO users(name,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id",
    ["Demo Patient", email, hash],
  );
  let user = rows[0];
  if (!user) {
    const existing = await client.query(
      "SELECT id,password_hash FROM users WHERE email=$1",
      [email],
    );
    user = existing.rows[0];
    if (!(await bcrypt.compare(password, user.password_hash)))
      throw new Error("Demo account exists with a different password.");
  }
  const date = today();
  const days = [period("monthly", date)[1], period("mtd", date)[0], date];
  for (const [dayIndex, day] of [...new Set(days)].entries()) {
    for (const [slot, value] of [98, 132, 146, 119].entries()) {
      if (day === date && slot === 3) continue;
      await client.query(
        "INSERT INTO readings(user_id,day,slot,value) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
        [user.id, day, slot, value + dayIndex * 2],
      );
    }
  }
  await client.query("COMMIT");
  console.log("Demo logbook ready for " + email);
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await db.end();
}
