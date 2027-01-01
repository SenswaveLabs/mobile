import React, { ReactNode, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
    AccessibilityInfo,
    findNodeHandle,
    StyleSheet,
    View,
    type TextInputInstance,
    type ViewInstance,
} from "react-native";
import {
    KeyboardAwareScrollView,
    type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import Button from "@/components/common/Button";
import ContentSection from "@/components/common/ContentSection";
import FormSection from "@/components/common/FormSection";
import Input from "@/components/common/Input";
import JsonPathSelector from "@/components/common/JsonPathSelector";
import { Text } from "@/components/ui/text";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { OperationFormProvider, useOperationForm } from "@/contexts/custom/OperationFormProvider";
import { keyboardOffset } from "@/styles/defaultStyles";
import { OperationType } from "@/types/DeviceTypes";
import { type DataPoint, MAX_TOPIC_LENGTH, newTopicError } from "@/utils/dataPoints";
import { isValidJsonPathSegment } from "@/utils/jsonPath";
import DataPointSelector from "./DataPointSelector";
import BooleanOperationForm, {
    BoolValueType,
    defaultBoolValue,
    getBoolOverrideValue,
    inferBoolValueType,
} from "./forms/Boolean/BooleanOperationForm";
import NumericOperationForm from "./forms/Numeric/NumericOperationForm";
import OptionOperationForm from "./forms/Options/OptionsOperationForm";

const typeOptions: { label: string; value: OperationType }[] = [
    { label: "Boolean", value: "Boolean" },
    { label: "Number", value: "Number" },
    { label: "Integer", value: "Integer" },
    { label: "Text", value: "Text" },
    { label: "Hex color", value: "HexColor" },
    { label: "Options", value: "Options" },
];
const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;

/** The changed fields of a saved operation. */
export interface OperationChanges {
    name?: string;
    dataPointId?: string;
    isJson?: boolean;
    jsonNames?: string[];
    saveOnUserAction?: boolean;
}

export interface OperationFormHandle {
    triggerSave: () => void;
}

interface OperationFormProps {
    deviceId?: string;
    initName?: string;
    initTopic?: string;
    initType?: OperationType;
    initConfiguration?: any;
    /** Receives the whole operation in `create`; `OperationChanges` and the topic in `edit`. */
    onSubmit: (values: any, topic?: string) => Promise<void>;
    onValidChange?: (valid: boolean) => void;
    onChange?: () => void;
    /** `edit` keeps the type and its settings as text, because the API cannot change them. */
    mode?: "create" | "edit" | "view";
    pending?: boolean;
    disabled?: boolean;
    children?: ReactNode;
    feedback?: ReactNode;
    returnAction?: ReactNode;
}

export const OperationFormInternal = React.forwardRef<OperationFormHandle, OperationFormProps>(
    function OperationFormInternal(
        {
            deviceId,
            initName,
            initTopic,
            initType,
            initConfiguration,
            onSubmit,
            onValidChange,
            onChange,
            mode = "create",
            pending = false,
            disabled = false,
            children,
            feedback,
            returnAction,
        },
        ref,
    ) {
        const operationForm = useOperationForm();
        const { colors } = useTheme().current;
        const home = useHomes().current;
        // The topics of a home are readable only with Manage on the home, not on one device.
        const canChooseTopic = home?.isOwner === true || home?.canManage === true;
        const [name, setName] = useState(initName ?? "");
        const [topic, setTopic] = useState(initTopic ?? "");
        const [dataPointId, setDataPointId] = useState<string>();
        const [type, setType] = useState<OperationType>(initType ?? "Boolean");
        const [mapping, setMapping] = useState(initConfiguration?.isJson ? "json" : "text");
        const [separator, setSeparator] = useState(initConfiguration?.decimalSeparator ?? ".");
        const [jsonNames, setJsonNames] = useState<string[]>(initConfiguration?.jsonNames ?? []);
        const [jsonDraftValid, setJsonDraftValid] = useState(true);
        const jsonNamesRef = useRef(jsonNames);
        const jsonDraftValidRef = useRef(true);
        const [saveOnUserAction, setSaveOnUserAction] = useState(
            initConfiguration?.saveOnUserAction ?? true,
        );
        const [numericTypeCheck, setNumericTypeCheck] = useState(() => {
            if (initConfiguration?.min === undefined) return "nocheck";
            const fullInteger =
                initConfiguration.min === INT32_MIN && initConfiguration.max === INT32_MAX;
            const fullDouble =
                initConfiguration.min === -Number.MAX_VALUE &&
                initConfiguration.max === Number.MAX_VALUE;
            return fullInteger || fullDouble ? "nocheck" : "check";
        });
        const [minValue, setMinValue] = useState<number | undefined>(initConfiguration?.min ?? 0);
        const [maxValue, setMaxValue] = useState<number | undefined>(initConfiguration?.max ?? 100);
        const [booleanOverride, setBooleanOverride] = useState(() => {
            const trueValue = initConfiguration?.trueValue;
            const falseValue = initConfiguration?.falseValue;
            if (
                (trueValue === undefined || trueValue === true) &&
                (falseValue === undefined || falseValue === false)
            )
                return "default";
            return trueValue === false && falseValue === true ? "inversed" : "custom";
        });
        const [boolTrueType, setBoolTrueType] = useState<BoolValueType>(() =>
            inferBoolValueType(initConfiguration?.trueValue),
        );
        const [boolFalseType, setBoolFalseType] = useState<BoolValueType>(() =>
            inferBoolValueType(initConfiguration?.falseValue),
        );
        const [boolTrueValue, setBoolTrueValue] = useState<string | boolean>(
            () =>
                initConfiguration?.trueValue ??
                defaultBoolValue(inferBoolValueType(initConfiguration?.trueValue)),
        );
        const [boolFalseValue, setBoolFalseValue] = useState<string | boolean>(
            () =>
                initConfiguration?.falseValue ??
                defaultBoolValue(inferBoolValueType(initConfiguration?.falseValue)),
        );
        const [submitted, setSubmitted] = useState(false);
        const [localPending, setLocalPending] = useState(false);
        const submitLock = useRef(false);
        const locked = useRef(false);
        locked.current = mode === "view" || disabled || pending;
        const nameInput = useRef<TextInputInstance>(null);
        const topicInput = useRef<ViewInstance>(null);
        const typedTopicInput = useRef<TextInputInstance>(null);
        const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
        const options = operationForm.getOptions();
        const invalidBool = (valueType: BoolValueType, value: string | boolean) =>
            valueType !== "boolean" &&
            (!String(value).trim() || (valueType === "number" && !Number.isFinite(Number(value))));
        const nameError = !name.trim()
            ? "Name is required."
            : name.trim().length < 3 || name.trim().length > 64
              ? "Use 3–64 characters."
              : "";
        const topicError =
            mode !== "create"
                ? ""
                : canChooseTopic
                  ? topic.trim()
                      ? ""
                      : "Choose a topic."
                  : newTopicError(topic.trim());
        const rangeActive =
            (type === "Number" || type === "Integer") && numericTypeCheck === "check";
        const rangeError =
            rangeActive &&
            (minValue === undefined ||
                maxValue === undefined ||
                !Number.isFinite(minValue) ||
                !Number.isFinite(maxValue) ||
                minValue >= maxValue ||
                (type === "Integer" &&
                    (!Number.isInteger(minValue) ||
                        !Number.isInteger(maxValue) ||
                        minValue < INT32_MIN ||
                        maxValue > INT32_MAX)))
                ? "Use a valid range with minimum less than maximum."
                : "";
        const pathError =
            mapping === "json" &&
            (!jsonDraftValid ||
                jsonNames.length < 1 ||
                jsonNames.length > 5 ||
                jsonNames.some((value) => !isValidJsonPathSegment(value)))
                ? "Add 1–5 valid JSON path segments."
                : "";
        const optionError =
            type === "Options" &&
            (options.length < 2 ||
                options.length > 10 ||
                options.some(
                    (option, index) =>
                        !option.name ||
                        option.name.length > 12 ||
                        options.findIndex(
                            (other) => other.name === option.name || other.value === option.value,
                        ) !== index ||
                        (typeof option.value === "number" && !Number.isFinite(option.value)) ||
                        (typeof option.value === "string" &&
                            (!option.value.trim() || option.value.length > 127)),
                ))
                ? "Use 2–10 unique, valid options."
                : "";
        const boolError =
            type === "Boolean" &&
            booleanOverride === "custom" &&
            (invalidBool(boolTrueType, boolTrueValue) || invalidBool(boolFalseType, boolFalseValue))
                ? "Enter valid true and false values."
                : "";
        const typeValid = mode !== "create" || (!rangeError && !optionError && !boolError);
        const valid = !nameError && !topicError && !pathError && typeValid;

        const changes = (names: string[]): OperationChanges => {
            const isJson = mapping === "json";
            const wasJson = initConfiguration?.isJson === true;
            const savedNames: string[] = initConfiguration?.jsonNames ?? [];
            const sameNames = wasJson && names.join("\n") === savedNames.join("\n");
            return {
                ...(name.trim() !== initName && { name: name.trim() }),
                ...(topic !== initTopic && { dataPointId }),
                ...(isJson !== wasJson && { isJson }),
                ...(isJson && !sameNames && { jsonNames: names }),
                ...(saveOnUserAction !== (initConfiguration?.saveOnUserAction ?? true) && {
                    saveOnUserAction,
                }),
            };
        };
        // An unfinished path segment is not a change yet, but Save must be able to explain it.
        const unchanged =
            mode === "edit" &&
            Object.keys(changes(jsonNames)).length === 0 &&
            (mapping !== "json" || jsonDraftValid);

        useEffect(() => {
            onValidChange?.(valid);
        }, [valid, onValidChange]);
        useEffect(() => {
            if (initType === "Options") operationForm.setConfiguration(initConfiguration);
            // Initialize the read-only option snapshot once per form instance.
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, []);

        const change =
            <T,>(setter: (value: T) => void) =>
            (value: T) => {
                if (locked.current || submitLock.current) return;
                setter(value);
                onChange?.();
            };
        const submit = async () => {
            if (locked.current || submitLock.current || unchanged) return;
            setSubmitted(true);
            if (!valid || (mapping === "json" && !jsonDraftValidRef.current)) {
                if (nameError) nameInput.current?.focus();
                else if (topicError) {
                    // The topic is the second field, so the top of the form shows it.
                    scrollRef.current?.scrollTo({ y: 0, animated: true });
                    typedTopicInput.current?.focus();
                    const tag = findNodeHandle(topicInput.current);
                    if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
                }
                return;
            }
            submitLock.current = true;
            setLocalPending(true);
            if (mode === "edit") {
                try {
                    await onSubmit(changes(jsonNamesRef.current), topic);
                } finally {
                    submitLock.current = false;
                    setLocalPending(false);
                }
                return;
            }
            const configuration: Record<string, unknown> = {
                isJson: mapping === "json",
                saveOnUserAction,
            };
            if (mapping === "json") configuration.jsonNames = jsonNamesRef.current;
            if (rangeActive) {
                configuration.min = minValue;
                configuration.max = maxValue;
            }
            if (type === "Number" && mapping === "text") configuration.decimalSeparator = separator;
            if (type === "Boolean" && booleanOverride === "inversed") {
                configuration.trueValue = false;
                configuration.falseValue = true;
            }
            if (type === "Boolean" && booleanOverride === "custom") {
                configuration.trueValue = getBoolOverrideValue(boolTrueType, boolTrueValue);
                configuration.falseValue = getBoolOverrideValue(boolFalseType, boolFalseValue);
            }
            if (type === "Options") configuration.options = options;
            try {
                await onSubmit({
                    deviceId,
                    name: name.trim(),
                    topic: canChooseTopic ? topic : topic.trim(),
                    type,
                    configuration,
                });
            } finally {
                submitLock.current = false;
                setLocalPending(false);
            }
        };
        useImperativeHandle(ref, () => ({ triggerSave: submit }));
        const busy = pending || localPending;
        const selectionDisabled = disabled || busy;
        const typeLabel = typeOptions.find((option) => option.value === type)?.label ?? type;
        const submitAction = (
            <>
                {feedback}
                {returnAction ?? (
                    <Button
                        name={mode === "edit" ? "Save changes" : "Create operation"}
                        type="auth"
                        loading={busy}
                        disabled={disabled || busy || unchanged}
                        onPress={submit}
                    />
                )}
            </>
        );
        const errorText = (message: string) =>
            submitted &&
            !!message && (
                <Text
                    accessibilityLiveRegion="polite"
                    style={[styles.error, { color: colors.error }]}>
                    {message}
                </Text>
            );

        const field = (label: string, value: string | number | boolean, helper?: string) => (
            <View key={label} style={styles.summary}>
                <Text style={[styles.label, { color: colors.authForeground }]}>{label}</Text>
                <Text selectable style={[styles.value, { color: colors.authForeground }]}>
                    {String(value)}
                </Text>
                {!!helper && (
                    <Text style={[styles.helper, { color: colors.authMuted }]}>{helper}</Text>
                )}
            </View>
        );
        const typeSettings = (
            <>
                {type === "Boolean" && (
                    <>
                        {field(
                            "True value",
                            booleanOverride === "default"
                                ? true
                                : booleanOverride === "inversed"
                                  ? false
                                  : boolTrueValue,
                        )}
                        {field(
                            "False value",
                            booleanOverride === "default"
                                ? false
                                : booleanOverride === "inversed"
                                  ? true
                                  : boolFalseValue,
                        )}
                    </>
                )}
                {(type === "Number" || type === "Integer") && (
                    <>
                        {type === "Number" &&
                            mapping === "text" &&
                            field("Decimal separator", separator === "," ? "Comma (,)" : "Dot (.)")}
                        {field(
                            "Value range",
                            numericTypeCheck === "check" ? "Limited" : "Unlimited",
                        )}
                        {numericTypeCheck === "check" && (
                            <>
                                {field("Minimum", minValue ?? "—")}
                                {field("Maximum", maxValue ?? "—")}
                            </>
                        )}
                    </>
                )}
                {type === "Options" && (
                    <View style={styles.field}>
                        <Text
                            accessibilityRole="header"
                            style={[styles.label, { color: colors.authForeground }]}>
                            Options
                        </Text>
                        {options.map((option) => field(option.name, option.value))}
                    </View>
                )}
            </>
        );

        if (mode === "view") {
            return (
                <KeyboardAwareScrollView
                    bottomOffset={keyboardOffset}
                    keyboardShouldPersistTaps="handled"
                    style={styles.screen}
                    contentContainerStyle={styles.content}>
                    <FormSection>
                        {field("Name", name)}
                        {field("Topic", topic || "Not linked to a topic")}
                        {field("Operation type", typeLabel)}
                        {field(
                            "Save on user action",
                            saveOnUserAction ? "Enabled" : "Disabled",
                            saveOnUserAction
                                ? "Changes sync to all users immediately."
                                : "The device must retransmit before changes sync.",
                        )}
                        {field("Data mapping", mapping === "json" ? "JSON" : "Plain text")}
                        {mapping === "json" &&
                            jsonNames.map((segment, index) =>
                                field(`Segment ${index + 1}`, segment),
                            )}
                        {typeSettings}
                    </FormSection>
                    {children}
                </KeyboardAwareScrollView>
            );
        }

        return (
            <KeyboardAwareScrollView
                ref={scrollRef}
                bottomOffset={keyboardOffset}
                keyboardShouldPersistTaps="handled"
                style={styles.screen}
                contentContainerStyle={styles.content}>
                <FormSection
                    title={mode === "create" ? "Create operation" : undefined}
                    helper={
                        mode === "create"
                            ? "Define the topic and values for this device operation."
                            : undefined
                    }
                    actions={mode === "edit" && submitAction}>
                    <Input
                        variant="auth"
                        title="Name"
                        placeholder="Operation name"
                        value={name}
                        setValue={change(setName)}
                        error={submitted ? nameError : ""}
                        inputRef={nameInput}
                        editable={!disabled}
                        accessibilityState={{ busy }}
                        returnKeyType="done"
                    />
                    {canChooseTopic ? (
                        <View style={styles.field}>
                            <DataPointSelector
                                deviceId={deviceId ?? ""}
                                topic={topic}
                                onSelected={change((dataPoint: DataPoint) => {
                                    setTopic(dataPoint.topic);
                                    setDataPointId(dataPoint.id);
                                })}
                                error={submitted ? topicError : ""}
                                disabled={selectionDisabled}
                                triggerRef={topicInput}
                            />
                            {mode === "edit" && !topic && (
                                <Text style={[styles.error, { color: colors.error }]}>
                                    This operation isn't linked to a topic, so it receives no data.
                                </Text>
                            )}
                        </View>
                    ) : mode === "edit" ? (
                        field("Topic", topic || "Not linked to a topic")
                    ) : (
                        <Input
                            variant="auth"
                            title="Topic"
                            placeholder="home/sensor/temperature"
                            value={topic}
                            setValue={change(setTopic)}
                            error={submitted ? topicError : ""}
                            inputRef={typedTopicInput}
                            editable={!disabled}
                            accessibilityState={{ busy }}
                            autoCapitalize="none"
                            autoCorrect={false}
                            maxLength={MAX_TOPIC_LENGTH}
                            returnKeyType="done"
                        />
                    )}
                    {mode === "create" && (
                        <BottomSheetSelect
                            title="Operation type"
                            value={typeLabel}
                            disabled={selectionDisabled}
                            options={typeOptions.map((option) => ({
                                label: option.label,
                                selected: option.value === type,
                                onPress: () => change(setType)(option.value),
                            }))}
                        />
                    )}
                    <View style={styles.field}>
                        <BottomSheetSelect
                            title="Save on user action"
                            value={saveOnUserAction ? "Enabled" : "Disabled"}
                            disabled={selectionDisabled}
                            options={[
                                {
                                    label: "Enabled",
                                    selected: saveOnUserAction,
                                    onPress: () => change(setSaveOnUserAction)(true),
                                },
                                {
                                    label: "Disabled",
                                    selected: !saveOnUserAction,
                                    onPress: () => change(setSaveOnUserAction)(false),
                                },
                            ]}
                        />
                        <Text style={[styles.helper, { color: colors.authMuted }]}>
                            {saveOnUserAction
                                ? "Changes sync to all users immediately."
                                : "The device must retransmit before changes sync."}
                        </Text>
                    </View>
                    <BottomSheetSelect
                        title="Data mapping"
                        value={mapping === "json" ? "JSON" : "Plain text"}
                        disabled={selectionDisabled}
                        options={[
                            {
                                label: "Plain text",
                                selected: mapping === "text",
                                onPress: () =>
                                    change((value: string) => {
                                        jsonDraftValidRef.current = true;
                                        setJsonDraftValid(true);
                                        setMapping(value);
                                    })("text"),
                            },
                            {
                                label: "JSON",
                                selected: mapping === "json",
                                onPress: () => change(setMapping)("json"),
                            },
                        ]}
                    />
                    {mapping === "json" && (
                        <View style={styles.field}>
                            <JsonPathSelector
                                editable={!disabled}
                                disabled={busy}
                                jsonNames={jsonNames}
                                setJsonNames={change((next: string[]) => {
                                    jsonNamesRef.current = next;
                                    setJsonNames(next);
                                })}
                                onValidChange={(next) => {
                                    jsonDraftValidRef.current = next;
                                    setJsonDraftValid(next);
                                }}
                            />
                            {errorText(pathError)}
                        </View>
                    )}
                    {mode === "create" && type === "Boolean" && (
                        <View style={styles.field}>
                            <BooleanOperationForm
                                edit={false}
                                disabled={disabled || busy}
                                override={booleanOverride}
                                trueType={boolTrueType}
                                trueValue={boolTrueValue}
                                falseType={boolFalseType}
                                falseValue={boolFalseValue}
                                onOverrideChange={change(setBooleanOverride)}
                                onTrueTypeChange={change((value) => {
                                    setBoolTrueType(value);
                                    setBoolTrueValue(defaultBoolValue(value));
                                })}
                                onTrueValueChange={change(setBoolTrueValue)}
                                onFalseTypeChange={change((value) => {
                                    setBoolFalseType(value);
                                    setBoolFalseValue(defaultBoolValue(value));
                                })}
                                onFalseValueChange={change(setBoolFalseValue)}
                            />
                            {errorText(boolError)}
                        </View>
                    )}
                    {mode === "create" && (type === "Number" || type === "Integer") && (
                        <NumericOperationForm
                            edit={false}
                            disabled={disabled || busy}
                            showSeparator={type === "Number" && mapping === "text"}
                            separator={separator}
                            typeCheck={numericTypeCheck}
                            minValue={minValue}
                            maxValue={maxValue}
                            minValueError={submitted ? rangeError : ""}
                            onSeparatorChange={change(setSeparator)}
                            onTypeCheckChange={change(setNumericTypeCheck)}
                            onMinValueChange={change(setMinValue)}
                            onMaxValueChange={change(setMaxValue)}
                        />
                    )}
                    {mode === "create" && type === "Options" && (
                        <View style={styles.field}>
                            <OptionOperationForm disabled={disabled || busy} onChange={onChange} />
                            {errorText(optionError)}
                        </View>
                    )}
                </FormSection>
                {mode === "edit" && (
                    <ContentSection
                        title="Type and values"
                        helper="These are fixed after creation."
                        separated>
                        <View style={styles.fixed}>
                            {field("Operation type", typeLabel)}
                            {typeSettings}
                        </View>
                    </ContentSection>
                )}
                {children}
                {mode === "create" && <View style={styles.actions}>{submitAction}</View>}
            </KeyboardAwareScrollView>
        );
    },
);

const OperationForm = React.forwardRef<OperationFormHandle, OperationFormProps>(
    function OperationForm(props, ref) {
        return (
            <OperationFormProvider>
                <OperationFormInternal {...props} ref={ref} />
            </OperationFormProvider>
        );
    },
);
export default OperationForm;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    content: {
        flexGrow: 1,
        width: "100%",
        maxWidth: 448,
        alignSelf: "center",
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 16,
    },
    actions: { marginTop: "auto", paddingTop: 32, gap: 12 },
    field: { gap: 6 },
    fixed: { gap: 16, paddingTop: 8 },
    helper: { fontSize: 14, lineHeight: 20 },
    summary: { gap: 4 },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
    value: { fontSize: 16, lineHeight: 24 },
    error: { fontSize: 14, lineHeight: 20 },
});
