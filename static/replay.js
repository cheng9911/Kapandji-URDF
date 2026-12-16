// Illustration built from sampled world-space points. Never used for scoring.
export function replayHand(T, group, model) {
  const { lengths, tracks } = model.replay;
  const l20 = model.profile === "L20";
  const steel = 0x43546a,
    shell = 0xbac6d1,
    dark = 0x273545;
  const add = (parent, geometry, color) => {
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.55,
        metalness: 0.26,
      }),
    );
    parent.add(mesh);
    return mesh;
  };
  // Layered palm, with a recessed center and a wrist collar.
  const panel = (scale, y, depth, color) => {
    const outline = l20
      ? [
          [-32, 19],
          [24, 19],
          [35, 66],
          [36, 146],
          [8, 154],
          [-42, 141],
          [-45, 72],
        ]
      : [
          [-24, 1],
          [25, 1],
          [39, 26],
          [39, 84],
          [9, 90],
          [-39, 79],
          [-38, 23],
        ];
    const shape = new T.Shape(
      outline.map(
        ([x, z]) => new T.Vector2(x * scale, (z - (l20 ? 85 : 45)) * scale),
      ),
    );
    const geom = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 2.6,
      bevelSize: 3,
      bevelSegments: 5,
    });
    const plate = add(group, geom, color);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(0, y, l20 ? 85 : 45);
  };
  panel(1, l20 ? 20 : 9, l20 ? 27 : 16, steel);
  panel(0.96, l20 ? -6 : -6, 5, shell);
  panel(0.84, l20 ? -12 : -12, 1.5, 0xa5b5c5);
  for (const [z, r, h, c] of [
    [0, 26, 22, dark],
    [12, 28, 7, steel],
    [16, 27, 2, 0x729ad0],
  ]) {
    const collar = add(group, new T.CylinderGeometry(r, r, h, 40), c);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = z + (l20 ? 6 : -5);
  }
  const parts = [];
  const up = new T.Vector3(0, 1, 0);
  let index = 0;
  for (const [finger, count] of lengths.entries()) {
    for (let i = 0; i < count - 1; i++, index++) {
      const tip = i === count - 2;
      const radius = (finger === 0 ? 10.8 : 8.7) - i * 0.45;
      const joint = add(
        group,
        new T.SphereGeometry(radius * 0.93, 22, 16),
        dark,
      );
      if (i === 0 && finger) {
        const socket = add(joint, new T.CylinderGeometry(7, 8, 15, 24), steel);
        socket.rotation.x = Math.PI / 2;
        socket.position.z = -8;
      }
      const segment = new T.Group();
      group.add(segment);
      const coat = finger ? shell : 0x617993;
      const cylinder = (r1, r2, h, y, c) => {
        const m = add(segment, new T.CylinderGeometry(r1, r2, h, 32), c);
        m.position.y = y;
        return m;
      };
      cylinder(radius * 0.67, radius * 0.67, 0.84, 0.42, steel);
      const body = cylinder(
        radius * 0.86,
        radius,
        tip ? 0.52 : 0.61,
        tip ? 0.43 : 0.49,
        coat,
      );
      cylinder(radius * 1.01, radius * 1.01, 0.045, 0.19, steel);
      cylinder(radius * 0.92, radius * 0.92, 0.04, tip ? 0.65 : 0.77, steel);
      const pad =
        tip && add(group, new T.SphereGeometry(radius * 0.86, 24, 18), coat);
      parts.push({ index, finger, i, segment, joint, body, pad, radius, coat });
    }
    index++;
  }
  const coords = Array.from({ length: index + 2 }, () => new T.Vector3());
  const direction = new T.Vector3();
  return (k, t, markers) => {
    const track = tracks[k],
      x = t * (track.length - 1),
      a = Math.floor(x);
    const left = track[a],
      right = track[Math.min(a + 1, track.length - 1)];
    const values = left.map((v, j) => v + (right[j] - v) * (x - a));
    coords.forEach((v, j) => v.fromArray(values, 3 * j));
    const target = Math.min(4, Math.max(1, k - 2));
    for (const p of parts) {
      const start = coords[p.index],
        end = coords[p.index + 1];
      direction.subVectors(end, start);
      const len = direction.length();
      direction.normalize();
      p.joint.position.copy(start);
      p.segment.position.copy(start);
      p.segment.quaternion.setFromUnitVectors(up, direction);
      p.segment.scale.y = len;
      const active =
        p.finger === target &&
        (k <= 1
          ? p.i === k
          : k <= 6
            ? !!p.pad
            : k === 7
              ? p.i === 1
              : p.i === 0);
      p.body.material.color.set(active ? 0x397cce : p.coat);
      if (p.pad) {
        p.pad.position.copy(end).addScaledVector(direction, -p.radius * 0.86);
        p.pad.material.color.copy(p.body.material.color);
      }
    }
    markers?.forEach((m, i) => m.position.copy(coords[index + i]));
  };
}
