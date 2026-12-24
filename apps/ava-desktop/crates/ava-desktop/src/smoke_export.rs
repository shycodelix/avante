//! Installed-package diagnostic: the same headless egui controls as the UI
//! select a real cut, invoke its Worker, and observe cancellation/completion.
//! The caller supplies only a fixed, local, synthetic silent fixture.
use super::*;
use egui::{Event, Modifiers, PointerButton, RawInput, Shape};
use std::fs;
use std::path::Path;

type Labels = Vec<(String, egui::Pos2)>;
type Result<T> = std::result::Result<T, String>;

fn click(frame: &mut impl FnMut(Vec<Event>) -> Labels, label: &str) -> Result<()> {
    let labels = frame(vec![]);
    let pos = labels.iter().find(|(text, _)| text == label).map(|(_, pos)| *pos)
        .ok_or_else(|| format!("missing control {label}: {labels:?}"))?;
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
    Ok(())
}

fn fill(ctx: &egui::Context, frame: &mut impl FnMut(Vec<Event>) -> Labels, id: &str, value: &str) {
    ctx.memory_mut(|m| m.request_focus(egui::Id::new(id)));
    frame(vec![
        Event::Key {
            key: egui::Key::A,
            physical_key: None,
            pressed: true,
            repeat: false,
            modifiers: Modifiers::COMMAND,
        },
        Event::Text(value.into()),
    ]);
}

fn wait_status(frame: &mut impl FnMut(Vec<Event>) -> Labels, prefix: &str) -> Result<()> {
    let start = Instant::now();
    loop {
        let labels = frame(vec![]);
        if labels.iter().any(|(text, _)| text.starts_with(prefix)) {
            return Ok(());
        }
        if start.elapsed() >= Duration::from_secs(20) {
            return Err(format!("expected status {prefix}: {labels:?}"));
        }
        std::thread::sleep(Duration::from_millis(10));
    }
}

fn parts(dir: &Path) -> usize {
    fs::read_dir(dir).into_iter().flatten().flatten().filter(|entry| {
        entry.file_name().to_str().is_some_and(|name| {
            name.strip_prefix(".ava-").and_then(|s| s.strip_suffix(".part"))
                .is_some_and(|nonce| nonce.parse::<u128>().is_ok())
        })
    }).count()
}

pub(crate) fn run(data: UserPaths, res: Resources, mode: &str) -> Result<()> {
    let source = data.root().join("fixture.mp4");
    let exports = data.root().join("exports");
    let stage = exports.join(".ava-render");
    let destination = exports.join("cut-2.mp4");
    let escaped = data.root().join("escape.mp4");
    if source.is_symlink() || exports.is_symlink() || destination.exists() || escaped.exists() {
        return Err("export smoke requires a separate fixture sandbox with no output files".into());
    }
    let size = fs::metadata(&source).map_err(|e| format!("fixture: {e}"))?.len();
    if size == 0 || size > 32 * 1024 * 1024 {
        return Err("export smoke: expected a small local fixture".into());
    }
    let original = fs::read(&source).map_err(|e| format!("read fixture: {e}"))?;
    let source_path = source.to_str().ok_or("fixture path must be UTF-8")?;
    let mut app = AvaApp::open(data, res, Some(String::new()))?;
    let ctx = egui::Context::default();
    install_fonts(&ctx);
    let mut frame = |events| {
        let input = RawInput {
            events,
            screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(1100., 800.))),
            ..Default::default()
        };
        ctx.run(input, |ctx| app.draw_ui(ctx)).shapes.into_iter().filter_map(|s| {
            if let Shape::Text(t) = s.shape {
                Some((t.galley.text().to_owned(), t.visual_bounding_rect().center()))
            } else { None }
        }).collect::<Labels>()
    };
    click(&mut frame, "Export cut")?;
    fill(&ctx, &mut frame, "local-source", source_path);
    fill(&ctx, &mut frame, "cut-out", "3");
    click(&mut frame, "Add cut")?;
    fill(&ctx, &mut frame, "cut-in", "3");
    fill(&ctx, &mut frame, "cut-out", "12");
    click(&mut frame, "Cut 1")?;
    click(&mut frame, "Cut 2")?;
    fill(&ctx, &mut frame, "cut-in", "3.400");
    if mode == "cancel" {
        // A longer selected range gives the active worker time to create its
        // private stage. Cancel only once it exists, never a mock or idle job.
        click(&mut frame, "Export MP4")?;
        let start = Instant::now();
        while parts(&stage) == 0 {
            if destination.exists() || start.elapsed() >= Duration::from_secs(10) {
                return Err("export smoke: no active stage to cancel".into());
            }
            std::thread::sleep(Duration::from_millis(1));
        }
        click(&mut frame, "Cancel")?;
        wait_status(&mut frame, "Cancelled")?;
        if destination.exists() || parts(&stage) != 0 {
            return Err("cancelled export published or left a stage".into());
        }
        println!("R-384 export smoke: active worker cancelled; no published file or stage");
    } else {
        fill(&ctx, &mut frame, "cut-out", "5.600");
        click(&mut frame, "Export MP4")?;
        wait_status(&mut frame, "Completed")?;
        let saved = fs::read(&destination).map_err(|e| format!("read selected output: {e}"))?;
        if saved.is_empty() || parts(&stage) != 0 {
            return Err("selected export did not publish cleanly".into());
        }
        // Exercise both refusal paths through the actual controller, not a
        // separate shell export or a direct manifest-only test.
        fill(&ctx, &mut frame, "export-name", "../escape");
        click(&mut frame, "Export MP4")?;
        wait_status(&mut frame, "Use 1")?;
        fill(&ctx, &mut frame, "export-name", "cut-2");
        click(&mut frame, "Export MP4")?;
        wait_status(&mut frame, "File already exists")?;
        if escaped.exists() || fs::read(&destination).map_err(|e| e.to_string())? != saved || parts(&stage) != 0 {
            return Err("refused export escaped, replaced output or left stage".into());
        }
        println!("R-384 export smoke: cut 2 at 3400..5600 ms; path escape and overwrite refused");
    }
    if fs::read(&source).map_err(|e| e.to_string())? != original {
        return Err("source fixture was changed".into());
    }
    println!("R-384 export smoke: {mode} ok; source unchanged");
    Ok(())
}
