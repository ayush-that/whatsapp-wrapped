# Agent instructions: make the user's WhatsApp Wrapped

Goal: a 30-second WhatsApp Wrapped video with the chrome mascot and music, made on the user's Mac.

1. Explain that sent texts go to Nace for classification. If `NACE_API_KEY` is unset, use secure input for
   the key (https://console.nace.ai/go/shydev > API Keys > Create key). Never print, save or commit it.
2. Run: `curl -fsSL https://raw.githubusercontent.com/ayush-that/whatsapp-wrapped/main/run.sh | zsh`
   It checks macOS + WhatsApp, installs missing tools with Homebrew (git, ffmpeg, node, uv), clones the repo
   to `~/whatsapp-wrapped` and renders `~/whatsapp-wrapped/whatsapp-wrapped.mp4` (about 5 minutes).
3. If it says it can't read the WhatsApp database, ask the user to give their terminal Full Disk Access
   (System Settings > Privacy & Security), then rerun.
4. Give the user the video path. Mention that first names and short replies can appear. To hide them,
   replace names with initials in `video/src/people.json`, set `dry_top` to `[]` in `video/src/stats.json`,
   then run `./wrapped.sh --render-only` from `~/whatsapp-wrapped`.

Rules: read WhatsApp read-only, never paste message text into the chat, never post the video anywhere.
