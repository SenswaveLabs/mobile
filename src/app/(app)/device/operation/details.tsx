import Loading from "@/components/common/Loading";
import OperationForm from "@/components/device/operation/OperationForm";
import { OperationType } from "@/contexts/custom/DeviceListProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useMenu } from "@/contexts/MenuProvider";
import { useToast } from "@/contexts/ToastProvider";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { View } from "react-native";

type OperationDto = {
    id: string;
    name: string;
    topic: string;
    type: OperationType;
    configuration: any;
};

function Details() {
    const toast = useToast();
    const router = useRouter();
    const menu = useMenu();
    const httpClient = useHttpClient();
    const { operationId } = useLocalSearchParams();
    const [loading, setLoading] = useState(false);
    const [operation, setOperation] = useState<OperationDto | undefined>(undefined);

    const deleteClicked = async () => {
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

    useEffect(() => {
        const getDashboard = async () => {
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

        getDashboard();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [operationId]);

    useFocusEffect(() => {
        menu.initialize([
            {
                name: "Delete",
                onPress: deleteClicked,
            },
        ]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    });

    if (loading) return <Loading />;

    return (
        <View style={{ flex: 1 }}>
            <OperationForm
                edit={true}
                onSubmit={async (values: any) => {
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
