#!/usr/bin/env python3
"""Pasang server Simpan (Rust) + tombol "Simpan ke Proyek" di studio karakter."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

CARGO = '''[package]
name = "valoria-server"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1", features = ["macros", "rt-multi-thread", "net"] }
tower-http = { version = "0.5", features = ["fs"] }
serde_json = "1"
'''

MAIN = r'''use axum::{extract::{DefaultBodyLimit, Path}, http::StatusCode, routing::post, Json, Router};
use serde_json::{json, Value};
use std::{fs, io, path::PathBuf};
use tower_http::services::ServeDir;

fn root() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..")
}

/// kind -> (folder, akhiran file, penanda format)
fn kind_info(kind: &str) -> Option<(&'static str, &'static str, &'static str)> {
    match kind {
        "characters" => Some(("characters", ".character.json", "valoria")),
        _ => None,
    }
}

fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 40 && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_' || c == '-')
}

fn write_manifest() -> io::Result<()> {
    let dir = root().join("content/characters");
    let mut ids: Vec<String> = fs::read_dir(dir)?
        .filter_map(|e| e.ok()?.file_name().into_string().ok())
        .filter_map(|n| n.strip_suffix(".character.json").map(String::from))
        .collect();
    ids.sort();
    fs::write(root().join("content/manifest.json"), json!({ "characters": ids }).to_string())
}

async fn save(Path((kind, id)): Path<(String, String)>, Json(data): Json<Value>) -> (StatusCode, String) {
    let Some((folder, suffix, marker)) = kind_info(&kind) else {
        return (StatusCode::NOT_FOUND, "jenis tidak dikenal".into());
    };
    if !valid_id(&id) {
        return (StatusCode::BAD_REQUEST, "nama hanya boleh a-z, 0-9, - dan _".into());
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
        .route("/api/save/:kind/:id", post(save))
        .nest_service("/content", ServeDir::new(root().join("content")))
        .fallback_service(ServeDir::new(root().join("dist")))
        .layer(DefaultBodyLimit::max(32 * 1024 * 1024));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:8000").await.expect("port 8000 sedang dipakai");
    println!("Valoria jalan di http://127.0.0.1:8000");
    axum::serve(listener, app).await.expect("server berhenti");
}
'''

SNIPPET = '''  <!-- SIMPAN KE PROYEK (mulai) -->
  <div style="position:fixed;right:12px;bottom:12px;z-index:9999;display:flex;gap:6px">
    <input id="proj-name" value="hero" maxlength="40" aria-label="Nama file karakter"
      style="width:110px;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:6px 8px">
    <button id="proj-save" style="background:#059669;color:#fff;border:0;border-radius:8px;padding:6px 12px;cursor:pointer">Simpan ke Proyek</button>
  </div>
  <script>
    document.getElementById('proj-save').onclick = async () => {
      const id = document.getElementById('proj-name').value.trim().toLowerCase();
      try {
        const res = await fetch('/api/save/characters/' + encodeURIComponent(id), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildExportPayload())
        });
        const msg = await res.text();
        if (!res.ok) throw new Error(msg || res.status);
        markDirty(false);
        toast('Tersimpan: ' + msg, 'ok');
      } catch (e) {
        toast('Gagal simpan: ' + e.message, 'err', 4000);
      }
    };
  </script>
  <!-- SIMPAN KE PROYEK (selesai) -->
'''

def main():
    part = ROOT / "apps/studio-character/parts/020_15_animation_loop_dimulai_setelah.txt"
    data = part.read_bytes()
    server = ROOT / "tools/server"
    if b"SIMPAN KE PROYEK" not in data:
        if data.count(b"</body>") != 1:
            sys.exit("Tag </body> tidak sesuai dugaan, tidak ada yang diubah.")
        part.write_bytes(data.replace(b"</body>", SNIPPET.encode() + b"</body>"))
    (server / "src").mkdir(parents=True, exist_ok=True)
    (server / "Cargo.toml").write_text(CARGO)
    (server / "src/main.rs").write_text(MAIN, encoding="utf-8")
    ignore = ROOT / ".gitignore"
    old = ignore.read_text() if ignore.exists() else ""
    add = [x for x in ("tools/server/target/", "*.json.bak", "*.json.tmp") if x not in old.split()]
    if add:
        ignore.write_text(old + "".join(x + "\n" for x in add))
    print("Terpasang. Lanjut: python3 tools/build.py")

if __name__ == "__main__":
    main()
