# WhatsApp Wrapped

Your year on WhatsApp as a 30-second, Spotify Wrapped-style video: your vibe, how dry your texts are,
promises vs apologies, your top 5 people, top emoji, streak, peak hour and more.

It reads the messages **you sent this year** from the WhatsApp Mac app's local database (read-only).
Each message gets five quick decisions from [Drex Max v2](https://console.nace.ai/go/shydev), a decision
model by Nace: vibe, dry reply, promise, apology, work talk. Everything else (streak, emoji, top people)
is counted locally. The video shows stats only, never message text. The soundtrack is generated from
scratch, so it is copyright-free.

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

- Only messages you sent this year are read; other people's messages are never sent anywhere.
- Your message text is sent to the Nace API as input. The scripts write only per-message labels to disk.
- The video shows first names of your top 5 chats. Edit `video/src/people.json` before rendering if you want initials.

## Files

| File | What it does |
|---|---|
| `run.sh` | One-line setup + run |
| `wrapped.sh` | Builds the video from the repo |
| `classify.py` | Asks Drex 5 questions per message, ~90 messages per API call |
| `export_stats.py` | Turns labels + local counts into the video's data |
| `render_wrapped.py` | Shared stat math |
| `music.py` | Generates the soundtrack |
| `video/` | The Remotion video (`src/Wrapped.tsx`) |
