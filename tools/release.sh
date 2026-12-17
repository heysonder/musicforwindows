#!/bin/zsh
# Builds the Windows installer and publishes it, so every installed copy updates itself.
#   tools/release.sh 0.2.1 "What changed"
# Needs: cargo-xwin, llvm, lld, makensis, gh, and the update signing key in ~/.tauri/cmf-music.key
set -e
V=$1; NOTES=${2:-"Fixes and improvements"}; [[ $V == <->.<->.<-> ]] || { echo 'usage: tools/release.sh 0.2.1 "What changed"'; exit 1 }
REPO=heysonder/musicforwindows; ROOT=${0:A:h:h}; cd $ROOT/app
sed -i '' -E "s/^version = \"[0-9.]+\"/version = \"$V\"/" Cargo.toml
sed -i '' -E "s/\"version\": \"[0-9.]+\"/\"version\": \"$V\"/" tauri.conf.json
sed -i '' -E "s/^const VERSION='[0-9.]+'/const VERSION='$V'/" ui/native.js
# Marble is private
if [[ -n "$(find ui -iname "*marble*")" ]]; then echo "Marble files are in app/ui. Not publishing."; exit 1; fi
export CARGO_TARGET_DIR=$ROOT/target PATH="/opt/homebrew/opt/llvm/bin:/opt/homebrew/opt/lld/bin:$PATH"
# keep this Mac's folder names out of the app
export RUSTFLAGS="--remap-path-prefix=$HOME=home"
export TAURI_SIGNING_PRIVATE_KEY="$(<~/.tauri/cmf-music.key)" TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
npx --yes @tauri-apps/cli@2 build --runner cargo-xwin --target x86_64-pc-windows-msvc
OUT=$(mktemp -d); B=$CARGO_TARGET_DIR/x86_64-pc-windows-msvc/release/bundle/nsis
cp "$B/cmf music_${V}_x64-setup.exe" $OUT/cmf-music-setup.exe
if grep -qaF "$HOME" "$CARGO_TARGET_DIR/x86_64-pc-windows-msvc/release/music.exe"; then echo "Personal folder names ended up in the build. Not publishing."; exit 1; fi
# the developer token must never be published
if [[ -f $ROOT/token.txt ]] && grep -qaF "$(<$ROOT/token.txt)" $OUT/cmf-music-setup.exe "$CARGO_TARGET_DIR/x86_64-pc-windows-msvc/release/music.exe"; then echo "token.txt ended up in the build. Not publishing."; exit 1; fi
SIG="$(<"$B/cmf music_${V}_x64-setup.exe.sig")" V=$V NOTES=$NOTES REPO=$REPO node -e '
const e=process.env;require("fs").writeFileSync(process.argv[1]+"/latest.json",JSON.stringify({version:e.V,notes:e.NOTES,pub_date:new Date().toISOString(),platforms:{"windows-x86_64":{signature:e.SIG,url:`https://github.com/${e.REPO}/releases/download/v${e.V}/cmf-music-setup.exe`}}},null,2))' $OUT
[[ $DRY == 1 ]] && { echo "dry run: $OUT"; ls -la $OUT; exit 0 }
# the version bump goes up first, so the tag points at the code that was built
git -C $ROOT commit -q -m "Release $V" -- app/Cargo.toml app/Cargo.lock app/tauri.conf.json app/ui/native.js || true
git -C $ROOT push -q origin main
gh release create "v$V" $OUT/cmf-music-setup.exe $OUT/latest.json --repo $REPO --title "cmf music $V" --notes "$NOTES"
