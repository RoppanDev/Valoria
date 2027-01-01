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
        "studio" => Some(("studio", ".studio.json", "valoriaStudio")),
        "maps" => Some(("maps", ".map.json", "valoriaMap")),
        "equipment" => Some(("equipment", ".equipment.json", "valoriaEquipment")),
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

/// Membaca berkas JSON; None bila tidak ada atau rusak.
fn read_json(path: PathBuf) -> Option<Value> {
    serde_json::from_str(&fs::read_to_string(path).ok()?).ok()
}

/// Satu baris pada daftar aset bersama.
fn entry(kind: &str, id: &str, name: &str, path: &str) -> Value {
    json!({ "uid": format!("{kind}/{id}"), "kind": kind, "id": id, "name": name, "path": path })
}

/// Memperbarui content/manifest.json secara atomik: daftar per jenis + indeks semua aset.
fn write_manifest() -> io::Result<()> {
    let content_dir = root().join("content");
    fs::create_dir_all(&content_dir)?;
    let mut manifest = serde_json::Map::new();
    let mut assets = Vec::new();

    for kind in ["characters", "creatures", "maps"] {
        let Some((folder, suffix, _)) = kind_info(kind) else {
            continue;
        };
        let ids = list_ids(folder, suffix)?;
        for id in &ids {
            let path = format!("content/{folder}/{id}{suffix}");
            let data = read_json(root().join(&path));
            let name = data
                .as_ref()
                .and_then(|d| d.get("name"))
                .and_then(Value::as_str)
                .unwrap_or(id);
            assets.push(entry(kind, id, name, &path));
        }
        manifest.insert(kind.to_string(), json!(ids));
    }

    // Aset buatan Studio Map yang tersimpan di content/studio/library.studio.json
    let path = "content/studio/library.studio.json";
    if let Some(lib) = read_json(root().join(path)) {
        for (key, kind) in [("assets", "objects"), ("veg", "vegetation")] {
            for item in lib.get(key).and_then(Value::as_array).into_iter().flatten() {
                if let Some(id) = item.get("id").and_then(Value::as_str) {
                    let name = item.get("name").and_then(Value::as_str).unwrap_or(id);
                    assets.push(entry(kind, id, name, path));
                }
            }
        }
        if let Some(map) = lib.get("overrides").and_then(Value::as_object) {
            for id in map.keys() {
                assets.push(entry("overrides", id, id, path));
            }
        }
    }
    manifest.insert("assets".to_string(), Value::Array(assets));

    let file = content_dir.join("manifest.json");
    let tmp = content_dir.join("manifest.json.tmp");
    fs::write(&tmp, Value::Object(manifest).to_string())?;
    fs::rename(&tmp, &file)
}

/// Menampilkan launcher untuk permainan dan seluruh studio (isi halaman: src/launcher.html).
async fn home() -> Html<&'static str> {
    Html(include_str!("launcher.html"))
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
    if let Err(e) = write_manifest() {
        eprintln!("manifest.json gagal diperbarui: {e}");
    }
    let app = Router::new()
        .route("/", get(home))
        .route("/api/save/:kind/:id", post(save))
        .nest_service("/content", ServeDir::new(root().join("content")))
        .nest_service("/shared", ServeDir::new(root().join("shared")))
        .fallback_service(ServeDir::new(root().join("dist")))
        .layer(DefaultBodyLimit::max(32 * 1024 * 1024));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:8000")
        .await
        .expect("port 8000 sedang dipakai");
    println!("Valoria jalan di http://127.0.0.1:8000");
    axum::serve(listener, app).await.expect("server berhenti");
}
