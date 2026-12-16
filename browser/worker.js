// Browser-only reachability search. No external solver or network requests.
import * as T from "three";
import { MeshBVH } from "three-mesh-bvh";
import { geometry, kinematics, vec } from "./kinematics.js";
import { pose } from "../static/motion.js";

function bvh(g) {
  g.boundsTree = new MeshBVH(g, { maxLeafTris: 6 });
  return g;
}
// Clip triangles by the planes of the same inscribed icosphere used for
// the nominal 10 mm and 8 mm contact patches in the local solver.
function patch(g, c, r) {
  const sphere = new T.IcosahedronGeometry(r, 1).attributes.position;
  const planes = [];
  const v = (a, i) => new T.Vector3().fromBufferAttribute(a, i);
  for (let i = 0; i < sphere.count; i += 3) {
    const plane = new T.Plane().setFromCoplanarPoints(
      ...[0, 1, 2].map((j) => v(sphere, i + j)),
    );
    if (plane.constant > 0) plane.negate();
    planes.push(plane.translate(c));
  }
  const pos = g.attributes.position,
    idx = g.index,
    flat = [];
  const box = new T.Box3().setFromCenterAndSize(
    c,
    new T.Vector3(2 * r, 2 * r, 2 * r),
  );
  const tri = new T.Triangle();
  for (let i = 0; i < idx.count; i += 3) {
    tri.setFromAttributeAndIndices(
      pos,
      idx.getX(i),
      idx.getX(i + 1),
      idx.getX(i + 2),
    );
    if (!box.intersectsTriangle(tri)) continue;
    let poly = [tri.a, tri.b, tri.c];
    for (const plane of planes) {
      const poly2 = [];
      let x = poly.at(-1),
        dx = plane.distanceToPoint(x);
      for (const y of poly) {
        const dy = plane.distanceToPoint(y);
        if (dy < 0 !== dx < 0) poly2.push(x.clone().lerp(y, dx / (dx - dy)));
        if (dy <= 0) poly2.push(y);
        x = y;
        dx = dy;
      }
      poly = poly2;
      if (poly.length < 3) break;
    }
    for (let j = 1; j + 1 < poly.length; j++)
      flat.push(
        ...poly[0].toArray(),
        ...poly[j].toArray(),
        ...poly[j + 1].toArray(),
      );
  }
  if (!flat.length) throw Error("触点附近没有可用几何体，请重新标记");
  const piece = new T.BufferGeometry();
  piece.setAttribute("position", new T.Float32BufferAttribute(flat, 3));
  return bvh(piece);
}
const relative = new T.Matrix4();
function transform(a, b) {
  return relative.copy(a.world).invert().multiply(b.world);
}
function checker(fk, model) {
  const parts = fk.nodes.filter((n) => Object.hasOwn(model.links, n.name));
  for (const n of parts) {
    n.g = bvh(geometry(model.links[n.name]));
    n.box = new T.Box3();
  }
  const pairs = [];
  for (const [i, a] of parts.entries())
    for (const b of parts.slice(i + 1)) {
      if (b.parentNode === a || b.parentNode?.parentNode === a) continue;
      if (
        a.name === "palm" &&
        b.name === "lfproximal" &&
        b.parentNode?.parentNode?.parentNode === a
      )
        continue;
      pairs.push([a, b]);
    }
  const test = { intersectsTriangles: (a, b) => a.intersectsTriangle(b) };
  return (active = null) => {
    for (const n of parts) n.box.copy(n.g.boundingBox).applyMatrix4(n.world);
    for (const [a, b] of pairs) {
      if (active && !active.has(a) && !active.has(b)) continue;
      if (
        a.box.intersectsBox(b.box) &&
        a.g.boundsTree.bvhcast(b.g.boundsTree, transform(a, b), test)
      )
        return a.name + " / " + b.name;
    }
    return null;
  };
}

// A sampled point-to-surface upper bound, followed by alternating projections.
// Both reported witnesses lie on the actual clipped triangle patches.
function witness(g, h, m) {
  const inverse = m.clone().invert();
  let d = Infinity,
    left,
    right;
  function sample(source, target, mat, swap) {
    const pos = source.attributes.position,
      v = new T.Vector3();
    const stride = Math.max(1, Math.floor(pos.count / 160));
    for (let i = 0; i < pos.count; i += stride) {
      v.fromBufferAttribute(pos, i);
      const hit = target.boundsTree.closestPointToPoint(
        v.clone().applyMatrix4(mat),
        {},
        0,
        d,
      );
      if (hit && hit.distance < d) {
        d = hit.distance;
        left = swap ? hit.point : v.clone();
        right = swap ? v.clone() : hit.point;
      }
    }
  }
  sample(g, h, inverse, false);
  sample(h, g, m, true);
  for (let i = 0; i < 12; i++) {
    left = g.boundsTree.closestPointToPoint(
      right.clone().applyMatrix4(m),
    ).point;
    right = h.boundsTree.closestPointToPoint(
      left.clone().applyMatrix4(inverse),
    ).point;
    const next = left.distanceTo(right.clone().applyMatrix4(m));
    if (Math.abs(next - d) < 1e-6) break;
    d = next;
  }
  return {
    distance: left.distanceTo(right.clone().applyMatrix4(m)),
    points: [left.toArray(), right.toArray()],
  };
}
function solve(model, mode) {
  const fk = kinematics(model),
    collides = checker(fk, model);
  const initial = collides();
  if (initial) throw Error("初始姿态网格相交，请检查 " + initial);
  const nstart = { quick: 6, standard: 15, deep: 35 }[mode];
  const frames = { quick: 20, standard: 40, deep: 80 }[mode];
  const palm = vec(model.out),
    thumb = model.points.thumb,
    a = fk.byName.get(thumb.link),
    x = vec(thumb.xyz);
  const first = patch(a.g, x, 10);
  let seed = 4587;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const rows = [];
  for (let k = 0; k <= 10; k++) {
    const target = model.points[k],
      b = fk.byName.get(target.link),
      y = vec(target.xyz);
    const second = patch(b.g, y, 8);
    const activeIds = new Set();
    for (const node of [a, b])
      for (let p = node; p; p = p.parentNode)
        if (p.i != null && fk.rules[p.i].m !== 0)
          activeIds.add(fk.rules[p.i].index);
    const active = fk.free.filter((j) => activeIds.has(j.index));
    const moving = new Set();
    for (const n of fk.nodes) {
      const rule = fk.rules[n.i];
      if (moving.has(n.parentNode) || (rule?.m && activeIds.has(rule.index)))
        moving.add(n);
    }
    const proposals = [];
    const u = new T.Vector3(),
      v = new T.Vector3();
    for (let run = 0; run < nstart; run++) {
      const z = fk.home.slice(),
        lift = (run % 4) * 1.5;
      for (const j of active)
        z[j.index] = j.lower + (j.upper - j.lower) * (run ? random() : 0.5);
      const noise = new T.Vector3(
        random() - 0.5,
        random() - 0.5,
        random() - 0.5,
      ).multiplyScalar(run % 3 ? 3 : 0);
      function cost() {
        fk.fk(fk.expand(z));
        u.copy(x).applyMatrix4(a.world);
        v.copy(y).applyMatrix4(b.world).add(noise);
        if (k >= 7) v.addScaledVector(palm, lift);
        return (
          (u.distanceTo(v) - lift) ** 2 +
          0.04 * active.reduce((s, j) => s + z[j.index] ** 2, 0)
        );
      }
      let best = cost(),
        step = 0.24;
      for (let iter = 0; iter < 100 && step > 0.00004; iter++) {
        const prev = best;
        for (let jj = 0; jj < active.length; jj++) {
          const {
              index: i,
              lower,
              upper,
            } = active[(iter + jj) % active.length],
            old = z[i];
          let next = old;
          for (const sign of [1, -1]) {
            z[i] = Math.max(
              lower,
              Math.min(upper, old + sign * (upper - lower) * step),
            );
            const value = cost();
            if (value < best) {
              best = value;
              next = z[i];
            }
          }
          z[i] = next;
        }
        if (prev - best < 0.00001 || iter % 8 === 7) step *= 0.53;
      }
      const q = fk.expand(z);
      fk.fk(q);
      proposals.push({
        q,
        error: u
          .copy(x)
          .applyMatrix4(a.world)
          .distanceTo(v.copy(y).applyMatrix4(b.world)),
      });
    }
    proposals.sort((p, q) => p.error - q.error);
    let best = null;
    for (const candidate of proposals) {
      const q = candidate.q;
      const delta = q.map((v, i) => v - model.home[i]);
      const at = (t) => model.home.map((v, i) => v + t * delta[i]);
      // Approach from the open configuration. If a component makes first
      // contact, bisect the last interval and keep the last clear posture.
      let lo = 0,
        hi = 1;
      for (let i = 1; i <= 6; i++) {
        fk.fk(at(i / 6));
        if (collides(moving)) {
          hi = i / 6;
          break;
        }
        lo = i / 6;
      }
      if (lo < 1)
        for (let j = 0; j < 13; j++) {
          const mid = (hi + lo) / 2;
          fk.fk(at(mid));
          if (collides(moving)) hi = mid;
          else lo = mid;
        }
      const end = at(Math.max(0, lo - 0.00001)),
        via = end.map((v, i) => (v + model.home[i]) / 2);
      fk.fk(end);
      const p1 = witness(first, second, transform(a, b));
      if (!Number.isFinite(p1.distance) || (best && p1.distance >= best.gap))
        continue;
      let valid = true;
      for (let j = frames; j > 0; j--) {
        fk.fk(pose(model, { end, via }, j / frames));
        if (collides(moving)) {
          valid = false;
          break;
        }
      }
      if (valid) best = { k, via, end, gap: p1.distance, points: p1.points };
      if (best && best.gap < 0.05) break;
    }
    rows.push(best || { k, gap: null, error: "未找到无相交路径" });
    postMessage({ completed: k + 1 });
  }
  return { rows };
}
self.onmessage = (e) => {
  try {
    postMessage(solve(e.data.model, e.data.mode));
  } catch (e) {
    postMessage({ error: e.message });
  }
};
