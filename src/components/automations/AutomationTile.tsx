import React from "react";
import { Pressable, Text, StyleSheet, Dimensions, View, Alert } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import Icon from "@/components/common/Icon";
import { AutomationDto } from "@/types/AutomationsTypes";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useAutomationList } from "@/contexts/custom/AutomationListProvider";
import { useRouter } from "expo-router";
import { shadowStyles } from "@/styles/shadowStyles";


const screenWidth = Dimensions.get("window").width;
const borderRadius = 12;
const distanceFromBorder = 15;
const automationDeleteUrl = "v1/automations/";

interface AutomationTileProps {
    automationId: string;
    automationIcon: string;
    automationName: string;
    automationIsEnabled?: boolean;

    isPressDisabled: boolean
}

export default function AutomationTile({ 
    automationId,
    automationIcon,
    automationName,
    automationIsEnabled,
    isPressDisabled }: AutomationTileProps) {

    const theme = useTheme();
    const httpClient = useHttpClient();
    const toast = useToast();
    const automations = useAutomationList();
    const router = useRouter();

    const deleteAutomation = async () => {
        console.log("[AutomationTile] Delete Automation trigger");
        const response = await httpClient.delete(`${automationDeleteUrl}${automationId}`);

        if (response.isSuccess) {
            toast.success("Automation deleted successfully.");
            await automations.refresh();
        } else {
            toast.error("Failed to delete automation.");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    const onPress = () => {
        if (isPressDisabled){
            console.log("[AutomationTile] Press is disabled");
            return;
        }
        
        console.log("[AutomationTile] Pressable was pressed!");
        router.push({
            pathname: "automation/details",
            params: { automationId: automationId }
        })
    };

    const longPress = () => {
        if (isPressDisabled){
            console.log("[AutomationTile] Press is disabled");
            return;
        }

        console.log("[AutomationTile] Long Press Triggered");
        Alert.alert("Device Actions", `Please select operation you want to make.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: deleteAutomation },
        ]);
    };

    return (
        <View style={[ 
            styles.wrapper,
            {backgroundColor: theme.current.colors.primary },
            shadowStyles.default]}>
            <Pressable onPress={onPress} onLongPress={longPress} style={styles.presable}>
                <View style={styles.iconContainer}>
                    <Icon icon={automationIcon} size={40} color={"onPrimary"} />
                </View>
                <View style={styles.textContainer}>
                    <Text style={styles.textStyle}>{automationName}</Text>
                </View>
                <View
                    style={{
                        ...styles.enabledContainer,
                        backgroundColor: automationIsEnabled
                            ? theme.current.colors.success
                            : theme.current.colors.error,
                    }}></View>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        width: screenWidth - 2 * distanceFromBorder,
        height: 70,
        marginHorizontal: 10,
        marginTop: 10,
        flexDirection: "row",
        borderRadius: 12,
    },
    presable: {
        flexDirection: "row",
        borderRadius: borderRadius,
    },
    iconContainer: {
        padding: 10,
        height: "100%",
        width: "20%",
        alignItems: "center",
        justifyContent: "center",
    },
    textContainer: {
        width: "75%",
        justifyContent: "center",
    },
    textStyle: {
        fontSize: 20,
        fontWeight: 300,
    },
    enabledContainer: {
        width: "6%",
        borderTopRightRadius: borderRadius,
        borderBottomRightRadius: borderRadius,
    },
});
