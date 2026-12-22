// 網站驗證工具：自帶靜態伺服器開 web/，用無頭 Chrome 執行步驟（截圖、點擊、量尺寸、跑 JS），印出結果與頁面錯誤。
// 用法：node scripts/check.mjs "<hash>" <寬> <高> <手機 0|1> '<步驟 JSON>' [截圖資料夾]
// 例：  node scripts/check.mjs "#p=grips" 460 975 1 '[{"measure":".collab"},{"shot":"grips"}]' C:/tmp/shots
// 步驟（依序執行）：
//   {"sleep":毫秒}                 等待
//   {"click":"CSS 選擇器"}          點第一個符合的元素（之後自動等 800ms）
//   {"measure":"CSS 選擇器"}        印出所有符合元素的 {w,h,x,y}（CSS px）
//   {"eval":"JS 運算式"}            印出運算結果（可用 App.*、window.KTAP）
//   {"shot":"檔名"}                 截圖成 <截圖資料夾>/<檔名>.png（預設 scripts/../.shots/）
// 換語言：{"eval":"App.prefs.set('lang','en'),App.shell.render({quiet:true})"}
// 需要 Node 18+ 與 Chrome（找不到時設環境變數 CHROME=<chrome.exe 路徑>）。
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const [hash = "#", W = "460", H = "975", mob = "1", stepsJson = "[]", outArg] = process.argv.slice(2);
const steps = JSON.parse(stepsJson);
const out = path.resolve(outArg || path.join(ROOT, ".shots"));
fs.mkdirSync(out, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html";
  const file = path.join(WEB, rel);
  if (!file.startsWith(WEB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/${hash.startsWith("#") ? hash : "#" + hash}`;

const CANDIDATES = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
const chromePath = CANDIDATES.find((p) => fs.existsSync(p));
if (!chromePath) { console.error("找不到 Chrome，請設定環境變數 CHROME"); process.exit(1); }
const port = 9300 + Math.floor(Math.random() * 500);
const prof = path.join(out, "prof-" + port);
const chrome = spawn(chromePath, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + prof,
  "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let tabs;
for (let i = 0; i < 150 && !tabs; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const wait = {}; const logs = [];
ws.addEventListener("message", (m) => {
  const d = JSON.parse(m.data);
  if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; }
  if (d.method === "Runtime.exceptionThrown") logs.push("EXC " + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === "Runtime.consoleAPICalled" && (d.params.type === "error" || d.params.type === "warning")) logs.push(d.params.type + " " + d.params.args.map((a) => a.value || a.description).join(" "));
  if (d.method === "Log.entryAdded" && d.params.entry.level === "error") logs.push("LOG " + d.params.entry.text + " " + (d.params.entry.url || ""));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send("Runtime.enable"); await send("Log.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 2, mobile: mob === "1" });
if (mob === "1") await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
await send("Page.navigate", { url });
await sleep(2000);

for (const s of steps) {
  if (s.sleep) await sleep(s.sleep);
  if (s.click) { console.log("click", s.click, await ev(`(()=>{const e=document.querySelector(${JSON.stringify(s.click)});if(!e)return "找不到";e.click();return "ok"})()`)); await sleep(800); }
  if (s.measure) console.log("measure", s.measure, JSON.stringify(await ev(`[...document.querySelectorAll(${JSON.stringify(s.measure)})].map(e=>{const r=e.getBoundingClientRect();return {w:+r.width.toFixed(2),h:+r.height.toFixed(2),x:+r.left.toFixed(1),y:+r.top.toFixed(1)}})`)));
  if (s.eval) console.log("eval", JSON.stringify(await ev(s.eval)));
  if (s.shot) {
    const r = await send("Page.captureScreenshot", { format: "png" });
    const f = path.join(out, s.shot + ".png");
    fs.writeFileSync(f, Buffer.from(r.result.data, "base64"));
    console.log("shot", f);
  }
}
console.log(logs.length ? logs.join("\n") : "頁面無錯誤");
ws.close(); chrome.kill(); server.close();
await sleep(500);
try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(0);
