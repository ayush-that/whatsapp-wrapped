# Agent instructions: make the user's WhatsApp Wrapped

Goal: produce `whatsapp-wrapped.mp4` for the person you are working for, on their Mac.

1. Check prerequisites: macOS, WhatsApp desktop app installed and signed in (the database is at
   `~/Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite`), `python3` with
   Pillow (`pip install pillow` if missing), `uv`, `ffmpeg`, Node 20+. Install what is missing with the
   user's package manager.
2. Ask the user for their Nace API key (https://console.nace.ai/go/shydev, API Keys, Create key). Keep it in the
   `NACE_API_KEY` environment variable only. Never print it, write it to a file in the repo or commit it.
3. Clone the repo if needed: `git clone https://github.com/ayush-that/whatsapp-wrapped && cd whatsapp-wrapped`.
4. Run a quick sample first: `LIMIT=900 ./wrapped.sh`. Check it finishes and produces `whatsapp-wrapped.mp4`.
5. Run the full year: `./wrapped.sh` (about 4-5 minutes for ~45k messages).
6. Show the user the video path. Tell them the video includes the first names of their top 5 chats and
   offer to switch to initials (edit `video/src/people.json`, then rerun the render and music steps from
   `wrapped.sh`).

Rules: read the WhatsApp database read-only. Do not show or paste message text in chat. Do not post the
video anywhere; the user decides.
