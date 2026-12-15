import SimlpleItemList, { SimpleListItem } from "@/components/common/SimpleItemList";
import Text from "@/components/common/Text";
import React, { FC, useState } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import Constants from "expo-constants";
import { useRouter } from "expo-router";

const AppInformation: FC = () => {
    const router = useRouter();

    const contactEmail = process.env.EXPO_PUBLIC_CONTACT_EMAIL;
    const [mailFailed, setMailFailed] = useState(false);

    const openMail = async () => {
        setMailFailed(false);
        try {
            await Linking.openURL(`mailto:${contactEmail}`);
        } catch {
            setMailFailed(true);
        }
    };

    const itemList: SimpleListItem[] = [
        {
            icon: "phone-portrait-outline",
            name: "App version",
            value: Constants.expoConfig?.version,
        },
        {
            icon: "git-branch-outline",
            name: "Minimum API version",
            value: process.env.EXPO_PUBLIC_MINIMAL_API_VERSION,
        },
        {
            icon: "mail-outline",
            name: "Contact email",
            value: contactEmail,
            onClick: contactEmail ? () => void openMail() : undefined,
        },
        {
            icon: "document-text-outline",
            name: "Terms and conditions",
            onClick: () => {
                router.push("user/terms");
            },
        },
        {
            icon: "shield-checkmark-outline",
            name: "Privacy policy",
            onClick: () => {
                router.push("user/privacy");
            },
        },
    ];

    return (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
            <View style={styles.content}>
                <SimlpleItemList items={itemList} />
                {mailFailed && (
                    <Text
                        accessibilityRole="alert"
                        accessibilityLiveRegion="polite"
                        size="small"
                        style={styles.mailFailed}>
                        No email app found. Hold the address to copy it.
                    </Text>
                )}
            </View>
        </ScrollView>
    );
};

export default AppInformation;

const styles = StyleSheet.create({
    scroll: { flex: 1 },
    container: {
        flexGrow: 1,
        alignItems: "center",
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 16,
    },
    content: { width: "100%", maxWidth: 448 },
    mailFailed: { paddingHorizontal: 12, paddingTop: 12 },
});
