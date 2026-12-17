//! How loud the app is right now, for the moving bars. This reads the same number Windows shows
//! in its volume mixer: a level from 0 to 1. It never touches the sound itself.
use std::sync::{
    atomic::{AtomicU64, Ordering::SeqCst},
    Arc,
};
use tauri::{ipc::Channel, State};

#[derive(Default)]
pub struct Meter(Arc<AtomicU64>);

/// Sends the level about 30 times a second until it's called again.
#[tauri::command]
pub fn watch_level(meter: State<Meter>, on: bool, levels: Channel<f32>) {
    let turn = meter.0.fetch_add(1, SeqCst) + 1;
    if on {
        let now = meter.0.clone();
        std::thread::spawn(move || listen(|| now.load(SeqCst) == turn, levels));
    }
}

#[cfg(not(windows))]
fn listen(_: impl Fn() -> bool, _: Channel<f32>) {}

#[cfg(windows)]
fn listen(wanted: impl Fn() -> bool, levels: Channel<f32>) {
    use std::time::{Duration, Instant};
    use windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, COINIT_MULTITHREADED};
    unsafe {
        let started = CoInitializeEx(None, COINIT_MULTITHREADED).is_ok();
        {
            let mut meters = Vec::new();
            let mut looked: Option<Instant> = None;
            while wanted() {
                // the player's sound can start, stop or move to other speakers at any time
                if looked.is_none_or(|t| t.elapsed() > Duration::from_secs(2)) {
                    meters = ours().unwrap_or_default();
                    looked = Some(Instant::now());
                }
                if !meters.is_empty() {
                    let level = meters.iter().filter_map(|m| m.GetPeakValue().ok()).fold(0.0, f32::max);
                    if levels.send(level).is_err() {
                        break;
                    }
                }
                std::thread::sleep(Duration::from_millis(33));
            }
        }
        if started {
            CoUninitialize();
        }
    }
}

/// The meters that belong to this app. The web view plays sound from a helper process, so children count too.
#[cfg(windows)]
unsafe fn ours() -> windows::core::Result<Vec<windows::Win32::Media::Audio::Endpoints::IAudioMeterInformation>> {
    use windows::{
        core::Interface,
        Win32::{
            Media::Audio::{eMultimedia, eRender, IAudioSessionControl2, IAudioSessionManager2, IMMDeviceEnumerator, MMDeviceEnumerator},
            System::Com::{CoCreateInstance, CLSCTX_ALL},
        },
    };
    let family = family();
    let devices: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
    let manager: IAudioSessionManager2 = devices.GetDefaultAudioEndpoint(eRender, eMultimedia)?.Activate(CLSCTX_ALL, None)?;
    let sessions = manager.GetSessionEnumerator()?;
    let mut found = Vec::new();
    for i in 0..sessions.GetCount()? {
        let Ok(session) = sessions.GetSession(i) else { continue };
        let owner = session.cast::<IAudioSessionControl2>().and_then(|s| s.GetProcessId());
        if owner.is_ok_and(|id| family.contains(&id)) {
            if let Ok(meter) = session.cast() {
                found.push(meter);
            }
        }
    }
    Ok(found)
}

/// This process and everything it started.
#[cfg(windows)]
unsafe fn family() -> std::collections::HashSet<u32> {
    use windows::Win32::{
        Foundation::CloseHandle,
        System::Diagnostics::ToolHelp::{CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS},
    };
    let mut family = std::collections::HashSet::from([std::process::id()]);
    let Ok(snapshot) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else { return family };
    let mut entry = PROCESSENTRY32W { dwSize: size_of::<PROCESSENTRY32W>() as u32, ..Default::default() };
    let mut all = Vec::new();
    let mut more = Process32FirstW(snapshot, &mut entry).is_ok();
    while more {
        all.push((entry.th32ProcessID, entry.th32ParentProcessID));
        more = Process32NextW(snapshot, &mut entry).is_ok();
    }
    let _ = CloseHandle(snapshot);
    loop {
        let before = family.len();
        for (id, parent) in &all {
            if family.contains(parent) {
                family.insert(*id);
            }
        }
        if family.len() == before {
            return family;
        }
    }
}
