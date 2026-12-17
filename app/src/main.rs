#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod discord;
mod marble;
mod meter;
mod tray;
mod update;

use tauri::{webview::NewWindowResponse, LogicalSize, Manager, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

// A fixed port keeps the same address every launch, which is what saved settings
// and (later) the Apple Music sign-in are tied to.
const PORT: u16 = 4320;

#[tauri::command]
fn window_action(window: WebviewWindow, action: &str) -> Result<(), String> {
    match action {
        "minimize" => window.minimize(),
        "maximize" if window.is_maximized().unwrap_or(false) => window.unmaximize(),
        "maximize" => window.maximize(),
        "fullscreen" => window.set_fullscreen(true),
        "windowed" => window.set_fullscreen(false),
        "close" => window.close(),
        _ => return Err(format!("unknown window action {action}")),
    }
    .map_err(|e| e.to_string())
}

/// Sidebar and Covers share the big window; Compact and the mini player are small ones.
#[tauri::command]
fn set_layout(window: WebviewWindow, layout: &str) -> Result<(), String> {
    let (size, min, resizable) = match layout {
        "mini" => ((400.0, 88.0), (400.0, 88.0), false),
        "compact" => ((400.0, 780.0), (360.0, 560.0), true),
        _ => ((1200.0, 780.0), (720.0, 520.0), true),
    };
    let set = || -> tauri::Result<()> {
        if window.is_maximized()? {
            window.unmaximize()?;
        }
        window.set_min_size(Some(LogicalSize::new(min.0, min.1)))?;
        window.set_size(LogicalSize::new(size.0, size.1))?;
        window.set_resizable(resizable)?;
        window.set_always_on_top(layout == "mini")
    };
    set().map_err(|e| e.to_string())
}

#[tauri::command]
fn show_playing(discord: State<discord::Discord>, song: discord::Song) {
    discord.show(song);
}

#[tauri::command]
fn clear_playing(discord: State<discord::Discord>) {
    discord.clear();
}

/// The Apple developer token. A token.txt next to the app wins and is kept for next time,
/// so updates never have to carry it. Only our own page gets to see it.
fn token(app: &tauri::AppHandle) -> String {
    let kept = app.path().app_config_dir().ok().map(|d| d.join("token.txt"));
    let read = |p: &std::path::Path| std::fs::read_to_string(p).ok().map(|t| t.trim().to_string()).filter(|t| !t.is_empty());
    let beside = std::env::current_exe().ok().and_then(|p| read(&p.with_file_name("token.txt")));
    if let (Some(t), Some(k)) = (&beside, &kept) {
        let _ = k.parent().map(std::fs::create_dir_all);
        let _ = std::fs::write(k, t);
    }
    beside.or_else(|| kept.as_deref().and_then(read)).unwrap_or_default()
}

fn from_apple(url: &tauri::Url) -> bool {
    url.scheme() == "https" && url.host_str().is_some_and(|h| h == "apple.com" || h.ends_with(".apple.com"))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window("main") {
                tray::show(&w);
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .register_uri_scheme_protocol("marble", |ctx, request| marble::serve(ctx.app_handle(), request.uri().path()))
        .manage(update::Ready::default())
        .manage(meter::Meter::default())
        .manage(tray::Background::default())
        .on_window_event(tray::on_close)
        .plugin(tauri_plugin_localhost::Builder::new(PORT).build())
        .manage(discord::Discord::start())
        .invoke_handler(tauri::generate_handler![window_action, set_layout, show_playing, clear_playing, update::check_update, update::install_update, meter::watch_level, tray::stay_in_background])
        .setup(|app| {
            tray::build(app.handle())?;
            let token = token(app.handle());
            let init = format!(
                "if (location.origin === 'http://localhost:{PORT}') {{ window.DEV_TOKEN = {}; window.MARBLE = {}; }}",
                serde_json::Value::String(token),
                serde_json::Value::String(marble::address(app.handle()))
            );
            let url = format!("http://localhost:{PORT}").parse().unwrap();
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title("cmf music")
                .inner_size(1200.0, 780.0)
                .min_inner_size(720.0, 520.0)
                .center()
                .decorations(false)
                .shadow(true)
                .initialization_script(&init)
                // Without this, every popup is blocked, including Apple's sign-in.
                .on_new_window(|url, _| if from_apple(&url) { NewWindowResponse::Allow } else { NewWindowResponse::Deny })
                .build()?;
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("could not start the app")
        .run(|_app, _event| {
            // On a Mac, clicking the Dock icon brings a closed window back.
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = _event {
                if let Some(w) = _app.get_webview_window("main") {
                    tray::show(&w);
                }
            }
        });
}
