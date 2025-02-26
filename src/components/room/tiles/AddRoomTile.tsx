import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import Icon from "@/components/common/Icon";
import { shadowStyles } from "@/styles/shadowStyles";
import { useTheme } from "@/contexts/ThemeProvider";
import Text from "@/components/common/Text";

export default function AddRoomTile() {
    const router = useRouter();
    const theme = useTheme();

    const addRoom = () => {
        router.push("/rooms/add");
    };

    return (
        <Pressable onPress={addRoom}>
            <View
                style={[
                    styles.room,
                    { backgroundColor: theme.current.colors.secondary },
                    shadowStyles.default,
                ]}>
                <Icon icon="add-outline" size={16} color="onSecondary" />

                <Text style={styles.text} color="onSecondary" size={"medium"}>
                    Add
                </Text>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    text: {
        marginLeft: 8,
    },
    room: {
        flexDirection: "row",
        borderRadius: 10,
        alignSelf: "center",
        justifyContent: "center",
        alignItems: "center",
        paddingVertical: 3,
        paddingHorizontal: 12,
        marginHorizontal: 4,
        minWidth: 70,
    },
});
