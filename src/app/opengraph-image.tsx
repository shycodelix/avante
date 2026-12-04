import { ImageResponse } from "next/og";

import { ogBackdrop, ogFonts, ogLockup } from "@/lib/brand/og";

export const alt =
  "Avante Esports — built to move forward. Cebu-born esports media house.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BONE = "#e8e8e8";
const MUTED = "#8a8a8a";
const RULE = "#2a2a2a";

/**
 * House share card.
 *
 * The same composition as the static brand card, rendered from the brand kit so
 * the wordmark, the ink-flow key visual and the typefaces are the real ones —
 * never a stand-in glyph. This is what a link to the site unfurls as.
 */
export default async function OpengraphImage() {
  const [fonts, lockup, backdrop] = await Promise.all([
    ogFonts(),
    ogLockup(),
    ogBackdrop(),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          position: "relative",
          background: "#070707",
          color: BONE,
          padding: "64px 72px 58px",
        }}
      >
        {backdrop ? (
          <img
            src={backdrop}
            alt=""
            width={1200}
            height={630}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : null}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            display: "flex",
            background:
              "linear-gradient(180deg, rgba(7,7,7,0.55) 0%, rgba(7,7,7,0.18) 45%, rgba(7,7,7,0.88) 100%)",
          }}
        />

        <div style={{ display: "flex" }}>
          {lockup ? (
            <img src={lockup} alt="" width={430} height={124} />
          ) : (
            <div
              style={{
                display: "flex",
                fontFamily: "IT Kroxen",
                fontWeight: 900,
                fontSize: 54,
                letterSpacing: -1,
              }}
            >
              AVANTE ESPORTS
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: "IT Kroxen",
              fontWeight: 900,
              fontSize: 68,
              lineHeight: 1,
              letterSpacing: -1.4,
              textTransform: "uppercase",
              maxWidth: 960,
            }}
          >
            Built to move forward.
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 18,
              fontFamily: "Helvena",
              fontWeight: 500,
              fontSize: 25,
              lineHeight: 1.4,
              color: "#cfcfcf",
              maxWidth: 900,
            }}
          >
            Cebu-born esports media house · newsroom, studio, rosters
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: `1px solid ${RULE}`,
            paddingTop: 22,
            fontFamily: "Helvena",
            fontWeight: 400,
            fontSize: 20,
            color: MUTED,
          }}
        >
          <div style={{ display: "flex" }}>avanteesports.vercel.app</div>
          <div style={{ display: "flex", color: BONE }}>
            @avanteesports.gg
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
