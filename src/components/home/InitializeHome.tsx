import { useRouter } from "expo-router";
import React from "react";
import { View } from "react-native";
import Text from "../common/Text";
import Button from "../common/Button";

function InitializeHome() {
    const router = useRouter();

    const addHomeClicked = () => {
        console.debug("[InitializeHome] Create home clicked.");
        router.push({ pathname: "home/add", params: { firstHome: "first" } });
    };

    return (
        <View style={{ padding: 15, alignItems: "center" }}>
            <Text size={"medium"} color={"onBackground"}>
                You don't have any homes yet.
            </Text>

            <Button
                name="Create Home"
                onPress={addHomeClicked}
                marginStyles={{ marginBottom: 15, marginTop: 15 }}
                loading={false}
            />
        </View>
    );
}

export default InitializeHome;
