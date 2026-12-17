import { library } from "./src/lib/library";
import { writeFileSync } from "node:fs";
const openuiPromptOptions = {
  additionalRules: [
    "Return raw OpenUI Lang only. No markdown or prose. Use only the requested screen.",
  ],
};
writeFileSync(
  "src/lib/generated.json",
  JSON.stringify({
    prompt: library.prompt(openuiPromptOptions),
    schema: library.toJSONSchema(),
  }),
);
