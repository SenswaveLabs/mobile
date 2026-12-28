# Automation typed values: mobile implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Automation conditions and results choose their values with the Button widget's controls and send typed values in the new backend contract; the automation list treats only 200 as success.

**Architecture:** Pure value rules move to `src/utils/operationValue.ts`. A context-free `OperationValueField` renders the control for an operation; `ButtonForm`, the result form and the condition form use it. Child forms read the selected operation's configuration with `GET v1/devices/operations/{id}`. Types, read validation, request bodies and list rows move to the new `type`/`configuration` shapes.

**Tech Stack:** React Native, Expo, TypeScript, Expo Router, Node test runner with `tests/unit/nativeComponentHarness.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-19-automation-typed-values-design.md` (read it first). The backend side is implemented from `e:\Projects\backend\docs\plans\2026-12-19-automation-typed-values.md` and must be done before this plan.

## Global Constraints

- Follow `AGENTS.md` and `docs/agent-guide/interface.md`; reply text style rules in AGENTS.md apply to chat only.
- Never call `fetch` outside `src/utils/httpClient.tsx`; use `useHttpClient()`.
- App components use `FC` and interface props; native styling uses `StyleSheet.create()` and `useTheme()` colors.
- Errors stay inline/local with Retry; no toasts.
- Product copy is English.
- Do not commit. Leave changes uncommitted on branch `fix/automations/ux`; the controller commits after review (the pre-commit hook runs end-to-end tests on `senswave.e2eDevice`).
- Condition types on the wire: `Boolean`, `Number`, `Text`, `Option`. Result type: `Operation`.
- Operation type → condition type: Boolean→`Boolean`; Number, Integer→`Number`; Text, HexColor→`Text`; Options→`Option`.
- Checks per task: `pnpm test:automations` and the named test files; `pnpm typecheck` passes from Task 5 on (Tasks 3–4 change shared types the forms still use); `pnpm lint` at the end of every task.

## File map

- Create `src/utils/operationValue.ts` — value type, bounded range, default, step, validation.
- Create `src/components/device/widgets/forms/OperationValueField.tsx` — the control.
- Create `src/components/automations/conditions/OptionSetField.tsx` — multi-select of option names.
- Create `src/utils/automationValues.ts` — summaries for list rows and read validation of children.
- Modify `src/components/device/widgets/forms/ButtonForm.tsx`, `SliderForm.tsx`.
- Modify `src/types/AutomationsTypes.tsx`.
- Modify `src/components/automations/results/AutomationResultForm.tsx`, `AutomationResultItem.tsx`.
- Modify `src/components/automations/conditions/AutomationConditionForm.tsx`, `AutomationConditionItem.tsx`.
- Modify `src/app/(app)/automation/add.tsx`, `details.tsx`, `conditions/add.tsx`, `results/add.tsx`.
- Modify `src/contexts/custom/AutomationProvider.tsx` (only if it references the old fields), `src/contexts/custom/AutomationListProvider.tsx`.
- Modify `tests/unit/nativeComponentHarness.mjs` (module loader).
- Tests: create `tests/unit/operationValue.test.mjs`, `tests/unit/operationValueField.test.mjs`; modify `tests/unit/widgetTypeForms.test.mjs`, `automationChildren.test.mjs`, `automationCreate.test.mjs`, `automationDetails.test.mjs`, `automationList.test.mjs`; add the new files to `test:automations` / `test:device-details` in `package.json`.
- Docs: `AGENTS.md`, `docs/agent-guide/interface.md`, `docs/agent-guide/api-and-data.md`, `docs/agent-guide/validation.md`.

---

### Task 1: Operation value rules

**Files:**
- Create: `src/utils/operationValue.ts`
- Modify: `tests/unit/nativeComponentHarness.mjs`
- Test: `tests/unit/operationValue.test.mjs`

**Interfaces — Produces:**
```ts
export type OperationValue = string | number | boolean;
export interface ValueOperation { type: OperationType; configuration?: unknown }
export const hasBoundedRange: (operation: ValueOperation) => boolean;
export const sliderStep: (operation: ValueOperation) => number;
export const operationOptions: (operation: ValueOperation) => string[];
export const defaultOperationValue: (operation: ValueOperation) => OperationValue | undefined;
export const validateOperationValue: (operation: ValueOperation, value: unknown) => string; // "" when valid
```
Harness: `export function loadNativeModule(file, { modules } = {})` returning the module's exports, using the same resolver and module overrides as `mountNativeComponent`.

- [ ] **Step 1: Add `loadNativeModule` to the harness**

Read `tests/unit/nativeComponentHarness.mjs`. Extract the module loading part of `mountNativeComponent` (the `resolve`/`load`/cache code and the module override handling) so both functions use it, and export:

```js
export function loadNativeModule(file, { modules = {} } = {}) {
    // same resolution, transpilation and overrides as mountNativeComponent, without rendering
    return load(resolve(file));
}
```

If extracting is invasive, implement `loadNativeModule` by calling `mountNativeComponent(file, { modules, exportName })` is NOT acceptable (it renders); instead factor the loader into an inner function `createLoader({ modules, React, ... })` used by both. Run `pnpm test:automations` afterwards: expected PASS (no behaviour change).

- [ ] **Step 2: Write the failing tests**

```js
// tests/unit/operationValue.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { loadNativeModule } from "./nativeComponentHarness.mjs";

const rules = loadNativeModule("src/utils/operationValue.ts");
const op = (type, configuration = {}) => ({ type, configuration });

test("bounded range needs finite min < max and no backend sentinels", () => {
    assert.equal(rules.hasBoundedRange(op("Integer", { min: 0, max: 100 })), true);
    assert.equal(rules.hasBoundedRange(op("Number", { min: -1.5, max: 1.5 })), true);
    assert.equal(rules.hasBoundedRange(op("Integer", { min: -2147483648, max: 100 })), false);
    assert.equal(rules.hasBoundedRange(op("Integer", { min: 0, max: 2147483647 })), false);
    assert.equal(rules.hasBoundedRange(op("Number", { min: -Number.MAX_VALUE, max: 1 })), false);
    assert.equal(rules.hasBoundedRange(op("Integer", { min: 0.5, max: 10 })), false);
    assert.equal(rules.hasBoundedRange(op("Number", { min: 5, max: 5 })), false);
    assert.equal(rules.hasBoundedRange(op("Number", {})), false);
    assert.equal(rules.hasBoundedRange(op("Text", { min: 0, max: 1 })), false);
});

test("slider step is 1 for Integer and a hundredth of the span for Number", () => {
    assert.equal(rules.sliderStep(op("Integer", { min: 0, max: 1000 })), 1);
    assert.equal(rules.sliderStep(op("Number", { min: 0, max: 50 })), 0.5);
});

test("defaults follow the Button widget", () => {
    assert.equal(rules.defaultOperationValue(op("Boolean")), false);
    assert.equal(rules.defaultOperationValue(op("Integer", { min: 10, max: 20 })), 10);
    assert.equal(rules.defaultOperationValue(op("Number")), 0);
    assert.equal(rules.defaultOperationValue(op("HexColor")), "#000000");
    assert.equal(rules.defaultOperationValue(op("Options", { options: [{ name: "Eco" }] })), "Eco");
    assert.equal(rules.defaultOperationValue(op("Options", { options: [] })), undefined);
    assert.equal(rules.defaultOperationValue(op("Text")), "");
});

test("validation keeps operation types and limits", () => {
    assert.equal(rules.validateOperationValue(op("Boolean"), true), "");
    assert.equal(rules.validateOperationValue(op("Boolean"), "true"), "Choose True or False.");
    assert.equal(rules.validateOperationValue(op("Text"), "a"), "");
    assert.equal(rules.validateOperationValue(op("Text"), ""), "Enter between 1 and 64 characters.");
    assert.equal(rules.validateOperationValue(op("Text"), "x".repeat(65)), "Enter between 1 and 64 characters.");
    assert.equal(rules.validateOperationValue(op("Options", { options: [{ name: "Eco" }] }), "Eco"), "");
    assert.equal(
        rules.validateOperationValue(op("Options", { options: [{ name: "Eco" }] }), "Boost"),
        "Choose an available operation option.",
    );
    assert.equal(rules.validateOperationValue(op("HexColor"), "#A1b2C3"), "");
    assert.equal(rules.validateOperationValue(op("HexColor"), "red"), "Choose a valid hex color.");
    assert.equal(rules.validateOperationValue(op("Number"), Number.NaN), "Enter a valid number.");
    assert.equal(rules.validateOperationValue(op("Integer"), 1.5), "Enter a whole number.");
    assert.equal(
        rules.validateOperationValue(op("Integer", { min: 0, max: 10 }), 11),
        "Enter a value within the operation range.",
    );
    assert.equal(rules.validateOperationValue(op("Number", { min: 0, max: 10 }), 10), "");
    assert.equal(rules.operationOptions(op("Options", { options: [{ name: "A" }, { name: "B" }] })).join(), "A,B");
});
```

Run: `node --test tests/unit/operationValue.test.mjs` — expected FAIL (module missing).

- [ ] **Step 3: Implement**

```ts
// src/utils/operationValue.ts
import { OperationType } from "@/types/DeviceTypes";

export type OperationValue = string | number | boolean;

export interface ValueOperation {
    type: OperationType;
    configuration?: unknown;
}

const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;
const HEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

const bounds = (operation: ValueOperation) => {
    const configuration = (operation.configuration ?? {}) as { min?: unknown; max?: unknown };
    return { min: configuration.min, max: configuration.max };
};

export const hasBoundedRange = (operation: ValueOperation): boolean => {
    if (operation.type !== "Number" && operation.type !== "Integer") return false;
    const { min, max } = bounds(operation);
    if (typeof min !== "number" || typeof max !== "number") return false;
    if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(max - min) || min >= max)
        return false;
    return operation.type === "Integer"
        ? Number.isInteger(min) && Number.isInteger(max) && min !== INT32_MIN && max !== INT32_MAX
        : min !== -Number.MAX_VALUE && max !== Number.MAX_VALUE;
};

export const sliderStep = (operation: ValueOperation): number => {
    if (operation.type === "Integer") return 1;
    const { min, max } = bounds(operation) as { min: number; max: number };
    return (max - min) / 100;
};

export const operationOptions = (operation: ValueOperation): string[] => {
    const options = (operation.configuration as { options?: unknown } | undefined)?.options;
    return Array.isArray(options)
        ? options.flatMap((option) =>
              option && typeof option === "object" && typeof option.name === "string"
                  ? [option.name as string]
                  : [],
          )
        : [];
};

export const defaultOperationValue = (operation: ValueOperation): OperationValue | undefined => {
    switch (operation.type) {
        case "Boolean":
            return false;
        case "Number":
        case "Integer": {
            const { min } = bounds(operation);
            return hasBoundedRange(operation) ? (min as number) : 0;
        }
        case "HexColor":
            return "#000000";
        case "Options":
            return operationOptions(operation)[0];
        default:
            return "";
    }
};

export const validateOperationValue = (operation: ValueOperation, value: unknown): string => {
    switch (operation.type) {
        case "Boolean":
            return typeof value === "boolean" ? "" : "Choose True or False.";
        case "Text":
            return typeof value === "string" && value.length >= 1 && value.length <= 64
                ? ""
                : "Enter between 1 and 64 characters.";
        case "Options":
            return typeof value === "string" && operationOptions(operation).includes(value)
                ? ""
                : "Choose an available operation option.";
        case "HexColor":
            return typeof value === "string" && HEX.test(value) ? "" : "Choose a valid hex color.";
        case "Number":
        case "Integer": {
            const { min, max } = bounds(operation);
            if (typeof value !== "number" || !Number.isFinite(value)) return "Enter a valid number.";
            if (operation.type === "Integer" && !Number.isInteger(value)) return "Enter a whole number.";
            if (
                (min !== undefined && (typeof min !== "number" || !Number.isFinite(min) || value < min)) ||
                (max !== undefined && (typeof max !== "number" || !Number.isFinite(max) || value > max))
            )
                return "Enter a value within the operation range.";
            return "";
        }
        default:
            return "This operation is not supported.";
    }
};
```

- [ ] **Step 4: Run** `node --test tests/unit/operationValue.test.mjs` — expected PASS. Add the file to `test:device-details` in `package.json`. Run `pnpm lint`.

---

### Task 2: OperationValueField and ButtonForm

**Files:**
- Create: `src/components/device/widgets/forms/OperationValueField.tsx`
- Modify: `src/components/device/widgets/forms/ButtonForm.tsx`, `SliderForm.tsx` (use `hasBoundedRange` from Task 1 for `rangeValid`; keep its messages)
- Test: `tests/unit/operationValueField.test.mjs`; keep `tests/unit/widgetTypeForms.test.mjs` and `widgetFormValidation.test.mjs` passing (update module mocks: Button now imports `OperationValueField`, which imports `Slider`)

**Interfaces — Consumes:** Task 1. **Produces:**
```ts
export interface OperationValueFieldProps {
    operation: ValueOperation;
    value: OperationValue | undefined;
    onChange(value: OperationValue | undefined): void;
    title: string;
    error?: string;
    disabled?: boolean; // busy: shows state, blocks changes
    readOnly?: boolean; // saved value, blocks changes
}
const OperationValueField: FC<OperationValueFieldProps>;
export default OperationValueField;
```

- [ ] **Step 1: Write the failing tests**

```js
// tests/unit/operationValueField.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { mountNativeComponent } from "./nativeComponentHarness.mjs";

const theme = { current: { colors: { authForeground: "fg", authMuted: "muted", error: "error" } } };

function mountField(props) {
    const changes = [];
    const field = mountNativeComponent("src/components/device/widgets/forms/OperationValueField.tsx", {
        props: { title: "Value to send", onChange: (value) => changes.push(value), ...props },
        modules: {
            "react-native": { StyleSheet: { create: (s) => s }, View: "View", Text: "Text" },
            "@/contexts/ThemeProvider": { useTheme: () => theme },
            "@/components/common/Input": "Input",
            "@/components/common/InputNumber": "InputNumber",
            "@/components/common/BottomSheetSelect": "BottomSheetSelect",
            "@/components/common/ColorPickerField": "ColorPickerField",
            "@/components/common/Slider": "Slider",
        },
    });
    return { field, changes, find: (type) => field.elements().find((node) => node.type === type) };
}

test("bounded numbers use a slider within the operation range", () => {
    const { find, changes } = mountField({
        operation: { type: "Integer", configuration: { min: 0, max: 100 } },
        value: 40,
    });
    const slider = find("Slider");
    assert.equal(slider.props.min, 0);
    assert.equal(slider.props.max, 100);
    assert.equal(slider.props.step, 1);
    assert.equal(find("InputNumber"), undefined);
    slider.props.onValueSlided(60);
    assert.deepEqual(changes, [60]);
});

test("unbounded numbers use a number field", () => {
    const { find } = mountField({ operation: { type: "Number", configuration: {} }, value: 2.5 });
    assert.equal(find("Slider"), undefined);
    assert.equal(find("InputNumber").props.value, 2.5);
});

test("Boolean and Options choose typed values from a sheet", () => {
    const bool = mountField({ operation: { type: "Boolean", configuration: {} }, value: false });
    bool.find("BottomSheetSelect").props.options.find((o) => o.label === "True").onPress();
    assert.deepEqual(bool.changes, [true]);

    const options = mountField({
        operation: { type: "Options", configuration: { options: [{ name: "Eco" }, { name: "Comfort" }] } },
        value: "Eco",
    });
    options.find("BottomSheetSelect").props.options.find((o) => o.label === "Comfort").onPress();
    assert.deepEqual(options.changes, ["Comfort"]);
});

test("HexColor uses the color picker and Text an input", () => {
    const color = mountField({ operation: { type: "HexColor", configuration: {} }, value: "#000000" });
    assert.equal(color.find("ColorPickerField").props.onConfirm("#FF0000"), true);
    assert.deepEqual(color.changes, ["#FF0000"]);

    const text = mountField({ operation: { type: "Text", configuration: {} }, value: "" });
    text.find("Input").props.setValue("on");
    assert.deepEqual(text.changes, ["on"]);
});

test("read-only and disabled fields never change", () => {
    const { find, changes } = mountField({
        operation: { type: "Integer", configuration: { min: 0, max: 10 } },
        value: 1,
        readOnly: true,
    });
    find("Slider").props.onValueSlided(5);
    assert.deepEqual(changes, []);
});
```

Before writing the test, read `src/components/common/Slider.tsx` for its prop names (`min`, `max`, `step`, `value`, `initialValue`, `onValueSlided`, `onValueChange`, `disabled`, `accessibilityLabel`, `unknown`) and `ColorPickerField`'s (`title`, `value`, `disabled`, `readOnly`, `error`, `onConfirm`). Adjust the assertions to the real prop names if they differ.

Run: `node --test tests/unit/operationValueField.test.mjs` — expected FAIL.

- [ ] **Step 2: Implement `OperationValueField`**

Move the render branches of `ButtonForm` into the component, parameterised by props, and add the slider branch:

```tsx
import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import ColorPickerField from "@/components/common/ColorPickerField";
import Input from "@/components/common/Input";
import InputNumber from "@/components/common/InputNumber";
import Slider from "@/components/common/Slider";
import { useTheme } from "@/contexts/ThemeProvider";
import {
    hasBoundedRange,
    OperationValue,
    operationOptions,
    sliderStep,
    ValueOperation,
} from "@/utils/operationValue";
import React, { FC, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

export interface OperationValueFieldProps {
    operation: ValueOperation;
    value: OperationValue | undefined;
    onChange(value: OperationValue | undefined): void;
    title: string;
    error?: string;
    disabled?: boolean;
    readOnly?: boolean;
}

const OperationValueField: FC<OperationValueFieldProps> = ({
    operation,
    value,
    onChange,
    title,
    error,
    disabled = false,
    readOnly = false,
}) => {
    const { colors } = useTheme().current;
    const locked = disabled || readOnly;
    const change = (next: OperationValue | undefined) => {
        if (!locked) onChange(next);
    };
    const bounded = hasBoundedRange(operation);
    const [sliding, setSliding] = useState<number | undefined>(
        typeof value === "number" ? value : undefined,
    );
    useEffect(() => setSliding(typeof value === "number" ? value : undefined), [value]);

    const support = !!error && (
        <Text accessibilityLiveRegion="polite" style={[styles.support, { color: colors.error }]}>
            {error}
        </Text>
    );

    if (operation.type === "Text")
        return (
            <Input
                variant="auth"
                title={title}
                placeholder="Enter a value"
                value={typeof value === "string" ? value : ""}
                setValue={change}
                error={error}
                editable={!readOnly}
                accessibilityState={{ busy: disabled }}
                autoCapitalize="none"
            />
        );

    if ((operation.type === "Number" || operation.type === "Integer") && bounded) {
        const { min, max } = operation.configuration as { min: number; max: number };
        return (
            <View style={styles.field}>
                <View style={styles.sliderHeader}>
                    <Text style={[styles.label, { color: colors.authForeground }]}>{title}</Text>
                    <Text
                        accessibilityLiveRegion="polite"
                        style={[styles.readout, { color: colors.authForeground }]}>
                        {sliding === undefined ? "—" : String(sliding)}
                    </Text>
                </View>
                <Slider
                    min={min}
                    max={max}
                    step={sliderStep(operation)}
                    initialValue={typeof value === "number" ? value : min}
                    value={sliding ?? min}
                    unknown={value === undefined}
                    onValueChange={(next: number) => !locked && setSliding(next)}
                    onValueSlided={(next: number) => change(next)}
                    accessibilityLabel={title}
                    disabled={locked}
                />
                {support}
            </View>
        );
    }

    if (operation.type === "Number" || operation.type === "Integer") {
        const { min, max } = (operation.configuration ?? {}) as { min?: number; max?: number };
        return (
            <InputNumber
                variant="auth"
                title={title}
                placeholder="Enter a number"
                value={typeof value === "number" ? value : undefined}
                onChange={change}
                error={error}
                integer={operation.type === "Integer"}
                min={min}
                max={max}
                required
                editable={!readOnly}
                disabled={disabled}
            />
        );
    }

    if (operation.type === "Boolean" || operation.type === "Options") {
        const choices =
            operation.type === "Boolean"
                ? [
                      { label: "True", value: true },
                      { label: "False", value: false },
                  ]
                : operationOptions(operation).map((name) => ({ label: name, value: name }));
        const selected = choices.find((choice) => choice.value === value);
        return (
            <View style={styles.field}>
                <BottomSheetSelect
                    title={title}
                    value={selected?.label ?? "Choose an option"}
                    disabled={readOnly || disabled || choices.length === 0}
                    busy={disabled}
                    options={choices.map((choice) => ({
                        label: choice.label,
                        selected: choice.value === value,
                        onPress: () => change(choice.value),
                    }))}
                />
                {support}
            </View>
        );
    }

    if (operation.type === "HexColor")
        return (
            <ColorPickerField
                title={title}
                value={typeof value === "string" ? value : ""}
                disabled={disabled}
                readOnly={readOnly}
                error={error}
                onConfirm={(hex: string) => {
                    if (locked) return false;
                    onChange(hex);
                    return true;
                }}
            />
        );

    return null;
};

export default OperationValueField;

const styles = StyleSheet.create({
    field: { gap: 6 },
    sliderHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
    readout: { fontSize: 14, lineHeight: 20, fontWeight: "600", fontVariant: ["tabular-nums"] },
    support: { fontSize: 14, lineHeight: 20 },
});
```

Match the label style and gaps of the other fields: read `Input`'s title style and use the same size/weight; the readout follows `SliderWidget`'s readout.

- [ ] **Step 3: Use it in `ButtonForm`**

Keep `ButtonForm`'s state, `validate` registration and `changeValue`. Replace `initialValue` computation with `configurationValue ?? defaultOperationValue(operation)`, replace the body of `validate` with `const error = operation ? validateOperationValue(operation, current) : "This operation does not support a Button widget."`, and render:

```tsx
if (!widgetDetails.operation) return <Text style={[styles.support, { color: colors.error }]}>{valueError}</Text>;
return (
    <OperationValueField
        operation={widgetDetails.operation}
        value={value}
        onChange={changeValue}
        title={operationType === "HexColor" ? "Color to send" : "Value to send"}
        error={valueError}
        disabled={disabled}
        readOnly={edit}
    />
);
```

Keep the exact messages the existing `widgetTypeForms` tests assert.

- [ ] **Step 4: Run** `node --test tests/unit/operationValueField.test.mjs tests/unit/widgetTypeForms.test.mjs tests/unit/widgetFormValidation.test.mjs tests/unit/widgetCreate.test.mjs tests/unit/widgetDetails.test.mjs` — expected PASS (add `"@/components/common/Slider": "Slider"` and the `OperationValueField` dependencies to mocks where needed; prefer mocking the leaf components over mocking `OperationValueField`, so the Button tests still exercise the real control). Add `operationValueField.test.mjs` to `test:device-details`. `pnpm typecheck`, `pnpm lint`.

---

### Task 3: Automation types, read validation, list rows and request bodies

**Files:**
- Modify: `src/types/AutomationsTypes.tsx`
- Create: `src/utils/automationValues.ts`
- Modify: `src/app/(app)/automation/details.tsx` (use `isConditionDto`/`isResultDto`), `src/app/(app)/automation/add.tsx` (create body), `src/app/(app)/automation/conditions/add.tsx`, `src/app/(app)/automation/results/add.tsx` (PUT bodies), `src/contexts/custom/AutomationProvider.tsx` if it touches old fields
- Modify: `src/components/automations/conditions/AutomationConditionItem.tsx`, `src/components/automations/results/AutomationResultItem.tsx`
- Test: `tests/unit/automationDetails.test.mjs`, `automationCreate.test.mjs`, the route tests in `automationChildren.test.mjs` (from "child routes reject invalid identities" on), new `tests/unit/automationValues.test.mjs`

**Interfaces — Produces:**
```ts
// AutomationsTypes.tsx
export type ConditionType = "Boolean" | "Number" | "Text" | "Option";
export type ResultType = "Operation";
export type ConditionConnector = "And" | "Or";

export type AutomationConditionInput =
    | { operationId: string; type: "Boolean"; configuration: { value: boolean } }
    | { operationId: string; type: "Number"; configuration: { min: number; max: number } }
    | { operationId: string; type: "Text"; configuration: { value: string } }
    | { operationId: string; type: "Option"; configuration: { values: string[] } };
export type AutomationConditionDraft = AutomationConditionInput & { operationName: string };

export interface AutomationResultInput {
    type: "Operation";
    operationId: string;
    configuration: { value: OperationValue };
}
export type AutomationResultDraft = AutomationResultInput & { operationName: string };

export type AutomationConditionDto = {
    id?: string;
    operationId: string;
    operationName: string;
    type: string;
    configuration: Record<string, unknown>;
};
export type AutomationResultDto = {
    id?: string;
    type: string;
    operationId: string | null;
    operationName: string;
    configuration: Record<string, unknown>;
};

export interface CreateAutomationRequest {
    homeId: string;
    name: string;
    icon: string;
    conditionConnector: ConditionConnector;
    conditions: AutomationConditionInput[];
    results: AutomationResultInput[];
}
export type PutAutomationConditionRequest = AutomationConditionInput;
export type PutAutomationResultRequest = AutomationResultInput;

export const OperationToConditionMap: Record<OperationType, ConditionType> = {
    Boolean: "Boolean",
    Number: "Number",
    Integer: "Number",
    Text: "Text",
    HexColor: "Text",
    Options: "Option",
};

// automationValues.ts
export const isConditionDto: (value: unknown) => value is AutomationConditionDto;
export const isResultDto: (value: unknown) => value is AutomationResultDto;
export const conditionSummary: (item: AutomationConditionDto) => string;
export const resultSummary: (item: AutomationResultDto) => string;
export const formatOperationValue: (value: unknown) => string; // true -> "True", false -> "False", numbers/strings as-is
export const hexColor: (value: unknown) => string | undefined; // the value when it is a #RGB/#RRGGBB string
```
Keep `AutomationDto`, `AutomationFormValues`, `PatchAutomationRequest`, `AutomationSession` (with the new DTO element types). Drafts appended to a session become DTOs as today: a draft is assignable to the DTO shape (`configuration` is a record).

- [ ] **Step 1: Write failing tests**

`tests/unit/automationValues.test.mjs` (load with `loadNativeModule("src/utils/automationValues.ts")`):

```js
test("condition DTOs validate each type's configuration", () => {
    const ok = (type, configuration) => v.isConditionDto({ operationId: "o", operationName: "Lamp", type, configuration });
    assert.equal(ok("Boolean", { value: true }), true);
    assert.equal(ok("Boolean", { value: "true" }), false);
    assert.equal(ok("Number", { min: 1, max: 2 }), true);
    assert.equal(ok("Number", { min: 1 }), false);
    assert.equal(ok("Text", { value: "on" }), true);
    assert.equal(ok("Option", { values: ["Eco"] }), true);
    assert.equal(ok("Option", { values: [] }), false);
    assert.equal(ok("BooleanCondition", { isOn: true }), false);
});

test("result DTOs require a scalar value for operation results", () => {
    const ok = (configuration, operationId = "o") =>
        v.isResultDto({ type: "Operation", operationId, operationName: "Lamp", configuration });
    assert.equal(ok({ value: true }), true);
    assert.equal(ok({ value: 50 }), true);
    assert.equal(ok({ value: "Eco" }), true);
    assert.equal(ok({}), false);
    assert.equal(ok({ value: [1] }), false);
    assert.equal(ok({ value: true }, null), false);
});

test("summaries describe typed values", () => {
    const c = (type, configuration) => v.conditionSummary({ operationId: "o", operationName: "L", type, configuration });
    assert.equal(c("Boolean", { value: true }), "Is True");
    assert.equal(c("Number", { min: 20, max: 25 }), "Between 20 and 25");
    assert.equal(c("Text", { value: "#FF0000" }), "Equals #FF0000");
    assert.equal(c("Option", { values: ["Eco", "Comfort"] }), "Is one of Eco, Comfort");
    assert.equal(v.resultSummary({ type: "Operation", operationId: "o", operationName: "L", configuration: { value: false } }), "Value: False");
    assert.equal(v.hexColor("#ff0000"), "#ff0000");
    assert.equal(v.hexColor("red"), undefined);
});
```

Update `automationDetails.test.mjs` fixtures from `conditionType`/`conditionConfiguration`/`valueToSend` to the new shapes, and add one case asserting an old-shape condition (`conditionType: "BooleanCondition"`) makes the read invalid (local Retry, no mount). Update `automationCreate.test.mjs` to assert the POST body contains `conditions: [{ operationId, type, configuration }]` and `results: [{ type: "Operation", operationId, configuration: { value: true } }]` with a boolean `true`, not `"true"`. Update the route tests in `automationChildren.test.mjs` so the saved-child PUT bodies are `{ operationId, type, configuration }` (condition) and `{ type: "Operation", operationId, configuration: { value } }` (result), and display names are stripped as today.

Run: `pnpm test:automations` — expected FAIL in the updated cases.

- [ ] **Step 2: Implement `automationValues.ts`, types, details, bodies and rows**

```ts
// src/utils/automationValues.ts
import type { AutomationConditionDto, AutomationResultDto } from "@/types/AutomationsTypes";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const scalar = (value: unknown) =>
    typeof value === "string" || typeof value === "boolean" || finite(value);

export const isConditionDto = (value: unknown): value is AutomationConditionDto => {
    if (!isRecord(value) || typeof value.operationId !== "string" || typeof value.operationName !== "string")
        return false;
    const configuration = value.configuration;
    if (!isRecord(configuration)) return false;
    switch (value.type) {
        case "Boolean":
            return typeof configuration.value === "boolean";
        case "Number":
            return finite(configuration.min) && finite(configuration.max);
        case "Text":
            return typeof configuration.value === "string";
        case "Option":
            return (
                Array.isArray(configuration.values) &&
                configuration.values.length > 0 &&
                configuration.values.every((name) => typeof name === "string")
            );
        default:
            return false;
    }
};

export const isResultDto = (value: unknown): value is AutomationResultDto =>
    isRecord(value) &&
    value.type === "Operation" &&
    typeof value.operationId === "string" &&
    typeof value.operationName === "string" &&
    isRecord(value.configuration) &&
    scalar(value.configuration.value);

export const formatOperationValue = (value: unknown): string =>
    value === true ? "True" : value === false ? "False" : String(value);

export const hexColor = (value: unknown): string | undefined =>
    typeof value === "string" && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value) ? value : undefined;

export const conditionSummary = (item: AutomationConditionDto): string => {
    const configuration = item.configuration;
    switch (item.type) {
        case "Boolean":
            return `Is ${formatOperationValue(configuration.value)}`;
        case "Number":
            return `Between ${configuration.min} and ${configuration.max}`;
        case "Text":
            return `Equals ${configuration.value}`;
        case "Option":
            return `Is one of ${(configuration.values as string[]).join(", ")}`;
        default:
            return "Configuration unavailable";
    }
};

export const resultSummary = (item: AutomationResultDto): string =>
    `Value: ${formatOperationValue(item.configuration.value)}`;
```

- In `details.tsx`, delete the local `isCondition`/`isResult` and use `isConditionDto`/`isResultDto`.
- In `add.tsx`, the condition draft→input conversion keeps its "One or more conditions are invalid." guard but validates by `type` with `isConditionDto`-equivalent checks (use `isConditionDto({ ...draft })` and then strip `operationName`). Results map to `{ type, operationId, configuration }`.
- In `conditions/add.tsx`, the PUT body is `{ operationId: value.operationId, type: value.type, configuration: value.configuration }` typed `PutAutomationConditionRequest` (replace the per-type switch).
- In `results/add.tsx`, the PUT body is `{ type: value.type, operationId: value.operationId, configuration: value.configuration }` typed `PutAutomationResultRequest`.
- `AutomationConditionItem` renders `conditionSummary(item)`. `AutomationResultItem` renders `resultSummary(item)` and, when `hexColor(item.configuration.value)` is defined, a 16×16 swatch with radius 4 and a hairline `colors.authBorder` border before the text, `accessible={false}` (the text already names the HEX).

- [ ] **Step 3: Run** `pnpm test:automations` and `node --test tests/unit/automationValues.test.mjs` — expected PASS except the form tests that Task 4–5 rewrite (list them in the report). Add `automationValues.test.mjs` to `test:automations`. `pnpm lint`.

---

### Task 4: Result form with typed values

**Files:**
- Modify: `src/components/automations/results/AutomationResultForm.tsx`
- Test: result-form tests in `tests/unit/automationChildren.test.mjs`

**Interfaces — Consumes:** `OperationValueField` (Task 2), `defaultOperationValue`/`validateOperationValue` (Task 1), `AutomationResultDraft` (Task 3), `isConsumedOperation` from `src/utils/operationValidation.ts`, `OperationDto` from `src/types/DeviceTypes.tsx`.

Behaviour:
- After `selectOperation`, read `GET v1/devices/operations/${encodeURIComponent(operationId)}`; accept only `isConsumedOperation(content, operationId)`; ignore stale responses (a newer selection or device change) with the same version/ref pattern `loadOperations` uses.
- States below the operation selector: "Loading operation…" (polite live region); error "Couldn't load this operation. Try again." with a `Retry` button (`brand-outline`) that rereads only the operation; on success, `OperationValueField` titled "Value to send" with `value` starting at `defaultOperationValue(operation)`.
- Changing device or operation clears the configuration, value and errors.
- Submit: device/operation checks unchanged (focus the first missing selector); if the configuration is not loaded, show the operation-level error and do not submit; `validateOperationValue` failure shows on the field; otherwise submit `{ type: "Operation", operationId, operationName, configuration: { value } }`.
- Locks (`pending`, `accepted`, submitting) block value changes and Retry, as today.
- Helper text: "Choose a device operation and the value it should receive."

- [ ] **Step 1: Write failing tests** in `automationChildren.test.mjs` (extend `mountForm`'s `get` so `v1/devices/operations/{id}` returns `{ id, name, type, configuration }` for the selected operation; add `"@/components/device/widgets/forms/OperationValueField": "OperationValueField"` to the module mocks and a `valueField(component, title)` helper finding `type === "OperationValueField"`):
  - Boolean operation: after selection the form requests the operation, shows `OperationValueField` with `value: false`; choosing `true` via `props.onChange(true)` and submitting calls `onSubmit` with `configuration: { value: true }` (boolean).
  - Integer `min 0, max 100`: `onChange(150)` then submit → field error "Enter a value within the operation range.", no submit; `onChange(50)` → submits number `50`.
  - Options: default is the first option name; submit sends it.
  - Operation read failure → "Couldn't load this operation. Try again." and Retry rereads only `v1/devices/operations/{id}`; submit before load does not call `onSubmit`.
  - A stale operation response after selecting another operation is ignored.
  - Replace the old "preserves zero as exact text" and "rejects missing operation and empty value" result cases with typed equivalents (Text operation: empty text → "Enter between 1 and 64 characters.").

Run: `node --test tests/unit/automationChildren.test.mjs` — expected FAIL.

- [ ] **Step 2: Implement** the behaviour above in `AutomationResultForm.tsx`, replacing `valueToSend`/`Input`. Keep the existing structure (device selector, operation selector, catalog states, action error `Alert`, submit/accepted logic).

- [ ] **Step 3: Run** `pnpm test:automations` — expected PASS for result cases. `pnpm lint`.

---

### Task 5: Condition form with typed values and OptionSetField

**Files:**
- Create: `src/components/automations/conditions/OptionSetField.tsx`
- Modify: `src/components/automations/conditions/AutomationConditionForm.tsx`
- Test: condition-form tests in `tests/unit/automationChildren.test.mjs`; `OptionSetField` cases in the same file or `tests/unit/optionSetField.test.mjs`

**Interfaces — Produces:**
```ts
interface OptionSetFieldProps {
    title: string;
    options: string[];
    values: string[];
    onChange(values: string[]): void;
    error?: string;
    disabled?: boolean;
}
```
`OptionSetField` uses the same trigger and sheet as `BottomSheetSelect` (read `src/components/common/BottomSheetSelect.tsx`; if it has no multi-select mode, add a `multiple` prop there: options toggle without closing the sheet, each option exposes `accessibilityRole="checkbox"` and `accessibilityState.checked`, and the trigger shows the selected names joined with ", " or "Choose options"). Order of `values` follows the operation's option order.

Behaviour of the condition form (same operation read, loading, error, Retry and stale handling as Task 4):
- Boolean → `OperationValueField` "Required value", default `false` → `{ type: "Boolean", configuration: { value } }`.
- Text, HexColor → `OperationValueField` "Required value", default from `defaultOperationValue` → `{ type: "Text", configuration: { value } }`.
- Number, Integer → two `OperationValueField`s "From" and "To" with the same operation. Defaults: bounded range → `min` and `max`; otherwise empty (`undefined`). Each validates with `validateOperationValue`; then From < To, else From "Minimum must be less than maximum." and To "Maximum must be greater than minimum." → `{ type: "Number", configuration: { min, max } }`.
- Options → `OptionSetField` "Required options", default none; at least one, else "Choose at least one option." → `{ type: "Option", configuration: { values } }`.
- Helper text: "Choose a device operation and the value that meets this condition."
- Remove the old On/Off radio group and its styles.

- [ ] **Step 1: Write failing tests** in `automationChildren.test.mjs`:
  - "condition form maps all supported operation types" rewritten: Boolean→`Boolean` with `value: false` preserved; Number/Integer→`Number`; Text/HexColor→`Text`; Options→`Option`.
  - Bounded Integer defaults From 0 / To 100 and submits numbers; reversed or equal bounds show both messages and do not submit; negative and zero accepted on an unbounded Number.
  - Options: no choice → "Choose at least one option."; choosing "Eco" and "Comfort" submits `values: ["Eco", "Comfort"]` in option order.
  - Operation read failure and Retry as in Task 4.
  - `OptionSetField`: toggling adds/removes names, disabled blocks changes, the trigger label joins names.

Run — expected FAIL.

- [ ] **Step 2: Implement** `OptionSetField` and the form changes.

- [ ] **Step 3: Run** `pnpm test:automations`, `pnpm test:device-details`, `pnpm typecheck`, `pnpm lint` — expected PASS.

---

### Task 6: Automation list treats 404 as a read error

**Files:**
- Modify: `src/contexts/custom/AutomationListProvider.tsx` (remove the `statusCode === 404` branch)
- Test: `tests/unit/automationList.test.mjs`

- [ ] **Step 1: Write failing tests**: a 200 with `{ items: [] }` shows the empty state; a 404 shows the list read error with Retry (same message as other read failures) and keeps no stale items from another home. Remove or rewrite any test asserting 404 → empty.

- [ ] **Step 2: Implement**: delete the 404 branch so non-success responses throw `loadError`.

- [ ] **Step 3: Run** `pnpm test:automations`, `pnpm lint`.

---

### Task 7: Documents and final checks

**Files:**
- Modify: `AGENTS.md` (automation paragraph: child forms read the selected operation and use the Button widget's typed value controls; conditions/results use the `type`/`configuration` contract; empty list is 200)
- Modify: `docs/agent-guide/interface.md` (automation child forms: value controls by operation type, slider for bounded ranges, From/To, option set, operation read/Retry)
- Modify: `docs/agent-guide/api-and-data.md` (new condition/result shapes, typed values, errors, list 200/404)
- Modify: `docs/agent-guide/validation.md` (suite coverage for the new tests)
- Modify: `package.json` scripts if new test files are not listed yet

- [ ] **Step 1: Update the documents** with the facts above; keep each guide's existing structure and tone.
- [ ] **Step 2: Run** `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:poc`. Report results. Do not commit.

## Manual validation (controller, after all tasks)

On the emulator against the backend from the backend plan: add a result and a condition for Boolean, Integer (bounded and unbounded), Number, Text, HexColor and Options operations, at 448 dp light and 320 dp dark; check the list rows; check an empty home's automation list. Record what was and was not verified.
