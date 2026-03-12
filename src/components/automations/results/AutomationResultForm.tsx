import { View, StyleSheet } from "react-native";
import Input from "@/components/common/Input";
import { useEffect, useState } from "react";
import Text from "@/components/common/Text";
import { useToast } from "@/contexts/ToastProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import ImageButton from "@/components/common/ImageButton";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import Dropdown, { Option } from "@/components/common/Dropdown";
import { ListResponse } from "@/utils/httpClient";
import { OperationListDto } from "@/contexts/custom/DeviceListProvider";
import { useAutomation } from "@/contexts/custom/AutomationProvider";

interface AutomationResultFormProps {
    automationId: string;
    edit: boolean;
    onButtonClick: (values: any) => void;
    deviceId?: string;
    resultOperationId?: string;
    valueToSend?: string;
}

export default function AutomationResultForm({
    automationId,
    edit,
    onButtonClick,
    deviceId: initialDeviceId = "None",
    resultOperationId: initialResultOperationId,
    valueToSend: initialValueToSend,
}: AutomationResultFormProps) {
    const toast = useToast();
    const httpClient = useHttpClient();
    const devices = useDeviceList();

    const [resultOperationId, setResultOperationId] = useState<string>(
        edit && automationId ? initialResultOperationId! : "",
    );
    const [resultOperationName, setResultOperationName] = useState<string>("");
    const [valueToSend, setValueToSend] = useState<string>(
        (edit && automationId ? initialValueToSend : "") ?? "",
    );
    const [deviceId, setDeviceId] = useState<string>(
        edit && automationId ? initialDeviceId : "None",
    );
    const [operationsForSelectedDevice, setOperationsForSelectedDevice] = useState<Option[]>([]);

    const [loading, setLoading] = useState<boolean>(false);

    const automationDetails = useAutomation();

    const getOperationsForDevice = async (deviceId: string) => {
        if (!deviceId || deviceId === "None") {
            return;
        }

        const result = await httpClient.get(`v1/devices/operations/display?deviceId=${deviceId}`);

        if (result.isSuccess) {
            const data = (await result.response!.json()) as ListResponse<OperationListDto>;
            setOperationsForSelectedDevice(
                data.items.map((operation) => ({ name: operation.name, value: operation.id })),
            );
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

    const setResultOperation = (operationId: string) => {
        setResultOperationId(operationId);
        const operation = operationsForSelectedDevice.find((op) => op.value === operationId);
        setResultOperationName(operation ? operation.name : "");
    };

    const validateForm = () => {
        if (!valueToSend || !resultOperationId) {
            toast.error("Please fill all fields.");
            setLoading(false);
            return false;
        }
        return true;
    };

    const onSubmit = () => {
        setLoading(true);
        if (!validateForm()) {
            setLoading(false);
            return;
        }

        const automationResult = {
            value: valueToSend, // TODO: Mismatch in backend naming, should be unified
            operationId: resultOperationId,
            operationName: resultOperationName,
        };

        onButtonClick(automationResult);

        automationDetails.addResult({
            valueToSend: valueToSend,
            operationId: resultOperationId,
            operationName: resultOperationName,
        });
        setLoading(false);
    };

    useEffect(() => {
        getOperationsForDevice(deviceId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deviceId]);

    return (
        <View style={styles.wrapper}>
            <Dropdown
                selectedValue={deviceId}
                title={"Device"}
                options={devices.devices.map((device) => ({ name: device.name, value: device.id }))}
                onSelected={(value) => setDeviceId(value)}
            />

            {deviceId !== "None" && operationsForSelectedDevice.length === 0 && (
                <Text style={styles.error} size={"small"} color={"error"}>
                    Selected device does not have any operations. Please select another device or
                    create operations for this device.
                </Text>
            )}

            {operationsForSelectedDevice.length > 0 && (
                <Dropdown
                    selectedValue={resultOperationId}
                    title={"Operation"}
                    options={operationsForSelectedDevice}
                    onSelected={(value) => setResultOperation(value)}
                />
            )}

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
                    onPress={onSubmit}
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

    buttonContainer: {
        // TODO: Copied from AutomationForm, should be moved to common styles
        position: "absolute",
        bottom: 0,
        right: 15,
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 15,
    },

    error: {
        // TODO: Copied from Input, should be moved to common styles
        marginTop: 0,
        marginBottom: 5,
    },
});
