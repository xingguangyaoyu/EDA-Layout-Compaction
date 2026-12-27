#!/usr/bin/env python3
"""Independent verifier for Lesson 07 (Shear / Channel Lite) + JS parity check."""
from __future__ import annotations

import json
import subprocess
from copy import deepcopy
from pathlib import Path

HERE = Path(__file__).resolve().parent
LESSON = HERE.parent


def shear_channel_lite(layout: dict, x_lo: int, x_hi: int, delta_y: int) -> dict:
    data = deepcopy(layout)
    moved = []
    for o in data["objects"]:
        if int(o["x1"]) <= x_lo or int(o["x0"]) >= x_hi:
            continue
        o["y0"] = int(o["y0"]) + delta_y
        o["y1"] = int(o["y1"]) + delta_y
        moved.append(o["id"])
    return {"layout": data, "moved": moved, "delta_y": delta_y, "channel": [x_lo, x_hi]}


def pair_margins(layout: dict, min_gap: int | None = None) -> list[dict]:
    gap = int(min_gap if min_gap is not None else layout.get("min_gap", 1))
    rects = [o for o in layout["objects"] if o.get("kind") != "wire"]
    out = []
    for i in range(len(rects)):
        for j in range(i + 1, len(rects)):
            a, b = rects[i], rects[j]
            dx = max(0, max(int(a["x0"]) - int(b["x1"]), int(b["x0"]) - int(a["x1"])))
            dy = max(0, max(int(a["y0"]) - int(b["y1"]), int(b["y0"]) - int(a["y1"])))
            if dx == 0 and dy == 0:
                ok, margin, axis = False, -1, "overlap"
            elif dx == 0:
                ok, margin, axis = dy >= gap, dy - gap, "y"
            elif dy == 0:
                ok, margin, axis = dx >= gap, dx - gap, "x"
            else:
                ok, margin, axis = True, min(dx, dy) - gap, "diag"
            out.append({"pair": f"{a['id']}-{b['id']}", "dx": dx, "dy": dy, "axis": axis, "margin": margin, "ok": ok})
    return out


def is_legal(layout: dict) -> bool:
    return all(m["ok"] for m in pair_margins(layout))


def check_lab_candidate(lab: dict, x_lo: int, x_hi: int, delta_y: int) -> dict:
    if x_lo >= x_hi:
        return {"ok": False, "reason": "empty_band", "moved": []}
    res = shear_channel_lite(lab, x_lo, x_hi, delta_y)
    after = res["layout"]
    moved = res["moved"]
    chip = lab["chip"]
    goal = lab["goal"]
    objs = {o["id"]: o for o in after["objects"]}
    p_u_moved = [i for i in goal["keepFixed"] if i in moved]
    qr_dy = max(0, max(objs["Q"]["y0"] - objs["R"]["y1"], objs["R"]["y0"] - objs["Q"]["y1"]))
    qr_dx = max(0, max(objs["Q"]["x0"] - objs["R"]["x1"], objs["R"]["x0"] - objs["Q"]["x1"]))
    in_chip = all(
        chip["x0"] <= o["x0"] and o["x1"] <= chip["x1"] and chip["y0"] <= o["y0"] and o["y1"] <= chip["y1"]
        for o in after["objects"]
    )
    wire_ok = objs["M"]["y1"] <= goal["wireMaxY"]
    legal = is_legal(after)
    qr_ok = (qr_dx >= goal["minTargetGap"]) or (qr_dy >= goal["minTargetGap"])
    ok = (delta_y != 0) and (not p_u_moved) and wire_ok and in_chip and legal and qr_ok
    return {
        "ok": ok,
        "moved": moved,
        "p_u_moved": p_u_moved,
        "qr_dy": qr_dy,
        "qr_dx": qr_dx,
        "wire_ok": wire_ok,
        "in_chip": in_chip,
        "legal": legal,
        "qr_ok": qr_ok,
    }


def main() -> None:
    lec = json.loads((HERE / "lecture-case.json").read_text(encoding="utf-8"))
    lab = json.loads((HERE / "lab-case.json").read_text(encoding="utf-8"))

    # Lecture assertions (exact official tiny_compact.json)
    d = lec["demoShear"]
    demo = shear_channel_lite(lec, d["x_lo"], d["x_hi"], d["delta_y"])
    assert demo["moved"] == ["B", "W"], f"Expected ['B','W'], got {demo['moved']}"
    assert is_legal(demo["layout"]), "Demo shear should stay cell-legal"
    b = lec["boundaryShear"]
    bound = shear_channel_lite(lec, b["x_lo"], b["x_hi"], b["delta_y"])
    assert bound["moved"] == ["W"], f"Strict open-interval check failed: {bound['moved']}"
    bad = lec["badShear"]
    bad_res = shear_channel_lite(lec, bad["x_lo"], bad["x_hi"], bad["delta_y"])
    assert bad_res["moved"] == ["B", "W"], f"Unexpected badShear moved: {bad_res['moved']}"

    # Verify lab initial state is legal and NOT already solved
    assert is_legal(lab), "Lab initial layout must be legal"
    init_check = check_lab_candidate(lab, 10, 11, 0)
    assert not init_check["ok"] and init_check["qr_dy"] == 1, f"Lab must start unsolved: {init_check}"

    # Enumerate all integer bands to verify valid solutions exist and traps fail
    valid = []
    for x_lo in range(0, 21):
        for x_hi in range(x_lo + 1, 23):
            for dy in (-2, -1, 1, 2):
                r = check_lab_candidate(lab, x_lo, x_hi, dy)
                if r["ok"]:
                    valid.append({"x_lo": x_lo, "x_hi": x_hi, "delta_y": dy, "moved": r["moved"]})
    assert len(valid) >= 4, f"Expected multiple valid solutions, got {valid}"
    # Verify our traps actually fail for the advertised reasons
    for tr in lab["traps"]:
        r = check_lab_candidate(lab, tr["x_lo"], tr["x_hi"], tr["delta_y"])
        assert not r["ok"], f"Trap {tr['name']} should fail: {r}"

    # Note: R spans [7,11], M spans [2,9], Q spans [6,10], P spans [1,5], U spans [14,19]
    # Moving ONLY R up by +1 or +2 requires x_lo >= 10 (past Q's x1=10 and M's x1=9) and x_hi <= 14 (before U's x0=14)
    # Wait: x_lo=10, x_hi=12, dy=+1 -> ONLY R moves! (R: 4..6 -> 5..7, Q-R gap=2, M stays at y=8!)
    assert any(v["x_lo"] == 10 and v["x_hi"] == 12 and v["delta_y"] == 1 and v["moved"] == ["R"] for v in valid)

    summary = {
        "status": "PASS",
        "lecture": {
            "demoMoved": demo["moved"],
            "demoLegal": is_legal(demo["layout"]),
            "boundaryMoved": bound["moved"],
            "badMoved": bad_res["moved"],
            "demoWireY": next(o["y0"] for o in demo["layout"]["objects"] if o["id"] == "W"),
        },
        "lab": {
            "initialLegal": is_legal(lab),
            "initialQrGap": init_check["qr_dy"],
            "validCount": len(valid),
            "sampleSolutions": valid[:6],
        },
    }

    # Optional JS parity check once js/model.mjs exists
    js_model = LESSON / "js" / "model.mjs"
    if js_model.exists():
        js_cmd = [
            "node", "--input-type=module", "-e",
            f"""
            import fs from 'node:fs';
            import {{ shearChannelLite, pairMargins, isLegal, evaluateLab }} from '{js_model.as_uri()}';
            const lec = JSON.parse(fs.readFileSync('{str(HERE / "lecture-case.json").replace(chr(92), "/")}', 'utf8'));
            const lab = JSON.parse(fs.readFileSync('{str(HERE / "lab-case.json").replace(chr(92), "/")}', 'utf8'));
            console.log(JSON.stringify({{
              demoMoved: shearChannelLite(lec, 7, 13, 1).moved,
              boundaryMoved: shearChannelLite(lec, 12, 16, 1).moved,
              demoLegal: isLegal(shearChannelLite(lec, 7, 13, 1).layout),
              labInitLegal: isLegal(lab),
              labSolOk: evaluateLab(lab, 10, 12, 1).ok,
              labTrapWireOk: evaluateLab(lab, 6, 12, 1).ok,
              labTrapPOk: evaluateLab(lab, 3, 12, 1).ok,
              labTrapDownOk: evaluateLab(lab, 9, 12, -1).ok,
              demoMargins: pairMargins(shearChannelLite(lec, 7, 13, 1).layout).map(m => [m.pair, m.margin, m.ok])
            }}));
            """,
        ]
        res = subprocess.run(js_cmd, capture_output=True, text=True, check=True)
        js_out = json.loads(res.stdout.strip())
        py_demo_margins = [[m["pair"], m["margin"], m["ok"]] for m in pair_margins(demo["layout"])]
        assert js_out["demoMoved"] == demo["moved"], "JS/PY demoMoved mismatch"
        assert js_out["boundaryMoved"] == bound["moved"], "JS/PY boundaryMoved mismatch"
        assert js_out["demoLegal"] == is_legal(demo["layout"]), "JS/PY demoLegal mismatch"
        assert js_out["labInitLegal"] == is_legal(lab), "JS/PY labInitLegal mismatch"
        assert js_out["labSolOk"] is True, "JS/PY labSolOk mismatch"
        assert js_out["labTrapWireOk"] is False and js_out["labTrapPOk"] is False and js_out["labTrapDownOk"] is False
        assert js_out["demoMargins"] == py_demo_margins, "JS/PY demoMargins mismatch"
        summary["jsParity"] = "0-DELTA PASS"
    else:
        summary["jsParity"] = "PENDING (js/model.mjs not built yet)"

    (HERE / "model-check.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(summary, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
