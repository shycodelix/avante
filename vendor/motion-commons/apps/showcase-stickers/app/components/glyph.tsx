export type GlyphKind =
  | "moth"
  | "toast"
  | "dog"
  | "pear"
  | "cat"
  | "teapot"
  | "frog"
  | "sun"
  | "bike"
  | "axolotl";

export type GlyphTone = "ink" | "orange" | "paper";

export interface GlyphProps {
  kind: GlyphKind;
  tone?: GlyphTone;
  className?: string;
}

/** Ten different characters, each drawn from scratch as flat vector geometry. */
function Character({ kind }: { kind: GlyphKind }) {
  switch (kind) {
    case "moth":
      return (
        <>
          <path className="ink-fill" d="M57 36C42 13 18 16 16 40c-2 22 16 36 38 27Z" />
          <path className="ink-fill" d="M63 36C78 13 102 16 104 40c2 22-16 36-38 27Z" />
          <path className="ink-fill" d="M55 59C38 59 26 72 31 90c5 17 22 10 27-7Z" />
          <path className="ink-fill" d="M65 59C82 59 94 72 89 90c-5 17-22 10-27-7Z" />
          <ellipse className="ink-fill" cx="60" cy="57" rx="10" ry="30" />
          <path className="line" d="M55 28 46 9M65 28 74 9M46 9 39 7M74 9 81 7" />
          <circle className="cut" cx="32" cy="40" r="4" />
          <circle className="cut" cx="88" cy="40" r="4" />
          <path className="cut-line" d="m25 52 22-8M95 52 73 44M37 79l12-6M83 79 71 73" />
          <path className="line" d="M60 83v10" />
          <path className="ink-fill" d="M54 92h13v14l-6.5 6L54 106Z" />
          <path className="cut-line" d="M58 98h6" />
        </>
      );

    case "toast":
      return (
        <>
          <path className="ink-fill" d="M24 47C24 25 40 14 60 14s36 11 36 33v50a9 9 0 0 1-9 9H33a9 9 0 0 1-9-9Z" />
          <path className="cut-line" d="M34 49c0-14 10-22 26-22s26 8 26 22" />
          <rect className="cut" x="43" y="60" width="9" height="11" rx="3" />
          <rect className="cut" x="68" y="60" width="9" height="11" rx="3" />
          <path className="cut-line" d="M51 86q9-9 18 0" />
          <circle className="cut" cx="34" cy="38" r="2" />
          <circle className="cut" cx="86" cy="35" r="2" />
          <circle className="cut" cx="80" cy="90" r="2" />
        </>
      );

    case "dog":
      return (
        <>
          <path className="ink-fill" d="M14 30c-4 18 2 33 15 39Z" />
          <path className="ink-fill" d="M106 30c4 18-2 33-15 39Z" />
          <path className="ink-fill" d="M30 49c0-20 13-32 30-32s30 12 30 32v24c0 18-13 29-30 29S30 91 30 73Z" />
          <circle className="cut" cx="45" cy="58" r="3.5" />
          <circle className="cut" cx="75" cy="58" r="3.5" />
          <ellipse className="cut" cx="60" cy="75" rx="16" ry="11" />
          <ellipse className="ink-fill" cx="60" cy="70" rx="6" ry="4" />
          <path className="cut-line" d="M60 74v7M52 83q8 6 16 0" />
          <path className="line" d="M31 93q29 14 58 0" />
          <circle className="ink-fill" cx="60" cy="102" r="6" />
          <path className="cut-line" d="M57 102h6" />
        </>
      );

    case "pear":
      return (
        <>
          <path className="ink-fill" d="M60 26c-6 0-8 8-6 16-14 6-22 22-22 38 0 18 12 26 28 26s28-8 28-26c0-16-8-32-22-38 2-8 0-16-6-16Z" />
          <path className="line" d="M60 27c2-9 8-13 15-13" />
          <path className="ink-fill" d="M72 15c10-7 20-5 23 1-8 7-17 7-23-1Z" />
          <path className="cut-line" d="M73 16h18" />
          <path className="cut-line" d="m43 55 10-5M67 50l10 5" />
          <circle className="cut" cx="49" cy="63" r="3.5" />
          <circle className="cut" cx="71" cy="63" r="3.5" />
          <path className="cut-line" d="M52 82q8-9 16 0" />
        </>
      );

    case "cat":
      return (
        <>
          <path className="ink-fill" d="M33 47 26 14l29 21Z" />
          <path className="ink-fill" d="M87 47 94 14 65 35Z" />
          <path className="ink-fill" d="M28 47c0-16 14-26 32-26s32 10 32 26v22c0 18-14 30-32 30S28 87 28 69Z" />
          <path className="cut" d="m36 35-4-13 12 9ZM84 35l4-13-12 9Z" />
          <circle className="cut" cx="46" cy="59" r="3.5" />
          <circle className="cut" cx="74" cy="59" r="3.5" />
          <path className="cut" d="m56 68 4 4 4-4Z" />
          <path className="cut-line" d="M46 70 24 66M46 74 26 78M74 70l22-4M74 74l20 4" />
          <path className="line" d="M92 80c14-2 17-18 8-23" />
          <path className="line line--bold" d="M15 103c24 9 66 9 90 0" />
          <circle className="ink-fill" cx="34" cy="109" r="5" />
          <circle className="ink-fill" cx="86" cy="109" r="5" />
        </>
      );

    case "teapot":
      return (
        <>
          <ellipse className="ink-fill" cx="56" cy="64" rx="34" ry="28" />
          <path className="ink-fill" d="M37 39h38l-5-9H42Z" />
          <circle className="ink-fill" cx="56" cy="27" r="6" />
          <path className="ink-fill" d="M87 52c15-7 24 3 22 14-8-7-15-6-22-3Z" />
          <path className="line line--bold" d="M24 53C5 44 3 78 23 76" />
          <rect className="ink-fill" x="36" y="88" width="9" height="14" />
          <rect className="ink-fill" x="68" y="88" width="9" height="14" />
          <circle className="cut" cx="45" cy="60" r="3.5" />
          <circle className="cut" cx="67" cy="60" r="3.5" />
          <path className="cut-line" d="M47 74q9 8 18 0" />
          <path className="cut-line" d="M40 43h32" />
        </>
      );

    case "frog":
      return (
        <>
          <circle className="ink-fill" cx="40" cy="36" r="12" />
          <circle className="ink-fill" cx="80" cy="36" r="12" />
          <path className="ink-fill" d="M20 62c0-22 18-34 40-34s40 12 40 34v14c0 18-18 28-40 28S20 94 20 76Z" />
          <path className="ink-fill" d="M36 34V13h48v21Z" />
          <path className="ink-fill" d="M16 31h88v7H16Z" />
          <path className="cut-line" d="M36 25h48" />
          <circle className="cut" cx="40" cy="36" r="6" />
          <circle className="cut" cx="80" cy="36" r="6" />
          <circle className="detail" cx="40" cy="37" r="2.5" />
          <circle className="detail" cx="80" cy="37" r="2.5" />
          <path className="cut-line" d="M47 76q13 11 26 0" />
          <path className="cut-line" d="M30 96v8M30 104l-8 6M30 104l8 6M90 96v8M90 104l-8 6M90 104l8 6" />
        </>
      );

    case "sun":
      return (
        <>
          <path className="line" d="M60 8v13M60 99v13M8 60h13M99 60h13M22 22l10 10M88 88l10 10M98 22 88 32M32 88 22 98" />
          <circle className="ink-fill" cx="60" cy="60" r="34" />
          <path className="cut-line" d="M44 52q6-6 12 0M64 52q6-6 12 0" />
          <path className="cut-line" d="M51 78q9-10 18 0" />
          <path className="cut-line" d="M40 68h7M73 68h7" />
        </>
      );

    case "bike":
      return (
        <>
          <circle className="line line--bold" cx="32" cy="82" r="21" />
          <circle className="line line--bold" cx="88" cy="82" r="21" />
          <circle className="ink-fill" cx="32" cy="82" r="4" />
          <circle className="ink-fill" cx="88" cy="82" r="4" />
          <path className="line line--bold" d="M32 82 52 48 76 82M52 48 88 82M32 82h56" />
          <path className="line" d="M76 42h16l7 8M76 42l-3 6M47 44h16" />
          <path className="ink-fill" d="M33 23c12-9 29-9 41 0-12 9-29 9-41 0Z" />
          <path className="ink-fill" d="m33 23-11-7v14Z" />
          <circle className="cut" cx="66" cy="23" r="2" />
        </>
      );

    case "axolotl":
      return (
        <>
          <path className="line line--bold" d="M34 43 12 28M34 54 8 54M34 65 12 80M86 43l22-15M86 54h26M86 65l22 15" />
          <circle className="ink-fill" cx="11" cy="27" r="5" />
          <circle className="ink-fill" cx="7" cy="54" r="5" />
          <circle className="ink-fill" cx="11" cy="81" r="5" />
          <circle className="ink-fill" cx="109" cy="27" r="5" />
          <circle className="ink-fill" cx="113" cy="54" r="5" />
          <circle className="ink-fill" cx="109" cy="81" r="5" />
          <path className="ink-fill" d="M34 40c0-16 12-26 26-26s26 10 26 26v22c0 20-12 32-26 32S34 82 34 62Z" />
          <path className="line line--bold" d="M84 72c18-4 24-22 14-29" />
          <path className="cut-line" d="M45 54q7 7 14 0M62 54q7 7 14 0" />
          <path className="cut-line" d="M55 69q5 5 10 0" />
          <circle className="cut" cx="45" cy="67" r="2" />
          <circle className="cut" cx="75" cy="67" r="2" />
          <path className="cut-line" d="M44 84q16 8 32 0" />
        </>
      );
  }
}

export function Glyph({ kind, tone = "ink", className }: GlyphProps) {
  return (
    <span
      className={["glyph", `glyph--${kind}`, className].filter(Boolean).join(" ")}
      data-tone={tone}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" focusable="false">
        <Character kind={kind} />
      </svg>
    </span>
  );
}
