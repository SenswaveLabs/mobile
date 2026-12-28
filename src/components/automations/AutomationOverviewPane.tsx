import Icon, { AllIcons } from "@/components/common/Icon";
import IconSelector from "@/components/common/IconSelector";
import Input from "@/components/common/Input";
import { Text } from "@/components/ui/text";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTheme } from "@/contexts/ThemeProvider";
import { AutomationRunLimits } from "@/types/AutomationsTypes";
import { dailyLimitReached, RuleSummary, runsTodayText } from "@/utils/automationRules";
import { Check } from "lucide-react-native";
import React, { FC, RefObject } from "react";
import { Pressable, StyleSheet, View, type TextInputInstance } from "react-native";

export type AutomationRuleTab = "triggers" | "conditions" | "results";

interface AutomationOverviewPaneProps {
    mode: "create" | "details";
    summary: RuleSummary;
    /** Details only: "Last run …" or "Has not run yet". */
    lastRun?: string;
    /** Details only: daily runs and the pause between runs. */
    runLimits?: AutomationRunLimits;
    name: string;
    nameError: string;
    icon: string;
    isEnabled: boolean;
    /** No field can change: read-only role, or the form was accepted. */
    viewOnly: boolean;
    pending: boolean;
    inputRef: RefObject<TextInputInstance | null>;
    onOpenTab(tab: AutomationRuleTab): void;
    onName(value: string): void;
    onIcon(value: string): void;
    onEnabled(value: boolean): void;
    onSubmitName(): void;
}

const rows: { tab: AutomationRuleTab; label: string; key: keyof RuleSummary }[] = [
    { tab: "triggers", label: "When", key: "when" },
    { tab: "conditions", label: "If", key: "if" },
    { tab: "results", label: "Then", key: "then" },
];

const AutomationOverviewPane: FC<AutomationOverviewPaneProps> = ({
    mode,
    summary,
    lastRun,
    runLimits,
    name,
    nameError,
    icon,
    isEnabled,
    viewOnly,
    pending,
    inputRef,
    onOpenTab,
    onName,
    onIcon,
    onEnabled,
    onSubmitName,
}) => {
    const { colors } = useTheme().current;

    return (
        <>
            <View style={styles.group}>
                <View>
                    {rows.map((row, index) => (
                        <Pressable
                            key={row.tab}
                            cssInterop={false}
                            accessibilityRole="button"
                            accessibilityLabel={`${row.label}: ${summary[row.key]}`}
                            accessibilityHint={`Opens ${row.tab}`}
                            onPress={() => onOpenTab(row.tab)}
                            style={({ pressed }) => [
                                styles.rule,
                                {
                                    borderBottomColor: colors.deviceTileBorder,
                                    borderBottomWidth:
                                        index === rows.length - 1 ? 0 : StyleSheet.hairlineWidth,
                                },
                                pressed && styles.pressed,
                            ]}>
                            <Text style={[styles.ruleLabel, { color: colors.authMuted }]}>
                                {row.label}
                            </Text>
                            <Text style={[styles.ruleText, { color: colors.authForeground }]}>
                                {summary[row.key]}
                            </Text>
                            <Icon icon="chevron-forward-outline" size={20} color="onBackground" />
                        </Pressable>
                    ))}
                </View>
                {!!lastRun && (
                    <Text style={[styles.lastRun, { color: colors.authMuted }]}>{lastRun}</Text>
                )}
                {!!runLimits && (
                    <Text style={[styles.lastRun, { color: colors.authMuted }]}>
                        {`${runsTodayText(runLimits)}. Waits ${runLimits.cooldownSeconds} s between runs.`}
                    </Text>
                )}
                {dailyLimitReached(runLimits) && (
                    <Text
                        accessibilityRole="alert"
                        style={[styles.lastRun, { color: colors.error }]}>
                        Daily run limit reached. It runs again tomorrow (UTC).
                    </Text>
                )}
            </View>
            <Input
                title="Name"
                placeholder="Automation name"
                value={name}
                setValue={onName}
                error={nameError}
                variant="auth"
                inputRef={inputRef}
                editable={!viewOnly}
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={onSubmitName}
            />
            <IconSelector
                defaultIcon={icon}
                iconList={AllIcons}
                variant="brand"
                disabled={viewOnly || pending}
                onIconSelected={onIcon}
            />
            {mode === "details" && (
                <View style={styles.group}>
                    <Text
                        accessibilityRole="header"
                        style={[styles.fieldTitle, { color: colors.authForeground }]}>
                        State
                    </Text>
                    {viewOnly ? (
                        <Text style={{ color: colors.authForeground }}>
                            {isEnabled ? "Enabled" : "Disabled"}
                        </Text>
                    ) : (
                        <ToggleGroup
                            type="single"
                            variant="outline"
                            value={isEnabled ? "Enabled" : "Disabled"}
                            accessibilityLabel="Automation state"
                            className="w-full rounded-lg"
                            onValueChange={(value) => {
                                if (value === "Enabled" || value === "Disabled")
                                    onEnabled(value === "Enabled");
                            }}>
                            {(["Enabled", "Disabled"] as const).map((value, index) => {
                                const selected = isEnabled === (value === "Enabled");
                                return (
                                    <ToggleGroupItem
                                        key={value}
                                        value={value}
                                        isFirst={index === 0}
                                        isLast={index === 1}
                                        className="flex-1"
                                        accessibilityLabel={value}
                                        accessibilityState={{ selected }}
                                        disabled={pending}
                                        style={[
                                            styles.choice,
                                            {
                                                backgroundColor: selected
                                                    ? colors.authPrimary
                                                    : colors.authBackground,
                                                borderColor: selected
                                                    ? colors.authOnPrimary
                                                    : colors.authBorder,
                                                borderWidth: selected ? 2 : 1,
                                            },
                                        ]}>
                                        {selected && (
                                            <Check size={16} color={colors.authOnPrimary} />
                                        )}
                                        <Text
                                            style={[
                                                styles.choiceLabel,
                                                {
                                                    color: selected
                                                        ? colors.authOnPrimary
                                                        : colors.authForeground,
                                                },
                                            ]}>
                                            {value}
                                        </Text>
                                    </ToggleGroupItem>
                                );
                            })}
                        </ToggleGroup>
                    )}
                </View>
            )}
        </>
    );
};

export default AutomationOverviewPane;

const styles = StyleSheet.create({
    group: { gap: 8 },
    rule: {
        minHeight: 56,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 8,
    },
    pressed: { opacity: 0.72 },
    ruleLabel: {
        width: 48,
        fontSize: 12,
        lineHeight: 16,
        fontWeight: "600",
        textTransform: "uppercase",
    },
    ruleText: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 24 },
    lastRun: { fontSize: 14, lineHeight: 20 },
    fieldTitle: { fontSize: 16, lineHeight: 24, fontWeight: "600" },
    choice: {
        flex: 1,
        minWidth: 0,
        minHeight: 48,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        paddingHorizontal: 8,
        paddingVertical: 10,
    },
    choiceLabel: { flexShrink: 1, textAlign: "center" },
});
