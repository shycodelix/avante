//! One local render. The worker owns the selected cut, never the editable list.
use crate::process::Resources;
use ava_core::paths::UserPaths;
use std::fs::{self, File};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::{
    atomic::{AtomicU8, Ordering::SeqCst},
    Arc,
};
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

type Result<T> = std::result::Result<T, String>;
#[cfg(test)]
static EXPORT_TESTS: std::sync::Mutex<()> = std::sync::Mutex::new(());

#[cfg(test)]
pub(crate) fn exclusive_test() -> std::sync::MutexGuard<'static, ()> {
    EXPORT_TESTS.lock().unwrap_or_else(|e| e.into_inner())
}

const RUNNING: u8 = 0;
const CANCELLED: u8 = 1;
const PUBLISHING: u8 = 2;

#[derive(Debug)]
pub struct Manifest {
    cut_id: usize,
    start_ms: u64,
    end_ms: u64,
    source: PathBuf,
    destination: PathBuf,
}

fn timestamp(s: &str) -> Result<u64> {
    let err = "Use seconds with up to three decimal places.";
    let s = s.trim();
    let (seconds, ms) = s.split_once('.').unwrap_or((s, ""));
    if s.is_empty() || s == "." || ms.len() > 3 || !seconds.bytes().chain(ms.bytes()).all(|b| b.is_ascii_digit()) {
        return Err(err.into());
    }
    format!("{seconds}{ms:0<3}").parse::<u64>().map_err(|_| err.into())
}

impl Manifest {
    pub fn label(&self) -> String {
        format!("Rendering cut {} · {}–{} ms", self.cut_id, self.start_ms, self.end_ms)
    }

    pub fn selected(
        data: &UserPaths,
        source: &str,
        cut_id: usize,
        bounds: &[String; 2],
        name: &str,
    ) -> Result<Self> {
        if source.starts_with("//") || source.starts_with(r"\\") {
            return Err("Use a local file.".into());
        }
        let source = PathBuf::from(source);
        if !source.is_absolute() || !source.extension().is_some_and(|x| x.eq_ignore_ascii_case("mp4")) {
            return Err("Choose an absolute path to a local MP4.".into());
        }
        if name.is_empty()
            || name.len() > 80
            || !name.bytes().all(|b| b.is_ascii_alphanumeric() || b"-_".contains(&b))
        {
            return Err("Use 1–80 letters, numbers, hyphens or underscores for the file name.".into());
        }
        let start_ms = timestamp(&bounds[0])?;
        let end_ms = timestamp(&bounds[1])?;
        if cut_id == 0 || end_ms <= start_ms || end_ms > i64::MAX as u64 / 1000 {
            return Err("The out point must be after the in point.".into());
        }
        let destination = data.root().join("exports").join(format!("{name}.mp4"));
        Ok(Self { cut_id, start_ms, end_ms, source, destination })
    }
}

pub struct Worker {
    state: Arc<AtomicU8>,
    handle: thread::JoinHandle<Result<PathBuf>>,
}
impl Worker {
    pub fn start(res: &Resources, job: Manifest) -> Result<Self> {
        let state = Arc::new(AtomicU8::new(RUNNING));
        let worker = state.clone();
        let ffmpeg = res.ffmpeg();
        let handle = thread::Builder::new()
            .name("cut-export".into())
            .spawn(move || render(&ffmpeg, &job, &worker))
            .map_err(|e| e.to_string())?;
        Ok(Self { state, handle })
    }
    pub fn cancel(&self) -> bool {
        self.state.compare_exchange(RUNNING, CANCELLED, SeqCst, SeqCst).is_ok()
    }
    pub fn finished(&self) -> bool {
        self.handle.is_finished()
    }
    pub fn result(self) -> Result<PathBuf> {
        self.handle.join().unwrap_or_else(|_| Err("Export worker stopped.".into()))
    }
}

struct Stage(PathBuf);
impl Drop for Stage {
    fn drop(&mut self) {
        let _ = fs::remove_file(&self.0);
    }
}

fn render(bin: &Path, job: &Manifest, state: &AtomicU8) -> Result<PathBuf> {
    let dir = job.destination.parent().unwrap();
    if !bin.is_absolute() || !bin.is_file() {
        return Err("Bundled FFmpeg is missing.".into());
    }
    if !dir.is_absolute() || dir.is_symlink() {
        return Err("Unsafe export folder.".into());
    }
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let source = job.source.canonicalize().map_err(|e| e.to_string())?;
    if !source.is_file() || !source.extension().is_some_and(|x| x.eq_ignore_ascii_case("mp4")) {
        return Err("Select a regular local MP4.".into());
    }
    let (_lock, work) = lock(dir)?;
    if job.destination.try_exists().map_err(|e| e.to_string())? {
        return Err("File already exists. Choose a new name.".into());
    }
    // A killed process cannot commit. Use a fresh name even if an orphaned
    // encoder still has the previous inode open.
    let nonce = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_nanos();
    let stage = Stage(work.join(format!(".ava-{nonce}.part")));
    let length = job.end_ms - job.start_ms;
    // Native equivalent of the validated single kept clip contract. The
    // source interval is final. Never ingest or score the source again.
    let mut encode = ffmpeg(bin);
    encode
        .args(["-ss", &format!("{}ms", job.start_ms), "-c:v", "h264", "-c:a", "aac", "-i"])
        .arg(source)
        .args([
            "-t",
            &format!("{length}ms"),
            "-map",
            "0:v:0",
            "-map",
            "0:a:0",
            "-map_metadata",
            "-1",
            "-map_chapters",
            "-1",
            "-vf",
            r"crop=18*floor(min(iw/18\,ih/32)):32*floor(min(iw/18\,ih/32)),setsar=1",
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-movflags",
            "+faststart",
            "-f",
            "mp4",
            "-n",
        ])
        .arg(&stage.0);
    run(encode, state, "Cannot render this interval. Use H.264 video with AAC audio.")?;
    // Decode both tracks to EOF independently so a longer track cannot hide
    // a missing or truncated one. No ffprobe dependency in the bundle.
    for stream in ["0:v:0", "0:a:0"] {
        let mut decode = ffmpeg(bin);
        decode.arg("-i").arg(&stage.0).args([
            "-map",
            stream,
            "-stats_period",
            "86400",
            "-progress",
            "pipe:1",
            "-f",
            "null",
            "-",
        ]);
        let report = run(decode, state, "The exported media could not be decoded.")?;
        let us = report.lines().filter_map(|s| s.strip_prefix("out_time_us=")?.parse::<u64>().ok()).last();
        if !us.is_some_and(|t| t > 0 && t.abs_diff(length * 1000) <= 100_000) {
            return Err("Output duration mismatch. Check both trim points.".into());
        }
    }
    File::open(&stage.0).and_then(|f| f.sync_all()).map_err(|e| e.to_string())?;
    // Cancellation competes with a single commit point. A hard link publishes
    // the exact decoded bytes atomically and cannot replace a concurrent file.
    state.compare_exchange(RUNNING, PUBLISHING, SeqCst, SeqCst).map_err(|_| "Cancelled")?;
    fs::hard_link(&stage.0, &job.destination).map_err(|e| format!("Cannot publish MP4: {e}"))?;
    Ok(job.destination.clone())
}

fn lock(parent: &Path) -> Result<(File, PathBuf)> {
    let dir = parent.join(".ava-render");
    if dir.is_symlink() {
        return Err("Unsafe staging folder.".into());
    }
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let path = dir.join(".ava-export.lock");
    if path.is_symlink() {
        return Err("Unsafe export lock.".into());
    }
    let file = File::options().write(true).create(true).truncate(false).open(path).map_err(|e| e.to_string())?;
    file.try_lock().map_err(|_| "Another export is active.")?;
    for entry in fs::read_dir(&dir).map_err(|e| e.to_string())?.flatten() {
        let name = entry.file_name();
        if name
            .to_str()
            .and_then(|s| s.strip_prefix(".ava-")?.strip_suffix(".part")?.parse::<u128>().ok())
            .is_some()
        {
            fs::remove_file(entry.path()).map_err(|e| e.to_string())?;
        }
    }
    Ok((file, dir))
}

fn ffmpeg(bin: &Path) -> Command {
    let mut cmd = Command::new(bin);
    cmd.env_clear().stdin(Stdio::null()).stderr(Stdio::null()).stdout(Stdio::piped()).args([
        "-nostdin",
        "-hide_banner",
        "-v",
        "error",
        "-xerror",
        "-protocol_whitelist",
        "file",
        "-f",
        "mov",
    ]);
    cmd
}

fn run(mut cmd: Command, state: &AtomicU8, error: &str) -> Result<String> {
    if state.load(SeqCst) == CANCELLED {
        return Err("Cancelled".into());
    }
    let mut child = cmd.spawn().map_err(|e| e.to_string())?;
    let start = Instant::now();
    loop {
        let cancelled = state.load(SeqCst) == CANCELLED;
        if cancelled || start.elapsed() > Duration::from_secs(1800) {
            let _ = child.kill();
            let _ = child.wait();
            return Err(if cancelled { "Cancelled" } else { "Export timed out." }.into());
        }
        if child.try_wait().map_err(|e| e.to_string())?.is_some() {
            let out = child.wait_with_output().map_err(|e| e.to_string())?;
            if !out.status.success() {
                return Err(error.into());
            }
            return Ok(String::from_utf8_lossy(&out.stdout).into_owned());
        }
        thread::sleep(Duration::from_millis(20));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn manifest_is_a_snapshot_and_destination_cannot_escape() {
        let dir = tempfile::tempdir().unwrap();
        let paths = UserPaths::new(dir.path());
        let source = dir.path().join("test.mp4");
        let make =
            |range: &[String; 2], name: &str| Manifest::selected(&paths, source.to_str().unwrap(), 2, range, name);
        let mut range = ["3.4".into(), "5.06".into()];
        let snap = make(&range, "cut").unwrap();
        range[0] = "4".into();
        assert_eq!((snap.cut_id, snap.start_ms, snap.end_ms), (2, 3400, 5060));
        for name in ["../source", "../cut.mp4", "/tmp/clip", "file:cut", "a\\b", ""] {
            assert!(make(&range, name).is_err());
        }
        for bad in ["-1", "", "nan", "6", "5.06", "1.2345", "1:00", "1e2"] {
            range[0] = bad.into();
            assert!(make(&range, "cut").is_err(), "{bad}");
        }
        assert!(Manifest::selected(&paths, "https://example.test/clip.mp4", 1, &["0".into(), "1".into()], "out")
            .is_err());
    }

    #[test]
    fn missing_bundle_never_falls_back_to_path() {
        let dir = tempfile::tempdir().unwrap();
        let paths = UserPaths::new(dir.path());
        let source = dir.path().join("source.mp4");
        let job =
            Manifest::selected(&paths, source.to_str().unwrap(), 1, &["0".into(), "2".into()], "out").unwrap();
        let res = Resources { root: dir.path().into() };
        assert_eq!(Worker::start(&res, job).unwrap().result().unwrap_err(), "Bundled FFmpeg is missing.");
        assert!(!dir.path().join("exports").exists());
    }

    #[test]
    fn single_writer_reclaims_only_its_own_staging_files() {
        let _exclusive = exclusive_test();
        let dir = tempfile::tempdir().unwrap();
        let other = dir.path().join(".ava-123.part");
        fs::write(&other, b"unrelated").unwrap();
        let first = lock(dir.path()).unwrap();
        assert!(lock(dir.path()).is_err());
        drop(first);
        assert!(lock(dir.path()).is_ok());
        assert_eq!(fs::read(other).unwrap(), b"unrelated");
    }
}
