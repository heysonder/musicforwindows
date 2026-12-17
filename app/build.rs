fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&["window_action", "set_layout", "show_playing", "clear_playing", "check_update", "install_update", "watch_level", "stay_in_background"]),
    ))
    .expect("tauri build failed");
}
