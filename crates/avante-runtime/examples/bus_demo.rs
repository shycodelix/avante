//! The runtime, driven once on a real tokio pool.
//!
//! `cargo run --example bus_demo` publishes through a hub, hands a slow reader
//! the latest value from a watch, cancels a job before it starts and runs
//! blocking work off the reactor. It is the smallest honest demonstration that
//! the native target is wired up, not just type-checked.

#[cfg(not(target_arch = "wasm32"))]
#[tokio::main]
async fn main() {
    use avante_runtime::{spawn, Hub, JobQueue, Watch};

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
    println!("queue ran {} job(s), skipped {}", queue.run_with(|job| println!("  {} [{}] {}", job.label, job.priority, job.payload)), queue.skipped());

    let total = avante_runtime::spawn_blocking(|| (1..=1000u64).sum::<u64>())
        .await
        .expect("the pool answers");
    println!("blocking sum = {total}");

    spawn(async {
        avante_runtime::sleep_ms(1).await;
    });
    avante_runtime::sleep_ms(10).await;
    println!("done");
}

#[cfg(target_arch = "wasm32")]
fn main() {}
