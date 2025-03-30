import { useMenu } from "@/contexts/MenuProvider";
import React, { useEffect } from "react";
import { View, Text } from "react-native";

const Details: React.FC = () => {
    const menu = useMenu();

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View>
            <Text>Add Widget Page</Text>
        </View>
    );
};

export default Details;
