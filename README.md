# EDA Layout Compaction · Interactive Bilingual Course Site

Unified interactive course site for **VLSI Physical Design — Layout Compaction**, featuring a topic overview video (`00-intro`) and 9 core lessons (`01–09`) under a shared **Editorial-Silicon** visual system, unified bilingual narration, decoupled subtitle tracks, interactive transfer labs, and self-check quizzes with review cue jumps.

- **Live site (GitHub Pages):** https://xingguangyaoyu.github.io/EDA-Layout-Compaction/
- **Repository:** https://github.com/xingguangyaoyu/EDA-Layout-Compaction

## Curriculum

| # | Lesson | ZH / EN Duration | Lab / Focus | Attribution |
| --- | --- | --- | --- | --- |
| 00 | Why Layout Compaction & Course Roadmap | `1:58` / `1:43` | Topic overview (flow, wafer payoff, 01–09 roadmap) | Compaction Studio |
| 01 | Leaf Cells, BBox & Spacing | `5:28` / `5:04` | Full-bleed 2D stage & 3 ECO tickets (`margin: N/A`) | adapted from muranfei |
| 02 | Constraint Graph Modeling | `3:38` / `3:07` | Dual-node L/R, 3 edge families & 4-cell DAG ECO lab | adapted from stephQ-lab |
| 03 | Longest Path, Slack & Cycles | `4:24` / `3:57` | ALAP slack, Bellman-Ford cycles & 6-cell solver lab | xingguangyaoyu |
| 04 | 1D X-Axis Compaction | `3:49` / `3:15` | `O(V+E)` sweep, fixed point & 5-cell bridging ECO lab | adapted from Capeur |
| 05 | 2D Sequential Compaction | `3:52` / `2:59` | `X→Y` vs `Y→X`, stale-graph trap & 5-cell ECO lab | adapted from Su3037 (MIT) |
| 06 | Wire Stretching & Jogs | `3:47` / `2:58` | Trim `+2` overhang, `add_jog` `2·Δy` & `K1/K2` bus lab | adapted from thy031 |
| 07 | Shear / Channel Lite | `3:43` / `2:52` | Open-interval skip, wire drag & `P/Q/R/U + M` ECO lab | Compaction Studio |
| 08 | Live Graph & Transitive Pruning | `3:33` / `2:58` | 0-delta pruning proof & `G1–G3/H1–H3` live sandbox | adapted from FanqinZeng (MIT) |
| 09 | Sequential Compaction Signoff | `3:48` / `3:04` | `84 → 98` trap, Pareto chart & `K1–K4 + BUS_M1` lab | adapted from GateUltra |

## Highlights

- **Unified Bilingual Narration:** Pre-generated `zh-CN-XiaoxiaoNeural` + `en-US-AvaMultilingualNeural` (`-3%`) audio tracks with word-boundary karaoke captions and independent audio/subtitle language switching (ZH / EN / Dual / Off).
- **Editorial-Silicon Vector Stage:** Full-bleed `960×640` SVG stage with continuous $C^1$ transitions, clickable chapters, transcript sync, timestamped notes, and direct cue jumps.
- **Distinct Transfer Labs:** Every core lesson pairs lecture examples with a separate interactive lab topology verified against an independent Python reference model, plus 5-question quizzes linked straight back to the matching animation cues.

## Local Preview

Serve this folder with a static HTTP server that supports byte-range requests (`206 Partial Content`) so HTML5 `<audio>` seeking works smoothly (for example, `serve_course_site.mjs`), then open `index.html`.
