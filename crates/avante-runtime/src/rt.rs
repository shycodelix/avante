//! One async vocabulary, two schedulers.
//!
//! The types below are the whole surface a subsystem needs. Each one is a thin
//! wrapper over either `tokio` (native) or the browser's own task queue
//! (`wasm32`), and the backend is chosen at compile time — there is no runtime
//! branch and therefore no way for the wrong scheduler to be picked up.

use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;

/// The cadence an interval-driven subsystem should ask for. Eight milliseconds
/// is a 120 Hz opportunity without claiming a frame it may not get.
pub const TICK_MS: u64 = 8;

/* ------------------------------------------------------------------------- */
/* backends (private)                                                        */
/* ------------------------------------------------------------------------- */

#[cfg(not(target_arch = "wasm32"))]
mod imp {
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::Arc;
    use tokio::sync::{mpsc, Mutex, Notify};

    /// Unbounded tokio queue. Capacity is the public wrapper's business; this
    /// type only has to move values and wake a reader when it is closed.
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
        pub fn new_unbounded() -> Self {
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
mod imp {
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

    /// The browser mirror of the native queue: one deque, one waker. A wasm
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
        pub fn new_unbounded() -> Self {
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

/* ------------------------------------------------------------------------- */
/* channels (public)                                                         */
/* ------------------------------------------------------------------------- */

/// A queue that behaves the same on both targets, with an optional capacity.
///
/// `Channel::new(0)` is unbounded. `Channel::bounded(n)` refuses a send that
/// would exceed `n` with `Err(value)` instead of growing — which is what a
/// telemetry producer under burst wants: the caller can coalesce or drop, and
/// memory stays flat. There is no blocking send on purpose; a browser has no
/// second thread to block, so a bounded channel has to be honest about it.
/// A channel with three ways to send, because a frame loop, a producer and a
/// shutdown path want different things from the same queue.
///
/// | Method | On a full channel | On a closed channel | wasm32 |
/// | --- | --- | --- | --- |
/// | `send` | `Err(value)` — the caller keeps ownership and decides | `Err(value)` | yes |
/// | `try_recv` | `None` when empty | `None` once drained | yes |
/// | `recv` | waits for a value | `None` once drained | yes |
/// | `send_wait` | awaits room, then sends | `Err(value)` | **no** |
///
/// `send_wait` is native-only on purpose: a browser has nothing to block on, so
/// a page drops a frame that cannot be sent rather than holding a task open
/// that the tab may never resume.
pub struct Channel<T> {
    inner: imp::Channel<T>,
    capacity: usize,
    len: Arc<AtomicUsize>,
    /// Woken whenever a reader takes a value, so `send_wait` can stop waiting.
    /// Native only: the browser has nothing to wait on.
    #[cfg(not(target_arch = "wasm32"))]
    drained: Arc<tokio::sync::Notify>,
}

impl<T> Channel<T> {
    /// `capacity` of 0 means unbounded.
    pub fn new(capacity: usize) -> Self {
        Channel {
            inner: imp::Channel::new_unbounded(),
            capacity,
            len: Arc::new(AtomicUsize::new(0)),
            #[cfg(not(target_arch = "wasm32"))]
            drained: Arc::new(tokio::sync::Notify::new()),
        }
    }

    /// A channel that holds at most `capacity` queued values.
    pub fn bounded(capacity: usize) -> Self {
        Channel::new(capacity.max(1))
    }

    pub fn send(&self, value: T) -> Result<(), T> {
        if self.capacity > 0 {
            loop {
                let queued = self.len.load(Ordering::Relaxed);
                if queued >= self.capacity {
                    return Err(value);
                }
                if self
                    .len
                    .compare_exchange_weak(queued, queued + 1, Ordering::Relaxed, Ordering::Relaxed)
                    .is_ok()
                {
                    break;
                }
            }
        } else {
            self.len.fetch_add(1, Ordering::Relaxed);
        }

        match self.inner.send(value) {
            Ok(()) => Ok(()),
            Err(value) => {
                self.len.fetch_sub(1, Ordering::Relaxed);
                Err(value)
            }
        }
    }

    pub fn close(&self) {
        self.inner.close();
        #[cfg(not(target_arch = "wasm32"))]
        self.drained.notify_waiters();
    }

    pub fn is_closed(&self) -> bool {
        self.inner.is_closed()
    }

    pub fn try_recv(&self) -> Option<T> {
        let value = self.inner.try_recv()?;
        self.len.fetch_sub(1, Ordering::Relaxed);
        #[cfg(not(target_arch = "wasm32"))]
        self.drained.notify_one();
        Some(value)
    }

    pub async fn recv(&self) -> Option<T> {
        let value = self.inner.recv().await?;
        self.len.fetch_sub(1, Ordering::Relaxed);
        #[cfg(not(target_arch = "wasm32"))]
        self.drained.notify_one();
        Some(value)
    }

    /// Wait for room, then send. Native only by design: a browser has no second
    /// thread to park, so an async "wait for capacity" there would be a spin
    /// wearing a different hat. On `wasm32` a producer gets `send`'s `Err` and
    /// decides what to drop.
    #[cfg(not(target_arch = "wasm32"))]
    pub async fn send_wait(&self, value: T) -> Result<(), T> {
        let mut value = value;
        loop {
            let notified = self.drained.notified();
            tokio::pin!(notified);
            notified.as_mut().enable();

            if self.is_closed() {
                return Err(value);
            }
            if !self.is_full() {
                match self.send(value) {
                    Ok(()) => return Ok(()),
                    Err(returned) if self.is_closed() => return Err(returned),
                    Err(returned) => value = returned,
                }
            }
            notified.await;
        }
    }

    /// How many values are queued right now.
    pub fn len(&self) -> usize {
        self.len.load(Ordering::Relaxed)
    }

    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }

    /// True when a bounded channel has no room for another value.
    pub fn is_full(&self) -> bool {
        self.capacity > 0 && self.len() >= self.capacity
    }

    /// The declared capacity, or 0 for unbounded.
    pub fn capacity(&self) -> usize {
        self.capacity
    }
}

impl<T> Clone for Channel<T> {
    fn clone(&self) -> Self {
        Channel {
            inner: self.inner.clone(),
            capacity: self.capacity,
            len: Arc::clone(&self.len),
            #[cfg(not(target_arch = "wasm32"))]
            drained: Arc::clone(&self.drained),
        }
    }
}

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

    /// Subscribers are unbounded: a slow reader must not be silently dropped
    /// mid-frame. A consumer that can fall behind should bound its own queue.
    pub fn subscribe(&self) -> Channel<T> {
        let channel = Channel::new(0);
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
            .retain(|channel| {
                if channel.is_closed() {
                    return false;
                }
                if channel.send(event.clone()).is_ok() {
                    delivered += 1;
                    true
                } else {
                    false
                }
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
///
/// The signal holds at most one queued value and replaces it when a newer one
/// arrives, so a reader that was busy is handed the *latest* value rather than
/// replaying history.
pub struct Watch<T> {
    value: std::sync::Arc<std::sync::Mutex<T>>,
    signal: Channel<T>,
}

impl<T: Clone> Watch<T> {
    pub fn new(initial: T) -> Self {
        Watch {
            value: std::sync::Arc::new(std::sync::Mutex::new(initial)),
            signal: Channel::bounded(1),
        }
    }

    pub fn set(&self, next: T) {
        *self.value.lock().expect("watch lock") = next.clone();
        if self.signal.send(next.clone()).is_err() {
            // The reader has not looked yet: replace the stale value with this
            // one instead of queueing a second.
            let _ = self.signal.try_recv();
            let _ = self.signal.send(next);
        }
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
        // The handle is deliberately dropped: `spawn` here means "run this to
        // completion somewhere else", and nothing in this runtime joins it. The
        // task's own cancellation path is the hub, not the handle.
        drop(tokio::spawn(future));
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

    /// Drive a future to completion. Used by the CLI, the examples and any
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
