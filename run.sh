#!/bin/zsh
# One line: curl -fsSL https://raw.githubusercontent.com/ayush-that/whatsapp-wrapped/main/run.sh | zsh
set -e
[[ "$(uname)" == Darwin ]] || { echo "Needs macOS with the WhatsApp desktop app."; exit 1; }
DB="$HOME/Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite"
[[ -r "$DB" ]] || { echo "Can't read WhatsApp's local database. Install WhatsApp for Mac, sign in, and give your terminal Full Disk Access (System Settings > Privacy & Security)."; exit 1; }
for tool in git ffmpeg node uv; do
  if ! command -v $tool >/dev/null; then
    command -v brew >/dev/null || { echo "Missing $tool. Install Homebrew (https://brew.sh) or $tool, then rerun."; exit 1; }
    echo "Installing $tool..."; brew install $( [[ $tool == node ]] && echo node || echo $tool ) >/dev/null
  fi
done
if [[ -z "$NACE_API_KEY" ]]; then
  echo "Paste your Nace API key (get one at https://console.nace.ai/go/shydev > API Keys > Create key):"
  read -rs NACE_API_KEY < /dev/tty; export NACE_API_KEY
fi
DIR="$HOME/whatsapp-wrapped"
if [[ -d "$DIR/.git" ]]; then git -C "$DIR" pull -q; else git clone -q https://github.com/ayush-that/whatsapp-wrapped "$DIR"; fi
"$DIR/wrapped.sh"
open "$DIR/whatsapp-wrapped.mp4" 2>/dev/null || true
