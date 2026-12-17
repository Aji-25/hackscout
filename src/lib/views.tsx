import { useState } from "react";
import { useTriggerAction } from "@openuidev/react-lang";
import { Button } from "@openuidev/react-ui";
import {
  ArrowUpRight,
  CalendarDays,
  Globe2,
  Gift,
  ShieldCheck,
  Trophy,
  Layers3,
  LayoutGrid,
  List,
  TriangleAlert,
  ScanSearch,
  Zap,
  Orbit,
  Hexagon,
  Boxes,
  Waypoints,
  Command,
  Aperture,
} from "lucide-react";
import type { Mission, Audit, Plan } from "./library";
import { safe } from "./shared";

const money = (n: number) =>
  n >= 0 ? "$" + n.toLocaleString("en-US") : "Unverified";
function Link({ url, children }: { url: string; children: React.ReactNode }) {
  return (
    <a href={safe(url)} target="_blank" rel="noreferrer">
      {children} <ArrowUpRight size={14} />
    </a>
  );
}
function Actions({
  url,
  audit = false,
  plan = false,
}: {
  url: string;
  audit?: boolean;
  plan?: boolean;
}) {
  const fire = useTriggerAction();
  function go(type: string) {
    void fire(type, undefined, {
      steps: [{ type: "custom_action", name: type, params: { url } }],
    });
  }
  return (
    <div className="actions">
      <Button
        variant="secondary"
        disabled={!audit && !safe(url)}
        onClick={() => go(audit ? "Compare" : "Inspect")}
      >
        {audit ? <Layers3 /> : <ScanSearch />}
        {audit ? "Compare Alternatives" : "Inspect Perks & Traps"}
      </Button>
      {!plan && (
        <Button
          variant="secondary"
          disabled={!safe(url)}
          onClick={() => go("Build")}
        >
          <Zap />
          Build 90-Min Sprint Plan
        </Button>
      )}
    </div>
  );
}
function Badge({ v }: { v: string }) {
  return (
    <span
      className={
        "badge " +
        (v === "Fast Sprint"
          ? "blue"
          : v === "Serious Target"
            ? "mint"
            : v === "Skip"
              ? "rose"
              : "violet")
      }
    >
      <i />
      {v}
    </span>
  );
}
export function BoardView({ events }: { events: Mission[] }) {
  const [filter, set] = useState(0),
    [table, toggle] = useState(false);
  const all = (Array.isArray(events) ? events : []).filter(
    (x) => x?.name && safe(x.url),
  );
  const shown = all.filter(
    (x) => [true, !!x.instant, x.global, x.verdict === "Fast Sprint"][filter],
  );
  const stats = [
    ["Hackathons found", all.length, Layers3, "blue"],
    [
      "Eligible matches",
      all.filter((x) => x.eligible && x.verdict !== "Skip").length,
      ShieldCheck,
      "mint",
    ],
    [
      "Total cash pool",
      all.some((x) => x.cashUSD >= 0)
        ? money(
            all.reduce((n, x) => n + Math.max(0, Number(x.cashUSD) || 0), 0),
          )
        : "Unverified",
      Trophy,
      "gold",
    ],
    ["Instant free perks", all.filter((x) => x.instant).length, Gift, "violet"],
  ] as const;
  return (
    <>
      <div className="stats">
        {stats.map(([label, value, Icon, c]) => (
          <div key={label}>
            <span className={"square " + c}>
              <Icon />
            </span>
            <div>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>
      <div className="toolbar">
        <div>
          {["All", "Free Perks Only", "Global Eligible", "Fast Sprint"].map(
            (label, i) => (
              <button
                key={label}
                aria-pressed={filter === i}
                onClick={() => set(i)}
              >
                {label}
                {!i && <b>{all.length}</b>}
              </button>
            ),
          )}
        </div>
        <div className="switch">
          {[LayoutGrid, List].map((Icon, i) => (
            <button
              key={i}
              title={i ? "Comparison table" : "Opportunity cards"}
              aria-pressed={!!i === table}
              onClick={() => toggle(!!i)}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      {!shown.length && (
        <p className="empty">
          {filter
            ? "No matches for this filter. Try All."
            : "No verified events yet."}
        </p>
      )}
      {table ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Opportunity",
                  "Deadline",
                  "Verdict",
                  "Eligibility",
                  "Instant perks",
                  "Cash",
                  "Actions",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((x, i) => (
                <tr key={i}>
                  <td>
                    <Link url={x.url}>{x.name}</Link>
                  </td>
                  <td>{x.deadline}</td>
                  <td>
                    <Badge v={x.verdict} />
                  </td>
                  <td>{x.eligibility}</td>
                  <td>{x.instant || "Unverified"}</td>
                  <td>{money(x.cashUSD)}</td>
                  <td>
                    <Actions url={x.url} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid">
          {shown.map((x, i) => {
            const n = all.indexOf(x) % 6,
              Icon = [Orbit, Boxes, Waypoints, Hexagon, Command, Aperture][n];
            return (
              <article key={i}>
                <div className="row">
                  <span
                    className={
                      "logo " +
                      ["violet", "blue", "gold", "mint", "rose", "blue"][n]
                    }
                  >
                    <Icon />
                  </span>
                  <Badge v={x.verdict} />
                </div>
                <h2>
                  <Link url={x.url}>{x.name}</Link>
                </h2>
                <div className="meta">
                  <CalendarDays />
                  {x.deadline || "Check deadline"}
                  <span />
                  <Trophy />
                  {money(x.cashUSD)}
                </div>
                <div className="facts">
                  <div
                    className={
                      x.global && !/student|restrict|exclu/i.test(x.eligibility)
                        ? ""
                        : "warn"
                    }
                  >
                    <Globe2 />
                    {x.eligibility || "Check eligibility"}
                  </div>
                  <div className={x.instant ? "good" : ""}>
                    <Gift />
                    {x.instant || "No confirmed instant perks"}
                  </div>
                </div>
                <Actions url={x.url} />
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
export function AuditView(x: Audit) {
  return (
    <article className="detail">
      <div className="row">
        <h2>
          <Link url={x.url}>{x.name}</Link>
        </h2>
        <Badge v={x.verdict} />
      </div>
      <div className="meta">
        <CalendarDays />
        {x.deadline}
        <span />
        <Trophy />
        {money(x.cashUSD)}
      </div>
      <div className="warning">
        <TriangleAlert />
        <div>
          {x.eligibility} {x.warning}
        </div>
      </div>
      <div className="split">
        <section>
          <h3>
            <Gift />
            Instant free perks · No win needed
          </h3>
          <p>{x.instant || "No unconditional perk confirmed."}</p>
          <h4>Redemption & conditions</h4>
          <p>{x.steps}</p>
          {safe(x.claimUrl) && <Link url={x.claimUrl}>Open claim page</Link>}
        </section>
        <section>
          <h3>
            <Trophy />
            Submission & win prizes
          </h3>
          <p>{x.prizes}</p>
          <Link url={x.url}>Verify official rules</Link>
        </section>
      </div>
      <Actions url={x.url} audit />
    </article>
  );
}
export function PlanView(x: Plan) {
  const [checked, set] = useState<number[]>([]);
  return (
    <article className="detail">
      <h2>
        <Link url={x.url}>{x.name}</Link>
      </h2>
      <div className="split">
        <section>
          {[x.setup, x.build, x.submit].map((t, i) => (
            <div key={i}>
              <h4>
                {
                  [
                    "00–15 MIN  /  SETUP",
                    "15–70 MIN  /  BUILD",
                    "70–90 MIN  /  RECORD & SUBMIT",
                  ][i]
                }
              </h4>
              <p>{t}</p>
            </div>
          ))}
        </section>
        <section>
          <h3>Submission checklist</h3>
          {Array.isArray(x.tasks) &&
            x.tasks.map((t, i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={checked.includes(i)}
                  onChange={(e) =>
                    set(
                      e.target.checked
                        ? [...checked, i]
                        : checked.filter((n) => n !== i),
                    )
                  }
                />
                {t}
              </label>
            ))}
          <p>{x.claim}</p>
          <Link url={safe(x.claimUrl) || x.url}>Check perk terms</Link>
        </section>
      </div>
      <Actions url={x.url} audit plan />
    </article>
  );
}
