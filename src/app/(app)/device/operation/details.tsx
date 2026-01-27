import Loading from "@/components/common/Loading";
import OperationForm from "@/components/device/operation/OperationForm";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { OperationDto } from "@/types/DeviceTypes";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";

function Details() {
    const toast = useToast();
    const router = useRouter();
    const menu = useMenu();
    const httpClient = useHttpClient();
    const { operationId } = useLocalSearchParams();
    const [loading, setLoading] = useState(false);
    const [operation, setOperation] = useState<OperationDto | undefined>(undefined);

    const deleteOperation = async () => {
        const response = await httpClient.delete(`v1/devices/operations/${operationId}`);

        if (response.isSuccess) {
            toast.success("Operation deleted successfully.");
            router.back();
        } else {
            toast.error("Failed to delete operation.");
            const data = await response.response?.text();
            console.error("[Operation Details] Error when deleting: " + data);
        }
    };

    const deleteClicked = () => {
        Alert.alert("Confirm Removal", `Are you sure you want to remove operation?`, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: deleteOperation },
        ]);
    };

    useEffect(() => {
        const getOperation = async () => {
            setLoading(true);

            const response = await httpClient.get("v1/devices/operations/" + operationId);

            if (response.isSuccess) {
                const content = (await response.response?.json()) as OperationDto;
                setOperation(content);
            } else {
                toast.error("Failed to get operation.");
                const content = await response.response?.text();
                console.error("[Operation Details] Error: " + content);
            }

            setLoading(false);
        };

        getOperation();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [operationId]);

    useFocusEffect(() => {
        menu.initialize([
            {
                id: "DeviceDelete",
                name: "Delete",
                onPress: deleteClicked,
            },
        ]);
    });

    if (loading) return <Loading />;

    return (
        <View style={{ flex: 1 }}>
            <OperationForm
                edit={true}
                onSubmit={async () => {
                    console.warn("Operation can not be edited.");
                }}
                initName={operation?.name}
                initTopic={operation?.topic}
                initType={operation?.type}
                initConfiguration={operation?.configuration}
            />
        </View>
    );
}

export default Details;
