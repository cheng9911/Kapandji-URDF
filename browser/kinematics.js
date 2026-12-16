import {
  Vector3,
  Quaternion,
  Matrix4,
  BufferGeometry,
  BufferAttribute,
} from "three";
export const vec = (a) => new Vector3(...a);
const decode = (v, Type) =>
  typeof v === "string"
    ? new Type(Uint8Array.from(atob(v), (c) => c.charCodeAt(0)).buffer)
    : v;
export function geometry(raw) {
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(decode(raw.v, Float32Array), 3),
  );
  g.setIndex(new BufferAttribute(decode(raw.i, Uint32Array), 1));
  g.computeBoundingBox();
  return g;
}
export function kinematics(model) {
  const joints = model.joints,
    indices = new Map(joints.map((j, i) => [j.name, i]));
  const byName = new Map(),
    one = new Vector3(1, 1, 1),
    tmp = new Quaternion(),
    rot = new Quaternion();
  const nodes = model.nodes.map((n) => {
    const item = {
      ...n,
      parentNode: byName.get(n.parent),
      world: new Matrix4(),
      pos: vec(n.t || [0, 0, 0]),
      ori: new Quaternion(...(n.r || [0, 0, 0, 1])),
      axis: n.axis && vec(n.axis),
      i: indices.get(n.joint),
    };
    byName.set(n.name, item);
    return item;
  });
  const free = joints.flatMap((j, index) => (j.mimic ? [] : [{ ...j, index }]));
  function master(i, seen = new Set()) {
    if (i === undefined || seen.has(i)) throw Error("无效的 mimic 关联");
    const j = joints[i];
    if (!j.mimic) return { index: i, m: 1, b: 0 };
    seen.add(i);
    const [key, m, b] = j.mimic,
      a = master(indices.get(key), seen);
    return { index: a.index, m: a.m * m, b: a.b * m + b };
  }
  const rules = joints.map((j, i) => {
    const a = master(i),
      f = free.find((x) => x.index === a.index);
    if (a.m) {
      const bounds = [(j.lower - a.b) / a.m, (j.upper - a.b) / a.m];
      f.lower = Math.max(f.lower, Math.min(...bounds));
      f.upper = Math.min(f.upper, Math.max(...bounds));
      if (f.lower > f.upper) throw Error("联动关节限位冲突");
    } else if (a.b < j.lower || a.b > j.upper) throw Error("联动常量超限");
    return a;
  });
  function expand(q) {
    return rules.map(({ index, m, b }) => m * q[index] + b);
  }
  function fk(q) {
    for (const n of nodes) {
      rot.copy(n.ori);
      if (n.axis) rot.multiply(tmp.setFromAxisAngle(n.axis, q[n.i]));
      n.world.compose(n.pos, rot, one);
      if (n.parentNode) n.world.premultiply(n.parentNode.world);
    }
  }
  const home = joints.map(() => 0);
  for (const f of free) home[f.index] = Math.min(f.upper, Math.max(0, f.lower));
  fk(expand(home));
  return { nodes, free, expand, fk, byName, home: expand(home), rules };
}
