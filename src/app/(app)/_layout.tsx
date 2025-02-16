import { useSession } from "@/contexts/SessionProvider";
import { Redirect, Stack } from "expo-router";
import React from "react";
import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
    duration: 1000,
    fade: true,
});

export default function AppLayout() {
    const session = useSession();

    if (session.session.loading) {
        console.debug("[App Layout] Loading...");
        return null;
    }

    SplashScreen.hide();

    if (!session.session.authenticated) {
        console.debug("[App Layout] Redirect to start...");
        return <Redirect href="start" />;
    }

    console.debug("[App Layout] Entering main application...");

    return <Stack></Stack>;
}
