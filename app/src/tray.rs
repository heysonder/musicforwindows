//! The little icon by the clock. Closing the window hides it there, and the music keeps playing.
use std::sync::atomic::{AtomicBool, Ordering::Relaxed};
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, State, WebviewWindow, Window, WindowEvent,
};

/// Whether X hides the window (the default) or quits.
pub struct Background(AtomicBool);

impl Default for Background {
    fn default() -> Self {
        Self(AtomicBool::new(true))
    }
}

#[tauri::command]
pub fn stay_in_background(background: State<Background>, on: bool) {
    background.0.store(on, Relaxed);
}

pub fn on_close(window: &Window, event: &WindowEvent) {
    if let WindowEvent::CloseRequested { api, .. } = event {
        if window.state::<Background>().0.load(Relaxed) && window.hide().is_ok() {
            api.prevent_close();
        }
    }
}

pub fn show(window: &WebviewWindow) {
    let _ = window.show();
    let _ = window.unminimize();
    let _ = window.set_focus();
}

pub fn build(app: &AppHandle) -> tauri::Result<()> {
    let item = |id, text| MenuItem::with_id(app, id, text, true, None::<&str>);
    let line = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(
        app,
        &[&item("open", "Open cmf music")?, &item("play", "Play or pause")?, &item("next", "Next song")?, &item("prev", "Previous song")?, &line, &item("quit", "Quit")?],
    )?;
    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("cmf music")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| {
            let Some(window) = app.get_webview_window("main") else { return };
            match event.id().as_ref() {
                "open" => show(&window),
                "quit" => app.exit(0),
                id @ ("play" | "next" | "prev") => {
                    let _ = window.eval(format!("fromTray('{id}')"));
                }
                _ => {}
            }
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                if let Some(window) = tray.app_handle().get_webview_window("main") {
                    show(&window);
                }
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}
