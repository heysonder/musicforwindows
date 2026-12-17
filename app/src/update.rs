//! New versions: download in the background, install when asked.
use std::sync::Mutex;
use tauri::{AppHandle, State};
use tauri_plugin_updater::{Update, UpdaterExt};

#[derive(Default)]
pub struct Ready(Mutex<Option<(Update, Vec<u8>)>>);

/// Returns the new version once it's downloaded, or an empty string if there isn't one.
#[tauri::command]
pub async fn check_update(app: AppHandle, ready: State<'_, Ready>) -> Result<String, String> {
    let found = app.updater().map_err(|e| e.to_string())?.check().await.map_err(|e| e.to_string())?;
    let Some(update) = found else { return Ok(String::new()) };
    let version = update.version.clone();
    let bytes = update.download(|_, _| {}, || {}).await.map_err(|e| e.to_string())?;
    *ready.0.lock().unwrap() = Some((update, bytes));
    Ok(version)
}

/// On Windows this starts the installer, which closes the app and opens the new one.
#[tauri::command]
pub fn install_update(ready: State<Ready>) -> Result<(), String> {
    let (update, bytes) = ready.0.lock().unwrap().take().ok_or("no update is ready")?;
    update.install(bytes).map_err(|e| e.to_string())
}
