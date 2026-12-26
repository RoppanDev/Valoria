use axum::{
    extract::{DefaultBodyLimit, Path},
    http::StatusCode,
    response::Html,
    routing::{get, post},
    Json, Router,
};
use serde_json::{json, Value};
use std::{fs, io, path::PathBuf};
use tower_http::services::ServeDir;

/// Mengembalikan jalur direktori utama repositori Valoria.
fn root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..")
}

/// Memetakan jenis konten ke subfolder, akhiran berkas, dan penanda format JSON.
fn kind_info(kind: &str) -> Option<(&'static str, &'static str, &'static str)> {
    match kind {
        "characters" => Some(("characters", ".character.json", "valoria")),
        "creatures" => Some(("creatures", ".creature.json", "valoriaCreature")),
        _ => None,
    }
}

/// Memvalidasi agar ID berkas aman dan hanya berisi karakter yang diizinkan.
fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 40
        && id
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_' || c == '-')
}

/// Membaca daftar ID konten yang valid pada subfolder tertentu.
fn list_ids(folder: &str, suffix: &str) -> io::Result<Vec<String>> {
    let dir = root().join("content").join(folder);
    if !dir.exists() {
        return Ok(Vec::new());
    }
    let mut ids: Vec<String> = fs::read_dir(dir)?
        .filter_map(|entry| entry.ok()?.file_name().into_string().ok())
        .filter_map(|name| name.strip_suffix(suffix).map(String::from))
        .filter(|id| valid_id(id))
        .collect();
    ids.sort();
    Ok(ids)
}

/// Memperbarui content/manifest.json secara atomik untuk seluruh jenis konten aktif.
fn write_manifest() -> io::Result<()> {
    let content_dir = root().join("content");
    fs::create_dir_all(&content_dir)?;
    let characters = list_ids("characters", ".character.json")?;
    let creatures = list_ids("creatures", ".creature.json")?;
    let manifest = json!({
        "characters": characters,
        "creatures": creatures
    });
    let file = content_dir.join("manifest.json");
    let tmp = content_dir.join("manifest.json.tmp");
    fs::write(&tmp, manifest.to_string())?;
    fs::rename(&tmp, &file)
}

/// Menampilkan halaman indeks sederhana untuk mengakses permainan dan seluruh studio.
async fn home() -> Html<&'static str> {
    Html(
        r#"<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Valoria Local Server</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#e2e8f0;font-family:system-ui,sans-serif}
    .card{width:min(420px,90vw);padding:24px;border-radius:14px;background:#1e293b;border:1px solid #334155}
    h1{margin:0 0 14px;font-size:20px;color:#fde68a}
    a{display:block;margin:8px 0;padding:12px 14px;border-radius:10px;background:#0f172a;color:#e2e8f0;text-decoration:none;border:1px solid #334155}
    a:hover{border-color:#059669;background:#112238}
  </style>
</head>
<body>
  <main class="card">
    <h1>Valoria Local Server</h1>
    <a href="/valoria_survivor.html">Game: valoria_survivor.html</a>
    <a href="/valoria_character_studio.html">Studio Karakter: valoria_character_studio.html</a>
    <a href="/Valoria_Creature_Studio.html">Studio Monster: Valoria_Creature_Studio.html</a>
    <a href="/valoria_map_studio.html">Studio Map: valoria_map_studio.html</a>
  </main>
</body>
</html>"#,
    )
}

/// Menyimpan payload JSON dari studio ke direktori content/ beserta cadangan berkas lama.
async fn save(
    Path((kind, id)): Path<(String, String)>,
    Json(data): Json<Value>,
) -> (StatusCode, String) {
    let Some((folder, suffix, marker)) = kind_info(&kind) else {
        return (StatusCode::NOT_FOUND, "jenis tidak dikenal".into());
    };
    if !valid_id(&id) {
        return (
            StatusCode::BAD_REQUEST,
            "nama hanya boleh a-z, 0-9, - dan _".into(),
        );
    }
    if data.get(marker).and_then(Value::as_i64) != Some(1) {
        return (StatusCode::BAD_REQUEST, "format data salah".into());
    }
    let dir = root().join("content").join(folder);
    let file = dir.join(format!("{id}{suffix}"));
    let result = (|| -> io::Result<()> {
        fs::create_dir_all(&dir)?;
        if file.exists() {
            fs::copy(&file, file.with_extension("json.bak"))?;
        }
        let tmp = file.with_extension("json.tmp");
        fs::write(&tmp, data.to_string())?;
        fs::rename(&tmp, &file)?;
        write_manifest()
    })();
    match result {
        Ok(()) => (StatusCode::OK, format!("content/{folder}/{id}{suffix}")),
        Err(e) => (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()),
    }
}

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/", get(home))
        .route("/api/save/:kind/:id", post(save))
        .nest_service("/content", ServeDir::new(root().join("content")))
        .fallback_service(ServeDir::new(root().join("dist")))
        .layer(DefaultBodyLimit::max(32 * 1024 * 1024));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:8000")
        .await
        .expect("port 8000 sedang dipakai");
    println!("Valoria jalan di http://127.0.0.1:8000");
    axum::serve(listener, app).await.expect("server berhenti");
}
