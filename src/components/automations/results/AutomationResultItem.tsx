import Icon from "@/components/common/Icon";
import SectionHeaderAction from "@/components/common/SectionHeaderAction";
import Text from "@/components/common/Text";
import { useTheme } from "@/contexts/ThemeProvider";
import { AutomationResultDto } from "@/types/AutomationsTypes";
import React, { FC } from "react";
import { brokenChildMessage } from "@/utils/automationReview";
import { StyleSheet, View } from "react-native";

interface AutomationResultItemProps {
    item: AutomationResultDto;
    canRemove: boolean;
    onRemove: () => void;
    onDeleteBroken?: () => void;
}

const AutomationResultItem: FC<AutomationResultItemProps> = ({
    item,
    canRemove,
    onRemove,
    onDeleteBroken,
}) => {
    const { colors } = useTheme().current;
    const broken = item.operationMissing === true;
    const title = broken ? "Operation not found" : item.operationName;

    return (
        <View
            style={[
                styles.row,
                { borderBottomColor: colors.authBorder },
                broken && [styles.broken, { borderColor: colors.error }],
            ]}>
            <View style={styles.text}>
                <Text
                    color="onBackground"
                    bold
                    numberOfLines={0}
                    style={broken ? { color: colors.error } : undefined}>
                    {title}
                </Text>
                <Text color="onBackground" numberOfLines={0}>
                    Value: {String(item.valueToSend)}
                </Text>
                {broken && (
                    <Text
                        numberOfLines={0}
                        accessibilityRole="alert"
                        style={{ color: colors.error }}>
                        {brokenChildMessage("result")}
                    </Text>
                )}
            </View>
            {onDeleteBroken && (
                <SectionHeaderAction
                    label="Delete"
                    accessibilityLabel={`Delete broken result`}
                    icon={<Icon icon="trash-outline" size={18} color="error" />}
                    onPress={onDeleteBroken}
                />
            )}
            {canRemove && (
                <SectionHeaderAction
                    label="Remove"
                    accessibilityLabel={`Remove ${title} result`}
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
    broken: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, marginVertical: 4 },
});
