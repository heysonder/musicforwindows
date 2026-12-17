# cmf music

A small Apple Music player for Windows, with Clean and Pixel styles.

Download **cmf-music-setup.exe** from the [latest release](https://github.com/heysonder/musicforwindows/releases/latest). The app updates itself after that.

You need an Apple Music subscription and an Apple Music developer token, which isn't included here ([how to make one](#token)). Without the token you can look around, but nothing plays. Windows may warn that the installer isn't signed.

This is a personal project. It isn't made by or connected to Apple. Apple Music is a trademark of Apple Inc. Lyrics come from [LRCLIB](https://lrclib.net).

## Code

Built with [Tauri](https://tauri.app) and Apple's MusicKit JS.

- `app/ui`: the page you see. Plain HTML, CSS and JavaScript, no build step.
- `app/src`: the Windows side: window, tray, Discord, sound level and updates.
- `tests`: runs the page against a pretend Apple Music account.
- `tools`: scripts for the token, the Mac app and releases.

Signed in, the app uses your library, playlists, search and full songs through MusicKit JS (`app/ui/library.js`). Playlists can come from Apple Music or live only in the app.

### Token

`tools/make-token.mjs` makes a token from a MusicKit `.p8` key, which needs an Apple Developer account. Put `token.txt` next to the installer and it's copied to `%APPDATA%\sh.cmf.music`. It lasts up to 180 days. Never publish the key or the token.

### Tests

`cd tests && npm i && npx playwright-core install chromium && npm test`. The pretend account uses Apple's real search, so the tests need `token.txt`.

### Release

`tools/release.sh 0.2.1 "What changed"` builds, signs and publishes to GitHub. Installed copies pick it up by themselves. The signing key is `~/.tauri/cmf-music.key`. Back it up: without it, installed copies can't be updated.

## Credits

Pictures are CC0 or public domain, listed in `app/CREDITS.md`. The fonts are Figtree and Jersey 10, both under the SIL Open Font License.
