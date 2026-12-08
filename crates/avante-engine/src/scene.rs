//! The `.avante.json` input document: the scene a host loads *into* the engine.
//!
//! This is deliberately not the cartridge. `World::to_json` writes a
//! **cartridge** — `format: "avante.cartridge"` — which is state: where every
//! target stands, how far the car has travelled, what the counters read. It is
//! what a studio reads back. This module describes the other direction: a
//! versioned, validated **input** document with `format: "avante.scene"` that
//! names the step, the player and the shapes before a world exists. Feeding a
//! cartridge back in is an error, not a shortcut, because a state dump is not a
//! scene definition and the two grow apart on purpose.
//!
//! A v1 document is a JSON object with exactly these fields:
//!
//! ```json
//! {
//!   "format": "avante.scene",
//!   "version": 1,
//!   "fixed": 0.008333,
//!   "player": [0.0, 1.65, 0.0],
//!   "driving": false,
//!   "targets": [{ "p": [1.0, 1.2, -4.0], "r": 0.4 }],
//!   "boxes": [{ "min": [-2.0, 0.0, -9.0], "max": [2.0, 3.0, -8.0] }]
//! }
//! ```
//!
//! Every field is required, unknown fields are refused, and every number must
//! be finite and inside the range the simulation can actually take (see
//! [`SCENE_COORD_LIMIT`], [`MAX_FIXED_STEP`] and [`MAX_TARGETS`]). A document
//! larger than [`MAX_SCENE_BYTES`] is refused before a byte of it is parsed.
//!
//! The reader is hand-written because the crate builds with no dependencies:
//! the raw module is loaded in a browser with an empty import object, so a
//! schema library is not an option for code that ships in it.

/// The format tag an input document must carry.
pub const SCENE_FORMAT: &str = "avante.scene";

/// The input schema version this build reads. A document that names any other
/// version is refused with [`SceneError::UnsupportedVersion`] rather than
/// guessed at.
pub const SCENE_VERSION: u32 = 1;

/// A document's byte budget. A scene is a few hundred shapes, not an asset:
/// anything past this is a mistake or a hostile file, and refusing it before
/// parsing keeps the reader's cost bounded.
pub const MAX_SCENE_BYTES: usize = 256 * 1024;

/// How many targets or boxes one document may declare.
pub const MAX_TARGETS: usize = 4_096;

/// How many boxes one document may declare.
pub const MAX_BOXES: usize = 4_096;

/// The furthest a position or corner may sit from the origin. Wide enough for
/// a streamed district, tight enough that `f32` still has millimetre precision
/// where the physics uses it.
pub const SCENE_COORD_LIMIT: f32 = 100_000.0;

/// The largest fixed step the accumulator will run, matching the clamp in
/// `World::advance`.
pub const MAX_FIXED_STEP: f32 = 0.1;

/// The largest radius a target may declare.
pub const SCENE_RADIUS_LIMIT: f32 = 1_000.0;

/// How deep the JSON reader will follow arrays and objects.
const MAX_DEPTH: usize = 16;

/// Why a document was refused. Each variant is a different thing a host can
/// tell its user; none of them is recoverable by the engine.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum SceneError {
    /// The bytes are not a document of this schema: bad JSON, a missing or
    /// mistyped field, an unknown field, or a value outside its range.
    Malformed(String),
    /// The document is JSON of this shape but declares a schema version this
    /// build does not read. The number is the version it asked for.
    UnsupportedVersion(u32),
    /// The document is larger than the schema allows, in bytes or in shapes.
    TooLarge { what: &'static str, limit: usize },
}

impl std::fmt::Display for SceneError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            SceneError::Malformed(reason) => write!(f, "the scene is malformed: {reason}"),
            SceneError::UnsupportedVersion(version) => write!(
                f,
                "the scene asks for schema version {version}, this engine reads {SCENE_VERSION}"
            ),
            SceneError::TooLarge { what, limit } => {
                write!(f, "the scene is too large: {what} exceeds {limit}")
            }
        }
    }
}

impl std::error::Error for SceneError {}

/// One target a document declares, in the engine's own units.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SceneTarget {
    pub x: f32,
    pub y: f32,
    pub z: f32,
    pub r: f32,
}

/// One wall a document declares, with its corners already ordered.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SceneBox {
    pub min: [f32; 3],
    pub max: [f32; 3],
}

/// A validated `.avante.json` input document.
///
/// Holding one means every field was present, every number was finite and in
/// range, and every count fit the schema. The world is built from it by the
/// caller, so parsing cannot change a simulation that is already running.
#[derive(Clone, Debug, PartialEq)]
pub struct SceneDocument {
    /// The fixed step the world should run at, in seconds.
    pub fixed: f32,
    /// Where the player starts.
    pub player: [f32; 3],
    /// Whether the player starts in the car.
    pub driving: bool,
    pub targets: Vec<SceneTarget>,
    pub boxes: Vec<SceneBox>,
}

impl SceneDocument {
    /// Read and validate a `.avante.json` document.
    ///
    /// The byte budget is checked before anything is parsed, the format and
    /// version are checked before any scene field, and the shape counts are
    /// checked before the shapes themselves. Nothing here touches a `World`.
    pub fn parse(text: &str) -> Result<SceneDocument, SceneError> {
        if text.len() > MAX_SCENE_BYTES {
            return Err(SceneError::TooLarge {
                what: "bytes",
                limit: MAX_SCENE_BYTES,
            });
        }
        let root = Reader::new(text)
            .document()
            .map_err(SceneError::Malformed)?;

        let object = root
            .as_object()
            .ok_or_else(|| SceneError::Malformed("the document is not a JSON object".into()))?;

        // The format first: a cartridge is the common wrong file, and naming
        // that is more useful than the first missing field it would trip over.
        let format = field(object, "format")?
            .as_str()
            .ok_or_else(|| SceneError::Malformed("`format` is not a string".into()))?;
        if format != SCENE_FORMAT {
            return Err(SceneError::Malformed(format!(
                "`format` is \"{format}\", not \"{SCENE_FORMAT}\""
            )));
        }

        let version = field(object, "version")?
            .as_number()
            .ok_or_else(|| SceneError::Malformed("`version` is not a number".into()))?;
        if !version.is_finite() || version.fract() != 0.0 || version < 0.0 || version > u32::MAX as f64
        {
            return Err(SceneError::Malformed(
                "`version` is not a schema version number".into(),
            ));
        }
        if version as u32 != SCENE_VERSION {
            return Err(SceneError::UnsupportedVersion(version as u32));
        }

        for (key, _) in object {
            match key.as_str() {
                "format" | "version" | "fixed" | "player" | "driving" | "targets" | "boxes" => {}
                other => {
                    return Err(SceneError::Malformed(format!(
                        "unknown field `{other}` in a v{SCENE_VERSION} scene"
                    )))
                }
            }
        }

        let fixed = number(field(object, "fixed")?, "fixed")?;
        if !(fixed > 0.0 && fixed <= MAX_FIXED_STEP) {
            return Err(SceneError::Malformed(format!(
                "`fixed` must be above 0 and at most {MAX_FIXED_STEP} seconds"
            )));
        }

        let player = vector(field(object, "player")?, "player")?;

        let driving = field(object, "driving")?
            .as_bool()
            .ok_or_else(|| SceneError::Malformed("`driving` is not a boolean".into()))?;

        let targets_json = field(object, "targets")?
            .as_array()
            .ok_or_else(|| SceneError::Malformed("`targets` is not an array".into()))?;
        if targets_json.len() > MAX_TARGETS {
            return Err(SceneError::TooLarge {
                what: "targets",
                limit: MAX_TARGETS,
            });
        }
        let mut targets = Vec::with_capacity(targets_json.len());
        for (index, item) in targets_json.iter().enumerate() {
            let target = item.as_object().ok_or_else(|| {
                SceneError::Malformed(format!("`targets[{index}]` is not an object"))
            })?;
            for (key, _) in target {
                match key.as_str() {
                    "p" | "r" => {}
                    other => {
                        return Err(SceneError::Malformed(format!(
                            "unknown field `{other}` in `targets[{index}]`"
                        )))
                    }
                }
            }
            let p = vector(
                nested(target, "p", &format!("targets[{index}].p"))?,
                &format!("targets[{index}].p"),
            )?;
            let r = number(
                nested(target, "r", &format!("targets[{index}].r"))?,
                &format!("targets[{index}].r"),
            )?;
            if !(r > 0.0 && r <= SCENE_RADIUS_LIMIT) {
                return Err(SceneError::Malformed(format!(
                    "`targets[{index}].r` must be above 0 and at most {SCENE_RADIUS_LIMIT}"
                )));
            }
            targets.push(SceneTarget {
                x: p[0],
                y: p[1],
                z: p[2],
                r,
            });
        }

        let boxes_json = field(object, "boxes")?
            .as_array()
            .ok_or_else(|| SceneError::Malformed("`boxes` is not an array".into()))?;
        if boxes_json.len() > MAX_BOXES {
            return Err(SceneError::TooLarge {
                what: "boxes",
                limit: MAX_BOXES,
            });
        }
        let mut boxes = Vec::with_capacity(boxes_json.len());
        for (index, item) in boxes_json.iter().enumerate() {
            let body = item
                .as_object()
                .ok_or_else(|| SceneError::Malformed(format!("`boxes[{index}]` is not an object")))?;
            for (key, _) in body {
                match key.as_str() {
                    "min" | "max" => {}
                    other => {
                        return Err(SceneError::Malformed(format!(
                            "unknown field `{other}` in `boxes[{index}]`"
                        )))
                    }
                }
            }
            let min = vector(
                nested(body, "min", &format!("boxes[{index}].min"))?,
                &format!("boxes[{index}].min"),
            )?;
            let max = vector(
                nested(body, "max", &format!("boxes[{index}].max"))?,
                &format!("boxes[{index}].max"),
            )?;
            // An inverted box is a document that meant something else. The
            // engine sorts corners when a spawn is called directly; a loaded
            // document is held to the property before it becomes a world.
            if (0..3).any(|axis| min[axis] > max[axis]) {
                return Err(SceneError::Malformed(format!(
                    "`boxes[{index}]` has a minimum above its maximum"
                )));
            }
            boxes.push(SceneBox { min, max });
        }

        Ok(SceneDocument {
            fixed,
            player,
            driving,
            targets,
            boxes,
        })
    }
}

/// A required field of an object, with the key in the error so a host can say
/// which one was missing.
fn field<'a>(object: &'a [(String, Json)], key: &str) -> Result<&'a Json, SceneError> {
    Json::get(object, key)
        .ok_or_else(|| SceneError::Malformed(format!("the scene has no `{key}`")))
}

/// A required field of a nested object: `key` is what the document spells,
/// `path` is what a host can point at (`targets[2].r`).
fn nested<'a>(
    object: &'a [(String, Json)],
    key: &str,
    path: &str,
) -> Result<&'a Json, SceneError> {
    Json::get(object, key)
        .ok_or_else(|| SceneError::Malformed(format!("the scene has no `{path}`")))
}

/// A finite `f32` in the range the simulation can take.
fn number(value: &Json, what: &str) -> Result<f32, SceneError> {
    let raw = value
        .as_number()
        .ok_or_else(|| SceneError::Malformed(format!("`{what}` is not a number")))?;
    let narrowed = raw as f32;
    if !narrowed.is_finite() {
        return Err(SceneError::Malformed(format!(
            "`{what}` is not a finite f32"
        )));
    }
    Ok(narrowed)
}

/// Exactly three coordinates, each finite and inside [`SCENE_COORD_LIMIT`].
fn vector(value: &Json, what: &str) -> Result<[f32; 3], SceneError> {
    let items = value
        .as_array()
        .ok_or_else(|| SceneError::Malformed(format!("`{what}` is not an array")))?;
    if items.len() != 3 {
        return Err(SceneError::Malformed(format!(
            "`{what}` has {} coordinates, not 3",
            items.len()
        )));
    }
    let mut out = [0.0; 3];
    for (axis, item) in items.iter().enumerate() {
        let coordinate = number(item, what)?;
        if !(-SCENE_COORD_LIMIT..=SCENE_COORD_LIMIT).contains(&coordinate) {
            return Err(SceneError::Malformed(format!(
                "`{what}` leaves the coordinate limit of {SCENE_COORD_LIMIT}"
            )));
        }
        out[axis] = coordinate;
    }
    Ok(out)
}

/* ---------- a strict JSON reader ---------- */

/// A parsed JSON value. Only what the schema needs: every variant is validated
/// by the code above, so this is not exposed.
#[derive(Clone, Debug, PartialEq)]
enum Json {
    Null,
    Bool(bool),
    Number(f64),
    String(String),
    Array(Vec<Json>),
    Object(Vec<(String, Json)>),
}

impl Json {
    fn as_object(&self) -> Option<&[(String, Json)]> {
        match self {
            Json::Object(entries) => Some(entries),
            _ => None,
        }
    }

    fn as_array(&self) -> Option<&[Json]> {
        match self {
            Json::Array(items) => Some(items),
            _ => None,
        }
    }

    fn as_str(&self) -> Option<&str> {
        match self {
            Json::String(text) => Some(text),
            _ => None,
        }
    }

    fn as_bool(&self) -> Option<bool> {
        match self {
            Json::Bool(value) => Some(*value),
            _ => None,
        }
    }

    fn as_number(&self) -> Option<f64> {
        match self {
            Json::Number(value) => Some(*value),
            _ => None,
        }
    }

    fn get<'a>(object: &'a [(String, Json)], key: &str) -> Option<&'a Json> {
        object
            .iter()
            .find(|(name, _)| name == key)
            .map(|(_, value)| value)
    }
}

/// A recursive-descent reader: strict JSON, no duplicate-key surprises beyond
/// last-wins, and a depth cap so a hostile document cannot exhaust the stack.
struct Reader<'a> {
    bytes: &'a [u8],
    at: usize,
}

impl<'a> Reader<'a> {
    fn new(text: &'a str) -> Self {
        Reader {
            bytes: text.as_bytes(),
            at: 0,
        }
    }

    fn document(mut self) -> Result<Json, String> {
        self.skip_space();
        let value = self.value(0)?;
        self.skip_space();
        if self.at != self.bytes.len() {
            return Err("unexpected characters after the document".into());
        }
        Ok(value)
    }

    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.at).copied()
    }

    fn skip_space(&mut self) {
        while matches!(self.peek(), Some(b' ' | b'\t' | b'\n' | b'\r')) {
            self.at += 1;
        }
    }

    fn expect(&mut self, byte: u8) -> Result<(), String> {
        if self.peek() == Some(byte) {
            self.at += 1;
            Ok(())
        } else {
            Err(format!("expected `{}`", byte as char))
        }
    }

    fn value(&mut self, depth: usize) -> Result<Json, String> {
        if depth > MAX_DEPTH {
            return Err("the document nests too deeply".into());
        }
        self.skip_space();
        match self.peek() {
            Some(b'{') => self.object(depth),
            Some(b'[') => self.array(depth),
            Some(b'"') => Ok(Json::String(self.string()?)),
            Some(b't') => {
                self.literal("true")?;
                Ok(Json::Bool(true))
            }
            Some(b'f') => {
                self.literal("false")?;
                Ok(Json::Bool(false))
            }
            Some(b'n') => {
                self.literal("null")?;
                Ok(Json::Null)
            }
            Some(b'-' | b'0'..=b'9') => Ok(Json::Number(self.number()?)),
            Some(other) => Err(format!("unexpected `{}`", other as char)),
            None => Err("the document ends early".into()),
        }
    }

    fn literal(&mut self, word: &str) -> Result<(), String> {
        if self.bytes[self.at..].starts_with(word.as_bytes()) {
            self.at += word.len();
            Ok(())
        } else {
            Err(format!("expected `{word}`"))
        }
    }

    fn object(&mut self, depth: usize) -> Result<Json, String> {
        self.expect(b'{')?;
        let mut entries = Vec::new();
        self.skip_space();
        if self.peek() == Some(b'}') {
            self.at += 1;
            return Ok(Json::Object(entries));
        }
        loop {
            self.skip_space();
            if self.peek() != Some(b'"') {
                return Err("an object key is not a string".into());
            }
            let key = self.string()?;
            self.skip_space();
            self.expect(b':')?;
            let value = self.value(depth + 1)?;
            entries.push((key, value));
            self.skip_space();
            match self.peek() {
                Some(b',') => self.at += 1,
                Some(b'}') => {
                    self.at += 1;
                    return Ok(Json::Object(entries));
                }
                _ => return Err("an object is missing `,` or `}`".into()),
            }
        }
    }

    fn array(&mut self, depth: usize) -> Result<Json, String> {
        self.expect(b'[')?;
        let mut items = Vec::new();
        self.skip_space();
        if self.peek() == Some(b']') {
            self.at += 1;
            return Ok(Json::Array(items));
        }
        loop {
            items.push(self.value(depth + 1)?);
            self.skip_space();
            match self.peek() {
                Some(b',') => self.at += 1,
                Some(b']') => {
                    self.at += 1;
                    return Ok(Json::Array(items));
                }
                _ => return Err("an array is missing `,` or `]`".into()),
            }
        }
    }

    fn string(&mut self) -> Result<String, String> {
        self.expect(b'"')?;
        let mut out = String::new();
        loop {
            match self.peek() {
                None => return Err("a string is unterminated".into()),
                Some(b'"') => {
                    self.at += 1;
                    return Ok(out);
                }
                Some(b'\\') => {
                    self.at += 1;
                    out.push(self.escape()?);
                }
                Some(byte) if byte < 0x20 => {
                    return Err("a string holds a raw control character".into())
                }
                Some(_) => {
                    // Copy the whole run rather than a char at a time: positions
                    // in a document are ASCII-heavy and the reader is on the
                    // load path, not the frame path.
                    let start = self.at;
                    while matches!(self.peek(), Some(next) if next >= 0x20 && next != b'"' && next != b'\\')
                    {
                        self.at += 1;
                    }
                    out.push_str(
                        std::str::from_utf8(&self.bytes[start..self.at])
                            .map_err(|_| "a string is not UTF-8".to_string())?,
                    );
                }
            }
        }
    }

    fn escape(&mut self) -> Result<char, String> {
        let byte = self.peek().ok_or("a string ends after `\\`")?;
        self.at += 1;
        match byte {
            b'"' => Ok('"'),
            b'\\' => Ok('\\'),
            b'/' => Ok('/'),
            b'b' => Ok('\u{0008}'),
            b'f' => Ok('\u{000c}'),
            b'n' => Ok('\n'),
            b'r' => Ok('\r'),
            b't' => Ok('\t'),
            b'u' => {
                let first = self.hex4()?;
                // A surrogate pair is two escapes; anything else that is not a
                // scalar becomes the replacement character rather than an error,
                // because no schema field is a string but `format`.
                if (0xD800..=0xDBFF).contains(&first)
                    && self.bytes[self.at..].starts_with(b"\\u")
                {
                    self.at += 2;
                    let second = self.hex4()?;
                    if (0xDC00..=0xDFFF).contains(&second) {
                        let combined =
                            0x10000 + ((first - 0xD800) << 10) + (second - 0xDC00);
                        return Ok(char::from_u32(combined).unwrap_or('\u{fffd}'));
                    }
                    return Ok('\u{fffd}');
                }
                Ok(char::from_u32(first).unwrap_or('\u{fffd}'))
            }
            other => Err(format!("unknown escape `\\{}`", other as char)),
        }
    }

    fn hex4(&mut self) -> Result<u32, String> {
        let digits = self
            .bytes
            .get(self.at..self.at + 4)
            .ok_or("a `\\u` escape is short")?;
        let text = std::str::from_utf8(digits).map_err(|_| "a `\\u` escape is not UTF-8")?;
        let value = u32::from_str_radix(text, 16).map_err(|_| "a `\\u` escape is not hex")?;
        self.at += 4;
        Ok(value)
    }

    fn number(&mut self) -> Result<f64, String> {
        let start = self.at;
        if self.peek() == Some(b'-') {
            self.at += 1;
        }
        match self.peek() {
            Some(b'0') => {
                self.at += 1;
                if matches!(self.peek(), Some(b'0'..=b'9')) {
                    return Err("a number has a leading zero".into());
                }
            }
            Some(b'1'..=b'9') => {
                while matches!(self.peek(), Some(b'0'..=b'9')) {
                    self.at += 1;
                }
            }
            _ => return Err("a number has no digits".into()),
        }
        if self.peek() == Some(b'.') {
            self.at += 1;
            if !matches!(self.peek(), Some(b'0'..=b'9')) {
                return Err("a fraction has no digits".into());
            }
            while matches!(self.peek(), Some(b'0'..=b'9')) {
                self.at += 1;
            }
        }
        if matches!(self.peek(), Some(b'e' | b'E')) {
            self.at += 1;
            if matches!(self.peek(), Some(b'+' | b'-')) {
                self.at += 1;
            }
            if !matches!(self.peek(), Some(b'0'..=b'9')) {
                return Err("an exponent has no digits".into());
            }
            while matches!(self.peek(), Some(b'0'..=b'9')) {
                self.at += 1;
            }
        }
        let text = std::str::from_utf8(&self.bytes[start..self.at])
            .map_err(|_| "a number is not UTF-8".to_string())?;
        let value: f64 = text
            .parse()
            .map_err(|_| "a number is out of range".to_string())?;
        if !value.is_finite() {
            return Err("a number is out of range".into());
        }
        Ok(value)
    }
}
