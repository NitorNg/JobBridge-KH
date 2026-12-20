# Cambodia Internship Finder

Node.js + Express + SQLite. Frontend is in `public/`.

Design: the "paper sky" theme lives in `public/style.css` (colours at the top, in `:root`). The artwork is in `public/img/`: `hero-art.svg` (paper plane and Angkor Wat), `hills.svg` (the white ground under the sky) and `plane.svg` (the small plane in the blue numbers band).

## Run locally
1. Install Node.js 20.6 or newer.
2. `npm install`
3. `cp .env.example .env`, then set `JWT_SECRET` and `ADMIN_KEY` to long random strings
   (generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
4. `npm run sync`  (loads listings into the database)
5. `npm start`  then open http://localhost:3000

## Deploy
Needs a host that runs Node and keeps a disk (Render, Railway, Fly.io, or a VPS). Set the `.env` values as
environment variables, `NODE_ENV=production`, and serve over HTTPS (required for secure cookies).
Static-only hosts (GitHub Pages, Netlify drop) will NOT work because accounts and the database need the server.
Run `npm run sync` on a schedule (cron) to refresh listings.

## Database (data.db)
- `users`: name, email, bcrypt password hash, created_at, last_login
- `internships`: listings from every source (+ original url)
- `saved`: which user saved which listing
- `clicks`: outbound clicks (anonymous if logged out)

## Count users
curl -H "x-admin-key: YOUR_ADMIN_KEY" https://yoursite/api/admin/stats
Returns totals only (users, new this week, active this week, clicks), never emails or names.

## Privacy and security built in
- Passwords hashed with bcrypt (cost 12); never stored or logged in plain text
- Login cookie is httpOnly + SameSite=Strict + Secure (production), so scripts cannot read it
- Parameterised SQL (no SQL injection), output escaping (no XSS), helmet security headers, rate-limited login
- Only name + email collected; users can delete their account and data from the page
- Keep `.env` and `data.db` private; back up `data.db` and encrypt the disk/backups
- If you serve real users, add a short privacy policy page (Cambodia has no comprehensive data law yet, but tell users what you store)

## Adding real sources
Edit `sync.js`: add a connector per site (official API or RSS preferred; check each site's terms before scraping).

## Sources
| Site | How it is read | Test it |
|---|---|---|
| Jobify | the JSON API the site itself calls (`api-v1.jobify.works`) | `npm run test-source jobify` |
| BongThom | the JSON request its job list page makes (`Job_Controller/get_all`) | `npm run test-source bongthom` |
| CamHR | the JSON API its Jobs page calls (`api.camhr.com/.../page-query`), newest jobs + an "intern" search | `npm run test-source camhr` |
| JobNet | jobs written into its search page (`jobnet.com.kh/jobs?kw=intern` and `/jobs`) | `npm run test-source jobnet` |
| CamboJob | server-rendered paginated HTML (`cambojob.com/jobs/jobs_list.htm`) | `npm run test-source cambojob` |
| Khmer Online Jobs | server-rendered paginated HTML (`khmeronlinejobs.com/jobs`) | `npm run test-source khmeronline` |
| MyWorld Careers | public Sourceflow JSON search API (`myworld-careers.com/_sf/api/v1/jobs/search.json`, filtered to Cambodia) | `npm run test-source myworld` |
| HRINC Jobs | public Angular SSR HTML (`hrincjobs.com/all-jobs`) | `npm run test-source hrinc` |
| Khmer24 | **off**: Khmer24 answers the scraper with HTTP 403, so the site links to Khmer24's own search instead | – |

`test-source` also saves what the site sent as `debug-<name>.html` or `.json`, which helps when a reader needs fixing.
If a test prints `HTTP 403` the site is refusing the scraper; `blocked by robots.txt` means the site asks bots not to read that page,
so leave that source switched off (`enabled: false`). Read each site's terms of use before switching a source on for real users.

## Search
Type any words in any order: every word must appear somewhere in the title, company, field, location, site or description.
Short words like "IT" or "HR" only match whole words, and "sales" also finds "Sale".

## Scraping and automatic updates (v2)
- `sources.js` lists the websites. Copy a template, fill in the URL and CSS selectors, set `enabled: true`.
- Test one source without saving anything: `npm run test-source <name>`
- Run all sources now: `npm run sync`
- While `npm start` is running, all sources refresh automatically every 6 hours (change with `SCRAPE_CRON` in `.env`) and shortly after every start.
- Existing listings are updated, new ones added, and ones that vanished from the website are marked "No longer listed". A failed scrape never closes anything. Closed listings are deleted after 30 days unless a user saved them.
- Admin: `curl -X POST -H "x-admin-key: KEY" http://localhost:3000/api/admin/scrape` runs it now; `GET /api/admin/scrape-log` shows recent results.
- The scraper identifies itself, obeys robots.txt and waits 2 seconds between requests. Always check each site's terms, and prefer official APIs.
