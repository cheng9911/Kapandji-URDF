import { build } from "esbuild";
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
const emit = (p, body) => writeFileSync("dist/" + p, body);
mkdirSync("dist/vendor", { recursive: true });
mkdirSync("dist/reviews", { recursive: true });
const copy = (a, b) => copyFileSync(a, "dist/" + b);
copy("browser/space.md", "README.md");
for (const name of [
  "style.css",
  "reviews/Shadow.json",
  "reviews/L20.json",
  "vendor/geist.woff2",
  "vendor/geist.LICENSE.txt",
  "vendor/three.LICENSE.txt",
])
  copy("static/" + name, name);
for (const pkg of ["fflate", "three-mesh-bvh"])
  copy("node_modules/" + pkg + "/LICENSE", "vendor/" + pkg + ".LICENSE.txt");
copy("examples/open_five.urdf", "open_five.urdf");

emit(".nojekyll", "");
const html = readFileSync("static/index.html", "utf8")
  .replace("/static/style.css", "./style.css")
  .replace("/example", "./open_five.urdf")
  .replace('<script src="/static/vendor/three.min.js"></script>', "")
  .replace("/static/app.js", "./studio.js")
  .replace("灵巧手对掌测试</span>", "灵巧手对掌测试 · 浏览器版</span>")
  .replace(
    "几何可达性估计 · 0 档仅作参考 · 未验证动力学与真机控制",
    "浏览器近似求解 · 模型留在当前设备 · 请用本地版复核",
  )
  .replace(
    "<footer>",
    '<footer><a href="https://github.com/cheng9911/Kapandji-URDF" target="_blank" rel="noopener">GitHub · English / 中文</a>',
  )
  .replace("数据仅在本机处理。", "文件由浏览器读取，不会上传。")
  .replace(
    "快速搜索检查 41\n        帧，标准和深入搜索检查 161 帧。",
    "浏览器版用独立的近似逆运动学和三角网格相交检查，结果可能与本地 Python 版不同。",
  );
emit("index.html", html);
await build({
  entryPoints: { studio: "browser/studio.js", worker: "browser/worker.js" },
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  target: "es2022",
  outdir: "dist",
  legalComments: "eof",
});
