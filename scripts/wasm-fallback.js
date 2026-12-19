// Windows on this laptop blocks Next.js's fast native compiler (an "Application Control
// policy" blocks next-swc.win32-x64-msvc.node). Next.js has a slower WASM version it can
// use instead, but on Next 16.5.3 it only looks for it in node_modules/next/wasm/.
// This script copies it there after every `npm install`. It does nothing on Vercel,
// where the normal fast compiler works fine.
const fs = require("fs");
const path = require("path");

const from = path.join(__dirname, "..", "node_modules", "@next", "swc-wasm-nodejs");
const to = path.join(__dirname, "..", "node_modules", "next", "wasm", "@next", "swc-wasm-nodejs");

if (!fs.existsSync(from)) process.exit(0);          // package not installed: nothing to do
fs.mkdirSync(to, { recursive: true });
for (const file of ["wasm.js", "wasm_bg.wasm", "package.json"]) {
  const src = path.join(from, file);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(to, file));
}
console.log("WASM compiler fallback is in place.");
