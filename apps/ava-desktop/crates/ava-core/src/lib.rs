//! Ava desktop core.
//!
//! Everything the GUI and the engine sidecar share lives here and is testable
//! without a window, a network or a clock. The four invariants of the desktop
//! pass are represented here as pure functions where possible:
//!
//! 1. a clean machine opens the app with zero manual steps (see `bundle`);
//! 2. every runtime dependency is inside the installer (see `bundle`);
//! 3. the app starts and stays usable offline (see `chat` with no transport);
//! 4. no file is written outside the install folder and the user data folder
//!    (every writer takes a `UserPaths` root and nothing else).

pub mod apps;
pub mod bundle;
pub mod chat;
pub mod memory;
pub mod models;
pub mod paths;
pub mod theme;
pub mod thread;
pub mod time;
pub mod update;
pub mod watchers;

pub const VERSION: &str = env!("CARGO_PKG_VERSION");
