// Headless egui, real controls, and the exact Linux FFmpeg staged by the installer.
use super::*;
use egui::{Event, Modifiers, PointerButton, RawInput, Shape};
use std::path::Path;
use std::process::Command;

fn ffmpeg(bin: &Path, args: &[&str]) -> Vec<u8> {
    let out =
        Command::new(bin).env_clear().args(["-v", "error", "-xerror", "-nostdin"]).args(args).output().unwrap();
    assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
    out.stdout
}

#[test]
#[ignore = "requires AVA_RESOURCE_DIR with the staged FFmpeg"]
fn selected_cut_round_trip() {
    let _exclusive = crate::export::exclusive_test();
    let dir = tempfile::tempdir().unwrap();
    let data = UserPaths::new(dir.path().join("Ava data"));
    let res = Resources::discover();
    let bin = res.ffmpeg();
    let src = dir.path().join("two cuts.mp4");
    let dest = data.root().join("exports/cut-2.mp4");
    // The second cut starts at 3 s. Only its inner 3.4..5.6 s is blue / 880 Hz.
    // Red / 440 Hz on both edges catches either untrimmed boundary.
    ffmpeg(
        &bin,
        &[
            "-f",
            "lavfi",
            "-i",
            "color=red:s=320x320:r=25:d=6,drawbox=color=blue:t=fill:enable='gte(t,3.4)*lt(t,5.6)'",
            "-f",
            "lavfi",
            "-i",
            "aevalsrc=0.25*sin(2*PI*t*if(between(t\\,3.4\\,5.6)\\,880\\,440)):s=48000:d=6",
            "-c:v",
            "libx264",
            "-c:a",
            "aac",
            src.to_str().unwrap(),
        ],
    );
    let original = std::fs::read(&src).unwrap();
    let mut app = AvaApp::open(data, res, Some(String::new())).unwrap();
    let ctx = egui::Context::default();
    install_fonts(&ctx);
    let mut frame = |events| {
        let input = RawInput {
            events,
            screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1100., 800.))),
            ..Default::default()
        };
        ctx.run(input, |ctx| app.draw_ui(ctx))
            .shapes
            .into_iter()
            .filter_map(|s| {
                if let Shape::Text(t) = s.shape {
                    Some((t.galley.text().to_owned(), t.visual_bounding_rect().center()))
                } else {
                    None
                }
            })
            .collect::<Vec<_>>()
    };
    macro_rules! click {
        ($label:expr) => {{
            let labels = frame(vec![]);
            let pos = labels
                .iter()
                .find(|(t, _)| t == $label)
                .unwrap_or_else(|| panic!("missing {} in {:?}", $label, labels))
                .1;
            for pressed in [true, false] {
                frame(vec![
                    Event::PointerMoved(pos),
                    Event::PointerButton {
                        pos,
                        button: PointerButton::Primary,
                        pressed,
                        modifiers: Modifiers::NONE,
                    },
                ]);
            }
        }};
    }
    macro_rules! fill {
        ($id:expr,$v:expr) => {{
            ctx.memory_mut(|m| m.request_focus(egui::Id::new($id)));
            frame(vec![
                Event::Key {
                    key: egui::Key::A,
                    physical_key: None,
                    pressed: true,
                    repeat: false,
                    modifiers: Modifiers::COMMAND,
                },
                Event::Text($v.into()),
            ]);
        }};
    }
    click!("Export cut");
    fill!("local-source", src.to_str().unwrap());
    fill!("cut-out", "3");
    click!("Add cut");
    fill!("cut-in", "3");
    fill!("cut-out", "6");
    click!("Cut 1");
    click!("Cut 2");
    fill!("cut-in", "3.400");
    fill!("cut-out", "5.600");
    click!("Export MP4");
    let start = Instant::now();
    loop {
        let labels = frame(vec![]);
        if labels.iter().any(|(s, _)| s.starts_with("Completed")) {
            break;
        }
        assert!(start.elapsed() < Duration::from_secs(8), "no completion: {labels:?}");
        std::thread::sleep(Duration::from_millis(16));
    }
    fill!("cut-out", "5.0");
    assert!(!frame(vec![]).iter().any(|(s, _)| s.starts_with("Completed")), "stale completion after editing");
    assert_eq!(std::fs::read(src).unwrap(), original);
    let file = dest.to_str().unwrap();
    let video = ffmpeg(&bin, &["-i", file, "-an", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"]);
    let stride = 180 * 320 * 3;
    assert_eq!(video.len(), 55 * stride);
    assert!(video.chunks_exact(3).all(|p| p[2] > 220 && p[0] < 30));
    let audio = ffmpeg(&bin, &["-i", file, "-vn", "-ac", "1", "-ar", "48000", "-f", "s16le", "-"]);
    let pcm: Vec<_> = audio.chunks_exact(2).map(|b| i16::from_le_bytes([b[0], b[1]])).collect();
    assert!((105600..106624).contains(&pcm.len()));
    for window in pcm[..105600].chunks_exact(4800) {
        let hz = window.windows(2).filter(|s| s[0] <= 0 && s[1] > 0).count() * 10;
        assert!((860..=900).contains(&hz), "{hz}");
    }
    println!("cut 2 / 3400..5600 ms: 55 blue frames, {} decoded samples, 22 windows at 880 Hz ±20", pcm.len());
}

#[test]
#[ignore = "requires AVA_RESOURCE_DIR with the staged FFmpeg"]
fn cancel_failure_and_restart() {
    use crate::export::{Manifest, Worker};
    use std::fs;
    let _exclusive = crate::export::exclusive_test();
    let dir = tempfile::tempdir().unwrap();
    let data = UserPaths::new(dir.path());
    let res = Resources::discover();
    let out = dir.path().join("exports");
    let stage = out.join(".ava-render");
    let parts = || {
        fs::read_dir(&stage)
            .into_iter()
            .flatten()
            .flatten()
            .filter(|e| e.path().extension().is_some_and(|x| x == "part"))
            .count()
    };
    let target = out.join("cut-2.mp4");
    let input = dir.path().join("input.mp4");
    let make = |file: &Path, end: &str| {
        Manifest::selected(&data, file.to_str().unwrap(), 2, &["0".into(), end.into()], "cut-2").unwrap()
    };
    let start = |end: &str| Worker::start(&res, make(&input, end)).unwrap();
    fs::write(&input, b"broken").unwrap();
    assert!(start("1").result().is_err());
    assert!(!target.exists());
    fs::remove_file(&input).unwrap();
    ffmpeg(
        &res.ffmpeg(),
        &[
            "-f",
            "lavfi",
            "-i",
            "testsrc2=s=640x360:r=30:d=4",
            "-f",
            "lavfi",
            "-i",
            "sine=d=4",
            "-c:v",
            "libx264",
            "-c:a",
            "aac",
            input.to_str().unwrap(),
        ],
    );
    let original = fs::read(&input).unwrap();
    let active = start("4");
    let t = Instant::now();
    while parts() == 0 {
        assert!(t.elapsed() < Duration::from_secs(5) && !active.finished());
        std::thread::sleep(Duration::from_millis(1));
    }
    assert!(!target.exists());
    assert!(active.cancel());
    assert_eq!(active.result().unwrap_err(), "Cancelled");
    assert!(!target.exists() && parts() == 0);
    // Valid input but insufficient frames: FFmpeg may exit zero here.
    assert!(start("8").result().unwrap_err().contains("duration"));
    assert!(!target.exists() && parts() == 0);
    // State left on disk by an unclean exit cannot be reported or reused.
    fs::write(stage.join(".ava-999.part"), b"interrupted").unwrap();
    let reopened = Resources::discover();
    let result = Worker::start(&reopened, make(&input, "2")).unwrap().result().unwrap();
    assert_eq!(result, target);
    assert_eq!(parts(), 0);
    ffmpeg(&res.ffmpeg(), &["-i", target.to_str().unwrap(), "-f", "null", "-"]);
    let saved = fs::read(&target).unwrap();
    assert!(start("3").result().is_err());
    assert!(Worker::start(&res, make(&target, "1")).unwrap().result().is_err());
    assert_eq!(fs::read(&target).unwrap(), saved);
    assert_eq!(fs::read(&input).unwrap(), original);
}
