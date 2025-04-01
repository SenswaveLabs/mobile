import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import Text from "../common/Text";
import UserProfileImage from "../user/UserProfileImage";
import UserWelcome from "../user/UserWelcome";
import Icon from "../common/Icon";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import { useRouter } from "expo-router";

const ProfileHeader = () => {
    const router = useRouter();
    const homes = useHomes();

    const changeHomeClicked = () => {
        if (!homes.current) {
            console.debug("[Profile Header] Create home clicked.");
            router.push({ pathname: "home/add", params: { firstHome: "first" } });
            return;
        }

        console.debug("[Profile Header] Change home clicked.");
        router.push("home/list");
    };

    return (
        <View style={styles.header}>
            <View style={styles.textContainer}>
                <View style={styles.homeSelectionContainer}>
                    {!homes.loading && (
                        <Pressable
                            style={({ pressed }) => [
                                styles.homeSelectionElement,
                                pressed && styles.pressed,
                                shadowStyles.default,
                            ]}
                            onPress={changeHomeClicked}>
                            <Text size={"medium"} bold={true} color={"onBackground"}>
                                {!homes.current ? "Create Home" : homes.current?.name}
                            </Text>
                            <Icon icon="chevron-down-outline" size={20} color="onBackground" />
                        </Pressable>
                    )}
                </View>

                <UserWelcome />
            </View>
            <View style={styles.imageContainer}>
                <UserProfileImage size={64} enableNavigation={true} />
            </View>
        </View>
    );
};

export default ProfileHeader;

const styles = StyleSheet.create({
    header: {
        margin: 0,
        height: 80,
        paddingTop: 5,
        paddingHorizontal: 15,
        display: "flex",
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
    },
    textContainer: {
        display: "flex",
        justifyContent: "center",
        paddingBottom: 7,
        height: "100%",
        width: "75%",
    },
    imageContainer: {
        display: "flex",
        paddingBottom: 7,
        width: "25%",
        alignItems: "center",
        justifyContent: "center",
    },
    pressed: {
        opacity: 0.8,
        transform: [{ scale: 0.98 }],
    },
    homeSelectionContainer: {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        height: "40%",
    },
    homeSelectionElement: {
        display: "flex",
        flexDirection: "row",
        width: "100%",
        alignItems: "center",
    },
});
