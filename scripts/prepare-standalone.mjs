// Copies static assets into the Next standalone output (required before
// running server.js or packaging the desktop app — Next does not copy them).
import fs from "node:fs";
import path from "node:path";
const root = process.cwd();
fs.cpSync(path.join(root, ".next", "static"), path.join(root, ".next", "standalone", ".next", "static"), { recursive: true });
if (fs.existsSync(path.join(root, "public")))
  fs.cpSync(path.join(root, "public"), path.join(root, ".next", "standalone", "public"), { recursive: true });
console.log("standalone static assets copied");
