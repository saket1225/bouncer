use objc2::class;
use objc2::msg_send;
use objc2::runtime::AnyObject;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FrontmostApp {
    pub bundle_id: String,
    pub name: String,
    pub pid: i32,
}

pub(crate) unsafe fn nsstring_to_string(s: *mut AnyObject) -> Option<String> {
    if s.is_null() {
        return None;
    }
    let cstr: *const std::os::raw::c_char = msg_send![s, UTF8String];
    if cstr.is_null() {
        return None;
    }
    Some(std::ffi::CStr::from_ptr(cstr).to_string_lossy().into_owned())
}

/// Reads the currently frontmost (active) app via NSWorkspace.
/// Returns None if Bouncer can't see it (rare — e.g., during a Mission Control swap).
pub fn frontmost() -> Option<FrontmostApp> {
    unsafe {
        let workspace: *mut AnyObject = msg_send![class!(NSWorkspace), sharedWorkspace];
        if workspace.is_null() {
            return None;
        }
        let app: *mut AnyObject = msg_send![workspace, frontmostApplication];
        if app.is_null() {
            return None;
        }
        let bid: *mut AnyObject = msg_send![app, bundleIdentifier];
        let bundle_id = nsstring_to_string(bid)?;
        let name_ptr: *mut AnyObject = msg_send![app, localizedName];
        let name = nsstring_to_string(name_ptr).unwrap_or_else(|| bundle_id.clone());
        let pid: i32 = msg_send![app, processIdentifier];
        Some(FrontmostApp {
            bundle_id,
            name,
            pid,
        })
    }
}
