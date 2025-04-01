import HomeForm from "@/components/home/HomeForm";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import { View } from "react-native";

function Add() {
    const router = useRouter();
    const httpClient = useHttpClient();
    const toast = useToast();
    const menu = useMenu();
    const homes = useHomes();
    const { firstHome } = useLocalSearchParams();

    const addClicked = async (values: any) => {
        const response = await httpClient.post("v1/homes", values);

        if (response.isSuccess) {
            toast.success("Home added successfully.");
            router.back();

            if ((firstHome as string) === "first") {
                console.info("[AddHome] First home created, reinitializing current home.");
                homes.initializeCurrentHome();
            }
        } else {
            toast.error("Failed to add home.");

            const data = await response.response?.text();
            console.error(data);
        }
    };

    useEffect(() => {
        menu.initialize([]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <View style={{ flex: 1 }}>
            <HomeForm edit={false} onSubmit={addClicked} initIsOwner={true} />
        </View>
    );
}

export default Add;
