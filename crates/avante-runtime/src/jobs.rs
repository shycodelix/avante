//! A job queue that belongs to the caller, not to a thread pool.
//!
//! Streaming a video, indexing a timeline and prefetching a district all want
//! the same four things: a stable handle, a way to cancel, a deterministic
//! order, and a way to say "this first". Keeping the queue as plain data — no
//! threads, no locks — means the same code drives it from a tokio task, a Web
//! Worker and a unit test, and that a cancelled job is cancelled *before* it
//! starts rather than after.

use std::collections::{HashSet, VecDeque};

/// Stable handle for a submitted job.
pub type JobId = u64;

/// How much work one frame may take from a queue.
///
/// A frame budget is a count of jobs, not milliseconds, because the queue has no
/// clock: a caller that measured its last frame decides how many units it can
/// afford, and the queue drains exactly that many. The remainder stays queued and
/// the next frame picks it up in the same priority order.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Workload {
    capacity: usize,
    used: usize,
}

impl Workload {
    pub fn new(capacity: usize) -> Self {
        Workload { capacity, used: 0 }
    }

    pub fn capacity(&self) -> usize {
        self.capacity
    }

    pub fn used(&self) -> usize {
        self.used
    }

    pub fn remaining(&self) -> usize {
        self.capacity.saturating_sub(self.used)
    }

    /// No unit left: the frame must stop draining even if jobs are queued.
    pub fn is_exhausted(&self) -> bool {
        self.used >= self.capacity
    }

    /// Charge `units` against the budget and report how many were accepted. A
    /// caller that overshoots is clamped, so `used` can never pass `capacity`.
    pub fn spend(&mut self, units: usize) -> usize {
        let accepted = units.min(self.remaining());
        self.used += accepted;
        accepted
    }

    /// Start a new frame with a fresh allowance. A budget never accumulates
    /// unused units across frames, or a long pause would authorise a burst.
    pub fn renew(&mut self, capacity: usize) {
        self.capacity = capacity;
        self.used = 0;
    }
}

/// One unit of queued work: an id, a label for a profiler, a priority, and a
/// caller-owned payload (a key, a range, a chunk index — whatever the queue's
/// owner reads).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Job<T> {
    pub id: JobId,
    pub label: String,
    pub priority: i32,
    pub payload: T,
}

/// Priority queue with FIFO tie-break and cancellation.
///
/// `next` hands out the highest priority job, and among equal priorities the
/// one submitted first — the same rule `createTaskScheduler` in the SDK uses,
/// so a native host and a browser agree on what "first" means.
#[derive(Clone, Debug)]
pub struct JobQueue<T> {
    next: JobId,
    pending: VecDeque<Job<T>>,
    cancelled: HashSet<JobId>,
    started: u64,
    skipped: u64,
}

impl<T> Default for JobQueue<T> {
    fn default() -> Self {
        JobQueue::new()
    }
}

impl<T> JobQueue<T> {
    pub fn new() -> Self {
        JobQueue {
            next: 1,
            pending: VecDeque::new(),
            cancelled: HashSet::new(),
            started: 0,
            skipped: 0,
        }
    }

    /// Queue one job at the default priority. Ids start at 1 so `0` stays free
    /// as "nothing".
    pub fn submit(&mut self, label: impl Into<String>, payload: T) -> JobId {
        self.submit_with(label, payload, 0)
    }

    /// Queue one job with an explicit priority; higher runs first.
    pub fn submit_with(&mut self, label: impl Into<String>, payload: T, priority: i32) -> JobId {
        let id = self.next;
        self.next += 1;
        self.pending
            .push_back(Job { id, label: label.into(), priority, payload });
        id
    }

    /// Cancel by id. A job that already ran cannot be un-run, so this reports
    /// whether anything was actually stopped.
    pub fn cancel(&mut self, id: JobId) -> bool {
        if !self.cancelled.insert(id) {
            return false;
        }
        let before = self.pending.len();
        self.pending.retain(|job| job.id != id);
        let removed = before - self.pending.len();
        if removed > 0 {
            // The job was queued, so it is one the run loop no longer has to
            // consider. Counting it here keeps `skipped()` meaningful whether a
            // consumer watches the counter or inspects `pop_next()`.
            self.skipped += 1;
            return true;
        }
        // Not queued yet: keep the mark so a later submission pass drops it.
        false
    }

    /// Pop the next job that has not been cancelled, counting the ones that were
    /// skipped on the way so a profiler can see the cost of cancellation.
    ///
    /// Named `pop_next` rather than `next`: the queue is a pool that takes
    /// submissions between pops, so it is not an `Iterator`, and a method called
    /// `next` invites the reader to assume one.
    pub fn pop_next(&mut self) -> Option<Job<T>> {
        loop {
            if self.pending.is_empty() {
                return None;
            }
            let mut best = 0usize;
            for index in 1..self.pending.len() {
                // Strictly greater keeps equal priorities in submission order.
                if self.pending[index].priority > self.pending[best].priority {
                    best = index;
                }
            }
            let job = self.pending.remove(best)?;
            if self.cancelled.remove(&job.id) {
                self.skipped += 1;
                continue;
            }
            self.started += 1;
            return Some(job);
        }
    }

    /// Run everything queued, in priority order, through `run`. Returns how many
    /// jobs ran.
    pub fn run_with<F>(&mut self, mut run: F) -> usize
    where
        F: FnMut(&Job<T>),
    {
        let mut ran = 0;
        while let Some(job) = self.pop_next() {
            run(&job);
            ran += 1;
        }
        ran
    }

    /// Run at most what `workload` still allows, leaving the rest queued. This
    /// is what a streaming loader uses: two chunks this frame, two the next, and
    /// a 10 000-chunk timeline never blocks the render loop.
    pub fn run_budgeted<F>(&mut self, workload: &mut Workload, mut run: F) -> usize
    where
        F: FnMut(&Job<T>),
    {
        let mut ran = 0;
        while !workload.is_exhausted() {
            let Some(job) = self.pop_next() else {
                break;
            };
            run(&job);
            workload.spend(1);
            ran += 1;
        }
        ran
    }

    pub fn len(&self) -> usize {
        self.pending.len()
    }

    /// Run the queue on tokio tasks, at most `limit` at a time, and wait for all
    /// of them. Priority and FIFO order decide the *submission* order; the pool
    /// decides how many run at once, which is what a decode fan-out wants.
    ///
    /// Native only: a browser has no work-stealing pool, so there the scheduler
    /// stays single-threaded on purpose. It needs a multi-threaded tokio
    /// runtime to actually overlap: on a current-thread runtime the tasks are
    /// spawned but still run one after another.
    #[cfg(not(target_arch = "wasm32"))]
    pub async fn run_concurrent<F>(&mut self, limit: usize, run: F) -> usize
    where
        F: Fn(Job<T>) + Send + Sync + 'static,
        T: Send + 'static,
    {
        let before = self.started;
        let slots = limit.max(1);
        let permits = std::sync::Arc::new(tokio::sync::Semaphore::new(slots));
        let run = std::sync::Arc::new(run);
        let mut handles = Vec::new();

        while let Some(job) = self.pop_next() {
            // Acquire before spawning, so the queue never holds more futures
            // than the limit: a 10 000-chunk timeline must not create 10 000
            // tasks to run two at a time.
            let Ok(permit) = permits.clone().acquire_owned().await else {
                break;
            };
            let handler = std::sync::Arc::clone(&run);
            handles.push(tokio::spawn(async move {
                let _permit = permit;
                handler(job);
            }));
        }

        for handle in handles {
            let _ = handle.await;
        }
        (self.started - before) as usize
    }


    pub fn is_empty(&self) -> bool {
        self.pending.is_empty()
    }

    pub fn started(&self) -> u64 {
        self.started
    }

    pub fn skipped(&self) -> u64 {
        self.skipped
    }

    /// Forget cancellation marks for ids that are no longer queued, so a long
    /// lived queue does not grow one entry per cancelled job forever.
    pub fn compact(&mut self) -> usize {
        let live: HashSet<JobId> = self.pending.iter().map(|job| job.id).collect();
        let before = self.cancelled.len();
        self.cancelled.retain(|id| live.contains(id));
        before - self.cancelled.len()
    }
}

/// Split `total` items into `(offset, len)` chunks of at most `chunk` each. A
/// streaming loader and a Worker fan-out both need exactly this plan, and both
/// need it to be deterministic.
pub fn plan_chunks(total: usize, chunk: usize) -> Vec<(usize, usize)> {
    if chunk == 0 {
        return Vec::new();
    }
    let mut plan = Vec::with_capacity(total.div_ceil(chunk));
    let mut offset = 0;
    while offset < total {
        let len = chunk.min(total - offset);
        plan.push((offset, len));
        offset += len;
    }
    plan
}
