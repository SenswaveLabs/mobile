import React from 'react';
import Text from "@/components/common/Text";
import { View, StyleSheet } from "react-native";
import { AutomationConditionDto } from '@/types/AutomationsTypes';
import { useTheme } from '@/contexts/ThemeProvider';

interface AutomationConditionItemProps {
    item: AutomationConditionDto | undefined;
}

const isOnToDisplay = (isOn: boolean) => isOn ? 'isOn' : 'isOff';

export default function AutomationConditionItem({ item }: AutomationConditionItemProps) {
    const theme = useTheme();
    
    const renderConfigurationDisplay = () => {
        if (item?.conditionType === 'BooleanCondition' && item?.conditionConfiguration) {
            const config = item.conditionConfiguration as { isOn: boolean };
            return (
                <Text size={"medium"} color={"onPrimary"}>
                    {isOnToDisplay(config.isOn)}
                </Text>
            );
        }
        return null;
    };

    return (
        <View style={{backgroundColor: theme.current.colors.primary, ...styles.wrapper}}>
            <View style={{width: "60%"}}>
                <Text size={"medium"} color={"onPrimary"}>{item?.operationName}</Text>
            </View>
            <View style={{width: "20%"}}></View>
            <View style={{width: "10%"}}>
                {renderConfigurationDisplay()}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        display: 'flex',
        flexDirection: 'row',
        paddingVertical: 10,
        paddingHorizontal: 30,
    }
});
