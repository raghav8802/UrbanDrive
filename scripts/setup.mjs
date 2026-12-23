// Creates apps/web/.env.local with a random admin password for local development.
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const file = fileURLToPath(new URL("../apps/web/.env.local", import.meta.url));
if (existsSync(file)) {
  console.log("apps/web/.env.local already exists, leaving it as it is.");
} else {
  writeFileSync(
    file,
    [
      "# Local development only. On Vercel, set these in Project Settings > Environment Variables.",
      `ADMIN_PASSWORD=${randomBytes(9).toString("base64url")}`,
      `SESSION_SECRET=${randomBytes(32).toString("hex")}`,
      "# Leave DATABASE_URL out locally: a small built-in database is created in apps/web/.data",
      "",
    ].join("\n"),
  );
  console.log("Created apps/web/.env.local. Open it to see your local admin password.");
}
