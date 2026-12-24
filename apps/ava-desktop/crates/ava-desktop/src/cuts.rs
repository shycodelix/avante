use super::{card, rt, theme, Resources, UserPaths};
use crate::export::{Manifest, Worker};
use eframe::egui;

pub(super) struct Cuts {
    source: String,
    ranges: Vec<[String; 2]>,
    selected: usize,
    name: String,
    status: String,
    worker: Option<Worker>,
}

impl Default for Cuts {
    fn default() -> Self {
        Self {
            source: String::new(),
            ranges: vec![["0".into(), String::new()]],
            selected: 0,
            name: "cut-1".into(),
            status: String::new(),
            worker: None,
        }
    }
}

impl Drop for Cuts {
    fn drop(&mut self) {
        if let Some(worker) = &self.worker {
            worker.cancel();
        }
    }
}

impl Cuts {
    fn start(&mut self, data: &UserPaths, res: &Resources) -> Result<(), String> {
        let manifest =
            Manifest::selected(data, &self.source, self.selected + 1, &self.ranges[self.selected], &self.name)?;
        self.status = manifest.label();
        self.worker = Some(Worker::start(res, manifest)?);
        Ok(())
    }

    pub(super) fn ui(&mut self, ui: &mut egui::Ui, data: &UserPaths, res: &Resources) {
        if self.worker.as_ref().is_some_and(Worker::finished) {
            self.status = match self.worker.take().unwrap().result() {
                Ok(path) => format!("Completed · {}", path.display()),
                Err(message) => message,
            };
        }
        ui.label(rt("LOCAL VIDEO", 10., true, theme::SIGNAL));
        ui.heading("Export one cut");
        ui.label("H.264 + AAC  ·  Center crop to 9:16  ·  No upload");
        ui.add_space(12.);
        let busy = self.worker.is_some();
        ui.add_enabled_ui(!busy, |ui| {
            card(ui, |ui| {
                ui.strong("Source MP4");
                if !busy {
                    if let Some(path) = ui.input(|i| i.raw.dropped_files.first()?.path.clone()) {
                        self.source = path.display().to_string();
                        self.status.clear();
                    }
                }
                if ui
                    .add(
                        egui::TextEdit::singleline(&mut self.source)
                            .id(egui::Id::new("local-source"))
                            .hint_text("Drop a file here or paste its full path")
                            .desired_width(f32::INFINITY),
                    )
                    .changed()
                {
                    self.status.clear();
                }
                ui.add_space(12.);
                ui.horizontal_wrapped(|ui| {
                    let mut select = self.selected;
                    for i in 0..self.ranges.len() {
                        ui.selectable_value(&mut select, i, format!("Cut {}", i + 1));
                    }
                    if ui.button("Add cut").clicked() {
                        select = self.ranges.len();
                        self.ranges.push([self.ranges[self.selected][1].clone(), String::new()]);
                    }
                    if self.selected != select {
                        self.selected = select;
                        self.name = format!("cut-{}", select + 1);
                        self.status.clear();
                    }
                });
                ui.add_space(8.);
                ui.horizontal(|ui| {
                    for (i, (id, label)) in
                        [("cut-in", "In (seconds)"), ("cut-out", "Out (seconds)")].into_iter().enumerate()
                    {
                        ui.vertical(|ui| {
                            ui.label(label);
                            if ui
                                .add(
                                    egui::TextEdit::singleline(&mut self.ranges[self.selected][i])
                                        .id(egui::Id::new(id))
                                        .desired_width(115.)
                                        .hint_text("0.000"),
                                )
                                .changed()
                            {
                                self.status.clear();
                            }
                        });
                    }
                });
            });
            ui.add_space(12.);
            card(ui, |ui| {
                ui.strong("Save as");
                ui.horizontal(|ui| {
                    if ui.add(egui::TextEdit::singleline(&mut self.name).id(egui::Id::new("export-name"))).changed() {
                        self.status.clear();
                    }
                    ui.label(".mp4");
                });
                ui.weak(data.root().join("exports").display().to_string());
                if ui.button("Export MP4").clicked() {
                    if let Err(message) = self.start(data, res) {
                        self.status = message;
                    }
                }
            });
        });
        ui.add_space(12.);
        if let Some(worker) = &self.worker {
            ui.horizontal(|ui| {
                ui.spinner();
                if ui.button("Cancel").clicked() && worker.cancel() {
                    self.status = "Cancelling…".into();
                }
            });
        }
        ui.label(&self.status);
    }
}
