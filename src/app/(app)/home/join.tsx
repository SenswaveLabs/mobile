import React, { useEffect } from "react";
import { View } from "react-native";
import { useMenu } from "@/contexts/MenuProvider";
import JoinHomeForm from "@/components/homeSharing/JoinHomeForm";

function JoinHomePage() {
    const menu = useMenu();

    useEffect(() => {
        menu.reset();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View
            style={{
                flex: 1,
            }}>
            <JoinHomeForm />
        </View>
    );
}

export default JoinHomePage;
