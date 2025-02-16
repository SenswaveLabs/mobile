import Button from "@/components/common/Button";
import Tile from "@/components/common/Tile";
import { useTheme } from "@/contexts/ThemeProvider";
import { router } from "expo-router";
import React from "react";
import { GestureResponderEvent, Text, View, StyleSheet, Image } from "react-native";

export default function Start() {
    const theme = useTheme();

    const loginClicked = (e: GestureResponderEvent) => {
        console.debug("Login clicked");

        router.push({
            pathname: "login",
        });
    };

    const registerClicked = (e: GestureResponderEvent) => {
        console.debug("Register clicked");

        router.push({
            pathname: "register",
        });
    };

    return (
        <View style={[styles.container]}>
            <View style={styles.logoContainer}>
                <View>
                    <Tile backgroundColor="primary">
                        <Image source={require("../assets/icon.png")} style={styles.logoImage} />
                    </Tile>
                </View>
                <View style={styles.logoTextContainer}>
                    <Text
                        style={[
                            styles.logoTextFirst,
                            { color: theme.current.colors.textOnBackground },
                        ]}>
                        Sens
                    </Text>
                    <Text
                        style={[
                            styles.logoTextSecond,
                            { color: theme.current.colors.complementary },
                        ]}>
                        wave
                    </Text>
                </View>
            </View>
            <View style={styles.buttonContainer}>
                <Button
                    name="Login"
                    marginStyles={{ marginBottom: 10 }}
                    onPress={loginClicked}
                    loading={false}
                />
                <Button
                    name="Register"
                    type="alternative"
                    onPress={registerClicked}
                    loading={false}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    logoContainer: {
        marginBottom: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "transparent",
    },
    logoImage: {
        width: 96,
        height: 96,
        textAlign: "center",
    },
    logoTextContainer: {
        margin: 0,
        padding: 0,
        paddingTop: 5,
        flexDirection: "row",
    },
    logoTextFirst: {
        fontSize: 24,
        fontWeight: "bold",
        textAlign: "center",
    },
    logoTextSecond: {
        fontSize: 24,
        textAlign: "center",
    },
    buttonContainer: {
        position: "absolute",
        top: "50%",
        transform: [{ translateY: 100 }],
        marginBottom: 20,
        alignItems: "center",
        padding: 5,
        paddingHorizontal: 15,
        width: "100%",
    },
});
