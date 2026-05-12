// Prevents an extra console window on Windows in release. macOS-only project, but
// keeping the attribute means we don't have to special-case the file.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    bouncer_app_lib::run()
}
