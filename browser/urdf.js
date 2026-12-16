import * as T from "three";
import svhLandmark from "../svh-landmark.json";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { unzipSync } from "fflate";
import { kinematics, vec, geometry } from "./kinematics.js";
const text = (u) => new TextDecoder().decode(u);
const ext = /\.(urdf|stl|obj|glb)$/i;
const norm = (name) =>
  name
    .replaceAll("\\", "/")
    .split("/")
    .reduce((a, s) => {
      if (s === "..") a.pop();
      else if (s && s !== ".") a.push(s);
      return a;
    }, [])
    .join("/");
const fail = (s) => {
  throw Error(s);
};
const limit = 240 * 1024 * 1024;
export async function importFiles(files) {
  const data = new Map();
  let bytes = 0;
  const add = (name, u) => {
    if (!ext.test(name)) return;
    if (data.has(norm(name))) fail("文件名重复，请保留模型目录层次");
    bytes += u.byteLength;
    if (bytes > limit) fail("模型超过 240 MiB");
    data.set(norm(name), u);
  };
  if (files.reduce((s, f) => s + f.size, 0) > limit) fail("模型超过 240 MiB");
  for (const f of files) {
    const u = new Uint8Array(await f.arrayBuffer());
    if (/\.zip$/i.test(f.name)) {
      let n = bytes;
      const entries = unzipSync(u, {
        filter: (item) => {
          if (!ext.test(item.name) || item.name.startsWith("__MACOSX/"))
            return false;
          n += item.originalSize;
          if (n > limit) fail("ZIP 展开后超过 240 MiB");
          return true;
        },
      });
      for (const [key, value] of Object.entries(entries)) add(key, value);
    } else add(f.name, u);
  }
  if (![...data.keys()].some((f) => /\.urdf$/i.test(f)))
    fail("未找到 URDF 文件");
  return data;
}
function resolve(files, file, uri) {
  const path = decodeURIComponent(uri).replace(/^(package|file):\/\//, "");
  const rel = norm([...file.split("/").slice(0, -1), path].join("/"));
  if (files.has(rel)) return [rel, files.get(rel)];
  const parts = norm(path).toLowerCase().split("/");
  while (parts.length) {
    const hits = [...files.keys()].filter((p) =>
      ("/" + p.toLowerCase()).endsWith("/" + parts.join("/")),
    );
    if (hits.length === 1) return [hits[0], files.get(hits[0])];
    if (hits.length > 1) break;
    parts.shift();
  }
  fail("缺失或歧义网格 " + uri + "，请导入包含所有网格的目录");
}
const attr = (n, k, d) => n?.getAttribute(k) ?? d;
const triple = (n, k, d = "0 0 0") => {
  const a = attr(n, k, d).trim().split(/\s+/).map(Number);
  if (a.length !== 3 || !a.every(Number.isFinite)) fail("无效的坐标或转轴");
  return a;
};
function origin(n) {
  const o = n.querySelector(":scope > origin");
  return {
    t: triple(o, "xyz").map((x) => 1000 * x),
    r: new T.Quaternion()
      .setFromEuler(new T.Euler(...triple(o, "rpy"), "ZYX"))
      .toArray(),
  };
}
const patterns = [
  /thumb|pollex|^th|_th/i,
  /index|forefinger|first|^ff|_ff/i,
  /middle|^mf|_mf/i,
  /ring|^rf|_rf/i,
  /little|pinky|pinkie|small|^lf|_lf/i,
];
const tipFrames = ["thtip", "fftip", "mftip", "rftip", "lftip"];
const distinctTips = (paths) =>
  paths.every((p, i) =>
    paths.every((other, j) => i === j || !other.includes(p.at(-1))),
  );

export function inspect(files, file) {
  const doc = new DOMParser().parseFromString(
      text(files.get(file)),
      "application/xml",
    ),
    robot = doc.documentElement;
  if (
    robot.tagName !== "robot" ||
    doc.querySelector("parsererror") ||
    doc.doctype
  )
    fail("无效 URDF，请先展开 Xacro");
  const links = new Map(),
    children = new Map(),
    parent = new Map(),
    visible = [];
  for (const l of robot.querySelectorAll(":scope > link")) {
    const name = attr(l, "name");
    if (!name || links.has(name)) fail("缺失或重复的连杆名");
    links.set(name, l);
    children.set(name, []);
    if (l.querySelector("visual geometry,collision geometry"))
      visible.push(name);
  }
  if (links.size > 400 || visible.length < 5)
    fail("需要含有五指几何的模型，最多 400 个连杆");
  for (const j of robot.querySelectorAll(":scope > joint")) {
    const a = attr(j.querySelector("parent"), "link"),
      b = attr(j.querySelector("child"), "link");
    if (!links.has(a) || !links.has(b) || parent.has(b))
      fail("关节父子关系不完整");
    parent.set(b, a);
    children.get(a).push({ name: b, j });
  }
  function chain(name) {
    const path = [];
    while (name) {
      if (path.includes(name)) fail("闭链暂不支持");
      path.unshift(name);
      name = parent.get(name);
    }
    return path;
  }
  const names = [...links.keys()];
  const roots = names.filter((n) => children.get(n).length >= 5);
  let root =
    roots.find((n) => /palm|hand|base/i.test(n)) || roots[0] || names[0];
  let tips = patterns.map(
    (regex) =>
      visible
        .filter((l) => {
          const p = chain(l),
            ix = p.indexOf(root);
          return ix >= 0 && ix < p.length - 1 && regex.test(p[ix + 1]);
        })
        .sort((a, b) => chain(b).length - chain(a).length)[0] || "",
  );
  if (tips.some((tip) => !tip) || new Set(tips).size !== 5) {
    const byName = new Map(names.map((name) => [name.toLowerCase(), name]));
    const marked = tipFrames.map((frame) =>
      chain(byName.get(frame))
        .reverse()
        .find((link) => visible.includes(link)),
    );
    if (marked.every(Boolean)) {
      const paths = marked.map(chain);
      const palm = paths[0].findLast((link) =>
        paths.every((path) => path.slice(0, -1).includes(link)),
      );
      if (palm && distinctTips(paths)) {
        root = palm;
        tips = marked;
      }
    }
  }
  return {
    links,
    children,
    chain,
    files,
    file,
    description: { root, tips, visible, links: names },
  };
}
async function meshParts(node, tree) {
  const v = [],
    i = [];
  function append(g, m) {
    const a = g.attributes.position,
      base = v.length / 3,
      x = new T.Vector3();
    if (v.length + 3 * a.count > 12000000) fail("网格过大，请先简化");
    for (let j = 0; j < a.count; j++)
      v.push(...x.fromBufferAttribute(a, j).applyMatrix4(m).toArray());
    for (let j = 0; j < (g.index?.count ?? a.count); j++)
      i.push(base + (g.index ? g.index.getX(j) : j));
  }
  let parts = node.querySelectorAll(":scope > visual");
  if (!parts.length) parts = node.querySelectorAll(":scope > collision");
  for (const part of parts) {
    const shape = part.querySelector("geometry")?.firstElementChild;
    if (!shape) fail("连杆缺少 geometry");
    const { t, r } = origin(part),
      scale = vec(triple(shape, "scale", "1 1 1")).multiplyScalar(1000);
    const m = new T.Matrix4().compose(vec(t), new T.Quaternion(...r), scale);
    const radius = Number(attr(shape, "radius"));
    if (shape.tagName === "box")
      append(new T.BoxGeometry(...triple(shape, "size")), m);
    else if (shape.tagName === "sphere")
      append(new T.IcosahedronGeometry(radius, 3), m);
    else if (shape.tagName === "cylinder")
      append(
        new T.CylinderGeometry(
          radius,
          radius,
          Number(attr(shape, "length")),
          32,
        ).rotateX(Math.PI / 2),
        m,
      );
    else if (shape.tagName === "mesh") {
      const [key, u] = resolve(tree.files, tree.file, attr(shape, "filename"));
      const buffer = u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength);
      if (/\.stl$/i.test(key)) append(new STLLoader().parse(buffer), m);
      else {
        let scene;
        if (/\.obj$/i.test(key)) scene = new OBJLoader().parse(text(u));
        else if (/\.glb$/i.test(key)) {
          const manager = new T.LoadingManager().setURLModifier((url) => {
            if (!/^(data:|blob:)/.test(url)) fail("GLB 必须内嵌所有资源");
            return url;
          });
          scene = (await new GLTFLoader(manager).parseAsync(buffer, "")).scene;
        } else fail("仅支持 STL、OBJ 与内嵌 GLB");
        scene.updateMatrixWorld(true);
        scene.traverse((o) => {
          if (o.isMesh) append(o.geometry, m.clone().multiply(o.matrixWorld));
        });
      }
    } else fail("不支持的几何体 " + shape.tagName);
  }
  if (!i.length || !v.every(Number.isFinite))
    fail("无效网格 " + attr(node, "name"));
  return { v: Float32Array.from(v), i: Uint32Array.from(i) };
}
export async function preview(tree, { root, tips }) {
  const paths = tips.map((l) => {
    const c = tree.chain(l);
    if (
      !tree.description.visible.includes(l) ||
      !c.includes(root) ||
      root === l
    )
      fail("请选择掌部下方有几何的末节");
    return c.slice(c.indexOf(root) + 1);
  });
  if (paths.length !== 5 || !distinctTips(paths))
    fail("五指末节应各自位于不同分支");
  const owners = new Map();
  for (const path of paths)
    for (const link of path) owners.set(link, (owners.get(link) || 0) + 1);
  const fingers = paths.map((path) =>
    path.slice(path.findIndex((link) => owners.get(link) === 1)),
  );
  const branchGroups = new Map(fingers.map((p, i) => [p[0], i]));
  const nodes = [],
    joints = [],
    links = Object.create(null);
  async function visit(name, parent, group, j) {
    const l = { name, parent, group };
    nodes.push(l);
    if (j) {
      Object.assign(l, origin(j));
      if (attr(j, "type") !== "fixed") {
        const lim = j.querySelector("limit"),
          m = j.querySelector("mimic");
        const lower = Number(attr(lim, "lower")),
          upper = Number(attr(lim, "upper"));
        l.joint = attr(j, "name");
        if (
          !l.joint ||
          joints.some((x) => x.name === l.joint) ||
          attr(j, "type") !== "revolute" ||
          !(lower < upper) ||
          !Number.isFinite(upper - lower)
        )
          fail("需要有上下限且名称唯一的 revolute 关节");
        const axis = vec(triple(j.querySelector("axis"), "xyz", "1 0 0"));
        if (axis.length() < 1e-10) fail("关节转轴不能为零");
        l.axis = axis.normalize().toArray();
        const mimic = m
          ? [
              attr(m, "joint"),
              Number(attr(m, "multiplier", 1)),
              Number(attr(m, "offset", 0)),
            ]
          : null;
        if (mimic && !mimic.slice(1).every(Number.isFinite))
          fail("无效联动参数");
        joints.push({
          name: l.joint,
          lower,
          upper,
          mimic,
          velocity: Number(attr(lim, "velocity", 0)),
        });
      }
    }
    if (tree.description.visible.includes(name))
      links[name] = await meshParts(tree.links.get(name), tree);
    for (const c of tree.children.get(name))
      await visit(c.name, name, branchGroups.get(c.name) ?? group, c.j);
  }
  await visit(root, null, -1);
  if (!joints.length) fail("掌部下方没有可动关节");
  const hash = await crypto.subtle.digest("SHA-256", tree.files.get(tree.file));
  const sha = [...new Uint8Array(hash)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
  const model = { links, nodes, joints, sha, clashes: [], profile: "Custom" };
  const fk = kinematics(model);
  model.home = fk.home;
  locate(model, fingers, root, fk);
  return model;
}
function locate(model, paths, root, fk) {
  const { byName } = fk;
  const geo = new Map(
    Object.entries(model.links).map(([l, raw]) => [l, geometry(raw)]),
  );
  const world = (l) => byName.get(l).world;
  const origin = (l) => new T.Vector3().setFromMatrixPosition(world(l));
  const center = (l) => geo.get(l).boundingBox.getCenter(new T.Vector3());
  const chains = paths.map((p) => p.filter((l) => geo.has(l)));
  const tips = chains.map((c) => c.at(-1));
  const base = paths.map((p) => origin(p[0]));
  const centers = tips.map((l) => center(l).applyMatrix4(world(l)));
  const axis = centers.map((v, i) => v.clone().sub(base[i]).normalize());
  const up = axis
    .slice(1)
    .reduce((a, v) => a.add(v), new T.Vector3())
    .normalize();
  const right = centers[1].clone().sub(centers[4]);
  right.addScaledVector(up, -right.dot(up)).normalize();
  const out = right.clone().cross(up).normalize();
  if (!out.lengthSq()) fail("无法从张手零位推断掌侧，请检查映射");
  const probe = fk.home.slice();
  for (const j of fk.free)
    probe[j.index] +=
      0.1 *
      ((Math.abs(j.upper) > Math.abs(j.lower) ? j.upper : j.lower) -
        probe[j.index]);
  fk.fk(fk.expand(probe));
  if (
    tips.slice(1).reduce(
      (s, l, i) =>
        s +
        center(l)
          .applyMatrix4(world(l))
          .sub(centers[i + 1])
          .dot(out),
      0,
    ) < 0
  )
    out.negate();
  fk.fk(fk.home);
  model.up = up.toArray();
  model.out = out.toArray();
  const points = (model.points = {});
  function mark(k, l, dir, f = 0.5, seed) {
    const g = geo.get(l),
      inv = world(l).clone().invert();
    const n = dir.clone().transformDirection(inv),
      u = up.clone().transformDirection(inv);
    const a = g.attributes.position,
      x = new T.Vector3();
    let low = Infinity,
      high = -Infinity;
    for (let i = 0; i < a.count; i++) {
      const d = x.fromBufferAttribute(a, i).dot(u);
      low = Math.min(low, d);
      high = Math.max(high, d);
    }
    const c = seed
      ? seed.applyMatrix4(inv)
      : center(l).addScaledVector(u, low + (high - low) * f - center(l).dot(u));
    const d = g.boundingBox.getSize(x).length() + c.distanceTo(center(l)) + 1;
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
    const hits = new T.Raycaster(
      c.clone().addScaledVector(n, d),
      n.clone().negate(),
    ).intersectObject(mesh);
    let point = hits[0]?.point;
    if (!point) {
      let best = Infinity;
      for (let i = 0; i < a.count; i++) {
        x.fromBufferAttribute(a, i);
        const dist = x.distanceToSquared(c.clone().addScaledVector(n, 8));
        if (dist < best) {
          best = dist;
          point = x.clone();
        }
      }
    }
    points[k] = { link: l, xyz: point.toArray() };
    mesh.material.dispose();
  }
  tips.forEach((l, i) => mark(i ? i + 2 : "thumb", l, axis[i]));
  const idx = chains[1],
    lf = chains[4];
  mark(0, idx.at(-3) || idx[0], right, 0.45);
  const middle = idx.length >= 3 ? idx.at(-2) : idx.at(-1);
  const svh =
    svhLandmark.urdf_sha256.includes(model.sha) &&
    root === svhLandmark.palm &&
    middle === svhLandmark.index_middle;
  mark(
    1,
    middle,
    right,
    svh ? svhLandmark.level_1_fraction : idx.length >= 3 ? 0.5 : 0.24,
  );
  mark(2, idx.at(-1), right, 0.65);
  mark(7, lf.at(-1), out, lf.length >= 3 ? 0.14 : 0.48);
  mark(8, lf.length >= 3 ? lf.at(-2) : lf.at(-1), out, 0.13);
  mark(9, lf.at(-3) || lf[0], out, 0.12);
  mark(
    10,
    geo.has(root) ? root : lf[0],
    out,
    0.5,
    base[4].clone().addScaledVector(up, -16),
  );
}
