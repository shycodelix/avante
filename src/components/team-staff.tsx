import { CountryFlag } from "@/components/country-flag";
import { PlayerPortrait } from "@/components/player-portrait";
import type { ExtractedStaff, StaffDepartment } from "@/lib/esports/web-extractors/types";

const STAFF_GROUPS: { key: StaffDepartment; label: string; blurb: string }[] = [
  {
    key: "coaching",
    label: "Coaching & performance",
    blurb: "Head coach, assistants, strategic and analyst roles.",
  },
  {
    key: "management",
    label: "Team & organisational staff",
    blurb: "Team managers, general managers and operations.",
  },
  {
    key: "organizational",
    label: "Organisation leadership",
    blurb: "Founders, executives and org-level leadership listed by the source.",
  },
];

/**
 * A team page's staff sections, one per department the source lists; a
 * department with nobody in it prints nothing.
 */
export function TeamStaffGroups({
  staff,
  country,
}: {
  staff: ExtractedStaff[];
  country?: string;
}) {
  return (
    <>
      {STAFF_GROUPS.map((group) => {
        const members = staff.filter((member) => member.department === group.key);
        if (members.length === 0) return null;

        return (
          <section key={group.key} className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="display-lg">{group.label}</h2>
              <span className="text-[10px] text-bone/45">{members.length} listed</span>
            </div>
            <p className="mt-2 max-w-2xl text-[11px] text-bone/55">{group.blurb}</p>

            <div className="mt-5 divide-y divide-bone/10 border-y border-bone/10">
              {members.map((member) => (
                <div
                  key={`${member.handle}-${member.role}`}
                  className="flex items-center gap-3 py-3"
                >
                  <PlayerPortrait name={member.handle} src={member.photoUrl} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] leading-tight text-bone">
                      {member.handle}
                    </p>
                    <p className="truncate text-[11px] leading-tight text-bone/60">
                      {member.role}
                      {member.name ? ` · ${member.name}` : ""}
                    </p>
                  </div>
                  <CountryFlag country={member.flag} name={country} />
                  {member.profileUrl && (
                    <a
                      href={member.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 border-b border-bone/20 pb-0.5 text-[11px] text-bone/55 transition-colors hover:border-bone/60 hover:text-bone"
                    >
                      Profile
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
