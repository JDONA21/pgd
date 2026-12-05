# Peak Garage Doors

Website for **Peak Garage Doors**, a family-owned garage door company serving Colorado Springs and the Pikes Peak region since 2016.

> Quality service you can rely on.

Built with **React** and **Vite**. It is a single-page site with sections for services, the team, the service area and a free estimate form.

---

## Getting started

You need [Node.js](https://nodejs.org) installed.

```bash
cd "Peak Garage Doors"
npm install      # first time only
npm run dev      # start the site at http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site locally and reloads on every save |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the built `dist/` folder to check it before deploying |
| `npm run lint` | Checks the code for common mistakes |

To open the site on your phone while developing, run `npm run dev -- --host` and open the **Network** address it prints (phone and computer on the same Wi-Fi).

---

## Project structure

```
Peak Garage Doors/
├── index.html              Page title, fonts and tab icon
├── public/                 Files served as-is (logos, favicon)
└── src/
    ├── main.jsx            Starts the app and loads the global styles
    ├── App.jsx             Lists the page sections in order
    ├── components/
    │   ├── layout/         Parts shown on every page
    │   │   ├── Header/         top contact bar, logo, navigation
    │   │   ├── Footer/
    │   │   └── MobileCallBar/  Call / Text / Estimate bar on phones
    │   └── sections/       Home page sections, top to bottom
    │       ├── Hero/
    │       ├── MilitaryDiscount/
    │       ├── Services/
    │       ├── WhyPeak/
    │       ├── Team/
    │       ├── HowItWorks/
    │       ├── ServiceArea/
    │       └── Estimate/
    ├── data/               Business info and page text (edit these to update the site)
    │   ├── business.js         name, phone, email, hours, location
    │   ├── team.js             team members
    │   ├── services.js         service cards, truck/fleet callout, form options
    │   ├── serviceAreas.js     towns served
    │   └── content.js          checklist, family story, reasons, steps
    ├── styles/             Global styles
    │   ├── index.css           entry point, imports the three files below
    │   ├── variables.css       brand colors and shared values
    │   ├── base.css            page defaults, fonts, page-width container
    │   └── utilities.css       buttons, section spacing, shared layouts
    └── utils/
        └── phone.js            turns a phone number into call / text links
```

Each component lives in its own folder next to its stylesheet, for example `sections/Team/Team.jsx` and `sections/Team/Team.css`.

---

## Common edits

| To change… | Edit |
|---|---|
| Phone number, email, hours, location | `src/data/business.js` |
| Team members, roles, phone numbers | `src/data/team.js` |
| Services or the estimate form dropdown | `src/data/services.js` |
| Towns in the service area | `src/data/serviceAreas.js` |
| Family story, checklist, reasons, steps | `src/data/content.js` |
| Brand colors | `src/styles/variables.css` |
| Logos or tab icon | replace the files in `public/` (keep the same names) |
| Order of sections on the page | `src/App.jsx` |

### Adding a new section

1. Create a folder in `src/components/sections/`, for example `Reviews/`.
2. Add `Reviews.jsx` and `Reviews.css`, and import the CSS at the top of the component:
   ```jsx
   import './Reviews.css';
   ```
3. Add `<Reviews />` to `src/App.jsx` where it should appear.
4. Keep class names unique to the section (for example `.reviews-card`, not `.card`). Plain CSS files are global, so a reused class name would affect other sections.

---

## Database (Cloudflare D1)

Every estimate request is saved in a Cloudflare **D1** database (SQLite) before the email goes out, so no lead is lost if email fails. In the backend the database is `c.env.DB`.

| File | What it is |
|---|---|
| `wrangler.toml` | Connects the database to the site (the `[[d1_databases]]` block) |
| `server/db/migrations/` | Numbered SQL files that create and change tables |
| `server/db/queries/estimates.js` | The SQL the backend runs |

| Command (run in `Peak Garage Doors/`) | What it does |
|---|---|
| `npm run db:migrate` | Applies new migrations to the **local** test database |
| `npm run db:migrate:live` | Applies new migrations to the **live** database |
| `npm run db:estimates` | Shows the 20 newest requests in the local database |
| `npm run db:estimates:live` | Shows the 20 newest requests on the live site |

**Changing a table:** add a new file such as `0002_add_address.sql`. Never edit or delete a migration that has already run. Migrations never drop tables, so saved leads stay safe. (This is different from the capstone's `db/schema.sql`, which drops everything and starts over.)

Local testing uses its own database in `.wrangler/` (ignored by git), so tests never touch real leads. Run `npm run db:migrate` once, then `npm run preview:full`.

---

## Admin page (/admin)

The team's page for estimate requests: see them newest first, filter by status (New, Contacted, Quoted, Won, Lost), change a status, and keep notes. Each change records who made it and when.

**Who can get in.** Only the emails on the admin list. Two locks:

1. **Cloudflare Access** guards `/admin` and `/api/admin` before any code runs. People sign in with a one-time code emailed to them. Add or remove people in Zero Trust > Access > Applications > the app's policy.
2. **The backend** (`server/middleware/requireAdmin.js`) checks Cloudflare's signed token on every request, and the email against `ADMIN_EMAILS`.

Customers never log in and cannot reach any of it.

**Settings** (Cloudflare Pages > Settings > Variables and Secrets, as **secrets**, for both Production and Preview):

| Name | What it is |
|---|---|
| `ADMIN_EMAILS` | Who may use the admin page, separated by commas |
| `ACCESS_TEAM_DOMAIN` | Your Zero Trust team name, for example `peakgaragedoors` |
| `ACCESS_AUD` | The Access application's Audience (AUD) tag |

**Testing on your computer.** Access does not run locally. Put `ADMIN_EMAILS` and `ADMIN_DEV_EMAIL` (the same email) in `.dev.vars`, then `npm run preview:full` and open `localhost:8788/admin`. `ADMIN_DEV_EMAIL` only works on localhost; never add it in Cloudflare.

---

## Git workflow

- `main` always holds a working site.
- Do new work on a branch, for example `feature/estimate-form` or `fix/footer-spacing`, then open a pull request into `main`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org):

| Prefix | Use for |
|---|---|
| `feat:` | New features or content |
| `fix:` | Bug fixes |
| `refactor:` | Restructuring code without changing what the site does |
| `style:` | CSS and formatting changes |
| `docs:` | README and documentation |
| `chore:` | Cleanup and housekeeping |

---

## Roadmap

- [x] Estimate form emails requests to the business (Resend)
- [x] Hosted on Cloudflare Pages with a Hono backend
- [x] Estimate requests saved in a database (Cloudflare D1)
- [x] Our Work page with job photos
- [ ] Verify the domain in Resend so all addresses receive requests
- [x] Admin page to view and update requests (Cloudflare Access)
- [ ] Quotes, receipts and warranty tracking
- [ ] Online payments
- [ ] Fix footer spacing on phones

### Notes for scheduling and payments

These need a backend. The planned layout:

```
src/pages/       Home, Book, Pay, Confirmation (React Router)
src/services/    code that calls the backend
server/          the backend, which holds all secret keys
```

**Never put secret keys (Stripe, Square, email services) in `src/`.** Everything in `src/` is sent to every visitor's browser. Secret keys belong only in `server/`, loaded from environment variables. Keep `.env` files out of git.

---

## Contact

**Peak Garage Doors** · Colorado Springs, CO 80916
Call or text **719-377-0734** · peakgaragedoors@outlook.com
Mon–Fri, 8am–5pm · 24/7 emergency service · Se habla español
