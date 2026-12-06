# Dive Guru

Global marine-conditions dashboard for scuba divers, freedivers and spearfishers. This release is configured for a **zero-cost, non-commercial public launch** using free API tiers and Cloudflare Pages.

## Free stack

- **Hosting:** Cloudflare Pages Free (static Vite build plus one Pages Function for tides). Static assets are free/unlimited; Functions use the Workers Free daily request allowance.
- **Marine forecast:** Open-Meteo Marine API (no key for non-commercial use; attribution required; fair-use/rate limits apply).
- **Wind, pressure and rainfall:** Open-Meteo Forecast API (same free non-commercial conditions).
- **Tides:** Open Waters / Slackwater Tides API (no key, requires a descriptive User-Agent; documented limit 100 requests/minute and 10,000/day per IP; tide station coverage varies).
- **Map:** Leaflet + OpenStreetMap tiles (tile usage policy applies; show attribution).
- **Lunar phase:** calculated locally; no API key.
- **Site directory:** 50 curated global starter locations with approximate area coordinates. Not exhaustive and not an entry-point/navigation database.

No API keys, paid accounts, database, or paid domain are required for the starter public non-commercial deployment. Cloudflare provides a `*.pages.dev` address. A custom domain costs extra unless you already own one.

## Deploy free on Cloudflare Pages

1. Create a free GitHub account if you do not already have one: https://github.com/join
2. Create a **public** repository named `dive-guru` and upload the contents of this folder (not the ZIP file itself).
3. Create a free Cloudflare account: https://dash.cloudflare.com/sign-up
4. In Cloudflare, open **Workers & Pages → Create → Pages → Connect to Git** and select the `dive-guru` repository.
5. Set build configuration:
   - Framework preset: **Vite** (or None)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Root directory: `/`
6. Save and deploy. Cloudflare detects `functions/api/tides.js` automatically. Your public URL will be similar to `https://dive-guru.pages.dev`.
7. Test `https://YOUR-SITE.pages.dev/api/tides?lat=-34.0&lon=18.5` and confirm the dashboard displays tide source data when a station is available.

Cloudflare's Git integration will rebuild on each push. You do not need to configure secrets or environment variables.

## Run locally

Requirements: Node.js 20+.

```bash
npm install
npm run dev
```

For the local Express API adapter, use two terminals:

```bash
npm run server
npm run dev
```

The Vite dev server proxies `/api` to port 8787. `npm run build` produces the static `dist` output used by Cloudflare Pages.

## Data integrations and caveats

- Open-Meteo Marine: swell/wave height, direction, period, sea-surface temperature, ocean-current velocity/direction and modelled sea-level height. The dashboard compares available ECMWF, NOAA and DWD model runs where supported; availability varies by site/model.
- Open-Meteo Forecast: wind speed/direction, mean sea-level pressure, precipitation and cloud cover.
- Open Waters Tides: nearest-station high/low events and tide timeline where station coverage exists. If no suitable station/prediction is returned, the UI falls back to modelled sea-level tendency and labels it accordingly. Tide predictions are not for navigation.
- Lunar phase: local astronomical approximation.
- Visibility: conservative heuristic using forecast swell, wind, recent rainfall and current. It is **not a validated underwater visibility forecast**. It is labelled as an estimate with low confidence and should be replaced/augmented with measured diver reports, local observations, turbidity/sediment and river-runoff data.
- Directory: curated starter set. Coordinates are broad area anchors. Do not treat map markers as exact entry points.
- Regulations: no site is represented as legally open for spearfishing. Protected-area boundaries, species, seasons, licences and gear rules must be checked with the local authority before any fishing activity. Some sites are explicitly no-take or restricted.

## Free-tier and public-use restrictions

This zero-cost configuration is for a **non-commercial public-interest/community project**. Open-Meteo's free API is explicitly non-commercial; it must not be used for a monetised/commercial service without a commercial licence. Open Waters documents request limits and requires a valid User-Agent and attribution. Cloudflare Free quotas can change and apply to Functions requests. Check each provider's current terms before launch and monitor usage. If Dive Guru later earns revenue, sponsorship, subscription fees or is used commercially, obtain the required data licences or replace the affected provider.

## Safety and accuracy

Dive Guru is an informational planning aid, not a dive computer, official marine forecast, navigational product or safety certification. Forecast grids may not resolve local reefs, bays, headlands, channels or surf zones. Never make a go/no-go decision from the Dive Guru score alone. Check official warnings, local tide tables, marine forecasts, access conditions and advice from qualified local operators. Dive within training and conditions, and never dive alone.

## Attribution

- Marine/weather data: Open-Meteo and the underlying national meteorological and research-model providers (CC BY 4.0 where specified): https://open-meteo.com/
- Tide predictions: Open Waters / Slackwater: https://openwaters.io/api/tides/
- Map data: © OpenStreetMap contributors: https://www.openstreetmap.org/copyright

## Build

```bash
npm install
npm run build
```

Cloudflare Pages build output: `dist`. Pages Function source: `functions/api/tides.js`.


## Ownership and brand credit

The public website identifies the platform as “Owned and developed by Life With Sol” in the footer and About section. This is a brand attribution statement; it does not itself register a trademark or establish legal ownership where rights have not otherwise been assigned. Keep dated copies of source code and design assets, and obtain appropriate legal advice on trademark registration and IP ownership before commercial launch.
