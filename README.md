# Client Manager

A local-first desktop app for managing clients and tracking your own work time.
It is built for a single, non-technical user and is **inspired by Obsidian**: a
calm dark interface, a file-tree sidebar, and **all your data stored as plain
files in a folder you choose** — so a backup is just copying that folder.

Everything works **fully offline**. The only feature that ever touches the
internet is the optional AI extraction, and only when you click it.

- **Platform:** Windows
- **Stack:** Electron + React + TypeScript
- **Storage:** plain JSON / Markdown / PDF files on disk
- **UI language:** German by default, with a German/English toggle in Settings

---

## Quick start (run from source)

You need [Node.js](https://nodejs.org) 18 or newer installed.

```bash
npm install      # install dependencies (one time)
npm run dev       # launch the app in development mode
```

On first launch the app asks you to **pick a vault folder**. You can either:

- **Point it at the included `example-vault/`** folder to immediately see it
  populated with two example clients and two months of time entries, or
- pick an **empty folder** of your own to start fresh.

> Tip: if you use the example vault, you are editing the example files directly.
> To keep a clean copy, duplicate `example-vault` somewhere first and open that.

---

## Building & packaging a Windows app

```bash
npm run build       # type-check + bundle (no installer)
npm run package      # build a Windows installer (.exe) + portable .exe
```

Packaged output lands in the `release/` folder. Two Windows targets are
produced: an **NSIS installer** and a **portable** single executable.

`npm run package:dir` produces an unpacked folder build (handy for quick local
testing without making an installer).

---

## The vault (where your data lives)

When you choose a vault folder, the app creates this layout inside it:

```
<vault>/
  config.json                 # settings: field template, activities, email templates, AI
  clients/
    <client-slug>/
      client.json             # the client's data-table fields + metadata
      notes.md                # free-text notes (Markdown)
      pdfs/                    # the client's PDF files (originals are copied in, never moved)
  time-tracking/
    active.json               # the current month's time entries
    archive/
      2026-05.json             # past months — read-only, never deleted automatically
```

Because it is just files, you can back everything up by copying the folder, and
nothing depends on a fixed/hardcoded path. Writes are **atomic** (written to a
temp file, then renamed) so an interrupted save cannot corrupt your data.

### Clients and the data table

Every client starts from the **same field template** (defined in Settings):
E-Mail, Telefon, Aktenzeichen, Adresse, Geburtsdatum. On a client page you can:

- edit any of those template values,
- **add extra fields** for that one client,
- rename or remove those extra fields,
- add notes (Markdown, autosaved), and
- manage a PDF library (add copies a file in; you can open it or run AI on it).

Changing the **template** in Settings changes which fields *new* clients are
seeded with; existing clients keep what they already have.

---

## Time tracking & monthly archiving

The **Management** page (pinned at the top of the sidebar) is where you log time.

- Pick a **client** and an **activity**; the minutes field **auto-fills** from
  the activity's default and can be overridden.
- Entries are listed newest-first with per-row edit/delete.
- A summary shows the month's **total**, a **per-client** breakdown, and a
  **per-activity** breakdown in a friendly `X Std Y min` format.

**Archiving is automatic and safe.** On launch (and before reading/writing the
active month) the app compares today's month with the month stored in
`active.json`. If the month has rolled over, the old file is **moved** to
`time-tracking/archive/<YYYY-MM>.json` and a fresh empty month begins. Archived
months stay fully **viewable** via the period selector but are **read-only and
never deleted** by the app.

### CSV export

Use **Export CSV** on the Management page to export the selected month (current
or an archived one). The file includes a UTF-8 BOM (so German characters open
correctly in Excel) and a final `GESAMT` total row.

---

## Email generator

Define one or more **email templates** in Settings, each with a subject and body
containing `{placeholders}`. Placeholders can be any field key (`{email}`,
`{caseNumber}`, …) plus `{name}` and `{date}`. On a client page, **Generate
Email** fills the placeholders from that client and:

- opens your default mail program via a `mailto:` link, and
- offers **Copy email text** as a fallback (handy for long bodies, since
  `mailto:` links have length limits).

---

## AI extraction from PDFs (optional, off by default)

Each PDF can be read locally and used to **propose values** for the client's
fields. You always see a **review dialog** and pick which proposed values to
apply — nothing is written silently.

1. The PDF's text is extracted **locally** (no internet for this step).
2. Only when you click extract, that text plus your field labels are sent to the
   chosen AI provider, which returns a `field → value` mapping.

Configure the provider in **Settings → KI / AI**:

- **`off`** (default) — the AI buttons are hidden; the app is fully functional
  and offline.
- **`api`** — Anthropic's hosted API. Paste your API key (stored locally in your
  vault's `config.json`, never bundled or sent anywhere except Anthropic when
  you extract) and optionally set the model. This is the only setting that sends
  PDF text over the internet, and the UI warns you about it.
- **`local`** — a local model via [Ollama](https://ollama.com)
  (`http://localhost:11434`), for fully-offline extraction. Set the base URL and
  model name.

> Note on keys: API keys are sensitive. Because the app stores settings as plain
> text in `config.json` so your data stays portable and inspectable, treat the
> vault folder accordingly (it lives only on your machine).

---

## Troubleshooting

- **"No vault selected"** — open Settings or restart; the app will prompt you to
  choose a folder. You can move your vault folder freely; just re-select it.
- **Bad API key** — the AI review dialog reports authentication errors; re-check
  the key in Settings.
- **A PDF won't open** — it opens in your system's default PDF viewer; make sure
  one is installed. The file lives in the client's `pdfs/` folder.
- **Corrupt JSON** — errors are surfaced in plain language rather than crashing;
  because files are plain text you can also inspect/repair them by hand.

---

## Project scripts reference

| Command | What it does |
| --- | --- |
| `npm run dev` | Launch the app with hot reload |
| `npm run build` | Type-check and bundle main/preload/renderer |
| `npm run typecheck` | Type-check only (no build output) |
| `npm run package` | Build Windows installer (NSIS) + portable exe into `release/` |
| `npm run package:dir` | Build an unpacked folder app (no installer) |

---

## Privacy summary

No accounts, no login, no telemetry, no cloud. All data is local files you
control. The single networked feature is opt-in AI extraction, which is `off`
until you turn it on.

---

## Variants (`varianten/`)

Two leaner takes on the same idea, built later in June 2026 for a computer
where installing Node and running a build was not an option:

| Folder | What it is |
|---|---|
| `varianten/ohne-build` | Plain Electron with HTML, CSS and JavaScript. No bundler, no TypeScript, start with `npm start`. |
| `varianten/offline-paket` | React bundled locally (no CDN), runs fully offline, packaged as an installer for Windows, macOS and Linux via electron-builder. |

The main app in `src/` is the most complete version.
