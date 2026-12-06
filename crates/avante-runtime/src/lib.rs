//! The async spine of Avante Engine.
//!
//! `avante-engine` is the deterministic world: one fixed step, no I/O, no
//! clock, no allocation beyond what a frame needs. This crate is everything the
//! world does *around* the step — asset streaming, background media work, a
//! command bus, telemetry sockets, cancellation on unmount — written once and
//! compiled for two very different schedulers:
//!
//! | Target | Tasks | Timers | Blocking work |
//! | --- | --- | --- | --- |
//! | native (`tokio`) | work-stealing multi-thread pool | `tokio::time` | `spawn_blocking` on the pool |
//! | `wasm32` (`wasm-bindgen-futures`) | microtask queue | host `setTimeout` | inline, after a yield |
//!
//! Nothing here is browser-specific or OS-specific at the call site: a subsystem
//! asks `rt::spawn`, `rt::sleep_ms` or `rt::Channel` and the same code runs on a
//! Tauri backend, a Linux server, an Android app and a Web Worker.
//!
//! ```
//! use avante_runtime::{Channel, CancellationToken};
//!
//! let channel = Channel::<u32>::new(16);
//! channel.send(7).expect("the channel is open");
//! assert_eq!(channel.try_recv(), Some(7));
//!
//! let token = CancellationToken::new();
//! token.cancel();
//! assert!(token.is_cancelled());
//! ```

pub mod jobs;
pub mod media;
pub mod rt;

pub use jobs::{Job, JobId, JobQueue, Workload};
pub use media::{downmix, mean_abs_diff, peaks, rms, scene_cuts};
pub use rt::{
    sleep_ms, spawn, spawn_blocking, CancellationToken, Channel, Hub, Watch, TICK_MS,
};

/// Native-only: drive a future to completion on a fresh multi-threaded runtime.
/// Absent on `wasm32` on purpose — a browser must never block its event loop.
#[cfg(not(target_arch = "wasm32"))]
pub use rt::{block_on, interval, timeout, Interval};
