# Oslec Domingo · Portfolio

A React and TypeScript portfolio with six guided questions, WAMP case studies and direct contact links. Answers are written in advance and appear word by word in the browser. No AI account or API key is needed.

Click a question or use the up and down arrow keys to choose one, then press Enter or select the send arrow. Follow-ups are ordered by the last answer and skip topics already covered. The Projects conversation offers four follow-ups. Escape closes the menu or returns home. Replay restarts the introduction.

The map supports hover, tap and the left and right arrow keys. Reduced motion displays answers immediately.

The public display counts visits with a localStorage flag. The browser sends a country code estimated from its time zone, plus an ephemeral page key for live presence. Counts approximate distinct browsers. Active tabs can appear separately. Only country totals are retained. Temporary visitor aliases expire after 30 seconds without a heartbeat. Background routes on the dotted map are illustrative. Hover a country to see its count. The weather uses a cached [Open-Meteo forecast](https://open-meteo.com/en/docs) for Cauayan, without sending visitor coordinates.

## Vercel

The [production portfolio](https://oslecdomingo.vercel.app/) uses the repository root, the Vite preset, `npm run build` and the `dist` output directory. The six question routes load the React app directly. The Vercel function in `api/[endpoint].ts` serves public data without starting the local launcher or editor.

Production uses `shared/featured.ts` for projects, a private Vercel Blob store for country totals and Vercel Runtime Cache for temporary aliases. The store connection supplies `BLOB_READ_WRITE_TOKEN` on the server. Without storage, the site can still serve the projects, weather and per-instance presence. Setting `MONGODB_URI` selects the MongoDB API instead. Local database records and editor changes are never uploaded automatically.

## Running the site on this laptop

Double-click **Start Portfolio.cmd** or run `npm run dev` in this folder. Open [the portfolio](http://127.0.0.1:5173). Keep the server running while working. Use Ctrl+C or `npm run stop` from a second terminal to stop it.

| Command | Purpose |
| --- | --- |
| `npm ci` | Restore packages from the lockfile |
| `npm test` | Run the Node tests |
| `npm run build` | Type-check the app and bundle the production client into dist |
| `npm start` | Preview the built site locally with the read-only portfolio API |
| `npm run dev` | Start the development site with Vite and the local editor |

Only one instance can run at a time. Stop the current server before switching modes. Restart after editing the API.

## Editing the content

- **Portrait** — put the chosen photo at `client/public/profile.jpg` and set `photo` to `'/profile.jpg'` in `client/src/content.ts`. If the photo setting is empty, the site uses the square GitHub avatar saved in `client/public/media/avatar.png`.
- **Prompts and answers** — edit `topics` in `client/src/main.tsx`. The introduction and Philippines clock are in `client/src/Introduction.tsx`.
- **Case studies** — edit `caseStudies` in `client/src/content.ts`. Optional fields are `repository` (a public URL), `video` (a web-playable file such as `'/media/fgs.mp4'`) and `gallery` (an array of objects with `src` and `alt`). Put approved public files in `client/public/media`. Keep client records and private student information out of published material.
- **Project previews** — each project uses a JPEG poster named after its portfolio key, such as `fgs.jpg` or `analista.jpg`. The 499 × 340 cards use a 998 × 680 `previewVideo`. The **Watch demo** button opens the full 1280 × 872 recording in the case study. Both exports run at 30 fps. If `previewVideo` is omitted, the card uses `video`. Visible cards loop silently. Visitors who prefer reduced motion see the poster and can start the demo in the case study.
- **Titles, short descriptions, technology lists and live website URLs** — use the [development editor](http://127.0.0.1:5173/editor.html). The two marked entries are shown on the portfolio. Other records, including the original starter project, stay local. Deleting a featured record from this editor removes it from the database and the connected portfolio.
- **Defaults** — `shared/featured.ts` supplies the initial records for the managed local MongoDB database and fallback content for a standalone static preview. Keep it synchronized if changing the published copy. Local database records are initialized once, preserving later edits.
- **Contact** — `email` and `github` in `client/src/content.ts`. The HTML also contains fallback contact information for visitors without JavaScript.

## Development environment

Use Node.js 24.13+ and MongoDB Community Server. The Windows launcher uses `%LOCALAPPDATA%\Programs\MongoDB\8.0.40\bin\mongod.exe` or `mongod` on PATH. Managed MongoDB listens on 127.0.0.1:27017 and uses the mern_portfolio database. Files live in **.local/data**. Back up this directory with MongoDB stopped before moving the project.

To change the HTTP port or MongoDB path, see `.env.example`. A custom MONGODB_URI disables managed startup, seeding and shutdown. The public API reads only project records with a portfolioKey of fgs or analista. A custom database without portfolio setup will use the default showcase.

The app and managed database listen on the local loopback interface. The editor has no login. Keep the development server local. The built preview excludes the editor page and disables /api/projects. [Health check](http://127.0.0.1:5173/api/health) and [portfolio data](http://127.0.0.1:5173/api/portfolio) are available in both modes.

## Credits

Inter and Geist Mono are self-hosted through Fontsource under the SIL Open Font License. Flags are from [Twemoji](https://github.com/twitter/twemoji) via country-flag-emoji-polyfill. The design follows [Eduardo Alba’s portfolio](https://eduardoalba.com/). The dotted world silhouette was generated from [Natural Earth](https://www.naturalearthdata.com/) 1:110m land data via [world-atlas](https://github.com/topojson/world-atlas). The FGS sign-in page and the Analista homepage preview are saved in `client/public/media`.
