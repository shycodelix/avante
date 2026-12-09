/* ---------------------------------------------------------------------------
   The `avante` binary. Four lines on purpose: every decision lives in the
   library so `cargo test` can drive it, and this file only turns an exit code
   into a process status.
   --------------------------------------------------------------------------- */

use std::process::ExitCode;

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match avante_cli::run(&args) {
        Ok(document) => {
            print!("{document}");
            ExitCode::SUCCESS
        }
        Err(message) => {
            eprintln!("avante: {message}");
            ExitCode::FAILURE
        }
    }
}