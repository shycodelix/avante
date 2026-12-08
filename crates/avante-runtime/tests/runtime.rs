//! The runtime has to be provable without a browser, so every behaviour here is
//! asserted on the native `tokio` backend. The wasm backend compiles the same
//! public API; the smoke test for that path lives in the SDK scripts.

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

use avante_runtime::jobs::plan_chunks;
use avante_runtime::media::{downmix, mean_abs_diff, peaks, rms, scene_cuts};
use avante_runtime::{CancellationToken, Channel, Hub, JobQueue, Watch, Workload};

#[tokio::test]
async fn a_channel_delivers_in_order_and_wakes_the_reader() {
    let channel = Channel::<u32>::new(16);
    channel.send(1).unwrap();
    channel.send(2).unwrap();

    assert_eq!(channel.recv().await, Some(1));
    assert_eq!(channel.recv().await, Some(2));

    // The writer is another task, and the reader must not spin: it awaits.
    let writer = channel.clone();
    avante_runtime::spawn(async move {
        avante_runtime::sleep_ms(5).await;
        writer.send(3).unwrap();
    });
    assert_eq!(channel.recv().await, Some(3));
}

#[tokio::test]
async fn closing_a_channel_ends_the_read_instead_of_hanging() {
    let channel = Channel::<u8>::new(4);
    let reader = channel.clone();
    avante_runtime::spawn(async move {
        avante_runtime::sleep_ms(5).await;
        reader.close();
    });

    let outcome = avante_runtime::timeout(Duration::from_secs(2), channel.recv()).await;
    assert_eq!(outcome.expect("a closed channel must wake its reader"), None);
    assert!(channel.send(9).is_err(), "a closed channel refuses writes");
}

#[test]
fn a_hub_reaches_every_subscriber_and_forgets_closed_ones() {
    let hub = Hub::<String>::new();
    let first = hub.subscribe();
    let second = hub.subscribe();
    assert_eq!(hub.subscribers(), 2);

    assert_eq!(hub.publish("tick".to_string()), 2);
    assert_eq!(first.try_recv().as_deref(), Some("tick"));
    assert_eq!(second.try_recv().as_deref(), Some("tick"));

    first.close();
    assert_eq!(hub.publish("tick".to_string()), 1);
    assert_eq!(hub.subscribers(), 1);
}

#[tokio::test]
async fn a_watch_hands_a_slow_reader_the_latest_value() {
    let watch = Watch::new(0u32);
    watch.set(7);
    watch.set(11);

    assert_eq!(watch.get(), 11);
    let seen = avante_runtime::timeout(Duration::from_secs(2), watch.changed())
        .await
        .expect("a published value must resolve changed()");
    assert_eq!(seen, 11, "a reader that fell behind is handed the newest value");
}

#[test]
fn a_bounded_channel_refuses_a_send_it_cannot_hold() {
    let channel = Channel::<u8>::bounded(2);
    assert_eq!(channel.capacity(), 2);
    assert!(channel.send(1).is_ok());
    assert!(channel.send(2).is_ok());
    assert!(channel.is_full(), "two of two is full");
    assert_eq!(channel.send(3), Err(3), "a full channel hands the value back");
    assert_eq!(channel.len(), 2);

    assert_eq!(channel.try_recv(), Some(1));
    assert!(!channel.is_full(), "a drained slot makes room again");
    assert!(channel.send(3).is_ok());

    let unbounded = Channel::<u32>::new(0);
    for value in 0..1_000 {
        unbounded.send(value).expect("an unbounded channel never refuses");
    }
    assert_eq!(unbounded.len(), 1_000);
    assert!(!unbounded.is_full());
}

#[tokio::test]
async fn a_cancellation_token_wakes_waiters_and_stays_cancelled() {
    let token = CancellationToken::new();
    assert!(!token.is_cancelled());

    // `spawn` is fire-and-forget, so the task records that it woke rather than
    // handing back a handle: the assertion is the point, not the join.
    let woke = Arc::new(AtomicBool::new(false));
    let flag = Arc::clone(&woke);
    let waiter = token.clone();
    avante_runtime::spawn(async move {
        waiter.cancelled().await;
        flag.store(true, Ordering::SeqCst);
    });

    avante_runtime::sleep_ms(5).await;
    token.cancel();
    avante_runtime::sleep_ms(20).await;

    assert!(token.is_cancelled());
    assert!(
        woke.load(Ordering::SeqCst),
        "the spawned waiter has to wake on cancel, not only the caller's"
    );
    // A second cancel is harmless, and a fresh waiter returns immediately.
    token.cancel();
    avante_runtime::timeout(Duration::from_millis(200), token.cancelled())
        .await
        .expect("an already-cancelled token resolves at once");
}

#[tokio::test]
async fn blocking_work_runs_off_the_reactor() {
    let sum = avante_runtime::spawn_blocking(|| (1..=100u64).sum::<u64>())
        .await
        .expect("spawn_blocking answers");
    assert_eq!(sum, 5050);
}

#[test]
fn a_job_queue_cancels_before_a_job_starts() {
    let mut queue = JobQueue::new();
    let first = queue.submit("index", 0usize);
    let second = queue.submit("index", 1usize);
    let third = queue.submit("index", 2usize);

    assert!(queue.cancel(second));
    assert!(!queue.cancel(999), "an unknown id cancels nothing");

    let mut ran = Vec::new();
    let count = queue.run_with(|job| ran.push(job.payload));

    assert_eq!(count, 2);
    assert_eq!(ran, vec![0, 2]);
    assert_eq!(queue.skipped(), 1);
    assert_eq!(queue.started(), 2);
    assert!(first < third);
    assert!(queue.is_empty());
}

#[tokio::test]
async fn send_wait_blocks_until_there_is_room() {
    let channel = Channel::<u8>::bounded(1);
    channel.send(1).expect("the first value fits");

    // `spawn` returns nothing on either target (a browser cannot join a task),
    // so the task reports through a channel, which is the idiom subsystems use.
    let writer = channel.clone();
    let report = Channel::<bool>::bounded(1);
    let reporter = report.clone();
    avante_runtime::spawn(async move {
        let delivered = writer.send_wait(2).await.is_ok();
        let _ = reporter.send(delivered);
    });

    // A blocked send must not queue behind the limit.
    avante_runtime::sleep_ms(10).await;
    assert_eq!(channel.len(), 1, "two values must never sit in a one-slot channel");
    assert!(report.try_recv().is_none(), "a blocked send has not completed");

    assert_eq!(channel.try_recv(), Some(1), "draining wakes the writer");
    let delivered = avante_runtime::timeout(Duration::from_secs(2), report.recv())
        .await
        .expect("send_wait must finish once there is room");
    assert_eq!(delivered, Some(true), "the waited send must succeed");
    assert_eq!(channel.try_recv(), Some(2), "the waited value arrived in order");
}

// The fan-out is only a fan-out on a pool with more than one thread, which is
// exactly what a native host runs. A current-thread runtime would run these one
// after another and the overlap assertion below would fail — correctly.
#[tokio::test(flavor = "multi_thread", worker_threads = 4)]
async fn a_job_queue_can_run_on_a_bounded_pool() {
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::{Arc, Mutex};

    let mut queue = JobQueue::<u32>::new();
    for index in 0..12 {
        queue.submit(format!("job {index}"), index);
    }

    let live = Arc::new(AtomicUsize::new(0));
    let peak = Arc::new(AtomicUsize::new(0));
    let order = Arc::new(Mutex::new(Vec::new()));

    let (tap_live, tap_peak, tap_order) = (live.clone(), peak.clone(), order.clone());
    let ran = queue
        .run_concurrent(3, move |job| {
            let now = tap_live.fetch_add(1, Ordering::SeqCst) + 1;
            tap_peak.fetch_max(now, Ordering::SeqCst);
            // Start order is the queue's decision; completion order belongs to
            // the pool, so record before the work rather than after it.
            tap_order.lock().expect("the lock is not poisoned").push(job.payload);
            // Long enough that the limit is observable, short enough to be a test.
            std::thread::sleep(std::time::Duration::from_millis(2));
            tap_live.fetch_sub(1, Ordering::SeqCst);
        })
        .await;

    assert_eq!(ran, 12, "every queued job must run");
    assert_eq!(queue.len(), 0, "the queue must drain");
    assert!(peak.load(Ordering::SeqCst) <= 3, "the pool must respect its limit");
    assert!(peak.load(Ordering::SeqCst) > 1, "a pool of three should overlap work");
    // Which of three concurrent tasks reaches the lock first is the runtime's
    // business, not the queue's, so the assertion is that every job ran exactly
    // once — the ordering contract is `next()`'s, and is tested on its own.
    let mut seen = order.lock().expect("the lock is not poisoned").clone();
    seen.sort_unstable();
    assert_eq!(seen, (0..12).collect::<Vec<_>>(), "every payload must run exactly once");
}

#[test]
fn bounded_channel_reserves_capacity_across_concurrent_senders() {
    use std::sync::{Arc, Barrier};

    let channel = Arc::new(Channel::<usize>::bounded(1));
    let barrier = Arc::new(Barrier::new(16));
    let senders: Vec<_> = (0..16)
        .map(|value| {
            let channel = Arc::clone(&channel);
            let barrier = Arc::clone(&barrier);
            std::thread::spawn(move || {
                barrier.wait();
                channel.send(value).is_ok()
            })
        })
        .collect();

    // `join` takes the handle by value, so the handles are joined first and the
    // results filtered second; filtering the handles would only lend them out.
    let accepted = senders
        .into_iter()
        .map(|sender| sender.join().expect("sender thread completes"))
        .filter(|accepted| *accepted)
        .count();
    assert_eq!(accepted, 1, "one queued slot accepts exactly one concurrent send");
    assert_eq!(channel.len(), 1);
}

#[tokio::test]
async fn closing_a_bounded_channel_wakes_waiting_senders() {
    let channel = Channel::<u8>::bounded(1);
    channel.send(1).expect("the first value fits");

    let writer = channel.clone();
    let report = Channel::<Option<u8>>::bounded(1);
    let reporter = report.clone();
    avante_runtime::spawn(async move {
        let _ = reporter.send(writer.send_wait(2).await.err());
    });
    avante_runtime::sleep_ms(10).await;
    channel.close();

    let returned = avante_runtime::timeout(Duration::from_secs(2), report.recv())
        .await
        .expect("closing wakes a sender waiting for capacity");
    assert_eq!(returned, Some(Some(2)), "the unsent value is returned to its caller");
}

#[test]
fn a_job_queue_runs_higher_priority_first() {
    let mut queue = JobQueue::new();
    queue.submit("decode", 0usize);
    queue.submit_with("index", 1usize, 5);
    queue.submit_with("scrub", 2usize, 5);
    queue.submit("waveform", 3usize);

    let mut ran = Vec::new();
    queue.run_with(|job| ran.push(job.payload));

    assert_eq!(ran, vec![1, 2, 0, 3], "priority first, then submission order");
}

#[test]
fn a_workload_bounds_how_much_of_the_queue_one_frame_runs() {
    let mut queue = JobQueue::new();
    for index in 0..10 {
        queue.submit("decode", index);
    }

    let mut budget = Workload::new(3);
    let mut first = Vec::new();
    assert_eq!(queue.run_budgeted(&mut budget, |job| first.push(job.payload)), 3);
    assert_eq!(first, vec![0, 1, 2], "the budget drains in priority order");
    assert!(budget.is_exhausted());
    assert_eq!(budget.remaining(), 0);
    assert_eq!(queue.len(), 7, "the rest stays queued for the next frame");

    // A budget of zero runs nothing, which is what a frame already over its
    // deadline needs.
    let mut empty = Workload::new(0);
    assert_eq!(queue.run_budgeted(&mut empty, |_| panic!("must not run")), 0);
    assert_eq!(queue.len(), 7);

    // Spending is clamped, so `used` cannot pass `capacity`.
    let mut overspend = Workload::new(2);
    assert_eq!(overspend.spend(5), 2);
    assert_eq!(overspend.used(), 2);
    assert_eq!(overspend.spend(1), 0);

    budget.renew(10);
    assert_eq!(queue.run_budgeted(&mut budget, |_| {}), 7, "a renewed frame drains the rest");
    assert!(queue.is_empty());
}

#[test]
fn chunk_plans_cover_every_item_once() {
    assert_eq!(plan_chunks(10, 4), vec![(0, 4), (4, 4), (8, 2)]);
    assert_eq!(plan_chunks(0, 4), Vec::<(usize, usize)>::new());
    assert_eq!(plan_chunks(5, 0), Vec::<(usize, usize)>::new());
    let covered: usize = plan_chunks(1_000, 64).iter().map(|(_, len)| len).sum();
    assert_eq!(covered, 1_000);
}

#[test]
fn peaks_find_the_loudest_sample_in_each_bucket() {
    let samples = [0.0, 0.5, -0.25, 0.1, -0.9, 0.2, 0.3, 0.4];
    let found = peaks(&samples, 4);
    assert_eq!(found.len(), 4);
    assert_eq!(found[0], 0.5, "a negative sample counts by magnitude");
    assert_eq!(found[1], 0.25);
    assert_eq!(found[2], 0.9);
    assert!(peaks(&samples, 0).is_empty());
    assert!(peaks(&[], 4).is_empty());

    // No sample may be lost to rounding at the bucket boundary.
    let loud = peaks(&[0.0; 99].iter().copied().chain([1.0]).collect::<Vec<_>>(), 7);
    assert_eq!(loud.iter().copied().fold(0.0f32, f32::max), 1.0);
}

#[test]
fn loudness_and_downmix_agree_with_the_obvious_definition() {
    assert!((rms(&[1.0, -1.0, 1.0, -1.0]) - 1.0).abs() < 1e-6);
    assert_eq!(rms(&[]), 0.0);

    let stereo = [1.0, 0.0, 0.5, 0.5];
    assert_eq!(downmix(&stereo, 2), vec![0.5, 0.5]);
    assert_eq!(downmix(&stereo, 1), stereo.to_vec());
    assert_eq!(downmix(&[], 2), Vec::<f32>::new());
}

#[test]
fn scene_cuts_report_the_first_frame_of_the_new_shot() {
    let luma = [0.10, 0.12, 0.11, 0.85, 0.84, 0.10];
    assert_eq!(mean_abs_diff(&luma).len(), 5);
    assert_eq!(scene_cuts(&luma, 0.2), vec![3, 5]);
    assert!(scene_cuts(&luma, 2.0).is_empty(), "a high threshold sees no cut");
    assert!(scene_cuts(&[0.5], 0.1).is_empty());
}
