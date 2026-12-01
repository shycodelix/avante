# Self-hosted WordPress for Avante Esports

The site reads your posts over the WordPress REST API. Nothing here runs inside
the Next.js app — that container has 512 MB of memory and a disk it loses on
restart, while WordPress needs a database that persists.

Two viable routes. Both are "self-hosted WordPress": the software is yours, the
admin is yours, and the data is yours.

| Route | Who it suits | Effort | Cost |
| --- | --- | --- | --- |
| **A. Managed WordPress host** | Anyone who does not want a terminal. Most panels install WordPress in one click. | ~10 minutes | ~$2–5/month |
| **B. Your own VPS** | Full control, and the compose file in this folder does the work. | ~30 minutes | ~$4–6/month |

Managed WordPress hosting (Hostinger, HostGator, SiteGround and similar) is still
self-hosted WordPress in the sense that matters: your install, your plugins, your
database. What you are paying for is the server and its updates. Route B gives
you everything yourself, including the jobs nobody enjoys: updates, backups, TLS.

---

## Route A — a host's WordPress installer

1. Pick a plan with a **WordPress install** and, ideally, a free subdomain or your
   own `cms.avanteesports.gg`.
2. Run the installer, choose an admin password you have not used elsewhere.
3. **Settings → Permalinks** → anything except *Plain*. The REST API lives under
   `/wp-json/…`, which plain permalinks do not serve.
4. Open `https://your-site/wp-json/wp/v2/posts` — JSON means it is ready.
5. Set `WORDPRESS_API_URL` on the Avante deployment to `https://your-site`.

## Route B — your own VPS

Needs a server with Docker and Compose (a 2 GB Ubuntu box is plenty), and a DNS
record such as `cms.avanteesports.gg` pointing at it.

```bash
scp -r wordpress/ you@your-server:/opt/avante-wordpress
ssh you@your-server
cd /opt/avante-wordpress
# edit docker-compose.yml: set both passwords to the same strong value
docker compose up -d
```

Open `http://your-server:8080` and finish the install, then set permalinks as in
Route A (step 3).

**Put HTTPS in front of it.** Caddy is the shortest path — one config file, and
certificates renew themselves:

```
cms.avanteesports.gg {
    reverse_proxy 127.0.0.1:8080
}
```

Then `WORDPRESS_API_URL=https://cms.avanteesports.gg`, or the plain
`http://your-server:8080` while testing — the app fetches server-side, so the
browser is not involved.

**Keep it alive:** `docker compose pull && docker compose up -d` monthly,
`docker compose exec db mysqldump -uwordpress -p wordpress > backup.sql` on a
schedule, and the `db`/`wp` volumes are what a restore needs.

---

## Writing posts so they land correctly

- Set a **Featured image** on every post. It becomes the pubmat and is rendered
  uncropped — build it at 4:5, 1:1 or 16:9 and nothing gets cut.
- Name categories or tags after the game (`VALORANT`, `League of Legends`,
  `Dota 2`, `CS2`, `MLBB`) and the claim type (`Rumor`, `Official`,
  `Roster Move`, `Tournament Recap`). The site maps those names to its filters
  and badges.
- Install **Yoast SEO** if you want to control the title, description and
  canonical per article; the site reads those fields when present.

## Hardening worth doing on day one

- Change `admin` to something else, use a long password, and enable a 2FA plugin.
- `DISALLOW_FILE_EDIT` is already set in the compose file; leave it.
- Install a security plugin (Wordfence or Solid Security) and a backup plugin, or
  run the `mysqldump` above from cron.
- Keep WordPress, themes and plugins updated — that is the whole job of running
  your own install.

## Wiring it into the app

Set `WORDPRESS_API_URL` in the app's keys or environment, then check `/status`:
the WordPress row flips to configured, and `/news` starts showing CMS posts
alongside the desk's own. If it stays empty, open
`https://your-site/wp-json/wp/v2/posts?per_page=1` directly — a 401 or 403 almost
always means a security plugin is blocking REST for anonymous requests, and the
same site will return nothing to the app.
