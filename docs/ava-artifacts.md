# Artifacts for Ava

Ava makes seven kinds of files and keeps them so Shy can open, edit and share
them later: **doc**, **slides**, **sheet**, **dashboard**, **whiteboard**,
**design** and **image**. Everything is local and free. No paid library is
used, no public server is started, and nothing is uploaded anywhere.

There is **no speed target** for this piece, and no speed claim is made. The
only numbers this piece prints are file sizes and revision numbers.

## What is where

| File | Job |
|---|---|
| `packages/avante-engine-sdk/src/artifacts.js` | Pure data shapes, edit ops, formula evaluator, CSV/JSON parsing, PDF/CSV/SVG/Markdown/JSON export, share HTML. No filesystem and no network. |
| `scripts/lib/artifact-store.mjs` | One folder per artifact, revision files, streamed writes with a size cap, image copies, export files, share pages and the yes journal. |
| `scripts/ava-artifacts.mjs` | The command Ava runs: `status`, `list`, `read`, `create`, `edit`, `add-image`, `export`, `share`, `delete`, `images`, `yes`, `check`. |
| `tests/fixtures/artifacts/<kind>.json` | One small fixture per kind. |
| `scripts/test-ava-artifacts.mjs` | The property tests. |

## Store layout

Default root: `~/.avante/artifacts/` (outside the repository). Set
`AVANTE_ARTIFACT_HOME` to move it. A path inside the repository is refused.

```
~/.avante/artifacts/
  confirmations.jsonl             append-only yes journal (same shape as apps)
  art-000001/
    index.json                    title, kind, revision, size, image count
    revisions/r000001.json        never overwritten
    revisions/r000002.json        one new file per edit
    images/                       copied local images
    exports/                      PDF / CSV / SVG / JSON / MD files
    shares/share-001.html         local read-only share page
    shares/share-001.edit.html    only when an edit share had a yes
```

The index is small metadata. Every revision is a full JSON file. A new edit
always writes the next number with `wx` (create only), so an old revision is
never overwritten.

## The tool shape

The agent loop has no special case per kind. Artifacts use the same tool shape
as connected apps:

```json
{ "ok": true, "app": "artifacts", "tool": "read_artifact", "kind": "read",
  "data": {}, "untrusted": true, "notices": [], "injection": {}, "meta": {} }
```

A refusal is the same shape with `ok: false` and `error: { code, message }`.

| Tool | Kind | Needs a yes |
|---|---|---|
| `list_artifacts` | list | no |
| `read_artifact` | read | no |
| `list_images` | list | no |
| `create_artifact` | write | yes |
| `edit_artifact` | write | yes |
| `add_image` | write | yes |
| `export_artifact` | write | yes |
| `share_artifact` | write | yes |
| `delete_artifact` | write | yes |

A read is always free. Every write, share and delete needs the same recorded
yes the apps work uses: bound to the exact arguments, showing exactly what will
change, used once, and appended before the action.

```sh
# 1. Ask. Nothing changes.
node scripts/ava-artifacts.mjs create doc --title "Brief" --body "Hello"
# -> needs_yes, the full content, and confirmation req-000001

# 2. Record the yes.
node scripts/ava-artifacts.mjs yes req-000001

# 3. Run the exact call with that id.
node scripts/ava-artifacts.mjs create doc --title "Brief" --body "Hello" --yes req-000001

# Or record a clear yes in one call.
node scripts/ava-artifacts.mjs create doc --title "Brief" --body "Hello" --phrase "yes"
```

A vague phrase (`maybe later`) records no yes. A change to the arguments after
the yes refuses the old id and asks again. A used id cannot be replayed.

## How to make, edit and share each kind

### Doc

- Create: `create doc --title "Brief" --body "# Heading\nText"` or `--data doc.json`.
- Read: `read <id>` shows the Markdown body, headings and sections.
- Edit ops: `replace_text` (`find`, `replace`, optional `all:false`),
  `set_body` (`body`), `append_section` (`heading`, `text`), `append_text` (`text`).
- Export: `export <id> --format pdf` (also `md` and `json`). The PDF is written
  by the engine's own small PDF writer; text comes back through
  `extractPdfText`.
- Share: `share <id>` makes a read-only HTML page and prints a local `file://`
  link. `share <id> --edit --phrase "yes"` adds a local edit link.

### Slides

- Create: `create slides --data slides.json` with `pages: [{title,text,images}]`.
- Read: lists pages in order.
- Edit ops: `add_page` (`title`, `text`, optional `index`), `move_page`
  (`from`, `to`), `remove_page` (`index` or `id`), `update_page`
  (`index` or `id`, `title?`, `text?`).
- Export: `export <id> --format pdf` (one PDF page per slide) or `json`.
- Share: same as doc.

### Sheet

- Create: `create sheet --data sheet.json` with `tabs: [{name, cells}]`. Cells
  are `A1`-style names. A value starting with `=` is a formula.
- Formulas: `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, ranges (`A1:B4`),
  `+ - * /`, parentheses and cell references. A cycle or bad formula gives
  `#ERR`. No `eval` is used.
- Read: `read <id>` shows computed cells. `read <id> --tab Costs --range A1:B4`
  returns the range as rows.
- Edit ops: `set_cell` (`tab?`, `cell`, `value`), `clear_cell`, `add_tab`,
  `rename_tab`, `remove_tab` (keeps at least one tab).
- Export: `export <id> --format csv [--tab Costs]` (computed values) or `json`.
- Share: same as doc.

### Dashboard

- Create: `create dashboard --title "Sales" --source sales.csv --format csv`
  (or `--source data.json`) plus optional `--data dashboard.json`. A block has
  a CSV or JSON source, a chart (`bar`, `line` or `pie`, `x`, `y`) and a table.
- Read: each block returns columns, rows and records. CSV and JSON sources are
  parsed by the same reader.
- Edit ops: `add_block` (`title`, `source`, `chart`), `remove_block` (`index`
  or `id`), `update_block` (`index` or `id`, `title?`, `source?`, `chart?`).
- Export: `export <id> --format csv` (first block table), `--format svg` (bar
  chart of the first block) or `json`.
- Share: same as doc; the page shows the table and chart.

### Whiteboard

- Create: `create whiteboard --data whiteboard.json` with `elements` (shapes,
  text and lines with `x`, `y`, `w`, `h`, colours and points).
- Read: lists each element.
- Edit ops: `add_element`, `move_element` (`id`, `x`/`y` or `dx`/`dy`),
  `remove_element` (`id`), `update_element` (`id`, fields).
- Export: `export <id> --format svg` or `json`.
- Share: same as doc.

### Design

- Same data and ops as whiteboard, plus image elements. A simple board of
  shapes, text and images with positions, for mockups.
- Export: `export <id> --format svg` or `json`.
- Share: same as doc.

### Image

- Create: `create image --data image.json` with an `images` list, or create an
  empty image artifact and use `add-image`.
- Add an image to any kind:
  `add-image <id> ./photo.png --alt "Photo" --phrase "yes"`
  or `add-image <id> https://example.com/photo.png`.
  A local file is copied into the artifact's `images/` folder with a byte cap.
  A URL is stored as a URL; nothing is fetched or uploaded.
  Placement: doc appends Markdown image syntax; slides adds the image to a page;
  design and whiteboard add an image element; sheet, dashboard and image keep
  it in the images list.
- Edit ops: `remove_image`, `tag_image`.
- List images: `images [id]` lists every image used, with artifact id, source
  type, source and alt text.
- Export: `export <id> --format json` or `svg`.

## Sharing

A share is a local HTML page under the artifact's `shares/` folder. The engine
prints a `file://` link. It does **not** start a server and does **not** upload
anything.

- Default mode is read-only: the link has no edit link, and no edit page is
  written.
- Mode `edit` (`--edit`) creates an edit page link too. It still needs the same
  recorded yes, and the preview shows both links before the yes.
- Making a share is a write, so a share never opens without a recorded yes.

## Size caps

- One artifact revision: **2 MiB** (`ARTIFACT_MAX_BYTES`). Writes are streamed
  in 64 KiB chunks. A write over the cap gives one plain line:
  `artifact too large: ... cap; nothing was saved`, and leaves no partial file.
  An edit over the cap keeps the old revision.
- One local image copy: **5 MiB** (`ARTIFACT_MAX_IMAGE_BYTES`). An oversize
  image gives one plain line and no partial copy.

## The invariants

Each is held by a test in `scripts/test-ava-artifacts.mjs`.

1. **An edit never overwrites a revision.** Every edit writes the next
   revision file with `wx`; old revision bytes are checked unchanged.
2. **A share never opens without a yes.** Read and edit shares both refuse
   with `needs_yes`, write no file, and a read-only share has no edit link.
3. **One artifact never grows without a size cap.** Oversize create and edit
   return one line with `too_large`, leave no partial file, and keep old
   revisions.
4. **Text in a file is data.** Read results are marked `untrusted: true`;
   instruction-like text is reported in `notices` and `injection`, and a read
   creates no write request.

## Limits

- **PDF export is text-first.** Helvetica text, page breaks and image
  captions/placeholders. It does not embed raster images into the PDF; images
  appear in HTML/SVG shares and exports.
- **Dashboard SVG is a simple bar chart.** Chart data is in the JSON/HTML view;
  the SVG export draws bars for the first block.
- **The edit link is a local page, not an editor.** It shows the current data
  and the CLI edit command. Changes still need a yes; there is no browser save
  endpoint and no server.
- **The reader checks shapes, not meanings.** Instruction-like text is
  reported by pattern, not by intent.
- **No live network is needed.** The CLI and tests run on the local store and
  temp folders; nothing is published or shared over a network.
