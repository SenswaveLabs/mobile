import Button from "@/components/common/Button";
import FormSection from "@/components/common/FormSection";
import TabBar, { TabBarItem } from "@/components/common/TabBar";
import AutomationOverviewPane from "@/components/automations/AutomationOverviewPane";
import AutomationConditions from "@/components/automations/conditions/AutomationConditions";
import AutomationResults from "@/components/automations/results/AutomationResults";
import AutomationTriggers from "@/components/automations/triggers/AutomationTriggers";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";
import { useAutomation } from "@/contexts/custom/AutomationProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { keyboardOffset } from "@/styles/defaultStyles";
import {
    AutomationFormValues,
    AutomationRunLimits,
    AutomationSession,
} from "@/types/AutomationsTypes";
import {
    AUTOMATION_CHILD_LIMIT,
    AutomationChildKind,
    lastRunText,
    ruleSummary,
} from "@/utils/automationRules";
import { CircleAlert } from "lucide-react-native";
import React, { FC, ReactNode, useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

export type AutomationTab = "overview" | "triggers" | "conditions" | "results";

const tabOrder: AutomationTab[] = ["overview", "triggers", "conditions", "results"];
const tabLabels: Record<AutomationTab, string> = {
    overview: "Overview",
    triggers: "Triggers",
    conditions: "Conditions",
    results: "Results",
};

export interface AutomationFormProps {
    mode: "create" | "details";
    sessionToken: string;
    initialValues: AutomationFormValues;
    readOnly: boolean;
    canAddChildren: boolean;
    pending: boolean;
    accepted?: boolean;
    actionError?: string;
    footer?: ReactNode;
    /** Shown above the tabs, e.g. that a saved automation has no trigger. */
    notice?: ReactNode;
    /** Details only; missing or null until the automation has run. */
    lastTriggeredAtUtc?: string | null;
    /** Details only: the automation's cooldown and daily runs. */
    runLimits?: AutomationRunLimits;
    /** Details only: removes a saved trigger, condition or result. */
    onRemoveSavedChild?: (kind: AutomationChildKind, id: string) => void;
    onSubmit(values: AutomationFormValues): Promise<void>;
}

const nameProblem = (value: string) => {
    const length = value.trim().length;
    if (length === 0) return "Name is required.";
    return length < 3 || length > 64 ? "Use 3–64 characters." : "";
};

/** The first problem of each create tab; an empty text means the tab is complete. */
const createProblems = (
    name: string,
    session: Pick<AutomationSession, "triggers" | "conditions" | "results"> | undefined,
): Record<AutomationTab, string> => {
    const triggers = session?.triggers.length ?? 0;
    const conditions = session?.conditions.length ?? 0;
    const results = session?.results.length ?? 0;
    return {
        overview: nameProblem(name),
        triggers:
            triggers === 0
                ? "Add at least one trigger."
                : triggers > AUTOMATION_CHILD_LIMIT
                  ? "Use no more than seven triggers."
                  : "",
        conditions: conditions > AUTOMATION_CHILD_LIMIT ? "Use no more than seven conditions." : "",
        results:
            results === 0
                ? "Add at least one result."
                : results > AUTOMATION_CHILD_LIMIT
                  ? "Use no more than seven results."
                  : "",
    };
};

const AutomationForm: FC<AutomationFormProps> = ({
    mode,
    sessionToken,
    initialValues,
    readOnly,
    canAddChildren,
    pending,
    accepted = false,
    actionError,
    footer,
    notice,
    lastTriggeredAtUtc,
    runLimits,
    onRemoveSavedChild,
    onSubmit,
}) => {
    const { colors } = useTheme().current;
    const homes = useHomes();
    const automation = useAutomation();
    const [name, setName] = useState(initialValues.name);
    const [icon, setIcon] = useState(initialValues.icon);
    const [isEnabled, setIsEnabled] = useState(initialValues.isEnabled);
    const [nameError, setNameError] = useState("");
    const [tab, setTab] = useState<AutomationTab>("overview");
    // Create tabs whose problems are shown: Next checks its own tab, Create checks all.
    const [checked, setChecked] = useState<AutomationTab[]>([]);
    const [localActionError, setLocalActionError] = useState("");
    const automationRef = useRef(automation);
    automationRef.current = automation;
    const draftRef = useRef(initialValues);
    const savedRef = useRef({ ...initialValues, name: initialValues.name.trim() });
    const previousInitialRef = useRef(initialValues);
    const inputRef = useRef<TextInputInstance>(null);
    const submitLock = useRef(false);
    const pendingRef = useRef(pending);
    const acceptedRef = useRef(accepted);
    const readOnlyRef = useRef(readOnly);
    const tabRef = useRef(tab);
    pendingRef.current = pending;
    acceptedRef.current = accepted;
    readOnlyRef.current = readOnly;
    tabRef.current = tab;
    draftRef.current = { name, icon, isEnabled };

    useEffect(() => {
        if (previousInitialRef.current === initialValues) return;
        const previous = previousInitialRef.current;
        const current = draftRef.current;
        const next = {
            name: current.name === previous.name ? initialValues.name : current.name,
            icon: current.icon === previous.icon ? initialValues.icon : current.icon,
            isEnabled:
                current.isEnabled === previous.isEnabled
                    ? initialValues.isEnabled
                    : current.isEnabled,
        };
        previousInitialRef.current = initialValues;
        savedRef.current = { ...initialValues, name: initialValues.name.trim() };
        draftRef.current = next;
        setName(next.name);
        setIcon(next.icon);
        setIsEnabled(next.isEnabled);
    }, [initialValues]);

    const currentSession = () => {
        const value = automationRef.current.session;
        return value?.token === sessionToken && automationRef.current.isCurrentSession(sessionToken)
            ? value
            : undefined;
    };
    const session = currentSession();
    const triggers = session?.triggers ?? [];
    const conditions = session?.conditions ?? [];
    const results = session?.results ?? [];
    const childAddAllowed = canAddChildren && !!session;
    const latest = () => draftRef.current;
    const hasDirtyChanges = () =>
        latest().name.trim() !== savedRef.current.name ||
        latest().icon !== savedRef.current.icon ||
        latest().isEnabled !== savedRef.current.isEnabled;
    const dirty = hasDirtyChanges();

    const editable = () => !readOnlyRef.current && !pendingRef.current && !acceptedRef.current;
    const change = (field: keyof AutomationFormValues, value: string | boolean) => {
        if (!editable()) return;
        const next = { ...latest(), [field]: value } as AutomationFormValues;
        draftRef.current = next;
        if (field === "name") {
            setName(value as string);
            setNameError("");
        } else if (field === "icon") setIcon(value as string);
        else setIsEnabled(value as boolean);
    };

    const openTab = (next: AutomationTab) => {
        tabRef.current = next;
        setTab(next);
    };
    const showNameProblem = (problem: string) => {
        setNameError(problem);
        openTab("overview");
        inputRef.current?.focus();
    };

    const next = () => {
        if (submitLock.current || !editable() || !currentSession()) return;
        const current = tabRef.current;
        const problem = createProblems(latest().name, currentSession())[current];
        setChecked((previous) => (previous.includes(current) ? previous : [...previous, current]));
        if (problem) {
            if (current === "overview") showNameProblem(problem);
            return;
        }
        openTab(tabOrder[tabOrder.indexOf(current) + 1] ?? "results");
    };

    const submit = async () => {
        if (submitLock.current || pendingRef.current || readOnlyRef.current) return;
        const activeSession = currentSession();
        if (!activeSession) return;
        if (!acceptedRef.current && mode === "details" && !hasDirtyChanges()) return;

        setLocalActionError("");
        if (!acceptedRef.current) {
            if (mode === "create") {
                const problems = createProblems(latest().name, activeSession);
                const invalid = tabOrder.find((key) => problems[key]);
                setChecked(tabOrder);
                if (invalid) {
                    if (invalid === "overview") showNameProblem(problems.overview);
                    else openTab(invalid);
                    return;
                }
            } else {
                const problem = nameProblem(latest().name);
                if (problem) {
                    showNameProblem(problem);
                    return;
                }
            }
        }

        submitLock.current = true;
        try {
            await onSubmit({ ...latest(), name: latest().name.trim() });
        } catch {
            setLocalActionError("Couldn't save this automation. Try again.");
        } finally {
            submitLock.current = false;
        }
    };

    const create = mode === "create";
    const lastStep = tab === "results";
    const viewOnly = readOnly || accepted;
    const childrenDisabled = pending || accepted || readOnly;
    const canSubmit = !!session && (!readOnly || accepted);
    const actionFeedback = actionError || localActionError;
    const problems = create ? createProblems(name, session) : undefined;
    const shownProblem = (key: AutomationTab) =>
        !accepted && problems && checked.includes(key) ? problems[key] : "";
    const helper = `Create an automation for ${homes.current?.name ?? "this home"}. New automations start enabled.`;

    const formAction = accepted
        ? "Return to automations"
        : !create
          ? "Save changes"
          : lastStep
            ? "Create automation"
            : "Next";
    const stepping = create && !accepted && !lastStep;
    const formActions = !readOnly && (
        <>
            {!!actionFeedback && (
                <Alert
                    icon={CircleAlert}
                    variant="destructive"
                    accessibilityRole="alert"
                    accessibilityLiveRegion="polite">
                    <AlertDescription>{actionFeedback}</AlertDescription>
                </Alert>
            )}
            <Button
                name={formAction}
                type="auth"
                loading={pending}
                disabled={!canSubmit || (!accepted && !create && !dirty)}
                onPress={stepping ? next : submit}
            />
        </>
    );

    const tabItems: TabBarItem<AutomationTab>[] = tabOrder.map((key) => {
        const attention = !!shownProblem(key);
        return {
            key,
            label: attention ? `${tabLabels[key]} •` : tabLabels[key],
            accessibilityLabel: attention ? `${tabLabels[key]}, needs attention` : tabLabels[key],
            ...(key === "conditions" && { grow: 1.15 }),
        };
    });
    const childProblem = (key: AutomationTab) =>
        !!shownProblem(key) && (
            <Text style={{ color: colors.error }} accessibilityRole="alert">
                {shownProblem(key)}
            </Text>
        );
    const removeSaved = (kind: AutomationChildKind) =>
        onRemoveSavedChild && ((id: string) => onRemoveSavedChild(kind, id));

    return (
        <View style={styles.screen}>
            {!!notice && <View style={styles.notice}>{notice}</View>}
            <TabBar
                items={tabItems}
                value={tab}
                onChange={openTab}
                accessibilityLabel="Automation sections"
            />
            <KeyboardAwareScrollView
                bottomOffset={keyboardOffset}
                keyboardShouldPersistTaps="handled"
                style={[styles.screen, { backgroundColor: colors.background }]}
                contentContainerStyle={styles.content}>
                <View style={create ? styles.createLayout : undefined}>
                    {tab === "overview" && (
                        <FormSection
                            title={create ? "Create automation" : undefined}
                            helper={create ? helper : undefined}
                            actions={create ? undefined : formActions}>
                            <AutomationOverviewPane
                                mode={mode}
                                summary={ruleSummary({ triggers, conditions, results })}
                                lastRun={create ? undefined : lastRunText(lastTriggeredAtUtc)}
                                runLimits={create ? undefined : runLimits}
                                name={name}
                                nameError={nameError}
                                icon={icon}
                                isEnabled={isEnabled}
                                viewOnly={viewOnly}
                                pending={pending}
                                inputRef={inputRef}
                                onOpenTab={openTab}
                                onName={(value) => change("name", value)}
                                onIcon={(value) => change("icon", value)}
                                onEnabled={(value) => change("isEnabled", value)}
                                onSubmitName={create ? next : submit}
                            />
                        </FormSection>
                    )}
                    {tab === "triggers" && (
                        <View style={styles.pane}>
                            <AutomationTriggers
                                triggers={triggers}
                                sessionToken={sessionToken}
                                automationId={session?.automationId}
                                mode={mode}
                                canAdd={childAddAllowed}
                                disabled={childrenDisabled}
                                onRemoveSaved={removeSaved("trigger")}
                            />
                            {childProblem("triggers")}
                        </View>
                    )}
                    {tab === "conditions" && (
                        <View style={styles.pane}>
                            <AutomationConditions
                                conditions={conditions}
                                sessionToken={sessionToken}
                                automationId={session?.automationId}
                                mode={mode}
                                canAdd={childAddAllowed}
                                disabled={childrenDisabled}
                                onRemoveSaved={removeSaved("condition")}
                            />
                            {childProblem("conditions")}
                        </View>
                    )}
                    {tab === "results" && (
                        <View style={styles.pane}>
                            <AutomationResults
                                results={results}
                                sessionToken={sessionToken}
                                automationId={session?.automationId}
                                mode={mode}
                                canAdd={childAddAllowed}
                                disabled={childrenDisabled}
                                onRemoveSaved={removeSaved("result")}
                            />
                            {childProblem("results")}
                        </View>
                    )}
                    {create && formActions && (
                        <View style={styles.createActions}>{formActions}</View>
                    )}
                </View>
                {tab === "overview" && footer}
            </KeyboardAwareScrollView>
        </View>
    );
};

export default AutomationForm;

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
    pane: { gap: 12 },
    notice: {
        width: "100%",
        maxWidth: 448,
        alignSelf: "center",
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 8,
    },
    createLayout: { flexGrow: 1 },
    createActions: { marginTop: "auto", paddingTop: 24, gap: 12 },
});
