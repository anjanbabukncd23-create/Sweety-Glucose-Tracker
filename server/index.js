import { createApp } from "./app.js";
import { db } from "./db.js";
await db.query("SELECT 1");
const port = Number(process.env.PORT || 3001);
createApp(db).listen(port, () => console.log("Sweety running on port " + port));
