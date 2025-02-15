import { SessionProvider } from "@/contexts/SessionProvider";
import { ThemeProvider } from "@/contexts/ThemeProvider";
import { Slot } from "expo-router";
import React from "react";

export default function RootLayout() {
    return (
        <SessionProvider>
            <ThemeProvider>
                <Slot />
            </ThemeProvider>
        </SessionProvider>
    );
}
