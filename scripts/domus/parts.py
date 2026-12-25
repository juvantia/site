"""The parts of VG DOMUS v3 for the Domus page, face by face: every sheet with its edges broken as a cutter leaves them.
Offline, step 1 of 2 (then house.mjs). Needs build123d:
    python parts.py ".../VG-DOMUS/vg_domus_v3/step" parts.json
"""
import json
import os
import sys

from build123d import GeomType, chamfer, import_step

folder, out = sys.argv[1:3]
# The letters of the blade are light on the page, and the strips hide behind opal.
SKIP = ("totem_blade", "strip_", "opal_number")


def broken(solid, name):
    """All the long edges chamfered; a part that will not take it stays sharp."""
    if name == "canopy_fascia":
        # Not round the digits.
        edges = [e for e in solid.edges() if e.length > 40]
    else:
        edges = [e for e in solid.edges() if e.length > 12]
    for size in (0.8, 0.5, 0.3):
        try:
            result = chamfer(edges, size)
            if result.is_valid and 0.9 < result.volume / solid.volume <= 1:
                return result, size
        except Exception:
            pass
    return solid, 0


parts = []
for file in sorted(os.listdir(folder)):
    name = file.removesuffix(".step")
    if not file.endswith(".step") or name.startswith(SKIP):
        continue
    shape = import_step(os.path.join(folder, file))
    solid = shape.solids()[0]
    printed = name.startswith(("clip_", "bracket_", "cover_block_", "pg9"))
    solid, size = (solid, 0) if printed else broken(solid, name)
    faces = []
    for face in solid.faces():
        points, triangles = face.tessellate(0.1, 0.35)
        if not triangles:
            continue
        flat = face.geom_type == GeomType.PLANE
        entry = {"at": [round(c, 3) for p in points for c in (p.X, p.Y, p.Z)], "index": [i for t in triangles for i in t]}
        if flat:
            n = face.normal_at()
            entry["way"] = [round(n.X, 5), round(n.Y, 5), round(n.Z, 5)]
        else:
            # A round face: the normal at every point.
            ways = []
            for p in points:
                n = face.normal_at(p)
                ways += [round(n.X, 4), round(n.Y, 4), round(n.Z, 4)]
            entry["ways"] = ways
        faces.append(entry)
    parts.append({"name": name, "faces": faces})
    print(name, "edge", size, "faces", len(faces), "triangles", sum(len(f["index"]) for f in faces) // 3)
with open(out, "w", encoding="utf-8") as file:
    json.dump(parts, file)
