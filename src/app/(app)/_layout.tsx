import { useSession } from "@/contexts/SessionProvider";
import { Redirect, Stack } from "expo-router";
import React from "react";
import * as SplashScreen from "expo-splash-screen";
import ProfileHeader from "@/components/headers/ProfileHeader";
import { UserProvider } from "@/contexts/domain/UserProvider";
import { HttpClientProvider } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import Text from "../../components/common/Text";

SplashScreen.preventAutoHideAsync();

SplashScreen.setOptions({
    duration: 1000,
    fade: true,
});

export default function AppLayout() {
    const session = useSession();
    const theme = useTheme();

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

    const screenOptions = {
        headerStyle: { backgroundColor: theme.current.colors.background },
        contentStyle: { backgroundColor: theme.current.colors.background },
    };

    return (
        <HttpClientProvider>
            <UserProvider>
                <Stack screenOptions={screenOptions}>
                    <Stack.Screen
                        name="user/profile"
                        options={{
                            headerTitle: () => (
                                <Text size={"xlarge"} color={"onPrimary"} bold={true}>
                                    {" "}
                                    Profile{" "}
                                </Text>
                            ),
                        }}
                    />

                    <Stack.Screen name="index" options={{ header: (props) => <ProfileHeader /> }} />
                </Stack>
            </UserProvider>
        </HttpClientProvider>
    );
}
