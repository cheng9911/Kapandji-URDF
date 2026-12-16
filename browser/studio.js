import * as THREE from "three";
import { importFiles, inspect, preview } from "./urdf.js";
window.THREE = THREE;
const files = new Map();
const parse = (cfg) => inspect(files.get(cfg.id), cfg.file);
const open = async (cfg) => preview(parse(cfg), cfg);
async function demo() {
  const file = "open_five.urdf",
    id = "demo";
  const urdf = await fetch("./" + file).then((r) => r.arrayBuffer());
  files.set(id, new Map([[file, new Uint8Array(urdf)]]));
  const tree = parse({ id, file }),
    description = tree.description;
  const cfg = { id, file, root: description.root, tips: description.tips };
  const model = await preview(tree, cfg);
  const response = solve(model, "standard");
  const result = JSON.parse((await response.text()).trim().split("\n").pop());
  if (result.error) throw Error(result.error);
  return { model, cfg, description, result, mode: "standard" };
}
function solve(model, mode) {
  const worker = new Worker(new URL("./worker.js", document.baseURI), {
    type: "module",
  });
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(controller) {
        const send = (msg) => {
          controller.enqueue(encoder.encode(JSON.stringify(msg) + "\n"));
          if (msg.rows || msg.error) {
            worker.terminate();
            controller.close();
          }
        };
        worker.onmessage = ({ data }) => send(data);
        worker.onerror = (e) =>
          send({ error: e.message || "浏览器求解失败，请尝试本机版" });
        worker.postMessage({ model, mode });
      },
      cancel() {
        worker.terminate();
      },
    }),
  );
}
window.kapandjiBrowser = {
  demo,
  async post(path, body, model) {
    if (path === "/import") {
      const data = await importFiles(body.getAll("files")),
        id = crypto.randomUUID();
      files.set(id, data);
      return { id, files: [...data.keys()].filter((f) => /\.urdf$/i.test(f)) };
    }
    if (path === "/inspect") return parse(body).description;
    if (path === "/preview") return open(body);
    if (path === "/solve") return solve(model, body.mode);
    throw Error("无效操作");
  },
};
await import("../static/app.js");
