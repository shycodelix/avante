# Route index

Every page route under `src/app`, and what owns its content. `npm run inventory`
prints this list with each route's rendering mode and metadata source, read from
the page source at run time; CI runs it with `--check`, so adding a route
without listing it here fails the build instead of quietly going unwritten.

| Route | Content |
| --- | --- |
| `/` | Live board, featured story, creators, hub cards |
| `/about` | Agency pillars, services, case highlights, roster, enquiry routes |
| `/account` | Reader account, saved stories, followed teams (private, excluded from robots) |
| `/authors` | Author directory |
| `/authors/[slug]` | One author and their stories |
| `/events` | Calendar from the culture file, grouped by month |
| `/gaming-tech` | Gaming and tech desk; withheld from discovery until it has a story |
| `/leagues` | Provider-published tournament tables by title |
| `/matches` | Live board: scores, fixtures, results |
| `/news` | Newsroom: lead story, breaking rail, feed, filters |
| `/news/[slug]` | One story, with related reading and JSON-LD |
| `/stats` | Recent team form and OpenDota Dota 2 aggregates |
| `/status` | Operator diagnostics (excluded from robots) |
| `/teams` | Team directory, catalogue and extracted profiles |
| `/teams/[slug]` | One team: roster, staff, results, sources |
| `/teams/avante-esports` | The organisation's own division page |
| `/tournaments` | Provider tournament listings and brackets |
| `/transfers` | Roster-move tracker; switched off until a verified feed exists |

Route handlers live beside these under `src/app/api` and in `src/app/feed.xml`,
and are not page routes.
