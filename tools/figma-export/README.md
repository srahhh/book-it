# Prototype → Figma export

How the v2 prototype screens were rebuilt in Figma (Dec 29, 2026) as editable layers.

1. `snap.py phone|desktop|tablet` loads `v2.html` in headless Chrome at 390 / 1440 / 768 wide, sets each state in
   `screens.py`, and saves the rendered `.app` markup plus the stylesheet with every media query already
   resolved for that width (so Figma's renderer can't pick the wrong breakpoint). Pseudo-elements become real
   spans, and link underlines become borders, because the importer drops both.
2. `build.py <kind> <from> <to> <out.html>` inlines every image from `assets/` as a data URI and writes a
   self-contained page with one `.shot` per screen (13 per file keeps each under ~9 MB).
3. Each page is posted to Figma's `html_to_figma` import with `cssSelector=.shot`, so every screen lands as
   its own frame. `comps.py` + `buildc.py` do the same for design-system pieces (`.comp`).

Paths in the scripts point at a local copy of the repo (`/home/claude/bookclub`); change `BASE`/`ROOT` to match.
