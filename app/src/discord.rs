//! Shows the current song on Discord, through the Discord app running on this PC.
use discord_rich_presence::{
    activity::{Activity, ActivityType, Assets, StatusDisplayType, Timestamps},
    DiscordIpc, DiscordIpcClient,
};
use std::{
    sync::mpsc::{channel, RecvTimeoutError, Sender},
    thread,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

// Same Discord application as Music RPC on the Mac. This ID is public, not a secret.
const APP_ID: &str = "1476131038622388369";
// Discord ignores updates that come faster than about one every few seconds.
const SETTLE: Duration = Duration::from_millis(1200);
const RETRY: Duration = Duration::from_secs(15);

#[derive(serde::Deserialize, Clone)]
pub struct Song {
    title: String,
    artist: String,
    album: String,
    art: String,
    face: String,
    position: f64,
    duration: f64,
}

enum Msg {
    Show(Song, i64),
    Clear,
}

pub struct Discord(Sender<Msg>);

impl Discord {
    pub fn start() -> Self {
        let (tx, rx) = channel::<Msg>();
        thread::spawn(move || {
            let mut client: Option<DiscordIpcClient> = None;
            let mut want: Option<Msg> = None;
            let mut wait = RETRY;
            loop {
                match rx.recv_timeout(wait) {
                    // keep only the newest change, and let quick skips settle first
                    Ok(m) => {
                        let clearing = matches!(m, Msg::Clear);
                        want = Some(m);
                        wait = if clearing { Duration::ZERO } else { SETTLE };
                        continue;
                    }
                    Err(RecvTimeoutError::Disconnected) => return,
                    Err(RecvTimeoutError::Timeout) => wait = RETRY,
                }
                let Some(m) = &want else { continue };
                if client.is_none() {
                    if matches!(m, Msg::Clear) {
                        want = None;
                        continue;
                    }
                    let mut c = DiscordIpcClient::new(APP_ID);
                    // Discord isn't open: keep the song and try again later
                    if c.connect().is_err() {
                        continue;
                    }
                    client = Some(c);
                }
                let c = client.as_mut().unwrap();
                let sent = match m {
                    Msg::Show(s, at) => c.set_activity(activity(s, *at)),
                    Msg::Clear => c.clear_activity(),
                };
                if sent.is_ok() {
                    want = None;
                } else {
                    client = None; // Discord closed; reconnect on the next try
                }
            }
        });
        Self(tx)
    }

    pub fn show(&self, song: Song) {
        let now = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as i64);
        let _ = self.0.send(Msg::Show(song, now));
    }

    pub fn clear(&self) {
        let _ = self.0.send(Msg::Clear);
    }
}

fn activity(s: &Song, at: i64) -> Activity<'_> {
    let start = at - (s.position * 1000.0) as i64;
    let mut assets = Assets::new().large_text(&s.album);
    if s.art.starts_with("https://") {
        assets = assets.large_image(&s.art);
    }
    if s.face.starts_with("https://") {
        assets = assets.small_image(&s.face).small_text(&s.artist);
    }
    Activity::new()
        .activity_type(ActivityType::Listening)
        // the friends list says the song's name instead of the app's
        .status_display_type(StatusDisplayType::Details)
        .details(&s.title)
        .state(&s.artist)
        .assets(assets)
        .timestamps(Timestamps::new().start(start).end(start + (s.duration * 1000.0) as i64))
}
