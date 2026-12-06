//! One async vocabulary, two schedulers.
//!
//! The types below are the whole surface a subsystem needs. Each one is a thin
//! wrapper over either `tokio` (native) or the browser's own task queue
//! (`wasm32`), and the wrapper is chosen at compile time — there is no runtime
//! branch and therefore no way for the wrong scheduler to be picked up.

/// The cadence an interval-driven subsystem should ask for. Eight milliseconds
/// is a 120 Hz opportunity without claiming a frame it may not get.
pub const TICK_MS: u64 = 8;

/* ------------------------------------------------------------------------- */
/* channels                                                                  */
/* ------------------------------------------------------------------------- */

#[cfg(not(target_arch = "wasm32"))]
mod chan {
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::Arc;
    use tokio::sync::{mpsc, Mutex, Notify};

    /// An unbounded multi-producer / single-consumer queue that works on both
    /// targets. Native callers get tokio's channel; the `close` flag and the
    /// `Notify` exist so a closed channel wakes its reader instead of hanging,
    /// which is what an unmounting UI needs.
    pub struct Channel<T> {
        tx: mpsc::UnboundedSender<T>,
        rx: Arc<Mutex<mpsc::UnboundedReceiver<T>>>,
        closed: Arc<AtomicBool>,
        wake: Arc<Notify>,
    }

    impl<T> Clone for Channel<T> {
        fn clone(&self) -> Self {
            Channel {
                tx: self.tx.clone(),
                rx: self.rx.clone(),
                closed: self.closed.clone(),
                wake: self.wake.clone(),
            }
        }
    }

    impl<T> Channel<T> {
        /// `capacity` is accepted for a symmetric API; the queue itself grows on
        /// demand, and back-pressure belongs to the subsystem that owns it.
        pub fn new(_capacity: usize) -> Self {
            let (tx, rx) = mpsc::unbounded_channel();
            Channel {
                tx,
                rx: Arc::new(Mutex::new(rx)),
                closed: Arc::new(AtomicBool::new(false)),
                wake: Arc::new(Notify::new()),
            }
        }

        pub fn send(&self, value: T) -> Result<(), T> {
            if self.closed.load(Ordering::Relaxed) {
                return Err(value);
            }
            self.tx.send(value).map_err(|error| error.0)
        }

        pub fn close(&self) {
            self.closed.store(true, Ordering::Relaxed);
            self.wake.notify_one();
        }

        pub fn is_closed(&self) -> bool {
            self.closed.load(Ordering::Relaxed)
        }

        pub fn try_recv(&self) -> Option<T> {
            match self.rx.try_lock() {
                Ok(mut rx) => rx.try_recv().ok(),
                // The reader is mid-await; treat it as empty rather than block.
                Err(_) => None,
            }
        }

        pub async fn recv(&self) -> Option<T> {
            let mut rx = self.rx.lock().await;
            if let Ok(value) = rx.try_recv() {
                return Some(value);
            }
            if self.closed.load(Ordering::Relaxed) {
                return None;
            }
            tokio::select! {
                value = rx.recv() => value,
                // `notify_one` stores a permit, so a close that landed between
                // the load above and this await still resolves immediately.
                _ = self.wake.notified() => None,
            }
        }
    }
}

#[cfg(target_arch = "wasm32")]
mod chan {
    use std::cell::{Cell, RefCell};
    use std::collections::VecDeque;
    use std::future::Future;
    use std::pin::Pin;
    use std::rc::Rc;
    use std::task::{Context, Poll, Waker};

    struct Inner<T> {
        queue: RefCell<VecDeque<T>>,
        waker: RefCell<Option<Waker>>,
        closed: Cell<bool>,
    }

    /// The browser mirror of the native channel: one queue, one waker. A wasm
    /// module has a single thread, so `Rc` and `RefCell` are the whole story.
    pub struct Channel<T> {
        inner: Rc<Inner<T>>,
    }

    impl<T> Clone for Channel<T> {
        fn clone(&self) -> Self {
            Channel { inner: Rc::clone(&self.inner) }
        }
    }

    impl<T> Channel<T> {
        pub fn new(_capacity: usize) -> Self {
            Channel {
                inner: Rc::new(Inner {
                    queue: RefCell::new(VecDeque::new()),
                    waker: RefCell::new(None),
                    closed: Cell::new(false),
                }),
            }
        }

        pub fn send(&self, value: T) -> Result<(), T> {
            if self.inner.closed.get() {
                return Err(value);
            }
            self.inner.queue.borrow_mut().push_back(value);
            if let Some(waker) = self.inner.waker.borrow_mut().take() {
                waker.wake();
            }
            Ok(())
        }

        pub fn close(&self) {
            self.inner.closed.set(true);
            if let Some(waker) = self.inner.waker.borrow_mut().take() {
                waker.wake();
            }
        }

        pub fn is_closed(&self) -> bool {
            self.inner.closed.get()
        }

        pub fn try_recv(&self) -> Option<T> {
            self.inner.queue.borrow_mut().pop_front()
        }

        pub async fn recv(&self) -> Option<T> {
            Recv { channel: self.clone() }.await
        }
    }

    struct Recv<T> {
        channel: Channel<T>,
    }

    impl<T> Future for Recv<T> {
        type Output = Option<T>;

        fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Option<T>> {
            let this = self.get_mut();
            if let Some(value) = this.channel.inner.queue.borrow_mut().pop_front() {
                return Poll::Ready(Some(value));
            }
            if this.channel.inner.closed.get() {
                return Poll::Ready(None);
            }
            *this.channel.inner.waker.borrow_mut() = Some(cx.waker().clone());
            Poll::Pending
        }
    }
}

pub use chan::Channel;

/* ------------------------------------------------------------------------- */
/* hub: one publisher, many subscribers                                      */
/* ------------------------------------------------------------------------- */

/// A typed event bus built out of channels. `publish` clones the event per
/// subscriber and forgets a subscriber whose channel has been closed, so a
/// surface that unmounts leaves nothing behind.
pub struct Hub<T> {
    subscribers: std::sync::Arc<std::sync::Mutex<Vec<Channel<T>>>>,
}

impl<T: Clone> Default for Hub<T> {
    fn default() -> Self {
        Hub::new()
    }
}

impl<T: Clone> Hub<T> {
    pub fn new() -> Self {
        Hub { subscribers: std::sync::Arc::new(std::sync::Mutex::new(Vec::new())) }
    }

    pub fn subscribe(&self) -> Channel<T> {
        let channel = Channel::new(32);
        self.subscribers
            .lock()
            .expect("hub lock")
            .push(channel.clone());
        channel
    }

    /// How many events were delivered. A closed subscriber is dropped here,
    /// which is the only place the list shrinks.
    pub fn publish(&self, event: T) -> usize {
        let mut delivered = 0;
        self.subscribers
            .lock()
            .expect("hub lock")
            .retain(|channel| match channel.send(event.clone()) {
                Ok(()) => {
                    delivered += 1;
                    true
                }
                Err(_) => false,
            });
        delivered
    }

    pub fn subscribers(&self) -> usize {
        self.subscribers.lock().expect("hub lock").len()
    }
}

/* ------------------------------------------------------------------------- */
/* watch: the latest value, plus a nudge when it changes                     */
/* ------------------------------------------------------------------------- */

/// A last-value cell. A HUD reads `get` every frame for free; a slower consumer
/// awaits `changed` and is woken only when something actually moved.
pub struct Watch<T> {
    value: std::sync::Arc<std::sync::Mutex<T>>,
    signal: Channel<T>,
}

impl<T: Clone> Watch<T> {
    pub fn new(initial: T) -> Self {
        Watch {
            value: std::sync::Arc::new(std::sync::Mutex::new(initial)),
            signal: Channel::new(4),
        }
    }

    pub fn set(&self, next: T) {
        *self.value.lock().expect("watch lock") = next.clone();
        let _ = self.signal.send(next);
    }

    pub fn get(&self) -> T {
        self.value.lock().expect("watch lock").clone()
    }

    /// Resolve with the next published value, or with the current one if the
    /// watch has been closed.
    pub async fn changed(&self) -> T {
        match self.signal.recv().await {
            Some(value) => value,
            None => self.get(),
        }
    }

    pub fn close(&self) {
        self.signal.close();
    }
}

/* ------------------------------------------------------------------------- */
/* cancellation                                                              */
/* ------------------------------------------------------------------------- */

/// The handle a long job holds so an unmounting UI can stop it. Cheap to clone,
/// safe to cancel twice, and it wakes every waiter.
#[derive(Clone)]
pub struct CancellationToken {
    flag: std::sync::Arc<std::sync::atomic::AtomicBool>,
    hub: std::sync::Arc<Hub<()>>,
}

impl Default for CancellationToken {
    fn default() -> Self {
        CancellationToken::new()
    }
}

impl CancellationToken {
    pub fn new() -> Self {
        CancellationToken {
            flag: std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false)),
            hub: std::sync::Arc::new(Hub::new()),
        }
    }

    pub fn cancel(&self) {
        self.flag
            .store(true, std::sync::atomic::Ordering::Release);
        self.hub.publish(());
    }

    pub fn is_cancelled(&self) -> bool {
        self.flag.load(std::sync::atomic::Ordering::Acquire)
    }

    /// Resolve once cancelled — immediately if it already is.
    pub async fn cancelled(&self) {
        if self.is_cancelled() {
            return;
        }
        let subscription = self.hub.subscribe();
        // Subscribe first, then look again: a cancel that landed in between is
        // caught by the publish that already happened *and* by this read.
        if self.is_cancelled() {
            return;
        }
        let _ = subscription.recv().await;
    }
}

/* ------------------------------------------------------------------------- */
/* tasks, timers, blocking work                                              */
/* ------------------------------------------------------------------------- */

#[cfg(not(target_arch = "wasm32"))]
mod platform {
    use std::future::Future;
    use std::time::Duration;

    /// Hand a future to tokio's work-stealing pool.
    pub fn spawn<F>(future: F)
    where
        F: Future + Send + 'static,
        F::Output: Send + 'static,
    {
        let _ = tokio::spawn(future);
    }

    /// CPU-bound media, physics or asset work: off the reactor, onto the pool.
    pub async fn spawn_blocking<F, T>(task: F) -> Option<T>
    where
        F: FnOnce() -> T + Send + 'static,
        T: Send + 'static,
    {
        tokio::task::spawn_blocking(task).await.ok()
    }

    pub async fn sleep_ms(ms: u64) {
        tokio::time::sleep(Duration::from_millis(ms)).await;
    }

    pub use tokio::time::{interval, timeout, Interval};

    /// Drive a future to completion. Used by the CLI, the benchmarks and any
    /// native host that is not already inside a runtime.
    pub fn block_on<F: Future>(future: F) -> F::Output {
        match tokio::runtime::Handle::try_current() {
            Ok(handle) => handle.block_on(future),
            Err(_) => tokio::runtime::Builder::new_multi_thread()
                .enable_all()
                .build()
                .expect("avante-runtime: cannot build a tokio runtime")
                .block_on(future),
        }
    }
}

#[cfg(target_arch = "wasm32")]
mod platform {
    use std::future::Future;
    use wasm_bindgen::JsCast;

    /// Hand a future to the microtask queue. Browser work is never `Send` and
    /// never leaves the thread it was created on.
    ///
    /// The future is wrapped rather than passed straight through: the host's
    /// `spawn_local` insists on `Output = ()`, and the native side drops the
    /// join handle, so both targets have always ignored the result. One
    /// signature, one meaning.
    pub fn spawn<F>(future: F)
    where
        F: Future + 'static,
    {
        wasm_bindgen_futures::spawn_local(async move {
            let _ = future.await;
        });
    }

    /// There are no threads to block, so the work runs inline after one yield.
    /// A subsystem that must not stall a frame should chunk its own loop and
    /// await between chunks.
    pub async fn spawn_blocking<F, T>(task: F) -> Option<T>
    where
        F: FnOnce() -> T + 'static,
    {
        yield_to_host().await;
        Some(task())
    }

    async fn yield_to_host() {
        let promise = js_sys::Promise::resolve(&wasm_bindgen::JsValue::UNDEFINED);
        let _ = wasm_bindgen_futures::JsFuture::from(promise).await;
    }

    pub async fn sleep_ms(ms: u64) {
        let promise = js_sys::Promise::new(&mut |resolve, _reject| {
            let global = js_sys::global();
            let set_timeout = js_sys::Reflect::get(
                &global,
                &wasm_bindgen::JsValue::from_str("setTimeout"),
            );
            if let Ok(value) = set_timeout {
                if let Ok(func) = value.dyn_into::<js_sys::Function>() {
                    let _ = func.call2(
                        &global,
                        &resolve,
                        &wasm_bindgen::JsValue::from_f64(ms as f64),
                    );
                }
            }
        });
        let _ = wasm_bindgen_futures::JsFuture::from(promise).await;
    }
}

pub use platform::{sleep_ms, spawn, spawn_blocking};

#[cfg(not(target_arch = "wasm32"))]
pub use platform::{block_on, interval, timeout, Interval};
