// The normal Send/Enter composer entry point, without a live model or provider.
use super::*;

fn test_app() -> (tempfile::TempDir, AvaApp) {
    let dir = tempfile::tempdir().unwrap();
    let data = UserPaths::new(dir.path().join("Ava data"));
    let mut app = AvaApp::open(data, Resources::discover(), Some(String::new())).unwrap();
    // Construct offline so no provider or updater starts during the test, then
    // exercise the regular composer. No routes exist for a remote fallback.
    app.force_offline = false;
    app.fcc.routes.clear();
    app.settings.model_mode = "local".into();
    (dir, app)
}

#[test]
fn selected_local_runner_stopped_saves_message_and_reports_local_error() {
    let (_dir, mut app) = test_app();
    app.input = "local question".into();
    app.send_current_input(&egui::Context::default());
    assert!(app.pending.is_none());
    let transcript = app.chat.transcript();
    assert_eq!(transcript.len(), 2);
    assert_eq!(transcript[0].2, "local question");
    assert_eq!(transcript[1].0, "ava");
    assert!(transcript[1].2.contains("local runner"), "{:?}", transcript);
    assert!(!transcript[1].2.contains("add a key"), "{:?}", transcript);
}
