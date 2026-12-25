# TowScout

[Open TowScout](https://towscout-us.valmar8992.chatgpt.site/) · An independent directory for finding towed vehicles in the United States.

Search for the place where the vehicle was towed. Each entry explains which tows the source covers, what to enter and whom to call. Some listings are contacts or notices only. A missing result does not rule out a tow. Confirm the pickup address, release requirements and charges with the holder before traveling.

## Run locally

Serve the repository root over HTTP so the browser can load the directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). No package installation, API keys or build step is required. The static files can also be served from a subdirectory.

## What’s included

- `index.html`, `style.css` and `app.js` implement the directory, filters, saved sources and contact details.
- `sources.json` contains the public directory snapshot: 223 listings across 50 states and Washington, D.C. as of December 25, 2026. Listings are not a count of working searches or complete jurisdictions.
- `pin.svg`, `road.svg` and `Inter.woff2` are served locally. Inter is distributed under the SIL Open Font License in [OFL.txt](OFL.txt).

Location filtering runs in the browser. Saved source IDs are stored on the device. Submitting a direct Chicago or Norfolk search sends the entered identifier to that city's open data service. Other lookups open external services with their own terms and privacy practices. This repository contains no vehicle inventory.

## Updating the directory

Use a stable, unique ID for each entry. Preserve exact official links, document coverage limits and verify contact details. Mark unverified or restricted referrals accordingly. Do not commit vehicle records, private monitoring logs, credentials or test identifiers from real users.

Run `node check.mjs` with Node.js 18+ to check the directory offline. Test the page locally after edits. The public snapshot and the hosted site are separate; committing changes here does not deploy the site.
