# Tea Signal 
[![Live Demo](https://img.shields.io/badge/Live_Demo-Tea_Signal-126453?style=for-the-badge&logo=vercel&logoColor=white)](https://tea-signal.vercel.app/)

Tea Signal helps tea shops in Thailand track competitors’ promotions, prices and store openings. It turns news and research into a brief with source links, threat scores and experiments a shop can try.

## Run a scan

1. Choose a date range ending today or earlier, using Bangkok time.
2. Select one or more competitors. For example, compare Mixue and ChaTraMue over the last month.
3. Select **Analyze market**. The examples shown before the first scan illustrate the format.
4. Open the cited sources behind a signal. Check the publication date, location and offer details before acting on it.
5. Review the suggested tests and select **Download brief** to save a text report.

## Screenshots

![Tea Signal dashboard and scan controls](docs/screenshots/tea-desktop.png)

<details><summary>Mobile view</summary>

<img src="docs/screenshots/tea-mobile.png" width="390" alt="Tea Signal on a phone">

</details>

## How it works

The [dashboard](app/page.tsx) sends dates and brand names to [POST /api/analyze](app/api/analyze/route.ts). The server validates the dates, queries Google News and OpenAlex, removes duplicate records and assigns each source an ID.

| Stage | What happens |
| --- | --- |
| Triage | Gemini filters unrelated coverage and groups signals by brand or market. |
| Analysis | The model scores competitive pressure on a 0–5 scale and summarizes the evidence. |
| Strategy | The model proposes experiments with an owner, timeline and success metric. |
| Audit | The server checks brand names and citation IDs against the collected data and reports dropped items. |

A valid citation ID means the source was collected. Review the source to confirm that it supports the claim. Coverage depends on the available feeds. If Gemini is unavailable or its quota is exhausted, the app can still display collected evidence without AI scores.

## Local setup

Use Node.js 22.13 or later and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL printed in the terminal. For AI analysis, add `GEMINI_API_KEY` to an untracked `.env.local` file and restart the server. Keep the key on the server. Without a key, scans use evidence-only mode.

Run `npm test` to build with vinext and test the rendered page, input validation and quota fallback. Run `npx tsc --noEmit` to check types.

## Vercel

The [Vercel configuration](vercel.json) uses Next.js and runs `next build`. Configure the optional Gemini key in the project's environment settings before deploying. From a linked checkout, run `vercel deploy --prod`.

## Refresh the screenshots

With Playwright and Chromium installed, run `node scripts/capture-readme.mjs https://your-deployment.vercel.app`. The script checks the page title and artwork before capturing desktop and mobile views and inserting them above.
