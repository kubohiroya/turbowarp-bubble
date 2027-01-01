import {
  createFixedInputOwnerEditors,
  parseFixedNumberInput,
  registerFixedInputDefinitions,
} from "@kubohiroya/turbowarp-extension-data-editor";
import type { FixedInputEditorOptions } from "@kubohiroya/turbowarp-extension-data-editor";
import schemas from "../schemas/block-editor-fixed-inputs.schema.json" with { type: "json" };
import { extensionConfig } from "./config.js";

/** New input only: never run this strict lexical policy over unmodified raw fields. */
export function fixedNumber(value: unknown): number {
  const parsed = parseFixedNumberInput(value);
  if (parsed.kind !== "valid") throw new TypeError("Invalid fixed number.");
  return parsed.value;
}

function normalizeChoice(
  opcode: string,
  argument: string,
  value: string,
): string {
  const trimmed = value.trim();
  if (["VISUAL_STYLE", "UNIT", "LAYOUT"].includes(argument))
    return trimmed.toUpperCase();
  if (["TRIGGER", "SHOW", "MODE", "PLACEMENT"].includes(argument)) {
    const lowered = trimmed.toLowerCase();
    return opcode === "setPortraitLayout"
      ? lowered.replaceAll("_", "-")
      : lowered;
  }
  return trimmed;
}

const editors = createFixedInputOwnerEditors({
  extensionId: extensionConfig.id,
  repository: "turbowarp-bubble",
  schemas,
  projectChoice: normalizeChoice,
});

/** TIMEOUT applies only to the triggers that use it. */
const closePolicy: Partial<FixedInputEditorOptions> = {
  readOnlyArguments: ["CONDITION"],
  dependencies: [{ selector: "TRIGGER", dependents: ["TIMEOUT"] }],
  branchPolicies: [
    {
      selector: "TRIGGER",
      normalize: { trim: true, lowercase: true },
      cases: [
        {
          values: ["condition"],
          activeDependents: [],
          requireOnSelectorChange: [
            {
              argument: "CONDITION",
              rule: "nonempty-string" as const,
            },
          ],
        },
        { values: ["timeout"], activeDependents: ["TIMEOUT"] },
        {
          values: ["condition-or-timeout"],
          activeDependents: ["TIMEOUT"],
          requireOnSelectorChange: [
            {
              argument: "CONDITION",
              rule: "nonempty-string" as const,
            },
          ],
        },
      ],
    },
  ],
};

export const fixedInputEditorOptions = (): readonly FixedInputEditorOptions[] =>
  editors
    .options()
    .map((options) =>
      options.opcodes[0] === `${extensionConfig.id}_defineBubbleClosePolicy`
        ? { ...options, ...closePolicy }
        : options,
    );

/** Optional GUI capability; ordinary runtime/composition consumers do not load the editor. */
export const registerFixedInputEditors = (scratch: unknown, runtime: unknown) =>
  registerFixedInputDefinitions(scratch, runtime, fixedInputEditorOptions());
