import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, View, StyleSheet, Keyboard } from "react-native";
import Icon from "../common/Icon";
import Text from "../common/Text";
import { shadowStyles } from "@/styles/shadowStyles";
import { Menu } from "react-native-paper";
import { MenuItem, useMenu } from "@/contexts/MenuProvider";
import { useTheme } from "@/contexts/ThemeProvider";

interface Props {
    titlePrefix?: string;
    titleSuffix?: string;
}

function DefaultHeader({ titlePrefix, titleSuffix }: Props) {
    const router = useRouter();
    const menu = useMenu();
    const theme = useTheme();
    const [optionsVisible, setOptionsVisible] = useState(false);

    const backClicked = () => {
        console.debug("[Default Header] Back clicked");
        Keyboard.dismiss();
        router.back();
    };

    const optionsClicked = () => {
        console.debug("[Default Header] Options clicked");
        setOptionsVisible(true);
    };

    const itemPressed = (item: MenuItem) => {
        console.debug("[Default Header] Menu item clicked: ", item.name);
        item.onPress();
        setOptionsVisible(false);
    };

    return (
        <View style={styles.header}>
            {/* Back Button */}
            <View style={styles.backContainer}>
                <Pressable
                    onPress={backClicked}
                    style={({ pressed }) => [
                        { flex: 1, justifyContent: "center", alignItems: "center" },
                        pressed && styles.pressed,
                        shadowStyles.default,
                    ]}>
                    <Icon icon="arrow-back-outline" size={40} color="onBackground" />
                </Pressable>
            </View>

            {/* Title */}
            <View style={styles.centralContainer}>
                <Text size={"xlarge"} color={"onBackground"}>
                    {titlePrefix + " "}
                </Text>
                <Text size={"xlarge"} color={"complementary"}>
                    {titleSuffix}
                </Text>
            </View>

            {/* Menu Button */}
            <View style={styles.endContainer}>
                {menu.enabled && (
                    <Menu
                        contentStyle={{
                            backgroundColor: theme.current.colors.primary,
                            borderRadius: 10,
                            padding: 0,
                            margin: 0,
                            ...shadowStyles.default,
                        }}
                        visible={optionsVisible}
                        onDismiss={() => setOptionsVisible(false)}
                        anchor={
                            <Pressable onPress={optionsClicked} style={styles.iconButton}>
                                <Icon
                                    icon="ellipsis-vertical-outline"
                                    size={40}
                                    color="onBackground"
                                />
                            </Pressable>
                        }
                        anchorPosition="bottom">
                        {menu.menuItems.map((item, index) => (
                            <Menu.Item
                                style={{ backgroundColor: theme.current.colors.primary }}
                                key={index}
                                onPress={() => itemPressed(item)}
                                title={item.name}
                                titleStyle={{
                                    color: theme.current.colors.textOnPrimary,
                                }}
                            />
                        ))}
                    </Menu>
                )}
            </View>
        </View>
    );
}

export default DefaultHeader;

const styles = StyleSheet.create({
    header: {
        width: "100%",
        height: 80,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 15,
    },
    backContainer: {
        width: "15%",
    },
    centralContainer: {
        width: "70%",
        display: "flex",
        flexDirection: "row",
        alignContent: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    endContainer: {
        width: "15%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
    },
    iconButton: {
        padding: 10,
    },
    pressed: {
        opacity: 0.7,
        transform: [{ scale: 0.98 }],
    },
});
