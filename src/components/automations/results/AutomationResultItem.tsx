import React from 'react';
import Text from "@/components/common/Text";
import { View, StyleSheet } from "react-native";
import { AutomationResultDto } from '@/types/AutomationsTypes';
import { useTheme } from '@/contexts/ThemeProvider';

interface AutomationResultItemProps {
    item: AutomationResultDto | undefined;
}

export default function AutomationResultItem({ item }: AutomationResultItemProps) {
    const theme = useTheme();

    return (
        <View style={{backgroundColor: theme.current.colors.primary, ...styles.wrapper}}>
            <View style={{width: "60%"}}>
                <Text size={"medium"} color={"onPrimary"}>{item?.operationName}</Text>
            </View>
            <View style={{width: "20%"}}></View>
            {/* TODO: Don't know what to set here */}
            <View style={{width: "10%"}}>
                <Text size={"medium"} color={"onPrimary"}>?</Text>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    wrapper: {
        display: 'flex',
        flexDirection: 'row',
        paddingVertical: 8,
        paddingHorizontal: 30,
    }
});
