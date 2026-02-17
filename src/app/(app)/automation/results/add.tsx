import { View, StyleSheet } from "react-native";
import Input from "@/components/common/Input";
import { use, useEffect, useState } from "react";
import OperationTile from "@/components/device/operation/OperationTile";
import Text from "@/components/common/Text";
import { useToast } from "@/contexts/ToastProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import ImageButton from "@/components/common/ImageButton";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import Dropdown, { Option } from "@/components/common/Dropdown";
import { ListResponse } from "@/utils/httpClient";
import { OperationListDto } from "@/contexts/custom/DeviceListProvider";
import { get } from "react-native/Libraries/TurboModule/TurboModuleRegistry";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";


const automationResultUrl: string = "v1/automations/results";

export default function AddAutomationResult() {
    const automationId = useLocalSearchParams().automationId as string;

    const [automationResultName, setAutomationResultName] = useState<string>(""); // TODO: There is no name for automation result in backend
    
    const [resultOperationId, setResultOperationId] = useState<string>("");
    const [valueToSend, setValueToSend] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const [deviceId, setDeviceId] = useState<string>("None");
    const [operationsForSelectedDevice, setOperationsForSelectedDevice] = useState<Option[]>([]);
    
    const toast = useToast();
    const httpClient = useHttpClient();
    const devices  = useDeviceList();
    
    const addClicked = async () => {
        setLoading(true);
        
        if (!valueToSend || !resultOperationId) {
            toast.error("Please fill all fields.");
            setLoading(false);
            return;
        }

        var values: any = {
            value: valueToSend,
            operationId: resultOperationId,
        };

        console.info("[AutomationResultAdd] Submitting automation result for automationId: ", automationId, " with values: ", values);

        const response = await httpClient.put(`${automationResultUrl}/${automationId}`, values);

        if (response.isSuccess) {
            toast.success("Automation result added successfully.");
        } else {
            toast.error("Failed to add automation result.");

            const data = await response.response?.text();
            console.error("[AutomationResultAdd] Error: " + data);
        }
        setLoading(false);
    };

    const getOperationsForDevice = async (deviceId: string) => { // TODO: This should be moved to DeviceListProvider
        if (!deviceId || deviceId === "None") {
            return;
        }

        const result = await httpClient.get(
            `v1/devices/operations/display?deviceId=${deviceId}`,
        );

        if (result.isSuccess) {
            const data = (await result.response!.json()) as ListResponse<OperationListDto>;
            setOperationsForSelectedDevice(data.items.map((operation) => ({ name: operation.name, value: operation.id })));
            setLoading(false);
        } else if (result.statusCode === 404) {
            setOperationsForSelectedDevice([]);
            setLoading(false);
            toast.info("Create some operations!");
        } else {
            toast.error("Failed to load operations.");
            setLoading(false);
        }
    };

    useEffect(() => {
        getOperationsForDevice(deviceId);
    }, [deviceId]);

    const edit = false; // TODO: Will be used in next Task to distinguish between add and edit mode, for now it's always add mode

    return (
        <View style={styles.wrapper}>
            <Input
                error={""}
                value={automationResultName}
                title="Name"
                placeholder="Automation result name"
                setValue={setAutomationResultName}
            />

            <Dropdown
                selectedValue={deviceId}
                title={"Device"}
                options={devices.devices.map((device) => ({ name: device.name, value: device.id }))}
                onSelected={(value) => setDeviceId(value)}
            />

            <Dropdown
                selectedValue={resultOperationId}
                title={"Operation"}
                options={operationsForSelectedDevice}
                onSelected={(value) => setResultOperationId(value)}
            />

            <Input
                error={""}
                value={valueToSend}
                title="Value to send"
                placeholder="Value to send"
                setValue={setValueToSend}
            />

             <View style={styles.buttonContainer}> 
                    <ImageButton
                        size={40}
                        icon={edit ? "checkmark-outline" : "add-outline"}
                        loading={loading}
                        onPress={addClicked}
                    />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
        gap: "10",
        paddingHorizontal: 15,
    },

    buttonContainer: { // TODO: Copied from AutomationForm, should be moved to common styles
        position: "absolute",
        bottom: 0,
        right: 15,
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 15,
    }
});
