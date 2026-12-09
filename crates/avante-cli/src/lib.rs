/* ---------------------------------------------------------------------------
   The `avante` command line, as a library.

   The binary in `main.rs` is four lines: this file holds the dispatch, the
   capability registry and the JSON writers, so `cargo test --workspace` drives
   every command headlessly. Nothing here reads the network, the clock or a
   file: every answer is a pure function of its arguments over the engine core.

   The registry is the contract an LLM or a CLI script reads before it calls —
   the same command ids, parameter names and defaults the SDK's `./ai-cli`
   mirror carries, so a schema validated in a browser validates against this.
   --------------------------------------------------------------------------- */

use avante_engine;

/// One command's parameter: the schema a caller reads before it types.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Param {
    pub name: &'static str,
    /// `string`, `number` or `bool`.
    pub kind: &'static str,
    pub required: bool,
    /// The documented default, or an empty string when there is none.
    pub default: &'static str,
}

/// One command: what it does, how it is spelled, what it takes.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Command {
    pub id: &'static str,
    pub summary: &'static str,
    /// The invocation, written out so `--help` is a copy-paste.
    pub usage: &'static str,
    pub params: &'static [Param],
}

const CAPS: Command = Command {
    id: "engine.caps",
    summary: "List every command this engine exposes, with its parameters, as JSON.",
    usage: "avante caps",
    params: &[],
};

const SENS: Command = Command {
    id: "engine.sens",
    summary: "Convert mouse sensitivity between games through centimetres per 360°.",
    usage: "avante sens --from valorant --to cs2 --sens 0.382 [--dpi 1600]",
    params: &[
        Param { name: "from", kind: "string", required: false, default: "valorant" },
        Param { name: "to", kind: "string", required: false, default: "cs2" },
        Param { name: "sens", kind: "number", required: true, default: "" },
        Param { name: "dpi", kind: "number", required: false, default: "1600" },
    ],
};

const DEVICE: Command = Command {
    id: "engine.device",
    summary: "Answer the scaling profile a device's signals imply: tier, targets and budgets.",
    usage: "avante device --cores 8 --memory 8 --refresh 240 --gpu-tier 2 [--dpr 2] [--reduced] [--mobile]",
    params: &[
        Param { name: "cores", kind: "number", required: false, default: "4" },
        Param { name: "memory", kind: "number", required: false, default: "4" },
        Param { name: "refresh", kind: "number", required: false, default: "60" },
        Param { name: "dpr", kind: "number", required: false, default: "1" },
        Param { name: "reduced", kind: "bool", required: false, default: "false" },
        Param { name: "gpu-tier", kind: "number", required: false, default: "1" },
        Param { name: "mobile", kind: "bool", required: false, default: "false" },
    ],
};

const SECTOR: Command = Command {
    id: "engine.sector",
    summary: "Dump one deterministic sector plan: biome, climate, terrain and content counts.",
    usage: "avante sector --seed 24301 --x 0 --z -1 [--lod 0]",
    params: &[
        Param { name: "seed", kind: "number", required: false, default: "24301" },
        Param { name: "x", kind: "number", required: false, default: "0" },
        Param { name: "z", kind: "number", required: false, default: "0" },
        Param { name: "lod", kind: "number", required: false, default: "0" },
    ],
};

const YAW: Command = Command {
    id: "engine.yaw",
    summary: "The yaw table — degrees of camera rotation per mouse count — for one game or all of them.",
    usage: "avante yaw [--game valorant]",
    params: &[Param { name: "game", kind: "string", required: false, default: "" }],
};

const LOOK: Command = Command {
    id: "engine.look",
    summary: "The look multiplier a sensitivity implies for the engine's camera, where 1.0 is the reference feel.",
    usage: "avante look --game valorant --sens 0.382 [--dpi 1600]",
    params: &[
        Param { name: "game", kind: "string", required: false, default: "valorant" },
        Param { name: "sens", kind: "number", required: true, default: "" },
        Param { name: "dpi", kind: "number", required: false, default: "1600" },
    ],
};

/// The capability table: adding a command is adding a line here, and the help,
/// the caps output and the SDK's mirror all read this one list.
pub const COMMANDS: &[Command] = &[CAPS, SENS, DEVICE, SECTOR, YAW, LOOK];

/// A command by id, or `None`.
pub fn command_by_id(id: &str) -> Option<&'static Command> {
    COMMANDS.iter().find(|command| command.id == id)
}

/// The command whose CLI name matches, or `None`. The CLI names are the ids
/// without their `engine.` prefix, which is why `avante caps` reads like a word.
pub fn command_by_name(name: &str) -> Option<&'static Command> {
    COMMANDS.iter().find(|command| command.id == format!("engine.{name}"))
}

fn quote(value: &str) -> String {
    let escaped = value.replace('\\', "\\\\").replace('"', "\\\"");
    format!("\"{escaped}\"")
}

fn number(value: f32) -> String {
    // A finite float prints as itself; NaN and the infinities never reach here
    // because the calculators refuse them, and a JSON document may not say
    // `NaN` at all.
    if value.is_finite() {
        format!("{value}")
    } else {
        "null".to_string()
    }
}

/* ---------- the writers ---------- */

fn caps_json() -> String {
    let commands: Vec<String> = COMMANDS
        .iter()
        .map(|command| {
            let params: Vec<String> = command
                .params
                .iter()
                .map(|param| {
                    let default = if param.default.is_empty() { "null".to_string() } else { quote(param.default) };
                    let required = param.required;
                    format!(
                        "{{\"name\":{},\"kind\":{},\"required\":{required},\"default\":{default}}}",
                        quote(param.name),
                        quote(param.kind)
                    )
                })
                .collect();
            format!(
                "{{\"id\":{},\"summary\":{},\"usage\":{},\"params\":[{}]}}",
                quote(command.id),
                quote(command.summary),
                quote(command.usage),
                params.join(",")
            )
        })
        .collect();
    format!(
        "{{\"command\":\"engine.caps\",\"format\":\"avante.caps\",\"version\":1,\"commands\":[{}]}}\n",
        commands.join(",")
    )
}

fn help() -> String {
    let mut out = String::from("avante — the Avante Engine command line\n\n");
    for command in COMMANDS {
        let usage = command.usage;
        let summary = command.summary;
        out.push_str(&format!("  {usage}\n    {summary}\n"));
    }
    out.push_str("\n  avante --help                    this text (the commands above print JSON)\n");
    out
}

fn sens_json(flags: &Flags) -> Result<String, String> {
    let from = flags.string("from").unwrap_or_else(|| "valorant".to_string());
    let to = flags.string("to").unwrap_or_else(|| "cs2".to_string());
    let sense = flags.number("sens")?.ok_or_else(|| "sens needs --sens <number>".to_string())?;
    let dpi = flags.number("dpi")?.unwrap_or(avante_engine::PRESET_DPI);

    let unknown = |game: &str| format!("unknown game `{game}`; the table is valorant, cs2, roblox, pubg, tarkov, avante");
    let from_yaw = avante_engine::yaw_for(&from).ok_or_else(|| unknown(&from))?;
    let to_yaw = avante_engine::yaw_for(&to).ok_or_else(|| unknown(&to))?;
    let converted = avante_engine::convert_sensitivity(sense, from_yaw, to_yaw, dpi, dpi)
        .ok_or_else(|| "the numbers cannot describe a turn".to_string())?;
    let cm = avante_engine::cm_per_360(dpi, converted, to_yaw)
        .ok_or_else(|| "the numbers cannot describe a turn".to_string())?;
    let gain = avante_engine::look_gain(dpi, sense, from_yaw);
    let edpi = avante_engine::edpi(dpi, sense).unwrap_or(f32::NAN);

    Ok(format!(
        "{{\"command\":\"engine.sens\",\"ok\":true,\"from\":{},\"to\":{},\"sens\":{},\"dpi\":{},\"target_sens\":{},\"cm360\":{},\"edpi\":{},\"gain\":{}}}\n",
        quote(&from),
        quote(&to),
        number(sense),
        number(dpi),
        number(converted),
        number(cm),
        number(edpi),
        number(gain)
    ))
}

fn device_json(flags: &Flags) -> Result<String, String> {
    let cores = flags.number("cores")?.unwrap_or(4.0) as u32;
    let memory = flags.number("memory")?.unwrap_or(4.0) as u32;
    let refresh = flags.number("refresh")?.unwrap_or(60.0);
    let dpr = flags.number("dpr")?.unwrap_or(1.0);
    let reduced = flags.boolean("reduced")?;
    let gpu_tier = flags.number("gpu-tier")?.unwrap_or(1.0) as u32;
    let mobile = flags.boolean("mobile")?;
    let input = avante_engine::DeviceInput { cores, memory, refresh, dpr, reduced, gpu_tier, mobile };
    let profile = avante_engine::profile_for(input);
    let tier = quote(profile.tier.id());
    let label = quote(profile.tier.label());
    let target_fps = profile.target_fps;
    let scale = number(profile.scale);
    let shadows = profile.shadows;
    let bloom = profile.bloom;
    let draw = number(profile.draw);
    let workers = profile.workers;
    Ok(format!(
        "{{\"command\":\"engine.device\",\"ok\":true,\"tier\":{tier},\"label\":{label},\"target_fps\":{target_fps},\"scale\":{scale},\"shadows\":{shadows},\"bloom\":{bloom},\"draw\":{draw},\"workers\":{workers}}}\n"
    ))
}

fn sector_json(flags: &Flags) -> Result<String, String> {
    let seed = flags.number("seed")?.unwrap_or(24301.0) as u32;
    let x = flags.number("x")?.unwrap_or(0.0) as i32;
    let z = flags.number("z")?.unwrap_or(0.0) as i32;
    let lod = flags.number("lod")?.unwrap_or(0.0) as u32;
    let plan = avante_engine::sector_plan(seed, x, z, lod);
    let biome = plan.biome;
    let origin_x = plan.origin_m[0];
    let origin_z = plan.origin_m[1];
    let landmarks = plan.landmarks.len();
    let props = plan.props.len();
    Ok(format!(
        "{{\"command\":\"engine.sector\",\"ok\":true,\"seed\":{},\"sx\":{},\"sz\":{},\"lod\":{},\"origin_m\":[{origin_x},{origin_z}],\"biome\":{},\"biome_index\":{},\"temperature_c\":{},\"humidity\":{},\"min_cm\":{},\"max_cm\":{},\"mean_cm\":{},\"samples\":{},\"landmarks\":{landmarks},\"props\":{props},\"digest\":{}}}\n",
        plan.seed,
        plan.sx,
        plan.sy,
        plan.lod,
        quote(biome),
        plan.biome_index,
        plan.temperature_c,
        plan.humidity,
        plan.min_cm,
        plan.max_cm,
        plan.mean_cm,
        plan.samples,
        plan.digest
    ))
}

fn yaw_json(flags: &Flags) -> Result<String, String> {
    let unknown = |game: &str| {
        format!("unknown game `{game}`; the table is {}", avante_engine::YAWS.iter().map(|entry| entry.id).collect::<Vec<_>>().join(", "))
    };
    match flags.string("game") {
        Some(game) => {
            let yaw = avante_engine::yaw_for(&game).ok_or_else(|| unknown(&game))?;
            let name = quote(&game);
            let degrees = number(yaw);
            Ok(format!("{{\"command\":\"engine.yaw\",\"ok\":true,\"game\":{name},\"yaw\":{degrees}}}\n"))
        }
        None => {
            let games: Vec<String> = avante_engine::YAWS
                .iter()
                .map(|entry| {
                    let name = quote(entry.id);
                    let degrees = number(entry.degrees);
                    format!("{{\"game\":{name},\"yaw\":{degrees}}}")
                })
                .collect();
            Ok(format!("{{\"command\":\"engine.yaw\",\"ok\":true,\"games\":[{}]}}\n", games.join(",")))
        }
    }
}

fn look_json(flags: &Flags) -> Result<String, String> {
    let game = flags.string("game").unwrap_or_else(|| "valorant".to_string());
    let sense = flags.number("sens")?.ok_or_else(|| "look needs --sens <number>".to_string())?;
    let dpi = flags.number("dpi")?.unwrap_or(avante_engine::PRESET_DPI);
    let yaw = avante_engine::yaw_for(&game)
        .ok_or_else(|| format!("unknown game `{game}`; the table is valorant, cs2, roblox, pubg, tarkov, avante"))?;
    let gain = number(avante_engine::look_gain(dpi, sense, yaw));
    let cm = match avante_engine::cm_per_360(dpi, sense, yaw) {
        Some(cm) => number(cm),
        None => "null".to_string(),
    };
    let name = quote(&game);
    Ok(format!("{{\"command\":\"engine.look\",\"ok\":true,\"game\":{name},\"gain\":{gain},\"cm360\":{cm}}}\n"))
}

/* ---------- the flags ---------- */

struct Flags {
    values: Vec<(String, String)>,
}

impl Flags {
    fn parse(args: &[String]) -> Result<Flags, String> {
        let mut values = Vec::new();
        let mut index = 0;
        while let Some(arg) = args.get(index) {
            if !arg.starts_with("--") {
                return Err(format!("`{arg}` is not a flag; every argument is --name value"));
            }
            let body = arg.trim_start_matches('-').to_string();
            if let Some((name, value)) = body.split_once('=') {
                values.push((name.to_string(), value.to_string()));
                index += 1;
                continue;
            }
            // A boolean flag is a switch: with no value it means true, and it
            // never swallows the next flag the way `--reduced --mobile` would.
            if body == "reduced" || body == "mobile" {
                values.push((body, "true".to_string()));
                index += 1;
                continue;
            }
            let value = args
                .get(index + 1)
                .cloned()
                .ok_or_else(|| format!("--{body} needs a value"))?;
            values.push((body, value));
            index += 2;
        }
        Ok(Flags { values })
    }

    fn value(&self, name: &str) -> Option<String> {
        self.values
            .iter()
            .find(|(key, _)| key == name)
            .map(|(_, value)| value.clone())
    }

    fn string(&self, name: &str) -> Option<String> {
        self.value(name)
    }

    fn number(&self, name: &str) -> Result<Option<f32>, String> {
        match self.value(name) {
            None => Ok(None),
            Some(raw) => raw
                .parse::<f32>()
                .map(Some)
                .map_err(|_| format!("--{name} takes a number, got `{raw}`")),
        }
    }

    fn boolean(&self, name: &str) -> Result<bool, String> {
        match self.value(name) {
            None => Ok(false),
            Some(raw) => match raw.as_str() {
                "true" | "1" => Ok(true),
                "false" | "0" => Ok(false),
                _ => Err(format!("--{name} takes true or false, got `{raw}`")),
            },
        }
    }
}

/* ---------- the entry point ---------- */

/// Run one command and answer its document, or name the mistake.
///
/// The document ends in a newline and `--help` is prose while every command is
/// JSON: a script reads stdout, a person reads either.
pub fn run(args: &[String]) -> Result<String, String> {
    let Some(first) = args.first() else {
        return Ok(help());
    };
    if first == "--help" || first == "-h" || first == "help" {
        return Ok(help());
    }
    let flags = Flags::parse(&args[1..])
        .map_err(|message| format!("{message}. Run `avante --help` for the command list."))?;
    match first.as_str() {
        "caps" => Ok(caps_json()),
        "sens" => sens_json(&flags),
        "device" => device_json(&flags),
        "sector" => sector_json(&flags),
        "yaw" => yaw_json(&flags),
        "look" => look_json(&flags),
        other => Err(format!(
            "unknown command `{other}`; the commands are caps, sens, device, sector, yaw and look"
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(line: &str) -> Vec<String> {
        line.split_whitespace().map(str::to_string).collect()
    }

    /// A number out of the flat JSON a command prints, read the way a script
    /// reads it: find the key, take what follows, stop at a delimiter.
    fn field(document: &str, key: &str) -> f32 {
        let needle = format!("\"{key}\":");
        let start = document.find(&needle).unwrap_or_else(|| panic!("{key} is missing from {document}")) + needle.len();
        let rest = &document[start..];
        let end = rest.find([',', '}', '\n']).unwrap_or(rest.len());
        rest[..end].parse::<f32>().unwrap_or_else(|_| panic!("{key} is not a number in {document}"))
    }

    fn close(a: f32, b: f32, tolerance: f32) -> bool {
        (a - b).abs() <= tolerance
    }

    #[test]
    fn the_command_list_is_the_registry() {
        assert_eq!(COMMANDS.len(), 6);
        assert_eq!(command_by_name("caps").map(|command| command.id), Some("engine.caps"));
        assert_eq!(
            command_by_id("engine.sector").map(|command| command.usage),
            Some("avante sector --seed 24301 --x 0 --z -1 [--lod 0]")
        );
        assert!(command_by_id("engine.nope").is_none());
    }

    #[test]
    fn caps_answers_json_that_names_every_command() {
        let document = run(&args("caps")).expect("caps answers");
        for command in COMMANDS {
            let id = command.id;
            assert!(document.contains(id), "caps is missing {id}");
        }
        assert!(document.starts_with('{') && document.ends_with("}\n"), "caps is one JSON document");
    }

    #[test]
    fn help_names_every_command_and_is_prose() {
        let document = run(&args("--help")).expect("help answers");
        for command in COMMANDS {
            let usage = command.usage;
            assert!(document.contains(usage), "help is missing {usage}");
        }
        assert!(!document.contains('{'), "help is prose, not JSON");
    }

    #[test]
    fn a_sensitivity_conversion_preserves_the_turn() {
        let document = run(&args("sens --from valorant --to cs2 --sens 0.382")).expect("sens answers");
        // 0.382 at 1600 DPI is the 21.38 cm turn in VALORANT, so CS2 must land
        // on the same turn: 1.21545, not the rounded 1.2145892.
        assert!(close(field(&document, "target_sens"), 1.215_454_5, 0.0005), "got {document}");
        assert!(close(field(&document, "cm360"), 21.38, 0.02), "got {document}");
        assert!(close(field(&document, "gain"), 1.0, 0.01), "got {document}");
        assert!(close(field(&document, "edpi"), 611.2, 0.01), "got {document}");
    }

    #[test]
    fn the_defaults_are_the_shipped_presets() {
        let bare = run(&args("sens --sens 0.382")).expect("defaults answer");
        let spelled = run(&args("sens --from valorant --to cs2 --sens 0.382 --dpi 1600")).expect("spelled answers");
        assert_eq!(bare, spelled, "omitted flags take the documented defaults");
    }

    #[test]
    fn an_unknown_game_is_named_not_guessed() {
        let error = run(&args("sens --from chess --to cs2 --sens 1")).expect_err("an unknown game fails");
        assert!(error.contains("chess"), "got {error}");
    }

    #[test]
    fn a_number_that_is_not_a_number_names_its_flag() {
        let error = run(&args("sens --sens potato")).expect_err("a word is not a sensitivity");
        assert!(error.contains("--sens"), "got {error}");
    }

    #[test]
    fn a_missing_required_flag_is_named() {
        let error = run(&args("sens")).expect_err("sens needs a sensitivity");
        assert!(error.contains("--sens"), "got {error}");
    }

    #[test]
    fn an_unknown_command_says_what_there_is() {
        let error = run(&args("paint")).expect_err("an unknown command fails");
        assert!(error.contains("caps, sens, device, sector, yaw and look"), "got {error}");
    }

    #[test]
    fn an_argument_that_is_not_a_flag_is_refused() {
        let error = run(&args("sens potato")).expect_err("a bare word is refused");
        assert!(error.contains("is not a flag"), "got {error}");
    }

    #[test]
    fn a_valueless_flag_names_the_value_it_wants() {
        let error = run(&args("sens --sens")).expect_err("a flag with no value fails");
        assert!(error.contains("needs a value"), "got {error}");
    }

    #[test]
    fn a_boolean_flag_is_a_switch_not_a_swallow() {
        // `--reduced --mobile` must be two switches, not `reduced` eating
        // `--mobile` as its value and then failing to parse it as a boolean.
        let document = run(&args("device --cores 4 --memory 4 --reduced --mobile")).expect("switches answer");
        assert!(document.contains("\"tier\":\"low\""), "got {document}");
        let explicit = run(&args("device --cores 4 --memory 4 --reduced=false")).expect("an explicit false answers");
        assert!(explicit.contains("\"tier\":\"balanced\""), "got {explicit}");
    }

    #[test]
    fn a_device_profile_answers_the_signals_it_was_given() {
        let ultra = run(&args("device --cores 8 --memory 16 --refresh 240 --gpu-tier 2")).expect("ultra answers");
        assert!(ultra.contains("\"tier\":\"ultra\""), "got {ultra}");
        assert!(close(field(&ultra, "scale"), 1.35, 0.001), "got {ultra}");
        let phone = run(&args("device --cores 4 --memory 3 --refresh 120 --mobile")).expect("a phone answers");
        assert!(phone.contains("\"tier\":\"low\""), "got {phone}");
        // The scale is never below native: the zero-downscale policy is in the
        // JSON, not only in the module's doc comment.
        for document in [ultra, phone] {
            assert!(field(&document, "scale") >= 1.0, "a tier scaled below native: {document}");
        }
    }

    #[test]
    fn a_sector_plan_is_deterministic_and_names_itself() {
        let first = run(&args("sector --seed 24301 --x 0 --z -1")).expect("sector answers");
        let second = run(&args("sector --seed 24301 --x 0 --z -1")).expect("the same sector answers");
        assert_eq!(first, second, "the same key gives the same plan");
        let other = run(&args("sector --seed 24301 --x 1 --z -1")).expect("the neighbour answers");
        assert_ne!(first, other, "a different sector is a different plan");
        assert!(first.contains("\"biome\":"), "got {first}");
        let digest = field(&first, "digest");
        assert!(digest > 0.0, "the plan carries its digest: {first}");
    }

    #[test]
    fn a_negative_coordinate_is_a_sector_not_an_error() {
        // `--z -1` reads as a value, not as a flag, because the value is taken
        // positionally rather than rejected for starting with a dash.
        let document = run(&args("sector --z -1")).expect("a negative sector answers");
        assert!(document.contains("\"sz\":-1"), "got {document}");
    }

    #[test]
    fn the_yaw_table_answers_one_game_or_all_of_them() {
        let all = run(&args("yaw")).expect("the table answers");
        for id in ["valorant", "cs2", "roblox", "pubg", "tarkov", "avante"] {
            assert!(all.contains(id), "{id} is missing from the table: {all}");
        }
        let one = run(&args("yaw --game cs2")).expect("one game answers");
        assert!(close(field(&one, "yaw"), 0.022, 1e-9), "got {one}");
        assert!(!one.contains("\"games\""), "one game is one row: {one}");
        let error = run(&args("yaw --game chess")).expect_err("an unknown game fails");
        assert!(error.contains("chess"), "got {error}");
    }

    #[test]
    fn the_look_gain_of_the_reference_preset_is_one() {
        let document = run(&args("look --game valorant --sens 0.382")).expect("look answers");
        assert!(close(field(&document, "gain"), 1.0, 0.01), "got {document}");
        assert!(close(field(&document, "cm360"), 21.38, 0.02), "got {document}");
        // A very fast setup is clamped instead of spinning the camera once per
        // pixel, and the answer says so rather than returning a huge gain.
        let fast = run(&args("look --game tarkov --sens 3 --dpi 32000")).expect("a fast setup answers");
        assert!(field(&fast, "gain") <= 4.0, "got {fast}");
        let error = run(&args("look")).expect_err("look needs a sensitivity");
        assert!(error.contains("--sens"), "got {error}");
    }
}