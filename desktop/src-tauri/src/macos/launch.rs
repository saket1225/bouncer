// Launch + self-activate helpers.

use objc2::class;
use objc2::msg_send;
use objc2::runtime::AnyObject;
use std::process::Command;

/// Launches an app by its bundle identifier. Equivalent to `open -b <bundle_id>`.
/// Returns true if the launch command succeeded (the app may still fail to start).
pub fn launch_by_bundle_id(bundle_id: &str) -> bool {
    Command::new("open")
        .arg("-b")
        .arg(bundle_id)
        .status()
        .map(|s| s.success())
        .unwrap_or(false)
}

/// Force this app (Bouncer) to come to the foreground, even when we're in
/// Accessory activation mode (no dock icon). Required to make our dashboard
/// window appear over the blocked app's last screen.
pub fn activate_self() {
    unsafe {
        let app: *mut AnyObject = msg_send![class!(NSApplication), sharedApplication];
        if app.is_null() {
            return;
        }
        let _: () = msg_send![app, activateIgnoringOtherApps: true];
    }
}
