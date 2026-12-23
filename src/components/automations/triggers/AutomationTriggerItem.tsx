import Icon from "@/components/common/Icon";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import Text from "@/components/common/Text";
import { useTheme } from "@/contexts/ThemeProvider";
import { AutomationTriggerDto } from "@/types/AutomationsTypes";
import { triggerTitle } from "@/utils/automationRules";
import React, { FC } from "react";
import { StyleSheet, View } from "react-native";

interface AutomationTriggerItemProps {
    item: AutomationTriggerDto;
    canRemove: boolean;
    onRemove: () => void;
}

const AutomationTriggerItem: FC<AutomationTriggerItemProps> = ({ item, canRemove, onRemove }) => {
    const { colors } = useTheme().current;
    const title = triggerTitle(item);

    return (
        <View style={[styles.row, { borderBottomColor: colors.authBorder }]}>
            <View style={styles.text}>
                <Text color="onBackground" bold numberOfLines={0}>
                    {title}
                </Text>
                <Text color="onBackground" numberOfLines={0}>
                    {item.type === "Operation" ? "When the value changes" : item.type}
                </Text>
            </View>
            {canRemove && (
                <SectionHeaderAction
                    label="Remove"
                    accessibilityLabel={`Remove ${title} trigger`}
                    icon={<Icon icon="trash-outline" size={18} color="onBackground" />}
                    onPress={onRemove}
                />
            )}
        </View>
    );
};

export default AutomationTriggerItem;

const styles = StyleSheet.create({
    row: {
        width: "100%",
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingVertical: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    text: { flex: 1, minWidth: 0, gap: 2 },
});
