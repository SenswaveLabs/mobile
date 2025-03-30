import { useMenu } from "@/contexts/MenuProvider";
import React, { useEffect } from "react";
import { View, Text } from "react-native";

const List: React.FC = () => {
    const menu = useMenu();

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View>
            <Text>Widget list Page</Text>
        </View>
    );
};

export default List;
