//! Marble, a private style. Its pictures aren't in the app: they live in a "marble" folder next to token.txt,
//! so updates never carry them and a PC without the folder doesn't see the style at all.
use std::{fs, path::{Path, PathBuf}};
use tauri::{http::Response, AppHandle, Manager};

fn folder(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("marble"))
}

/// Where the page finds the style, or an empty string when this PC doesn't have it.
pub fn address(app: &AppHandle) -> String {
    let here = folder(app).is_some_and(|d| d.join("marble.css").is_file());
    match (here, cfg!(windows)) {
        (false, _) => "",
        (true, true) => "http://marble.localhost/",
        (true, false) => "marble://localhost/",
    }
    .into()
}

/// Plain file names only, so nothing outside the folder can be asked for.
fn allowed(name: &str) -> bool {
    !name.is_empty() && name.split('/').all(|part| {
        !part.is_empty() && !part.starts_with('.') && part.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '.')
    })
}

pub fn serve(app: &AppHandle, path: &str) -> Response<Vec<u8>> {
    let name = path.trim_start_matches('/');
    let file = folder(app).filter(|_| allowed(name)).and_then(|d| fs::read(d.join(name)).ok());
    let kind = match Path::new(name).extension().and_then(|e| e.to_str()) {
        Some("css") => "text/css",
        Some("jpg") => "image/jpeg",
        Some("png") => "image/png",
        Some("webp") => "image/webp",
        _ => "application/octet-stream",
    };
    let status = if file.is_some() { 200 } else { 404 };
    Response::builder().status(status).header("Content-Type", kind).body(file.unwrap_or_default()).unwrap()
}

#[cfg(test)]
mod tests {
    use super::allowed;

    #[test]
    fn stays_in_its_folder() {
        assert!(allowed("marble.css") && allowed("cut/apollo.webp") && allowed("slab-dark.jpg"));
        for bad in ["", "../token.txt", "cut/../../token.txt", "%2e%2e/token.txt", "C:/x", "cut//x", "..\\token.txt"] {
            assert!(!allowed(bad), "{bad}");
        }
    }
}
