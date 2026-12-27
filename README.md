# EDA · Layout Compaction

Interactive bilingual (中文 / English) unified course site for **VLSI Physical Design — Layout Compaction**, combining 9 sequential lessons (`01–09`) under one canonical shell (`lesson.html?id=...`) with shared companion tools (`glossary.html`, `compare.html`, `credits.html`).

## Local Preview

```bash
python -X utf8 serve.py 8810
```

## Structure

- `index.html` — Course roadmap & progress tracker (9 lessons across 3 phases)
- `lesson.html` — Canonical unified lesson shell (video player / interactive stage + chapters / searchable transcript / notes / lab / quiz + mobile landscape fullscreen)
- `data/*.json` — Lesson metadata, chapters, bilingual transcripts, and quizzes
- `lessons/01..09/` — Original & adapted interactive lessons and media
- `glossary.html` · `compare.html` · `credits.html` — Companion notation table, shared-instance comparison workbench, and source attribution

See [`credits.html`](credits.html) for full author attribution and licenses.
