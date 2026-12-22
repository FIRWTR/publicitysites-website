# PublicitySites video pipeline

Makes vertical marketing shorts (Reels, YouTube Shorts, TikTok) for clients
with one command. You give it a client, a template and a topic. It writes the
script, records the voiceover, times the captions to the voice, pulls the
client's footage, renders the MP4 and writes the caption and hashtags.

Built on Remotion (video), ElevenLabs (voice, music, sound effects) and FFmpeg
(trimming and compressing footage).

## One-time setup

You need Node.js 22 or newer and FFmpeg installed.

```bash
cd video-pipeline
npm install
```

Then add your ElevenLabs key:

1. Open `video-pipeline/.env` (if it is missing, copy `.env.example` to `.env`).
2. Replace `PASTE_YOUR_ELEVENLABS_KEY_HERE` with your key from
   elevenlabs.io > profile > API Keys.

`.env` is ignored by git, so the key stays on your computer.

Check everything works (free, needs no key):

```bash
npm run test-renders
```

That renders a 15 second test short for each starter client into
`clients/<client>/output/`.

## Make a short

```bash
npm run new-short -- <client> <template> "<topic or script>"
```

Examples:

```bash
# Give a topic and the script is written for you
npm run new-short -- chillys promo "New summer menu is here"

# Or give the exact words
npm run new-short -- little-school promo --script "Enrollment is open. Small classes. Big smiles. Book a tour today!"

# Customer review (must be a real quote, the tool will not invent one)
npm run new-short -- chillys testimonial --quote "Best burger in town, hands down." --author "Maria G."

# Feature a person or product
npm run new-short -- little-school spotlight "Our new music room" --title "Ms. Rivera" --subtitle "Music teacher"

# Hours, location and contact info, straight from brand.json
npm run new-short -- chillys evergreen
```

Each run leaves three files:

| File | Where |
| --- | --- |
| The video | `clients/<client>/output/<date>-<template>-<name>.mp4` |
| Caption and hashtags, ready to paste | same name, ending `.caption.txt` |
| The script that was used | `clients/<client>/scripts/<same name>.json` |

Useful options (run `npm run new-short -- --help` for all of them):

| Option | What it does |
| --- | --- |
| `--format wide` | 1920x1080 landscape instead of vertical |
| `--voice system` | Free computer voice instead of ElevenLabs. `--voice silent` for none |
| `--voice-id ID` | A different ElevenLabs voice for this one short |
| `--footage a.jpg,b.mp4` | Use exactly these files from the footage folder |
| `--shuffle` | Pick footage at random |
| `--no-music` / `--music file.mp3` | Turn music off, or choose a track |
| `--duration 20` | Minimum length in seconds |
| `--name my-name` | Name the output files yourself |

Want to type just `new-short` with no `npm run`? Run `npm link` once in this
folder. After that `new-short chillys promo "..."` works from anywhere.

To reuse or tweak a script, edit the `.json` in the client's `scripts` folder
and pass it back in: `--script clients/chillys/scripts/<file>.json`.

## The four templates

| Template | What you get |
| --- | --- |
| `promo` | Big hook text, then 3 to 5 clips or photos with captions, then the call-to-action end card |
| `testimonial` | A customer quote lighting up word by word over blurred footage, with their name |
| `spotlight` | One person or product full screen with a lower-third title |
| `evergreen` | Hours, address, phone and website on cards. Needs no topic |

Every template has word-by-word captions, a logo intro, a call-to-action end
card, music that drops under the voice, and keeps text clear of the areas
where Instagram, TikTok and YouTube draw their own buttons.

## Add a client

```bash
npm run new-client -- joes-plumbing "Joe's Plumbing"
```

That creates:

```
clients/joes-plumbing/
  brand/     brand.json, logo, optional font file, optional music.mp3
  footage/   raw clips and photos
  scripts/   scripts that were used (saved automatically)
  output/    finished videos and caption files
```

Then:

1. Fill in `brand/brand.json`:
   - `name`, `tagline`, `phone`, `website`, `callToAction`
   - `colors`: hex codes. `primary` and `background` color the intro and end
     card, `accent` highlights the spoken word and the button
   - `font`: any Google Font name (downloaded once, then cached). To use a
     font file instead, put it in `brand/` and set `"fontFile": "MyFont.ttf"`
   - `logo`: file name of the logo in `brand/`. A PNG with a transparent
     background works best
   - `address` and `hours`: used by the evergreen template
   - `hashtags`: always added to the caption file
   - `voiceId`: this client's ElevenLabs voice (optional)
2. Put the logo in `brand/`.
3. Drop photos (`.jpg`, `.png`, `.webp`) and clips (`.mp4`, `.mov`) into
   `footage/`. They are used in name order, so name them `01-front.jpg`,
   `02-kitchen.mp4` to control the order. iPhone HEIC photos need converting
   to JPG first.

Footage is cropped to fill the frame, trimmed, muted and compressed
automatically. You do not need to edit anything first.

The two starter clients, `little-school` and `chillys`, have placeholder brand
files, logos and footage. Replace them with the real thing and delete the
`placeholder-*` files.

## Run a batch

List the shorts in a JSON file, then:

```bash
npm run batch -- batches/example.json
```

`batches/example.json` shows the format. Each entry takes the same settings as
the command line (`client`, `template`, `topic` or `script`, `quote`, `author`,
`title`, `subtitle`, `format`, `voice`, `footage`, `music`, `duration`, `name`).
Anything under `defaults` applies to every entry. If one entry fails, the rest
still render and you get a summary at the end.

## Music and sound effects

Music is looked for in this order:

1. `clients/<client>/brand/music.mp3` (that client's own track)
2. `assets/music/default.mp3` (your agency default)
3. `assets/music/placeholder-bed.mp3` (a simple built-in synth bed)

Use music you have the rights to. To have ElevenLabs make a track or a new
whoosh, once, and save it in the right place:

```bash
npm run gen-audio -- music "upbeat acoustic, friendly, no vocals" --client chillys
npm run gen-audio -- sfx "fast cinematic whoosh"
```

## Free placeholder voice (Piper)

No ElevenLabs key yet, or just checking timing? Piper is a free voice that
runs on your own computer and sounds much better than the built-in robot voice.

1. `pip install piper-tts`
2. Download a voice from huggingface.co/rhasspy/piper-voices (the `.onnx` file
   and its `.onnx.json`, for example `en_US-amy-medium`).
3. In `.env`, set `PIPER_MODEL=` to the path of the `.onnx` file.

It is used automatically when there is no ElevenLabs key, or any time you add
`--voice system`. Swap to ElevenLabs for the version you post.

## What it costs

- **Voiceover**: a 15 to 20 second short is about 250 to 350 characters. On the
  default Flash v2.5 voice model that is roughly 125 to 175 ElevenLabs credits,
  which works out to about 1 to 5 cents per short depending on your plan.
  The exact character count is printed after every render.
- **Re-renders are free**: the same words in the same voice are cached, so
  changing footage, music or colors and rendering again costs nothing.
- **Music and sound effects**: made once and reused, so no per-video cost.
- **Script writing**: optional. With `ANTHROPIC_API_KEY` in `.env` a script
  costs well under a cent. Without it you get a basic fill-in script, or pass
  your own with `--script`.
- **Test renders** never call ElevenLabs.

Check current ElevenLabs prices at elevenlabs.io/pricing/api.

## Remotion license

Remotion is free for individuals and for companies of up to 3 people,
including commercial client work. At 4 or more people you need a paid Company
License (see remotion.dev/license). Headcount is what matters, not how many
people use the tool.

## Using it with Claude Code

- The official Remotion agent skills are installed in `.claude/skills/`, so
  Claude Code knows Remotion's best practices when editing templates.
- The official ElevenLabs MCP server is configured in `.mcp.json` at the top
  of the repo. In Claude Code run `/mcp`, pick `elevenlabs` and sign in. It
  uses your ElevenLabs login, so there is no key to paste.

You can then just ask: "make a promo short for chillys about the new lunch
specials" and Claude will write the script and run `new-short` for you.

## Editing templates

```bash
npm run studio
```

opens Remotion Studio with every template in both sizes and sample content.

| Path | What is in it |
| --- | --- |
| `templates/Promo.tsx` etc. | The four templates. Each one is short |
| `templates/shared/ui.tsx` | Captions, intro, end card, footage, audio. Shared by all four |
| `templates/shared/layout.ts` | Safe margins |
| `lib/` | The pipeline steps: script, voice, footage, render |
| `bin/` | The commands |

## Troubleshooting

- **"No client called ..."**: the folder name under `clients/` is what you
  type, for example `little-school`.
- **Robot voice or no voice**: the ElevenLabs key is missing from `.env`.
- **Wrong font**: check the spelling of `font` against fonts.google.com.
- **First render is slow**: Remotion downloads its own browser once.
- **Finished videos and footage are not in git**: on purpose. They are large,
  this repository is public, and footage often shows customers or children.
  Keep originals in Dropbox and copy what you need into `footage/`.
