use std::fs;
use std::path::Path;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.len() != 6 {
        eprintln!("usage: accept_update <updates_dir> <name> <version> <downloaded> <signature_file> <public_key>");
        std::process::exit(2);
    }
    let signature = match fs::read_to_string(&args[4]) {
        Ok(text) => text,
        Err(e) => {
            eprintln!("cannot read signature file: {e}");
            std::process::exit(1);
        }
    };
    match ava_core::update::accept_update(Path::new(&args[0]), &args[1], &args[2], Path::new(&args[3]), &signature, &args[5]) {
        Ok(path) => println!("accepted {}", path.display()),
        Err(e) => {
            eprintln!("{e}");
            std::process::exit(1);
        }
    }
}
