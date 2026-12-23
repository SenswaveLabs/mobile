# Automation triggers and tabbed automation screens

- **Date:** 2026-12-21
- **Branch:** `feat/automation-triggers`, from `main`
- **Backend:** [SenswaveLabs/backend#276](https://github.com/SenswaveLabs/backend/pull/276), ADR 0009 and ADR 0011

## Goal

Bring the mobile app in line with the new automation model: **triggers** decide when an automation is
checked, **conditions** decide whether it runs (all must match), and **results** are the actions. Give
each part its own tab, so the automation screens follow the Device settings pattern.

## Decisions

| Topic | Decision |
| --- | --- |
| Details tabs | `Overview · Triggers · Conditions · Results`, using the existing `TabBar`. |
| Create flow | The same four tabs. `Next` on the first three, `Create automation` on Results only. Tabs stay tappable. |
| Permissions | Owners and managers manage the whole automation: metadata, state, and adding or removing triggers, conditions and results. Only owners delete the automation, as today. |
| Run limits | Not shown. The backend does not expose them yet; this is a follow-up. |
| Base branch | `main`. `feat/refactor-deletes` is not included, so review warnings and broken-child handling are out of scope and will be merged later. |

The backend in PR 276 still restricts trigger `PUT` and `DELETE` to owners. Until it changes, a
manager's attempt fails and the app shows the normal inline error.

## API contract

All paths are under `v1/automations`.

- `conditionConnector` is removed from every request and response. The app stops sending and reading it.
- `GET /{id}` and `GET /display` add `triggers` and `lastTriggeredAtUtc` (ISO string or `null`).
- `POST /` requires `triggers`: `[{ "type": "Operation", "operationId": "…", "configuration": {} }]`.
- `PUT /triggers/{automationId}` adds one trigger. Body: `{ type, operationId, configuration }`.
  `409 DuplicateTrigger` when the operation already triggers this automation.
- `DELETE /triggers/{triggerId}` removes one trigger. `400 DeleteLastTrigger` for the last one.
- `DELETE /conditions/{conditionId}` and `DELETE /results/{resultId}` already exist and are now used for
  any saved child.

Validation, mirrored in the app: 1 to 7 triggers with no repeated operation, 0 to 7 conditions, 1 to 7
results.

A trigger in a response is `{ id, type, operationId, operationName, configuration }`. The only type is
`Operation`. The app keeps a trigger with an unknown `type` and shows it as "Unsupported trigger"; it can
be removed but not created.

## Types and state

`src/types/AutomationsTypes.tsx`:

- Remove `ConditionConnector` and every `conditionConnector` field.
- Add `AutomationTriggerDto { id?, type, operationId, operationName, configuration }` and
  `AutomationTriggerDraft { type: "Operation", operationId, operationName }`.
- Add `triggers` to `AutomationDto`, `CreateAutomationRequest` and `AutomationSession`.
- Add `lastTriggeredAtUtc?: string | null` to `AutomationDto`.

`AutomationProvider` gains `appendTrigger` (rejects a repeated operation, and more than seven in a
draft), `removeDraftTrigger`, and `removeSavedChild(token, kind, id)` to mirror an accepted server
delete. The owner-only checks in `appendCondition` and `appendResult` for saved automations become
owner-or-manager checks.

The response validators in `automation/details.tsx` and `AutomationListProvider` drop the connector
check and validate `triggers` (array of valid triggers, or absent) and `lastTriggeredAtUtc` (string,
`null` or absent).

## Screens

### Shared structure

`AutomationForm` is split so that each file has one job:

- `AutomationForm`: owns the tab, the field state and submission; renders the tab bar and the active
  pane in one keyboard-aware scroll.
- `AutomationOverviewPane`: the rule summary, name, icon and, in details, state.
- `triggers/AutomationTriggers` and `triggers/AutomationTriggerItem`: the trigger list, as for
  conditions and results.
- The existing `AutomationConditions` and `AutomationResults`.

The condition-matching toggle is removed.

### Overview tab

- **Rule summary**: three rows, `When`, `If`, `Then`. Each states its part in one line (for example
  "Hallway motion or Front door changes", "2 conditions, all match", "Hallway lamp") and opens its tab
  when pressed. Each row is a button with a full accessible label.
- **Last run** (details only): "Last run" with the local date and time, or "Has not run yet".
- Name, icon, and in details the Enabled/Disabled state, `Save changes` and the owner's delete section.

### Triggers tab

- Helper: "Runs when any of these values changes."
- Each row shows the operation name and, in a draft, a `Remove` action.
- `Add trigger` in the section header for owners and managers; disabled at seven triggers.
- Empty: "No triggers yet."
- A saved automation with no trigger shows a destructive alert above the tabs: "This automation has no
  trigger, so it never runs. Add a trigger." Automations created before the backend change are in this
  state.

### Conditions tab

- Helper: "All conditions must match."
- Empty: "No conditions. This automation runs every time a trigger changes."

### Results tab

Unchanged content: the result list with `Add result`.

### Removing a saved child

Owners and managers can remove any saved trigger, condition or result from details. The row action
opens a confirmation dialog; on confirm the app sends the matching `DELETE`, treats `404` as already
removed, mirrors the removal in the session, and refreshes the automation list.

- The last trigger and the last result have no remove action. A helper line explains: "Add another
  trigger before you remove this one." (and the same for results).
- `400 DeleteLastTrigger` is still handled, with the same text, in case the list is stale.
- Failures show inline in the form's error area. One write runs at a time, sharing the existing write
  lock with save and delete.

### Create flow

- Tab order `Overview · Triggers · Conditions · Results`, starting on Overview.
- `Next` checks only the current tab and then opens the next one: the name must be 3 to 64 characters;
  there must be 1 to 7 triggers. Conditions always pass.
- `Create automation` checks everything, opens the first tab with a problem, and shows the message
  there. After a failed attempt, each tab with a problem is marked with a dot and its accessible label
  ends with "needs attention".
- Children are local drafts until creation, as today. The `POST` body carries `triggers`.

### Add trigger route

`automation/triggers/add`, registered beside the condition and result routes, with the same
token-bound session checks and accepted-once return as `automation/conditions/add`.

`AutomationTriggerForm` is one keyboard-aware `FormSection` with a required operation selector and an
`Add trigger` action. It loads the full operation catalog like the condition form, labels repeated
names with type and ID prefix, and leaves out operations that already trigger this automation.

- Draft automation: local append.
- Saved automation: `PUT v1/automations/triggers/{automationId}`. `409` shows "This automation already
  has a trigger on this operation." Other failures show "Couldn't add this trigger. Try again."

### List

A tile whose automation has no trigger shows "No trigger" in place of its normal supporting text and
includes it in the accessible name.

## Design rules

The work stays inside the existing design system (`DESIGN.md`, `docs/agent-guide/interface.md`): theme
roles from `ThemeProvider`, the existing `TabBar` and its motion, `ContentSection` with
`SectionHeaderAction`, 48 dp targets, inline errors with a local owner and no toasts. No new colors,
shadows or cards. Pane changes swap content without a slide, as in Device settings.

## Tests

Unit tests in `tests/unit/automation*.test.mjs`:

- remove every `conditionConnector` expectation;
- trigger validation in the response validators, including an unknown type and a missing `triggers`;
- `appendTrigger` duplicate and limit rules, and manager access to saved children;
- create: `Next` validation per tab, the jump to the first invalid tab, the tab markers, and the `POST`
  body;
- details: the no-trigger alert, the last-run text, removal of each child kind with `404`, `400` and
  failure handling, and the missing remove action on the last trigger and result;
- add trigger: draft append, `PUT`, `409`, and accepted-once return;
- list: the "No trigger" tile.

Before each commit: `pnpm typecheck`, `pnpm lint`, `pnpm test:poc`, and the automation unit tests.
End-to-end tests need a backend that includes PR 276; if none is available this is reported as
unverified.

## Documentation

Updated in the same change: `AGENTS.md` (automation lines), `docs/agent-guide/api-and-data.md`,
`docs/agent-guide/interface.md`, `docs/agent-guide/validation.md` and `DESIGN.md` where they describe
the automation form, the connector or child permissions.

## Out of scope

- Run-limit display, until the backend exposes limits.
- Review warnings and broken-child handling from `feat/refactor-deletes`.
- Editing a trigger in place; remove it and add another.
- Time and day conditions (backend sub-project 2).

## Update after the backend review (2026-12-21)

The backend branch changed after this design was written. The app now follows it:

- Conditions and results are typed: `type` and `configuration` replace `conditionType`,
  `conditionConfiguration` and `valueToSend`. There is a new `Option` condition, and a result sends
  the value type its operation accepts.
- `PATCH` changes only the name and the icon.
- The list response is `{ items, homeRunLimits }` and each automation carries `runLimits`, so run
  limits are shown after all: in the Automations heading and on details Overview.
- Every automation call needs manage access only, so managers also delete automations.

## Merge with typed values (#171)

`main` received the typed condition and result forms in #171 while this branch was open. The merge
keeps those forms (`OperationValueField`, `OptionSetField`, the operation read with Retry) and
their row wording ("Is True", "Value: 5"), and drops this branch's own value forms. The shared
validators and summaries live in `utils/automationRules`; it also tolerates unknown trigger,
condition and result types. One e2e step, `12-automations`, now walks the four create tabs with a
condition and a result of every value type, then adds and removes a trigger on the saved
automation and deletes it.
