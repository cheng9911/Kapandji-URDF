"""Generate the standalone training hand from elementary solids."""

import xml.etree.ElementTree as E
from pathlib import Path

sub = E.SubElement
robot = E.Element("robot", name="Open Five")


def shape(link, kind, xyz, **kw):
    v = sub(link, "visual")
    sub(v, "origin", xyz=xyz)
    sub(sub(v, "geometry"), kind, **kw)


def segment(name, parent, t, axis, lo, hi, length=0, r=0.008, rpy="0 0 0"):
    link = sub(robot, "link", name=name)
    j = sub(robot, "joint", name=name + "_joint", type="revolute")
    sub(j, "parent", link=parent)
    sub(j, "child", link=name)
    sub(j, "origin", xyz=t, rpy=rpy)
    sub(j, "axis", xyz=axis)
    sub(j, "limit", lower=str(lo), upper=str(hi), velocity="2", effort="1")
    if length:
        shape(link, "cylinder", f"0 0 {length / 2}", length=str(length), radius=str(r))
        for z in (0, length):
            shape(link, "sphere", f"0 0 {z}", radius=str(r))


palm = sub(robot, "link", name="palm")
shape(palm, "box", "0 0 0.043", size="0.082 0.026 0.086")
shape(palm, "cylinder", "0 0 -0.009", length=".018", radius=".028")
for i, (finger, x) in enumerate(
    zip(["index", "middle", "ring", "little"], [0.0315, 0.0105, -0.0105, -0.0315])
):
    a, b, c = ["proximal", "middle", "distal"]
    parent = finger + "_spread"
    segment(parent, "palm", f"{x} 0 0.09", "0 1 0", -0.25, 0.25)
    t = "0 0 0"
    for part, size in zip(
        [a, b, c], ([0.035, 0.021, 0.016] if i == 3 else [0.043, 0.026, 0.02])
    ):
        name = finger + "_" + part
        segment(name, parent, t, "1 0 0", 0, 1.55, size, 0.008 if part == a else 0.007)
        parent = name
        t = f"0 0 {size}"
segment(
    "thumb_roll",
    "palm",
    ".039 -.014 .025",
    "0 0 -1",
    -1.05,
    1.05,
    rpy="-.7854 0 -1.5708",
)
segment("thumb_proximal", "thumb_roll", "0 0 0", "0 1 0", 0, 1.28, 0.04, 0.010)
segment("thumb_middle", "thumb_proximal", "0 0 .04", "1 0 0", -0.78, 0.78, 0.032, 0.009)
segment("thumb_distal", "thumb_middle", "0 0 .032", "1 0 0", 0, 1.57, 0.024, 0.009)
E.indent(robot)
E.ElementTree(robot).write(Path(__file__).with_name("open_five.urdf"), encoding="utf-8")
