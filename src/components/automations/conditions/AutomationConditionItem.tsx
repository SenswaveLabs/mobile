import React from "react";
import Text from "@/components/common/Text";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import { AutomationConditionDto } from "@/types/AutomationsTypes";
import { useTheme } from "@/contexts/ThemeProvider";
import Icon from "@/components/common/Icon";
import { useRouter } from "expo-router";

interface AutomationConditionItemProps {
    item: AutomationConditionDto | undefined;
    automationId?: string;
}

const isOnToDisplay = (isOn: boolean) => (isOn ? "isOn" : "isOff");

export default function AutomationConditionItem({
    item,
    automationId,
}: AutomationConditionItemProps) {
    const theme = useTheme();
    const router = useRouter();

    const renderConfigurationDisplay = () => {
        if (!item?.conditionConfiguration) return null;

        if (item?.conditionType === "BooleanCondition") {
            const config = item.conditionConfiguration as { isOn: boolean };
            return (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={{ width: "70%" }}></View>
                    <Text size={"medium"} color={"onPrimary"}>
                        {" "}
                        {isOnToDisplay(config.isOn)}{" "}
                    </Text>
                </View>
            );
        } else if (item?.conditionType === "TextCondition") {
            const config = item.conditionConfiguration as { requiredValue: string };
            return (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={{ width: "40%" }}></View>
                    <Text size={"medium"} color={"onPrimary"}>
                        equals
                    </Text>
                    <Text size={"medium"} color={"onPrimary"}>
                        {config.requiredValue}
                    </Text>
                </View>
            );
        } else if (item?.conditionType === "NumberCondition") {
            // TODO: Check if this working after implementing NumberCondition
            const config = item.conditionConfiguration as { minValue: number; maxValue: number };
            return (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={{ width: "40%" }}></View>
                    <Text size={"medium"} color={"onPrimary"}>
                        {config.minValue}
                    </Text>
                    <Text size={"medium"} color={"onPrimary"}>
                        X
                    </Text>
                    <Text size={"medium"} color={"onPrimary"}>
                        &lt;
                    </Text>
                    <Text size={"medium"} color={"onPrimary"}>
                        {config.maxValue}
                    </Text>
                </View>
            );
        }
        return null;
    };

    const loadAddConditionPage = () => {
        router.push({
            pathname: "automation/conditions/add",
            params: { automationId: automationId },
        });
    };

    if (!item) {
        return (
            <View style={{ backgroundColor: theme.current.colors.primary, ...styles.wrapper }}>
                <TouchableOpacity
                    onPress={loadAddConditionPage}
                    style={{ alignItems: "center", flexDirection: "row" }}>
                    <View style={{ width: "70%" }}>
                        <Text size={"medium"} color={"onPrimary"}>
                            Add Automation Condition
                        </Text>
                    </View>
                    <View style={{ width: "10%" }}></View>
                    <View style={{ width: "20%" }}>
                        <Icon icon="add-outline" size={20} color="onPrimary" />
                    </View>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={{ backgroundColor: theme.current.colors.primary, ...styles.wrapper }}>
            <View style={{ width: "40%" }}>
                <Text size={"medium"} color={"onPrimary"}>
                    {item?.operationName}
                </Text>
            </View>
            <View style={{ width: "40%" }}>{renderConfigurationDisplay()}</View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        display: "flex",
        flexDirection: "row",
        paddingVertical: 10,
        paddingHorizontal: 30,
    },
});
