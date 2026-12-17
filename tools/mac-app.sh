#!/bin/zsh
# Builds "cmf music.app" for this Mac into dist/. Built in two steps on purpose: the packaging tool asks for an older
# macOS while compiling, and on current macOS that breaks Rust's helper libraries ("can't find crate for time_macros").
set -e
ROOT=${0:A:h:h}; cd $ROOT/app
export CARGO_TARGET_DIR=$ROOT/target-mac CARGO_TARGET_AARCH64_APPLE_DARWIN_RUSTFLAGS="--remap-path-prefix=$HOME=home"
export TAURI_SIGNING_PRIVATE_KEY="$(<~/.tauri/cmf-music.key)" TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
cargo build --release --target aarch64-apple-darwin
npx --yes @tauri-apps/cli@2 bundle --target aarch64-apple-darwin --bundles app
A="$CARGO_TARGET_DIR/aarch64-apple-darwin/release/bundle/macos/cmf music.app"
if grep -rqaF "$HOME" "$A/Contents/MacOS" || { [[ -f $ROOT/token.txt ]] && grep -rqaF "$(<$ROOT/token.txt)" "$A" }; then echo "Something private ended up in the app. Stopping."; exit 1; fi
rm -rf "$ROOT/dist/cmf music.app"; cp -R "$A" "$ROOT/dist/"; echo "dist/cmf music.app is ready"
