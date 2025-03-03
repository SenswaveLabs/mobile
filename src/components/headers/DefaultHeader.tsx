import { useRouter } from "expo-router";
import React from "react";
import { Pressable, View, StyleSheet } from "react-native";
import Icon from "../common/Icon";
import Text from "../common/Text";
import { shadowStyles } from "@/styles/shadowStyles";

interface Props {
    titlePrefix?: string;
    titleSuffix?: string;
}

function getHeaderText(prefix: string, suffix: string) {
    const headerTextMaxLength = 25;
    if (prefix.length > headerTextMaxLength) {
        return {
            prefix: prefix.slice(0, headerTextMaxLength - 3).concat("..."),
            suffix: "",
        };
    }
    if (prefix.length + suffix.length > headerTextMaxLength - 3) {
        return {
            prefix: prefix.concat(" "),
            suffix: suffix.slice(0, headerTextMaxLength - 3 - prefix.length).concat("..."),
        };
    }
    return { prefix: prefix.concat(" "), suffix: suffix };
}

function DefaultHeader({ titlePrefix, titleSuffix }: Props) {
    const router = useRouter();

    const backClicked = () => {
        console.debug("[Default Header] Back clicked");
        router.back();
    };

    return (
        <View style={styles.header}>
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
            <View style={styles.centralContainer}>
                <Text size={"xlarge"} color={"onBackground"}>
                    {getHeaderText(titlePrefix ?? "", titleSuffix ?? "").prefix}
                </Text>

                <Text size={"xlarge"} color={"complementary"}>
                    {getHeaderText(titlePrefix ?? "", titleSuffix ?? "").suffix}
                </Text>
            </View>
            <View style={styles.backContainer}>
                {/* TODO: Options 
                <Pressable onPress={backClicked} style={{ flex: 1, justifyContent: "center", backgroundColor: 'blue' }}>
                    <Icon icon="arrow-back-outline" size={40} color="onBackground" />
                </Pressable> */}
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
        flex: 7,
        alignContent: "center",
        justifyContent: "center",
        overflow: "hidden",
    },
    endContainer: {
        width: "15%",
    },
    pressed: {
        opacity: 0.7,
        transform: [{ scale: 0.98 }],
    },
});
