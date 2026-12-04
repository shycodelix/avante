import { CountryFlag } from "@/components/country-flag";
import { PlayerPortrait } from "@/components/player-portrait";
import type { ExtractedPlayer } from "@/lib/esports/web-extractors/types";

/**
 * A team page's roster grid, exactly as the page printed it — same cards, same
 * fields, so the extraction moves code, not pixels.
 */
export function TeamRoster({
  players,
  country,
}: {
  players: ExtractedPlayer[];
  country?: string;
}) {
  return (
    <div className="card-grid-motion mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {players.map((player) => (
        <article
          key={`${player.ign}-${player.profileUrl ?? ""}`}
          className="flex gap-3 border border-bone/10 bg-ink-2 p-4"
        >
          <PlayerPortrait name={player.ign} src={player.photoUrl} size="lg" />
          <div className="min-w-0">
            <h3 className="truncate font-display text-[1.2rem] leading-none tracking-[-0.03em] text-bone">
              {player.ign}
            </h3>
            <p className="mt-1.5 truncate text-[11px] text-bone/65">
              {player.realName ?? "Full name not published"}
            </p>
            {player.role && <p className="mt-1 text-[11px] text-cobalt">{player.role}</p>}
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-bone/60">
              <CountryFlag country={player.flag} name={country} />
              {player.isStarter ? "Starter" : "Bench"}
              {player.joinedAt ? <span>· Joined {player.joinedAt}</span> : null}
            </p>
            {player.profileUrl && (
              <a
                href={player.profileUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2.5 inline-flex border-t border-bone/10 pt-2 text-[11px] text-bone/60 transition-colors hover:text-bone"
              >
                Source profile →
              </a>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
