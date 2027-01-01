import React, { FC } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/contexts/ThemeProvider";
import SenswaveModal from "./SenswaveModal";
import Icon from "./Icon";
import { useWhatsNew } from "@/hooks/useWhatsNew";

type ChangeEntry = {
    icon: string;
    title: string;
    description: string;
};

const CHANGES: ChangeEntry[] = [
    {
        icon: "sparkles-outline",
        title: "New Design",
        description:
            "The whole app has a new look and a new icon, with clearer screens, forms and messages in light and dark theme.",
    },
    {
        icon: "flash-outline",
        title: "Automation Triggers",
        description:
            "Choose which operations trigger an automation. Conditions must all match, and results can set switches, numbers, text, colors and options.",
    },
    {
        icon: "timer-outline",
        title: "Automation Limits",
        description:
            "The automation list shows how many runs your home has used today, and each automation shows its own runs and cooldown.",
    },
    {
        icon: "alert-outline",
        title: "Automations to Review",
        description:
            "When a deleted operation stops an automation, the list marks it as Needs review and its details say what to fix.",
    },
    {
        icon: "people-outline",
        title: "Share a Single Device",
        description:
            "Home owners can give a person different access to one device in the Sharing tab of the device settings.",
    },
    {
        icon: "create-outline",
        title: "Edit Widgets",
        description: "Change the name and settings of a widget without creating it again.",
    },
    {
        icon: "construct-outline",
        title: "Edit Operations",
        description:
            "Change the name, topic and data mapping of an operation and keep its history and widgets.",
    },
    {
        icon: "list-outline",
        title: "Choose a Topic",
        description:
            "Pick an existing topic of your data source when you add an operation, or create a new one.",
    },
    {
        icon: "grid-outline",
        title: "New Home Screen",
        description:
            "Switch between Devices and Automations with the tabs at the bottom. Home settings are behind the gear at the top.",
    },
    {
        icon: "phone-portrait-outline",
        title: "Device Settings",
        description:
            "Dashboards now fill the device screen. Change their layout and manage widgets in the device settings.",
    },
    {
        icon: "trash-outline",
        title: "Clearer Deletes",
        description:
            "Before you delete something, the app says what is removed with it and what stops working.",
    },
    {
        icon: "person-outline",
        title: "My Profile",
        description:
            "Your account, data sources and app information are now together in one place.",
    },
    {
        icon: "shield-checkmark-outline",
        title: "Stay Signed In",
        description: "Remember me now keeps you signed in after the app restarts.",
    },
];

export const WhatsNewModal: FC = () => {
    const { colors } = useTheme().current;
    const { show, dismiss } = useWhatsNew();

    return (
        <SenswaveModal visible={show} onClose={dismiss} title="What's New">
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {CHANGES.map((entry) => (
                    <View key={entry.title} style={styles.entry}>
                        <Icon icon={entry.icon} size={28} color="brand" />
                        <View style={styles.entryText}>
                            <Text style={[styles.title, { color: colors.authForeground }]}>
                                {entry.title}
                            </Text>
                            <Text style={[styles.description, { color: colors.authMuted }]}>
                                {entry.description}
                            </Text>
                        </View>
                    </View>
                ))}
            </ScrollView>
        </SenswaveModal>
    );
};

const styles = StyleSheet.create({
    title: { fontSize: 16, lineHeight: 24, fontWeight: "600" },
    description: { fontSize: 14, lineHeight: 20 },
    content: {
        paddingTop: 8,
        gap: 24,
    },
    entry: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 14,
    },
    entryText: {
        flex: 1,
        gap: 4,
    },
});
