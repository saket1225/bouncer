use crate::macos::workspace::nsstring_to_string;
use objc2::class;
use objc2::msg_send;
use objc2::runtime::AnyObject;

/// Sends NSRunningApplication.terminate() to all running apps with this bundle id.
/// Returns true if at least one app was found and asked to quit.
pub fn terminate_by_bundle_id(bundle_id: &str) -> bool {
    unsafe {
        let workspace: *mut AnyObject = msg_send![class!(NSWorkspace), sharedWorkspace];
        if workspace.is_null() {
            return false;
        }
        let apps: *mut AnyObject = msg_send![workspace, runningApplications];
        if apps.is_null() {
            return false;
        }
        let count: usize = msg_send![apps, count];
        let mut any = false;
        for i in 0..count {
            let app: *mut AnyObject = msg_send![apps, objectAtIndex: i];
            if app.is_null() {
                continue;
            }
            let bid: *mut AnyObject = msg_send![app, bundleIdentifier];
            if let Some(s) = nsstring_to_string(bid) {
                if s == bundle_id {
                    let _: bool = msg_send![app, terminate];
                    any = true;
                }
            }
        }
        any
    }
}

/// Sends terminate() to the app with the given pid, if it exists.
pub fn terminate_by_pid(pid: i32) -> bool {
    unsafe {
        let cls = class!(NSRunningApplication);
        let app: *mut AnyObject = msg_send![cls, runningApplicationWithProcessIdentifier: pid];
        if app.is_null() {
            return false;
        }
        let _: bool = msg_send![app, terminate];
        true
    }
}
