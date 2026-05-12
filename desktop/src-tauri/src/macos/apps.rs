use crate::types::InstalledApp;
use anyhow::Result;
use objc2::class;
use objc2::msg_send;
use objc2::runtime::AnyObject;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

const SEARCH_ROOTS: &[&str] = &[
    "/Applications",
    "/Applications/Utilities",
    "/System/Applications",
    "/System/Applications/Utilities",
];

/// Enumerates user-visible apps from the standard install locations.
pub fn list_installed() -> Result<Vec<InstalledApp>> {
    let mut out = Vec::new();
    let mut seen = HashSet::new();

    let mut roots: Vec<PathBuf> = SEARCH_ROOTS.iter().map(PathBuf::from).collect();
    if let Some(home) = dirs::home_dir() {
        roots.push(home.join("Applications"));
    }

    for root in roots {
        walk(&root, &mut out, &mut seen, 0);
    }

    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(out)
}

fn walk(dir: &Path, out: &mut Vec<InstalledApp>, seen: &mut HashSet<String>, depth: u32) {
    if depth > 3 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let is_app = path
            .extension()
            .and_then(|s| s.to_str())
            .map(|s| s.eq_ignore_ascii_case("app"))
            .unwrap_or(false);
        if is_app {
            if let Some(app) = read_app(&path) {
                if seen.insert(app.bundle_id.clone()) {
                    out.push(app);
                }
            }
        } else if path.is_dir() {
            // Some apps nest inside vendor folders (e.g., Adobe).
            walk(&path, out, seen, depth + 1);
        }
    }
}

fn read_app(path: &Path) -> Option<InstalledApp> {
    let plist_path = path.join("Contents/Info.plist");
    let value = plist::Value::from_file(&plist_path).ok()?;
    let dict = value.into_dictionary()?;

    // Skip background-only and helper apps.
    if dict.get("LSUIElement").and_then(|v| v.as_boolean()).unwrap_or(false) {
        return None;
    }
    if dict.get("LSBackgroundOnly").and_then(|v| v.as_boolean()).unwrap_or(false) {
        return None;
    }

    let bundle_id = dict.get("CFBundleIdentifier")?.as_string()?.to_string();
    let name = dict
        .get("CFBundleDisplayName")
        .or_else(|| dict.get("CFBundleName"))
        .and_then(|v| v.as_string())
        .map(|s| s.to_string())
        .or_else(|| {
            path.file_stem()
                .and_then(|s| s.to_str())
                .map(|s| s.to_string())
        })?;

    let icon_data_url = load_icon_data_url(path, &dict);

    Some(InstalledApp {
        bundle_id,
        name,
        icon_data_url,
        path: path.to_string_lossy().to_string(),
    })
}

fn load_icon_data_url(app_path: &Path, dict: &plist::Dictionary) -> Option<String> {
    let icon_name = dict
        .get("CFBundleIconFile")
        .and_then(|v| v.as_string())
        .map(|s| s.to_string())
        .or_else(|| Some("AppIcon".to_string()))?;
    let resources = app_path.join("Contents/Resources");
    let candidates = [
        resources.join(&icon_name),
        resources.join(format!("{icon_name}.icns")),
    ];
    for icns in &candidates {
        if icns.exists() {
            if let Some(bytes) = icns_to_png(icns) {
                use base64::Engine;
                let b64 = base64::engine::general_purpose::STANDARD.encode(&bytes);
                return Some(format!("data:image/png;base64,{b64}"));
            }
        }
    }
    None
}

const NS_BITMAP_IMAGE_FILE_TYPE_PNG: u64 = 4;

fn icns_to_png(path: &Path) -> Option<Vec<u8>> {
    let path_str = path.to_str()?;
    let cstring = std::ffi::CString::new(path_str).ok()?;
    unsafe {
        // NSString *path = [NSString stringWithUTF8String:...];
        let ns_path: *mut AnyObject = msg_send![class!(NSString), stringWithUTF8String: cstring.as_ptr()];
        if ns_path.is_null() {
            return None;
        }
        // NSImage *image = [[NSImage alloc] initWithContentsOfFile:path];
        let image_alloc: *mut AnyObject = msg_send![class!(NSImage), alloc];
        let image: *mut AnyObject = msg_send![image_alloc, initWithContentsOfFile: ns_path];
        if image.is_null() {
            return None;
        }
        // NSData *tiff = [image TIFFRepresentation];
        let tiff: *mut AnyObject = msg_send![image, TIFFRepresentation];
        if tiff.is_null() {
            return None;
        }
        // NSBitmapImageRep *rep = [NSBitmapImageRep imageRepWithData:tiff];
        let rep: *mut AnyObject = msg_send![class!(NSBitmapImageRep), imageRepWithData: tiff];
        if rep.is_null() {
            return None;
        }
        // NSData *png = [rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
        let empty_dict: *mut AnyObject = msg_send![class!(NSDictionary), dictionary];
        let png: *mut AnyObject = msg_send![rep, representationUsingType: NS_BITMAP_IMAGE_FILE_TYPE_PNG properties: empty_dict];
        if png.is_null() {
            // Some helper paths fail; ignore silently.
            return None;
        }
        let bytes: *const u8 = msg_send![png, bytes];
        let len: usize = msg_send![png, length];
        if bytes.is_null() || len == 0 {
            return None;
        }
        let slice = std::slice::from_raw_parts(bytes, len);
        Some(slice.to_vec())
    }
}

