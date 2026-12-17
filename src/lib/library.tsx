import {
  createLibrary,
  defineComponent,
  defineAction,
} from "@openuidev/react-lang";
import { z } from "zod";
import { BoardView, AuditView, PlanView } from "./views";
const s = z.string();
const fields = {
  name: s,
  url: s,
  deadline: s,
  cashUSD: z.number(),
  eligibility: s,
  global: z.boolean(),
  eligible: z.boolean(),
  instant: s,
  verdict: z.enum([
    "Claim Perks Only",
    "Fast Sprint",
    "Serious Target",
    "Skip",
  ]),
};
const mission = z.object(fields);
export type Mission = z.infer<typeof mission>;
const audit = mission.extend({ warning: s, steps: s, prizes: s, claimUrl: s });
const plan = z.object({
  name: s,
  url: s,
  setup: s,
  build: s,
  submit: s,
  tasks: z.array(s),
  claim: s,
  claimUrl: s,
});
export type Audit = z.infer<typeof audit>;
export type Plan = z.infer<typeof plan>;
const Mission = defineComponent({
  name: "Mission",
  description:
    "Verified event. cashUSD -1 if unknown, 0 for confirmed noncash. instant empty string unless explicitly available to all registrants without winning or submitting. Include release date. global and eligible false when uncertain.",
  props: mission,
  component: () => null,
});
const Board = defineComponent({
  name: "Board",
  description: "Discovery results",
  props: z.object({ events: z.array(Mission.ref) }),
  component: ({ props }) => (
    <BoardView events={props.events?.map((e) => e?.props) ?? []} />
  ),
});
const Review = defineComponent({
  name: "Audit",
  description:
    "Eligibility and reward audit. Include conditions, codes and steps. Empty claimUrl if unknown.",
  props: audit,
  component: ({ props }) => <AuditView {...props} />,
});
const Sprint = defineComponent({
  name: "Sprint",
  description:
    "Specific prototype and submission plan, four short checklist tasks and perk redemption.",
  props: plan,
  component: ({ props }) => <PlanView {...props} />,
});
const Screen = defineComponent({
  name: "Screen",
  description: "Exactly one screen",
  props: z.object({ content: z.union([Board.ref, Review.ref, Sprint.ref]) }),
  component: ({ props, renderNode }) => <>{renderNode(props.content)}</>,
});
const actions = ["Inspect", "Build", "Compare"].map((name) =>
  defineAction({
    name,
    description: name + " this event",
    params: z.object({ url: s }),
  }),
);
export const library = createLibrary({
  root: "Screen",
  components: [Screen, Board, Mission, Review, Sprint],
  actions,
});
