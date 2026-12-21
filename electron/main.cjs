// ViralityX desktop shell (Electron main).
// Boots the Next production server (standalone build) as a Node child via
// ELECTRON_RUN_AS_NODE (better-sqlite3 is rebuilt for the Electron ABI by
// `npm run rebuild:electron`), waits for it to answer, then opens the window.
const { app, BrowserWindow, shell } = require("electron");
const { spawn } = require("child_process");
const http = require("http");
const path = require("path");

const PORT = Number(process.env.VIRALITYX_PORT || 32123);
const IS_PACKAGED = app.isPackaged;
const SMOKE = process.env.VIRALITYX_SMOKE === "1";
const BASE = `http://localhost:${PORT}`;
let server = null;
let win = null;

function startServer() {
  // Packaged: electron-builder copies .next/standalone/server.js to app root.
  // Dev: run it straight from the standalone output.
  const packagedEntry = path.join(__dirname, "..", "server.js");
  const entry = require("fs").existsSync(packagedEntry)
    ? packagedEntry
    : path.join(__dirname, "..", ".next", "standalone", "server.js");
  server = spawn(process.execPath, [entry], {
    cwd: path.dirname(entry),
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NODE_ENV: "production",
      PORT: String(PORT),
      HOSTNAME: "localhost",
      VIRALITYX_DB_PATH: path.join(app.getPath("userData"), "viralityx.db"),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (d) => { if (!SMOKE) console.log(String(d)); });
  server.stderr.on("data", (d) => console.error(String(d)));
}

function ping(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => { res.resume(); resolve(res.statusCode === 200); });
    req.on("error", () => resolve(false));
    req.setTimeout(1000, () => { req.destroy(); resolve(false); });
  });
}

async function waitReady(tries = 120) {
  for (let i = 0; i < tries; i++) {
    if (await ping(`${BASE}/api/ai/status`)) return true;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function smoke() {
  const okHome = await ping(`${BASE}/`);
  const okApi = await ping(`${BASE}/api/trending`);
  console.log(`SMOKE_RESULT home=${okHome} trending=${okApi}`);
  app.exit(okHome && okApi ? 0 : 1);
}

async function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 800,
    minWidth: 380,
    backgroundColor: "#050505",
    autoHideMenuBar: true,
    title: "ViralityX",
    icon: path.join(__dirname, "..", "resources", "icon.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(BASE)) return { action: "allow" };
    shell.openExternal(url);
    return { action: "deny" };
  });
  await win.loadURL(BASE);
}

app.whenReady().then(async () => {
  startServer();
  const ready = await waitReady();
  if (!ready) {
    console.error("ViralityX server did not start on port " + PORT);
    app.exit(1);
    return;
  }
  if (SMOKE) return smoke();
  await createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
});

app.on("window-all-closed", () => {
  if (server) server.kill();
  app.quit();
});
process.on("exit", () => { if (server) server.kill(); });
