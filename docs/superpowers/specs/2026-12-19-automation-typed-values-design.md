# Automation typed values design

Date: 2026-12-19
Repositories: `mobile` (branch `fix/automations/ux`), `backend` (branch `fix/automations`)

## Problem

Automation conditions and results take their values from plain text inputs. Results are sent to the
same operation processing as widget commands, which accepts only values of the operation's type:

- Boolean operations accept only JSON `true`/`false`. Mobile sends `"true"`, so the result never runs.
- Number and Integer operations accept only JSON numbers within `min`/`max`. `"50"` is rejected.
- Options operations match the option name; free text often misses.
- `PUT automations/results/{automationId}` takes `Value` as `string`, so even a typed client stores
  a string.

The backend accepts these values at save time and they fail silently at runtime. Conditions have the
same problem in a smaller form: Number conditions ignore the operation range, and Options and
HexColor conditions are free text.

## Goals

- Condition and result values are chosen with the same controls as the Button widget and keep the
  operation's type.
- The backend stores typed values and rejects, at save time, any value the operation would reject
  at runtime.
- The automation domain model follows the widget pattern: a `Type` column, a `Configuration`
  `JsonObject` and factories that map entities to typed classes.
- An empty automation list for an accessible home returns 200.

## Non-goals

- New result types such as webhooks. The model leaves room for them; none is built.
- Keeping existing automation data. The feature is not used in production, so the migration may
  delete conditions and results.
- Changes to the automation list, tiles, enable/disable or deletion flows.

## Decisions

1. Mobile extracts the value control from `ButtonForm` into a shared `OperationValueField`.
2. The backend changes the API contract. This knowingly breaks the backend rule "Never rename or
   remove a field of an existing API contract"; an ADR records the exception.
3. Lookup references are columns; type-specific settings live in `Configuration` and factories
   parse them into typed classes. Conditions keep a required `OperationId`; results have a nullable
   `OperationId` that the `Operation` result type requires.
4. A new integration message lets the Automations module ask Devices whether an operation exists,
   what its type is and whether it accepts a value.
5. Condition types are `Boolean`, `Number`, `Text` and `Option`. The client sends the type and the
   server checks it against the operation type.
6. The `Option` condition matches when the operation's current option is one of a set of names.

## Backend

### Domain model

```csharp
public class AutomationCondition : AuditableEntity
{
    public Automation Automation { get; set; } = null!;
    public Guid OperationId { get; set; }
    public ConditionType Type { get; set; }
    public JsonObject Configuration { get; set; } = [];
}

public class AutomationResult : AuditableEntity
{
    public Automation Automation { get; set; } = null!;
    public ResultType Type { get; set; }
    public Guid? OperationId { get; set; }
    public JsonObject Configuration { get; set; } = [];
}

public enum ConditionType { Invalid = -1, Empty = 0, Boolean = 1, Number = 2, Text = 3, Option = 4 }
public enum ResultType { Invalid = -1, Empty = 0, Operation = 1 }
```

`AutomationConditionType` is replaced by `ConditionType`. A new EF migration deletes all existing
automations (with their conditions and results) and home references, then reshapes the columns: `ConditionType` → `Type`,
`ConditionConfiguration` → `Configuration`, result `ValueToSend` → `Configuration`, new result
`Type`, nullable result `OperationId`. The `Conditions.OperationId` lookup used by
`QueryAutomationRepository` stays a column.

### Conditions

Types live under `Senswave.Automations.Domain/Conditions/Types`, following
`Senswave.Devices.Domain/Widgets/Types`.

```csharp
public interface ICondition
{
    ConditionType Type { get; }
    Guid OperationId { get; }
    IReadOnlyList<string> AllowedOperationTypes { get; }
    IReadOnlyList<JsonValue> ValuesToCheck { get; } // values the operation must accept
    Task<Result> Validate(CancellationToken cancellationToken);
    bool Check(JsonValue lastValue);
}
```

| Type | Configuration | Allowed operation types | Values checked by the operation | Matches when |
|---|---|---|---|---|
| `Boolean` | `{ "value": bool }` | Boolean | `value` | last value is that boolean |
| `Number` | `{ "min": number, "max": number }` | Number, Integer | `min`, `max` | `min <= last <= max` |
| `Text` | `{ "value": string }` (non-empty) | Text, HexColor | `value` | last value equals `value` |
| `Option` | `{ "values": string[] }` (1+, no duplicates) | Options | each entry | last value is one of `values` |

`Number` requires both bounds and `min < max`. Operation types are compared by the names Devices
returns (`Boolean`, `Number`, `Integer`, `Text`, `HexColor`, `Options`). A last value of the wrong
JSON kind never matches.

Each type has a configuration class and a FluentValidation validator. `ConditionFactory` maps an
`AutomationCondition` entity to an `ICondition` by parsing `Configuration` into the type's
configuration class. An unknown type or unreadable configuration returns a failure; the interpreter
treats such a condition as not matched. The factory has a `TryInitialize` method for new conditions,
as `WidgetFactory` does, which builds the entity, the typed condition and validates it.

### Results

Types live under `Senswave.Automations.Domain/Results/Types`.

```csharp
public interface IAutomationResult
{
    ResultType Type { get; }
    Task<Result> Validate(CancellationToken cancellationToken);
}
```

`OperationResult` has the configuration `{ "value": JsonValue }`, requires `OperationId` and a
`value` present in the configuration, and exposes `OperationId` and `Value` for the action service
and the operation check. `ResultFactory` mirrors `ConditionFactory`, including failures for unknown
types and `TryInitialize`; the action service logs and skips results it cannot create.

### Operation value check

New contract in `Senswave.Integration/Devices/OperationValueCheck`:

```csharp
public record OperationValueCheckRequest
{
    public Guid OperationId { get; set; }
    public IList<JsonValue> Values { get; set; } = [];
}

public record OperationValueCheckResponse : BaseInternalResponse
{
    public string OperationType { get; set; } = string.Empty;
    public bool AreValuesValid { get; set; }
}
```

A consumer in the Devices module loads the operation, builds `IOperation` with `OperationFactory`
and calls `CreatePayload` for each value without publishing anything. `AreValuesValid` is true when
every value succeeds; an empty `Values` list is valid. A missing operation returns a failure status.

### Application services

`AutomationConditionService` and `AutomationResultService` create a condition or result through its
factory, validate it, call `OperationValueCheck` and check the operation type against
`AllowedOperationTypes`. `CreateAutomationHandler`, `PutConditionHandler` and `PutResultHandler` use
them instead of `OperationExists`, keeping their current home and operation access checks.

`AutomationInterpreter` evaluates conditions through `ConditionFactory` and `ICondition.Check`.
`AutomationActionService` builds `TriggerOperationWithValue` from `OperationResult` values; invalid
results are logged and skipped.

### REST API

Paths do not change. Conditions in `POST automations` and `PATCH automations/{automationId}`
(`conditions[]`) and in `PUT automations/conditions/{automationId}`:

```json
{ "operationId": "guid", "type": "Boolean|Number|Text|Option", "configuration": { } }
```

Results in `POST automations` and `PATCH automations/{automationId}` (`results[]`) and in
`PUT automations/results/{automationId}`:

```json
{ "type": "Operation", "operationId": "guid", "configuration": { "value": true } }
```

`GET automations/{automationId}` and `DisplayAutomations` return the same shapes with `id` and
`operationName`:

```json
"conditions": [{ "id": "guid", "operationId": "guid", "operationName": "…", "type": "Number", "configuration": { "min": 20, "max": 25 } }],
"results": [{ "id": "guid", "type": "Operation", "operationId": "guid", "operationName": "…", "configuration": { "value": 50 } }]
```

Errors use the existing error format. The condition and result services return them, and the
Create, Put condition and Put result handlers pass them on:

- `OperationNotFound` (404, as today): the operation does not exist.
- `ConditionNotSupportedForOperation` (400): the condition type does not fit the operation type.
- `InvalidConditionConfiguration` / `InvalidResultConfiguration` (400): a missing field, `min >= max`, an
  empty or duplicated option list.
- `ValueNotAcceptedByOperation` (400): the operation rejects a value (type, range, unknown option, HEX).

### Empty automation list

A home's `HomeReference` exists only while it has automations, so `DisplayAutomations` returns 404
for a home without them. When the reference is missing, the handler asks Homes through
`CanDisplayHomeRequest`. With access it returns 200 and an empty list; without access it keeps
returning 404. Results for homes with a reference do not change.

### Documents

- ADR: automation conditions and results use typed configuration, with the contract-rename exception.
- `AutomationSeedingService` uses the new model.
- Backend documents that describe the automation contract are updated.

## Mobile

### OperationValueField

`src/components/device/widgets/forms/OperationValueField.tsx`, extracted from `ButtonForm`, with no
context dependency:

```ts
interface OperationValueFieldProps {
    operation: { type: OperationType; configuration: unknown };
    value: OperationValue | undefined; // string | number | boolean
    onChange(value: OperationValue | undefined): void;
    title: string;
    error?: string;
    disabled?: boolean;
    readOnly?: boolean;
}
```

The module also exports `validateOperationValue(operation, value)` (returns an error message or
`""`), `defaultOperationValue(operation)` and `hasBoundedRange(operation)`. `hasBoundedRange` moves
out of `SliderForm`: finite `min < max`, integer bounds for Integer, and neither bound is the
backend's sentinel (`int` min/max for Integer, `double` min/max for Number).

| Operation type | Control |
|---|---|
| Boolean | `BottomSheetSelect` with True/False |
| Options | `BottomSheetSelect` with option names |
| HexColor | `ColorPickerField` |
| Text | `Input`, 1–64 characters |
| Number/Integer, bounded range | `Slider` within the operation range with a value readout; step 1 for Integer, `span / 100` for Number |
| Number/Integer, no bounded range | `InputNumber` with the operation bounds |

`ButtonForm` renders `OperationValueField` and keeps its current validation and messages. With a
bounded range it now shows the slider.

### Result form

After an operation is chosen, the form reads `GET v1/devices/operations/{operationId}` and validates
the consumed `type` and `configuration` fields. Loading, an inline error and Retry stay local; the
value field appears only after a valid read. Stale responses for a previous device or operation are
ignored, as operation lists are today. The value field is titled "Value to send" and starts at
`defaultOperationValue`. The draft and the request carry the typed value:

```ts
{ type: "Operation", operationId, operationName, configuration: { value } }
```

### Condition form

The form reads the operation configuration in the same way. By operation type:

- Boolean: `OperationValueField` "Required value" → `Boolean`, `{ value }`.
- Text, HexColor: `OperationValueField` "Required value" → `Text`, `{ value }`.
- Number, Integer: two `OperationValueField`s, "From" and "To" → `Number`, `{ min, max }`; From must
  be less than To.
- Options: `OptionSetField`, a multi-select bottom sheet of the operation's option names with at
  least one choice → `Option`, `{ values }`.

### Types, reads and display

`AutomationsTypes.tsx` gets condition and result DTOs, drafts and requests in the new shape, with
`ConditionType` (`Boolean | Number | Text | Option`) and `ResultType` (`Operation`). The automation
details read validation, the create request and the saved-child PUT requests use the new shapes.

`AutomationConditionItem` and `AutomationResultItem` format values by type: True/False, numbers, a
range "From – To", option names joined with commas, a color swatch with its HEX, or text.

`AutomationListProvider` drops the "404 means an empty list" fallback; a 404 becomes a read error
with local Retry.

### Documents

`AGENTS.md`, `docs/agent-guide/interface.md`, `docs/agent-guide/api-and-data.md` and
`docs/agent-guide/validation.md` describe the typed value fields and the new contract.

## Testing

Backend:

- Unit: every condition type (check, configuration validation, allowed operation types),
  `OperationResult`, both factories (known type, unknown type, bad configuration) and the Devices
  value-check consumer.
- End-to-end: POST and PUT of conditions and results for each operation type with a valid value and
  with a wrong type, an out-of-range number and an unknown option; GET shapes; empty list for the
  owner, a shared home and a foreign home; the MQTT trigger tests send typed Boolean and Number values.
- `dotnet build Senswave.sln`, the unit tests and the affected end-to-end tests.

Mobile:

- Unit: `validateOperationValue`, `defaultOperationValue` and `hasBoundedRange` for each type; result
  and condition request shapes carry booleans and numbers unchanged; details read validation for the
  new DTOs; `AutomationListProvider` empty list and 404; the existing Button widget form tests.
- `pnpm typecheck`, `pnpm lint`, `pnpm test:poc` and the end-to-end hook before commits.
- On the emulator: add a result and a condition for each operation type at 448 dp light and 320 dp
  dark.

## Order

1. Backend: integration contract and Devices consumer; domain model, types, factories and migration;
   services and handlers; API contract, empty list, seed, ADR and documents; build and tests.
2. Mobile, after the backend is green: `OperationValueField`; types and read validation; result and
   condition forms with `OptionSetField` and item display; empty list; documents; checks.
