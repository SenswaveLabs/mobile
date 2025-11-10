import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Text from "@/components/common/Text";
import Button from "@/components/common/Button";
import { useRouter } from "expo-router";
import { useTheme } from "@/contexts/ThemeProvider";
import { ThemeMode, useUser } from "@/contexts/domain/UserProvider";
import { useSession } from "@/contexts/SessionProvider";
import UserProfileImage from "@/components/user/UserProfileImage";
import Dropdown from "@/components/common/Dropdown";
import { useMenu } from "@/contexts/MenuProvider";

const themeOptions = Object.keys(ThemeMode).map((k) => {
    return { name: k, value: ThemeMode[k as keyof typeof ThemeMode] };
});

const languageOptions = [{ name: "English", value: "en" }];

export default function Profile() {
    const router = useRouter();
    const theme = useTheme();
    const user = useUser();
    const session = useSession();
    const menu = useMenu();

    const onThemeChange = (name: string) => {
        console.debug("[Dropdown] Theme change requested:", name);

        const internalTheme = themeOptions.find(
            (t) => t.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
        )!;

        console.debug("[Dropdown] Current theme:", user.data?.theme);

        if (internalTheme.value === user.data?.theme) {
            return;
        }

        console.debug("[Dropdown] Changing theme to:", internalTheme);
        user.updateTheme!(internalTheme.value);
        return;
    };

    const onLanguageChange = (name: string) => {
        const language = languageOptions.find(
            (t) => t.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
        )!.value;

        console.debug("[Dropdown] Current language:", user.data?.language);
        if (language === user.data?.language) {
            return;
        }

        console.debug("[Dropdown] Changing language to:", language);
        user.updateLanguage!(language);
        return;
    };

    const logoutClicked = () => {
        session.logout();
    };

    const onManageDataSources = () => {
        console.debug("[Profile] Manage data sources");
        router.push("dataSource/list");
    };

    const onAppInformation = () => {
        console.debug("[Profile] Entering app information.")
        router.push("user/info")
    };

    useEffect(() => {
        menu.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ backgroundColor: theme.current.colors.background, flex: 1 }}>
            <View style={[styles.container, { flex: 12 }]}>
                <View style={styles.imageContainer}>
                    <UserProfileImage size={128} enableNavigation={false} />
                    <Text style={{ marginTop: 6 }} size={"large"} color="onBackground">
                        {user.data?.email}
                    </Text>
                </View>

                <Dropdown
                    selectedValue={user.data?.theme!}
                    title={"Theme"}
                    onSelected={onThemeChange}
                    options={themeOptions}
                    marginStyles={{ marginTop: 10 }}
                />

                <Dropdown
                    selectedValue={user.data?.language ?? ""}
                    title={"Language"}
                    onSelected={onLanguageChange}
                    options={languageOptions}
                    marginStyles={{ marginTop: 10 }}
                />

                <View style={styles.buttonContainer}>
                    <Button
                        name="Manage My Data Sources"
                        onPress={onManageDataSources}
                        loading={false}
                    />
                </View>

                <View style={styles.buttonContainer}>
                    <Button
                        name="App Information"
                        onPress={onManageDataSources}
                        loading={false}
                    />
                </View>

                <View style={styles.buttonContainer}>
                    <Button
                        name="Logout"
                        type="alternative"
                        onPress={logoutClicked}
                        loading={false}
                    />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 10,
        paddingTop: 0,
    },
    imageContainer: {
        height: "30%",
        maxHeight: 256,
        alignItems: "center",
        justifyContent: "center",
    },
    buttonContainer: {
        marginTop: 15,
    },
});
