#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
// Thin container: sur:// protocol serves signed slot, else bundled resources;
// /news/* is NOT intercepted from bundle — bundle fetches live https news URL
// (builder rewrites news base for containers, see CONTRACT.md). UNCOMPILED here;
// Tauri 2 protocol API to be confirmed at first CI compile.
mod sur;
use std::sync::Mutex;
use tauri::Manager;
// Iris desktop bridges. WebRTC/getUserMedia: WebView2 (Windows) and
// WKWebView (macOS) support it with OS permission prompts (macOS needs
// NSMicrophoneUsageDescription/NSCameraUsageDescription in bundle plist -
// add at signing time); WebKitGTK (Linux) getUserMedia is commonly
// unavailable/permission-gated - device-verify, do not claim Linux calls.
// Audio routing is OS-owned on desktop: set_audio_route reports that
// honestly instead of faking a switch. tel:/sms: = OS handler handoff.
#[tauri::command]
fn iris_handoff(uri: String) -> bool {
  if !(uri.starts_with("tel:") || uri.starts_with("sms:") || uri.starts_with("mailto:")) {
    return false;
  }
  #[cfg(target_os = "windows")]
  let r = std::process::Command::new("cmd").args(["/C", "start", "", &uri]).spawn();
  #[cfg(target_os = "macos")]
  let r = std::process::Command::new("open").arg(&uri).spawn();
  #[cfg(not(any(target_os = "windows", target_os = "macos")))]
  let r = std::process::Command::new("xdg-open").arg(&uri).spawn();
  r.is_ok()
}
#[tauri::command]
fn iris_set_audio_route(route: String) -> String {
  let _ = route;
  "os-owned".into() // desktop route picker is the OS sound settings
}
#[tauri::command]
fn iris_platform() -> String { "desktop-sur".into() }
fn main() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![iris_handoff, iris_set_audio_route, iris_platform])
    .setup(|app| {
      let root = app.path().app_data_dir()?.join("sur");
      let bundled: serde_json::Value = std::fs::read(
          app.path().resource_dir()?.join("bundled/bundled-release.json"))
        .ok().and_then(|d| serde_json::from_slice(&d).ok())
        .unwrap_or(serde_json::json!({"releaseId":"","buildNumber":0}));
      let mut s = sur::Sur::open(root,
        bundled["releaseId"].as_str().unwrap_or(""),
        bundled["buildNumber"].as_u64().unwrap_or(0));
      s.on_boot();
      // Launch-only check on a thread; staged bundle applies next launch.
      std::thread::spawn(move || { let mut s = s; let _ = s.check(); });
      Ok(())
    })
    .register_uri_scheme_protocol("sur", |ctx, req| {
      let path = req.uri().path().trim_start_matches('/');
      let path = if path.is_empty() { "index.html" } else { path };
      let data = ctx.app_handle().path().app_data_dir().ok()
        .and_then(|d| { // newest complete slot, else bundled
          let st: serde_json::Value = std::fs::read(d.join("sur/state.json")).ok()
            .and_then(|x| serde_json::from_slice(&x).ok())?;
          let id = st.get("provisional").and_then(|v| v.as_str())
            .or_else(|| st["current"].as_str())?;
          std::fs::read(d.join("sur/slots").join(id).join(path)).ok() })
        .or_else(|| ctx.app_handle().path().resource_dir().ok()
          .and_then(|d| std::fs::read(d.join("bundled").join(path)).ok()));
      match data {
        Some(d) => tauri::http::Response::builder()
          .header("Content-Type", mime(path)).body(d).unwrap(),
        None => tauri::http::Response::builder().status(404).body(vec![]).unwrap(),
      }
    })
    .run(tauri::generate_context!())
    .expect("iris");
}
fn mime(p:&str)->&'static str{ if p.ends_with(".html"){"text/html"}
  else if p.ends_with(".js"){"text/javascript"} else if p.ends_with(".css"){"text/css"}
  else if p.ends_with(".json"){"application/json"} else if p.ends_with(".svg"){"image/svg+xml"}
  else if p.ends_with(".mjs"){"text/javascript"} else if p.ends_with(".wasm"){"application/wasm"} else if p.ends_with(".jpg"){"image/jpeg"} else if p.ends_with(".webp"){"image/webp"} else {"application/octet-stream"} }
// Health: bundle calls window.__TAURI__-free beacon sur://localhost/__health_ok is
// deliberately NOT implemented as GET (spoofable by remote content). CI integration
// step: Tauri command health_ok invoked only from sur:// origin + timeout rollback
// in setup. Flagged in RESULTS as desktop TODO before ship, not faked.
static _UNUSED: Mutex<()> = Mutex::new(());
