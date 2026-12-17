import { lookup } from "node:dns/promises";
import https from "node:https";
import ip from "ipaddr.js";
import { load } from "cheerio";

type Endpoint = { provider: string; endpoint: string };
type Source = { url: string; title: string; text: string };
export type Trace = {
  stage: string;
  endpoint?: string;
  price?: number;
  ms?: number;
  urls?: string[];
  error?: string;
  cost?: number;
  id?: string;
};
async function request(path: string, body?: object) {
  const res = await fetch("https://api.monid.ai/v1/" + path, {
    method: body ? "POST" : "GET",
    body: body && JSON.stringify(body),
    headers: {
      Authorization: "Bearer " + process.env.MONID_API_KEY,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(18000),
    cache: "no-store",
  });
  if (!res.ok) throw Error("Monid HTTP " + res.status);
  return res.json();
}
export const discoverEndpoints = (query: string) =>
  request("discover", { query, limit: 12 });
export const inspectEndpoint = (provider: string, endpoint: string) =>
  request("inspect", { provider, endpoint });
export const runEndpoint = (
  provider: string,
  endpoint: string,
  input: object,
) => request("run", { provider, endpoint, input, maxCost: 0.006 });

async function direct(url: string, depth = 0): Promise<Source> {
  const u = new URL(url);
  if (
    depth > 3 ||
    u.protocol !== "https:" ||
    u.port ||
    u.username ||
    u.password
  )
    throw Error("Public HTTPS required");
  const { address, family } = await lookup(u.hostname, { family: 4 });
  if (ip.parse(address).range() !== "unicast") throw Error("Private host");
  return new Promise((resolve, reject) => {
    const req = https
      .get(
        u,
        {
          family,
          lookup: (_h, _o, cb) => cb(null, address, family),
          signal: AbortSignal.timeout(8000),
        },
        (res) => {
          if (res.headers.location) {
            res.resume();
            return resolve(
              direct(new URL(res.headers.location, u).href, depth + 1),
            );
          }
          if (res.statusCode !== 200) {
            res.resume();
            return reject(Error("Page unavailable"));
          }
          let html = "";
          res
            .setEncoding("utf8")
            .on("data", (chunk) => {
              html += chunk;
              if (html.length > 2500000) req.destroy(Error("Page too large"));
            })
            .on("error", reject)
            .on("end", () => {
              const $ = load(html);
              $("script,style,nav,footer,svg").remove();
              resolve({
                title: $("title").text(),
                url,
                text: $("body").text().replace(/\s+/g, " ").slice(0, 22000),
              });
            });
        },
      )
      .on("error", reject);
  });
}
export async function scout(
  query: string,
  url: string | undefined,
  emit: (t: Trace) => void,
) {
  const trace: Trace = { stage: "Discover" };
  const update = (stage: string) => emit({ ...trace, stage });
  let started = 0;
  try {
    if (!process.env.MONID_API_KEY) throw Error("No Monid key");
    update("Discover");
    const found = await discoverEndpoints(
      url ? "scrape url markdown" : "web search",
    );
    const item = found.results.find((e: Endpoint) =>
      url
        ? e.provider === "mrscraper" && e.endpoint === "/scrape/markdown"
        : e.provider === "search1api" && e.endpoint === "/search",
    );
    if (!item) throw Error("Provider missing from discovery");
    const provider = item.provider,
      endpoint =
        item.alternatives?.find((a: Endpoint) => a.endpoint === "/promo/search")
          ?.endpoint || item.endpoint;
    trace.endpoint = provider + endpoint;
    update("Inspect");
    const spec = await inspectEndpoint(provider, endpoint);
    trace.price = spec.price.amount.value;
    if (!spec.input.body.properties[url ? "url" : "query"])
      throw Error("Schema changed");
    const body = url ? { url } : { query, max_results: 8, crawl_results: 3 };
    started = Date.now();
    update("Run");
    let result = await runEndpoint(provider, endpoint, { body });
    trace.id = result.runId;
    while (result.status === "RUNNING" && Date.now() - started < 25000) {
      await new Promise((r) => setTimeout(r, 1200));
      result = await request("runs/" + encodeURIComponent(result.runId));
    }
    trace.ms = Date.now() - started;
    if (
      result.status !== "COMPLETED" ||
      result.providerResponse?.httpStatus >= 400 ||
      !result.output
    )
      throw Error(
        result.reason ||
          "Provider " + (result.providerResponse?.httpStatus || result.status),
      );
    trace.cost = result.cost?.value;
    const sources: Source[] = url
      ? [
          {
            url,
            title: new URL(url).hostname,
            text: result.output.markdown?.slice(0, 28000),
          },
        ]
      : result.output.results.map(
          (r: {
            link: string;
            title: string;
            snippet: string;
            content?: string;
          }) => ({
            url: r.link,
            title: r.title,
            text: [r.snippet, r.content].join(" ").slice(0, 7200),
          }),
        );
    if (!sources.length || !sources[0].text)
      throw Error("Empty provider response");
    trace.urls = sources.map((s) => s.url);
    update("Complete");
    return sources;
  } catch (e) {
    trace.error =
      e instanceof Error ? e.message.slice(0, 120) : "Monid unavailable";
    if (started) trace.ms = Date.now() - started;
    update("Unavailable");
    if (url)
      try {
        const page = await direct(url);
        trace.urls = [page.url];
        update("Direct fetch");
        return [page];
      } catch {
        update("Fetch failed");
        // The PICO demo page can reject direct HTTPS with 403. These notes
        // come from MrScraper run 01MA1W1YDWVTB1EGE71SZN4E34 on Dec 17.
        if (url === "https://pico-space-program.devpost.com/") {
          trace.urls = [url];
          update("Saved PICO · Dec 17, 2026");
          return [
            {
              url,
              title: "PICO Space Program",
              text: "Saved Dec 17 2026. Ends Feb 1 2027. $65,000 cash. Age 18+. US, Canada except Quebec, EU/EEA, UK, Switzerland, Turkey and selected European countries. UAE and India can join teams with eligible representatives but only eligible members get prizes. Confirm country list in rules. GitHub sign-in at https://app.picospaceprogram.com/ then add project and earn badges. Claude, Tripo and Visko credits sent Fridays, not instant. Build an Android or Unity app for the PICO emulator. Include repo, installable APK and short video.",
            },
          ];
        }
      }
    return [];
  }
}
