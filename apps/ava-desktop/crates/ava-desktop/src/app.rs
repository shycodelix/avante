//! The Ava desktop window: a pure Rust egui UI (no webview, no system webkit)
//! with Desktop OS tokens, local cut export, one thread with memory,
//! watchers, connected apps, bundled bots and installer details.

#[path = "cuts.rs"]
mod cuts;

use crate::process::{self, Resources, Sidecar};
use ava_core::apps::{connect_app, disconnect_app, load_connected, load_registry, AppsRegistry, ConnectedMap};
use ava_core::chat::ChatEngine;
use ava_core::models::{lane_hint, load_fcc, load_policy, picker_rows, route_guard, FccConfig, Policy, Route};
use ava_core::paths::UserPaths;
use ava_core::theme;
use ava_core::thread::{Entry, KEEP_TURNS};
use ava_core::time::{day_string, now_secs};
use ava_core::watchers::Watchers;
use eframe::egui;
use egui::RichText;
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Receiver, TryRecvError};
use std::sync::Arc;
use std::time::{Duration, Instant};

const UI_FONT: &[u8] = include_bytes!("../../../assets/fonts/dm-sans-variable.ttf");
const LABEL_FONT: &[u8] = include_bytes!("../../../assets/fonts/silkscreen.ttf");

fn c(rgb: [u8; 3]) -> egui::Color32 {
    egui::Color32::from_rgb(rgb[0], rgb[1], rgb[2])
}

fn font_ui(size: f32) -> egui::FontId {
    egui::FontId::new(size, egui::FontFamily::Name(theme::FAMILY_UI.into()))
}

fn font_label(size: f32) -> egui::FontId {
    egui::FontId::new(size, egui::FontFamily::Name(theme::FAMILY_LABEL.into()))
}

fn rt(text: &str, size: f32, label_font: bool, rgb: [u8; 3]) -> RichText {
    let font = if label_font { font_label(size) } else { font_ui(size) };
    RichText::new(text).font(font).color(c(rgb))
}

fn card<R>(ui: &mut egui::Ui, add: impl FnOnce(&mut egui::Ui) -> R) -> R {
    egui::Frame::NONE
        .fill(c(theme::PAPER_RAISED))
        .stroke(egui::Stroke::new(1.0_f32, c(theme::LINE)))
        .corner_radius(egui::CornerRadius::same(8))
        .inner_margin(egui::Margin::same(14))
        .show(ui, add)
        .inner
}

fn install_fonts(ctx: &egui::Context) {
    let mut fonts = egui::FontDefinitions::default();
    fonts
        .font_data
        .insert("ava_ui".to_owned(), Arc::new(egui::FontData::from_static(UI_FONT)));
    fonts
        .font_data
        .insert("ava_label".to_owned(), Arc::new(egui::FontData::from_static(LABEL_FONT)));
    if let Some(family) = fonts.families.get_mut(&egui::FontFamily::Proportional) {
        family.insert(0, "ava_ui".to_owned());
    }
    let label_family = egui::FontFamily::Name(theme::FAMILY_LABEL.into());
    fonts.families.insert(label_family, vec!["ava_label".to_owned(), "ava_ui".to_owned()]);
    let ui_family = egui::FontFamily::Name(theme::FAMILY_UI.into());
    fonts.families.insert(ui_family, vec!["ava_ui".to_owned(), "ava_label".to_owned()]);
    ctx.set_fonts(fonts);
}

fn apply_theme(ctx: &egui::Context) {
    let mut style = (*ctx.style()).clone();
    let mut visuals = egui::Visuals::dark();
    visuals.override_text_color = Some(c(theme::INK));
    visuals.panel_fill = c(theme::PAPER);
    visuals.window_fill = c(theme::PAPER_RAISED);
    visuals.extreme_bg_color = c(theme::PAPER_SUNK);
    visuals.faint_bg_color = c(theme::PAPER_RAISED);
    visuals.widgets.noninteractive.bg_fill = c(theme::PAPER_RAISED);
    visuals.widgets.noninteractive.bg_stroke = egui::Stroke::new(1.0_f32, c(theme::LINE));
    visuals.widgets.noninteractive.fg_stroke = egui::Stroke::new(1.0_f32, c(theme::INK));
    visuals.widgets.inactive.bg_fill = c(theme::N800);
    visuals.widgets.inactive.weak_bg_fill = c(theme::PAPER_RAISED);
    visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0_f32, c(theme::LINE));
    visuals.widgets.inactive.fg_stroke = egui::Stroke::new(1.0_f32, c(theme::INK));
    visuals.widgets.hovered.bg_fill = c(theme::N700);
    visuals.widgets.hovered.weak_bg_fill = c(theme::N700);
    visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.0_f32, c(theme::SIGNAL));
    visuals.widgets.hovered.fg_stroke = egui::Stroke::new(1.0_f32, c(theme::INK));
    visuals.widgets.active.bg_fill = c(theme::MINT700);
    visuals.widgets.active.weak_bg_fill = c(theme::MINT700);
    visuals.widgets.active.bg_stroke = egui::Stroke::new(1.0_f32, c(theme::SIGNAL));
    visuals.widgets.active.fg_stroke = egui::Stroke::new(1.0_f32, c(theme::INK));
    visuals.selection.bg_fill = c(theme::N700);
    visuals.selection.stroke = egui::Stroke::new(1.0_f32, c(theme::SIGNAL));
    style.visuals = visuals;
    style.spacing.item_spacing = egui::vec2(8.0, 8.0);
    style.spacing.button_padding = egui::vec2(12.0, 8.0);
    style.spacing.interact_size = egui::vec2(44.0, 32.0);
    ctx.set_style(style);
}

/// The app icon drawn in code: a mint bottle on the dark ink ground. The
/// packaging script draws the same shape for the .ico / .icns / .png files.
pub fn icon_rgba() -> Vec<u8> {
    let size = 64usize;
    let mut rgba = vec![0u8; size * size * 4];
    for y in 0..size {
        for x in 0..size {
            let idx = (y * size + x) * 4;
            let mut rgb = theme::N850;
            // Bottle body with rounded corners.
            let body = x >= 22 && x < 43 && y >= 20 && y < 55;
            let corner_x = if x < 24 || x >= 41 { true } else { false };
            let corner_y = if y < 22 || y >= 53 { true } else { false };
            if body && !(corner_x && corner_y) {
                rgb = theme::SIGNAL;
            }
            // Neck and cap.
            if x >= 28 && x < 37 && y >= 12 && y < 21 {
                rgb = theme::SIGNAL;
            }
            if x >= 26 && x < 39 && y >= 8 && y < 13 {
                rgb = theme::INK;
            }
            // Shine line.
            if x >= 26 && x < 28 && y >= 26 && y < 47 {
                rgb = theme::N50;
            }
            rgba[idx] = rgb[0];
            rgba[idx + 1] = rgb[1];
            rgba[idx + 2] = rgb[2];
            rgba[idx + 3] = 255;
        }
    }
    rgba
}

pub fn icon_data() -> egui::IconData {
    egui::IconData { rgba: icon_rgba(), width: 64, height: 64 }
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Screen {
    Chat,
    Cuts,
    Sessions,
    Bots,
    Models,
    Watchers,
    Apps,
    Settings,
}

impl Screen {
    const ALL: [Screen; 8] = [
        Screen::Chat,
        Screen::Cuts,
        Screen::Sessions,
        Screen::Bots,
        Screen::Models,
        Screen::Watchers,
        Screen::Apps,
        Screen::Settings,
    ];
    fn title(self) -> &'static str {
        match self {
            Screen::Chat => "Chat",
            Screen::Cuts => "Export cut",
            Screen::Sessions => "Sessions",
            Screen::Bots => "Bots",
            Screen::Models => "Models",
            Screen::Watchers => "Watchers",
            Screen::Apps => "Apps",
            Screen::Settings => "Settings",
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default)]
struct Settings {
    model_mode: String,
    manual_route: String,
    effort: String,
    auto_update: bool,
    llama_model: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            model_mode: "budget".into(),
            manual_route: "glm-5.3-flash".into(),
            effort: "Auto".into(),
            auto_update: true,
            llama_model: String::new(),
        }
    }
}

#[derive(Clone)]
struct Toast {
    id: u64,
    text: String,
    born: f64,
    warn: bool,
}

struct PendingChat {
    rx: Receiver<Result<String, String>>,
    day: String,
    route_name: String,
}

pub struct AvaApp {
    pub started_at: Instant,
    pub smoke_ok: Option<Arc<AtomicBool>>,
    paths: UserPaths,
    res: Resources,
    chat: ChatEngine,
    watchers: Watchers,
    policy: Policy,
    fcc: FccConfig,
    apps_registry: AppsRegistry,
    connected: ConnectedMap,
    settings: Settings,
    screen: Screen,
    cuts: cuts::Cuts,
    input: String,
    toasts: Vec<Toast>,
    toast_seq: u64,
    show_memory: bool,
    remember_input: String,
    pending: Option<PendingChat>,
    sidecar: Option<Sidecar>,
    sidecar_status: String,
    fcc_child: Option<std::process::Child>,
    fcc_up: bool,
    llama_runner: Option<process::LocalRunner>,
    llama_up: bool,
    last_watch_secs: u64,
    last_poll: Instant,
    tray: Option<tray_icon::TrayIcon>,
    hotkey_manager: Option<global_hotkey::GlobalHotKeyManager>,
    tray_status: String,
    hotkey_status: String,
    platform_ready: bool,
    doctor_rx: Option<Receiver<process::DoctorReport>>,
    doctor_report: Option<process::DoctorReport>,
    update_rx: Option<Receiver<process::UpdateResult>>,
    update_status: String,
    watcher_label: String,
    watcher_prompt: String,
    watcher_every: String,
    watcher_once: bool,
    app_token: String,
    app_selected: String,
    key_provider: String,
    key_input: String,
    smoke_text: Option<String>,
    smoke_started: bool,
    force_offline: bool,
    first_frame_printed: bool,
    first_frame_ms: Option<u128>,
}

impl AvaApp {
    pub fn open(data: UserPaths, res: Resources, smoke_text: Option<String>) -> Result<Self, String> {
        data.ensure().map_err(|e| format!("cannot create the user data folder: {e}"))?;
        let chat = ChatEngine::open(data.clone())?;
        let watchers = Watchers::open(data.watchers_file())?;
        let policy = load_policy()?;
        let fcc = load_fcc()?;
        let apps_registry = load_registry()?;
        let connected = load_connected(&data.apps_secrets_file());
        let settings: Settings = match data.read_file("settings.json") {
            Ok(Some(text)) => serde_json::from_str(&text).unwrap_or_default(),
            _ => Settings::default(),
        };
        let force_offline = smoke_text.is_some();
        let (sidecar, sidecar_status) = match Sidecar::start(&res, &data) {
            Ok(mut sidecar) => {
                let status = sidecar.status_line();
                (Some(sidecar), status)
            }
            Err(e) => (None, format!("error: {e}")),
        };
        let key_provider = fcc
            .secrets
            .providers
            .iter()
            .find(|p| p.id == "openrouter")
            .or_else(|| fcc.secrets.providers.first())
            .map(|p| p.id.clone())
            .unwrap_or_else(|| "openrouter".into());
        let mut app = Self {
            started_at: Instant::now(),
            smoke_ok: None,
            paths: data,
            res,
            chat,
            watchers,
            policy,
            fcc,
            apps_registry,
            connected,
            settings,
            screen: Screen::Chat,
            cuts: cuts::Cuts::default(),
            input: String::new(),
            toasts: Vec::new(),
            toast_seq: 1,
            show_memory: false,
            remember_input: String::new(),
            pending: None,
            sidecar,
            sidecar_status,
            fcc_child: None,
            fcc_up: false,
            llama_runner: None,
            llama_up: false,
            last_watch_secs: 0,
            last_poll: Instant::now(),
            tray: None,
            hotkey_manager: None,
            tray_status: "starting…".into(),
            hotkey_status: "starting…".into(),
            platform_ready: false,
            doctor_rx: None,
            doctor_report: None,
            update_rx: None,
            update_status: "not checked yet".into(),
            watcher_label: String::new(),
            watcher_prompt: String::new(),
            watcher_every: "60".into(),
            watcher_once: false,
            app_token: String::new(),
            app_selected: "github".into(),
            key_provider,
            key_input: String::new(),
            smoke_text,
            smoke_started: false,
            force_offline,
            first_frame_printed: false,
            first_frame_ms: None,
        };
        // Auto-start the bundled FCC router when a model key is already
        // stored, so online model lanes are ready without a click. It never
        // blocks startup and the app works without it.
        let keys = process::load_fcc_keys(&app.paths);
        let wants_router = !keys.is_empty();
        let env_offline = std::env::var("AVA_OFFLINE").ok().as_deref() == Some("1");
        if wants_router && app.settings.model_mode != "local" && !force_offline && !env_offline && !process::port_open("127.0.0.1", app.fcc.service.port, 60) {
            if let Ok(child) = process::start_fcc(&app.res, &app.paths, &app.fcc) {
                app.fcc_child = Some(child);
            }
        }
        // Auto-update check in the background (never delays the first frame).
        if app.settings.auto_update && !force_offline && !env_offline {
            let (tx, rx) = mpsc::channel();
            let res = app.res.clone();
            let paths = app.paths.clone();
            std::thread::spawn(move || {
                let _ = tx.send(process::check_for_update(&res, &paths, ava_core::VERSION));
            });
            app.update_rx = Some(rx);
            app.update_status = "checking in the background…".into();
        }
        Ok(app)
    }

    pub fn attach(self, cc: &eframe::CreationContext<'_>) -> Self {
        install_fonts(&cc.egui_ctx);
        apply_theme(&cc.egui_ctx);
        self
    }

    fn save_settings(&self) {
        if let Ok(body) = serde_json::to_string_pretty(&self.settings) {
            let _ = self.paths.write_file("settings.json", &body);
        }
    }

    fn toast(&mut self, text: impl Into<String>) {
        let id = self.toast_seq;
        self.toast_seq += 1;
        let text: String = text.into();
        let warn = text.starts_with("error")
            || text.contains("failed")
            || text.contains("unavailable")
            || text.contains("refused")
            || text.contains("missing");
        self.toasts.push(Toast { id, text, born: 0.0, warn });
        if self.toasts.len() > 5 {
            let drop_n = self.toasts.len() - 5;
            self.toasts.drain(0..drop_n);
        }
    }

    fn effective_route(&self) -> Option<&Route> {
        if self.settings.model_mode == "manual" {
            if let Some(route) = self.fcc.route(&self.settings.manual_route) {
                return Some(route);
            }
        }
        let order = self.fcc.routes_for("coding");
        order
            .iter()
            .copied()
            .find(|r| process::route_has_key(&self.fcc, &self.paths, r))
            .or_else(|| order.first().copied())
    }

    fn trait_route_label(&self) -> String {
        if self.settings.model_mode == "local" {
            return format!("local GGUF · {} · no remote fallback", if self.llama_up { "runner started" } else { "start runner in Bots" });
        }
        if process::remote_offline() { return "offline · remote FCC disabled".into(); }
        match self.effective_route() {
            Some(route) => {
                let keyed = process::route_has_key(&self.fcc, &self.paths, route);
                format!(
                    "{} · {} · {}",
                    route.name,
                    route.hint,
                    if keyed { "key ready" } else { "offline · no key" }
                )
            }
            None => "no lanes in registry/fcc.json".into(),
        }
    }

    fn start_fcc_now(&mut self) {
        if self.force_offline || process::remote_offline() || self.settings.model_mode == "local" {
            self.toast("remote FCC disabled in offline/local mode");
            return;
        }
        if process::port_open("127.0.0.1", self.fcc.service.port, 60) {
            self.fcc_up = true;
            self.toast("FCC router is already up on 127.0.0.1:8082");
            return;
        }
        match process::start_fcc(&self.res, &self.paths, &self.fcc) {
            Ok(child) => {
                self.fcc_child = Some(child);
                self.toast("starting the bundled FCC router…");
            }
            Err(e) => self.toast(e),
        }
    }

    fn stop_fcc_now(&mut self) {
        process::stop_child(&mut self.fcc_child);
        self.fcc_up = false;
        self.toast("FCC router stopped");
    }

    fn start_llama_now(&mut self) {
        if self.llama_runner.as_mut().is_some_and(|runner| runner.running()) {
            self.toast("local runner already started");
            return;
        }
        self.llama_runner = None;
        let model = self.settings.llama_model.trim().to_string();
        match process::start_llama(&self.res, &self.paths, std::path::Path::new(&model)) {
            Ok(runner) => {
                self.llama_runner = Some(runner);
                self.toast("starting private local llama-server; select local GGUF chat in Models");
            }
            Err(e) => self.toast(e),
        }
    }

    fn stop_llama_now(&mut self) {
        self.llama_runner = None;
        self.llama_up = false;
        self.toast("llama-server stopped");
    }

    fn restart_sidecar(&mut self) {
        self.sidecar = None;
        match Sidecar::start(&self.res, &self.paths) {
            Ok(mut sidecar) => {
                self.sidecar_status = sidecar.status_line();
                self.sidecar = Some(sidecar);
                self.toast("engine sidecar restarted");
            }
            Err(e) => {
                self.sidecar_status = format!("error: {e}");
                self.toast(format!("engine sidecar failed: {e}"));
            }
        }
    }

    fn send_current_input(&mut self, ctx: &egui::Context) {
        if self.input.trim().is_empty() || self.pending.is_some() {
            return;
        }
        let before = self.chat.thread().entries().len();
        self.send_text(self.input.clone(), ctx);
        // The synchronous send path appends the user turn before transport.
        // If a later reply or model fails, the accepted message is still saved.
        // Keep only a genuinely unaccepted draft available for another attempt.
        if self.chat.thread().entries().len() > before {
            self.input.clear();
        }
    }

    /// The one send path: the Send button, Enter and the smoke test all call
    /// this. Offline (or forced offline) it writes both turns synchronously; a
    /// keyed lane runs on a worker thread while the window stays live.
    fn send_text(&mut self, text: String, _ctx: &egui::Context) {
        let message = match ava_core::chat::prepare_user_text(&text) {
            Ok(message) => message,
            Err(e) => {
                self.toast(e);
                return;
            }
        };
        let trimmed = message.as_ref();
        let day = day_string(now_secs());
        let command = ava_core::chat::export_help(trimmed).is_some()
            || trimmed == "/rules"
            || trimmed.starts_with("/rules ")
            || trimmed.starts_with("/remember ")
            || trimmed.starts_with("/forget ")
            || trimmed.starts_with("remember: ");
        if self.force_offline || command {
            if let Err(e) = self.chat.send(trimmed, &day, None) {
                self.toast(format!("chat: {e}"));
            }
            return;
        }
        if self.settings.model_mode == "local" {
            self.send_local_chat(trimmed, &day);
            return;
        }
        if process::remote_offline() {
            match self.chat.append_user(trimmed, &day) {
                Ok(_) => {
                    let _ = self.chat.append_ava_reply("saved to your thread; AVA_OFFLINE disables remote FCC. Select local GGUF chat to use your runner.", &day, false);
                }
                Err(e) => self.toast(format!("chat: {e}")),
            }
            return;
        }
        let route = self.effective_route().cloned();
        let keyed = route
            .as_ref()
            .map(|r| process::route_has_key(&self.fcc, &self.paths, r))
            .unwrap_or(false);
        if let (Some(route), true) = (route, keyed) {
            match self.chat.append_user(trimmed, &day) {
                Ok((_user_id, prompt)) => match process::prepare_chat_call(&self.fcc, &self.paths, &route.id, &prompt, trimmed) {
                    Ok(call) => {
                        let (tx, rx) = mpsc::channel();
                        let res = self.res.clone();
                        std::thread::spawn(move || {
                            let result = process::perform_chat_call(&call, &res);
                            let _ = tx.send(result);
                        });
                        self.pending = Some(PendingChat { rx, day, route_name: route.name.clone() });
                        if self.fcc_child.is_none() {
                            self.start_fcc_now();
                        }
                    }
                    Err(e) => {
                        let _ = self.chat.append_ava_reply(&e, &day, false);
                        self.toast(e);
                    }
                },
                Err(e) => self.toast(format!("chat: {e}")),
            }
        } else if let Err(e) = self.chat.send(trimmed, &day, None) {
            self.toast(format!("chat: {e}"));
        }
    }

    fn send_local_chat(&mut self, text: &str, day: &str) {
        let candidates = match self.chat.append_local_user(text, day) {
            Ok((_, prompt)) => prompt,
            Err(e) => { self.toast(format!("chat: {e}")); return; }
        };
        let result = self.llama_runner.as_mut()
            .ok_or_else(|| "local runner stopped; start it in Bots with your GGUF".to_string())
            .and_then(|runner| runner.prepare(candidates, text));
        match result {
            Ok(call) => {
                let (tx, rx) = mpsc::channel();
                std::thread::spawn(move || {
                    let _ = tx.send(process::perform_local_chat(&call));
                });
                self.pending = Some(PendingChat { rx, day: day.into(), route_name: "local GGUF".into() });
            }
            Err(e) => {
                let reply = format!("saved to your thread; {e}. No remote fallback.");
                let _ = self.chat.append_ava_reply(&reply, day, false);
                self.toast(e);
            }
        }
    }

    fn run_smoke(&mut self, ctx: &egui::Context) {
        self.smoke_started = true;
        let text = self.smoke_text.clone().unwrap_or_default();
        let sidecar_ok = self.sidecar.is_some();
        self.input = text.clone();
        self.send_current_input(ctx);
        let transcript = self.chat.transcript();
        let last = transcript.last().cloned();
        let prev = if transcript.len() >= 2 { Some(transcript[transcript.len() - 2].clone()) } else { None };
        let replied = last
            .as_ref()
            .map(|(who, role, body)| who == "ava" && role == "assistant" && !body.trim().is_empty())
            .unwrap_or(false);
        let echoed = prev.map(|(_, _, body)| body.trim() == text.trim()).unwrap_or(false);
        let thread_path = self.paths.thread_file();
        let on_disk = std::fs::read_to_string(&thread_path)
            .map(|body| body.contains(text.trim()))
            .unwrap_or(false);
        let ok = sidecar_ok && replied && echoed && on_disk;
        if ok {
            println!(
                "smoke: ok message={:?} reply={:?} turns={} sidecar=ok data={} thread={} first_frame_ms={}",
                text,
                last.as_ref().map(|t| t.2.clone()).unwrap_or_default(),
                transcript.len(),
                self.paths.root().display(),
                thread_path.display(),
                self.first_frame_ms.unwrap_or(0)
            );
            if let Some(flag) = &self.smoke_ok {
                flag.store(true, Ordering::SeqCst);
            }
        } else {
            println!(
                "smoke: failed sidecar={} replied={} echoed={} on_disk={} data={}",
                sidecar_ok,
                replied,
                echoed,
                on_disk,
                self.paths.root().display()
            );
        }
        let _ = std::io::Write::flush(&mut std::io::stdout());
        ctx.send_viewport_cmd(egui::ViewportCommand::Close);
    }

    fn init_platform(&mut self) {
        match tray_icon::Icon::from_rgba(icon_rgba(), 64, 64) {
            Ok(icon) => {
                let menu = tray_icon::menu::Menu::new();
                let show = tray_icon::menu::MenuItem::with_id("show", "Show Ava", true, None);
                let quit = tray_icon::menu::MenuItem::with_id("quit", "Quit", true, None);
                let _ = menu.append(&show);
                let _ = menu.append(&tray_icon::menu::PredefinedMenuItem::separator());
                let _ = menu.append(&quit);
                match tray_icon::TrayIconBuilder::new()
                    .with_menu(Box::new(menu))
                    .with_tooltip("Ava — one thread")
                    .with_icon(icon)
                    .build()
                {
                    Ok(tray) => {
                        self.tray = Some(tray);
                        self.tray_status = "tray icon up · Show Ava / Quit".into();
                    }
                    Err(e) => self.tray_status = format!("tray unavailable: {e}"),
                }
            }
            Err(e) => self.tray_status = format!("tray icon invalid: {e}"),
        }
        match global_hotkey::GlobalHotKeyManager::new() {
            Ok(manager) => {
                let mods = global_hotkey::hotkey::Modifiers::CONTROL | global_hotkey::hotkey::Modifiers::SHIFT;
                let hotkey = global_hotkey::hotkey::HotKey::new(Some(mods), global_hotkey::hotkey::Code::Space);
                match manager.register(hotkey) {
                    Ok(()) => {
                        self.hotkey_status = "Ctrl+Shift+Space · global hotkey".into();
                        self.hotkey_manager = Some(manager);
                    }
                    Err(e) => {
                        self.hotkey_status = format!("hotkey unavailable: {e}");
                        self.hotkey_manager = Some(manager);
                    }
                }
            }
            Err(e) => self.hotkey_status = format!("hotkey manager unavailable: {e}"),
        }
    }

    fn poll_platform(&mut self, ctx: &egui::Context) {
        while let Ok(event) = tray_icon::menu::MenuEvent::receiver().try_recv() {
            if event.id.0 == "quit" {
                ctx.send_viewport_cmd(egui::ViewportCommand::Close);
            } else if event.id.0 == "show" {
                ctx.send_viewport_cmd(egui::ViewportCommand::Visible(true));
                ctx.send_viewport_cmd(egui::ViewportCommand::Focus);
            }
        }
        while let Ok(event) = global_hotkey::GlobalHotKeyEvent::receiver().try_recv() {
            if event.state == global_hotkey::HotKeyState::Pressed {
                ctx.send_viewport_cmd(egui::ViewportCommand::Visible(true));
                ctx.send_viewport_cmd(egui::ViewportCommand::Focus);
            }
        }
    }

    fn poll_background(&mut self, ctx: &egui::Context) {
        if let Some(pending) = self.pending.take() {
            match pending.rx.try_recv() {
                Ok(Ok(reply)) => {
                    let attributed = if pending.route_name == "local GGUF" { format!("[local GGUF] {reply}") } else { reply };
                    let _ = self.chat.append_ava_reply(&attributed, &pending.day, true);
                    self.toast(format!("{} answered", pending.route_name));
                }
                Ok(Err(e)) => {
                    let line = format!(
                        "saved to your thread. no model answer this turn ({}); your message is kept and the thread still works offline.",
                        e
                    );
                    let _ = self.chat.append_ava_reply(&line, &pending.day, false);
                    self.toast("model lane failed; message saved");
                }
                Err(TryRecvError::Empty) => {
                    self.pending = Some(pending);
                }
                Err(TryRecvError::Disconnected) => {
                    let _ = self.chat.append_ava_reply(
                        "saved to your thread. the model worker stopped before answering; the thread still works offline.",
                        &pending.day,
                        false,
                    );
                }
            }
        }
        if let Some(rx) = &self.doctor_rx {
            if let Ok(report) = rx.try_recv() {
                self.update_status = if report.ok { "doctor: all bundled checks passed".into() } else { format!("doctor: {} problems", report.problems.len()) };
                if !report.ok {
                    self.toast(format!("doctor found {} problems", report.problems.len()));
                }
                self.doctor_report = Some(report);
                self.doctor_rx = None;
            }
        }
        if let Some(rx) = &self.update_rx {
            if let Ok(result) = rx.try_recv() {
                self.update_status = result.line.clone();
                if result.downloaded.is_some() {
                    process::notify_os("Ava update ready", &result.line);
                }
                self.update_rx = None;
            }
        }
        let _ = ctx;
    }

    fn poll_loops(&mut self, ctx: &egui::Context) {
        let now = now_secs();
        if now != self.last_watch_secs {
            self.last_watch_secs = now;
            let day = day_string(now);
            let due = self.watchers.due(now);
            for item in due {
                let detail = format!("watch: {}", item.prompt);
                if let Ok(true) = self.watchers.record_fire(&item, &day, &detail) {
                    let line = format!("watch fired — {}: {}", item.label, item.prompt);
                    let _ = self.chat.append_watch_turn(&line, &day);
                    self.toast(line.clone());
                    process::notify_os("Ava watch", &line);
                }
            }
        }
        if self.last_poll.elapsed() >= Duration::from_millis(700) {
            self.last_poll = Instant::now();
            self.fcc_up = process::port_open("127.0.0.1", self.fcc.service.port, 50);
            self.llama_up = self.llama_runner.as_mut().is_some_and(|runner| runner.running());
            if !process::child_running(&mut self.fcc_child) {
                // A child that exited is dropped; the port is the truth.
                self.fcc_child = None;
            }
            if !self.llama_up {
                self.llama_runner = None;
            }
            ctx.request_repaint_after(Duration::from_millis(700));
        }
    }

    /* --------------------------------- UI --------------------------------- */

    fn draw_ui(&mut self, ctx: &egui::Context) {
        let now_time = ctx.input(|i| i.time);
        let title = self.screen.title().to_uppercase();
        egui::TopBottomPanel::top("ava-top")
            .frame(
                egui::Frame::NONE
                    .fill(c(theme::PAPER_RAISED))
                    .inner_margin(egui::Margin::symmetric(16, 8)),
            )
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    ui.label(rt("AVA*", 12.0, true, theme::SIGNAL));
                    ui.label(rt("/ DESKTOP OS", 10.0, true, theme::INK_DIM));
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(rt(
                            &format!("{title} · v{}", ava_core::VERSION),
                            9.0,
                            true,
                            theme::INK_FAINT,
                        ));
                    });
                });
            });

        if self.screen == Screen::Chat {
            egui::TopBottomPanel::bottom("ava-composer")
                .frame(
                    egui::Frame::NONE
                        .fill(c(theme::PAPER_RAISED))
                        .inner_margin(egui::Margin::symmetric(16, 12)),
                )
                .show(ctx, |ui| self.ui_composer(ui));
        }

        egui::SidePanel::left("ava-nav")
            .exact_width(176.0)
            .frame(
                egui::Frame::NONE
                    .fill(c(theme::PAPER))
                    .inner_margin(egui::Margin::symmetric(12, 16)),
            )
            .show(ctx, |ui| self.ui_nav(ui));

        egui::CentralPanel::default()
            .frame(
                egui::Frame::NONE
                    .fill(c(theme::PAPER))
                    .inner_margin(egui::Margin::same(20)),
            )
            .show(ctx, |ui| match self.screen {
                Screen::Chat => self.ui_chat(ui),
                Screen::Cuts => {
                    egui::ScrollArea::vertical().show(ui, |ui| self.cuts.ui(ui, &self.paths, &self.res));
                }
                Screen::Sessions => self.ui_sessions(ui),
                Screen::Bots => self.ui_bots(ui),
                Screen::Models => self.ui_models(ui),
                Screen::Watchers => self.ui_watchers(ui),
                Screen::Apps => self.ui_apps(ui),
                Screen::Settings => self.ui_settings(ui),
            });

        // Toasts, bottom-right, animated with the Desktop OS base duration.
        if !self.toasts.is_empty() {
            egui::Area::new(egui::Id::new("ava-toasts"))
                .anchor(egui::Align2::RIGHT_BOTTOM, egui::vec2(-16.0, -16.0))
                .order(egui::Order::Foreground)
                .show(ctx, |ui| {
                    for toast in &self.toasts {
                        let t = ctx.animate_bool_with_time(egui::Id::new(("toast", toast.id)), true, theme::DUR_BASE);
                        let alpha = (t * 255.0).round().max(0.0) as u8;
                        let fill_rgb = if toast.warn { theme::N800 } else { theme::PAPER_RAISED };
                        let border_rgb = if toast.warn { theme::WARN } else { theme::SIGNAL };
                        let fill = egui::Color32::from_rgba_unmultiplied(fill_rgb[0], fill_rgb[1], fill_rgb[2], alpha);
                        let border = egui::Color32::from_rgba_unmultiplied(border_rgb[0], border_rgb[1], border_rgb[2], alpha);
                        egui::Frame::NONE
                            .fill(fill)
                            .stroke(egui::Stroke::new(1.0_f32, border))
                            .corner_radius(egui::CornerRadius::same(8))
                            .inner_margin(egui::Margin::symmetric(12, 8))
                            .show(ui, |ui| {
                                ui.label(RichText::new(&toast.text).font(font_ui(13.0)).color(c(theme::INK)));
                            });
                    }
                });
        }
        // Keep expired toasts from collecting; motion stays on, so toasts fade
        // in with animate_bool_with_time and are cleared after five seconds.
        let now_clock = now_time;
        self.toasts.retain(|toast| toast.born == 0.0 || now_clock - toast.born < 5.0);
        for toast in &mut self.toasts {
            if toast.born == 0.0 {
                toast.born = now_clock;
            }
        }
        ctx.request_repaint_after(Duration::from_millis(500));
    }

    fn ui_nav(&mut self, ui: &mut egui::Ui) {
        ui.add_space(4.0);
        ui.label(rt("SCREENS", 9.0, true, theme::INK_FAINT));
        ui.add_space(4.0);
        for screen in Screen::ALL {
            let selected = self.screen == screen;
            let text = RichText::new(screen.title()).font(font_ui(15.0)).color(if selected {
                c(theme::SIGNAL)
            } else {
                c(theme::INK_DIM)
            });
            if ui.selectable_label(selected, text).clicked() {
                self.screen = screen;
            }
        }
        ui.with_layout(egui::Layout::bottom_up(egui::Align::Min), |ui| {
            ui.label(rt("ONE THREAD · MEMORY ON", 8.0, true, theme::INK_FAINT));
            ui.label(rt("MOTION ON · ALWAYS", 8.0, true, theme::INK_FAINT));
            ui.label(rt("WARM PAPER · ONE MINT SIGNAL", 8.0, true, theme::INK_FAINT));
        });
    }

    fn ui_composer(&mut self, ui: &mut egui::Ui) {
        ui.horizontal_top(|ui| {
            let width = (ui.available_width() - 96.0).max(24.0);
            let edit = egui::ScrollArea::vertical()
                .id_salt("ava-compose-scroll")
                .max_width(width)
                .max_height(120.0)
                .auto_shrink([false, true])
                .show(ui, |ui| {
                    ui.add(egui::TextEdit::multiline(&mut self.input)
                        .hint_text("message ava…")
                        .desired_width((ui.available_width() - 8.0).max(24.0))
                        .desired_rows(2)
                        .return_key(egui::KeyboardShortcut::new(egui::Modifiers::SHIFT, egui::Key::Enter)))
                }).inner;
            let can_send = self.pending.is_none() && !self.input.trim().is_empty();
            let send = ui.add_enabled(can_send, egui::Button::new(rt("send →", 10.0, true, theme::SIGNAL_INK)).fill(c(theme::SIGNAL)));
            // Plain Enter is not the text widget's return shortcut, so it
            // remains focused. Shift+Enter inserts a line. Ignore held keys
            // and frames carrying IME events rather than sending a draft twice.
            let enter = ui.input(|i| {
                !i.events.iter().any(|event| matches!(event, egui::Event::Ime(_)))
                    && i.events.iter().any(|event| matches!(event,
                        egui::Event::Key { key: egui::Key::Enter, pressed: true, repeat: false, modifiers, .. }
                            if modifiers.is_none()))
            });
            if send.clicked() || (edit.has_focus() && enter && can_send) {
                self.send_current_input(ui.ctx());
            }
        });
        ui.label(rt(
            "enter sends · shift+enter adds a line · /rules · /remember <rule> · /forget <id> · model lanes connect when online",
            8.0,
            true,
            theme::INK_FAINT,
        ));
    }

    fn ui_chat(&mut self, ui: &mut egui::Ui) {
        let route_label = self.trait_route_label();
        let mut goto_models = false;
        let mut toggle_memory = false;
        let mut compact = false;
        let mut forget_id: Option<String> = None;
        let mut remember_now = false;
        let transcript = self.chat.transcript();
        ui.horizontal_wrapped(|ui| {
            ui.label(rt("LANE", 9.0, true, theme::INK_FAINT));
            ui.label(RichText::new(route_label).font(font_ui(13.0)).color(c(theme::INK_DIM)));
            if ui.button("models").clicked() {
                goto_models = true;
            }
            if ui.button(if self.show_memory { "hide notes" } else { "notes" }).clicked() {
                toggle_memory = true;
            }
            if ui.button("compact").clicked() {
                compact = true;
            }
            ui.label(rt(&format!("{} turns", transcript.len()), 9.0, true, theme::INK_FAINT));
        });
        if goto_models {
            self.screen = Screen::Models;
        }
        if toggle_memory {
            self.show_memory = !self.show_memory;
        }
        if compact {
            let day = day_string(now_secs());
            match self.chat.compact(KEEP_TURNS, &day) {
                Ok(true) => self.toast("thread compacted; every original turn stays in the journal"),
                Ok(false) => self.toast("thread is already compact"),
                Err(e) => self.toast(e),
            }
        }
        if self.show_memory {
            ui.add_space(4.0);
            let live = self.chat.memory().live();
            card(ui, |ui| {
                ui.horizontal(|ui| {
                    ui.label(rt("NOTES", 9.0, true, theme::INK_FAINT));
                    ui.label(RichText::new(format!("{} live facts · offline recall", live.len())).font(font_ui(12.0)).color(c(theme::INK_FAINT)));
                });
                if live.is_empty() {
                    ui.label(RichText::new("no notes yet — say \"remember: …\" or add one here").font(font_ui(12.0)).color(c(theme::INK_DIM)));
                }
                for fact in &live {
                    ui.horizontal(|ui| {
                        ui.label(rt(&fact.id, 8.0, true, theme::INK_FAINT));
                        ui.label(RichText::new(&fact.text).font(font_ui(13.0)).color(c(theme::INK)));
                        if ui.small_button("forget").clicked() {
                            forget_id = Some(fact.id.clone());
                        }
                    });
                }
                ui.horizontal(|ui| {
                    ui.add(egui::TextEdit::singleline(&mut self.remember_input).hint_text("remember a fact…").desired_width(ui.available_width() - 104.0));
                    if ui.button("remember").clicked() {
                        remember_now = true;
                    }
                });
            });
        }
        if let Some(id) = forget_id {
            match self.chat.memory_mut().forget(&id) {
                Ok(true) => self.toast(format!("forgot {id}")),
                Ok(false) => self.toast(format!("no live fact {id}")),
                Err(e) => self.toast(e),
            }
        }
        if remember_now {
            let text = self.remember_input.trim().to_string();
            if !text.is_empty() {
                let day = day_string(now_secs());
                match self.chat.memory_mut().save(&text, "user", &day) {
                    Ok(id) => {
                        self.remember_input.clear();
                        self.toast(format!("noted {id}"));
                    }
                    Err(e) => self.toast(e),
                }
            }
        }
        ui.add_space(6.0);
        egui::ScrollArea::vertical()
            .auto_shrink([false, false])
            .stick_to_bottom(true)
            .show(ui, |ui| {
                if transcript.is_empty() {
                    card(ui, |ui| {
                        ui.label(rt("AVA*", 11.0, true, theme::SIGNAL));
                        ui.label(RichText::new("one endless thread with memory. say hello — offline, your message and ava's note are saved to the journal; with a key and a model lane, ava answers with a model.").font(font_ui(15.0)).color(c(theme::INK)));
                    });
                }
                for (who, role, text) in &transcript {
                    let is_user = role == "user";
                    ui.add_space(2.0);
                    let fill = if is_user { theme::N800 } else { theme::PAPER_RAISED };
                    let border = if is_user { theme::LINE } else { theme::LINE_STRONG };
                    egui::Frame::NONE
                        .fill(c(fill))
                        .stroke(egui::Stroke::new(1.0_f32, c(border)))
                        .corner_radius(egui::CornerRadius::same(8))
                        .inner_margin(egui::Margin::same(12))
                        .show(ui, |ui| {
                            ui.horizontal(|ui| {
                                ui.label(rt(who, 8.0, true, if is_user { theme::INK_DIM } else { theme::SIGNAL }));
                                if !is_user {
                                    ui.label(rt("· one thread", 8.0, true, theme::INK_FAINT));
                                }
                            });
                            ui.label(RichText::new(text).font(font_ui(15.0)).color(c(theme::INK)));
                        });
                }
                if let Some(pending) = &self.pending {
                    let dots = match (ui.input(|i| i.time) * 2.0) as i64 % 4 {
                        0 => "·",
                        1 => "··",
                        2 => "···",
                        _ => "····",
                    };
                    ui.horizontal(|ui| {
                        ui.label(rt("AVA*", 9.0, true, theme::SIGNAL));
                        ui.label(RichText::new(format!("{} is thinking on {}{dots}", "ava", pending.route_name)).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                    });
                }
                ui.add_space(6.0);
            });
    }

    fn ui_sessions(&mut self, ui: &mut egui::Ui) {
        let turns = self.chat.transcript();
        let entries = self.chat.thread().entries().to_vec();
        let notes = self.chat.memory().live().len();
        let thread_path = self.paths.thread_file();
        let mut compact = false;
        card(ui, |ui| {
            ui.label(rt("ONE ENDLESS THREAD", 10.0, true, theme::SIGNAL));
            ui.label(RichText::new(format!("{} turns · {} live notes · {}", turns.len(), notes, thread_path.display())).font(font_ui(13.0)).color(c(theme::INK_DIM)));
            ui.horizontal(|ui| {
                ui.label(rt("sessions are views of the same journal; nothing is ever dropped", 8.0, true, theme::INK_FAINT));
                if ui.button("compact older turns").clicked() {
                    compact = true;
                }
            });
        });
        if compact {
            let day = day_string(now_secs());
            match self.chat.compact(KEEP_TURNS, &day) {
                Ok(true) => self.toast("compacted; original turns stay in the journal"),
                Ok(false) => self.toast("already compact"),
                Err(e) => self.toast(e),
            }
        }
        ui.add_space(8.0);
        // A session card per fold boundary: the current session and any earlier
        // segments, all reading the same append-only journal.
        let mut segments: Vec<(usize, usize, Option<String>)> = vec![(0, 0, None)];
        let mut turn_no = 0usize;
        let mut segment_turns = 0usize;
        let mut preview: Option<String> = None;
        for entry in &entries {
            match entry {
                Entry::Turn { text, .. } => {
                    turn_no += 1;
                    segment_turns += 1;
                    if preview.is_none() {
                        preview = Some(text.clone());
                    }
                }
                Entry::Fold { .. } => {
                    if let Some(last) = segments.last_mut() {
                        last.1 = segment_turns;
                        last.2 = preview.clone();
                    }
                    segments.push((turn_no, 0, None));
                    segment_turns = 0;
                    preview = None;
                }
            }
        }
        if let Some(last) = segments.last_mut() {
            last.1 = segment_turns;
            last.2 = preview;
        }
        egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
            for (index, (start, count, preview)) in segments.iter().enumerate() {
                card(ui, |ui| {
                    ui.horizontal(|ui| {
                        ui.label(rt(&format!("SESSION {:02}", index + 1), 9.0, true, theme::INK_FAINT));
                        ui.label(rt(if index + 1 == segments.len() { "LIVE · ONE THREAD" } else { "COMPACTED VIEW" }, 8.0, true, theme::SIGNAL));
                    });
                    ui.label(RichText::new(format!("turns {}–{} · {} turns", start + 1, start + count, count)).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                    if let Some(preview) = preview {
                        ui.label(RichText::new(preview.chars().take(140).collect::<String>()).font(font_ui(14.0)).color(c(theme::INK)));
                    }
                });
                ui.add_space(6.0);
            }
        });
    }

    fn ui_bots(&mut self, ui: &mut egui::Ui) {
        let mut restart_sidecar = false;
        let mut start_fcc = false;
        let mut stop_fcc = false;
        let mut start_llama = false;
        let mut stop_llama = false;
        let mut llama_model_changed = false;
        let sidecar_status = self.sidecar_status.clone();
        let fcc_up = self.fcc_up;
        let llama_up = self.llama_up;
        let llama_port = self.llama_runner.as_ref().map(|runner| runner.port().to_string()).unwrap_or_else(|| "not started".into());
        let active_watchers = self.watchers.active().len();
        let fcc_port = self.fcc.service.port;
        let res = self.res.clone();
        egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
            card(ui, |ui| {
                ui.label(rt("ENGINE SIDECAR", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(format!("bundled ava-engine-sidecar · {sidecar_status}")).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(rt(&res.sidecar().display().to_string(), 8.0, true, theme::INK_FAINT));
                if ui.button("restart sidecar").clicked() {
                    restart_sidecar = true;
                }
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("FCC ROUTER · AGPL · OWN CPYTHON", 10.0, true, theme::SIGNAL));
                ui.label(
                    RichText::new(format!(
                        "{} · 127.0.0.1:{fcc_port} · {}",
                        if fcc_up { "up" } else if self.fcc_child.is_some() { "starting…" } else { "down" },
                        "only free routes are accepted; every route in registry/fcc.json is free"
                    ))
                    .font(font_ui(13.0))
                    .color(c(theme::INK_DIM)),
                );
                ui.label(rt(&res.python().display().to_string(), 8.0, true, theme::INK_FAINT));
                ui.horizontal(|ui| {
                    if ui.add_enabled(!fcc_up, egui::Button::new("start router")).clicked() {
                        start_fcc = true;
                    }
                    if ui.add_enabled(fcc_up || self.fcc_child.is_some(), egui::Button::new("stop router")).clicked() {
                        stop_fcc = true;
                    }
                    ui.label(rt("keys stay in the user data folder and never enter this child", 8.0, true, theme::INK_FAINT));
                });
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("LOCAL MODEL RUNNER · LLAMA.CPP", 10.0, true, theme::SIGNAL));
                ui.label(
                    RichText::new(format!(
                        "{} · 127.0.0.1:{llama_port} · {}",
                        if llama_up { "started (readiness checked on send)" } else if self.llama_runner.is_some() { "starting…" } else { "down" },
                        "bundled llama-server; bring your own .gguf (no weights are downloaded)"
                    ))
                    .font(font_ui(13.0))
                    .color(c(theme::INK_DIM)),
                );
                ui.label(rt(&res.llama_server().display().to_string(), 8.0, true, theme::INK_FAINT));
                ui.horizontal(|ui| {
                    ui.label(rt("GGUF", 8.0, true, theme::INK_FAINT));
                    if ui.add(egui::TextEdit::singleline(&mut self.settings.llama_model).hint_text("/path/to/model.gguf").desired_width(420.0)).changed() {
                        llama_model_changed = true;
                    }
                    if ui.add_enabled(self.llama_runner.is_none(), egui::Button::new("start runner")).clicked() {
                        start_llama = true;
                    }
                    if ui.button("stop").clicked() {
                        stop_llama = true;
                    }
                });
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("WATCHER BOT", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(format!("{active_watchers} active schedule(s) · checks every second · wakes are written to the thread and sent as notifications")).font(font_ui(13.0)).color(c(theme::INK_DIM)));
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("AVA CHAT BOT", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(self.trait_route_label()).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(rt("offline: thread, memory, sessions, watchers and settings all work; model lanes connect when online", 8.0, true, theme::INK_FAINT));
            });
        });
        if restart_sidecar {
            self.restart_sidecar();
        }
        if start_fcc {
            self.start_fcc_now();
        }
        if stop_fcc {
            self.stop_fcc_now();
        }
        if start_llama {
            self.start_llama_now();
        }
        if stop_llama {
            self.stop_llama_now();
        }
        if llama_model_changed {
            self.save_settings();
        }
    }

    fn ui_models(&mut self, ui: &mut egui::Ui) {
        let policy_modes = self.policy.modes.clone();
        let policy_efforts = self.policy.efforts.clone();
        let lanes = self.policy.models.clone();
        let rows = picker_rows(&self.fcc);
        let routes = self.fcc.routes.clone();
        let providers = self.fcc.secrets.providers.clone();
        let keys = process::load_fcc_keys(&self.paths);
        let current_label = self.trait_route_label();
        let mut new_mode: Option<String> = None;
        let mut new_effort: Option<String> = None;
        let mut pin_route: Option<String> = None;
        let mut set_provider: Option<String> = None;
        let mut save_key = false;
        let mut changed = false;

        egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
            card(ui, |ui| {
                ui.label(rt("LANE NOW", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(current_label).font(font_ui(14.0)).color(c(theme::INK)));
                ui.label(rt("modes are Andy's names; effort is separate", 8.0, true, theme::INK_FAINT));
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("MODES", 10.0, true, theme::INK_FAINT));
                for mode in &policy_modes {
                    let selected = self.settings.model_mode == mode.id;
                    if ui.selectable_label(selected, RichText::new(format!("{} — {}", mode.label, mode.summary)).font(font_ui(13.0))).clicked() {
                        new_mode = Some(mode.id.clone());
                    }
                }
                if ui.selectable_label(self.settings.model_mode == "local", RichText::new("Local GGUF — explicitly use your bundled llama-server, no remote fallback").font(font_ui(13.0))).clicked() {
                    new_mode = Some("local".into());
                }
                ui.add_space(4.0);
                ui.label(rt("EFFORT", 9.0, true, theme::INK_FAINT));
                ui.horizontal_wrapped(|ui| {
                    for effort in &policy_efforts {
                        let selected = self.settings.effort == effort.id;
                        if ui.selectable_label(selected, RichText::new(&effort.id).font(font_ui(13.0))).clicked() {
                            new_effort = Some(effort.id.clone());
                        }
                    }
                });
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("FCC ROUTES · WITH USE HINTS", 10.0, true, theme::INK_FAINT));
                ui.label(rt("free-only guard: a route whose tier is not free is refused before a request", 8.0, true, theme::INK_FAINT));
                for row in &rows {
                    let route = routes.iter().find(|r| r.id == row.id);
                    let guard_ok = route.map(|r| route_guard(&self.fcc, r).is_ok()).unwrap_or(false);
                    let keyed = route.map(|r| process::route_has_key(&self.fcc, &self.paths, r)).unwrap_or(false);
                    ui.horizontal_wrapped(|ui| {
                        ui.label(RichText::new(&row.name).font(font_ui(14.0)).color(c(theme::INK)));
                        ui.label(rt(&format!("[{}]", row.use_for), 8.0, true, theme::INK_FAINT));
                        ui.label(RichText::new(&row.hint).font(font_ui(12.0)).color(c(theme::INK_DIM)));
                        ui.label(rt(&row.fcc_model, 8.0, true, theme::INK_FAINT));
                        ui.label(rt(if keyed { "key ready" } else { "no key" }, 8.0, true, if keyed { theme::SIGNAL } else { theme::INK_FAINT }));
                        if !guard_ok {
                            ui.label(rt("REFUSED BY GUARD", 8.0, true, theme::DANGER));
                        }
                        if self.settings.model_mode == "manual" && self.settings.manual_route == row.id {
                            ui.label(rt("PINNED", 8.0, true, theme::SIGNAL));
                        } else if ui.small_button("pin").clicked() && guard_ok {
                            pin_route = Some(row.id.clone());
                        }
                    });
                }
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("POLICY LANES · USE HINTS", 10.0, true, theme::INK_FAINT));
                for lane in &lanes {
                    ui.label(
                        RichText::new(format!("{}  {}", lane_hint(lane), if lane.enabled { "" } else { " · disabled" }))
                            .font(font_ui(12.0))
                            .color(if lane.enabled { c(theme::INK_DIM) } else { c(theme::INK_FAINT) }),
                    );
                }
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("MODEL KEYS · SECRET STORE", 10.0, true, theme::INK_FAINT));
                ui.label(rt("keys live at secrets/fcc.json (0600); values are never shown here", 8.0, true, theme::INK_FAINT));
                ui.horizontal_wrapped(|ui| {
                    for provider in &providers {
                        let count = keys.get(&provider.id).map(|k| k.len()).unwrap_or(0);
                        let selected = self.key_provider == provider.id;
                        let text = format!("{} ({}){}", provider.name, provider.env, if count > 0 { format!(" · {count} key") } else { String::new() });
                        if ui.selectable_label(selected, RichText::new(text).font(font_ui(12.0))).clicked() {
                            set_provider = Some(provider.id.clone());
                        }
                    }
                });
                ui.horizontal(|ui| {
                    ui.label(rt("KEY", 8.0, true, theme::INK_FAINT));
                    ui.add(egui::TextEdit::singleline(&mut self.key_input).password(true).hint_text("paste a provider key…").desired_width(360.0));
                    if ui.add_enabled(!self.key_input.trim().is_empty(), egui::Button::new("save key")).clicked() {
                        save_key = true;
                    }
                });
                let connect_hint = providers
                    .iter()
                    .find(|p| p.id == self.key_provider)
                    .map(|p| p.url.clone().unwrap_or_else(|| p.connect.clone()))
                    .unwrap_or_default();
                if !connect_hint.is_empty() {
                    ui.label(rt(&format!("create one at: {connect_hint}"), 8.0, true, theme::INK_FAINT));
                }
            });
        });

        if let Some(mode) = new_mode {
            if mode == "local" { process::stop_child(&mut self.fcc_child); self.fcc_up = false; }
            self.settings.model_mode = mode;
            changed = true;
        }
        if let Some(effort) = new_effort {
            self.settings.effort = effort;
            changed = true;
        }
        if let Some(provider) = set_provider {
            self.key_provider = provider;
        }
        if let Some(route_id) = pin_route {
            self.settings.manual_route = route_id.clone();
            self.settings.model_mode = "manual".into();
            changed = true;
            self.toast(format!("pinned {route_id}"));
        }
        if save_key {
            let key = self.key_input.trim().to_string();
            let provider = self.key_provider.clone();
            match process::save_fcc_key(&self.paths, &provider, &key) {
                Ok(()) => {
                    self.key_input.clear();
                    self.toast(format!("saved a key for {provider} (value not shown)"));
                }
                Err(e) => self.toast(e),
            }
        }
        if changed {
            self.save_settings();
        }
    }

    fn ui_watchers(&mut self, ui: &mut egui::Ui) {
        let now = now_secs();
        let active = self.watchers.active();
        let history: Vec<(String, u64, String, String)> = self
            .watchers
            .records()
            .iter()
            .rev()
            .filter_map(|r| match r {
                ava_core::watchers::WatcherRecord::Fire { id, slot, day, detail } => Some((id.clone(), *slot, day.clone(), detail.clone())),
                _ => None,
            })
            .take(12)
            .collect();
        let mut add = false;
        let mut stop_id: Option<String> = None;
        egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
            card(ui, |ui| {
                ui.label(rt("NEW SCHEDULE WATCHER", 10.0, true, theme::SIGNAL));
                ui.horizontal(|ui| {
                    ui.label(rt("LABEL", 8.0, true, theme::INK_FAINT));
                    ui.add(egui::TextEdit::singleline(&mut self.watcher_label).hint_text("morning look").desired_width(200.0));
                    ui.label(rt("EVERY MIN", 8.0, true, theme::INK_FAINT));
                    ui.add(egui::TextEdit::singleline(&mut self.watcher_every).desired_width(64.0));
                    ui.checkbox(&mut self.watcher_once, RichText::new("once").font(font_ui(12.0)));
                });
                ui.horizontal(|ui| {
                    ui.label(rt("PROMPT", 8.0, true, theme::INK_FAINT));
                    ui.add(egui::TextEdit::singleline(&mut self.watcher_prompt).hint_text("say what moved").desired_width(460.0));
                    if ui.button("add watcher").clicked() {
                        add = true;
                    }
                });
                ui.label(rt("a wake is a real turn: written to the thread and sent as a notification; offline too", 8.0, true, theme::INK_FAINT));
            });
            ui.add_space(8.0);
            ui.label(rt(&format!("ACTIVE · {}", active.len()), 9.0, true, theme::INK_FAINT));
            for item in &active {
                let slot = now / item.every_secs;
                let next_at = (slot + 1) * item.every_secs;
                let wait = next_at.saturating_sub(now);
                card(ui, |ui| {
                    ui.horizontal(|ui| {
                        ui.label(rt(&item.id, 8.0, true, theme::INK_FAINT));
                        ui.label(RichText::new(&item.label).font(font_ui(14.0)).color(c(theme::INK)));
                        ui.label(rt(&format!("every {}s · next in {}s{}", item.every_secs, wait, if item.once { " · once" } else { "" }), 8.0, true, theme::INK_DIM));
                        if ui.small_button("stop").clicked() {
                            stop_id = Some(item.id.clone());
                        }
                    });
                    ui.label(RichText::new(&item.prompt).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                });
                ui.add_space(4.0);
            }
            ui.add_space(8.0);
            ui.label(rt("RECENT FIRES", 9.0, true, theme::INK_FAINT));
            if history.is_empty() {
                ui.label(RichText::new("nothing has fired yet").font(font_ui(12.0)).color(c(theme::INK_FAINT)));
            }
            for (id, slot, day, detail) in &history {
                ui.label(RichText::new(format!("{day} · {id} · slot {slot} · {detail}")).font(font_ui(12.0)).color(c(theme::INK_DIM)));
            }
        });
        if add {
            let label = if self.watcher_label.trim().is_empty() { "watch".to_string() } else { self.watcher_label.trim().to_string() };
            let prompt = self.watcher_prompt.trim().to_string();
            let minutes: u64 = self.watcher_every.trim().parse().unwrap_or(0);
            if minutes == 0 {
                self.toast("say how many minutes between wakes (1 or more)");
            } else {
                match self.watchers.add_schedule(&label, &prompt, minutes * 60, self.watcher_once, now) {
                    Ok(id) => {
                        self.watcher_label.clear();
                        self.watcher_prompt.clear();
                        self.toast(format!("watcher {id} added"));
                    }
                    Err(e) => self.toast(e),
                }
            }
        }
        if let Some(id) = stop_id {
            let day = day_string(now);
            match self.watchers.stop(&id, &day) {
                Ok(true) => self.toast(format!("stopped {id}")),
                Ok(false) => self.toast(format!("{id} was not live")),
                Err(e) => self.toast(e),
            }
        }
    }

    fn ui_apps(&mut self, ui: &mut egui::Ui) {
        let apps = self.apps_registry.apps.clone();
        let connected = self.connected.clone();
        let mut selected: Option<String> = None;
        let mut connect = false;
        let mut disconnect_id: Option<String> = None;
        egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
            card(ui, |ui| {
                ui.label(rt("CONNECTED APPS", 10.0, true, theme::SIGNAL));
                ui.label(rt("nine apps live in registry/apps.json · one shape: list, read, write · every write needs a recorded yes", 8.0, true, theme::INK_FAINT));
            });
            ui.add_space(8.0);
            for app in &apps {
                let is_connected = connected.contains_key(&app.id);
                card(ui, |ui| {
                    ui.horizontal_wrapped(|ui| {
                        ui.label(rt(&app.id.to_uppercase(), 9.0, true, if is_connected { theme::SIGNAL } else { theme::INK_FAINT }));
                        ui.label(RichText::new(&app.name).font(font_ui(15.0)).color(c(theme::INK)));
                        ui.label(rt(&format!("{} · {} read · {} write", app.auth, app.read_count(), app.write_count()), 8.0, true, theme::INK_DIM));
                        if is_connected {
                            ui.label(rt("CONNECTED", 8.0, true, theme::SIGNAL));
                        }
                        if ui.small_button("select").clicked() {
                            selected = Some(app.id.clone());
                        }
                        if is_connected && ui.small_button("disconnect").clicked() {
                            disconnect_id = Some(app.id.clone());
                        }
                    });
                    ui.label(
                        RichText::new(format!(
                            "read: {} · write: {}",
                            app.read_tools.iter().map(|t| t.title.clone()).collect::<Vec<_>>().join(", "),
                            if app.write_tools.is_empty() { "none (read-only)".to_string() } else { app.write_tools.iter().map(|t| format!("{} [yes]", t.title)).collect::<Vec<_>>().join(", ") }
                        ))
                        .font(font_ui(12.0))
                        .color(c(theme::INK_DIM)),
                    );
                    ui.label(rt(&format!("scopes: {}", app.scopes.join(" ")), 8.0, true, theme::INK_FAINT));
                });
                ui.add_space(4.0);
            }
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("CONNECT ONE APP", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(format!("selected: {}", self.app_selected)).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.horizontal(|ui| {
                    ui.label(rt("TOKEN", 8.0, true, theme::INK_FAINT));
                    ui.add(egui::TextEdit::singleline(&mut self.app_token).password(true).hint_text("paste the app token (never shown again)").desired_width(360.0));
                    if ui.add_enabled(!self.app_token.trim().is_empty(), egui::Button::new("connect")).clicked() {
                        connect = true;
                    }
                });
                ui.label(rt("stored at secrets/apps.json (0600); tokens never reach the thread, a prompt or a log", 8.0, true, theme::INK_FAINT));
            });
        });
        if let Some(id) = selected {
            self.app_selected = id;
        }
        if connect {
            let token = self.app_token.trim().to_string();
            let id = self.app_selected.clone();
            match connect_app(&self.paths.apps_secrets_file(), &id, &token, now_secs()) {
                Ok(()) => {
                    self.app_token.clear();
                    self.connected = load_connected(&self.paths.apps_secrets_file());
                    self.toast(format!("connected {id} (token stored, value hidden)"));
                }
                Err(e) => self.toast(e),
            }
        }
        if let Some(id) = disconnect_id {
            match disconnect_app(&self.paths.apps_secrets_file(), &id) {
                Ok(_) => {
                    self.connected = load_connected(&self.paths.apps_secrets_file());
                    self.toast(format!("disconnected {id}"));
                }
                Err(e) => self.toast(e),
            }
        }
    }

    fn ui_settings(&mut self, ui: &mut egui::Ui) {
        let mut run_doctor = false;
        let mut check_update = false;
        let mut auto_update_changed = false;
        let data_root = self.paths.root().display().to_string();
        let res_root = self.res.root.display().to_string();
        let tray_status = self.tray_status.clone();
        let hotkey_status = self.hotkey_status.clone();
        let update_status = self.update_status.clone();
        let doctor_report = self.doctor_report.clone();
        let doctor_running = self.doctor_rx.is_some();
        let update_running = self.update_rx.is_some();

        egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
            card(ui, |ui| {
                ui.label(rt("WHERE IT LIVES", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(format!("user data (only folder written on a normal run): {data_root}")).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(RichText::new(format!("install resources (read-only): {res_root}")).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(rt("normal run writes only the user data folder", 8.0, true, theme::INK_FAINT));
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("DESKTOP SHELL", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(format!("tray: {tray_status}")).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(RichText::new(format!("hotkey: {hotkey_status}")).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(RichText::new("notifications: desktop notifications on watch fires and update ready · in-app toasts always").font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(rt("motion stays on everywhere — no reduced-motion switch by design", 8.0, true, theme::INK_FAINT));
                ui.label(rt("type DM Sans (OFL) · labels Silkscreen (OFL) · warm paper, dark ink, one mint signal", 8.0, true, theme::INK_FAINT));
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("BUNDLED RUNTIMES · DOCTOR", 10.0, true, theme::SIGNAL));
                ui.horizontal(|ui| {
                    if ui.add_enabled(!doctor_running, egui::Button::new("run doctor")).clicked() {
                        run_doctor = true;
                    }
                    if doctor_running {
                        ui.label(RichText::new("checking sidecar, ffmpeg, llama-server, bundled CPython, FCC imports, TLS certs…").font(font_ui(12.0)).color(c(theme::INK_DIM)));
                    }
                });
                if let Some(report) = &doctor_report {
                    ui.label(rt(if report.ok { "ALL BUNDLED CHECKS PASSED" } else { "PROBLEMS FOUND" }, 9.0, true, if report.ok { theme::SIGNAL } else { theme::DANGER }));
                    for check in &report.checks {
                        ui.horizontal_wrapped(|ui| {
                            ui.label(rt(if check.ok { "ok" } else { "FAIL" }, 8.0, true, if check.ok { theme::SIGNAL } else { theme::DANGER }));
                            ui.label(rt(&check.key, 8.0, true, theme::INK_DIM));
                            ui.label(RichText::new(&check.detail).font(font_ui(12.0)).color(c(theme::INK_DIM)));
                        });
                    }
                    for problem in &report.problems {
                        ui.label(RichText::new(problem).font(font_ui(12.0)).color(c(theme::DANGER)));
                    }
                } else {
                    ui.label(rt("every runtime dependency is inside the installer: engine sidecar, FCC + CPython, ffmpeg, llama-server, TLS certs, fonts", 8.0, true, theme::INK_FAINT));
                }
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("AUTO-UPDATE", 10.0, true, theme::SIGNAL));
                ui.horizontal(|ui| {
                    if ui.checkbox(&mut self.settings.auto_update, RichText::new("check for updates in the background").font(font_ui(13.0))).changed() {
                        auto_update_changed = true;
                    }
                    if ui.add_enabled(!update_running, egui::Button::new("check now")).clicked() {
                        check_update = true;
                    }
                });
                ui.label(RichText::new(&update_status).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(rt("downloads the platform installer into the user data updates folder over TLS with the bundled CA bundle", 8.0, true, theme::INK_FAINT));
            });
            ui.add_space(8.0);
            card(ui, |ui| {
                ui.label(rt("ABOUT", 10.0, true, theme::SIGNAL));
                ui.label(RichText::new(format!("Ava desktop {} · pure Rust UI, no webview · platform {}", ava_core::VERSION, process::os_name())).font(font_ui(13.0)).color(c(theme::INK_DIM)));
                ui.label(rt("bundled: Avante engine sidecar (Rust) · FCC router (AGPL, own CPython) · static ffmpeg · llama-server · TLS roots · OFL fonts", 8.0, true, theme::INK_FAINT));
            });
        });
        if auto_update_changed {
            self.save_settings();
        }
        if run_doctor {
            let (tx, rx) = mpsc::channel();
            let res = self.res.clone();
            let paths = self.paths.clone();
            std::thread::spawn(move || {
                let report = process::doctor(&res, &paths);
                let _ = tx.send(report);
            });
            self.doctor_rx = Some(rx);
            self.doctor_report = None;
        }
        if check_update {
            let (tx, rx) = mpsc::channel();
            let res = self.res.clone();
            let paths = self.paths.clone();
            std::thread::spawn(move || {
                let result = process::check_for_update(&res, &paths, ava_core::VERSION);
                let _ = tx.send(result);
            });
            self.update_rx = Some(rx);
            self.update_status = "checking…".into();
        }
    }
}

impl eframe::App for AvaApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        if !self.first_frame_printed {
            self.first_frame_printed = true;
            let ms = self.started_at.elapsed().as_millis();
            self.first_frame_ms = Some(ms);
            println!("first-frame-ms={ms}");
            let _ = std::io::Write::flush(&mut std::io::stdout());
        }
        if self.smoke_text.is_some() && !self.smoke_started {
            self.run_smoke(ctx);
        }
        if !self.platform_ready {
            self.platform_ready = true;
            self.init_platform();
        }
        self.poll_platform(ctx);
        self.poll_background(ctx);
        self.poll_loops(ctx);
        self.draw_ui(ctx);
    }
}

#[path = "smoke_export.rs"]
pub(crate) mod smoke_export;

#[cfg(test)]
#[path = "export_flow.rs"]
mod export_flow;

#[cfg(test)]
#[path = "local_chat_flow.rs"]
mod local_chat_flow;

#[cfg(target_os = "linux")]
#[path = "smoke_local_mock.rs"]
pub(crate) mod smoke_local_mock;

#[cfg(target_os = "linux")]
#[path = "smoke_local_real.rs"]
pub(crate) mod smoke_local_real;
