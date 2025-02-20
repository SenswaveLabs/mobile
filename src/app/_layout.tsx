import { SessionProvider } from "@/contexts/SessionProvider";
import { ThemeProvider, useTheme } from "@/contexts/ThemeProvider";
import { Slot } from "expo-router";
import React from "react";
import { View } from "react-native";
import { RootSiblingParent } from "react-native-root-siblings";
import { ToastProvider } from "@/contexts/ToastProvider";

function RootLayoutInner() {
    const theme = useTheme();

    return (
        <View style={{ flex: 1, backgroundColor: theme.current.colors.background }}>
            <Slot />
        </View>
    );
}

export default function RootLayout() {
    return (
        <RootSiblingParent>
            <ToastProvider>
                <SessionProvider>
                    <ThemeProvider>
                        <RootLayoutInner />
                    </ThemeProvider>
                </SessionProvider>
            </ToastProvider>
        </RootSiblingParent>
    );
}
