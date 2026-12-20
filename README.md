# My Garden Planner

A mobile-friendly personal garden planner for a property in a given climate. Sign in with an email magic link, create yards, paint a relative grid, map sunlight by square, and plant vegetables in garden beds. Grid squares are not to scale.

## Browser-only setup

You can configure the app entirely in GitHub and the Supabase web dashboard; no local development tools are required.

### 1. Create and configure Supabase

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard) and save its database password somewhere secure.
2. In the project, open **SQL Editor** and run the migrations in order: [`supabase/migrations/202612190001_initial_garden_planner.sql`](supabase/migrations/202612190001_initial_garden_planner.sql), [`supabase/migrations/202612190002_sun_and_plantings.sql`](supabase/migrations/202612190002_sun_and_plantings.sql), then [`supabase/migrations/202612190003_plant_profiles_and_timeline.sql`](supabase/migrations/202612190003_plant_profiles_and_timeline.sql). The third migration adds planting notes, milestone dates, and archived planting history while preserving existing yards, beds, plants, and sun settings.
3. Open **Project Settings → API**. Copy the **Project URL** and the **publishable key** (or legacy `anon` key). Do not use a `service_role` or secret key in this app.
4. Open **Authentication → URL Configuration**. Set the Site URL to your deployed site URL, for example `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`. Add these redirect URLs (replace the placeholders):
   - `http://localhost:5173/**` (optional local development)
   - `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/**`
5. Email sign-in is enabled by default in Supabase Auth. Configure an SMTP provider in **Project Settings → Authentication → SMTP Settings** if you need reliable delivery beyond Supabase's development email limits.

The app sends the current page URL as the magic-link redirect. The deployed redirect must match your account name, repository name, and Pages project path.

### 2. Add the app to GitHub

Create a repository on GitHub (private is fine), then use **Add file → Create new file** or GitHub's web editor to add the files from this repository. Preserve the directory structure, especially `.github/workflows`, `src`, `public`, and `supabase/migrations`. Commit the files to the `main` branch.

In the repository, open **Settings → Secrets and variables → Actions → New repository secret**, then add:

| Secret name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | The Supabase Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The Supabase publishable key (or legacy anon key) |

These are public client configuration values, not privileged credentials. Row Level Security protects user data. Never add a Supabase `service_role` key.

### 3. Enable GitHub Pages

1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. Open **Actions** and run **Deploy to GitHub Pages** (or push another commit to `main`).
4. When the workflow succeeds, open the URL shown in the Pages deployment. For a project repository it is usually `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

The workflow builds the app with the GitHub repository name as Vite's base path. It reads both required frontend values from Actions secrets at build time. The app deliberately uses in-page view state rather than URL routing so refreshing the deployed site does not require a GitHub Pages 404 workaround.

The source repository may be private. Whether the published Pages site can remain private depends on your GitHub plan and Pages settings; check GitHub's Pages visibility options for your account.

## Optional local development

Install Node.js 20.19+ (or 22.12+). Copy `.env.example` to `.env`, replace the placeholders with the Supabase Project URL and publishable/anon key, then run:

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`) and allow it in Supabase's redirect URLs. To verify a production build locally, run `npm run build` and `npm run preview`.

Run the garden and crop-profile tests with `npm test`.

If either Supabase value is missing, the app displays a configuration error rather than showing fake or sample data. Authentication, yard creation, and saving require a configured Supabase project with the SQL migration applied.

## Architecture notes

- React components, Supabase client, database calls, styles, and deployment configuration live in separate files.
- The frontend only uses Supabase's publishable/anon key. RLS policies scope all user data to its yard owner.
- Garden-bed cells are stored in a membership table and grouped by edge-adjacency. Saving the grid, per-square sunlight, bed metadata, and plantings is an atomic database function.
- Yard editing separates the map into layout, sun, and plant layers; bed management, plant details, and forecast dates are separate editor tabs. The sun layer uses per-square full-sun, partial-sun, full-shade, and not-set levels. Plantings are limited to one crop per square and can be assigned a growth stage.
- Yard plans use a full-width carousel with previous/next controls and a pause option. The stage-duration guide is a separate searchable page with crop icons.
- The vegetable and fruit catalogue is searchable and links to [Gardenate](https://gardenate.com/) and [Rob Pyne's Tropical Gardening](https://robpyne.com.au/tropical-gardening/). Crop facts and stage durations not verified from source data are explicitly marked unavailable rather than guessed.
- Pumpkin has a separate 4–5 month sowing-to-harvest window, as user-referenced from Gardenate's tropical guidance. It is not split into unsourced stage intervals and is labeled as not independently verified from this environment.
- Removed plantings are archived for crop-rotation suggestions. Deleting a yard requires typing its name to confirm and permanently removes its contents.
- The yard overview can request a 14-day forecast from Open-Meteo after you enter a town or city. That place is kept in the current browser only and is sent to Open-Meteo for geocoding and forecast retrieval; no location is sent to Supabase.
- A service worker and web manifest make the site installable. Garden data still requires a network connection.
- Weather forecasts use Open-Meteo only after the user enters a town or city in a yard overview.
- The weather feature does not request device location or send location to Supabase. After the user enters a town or city and requests a forecast, the browser sends that place to Open-Meteo's geocoding service and uses the returned coordinates to request weather. The place is saved in browser local storage for that yard; Open-Meteo receives the place and coordinates.

## Known limitations

- The tropical crop catalogue links to Gardenate and Rob Pyne. Plant facts and per-stage intervals remain marked unavailable until verified against those sources; the pumpkin harvest window is a user-referenced range, not an independently checked source entry.
- Recommendation ranking can use recorded crop-family rotation history; sun, climate, seasonal, and companion suitability will remain explicitly unavailable until verified crop data is curated.
- Grid dimensions and cell scale are not configurable yet.

Future gardening advice may refer to [Gardenate](https://gardenate.com/) and [Rob Pyne's Tropical Gardening](https://robpyne.com.au/tropical-gardening/). This app links to those references; it does not copy their articles or scrape them.

## License

Released under the [MIT License](LICENSE).
