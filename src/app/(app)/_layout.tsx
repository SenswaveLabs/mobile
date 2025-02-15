import { useSession } from "@/contexts/SessionProvider";
import { Redirect, Stack } from "expo-router";
import React from "react";
import { Text } from "react-native";

export default function AppLayout() {
    const session = useSession();

    if (session.session.loading) {
        console.debug("[App Layout] Loading...");
        return <Text>Loading...</Text>;
    }

    if (!session.session.authenticated) {
        console.debug("[App Layout] Redirect to start...");
        return <Redirect href="start" />;
    }

    console.debug("[App Layout] Entering main application...");

    return <Stack></Stack>;
}
