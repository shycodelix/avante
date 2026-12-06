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
    println!("done");
}

#[cfg(target_arch = "wasm32")]
fn main() {}
