"use client";
import { useState, useRef } from "react";
import { Renderer } from "@openuidev/react-lang";
import { ThemeProvider } from "@openuidev/react-ui";
import {
  Radar,
  Activity,
  ChevronDown,
  Search,
  ArrowRight,
  Globe,
  Link2,
  Gift,
  LoaderCircle,
  ArrowUpRight,
  History,
} from "lucide-react";
import { library } from "@/lib/library";
import { presets, safe } from "@/lib/shared";
import snapshot from "@/lib/snapshot.json";
import type { Trace } from "@/lib/monid";

export default function Page() {
  const [query, setQuery] = useState(""),
    [program, setProgram] = useState(snapshot.program),
    [busy, setBusy] = useState(false),
    [notice, message] = useState(""),
    [open, expand] = useState(false),
    [mode, setMode] = useState("Board"),
    [model, setModel] = useState(""),
    [saved, setSaved] = useState(true);
  const [trace, setTrace] = useState<Trace>(snapshot.trace);
  const [checks, setChecks] = useState(snapshot.checks);
  const last = useRef(presets[0]),
    serial = useRef(0),
    abort = useRef<AbortController | null>(null);
  async function run(q: string, action = "") {
    if (!q.trim()) return;
    const id = ++serial.current;
    abort.current?.abort();
    abort.current = new AbortController();
    const next =
      action === "Build" ? "Sprint" : /https?:\/\//.test(q) ? "Audit" : "Board";
    if (next === "Board") last.current = q;
    setQuery(q);
    setMode(next);
    setBusy(true);
    setProgram("");
    message("");
    setSaved(false);
    setTrace({ stage: "Discover" });
    setModel("");
    setChecks([]);
    try {
      const r = await fetch("/api/scout", {
        method: "POST",
        body: JSON.stringify({ query: q, mode: action }),
        signal: abort.current.signal,
        headers: { "Content-Type": "application/json" },
      });
      if (!r.ok || !r.body) throw Error();
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let tail = "";
      while (true) {
        const { done, value } = await reader.read();
        if (id !== serial.current || done) break;
        const rows = (tail + value).split("\n");
        tail = rows.pop() || "";
        for (const line of rows) {
          const evt = JSON.parse(line);
          if (evt.trace) setTrace(evt.trace);
          if (evt.token) setProgram((p) => p + evt.token);
          if (evt.checks) setChecks(evt.checks);
          if (evt.model) setModel(evt.model);
          if (evt.fallback) setProgram(evt.fallback);
          if (evt.notice || evt.error) message(evt.notice || evt.error);
        }
      }
    } catch {
      if (id === serial.current)
        message("Connection interrupted. Run the search again.");
    } finally {
      if (id === serial.current) setBusy(false);
    }
  }
  const title =
    mode === "Board"
      ? "Mission Board"
      : mode === "Audit"
        ? "Perk & eligibility audit"
        : "90-minute sprint plan";
  return (
    <ThemeProvider mode="dark">
      <div className="app">
        <header>
          <div className="wrap row">
            <div className="brand">
              <Radar />
              HackScout
            </div>
            <div className="tracer">
              <button
                className="pill"
                aria-expanded={open}
                onClick={() => expand(!open)}
              >
                <Activity />
                Monid <span />
                {saved
                  ? "Saved trace"
                  : trace.error
                    ? trace.stage
                    : trace.stage === "Complete"
                      ? "Run · " + trace.ms + " ms"
                      : trace.stage}
                {!saved && trace.price && " · $" + trace.price}
                <ChevronDown />
              </button>
              {open && (
                <aside>
                  <div className="row">
                    <b>Monid execution</b>
                    <small>{saved ? "Saved run" : trace.stage}</small>
                  </div>
                  <p>01　Discover　{trace.endpoint || "—"}</p>
                  <p>
                    02　Inspect　
                    {trace.price ? "$" + trace.price + " base" : "—"}
                  </p>
                  <p>
                    03　Run　{trace.ms ? trace.ms + " ms" : "—"}{" "}
                    {trace.cost != null && " · $" + trace.cost}
                  </p>
                  {trace.id && <small>{trace.id}</small>}
                  {trace.error && <p className="warn">{trace.error}</p>}
                  {model && <p>OpenUI Lang · {model}</p>}
                  {!!trace.urls?.length && <h4>Sources</h4>}
                  {trace.urls?.map((url, i) => (
                    <a
                      key={i}
                      target="_blank"
                      rel="noreferrer"
                      href={safe(url)}
                    >
                      {url}
                      <ArrowUpRight />
                    </a>
                  ))}
                  {checks.length > 0 && (
                    <>
                      <h4>Event checks · Dec 17, 2026</h4>
                      {checks.map((c) => (
                        <a
                          key={c.url}
                          href={c.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {new URL(c.url).hostname} · ${c.cashUSD} cash
                        </a>
                      ))}
                    </>
                  )}
                </aside>
              )}
            </div>
          </div>
        </header>
        <main className="wrap">
          <div className="hero">
            <div className="radar" aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="eyebrow">
              <i /> OPPORTUNITY SCOUT
            </div>
            <h1>{title}</h1>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(query);
              }}
            >
              <Search />
              <input
                aria-label="Search opportunities"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hackathons, find free perks, or paste an event URL…"
              />
              <button disabled={!query.trim()}>
                {busy ? <LoaderCircle className="spin" /> : "Scout"}
                <ArrowRight />
              </button>
            </form>
            <div className="chips">
              {presets.map((q, i) => {
                const Icon = [Globe, Link2, Gift][i];
                return (
                  <button
                    key={q}
                    title={q}
                    aria-label={q}
                    onClick={() => run(q)}
                  >
                    <Icon />
                    {
                      [
                        "UAE / India AI hackathons",
                        "Audit PICO Space Program",
                        "Free developer credits · Dec 2026",
                      ][i]
                    }
                  </button>
                );
              })}
            </div>
          </div>
          <div className="status">
            {saved ? (
              <>
                <History />
                Saved discovery · Dec 17, 2026
              </>
            ) : busy ? (
              <>
                <LoaderCircle className="spin" />
                {model ? "Streaming OpenUI Lang" : "Monid · " + trace.stage}
              </>
            ) : (
              notice || (
                <>
                  <Activity />
                  {trace.stage === "Complete"
                    ? checks.length
                      ? "Live Monid + Dec 17 event checks"
                      : "Live Monid results"
                    : trace.stage}{" "}
                  · OpenUI Lang
                </>
              )
            )}
            <span>Verify eligibility and prizes at source</span>
          </div>
          {program ? (
            <Renderer
              library={library}
              response={program}
              isStreaming={busy}
              onError={(errors) =>
                errors.length && console.warn("OpenUI parser", errors)
              }
              onAction={(e) => {
                const url = String(e.params?.url || "");
                if (e.type === "Compare") void run(last.current);
                else if (safe(url)) void run(url, e.type);
              }}
            />
          ) : busy ? (
            <div className="skeleton">
              <div />
              <div />
              <div />
            </div>
          ) : null}
        </main>
      </div>
    </ThemeProvider>
  );
}
