import ContentSection from "@/components/common/ContentSection";
import Icon from "@/components/common/Icon";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import Text from "@/components/common/Text";
import AutomationTriggerItem from "@/components/automations/triggers/AutomationTriggerItem";
import { useAutomation } from "@/contexts/custom/AutomationProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { AutomationTriggerDto } from "@/types/AutomationsTypes";
import { AUTOMATION_CHILD_LIMIT } from "@/utils/automationRules";
import { useRouter } from "expo-router";
import React, { FC, useRef } from "react";
import { FlatList, StyleSheet, View } from "react-native";

interface AutomationTriggersProps {
    triggers: AutomationTriggerDto[];
    sessionToken: string;
    automationId?: string;
    mode: "create" | "details";
    canAdd: boolean;
    disabled: boolean;
    /** Removes a saved trigger; the last one stays, because an automation needs a trigger. */
    onRemoveSaved?: (id: string) => void;
}

const AutomationTriggers: FC<AutomationTriggersProps> = ({
    triggers,
    sessionToken,
    automationId,
    mode,
    canAdd,
    disabled,
    onRemoveSaved,
}) => {
    const automation = useAutomation();
    const homes = useHomes();
    const router = useRouter();
    const automationRef = useRef(automation);
    const homesRef = useRef(homes);
    const canAddRef = useRef(canAdd);
    const disabledRef = useRef(disabled);
    automationRef.current = automation;
    homesRef.current = homes;
    canAddRef.current = canAdd;
    disabledRef.current = disabled;
    const full = triggers.length >= AUTOMATION_CHILD_LIMIT;
    const allowed = () =>
        canAddRef.current &&
        !disabledRef.current &&
        automationRef.current.isCurrentSession(sessionToken) &&
        (homesRef.current.current?.isOwner === true ||
            homesRef.current.current?.canManage === true);
    const add = () => {
        if (!allowed() || full) return;
        router.push({
            pathname: "/automation/triggers/add",
            params: { sessionToken, ...(automationId && { automationId }) },
        });
    };
    const remove = (index: number) => {
        if (mode !== "create" || !allowed()) return;
        automationRef.current.removeDraftTrigger(sessionToken, index);
    };
    const canRemoveSaved = mode === "details" && !!onRemoveSaved && !disabled && canAdd;
    const helper =
        mode === "create"
            ? `Runs when any of these values changes. ${triggers.length} of 7 added.`
            : "Runs when any of these values changes.";

    return (
        <ContentSection
            title="Triggers"
            helper={helper}
            headerAction={
                canAdd ? (
                    <SectionHeaderAction
                        label="Add trigger"
                        accessibilityLabel="Add trigger"
                        icon={<Icon icon="add-outline" size={20} color="onBackground" />}
                        disabled={disabled || full}
                        onPress={add}
                    />
                ) : undefined
            }>
            {triggers.length === 0 ? (
                <Text color="onBackground">No triggers yet.</Text>
            ) : (
                <FlatList
                    data={triggers}
                    renderItem={({ item, index }) => {
                        const savedId = canRemoveSaved && triggers.length > 1 ? item.id : undefined;
                        return (
                            <AutomationTriggerItem
                                item={item}
                                canRemove={mode === "create" ? allowed() : !!savedId}
                                onRemove={() =>
                                    savedId ? onRemoveSaved?.(savedId) : remove(index)
                                }
                            />
                        );
                    }}
                    keyExtractor={(item, index) => `${item.operationId}-${index}`}
                    scrollEnabled={false}
                    style={styles.list}
                    ItemSeparatorComponent={() => <View style={styles.separator} />}
                />
            )}
            {canRemoveSaved && triggers.length === 1 && (
                <Text color="onBackground" numberOfLines={0} style={styles.lastOne}>
                    Add another trigger before you remove this one.
                </Text>
            )}
        </ContentSection>
    );
};

export default AutomationTriggers;

const styles = StyleSheet.create({
    list: { width: "100%" },
    separator: { height: StyleSheet.hairlineWidth, backgroundColor: "transparent" },
    lastOne: { marginTop: 8, fontSize: 14, lineHeight: 20 },
});
