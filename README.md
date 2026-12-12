# WhatsApp Wrapped

Your year on WhatsApp in 30 seconds, with an animated chrome chat bubble and an original stereo soundtrack.
See your most common short replies, top emoji, busiest hour and top chats in a 1080 × 1350 MP4.

It reads the messages **you sent this year** from the WhatsApp Mac app's local database (read-only).
Each message gets five quick decisions from [Drex Max v2](https://console.nace.ai/go/shydev), a decision
model by Nace: vibe, dry reply, promise, apology, work talk. These labels are estimates.
The script counts words, emoji and messages exchanged with each contact locally.

## Run it

One line in Terminal:

```sh
curl -fsSL https://raw.githubusercontent.com/ayush-that/whatsapp-wrapped/main/run.sh | zsh
```

Or tell your coding agent:

> make my whatsapp wrapped: follow https://raw.githubusercontent.com/ayush-that/whatsapp-wrapped/main/AGENTS.md

It asks for a Nace API key (https://console.nace.ai/go/shydev > API Keys > Create key), installs what is
missing with Homebrew, and opens `~/whatsapp-wrapped/whatsapp-wrapped.mp4`. About 45k messages take ~5
minutes and well under $1 of API credit. Needs macOS with WhatsApp for Mac signed in; your terminal may
need Full Disk Access to read WhatsApp's local database.

## Privacy

- Sent texts go to Nace for classification. Received messages contribute to local chat totals only.
- The video can show up to five contacts’ first names and five short replies you actually sent.
- To change names or remove replies, edit `video/src/people.json` or `dry_top` in `video/src/stats.json`, then run `./wrapped.sh --render-only` from the repo. This skips classification and uses no API credit.

## Files

| File | What it does |
|---|---|
| `run.sh` | One-line setup + run |
| `wrapped.sh` | Builds the video from the repo |
| `classify.py` | Asks Drex 5 questions per message, ~90 messages per API call |
| `export_stats.py` | Turns labels + local counts into the video's data |
| `render_wrapped.py` | Shared stat math |
| `foil.py` | Creates the chrome bubble, sparkles and grain |
| `music.py` | Generates the beat and melody in sync with the scenes |
| `video/` | The Remotion video (`src/Wrapped.tsx`) |
