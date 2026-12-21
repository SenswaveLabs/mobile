# Automation Triggers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Match the automation contract of backend PR 276 (triggers, no condition connector) and give triggers, conditions and results their own tabs in the create and details screens.

**Architecture:** The contract change lands first in types, validators and the session provider. `AutomationForm` then becomes a thin shell that owns the tab and field state and renders one of four panes. A new `automation/triggers/add` route follows the existing condition route. Saved-child removal lives in the details route and reuses its write lock.

**Tech Stack:** React Native, Expo Router, TypeScript, `node:test` with `tests/unit/nativeComponentHarness.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-21-automation-triggers-design.md`

## Global Constraints

- Never call `fetch`; use `useHttpClient()`.
- Colors come from `useTheme().current.colors`; no new colors, shadows or cards.
- Touch targets are at least 48 dp. Errors are inline with a local owner; no toasts.
- App components use `FC` with interface props.
- Limits, mirrored from the backend: 1–7 triggers with no repeated operation, 0–7 conditions, 1–7 results.
- Owners and managers manage every part of an automation. Only owners delete the automation.
- Copy, exact:
  - `Runs when any of these values changes.`
  - `No triggers yet.`
  - `This automation has no trigger, so it never runs. Add a trigger.`
  - `All conditions must match.`
  - `No conditions. This automation runs every time a trigger changes.`
  - `Add another trigger before you remove this one.` / `Add another result before you remove this one.`
  - `This automation already has a trigger on this operation.`
  - `Couldn't add this trigger. Try again.`
  - `Add at least one trigger.` / `Use no more than seven triggers.`
  - `Has not run yet` / `Last run <local date and time>`
  - `Unsupported trigger`
  - `No trigger` (list tile)
- Before every commit: `pnpm typecheck`, `pnpm lint`, `pnpm test:poc`, `node --test tests/unit/automation*.test.mjs`.
- Commit titles start with `feat:`, `fix:` or `chore:`.

## File structure

| File | Responsibility |
| --- | --- |
| `src/types/AutomationsTypes.tsx` | Contract types; trigger types added, connector removed. |
| `src/utils/automationRules.ts` (new) | Pure helpers: `isAutomationTrigger`, `isLastTriggered`, `triggerTitle`, `ruleSummary`, `lastRunText`, limits. |
| `src/contexts/custom/AutomationProvider.tsx` | Session with triggers; manager access; saved-child removal mirror. |
| `src/contexts/custom/AutomationListProvider.tsx` | List validator without connector, with triggers. |
| `src/components/automations/AutomationForm.tsx` | Tab, field state, validation, submit. |
| `src/components/automations/AutomationOverviewPane.tsx` (new) | Rule summary, last run, name, icon, state. |
| `src/components/automations/triggers/AutomationTriggers.tsx` (new) | Trigger list section. |
| `src/components/automations/triggers/AutomationTriggerItem.tsx` (new) | One trigger row. |
| `src/components/automations/triggers/AutomationTriggerForm.tsx` (new) | Device and operation selection for a new trigger. |
| `src/app/(app)/automation/triggers/add.tsx` (new) | Add-trigger route. |
| `src/app/(app)/automation/details.tsx` | Validator, manager permissions, saved-child removal. |
| `src/app/(app)/automation/add.tsx` | `POST` body with triggers. |
| `src/components/automations/AutomationTile.tsx`, `AutomationList.tsx` | "No trigger" state. |

---

### Task 1: Contract types, rule helpers and validators

**Files:**
- Modify: `src/types/AutomationsTypes.tsx`
- Create: `src/utils/automationRules.ts`
- Modify: `src/contexts/custom/AutomationListProvider.tsx:76-95`
- Modify: `src/app/(app)/automation/details.tsx:75-90` (validator only)
- Test: `tests/unit/automationRules.test.mjs` (new), `tests/unit/automationList.test.mjs`

**Interfaces — produces:**

```ts
// AutomationsTypes.tsx
export type TriggerType = "Operation";
export type AutomationTriggerDto = {
    id?: string;
    /** "Operation" today; other values are kept and shown as unsupported. */
    type: string;
    operationId: string;
    operationName: string;
    configuration?: Record<string, unknown>;
};
export interface AutomationTriggerDraft {
    type: TriggerType;
    operationId: string;
    operationName: string;
}
export interface AutomationTriggerInput {
    type: TriggerType;
    operationId: string;
    configuration: Record<string, never>;
}
// AutomationDto: + triggers?: AutomationTriggerDto[]; + lastTriggeredAtUtc?: string | null; - conditionConnector
// AutomationFormValues: { name; icon; isEnabled }
// CreateAutomationRequest: + triggers: AutomationTriggerInput[]; - conditionConnector
// PatchAutomationRequest: Partial<Pick<AutomationFormValues, "name" | "icon">>
// AutomationSession: + triggers: AutomationTriggerDto[]
// ConditionConnector: deleted

// automationRules.ts
export const AUTOMATION_CHILD_LIMIT = 7;
export type AutomationChildKind = "trigger" | "condition" | "result";
export const isAutomationTrigger: (value: unknown) => boolean;
export const isLastTriggered: (value: unknown) => boolean; // undefined | null | parseable date string
export const triggerTitle: (trigger: AutomationTriggerDto) => string; // name, or "Unsupported trigger"
export const lastRunText: (value: string | null | undefined, locale?: string) => string;
export const ruleSummary: (session: Pick<AutomationSession, "triggers" | "conditions" | "results">) =>
    { when: string; if: string; then: string };
```

`ruleSummary` text: `when` is the trigger titles joined with ` or ` followed by ` changes` (one or two triggers), `N triggers, any change` for three or more, `No trigger yet` for none. `if` is `No conditions, always runs`, `1 condition must match` or `N conditions, all must match`. `then` is the result operation name for one result, `N results` for more, `No result yet` for none.

- [ ] Step 1: Write `automationRules.test.mjs` covering each helper: a valid trigger, a trigger with an unknown type (valid), a trigger without `operationId` (invalid), `isLastTriggered` for `undefined`, `null`, an ISO string and `"x"`, `lastRunText(null)` equal to `Has not run yet`, and every branch of `ruleSummary`.
- [ ] Step 2: Run `node --test tests/unit/automationRules.test.mjs`; expect failure because the module does not exist.
- [ ] Step 3: Write `automationRules.ts` and change the types.
- [ ] Step 4: In both validators remove the connector check and add `(item.triggers === undefined || (Array.isArray(item.triggers) && item.triggers.every(isAutomationTrigger))) && isLastTriggered(item.lastTriggeredAtUtc)`.
- [ ] Step 5: In `automationList.test.mjs` remove `conditionConnector` from fixtures and add a case that a list item with a malformed trigger is rejected and one without `triggers` is accepted.
- [ ] Step 6: Run the two test files; expect pass. `pnpm typecheck` still fails in the form and routes until Task 3; that is expected and the commit waits for Task 3.

### Task 2: Session state

**Files:**
- Modify: `src/contexts/custom/AutomationProvider.tsx`
- Test: `tests/unit/automationState.test.mjs`

**Interfaces — produces:**

```ts
appendTrigger(token: string, value: AutomationTriggerDraft): boolean;       // false on repeated operationId; false at 7 in a draft
removeDraftTrigger(token: string, index: number): boolean;                  // drafts only
removeSavedChild(token: string, kind: AutomationChildKind, id: string): boolean; // saved automations only
```

`beginSession` copies `automation.triggers`. For a saved automation, `appendTrigger`, `appendCondition` and `appendResult` allow `isOwner === true || canManage === true`.

- [ ] Step 1: Add tests: a trigger is appended; a repeated operation is refused; the eighth draft trigger is refused; a manager appends a condition, a result and a trigger to a saved automation; a viewer cannot; `removeSavedChild` removes by `id` and refuses in a draft session; `beginSession` exposes the saved triggers.
- [ ] Step 2: Run `node --test tests/unit/automationState.test.mjs`; expect the new tests to fail.
- [ ] Step 3: Implement.
- [ ] Step 4: Run again; expect pass.

### Task 3: Tabbed form

**Files:**
- Modify: `src/components/automations/AutomationForm.tsx`
- Create: `src/components/automations/AutomationOverviewPane.tsx`
- Create: `src/components/automations/triggers/AutomationTriggers.tsx`, `AutomationTriggerItem.tsx`
- Modify: `src/components/automations/conditions/AutomationConditions.tsx`, `AutomationConditionItem.tsx`
- Modify: `src/components/automations/results/AutomationResults.tsx`, `AutomationResultItem.tsx`
- Modify: `src/app/(app)/automation/add.tsx`, `src/app/(app)/automation/details.tsx` (compile against the new values only)
- Test: `tests/unit/automationCreate.test.mjs`, `tests/unit/automationDetails.test.mjs`

**Interfaces — produces:**

```ts
export type AutomationTab = "overview" | "triggers" | "conditions" | "results";

// AutomationForm props: as today, minus the connector, plus
lastTriggeredAtUtc?: string | null;
notice?: ReactNode; // rendered above the tab bar
onRemoveSavedChild?: (kind: AutomationChildKind, id: string) => void;

// Child sections (AutomationTriggers / AutomationConditions / AutomationResults) share:
{ items; sessionToken; automationId?; mode; canAdd; disabled; onRemoveSaved?: (id: string) => void }
```

Behavior:

- The tab bar has `Overview`, `Triggers`, `Conditions`, `Results`, in both modes, with `accessibilityLabel="Automation sections"`. After a failed create attempt, the label of each invalid tab ends with ` •` and its `accessibilityLabel` is `<Label>, needs attention`. `TabBarItem` gains an optional `accessibilityLabel` that the tab `Pressable` uses.
- Create: the action is `Next` on the first three tabs and `Create automation` on Results. `Next` on Overview validates the name; on Triggers it requires 1–7 triggers; on Conditions it always moves on. `Create automation` validates name, triggers (1–7), conditions (≤7) and results (1–7), opens the first invalid tab and shows that tab's message.
- Details: `Save changes` and the `footer` are on Overview only.
- Remove actions: in a draft, every row has `Remove` (local). In details, a row has `Remove` when `onRemoveSaved` is set and the item has an `id`; the last trigger and the last result have none and the section shows the helper line.
- Child `allowed()` checks use owner-or-manager for saved automations.

- [ ] Step 1: Rewrite the affected tests. Drop the two connector toggle tests. Add: tab order in both modes; `Next` blocks an invalid name and an empty trigger list and passes conditions; `Create automation` jumps to the first invalid tab and marks tabs; the overview summary rows open their tabs; details show `Save changes` on Overview only; the last trigger and last result have no `Remove`; a manager sees `Add` actions on saved automations.
- [ ] Step 2: Run both files; expect the new tests to fail.
- [ ] Step 3: Implement the panes and the shell; update the two routes so the project compiles (`add.tsx` sends `triggers`, both drop the connector).
- [ ] Step 4: Run `pnpm typecheck` and `node --test tests/unit/automation*.test.mjs`; expect pass.
- [ ] Step 5: Commit `feat: split automations into trigger, condition and result tabs`.

### Task 4: Add-trigger route

**Files:**
- Create: `src/components/automations/triggers/AutomationTriggerForm.tsx`
- Create: `src/app/(app)/automation/triggers/add.tsx`
- Modify: `src/app/(app)/_layout.tsx` (register `automation/triggers/add` beside `automation/conditions/add`)
- Test: `tests/unit/automationChildren.test.mjs`

**Interfaces:**
- Consumes: `appendTrigger`, `AutomationTriggerDraft`, `AutomationTriggerInput`.
- Produces: `AutomationTriggerForm` props `{ pending; accepted; actionError?; usedOperationIds: string[]; onSubmit(value: AutomationTriggerDraft): Promise<void> }`.

The form follows `AutomationResultForm`: a Device select, then an Operation select loaded from `v1/devices/operations/display?deviceId=…&size=2147483647`, without the value field. Operations whose ID is in `usedOperationIds` are left out; when none remain it shows `Every operation of this device already triggers this automation.` The route follows `automation/conditions/add.tsx`; the saved path sends `PUT v1/automations/triggers/{automationId}` with `{ type: "Operation", operationId, configuration: {} }`, and maps status `409` to the duplicate message.

- [ ] Step 1: Add tests: required-selection errors; used operations are hidden; a draft appends locally and returns once; a saved automation sends the exact `PUT` body; `409` shows the duplicate text; a failure keeps the form for retry; an accepted add does not repeat the `PUT`.
- [ ] Step 2: Run the file; expect the new tests to fail.
- [ ] Step 3: Implement the form, the route and the registration.
- [ ] Step 4: Run tests, `pnpm typecheck`, `pnpm lint`; expect pass.
- [ ] Step 5: Commit `feat: add automation triggers`.

### Task 5: Details — permissions, removal, no-trigger alert, last run

**Files:**
- Modify: `src/app/(app)/automation/details.tsx`
- Test: `tests/unit/automationDetails.test.mjs`

Behavior:

- `canAddChildren={canManage}`.
- `onRemoveSavedChild` opens a `ConfirmDialog` (`Remove this trigger?` / `condition` / `result`, body `You can add another one afterwards. This action cannot be undone.`, confirm `Remove trigger`). On confirm, under the existing write lock: `DELETE v1/automations/{triggers|conditions|results}/{id}`. Success or `404` calls `removeSavedChild` and refreshes the list. `400` on a trigger shows `Add another trigger before you remove this one.` Any other failure shows `Couldn't remove this <kind>. Try again.`
- The no-trigger alert is passed as `notice` when the session has no triggers.
- The header context is `[Enabled|Disabled, lastRunText(...)]`, and `lastTriggeredAtUtc` is passed to the form.

- [ ] Step 1: Add tests for each bullet, including that a second removal cannot start while one is pending and that a viewer gets no remove handler.
- [ ] Step 2: Run; expect failure.
- [ ] Step 3: Implement.
- [ ] Step 4: Run tests and `pnpm typecheck`; expect pass.
- [ ] Step 5: Commit `feat: let owners and managers remove automation rules`.

### Task 6: List tile

**Files:**
- Modify: `src/components/automations/AutomationTile.tsx`, `src/components/automations/AutomationList.tsx`
- Test: `tests/unit/automationList.test.mjs`

`AutomationTile` gains `hasTrigger?: boolean` (default `true`). When `false`, the status text is `No trigger`, the dot uses `colors.error`, and the accessible label is `<name>, <Enabled|Disabled>, No trigger`. `AutomationList` passes `hasTrigger={(item.triggers?.length ?? 0) > 0}` when `item.triggers` is an array, otherwise `true`.

- [ ] Step 1: Add the tile test. - [ ] Step 2: Run; expect failure. - [ ] Step 3: Implement. - [ ] Step 4: Run; expect pass.

### Task 7: Documentation and final checks

**Files:**
- Modify: `AGENTS.md`, `docs/agent-guide/api-and-data.md`, `docs/agent-guide/interface.md`, `docs/agent-guide/validation.md`, `DESIGN.md`

- [ ] Step 1: Replace the connector description with the trigger model, the new endpoints and the owner-or-manager rule, and describe the four tabs and the create flow.
- [ ] Step 2: Run `pnpm typecheck`, `pnpm lint`, `pnpm test:poc`, `node --test tests/unit/*.test.mjs`.
- [ ] Step 3: Commit `chore: document automation triggers`.
- [ ] Step 4: Run the end-to-end automation flows only if the configured backend includes PR 276; otherwise report them as not run.
