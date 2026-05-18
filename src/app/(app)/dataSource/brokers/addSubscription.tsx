import AddSubscriptionForm from "@/components/dataSource/subscriptions/AddSubscriptionForm";
import { useMenu } from "@/contexts/MenuProvider";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function AddSubscription() {
    const { brokerId } = useLocalSearchParams();
    const menu = useMenu();

    useEffect(() => {
        menu.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <AddSubscriptionForm brokerId={brokerId as string} />
        </View>
    );
}

export default AddSubscription;
