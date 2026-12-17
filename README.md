# HackScout

Find hackathons, spot eligibility traps and turn a promising event into a 90-minute build plan.

**Burn The Chat · OpenUI Buildathon** — Application Track · Best Use of Monid

## How it works

```text
Prompt / URL
     |
     v
Monid discover -> inspect -> run -> source text + live trace
     |                                  |
     v                                  v
OpenUI Gateway                     endpoint, price, latency, links
     |
     v
OpenUI Lang 1.0 stream -> Renderer -> Mission Board / Audit / Sprint
     ^                                     |
     +--- fresh Monid request on action <--+
```

## Run locally

Use Node 22.12+ and npm. From the hackscout directory on a fresh checkout, run the following three steps.

1. `npm ci`
2. `cp .env.local.example .env.local && npm run generate:apiKey -- --file .env.local` — approve the Thesys sign-in and add your [Monid API key](https://app.monid.ai/access/api-keys) as MONID_API_KEY in .env.local. Skip this step if already configured.
3. `npm run dev -- --port 3147` — open http://127.0.0.1:3147.

Gateway accepts OPENUI_API_KEY or the CLI's THESYS_API_KEY. To switch, clear both and set NEBIUS_API_KEY or OPENAI_API_KEY, OPENAI_BASE_URL and SCOUT_MODEL. Use a chat-completions model with streaming. Keys stay server-side. The dev server binds to loopback.

## Try it

- The opening board is a saved Dec 17, 2026 discovery. Select a chip to run live. Expand Monid for the endpoint, base price, elapsed provider time and source URLs.
- Select **Audit PICO Space Program**. Check who can receive cash, who can join a team and which credits require badges. Select **Build 90-Min Sprint Plan** and tick off a task. **Compare Alternatives** reruns the previous discovery.
- Switch between cards and the table. Filters and checklist state stay local. Matching discovery links also use six dated MrScraper checks in the saved snapshot to distinguish actual cash from the advertised value of credits. The trace lists matching checks. Eligibility assumes an adult in either UAE or India unless the query specifies otherwise. A match is provisional. The model assesses eligibility, verdicts, amounts and conditions. React counts matches, sums reported USD amounts and counts events with an instant perk. Unknown eligibility is excluded. Verify claims against official rules before committing time.

## Implementation and limits

The single POST handler at src/app/api/scout/route.ts streams newline-delimited trace and model events. The generate script runs library.prompt(openuiPromptOptions) on the server side before dev/build. The browser uses the same component library. No persistence or account setup inside the app.

Monid discovery and inspection precede each run. Search1API search may bill separately for up to three crawled pages. MrScraper handles URL audits. The requested /v1/discover endpoint is deprecated by Monid but was working during testing. A $0.006 maxCost caps the estimate per run. URLs and prompts go to external providers, so use public data only.

If Monid fails, audits attempt a direct public HTTPS fetch. If Devpost also blocks direct access to the PICO preset, it uses a clearly labeled Dec 17 page summary. Discovery reports failure rather than silently replaying the snapshot. If the model fails, a labeled source-only screen replaces it. Search indexes may be stale and a missing perk is not proof none exists. A sprint is a prototype plan, never a guarantee of submission or prize eligibility.

## Checks

Run `npm run build`, `npm run typecheck` and `npm run lint`. With Chrome installed and the dev server running, `node smoke.mjs live` exercises real paid provider calls. Screenshots go to /tmp.

MIT

## Recording plan · 60 seconds

| Time | Shot |
| --- | --- |
| 00–06 | Start on the saved board. Ask “How much of a hackathon prize pool is actually cash?” |
| 06–12 | Select Free Perks Only. Show ForgeHacks and its kickoff credits, then clear the filter. |
| 12–23 | Click Audit PICO Space Program. Expand Monid to show discovery, inspection, the quoted price, run latency and URL. |
| 23–35 | Close the trace. Show the OpenUI audit filling in and the UAE/India cash restriction. |
| 35–51 | Click Build 90-Min Sprint Plan inside the audit. Show the second live run and streamed timeline. |
| 51–60 | Check off a task, point to the claim link and finish on Compare Alternatives. |

Actual response times vary. Trim waiting time in the recording if needed. Keep live traces visible and preserve the saved-data labels.
