import Icon from "@/components/common/Icon";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import Text from "@/components/common/Text";
import { useTheme } from "@/contexts/ThemeProvider";
import { AutomationResultDto } from "@/types/AutomationsTypes";
import { hexColor, resultSummary } from "@/utils/automationValues";
import React, { FC } from "react";
import { StyleSheet, View } from "react-native";

interface AutomationResultItemProps {
    item: AutomationResultDto;
    canRemove: boolean;
    onRemove: () => void;
}

const AutomationResultItem: FC<AutomationResultItemProps> = ({ item, canRemove, onRemove }) => {
    const { colors } = useTheme().current;
    const swatch = hexColor(item.configuration.value);

    return (
        <View style={[styles.row, { borderBottomColor: colors.authBorder }]}>
            <View style={styles.text}>
                <Text color="onBackground" bold numberOfLines={0}>
                    {item.operationName}
                </Text>
                <View style={styles.value}>
                    {swatch !== undefined && (
                        <View
                            accessible={false}
                            style={[
                                styles.swatch,
                                { backgroundColor: swatch, borderColor: colors.authBorder },
                            ]}
                        />
                    )}
                    <Text color="onBackground" numberOfLines={0} style={styles.valueText}>
                        {resultSummary(item)}
                    </Text>
                </View>
            </View>
            {canRemove && (
                <SectionHeaderAction
                    label="Remove"
                    accessibilityLabel={`Remove ${item.operationName} result`}
                    icon={<Icon icon="trash-outline" size={18} color="onBackground" />}
                    onPress={onRemove}
                />
            )}
        </View>
    );
};

export default AutomationResultItem;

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
    value: { flexDirection: "row", alignItems: "center", gap: 8 },
    valueText: { flexShrink: 1 },
    swatch: {
        width: 16,
        height: 16,
        borderRadius: 4,
        borderWidth: StyleSheet.hairlineWidth,
    },
});
