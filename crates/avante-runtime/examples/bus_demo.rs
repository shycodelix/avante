//! The runtime, driven once on a real tokio pool.
//!
//! `cargo run --example bus_demo` publishes through a hub, hands a slow reader
//! the latest value from a watch, cancels a job before it starts, drops a value
//! a bounded channel cannot hold, waits for room instead of dropping, cancels a
//! running task through a token, and runs blocking work off the reactor.
//!
//! Tasks report back through channels on purpose: `spawn` returns nothing on
//! either target, because a browser cannot join a task — so the example shows
//! the idiom a subsystem actually has to use.

#[cfg(not(target_arch = "wasm32"))]
#[tokio::main]
async fn main() {
    use avante_runtime::{sleep_ms, spawn, CancellationToken, Channel, Hub, JobQueue, Watch};

    let hub = Hub::<String>::new();
    let hud = hub.subscribe();
    let log = hub.subscribe();

    println!("publish -> {} subscribers", hub.publish("match:start".to_string()));
    println!("hud saw {:?}", hud.try_recv());
    println!("log saw {:?}", log.try_recv());

    let watch = Watch::new(0u32);
    watch.set(1);
    watch.set(2);
    println!("watch latest = {}", watch.changed().await);

    let mut queue = JobQueue::<&str>::new();
    queue.submit("decode", "frame 0");
    queue.submit_with("index", "frame 1", 10);
    let doomed = queue.submit("waveform", "frame 2");
    queue.cancel(doomed);
    println!(
        "queue ran {} job(s), skipped {}",
        queue.run_with(|job| println!("  {} [{}] {}", job.label, job.priority, job.payload)),
        queue.skipped()
    );

    // A bounded channel is how a telemetry producer stays honest about memory.
    let bounded = Channel::<&str>::bounded(2);
    for frame in ["a", "b", "c"] {
        match bounded.send(frame) {
            Ok(()) => println!("telemetry accepted {frame}"),
            Err(dropped) => println!("telemetry dropped {dropped} (channel full)"),
        }
    }

    // ...and `send_wait` is how it waits instead of dropping.
    let room = bounded.clone();
    let report = Channel::<bool>::bounded(1);
    let reporter = report.clone();
    spawn(async move {
        let delivered = room.send_wait("d").await.is_ok();
        let _ = reporter.send(delivered);
    });
    println!("drained {:?} to make room", bounded.try_recv());
    println!("send_wait delivered: {:?}", report.recv().await);

    // A token is what an unmounting surface holds to stop a long job.
    let token = CancellationToken::new();
    let worker = token.clone();
    let stopped = Channel::<&str>::bounded(1);
    let announce = stopped.clone();
    spawn(async move {
        worker.cancelled().await;
        let _ = announce.send("stopped");
    });
    sleep_ms(5).await;
    token.cancel();
    println!("job {:?}", stopped.recv().await);

    let total = avante_runtime::spawn_blocking(|| (1..=1000u64).sum::<u64>())
        .await
        .expect("the pool answers");
    println!("blocking sum = {total}");

    // A decode fan-out: twelve chunks, three at a time. The peak is measured
    // rather than assumed, because "the limit works" is exactly the claim a
    // runtime example should be able to show.
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;

    let mut fan_out = JobQueue::<u32>::new();
    for chunk in 0..12 {
        fan_out.submit(format!("chunk {chunk}"), chunk);
    }
    let live = Arc::new(AtomicUsize::new(0));
    let peak = Arc::new(AtomicUsize::new(0));
    let (tap_live, tap_peak) = (live.clone(), peak.clone());
    let ran = fan_out
        .run_concurrent(3, move |_job| {
            let now = tap_live.fetch_add(1, Ordering::SeqCst) + 1;
            tap_peak.fetch_max(now, Ordering::SeqCst);
            std::thread::sleep(std::time::Duration::from_millis(2));
            tap_live.fetch_sub(1, Ordering::SeqCst);
        })
        .await;
    println!(
        "fan-out ran {ran} chunks, peak concurrency {} of 3",
        peak.load(Ordering::SeqCst)
    );

    // A frame budget takes only part of a queue and leaves the rest for the
    // next frame, which is how a loader stays off the render loop.
    use avante_runtime::Workload;
    let mut stream = JobQueue::<u32>::new();
    for chunk in 0..10 {
        stream.submit(format!("stream {chunk}"), chunk);
    }
    let mut budget = Workload::new(4);
    let mut frames = 0;
    while !stream.is_empty() {
        let ran = stream.run_budgeted(&mut budget, |job| {
            let _ = job.payload;
        });
        frames += 1;
        println!("frame {frames} ran {ran}, {} queued", stream.len());
        budget.renew(4);
    }
    println!("done");
}

#[cfg(target_arch = "wasm32")]
fn main() {}
