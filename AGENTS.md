# Agent instructions: make the user's WhatsApp Wrapped

Goal: a 27-second Spotify Wrapped-style video of the user's year on WhatsApp, made on their Mac.

1. Ask the user for their Nace API key (https://console.nace.ai/go/shydev > API Keys > Create key). Keep it
   only in the `NACE_API_KEY` environment variable. Never print it, save it in a file or commit it.
2. Run: `curl -fsSL https://raw.githubusercontent.com/ayush-that/whatsapp-wrapped/main/run.sh | zsh`
   It checks macOS + WhatsApp, installs missing tools with Homebrew (git, ffmpeg, node, uv), clones the repo
   to `~/whatsapp-wrapped` and renders `~/whatsapp-wrapped/whatsapp-wrapped.mp4` (about 5 minutes).
3. If it says it can't read the WhatsApp database, ask the user to give their terminal Full Disk Access
   (System Settings > Privacy & Security), then rerun.
4. Give the user the video path. Tell them it shows the first names of their top 5 chats and offer to switch
   to initials (edit `~/whatsapp-wrapped/video/src/people.json`, rerun the render steps in `wrapped.sh`).

Rules: read WhatsApp read-only, never paste message text into the chat, never post the video anywhere.
