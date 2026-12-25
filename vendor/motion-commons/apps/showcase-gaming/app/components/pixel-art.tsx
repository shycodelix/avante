/** Pixel sprites drawn on a fixed 1px grid — filled cells, no soft gradients. */

type Cell = [number, number];

function cellsToRects(cells: Cell[], size = 1) {
  return cells.map(([x, y], index) => (
    <rect key={index} x={x * size} y={y * size} width={size} height={size} />
  ));
}

const QUARRY_GROUND: Cell[] = [
  [0, 10], [1, 10], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10], [11, 10],
  [1, 9], [2, 9], [3, 9], [4, 9], [5, 9], [6, 9], [7, 9], [8, 9], [9, 9], [10, 9],
  [2, 8], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8],
  [3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7],
  [4, 6], [5, 6], [6, 6], [7, 6],
  [5, 5], [6, 5],
];

const QUARRY_ACCENT: Cell[] = [
  [2, 4], [3, 4], [4, 3], [5, 2], [6, 2], [7, 3], [8, 4], [9, 4],
  [4, 4], [5, 3], [6, 3], [7, 4],
];

const HOLLOW_WALL: Cell[] = [
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11],
  [11, 0], [11, 1], [11, 2], [11, 3], [11, 4], [11, 5], [11, 6], [11, 7], [11, 8], [11, 9], [11, 10], [11, 11],
  [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [10, 0],
  [1, 11], [2, 11], [3, 11], [4, 11], [5, 11], [6, 11], [7, 11], [8, 11], [9, 11], [10, 11],
];

const HOLLOW_CABLE: Cell[] = [
  [2, 3], [3, 3], [4, 3], [5, 4], [6, 5], [7, 5], [8, 4], [9, 3],
  [2, 7], [3, 7], [4, 8], [5, 8], [6, 7], [7, 6], [8, 6], [9, 7],
];

const HOLLOW_LAMP: Cell[] = [[5, 2], [6, 2], [5, 9], [6, 9]];

const SPIRE_BODY: Cell[] = [
  [5, 11], [6, 11],
  [4, 10], [5, 10], [6, 10], [7, 10],
  [4, 9], [5, 9], [6, 9], [7, 9],
  [5, 8], [6, 8],
  [4, 7], [5, 7], [6, 7], [7, 7],
  [5, 6], [6, 6],
  [4, 5], [5, 5], [6, 5], [7, 5],
  [5, 4], [6, 4],
  [5, 3], [6, 3],
  [5, 2], [6, 2],
  [5, 1],
];

const SPIRE_SIGNAL: Cell[] = [
  [3, 1], [4, 1], [7, 1], [8, 1],
  [2, 0], [3, 0], [8, 0], [9, 0],
  [4, 2], [7, 2],
];

const PLAYER: Cell[] = [
  [1, 0], [2, 0],
  [0, 1], [1, 1], [2, 1], [3, 1],
  [1, 2], [2, 2],
  [0, 3], [1, 3], [2, 3], [3, 3],
  [1, 4], [2, 4],
  [0, 5], [3, 5],
];

const TILE_SET: Cell[] = [
  [0, 0], [1, 0], [2, 0], [3, 0],
  [0, 1], [3, 1],
  [0, 2], [1, 2], [2, 2], [3, 2],
  [0, 3], [3, 3],
];

type SceneProps = {
  variant: 1 | 2 | 3;
  className?: string;
};

export function WorldPixelScene({ variant, className }: SceneProps) {
  return (
    <svg
      className={["px-scene", className].filter(Boolean).join(" ")}
      viewBox="0 0 48 36"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect className="px-scene__ground" x="0" y="0" width="48" height="36" />
      {Array.from({ length: 12 }, (_, col) =>
        Array.from({ length: 9 }, (_, row) => (
          <rect
            key={`${col}-${row}`}
            className="px-scene__grid"
            x={col * 4}
            y={row * 4}
            width="4"
            height="4"
          />
        )),
      )}

      {variant === 1 && (
        <g transform="translate(6 8) scale(3)">
          <g className="px-fill px-fill--solid">{cellsToRects(QUARRY_GROUND)}</g>
          <g className="px-fill px-fill--accent">{cellsToRects(QUARRY_ACCENT)}</g>
          <g className="px-fill px-fill--paper" transform="translate(8 6)">
            {cellsToRects(PLAYER)}
          </g>
        </g>
      )}

      {variant === 2 && (
        <g transform="translate(6 4) scale(3)">
          <g className="px-fill px-fill--solid">{cellsToRects(HOLLOW_WALL)}</g>
          <g className="px-fill px-fill--muted">{cellsToRects(HOLLOW_CABLE)}</g>
          <g className="px-fill px-fill--accent">{cellsToRects(HOLLOW_LAMP)}</g>
          <g className="px-fill px-fill--paper" transform="translate(4 4)">
            {cellsToRects(PLAYER)}
          </g>
        </g>
      )}

      {variant === 3 && (
        <g transform="translate(6 0) scale(3)">
          <g className="px-fill px-fill--solid">{cellsToRects(SPIRE_BODY)}</g>
          <g className="px-fill px-fill--accent">{cellsToRects(SPIRE_SIGNAL)}</g>
          <g className="px-fill px-fill--paper" transform="translate(4 8)">
            {cellsToRects(PLAYER)}
          </g>
        </g>
      )}
    </svg>
  );
}

export function PlatePixelField({ variant }: { variant: "basalt" | "cable" | "spire" }) {
  if (variant === "basalt") {
    return (
      <svg className="px-plate" viewBox="0 0 64 28" shapeRendering="crispEdges" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => {
          const h = [10, 16, 8, 20, 12, 18, 9, 14][i];
          const accent = i % 3 === 2;
          return (
            <g key={i}>
              <rect
                className={accent ? "px-fill px-fill--accent" : "px-fill px-fill--paper"}
                x={i * 8}
                y={28 - h}
                width="7"
                height={h}
              />
              <g className="px-fill px-fill--solid" transform={`translate(${i * 8 + 1} ${28 - h + 1})`}>
                {cellsToRects(TILE_SET.slice(0, 6))}
              </g>
            </g>
          );
        })}
      </svg>
    );
  }

  if (variant === "cable") {
    return (
      <svg className="px-plate" viewBox="0 0 64 28" shapeRendering="crispEdges" aria-hidden="true">
        <g className="px-fill px-fill--solid">
          {cellsToRects([
            [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0],
            [0, 1], [7, 1], [0, 2], [7, 2], [0, 3], [7, 3],
            [0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4],
          ].map(([x, y]) => [x * 8, y * 5.5] as Cell))}
        </g>
        <g className="px-fill px-fill--accent">
          <rect x="10" y="8" width="44" height="2" />
          <rect x="10" y="18" width="44" height="2" />
          <rect x="30" y="4" width="4" height="20" />
        </g>
        <g className="px-fill px-fill--paper" transform="translate(28 10) scale(2)">
          {cellsToRects(PLAYER)}
        </g>
      </svg>
    );
  }

  return (
    <svg className="px-plate" viewBox="0 0 64 28" shapeRendering="crispEdges" aria-hidden="true">
      <g transform="translate(20 -4) scale(2)">
        <g className="px-fill px-fill--paper">{cellsToRects(SPIRE_BODY)}</g>
        <g className="px-fill px-fill--accent">{cellsToRects(SPIRE_SIGNAL)}</g>
      </g>
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          className={i % 4 === 0 ? "px-fill px-fill--accent" : "px-fill px-fill--muted"}
          x={i * 5.2}
          y={24}
          width="4"
          height="4"
        />
      ))}
    </svg>
  );
}

/** Twelve distinct role sprites — engineer / artist / designer / composer / producer. */
const ROLES: { label: string; cells: Cell[]; accent: Cell[] }[] = [
  { label: "ENG", cells: [[1,0],[2,0],[0,1],[1,1],[2,1],[3,1],[1,2],[2,2],[0,3],[3,3],[1,4],[2,4],[0,5],[3,5]], accent: [[1,1],[2,1]] },
  { label: "ENG", cells: [[1,0],[2,0],[0,1],[1,1],[2,1],[3,1],[1,2],[2,2],[0,3],[1,3],[2,3],[3,3],[0,5],[3,5]], accent: [[0,1],[3,1]] },
  { label: "ENG", cells: [[0,0],[3,0],[0,1],[1,1],[2,1],[3,1],[1,2],[2,2],[1,3],[2,3],[0,4],[3,4],[1,5],[2,5]], accent: [[1,2],[2,2]] },
  { label: "ENG", cells: [[1,0],[2,0],[1,1],[2,1],[0,2],[1,2],[2,2],[3,2],[1,3],[2,3],[0,4],[3,4],[0,5],[3,5]], accent: [[1,0],[2,0]] },
  { label: "ENG", cells: [[0,0],[1,0],[2,0],[3,0],[1,1],[2,1],[0,2],[3,2],[1,3],[2,3],[1,4],[2,4],[0,5],[3,5]], accent: [[0,0],[3,0]] },
  { label: "ART", cells: [[1,0],[2,0],[0,1],[1,1],[2,1],[3,1],[0,2],[3,2],[1,3],[2,3],[0,4],[1,4],[2,4],[3,4],[1,5],[2,5]], accent: [[0,2],[3,2]] },
  { label: "ART", cells: [[0,0],[3,0],[1,1],[2,1],[0,2],[1,2],[2,2],[3,2],[1,3],[2,3],[0,4],[3,4],[1,5],[2,5]], accent: [[1,1],[2,1]] },
  { label: "ART", cells: [[1,0],[2,0],[0,1],[3,1],[0,2],[1,2],[2,2],[3,2],[0,3],[3,3],[1,4],[2,4],[0,5],[3,5]], accent: [[1,2],[2,2]] },
  { label: "DES", cells: [[0,0],[1,0],[2,0],[3,0],[0,1],[3,1],[0,2],[1,2],[2,2],[3,2],[1,3],[2,3],[1,4],[2,4],[1,5],[2,5]], accent: [[0,0],[1,0],[2,0],[3,0]] },
  { label: "DES", cells: [[1,0],[2,0],[0,1],[1,1],[2,1],[3,1],[1,2],[2,2],[0,3],[1,3],[2,3],[3,3],[0,5],[1,5],[2,5],[3,5]], accent: [[1,2],[2,2]] },
  { label: "CMP", cells: [[1,0],[2,0],[0,1],[3,1],[0,2],[1,2],[2,2],[3,2],[0,3],[3,3],[1,4],[2,4],[0,5],[1,5],[2,5],[3,5]], accent: [[1,4],[2,4]] },
  { label: "PRD", cells: [[0,0],[1,0],[2,0],[3,0],[0,1],[3,1],[1,2],[2,2],[0,3],[1,3],[2,3],[3,3],[0,4],[3,4],[1,5],[2,5]], accent: [[1,2],[2,2]] },
];

export function StudioRosterArt() {
  return (
    <figure className="roster">
      <svg viewBox="0 0 144 72" shapeRendering="crispEdges" aria-hidden="true">
        <rect className="px-scene__ground" x="0" y="0" width="144" height="72" />
        {Array.from({ length: 54 }, (_, i) => (
          <rect
            key={`g-${i}`}
            className="px-scene__grid"
            x={(i % 18) * 8}
            y={Math.floor(i / 18) * 8}
            width="8"
            height="8"
          />
        ))}
        <g className="px-fill px-fill--solid">
          <rect x="4" y="2" width="136" height="4" />
          <rect x="4" y="66" width="136" height="4" />
        </g>
        {ROLES.map((role, index) => {
          const col = index % 6;
          const row = Math.floor(index / 6);
          const x = 8 + col * 22;
          const y = 12 + row * 28;
          return (
            <g key={role.label + index} transform={`translate(${x} ${y})`}>
              <g className="px-fill px-fill--paper" transform="scale(2)">
                {cellsToRects(role.cells)}
              </g>
              <g className="px-fill px-fill--accent" transform="scale(2)">
                {cellsToRects(role.accent)}
              </g>
              <text
                x="4"
                y="22"
                className="px-roster-label"
                style={{ fontSize: 4, fill: "currentColor", fontFamily: "monospace" }}
              >
                {role.label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>
        Roster — five engineers, three artists, two designers, one composer, one
        producer. Twelve desks, one FORGE/1 build machine.
      </figcaption>
    </figure>
  );
}
