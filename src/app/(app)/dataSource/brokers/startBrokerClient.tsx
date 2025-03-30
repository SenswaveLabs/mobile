import StartBrokerClientForm from "@/components/dataSource/brokers/StartBrokerClientForm";
import { useMenu } from "@/contexts/MenuProvider";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";

function StartClient() {
    const { brokerId } = useLocalSearchParams();
    const menu = useMenu();

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={styles.container}>
            <StartBrokerClientForm brokerId={brokerId as string} />
        </View>
    );
}

export default StartClient;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 15,
        paddingTop: 0,
    },
});
