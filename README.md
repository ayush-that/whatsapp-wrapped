# WhatsApp Wrapped

Your year on WhatsApp as a 30-second, Spotify Wrapped-style video: your vibe, how dry your texts are,
promises vs apologies, your top 5 people, top emoji, streak, peak hour and more.

It reads the messages **you sent this year** from the WhatsApp Mac app's local database (read-only).
Each message gets five quick decisions from [Drex Max v2](https://console.nace.ai/go/shydev), a decision
model by Nace: vibe, dry reply, promise, apology, work talk. Everything else (streak, emoji, top people)
is counted locally. The video shows stats only, never message text. The soundtrack is generated from
scratch, so it is copyright-free.

## Run it

```sh
git clone https://github.com/ayush-that/whatsapp-wrapped && cd whatsapp-wrapped
NACE_API_KEY=your_key ./wrapped.sh
```

You get `whatsapp-wrapped.mp4` (1080x1350). About 45k messages take ~4-5 minutes on the free tier and
cost well under $1 of API credit. Get a key at https://console.nace.ai/go/shydev (API Keys, Create key).

Requirements: macOS with the WhatsApp desktop app signed in, `python3` with Pillow, `uv`, `ffmpeg`,
Node 20+.

Quick test on a sample first: `LIMIT=900 NACE_API_KEY=your_key ./wrapped.sh`

## Privacy

- Only messages you sent this year are read; other people's messages are never sent anywhere.
- Your message text is sent to the Nace API as input. The scripts write only per-message labels to disk.
- The video shows first names of your top 5 chats. Edit `video/src/people.json` before rendering if you want initials.

## Files

| File | What it does |
|---|---|
| `wrapped.sh` | Runs everything |
| `classify.py` | Asks Drex 5 questions per message, ~90 messages per API call |
| `export_stats.py` | Turns labels + local counts into the video's data |
| `render_wrapped.py` | Shared stat math |
| `music.py` | Generates the soundtrack |
| `video/` | The Remotion video (`src/Wrapped.tsx`) |
