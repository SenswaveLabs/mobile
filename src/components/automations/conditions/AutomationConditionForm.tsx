import { View, StyleSheet, Pressable } from "react-native";
import { useEffect, useState } from "react";
import Input from "@/components/common/Input";
import Text from "@/components/common/Text";
import { useToast } from "@/contexts/ToastProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import ImageButton from "@/components/common/ImageButton";
import { useDeviceList } from "@/contexts/custom/DeviceListProvider";
import Dropdown, { Option } from "@/components/common/Dropdown";
import { ListResponse } from "@/utils/httpClient";
import { OperationListDto } from "@/contexts/custom/DeviceListProvider";
import { useAutomation } from "@/contexts/custom/AutomationProvider";
import { Switch } from "@/components/common/Switch";
import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";

export type ConditionType = "BooleanCondition" | "NumberCondition" | "TextCondition";

interface AutomationConditionFormProps {
    automationId: string;
    edit: boolean;
    onButtonClick: (values: any) => void;
    deviceId?: string;
    conditionOperationId?: string;
    conditionType?: ConditionType;
    conditionConfiguration?: any;
}

export default function AutomationConditionForm({
    automationId,
    edit,
    onButtonClick,
    deviceId: initialDeviceId = "None",
    conditionOperationId: initialConditionOperationId,
    conditionType: initialConditionType,
    conditionConfiguration: initialConditionConfiguration,
}: AutomationConditionFormProps) {
    const theme = useTheme();
    const toast = useToast();
    const httpClient = useHttpClient();
    const devices = useDeviceList();
    const automationDetails = useAutomation();

    const [deviceId, setDeviceId] = useState<string>(
        edit && automationId ? initialDeviceId : "None",
    );
    const [operationId, setOperationId] = useState<string>(
        edit && automationId ? initialConditionOperationId! : "",
    );
    const [operationName, setOperationName] = useState<string>("");
    const [operationsForSelectedDevice, setOperationsForSelectedDevice] = useState<Option[]>([]);
    const [loading, setLoading] = useState<boolean>(false);

    const [conditionType, setConditionType] = useState<ConditionType>(
        edit && automationId && initialConditionType ? initialConditionType : "TextCondition",
    );

    const [isOn, setIsOn] = useState<boolean>(initialConditionConfiguration?.isOn ?? true);
    const [minValue, setMinValue] = useState<string>(
        initialConditionConfiguration?.minValue?.toString() ?? "",
    );
    const [maxValue, setMaxValue] = useState<string>(
        initialConditionConfiguration?.maxValue?.toString() ?? "",
    );
    const [requiredValue, setRequiredValue] = useState<string>(
        initialConditionConfiguration?.requiredValue ?? "",
    );

    const getOperationsForDevice = async (deviceId: string) => {
        if (!deviceId || deviceId === "None") return;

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

    const setConditionOperation = (opId: string) => {
        setOperationId(opId);
        const operation = operationsForSelectedDevice.find((op) => op.value === opId);
        setOperationName(operation ? operation.name : "");
    };

    const validateForm = () => {
        if (!operationId) {
            toast.error("Please select an operation.");
            return false;
        }

        if (conditionType === "TextCondition" && !requiredValue) {
            toast.error("Please provide a required value.");
            return false;
        }

        if (conditionType === "NumberCondition" && (!minValue || !maxValue)) {
            toast.error("Please provide both min and max values.");
            return false;
        }

        if (
            conditionType === "NumberCondition" &&
            (isNaN(Number(minValue)) || isNaN(Number(maxValue)))
        ) {
            toast.error("Min and Max values must be numbers.");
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

        let config: any = {};
        if (conditionType === "BooleanCondition") {
            config = { isOn: isOn };
        } else if (conditionType === "NumberCondition") {
            config = { minValue: Number(minValue), maxValue: Number(maxValue) };
        } else if (conditionType === "TextCondition") {
            config = { requiredValue: requiredValue };
        }

        const automationCondition = {
            operationId: operationId,
            operationName: operationName,
            conditionType: conditionType,
            conditionConfiguration: config,
        };

        onButtonClick(automationCondition);

        if (automationDetails.addCondition) {
            automationDetails.addCondition(automationCondition);
        }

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
                    selectedValue={operationId}
                    title={"Operation"}
                    options={operationsForSelectedDevice}
                    onSelected={(value) => setConditionOperation(value)}
                />
            )}

            <Text style={styles.sectionTitle}>Condition Type</Text>
            <View
                style={{
                    backgroundColor: theme.current.colors.primary,
                    ...shadowStyles.default,
                    ...styles.blockRadioGroup,
                }}>
                {(["TextCondition", "NumberCondition", "BooleanCondition"] as ConditionType[]).map(
                    (type, index) => (
                        <Pressable
                            key={type}
                            style={[
                                styles.blockButton,
                                conditionType === type && {
                                    backgroundColor: theme.current.colors.info,
                                },
                                index === 0 && {
                                    borderTopLeftRadius: 8,
                                    borderBottomLeftRadius: 8,
                                },
                                index === 2 && {
                                    borderTopRightRadius: 8,
                                    borderBottomRightRadius: 8,
                                },
                            ]}
                            onPress={() => setConditionType(type)}>
                            <Text
                                style={[
                                    styles.blockButtonText,
                                    conditionType === type && styles.blockButtonTextSelected,
                                ]}>
                                {type.replace("Condition", "")}
                            </Text>
                        </Pressable>
                    ),
                )}
            </View>

            <View style={styles.dynamicConfigContainer}>
                {conditionType === "TextCondition" && (
                    <Input
                        error={""}
                        value={requiredValue}
                        title="Required Value"
                        placeholder="Enter exact text"
                        setValue={setRequiredValue}
                    />
                )}

                {conditionType === "NumberCondition" && (
                    <View style={styles.row}>
                        <View style={{ flex: 1, paddingRight: 5 }}>
                            <Input
                                error={""}
                                value={minValue}
                                title="Min Value"
                                placeholder="0"
                                setValue={setMinValue}
                            />
                        </View>
                        <View style={{ flex: 1, paddingLeft: 5 }}>
                            <Input
                                error={""}
                                value={maxValue}
                                title="Max Value"
                                placeholder="100"
                                setValue={setMaxValue}
                            />
                        </View>
                    </View>
                )}

                {conditionType === "BooleanCondition" && (
                    <View
                        style={{
                            backgroundColor: theme.current.colors.primary,
                            ...shadowStyles.default,
                            ...styles.switchContainer,
                        }}>
                        <View style={{ flex: 1 }}>
                            <Text size="medium">Condition Requirement</Text>
                            <Text size="medium">Met when device is {isOn ? "ON" : "OFF"}</Text>
                        </View>
                        <Switch
                            orientation="horizontal"
                            value={{ value: isOn }}
                            onPress={() => setIsOn(!isOn)}
                            style={{ width: 60, height: 30 }}
                        />
                    </View>
                )}
            </View>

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
        gap: 10,
        paddingHorizontal: 15,
    },
    sectionTitle: {
        marginTop: 10,
        marginBottom: 5,
        fontWeight: "bold",
    },
    radioGroup: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 15,
    },
    blockRadioGroup: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 20,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#ccc",
    },
    blockButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "transparent",
    },
    blockButtonText: {
        fontSize: 14,
        fontWeight: "500",
    },
    blockButtonTextSelected: {
        fontWeight: "bold",
    },
    dynamicConfigContainer: {
        marginBottom: 60,
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    switchContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 15,
        paddingHorizontal: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#eee",
    },
    buttonContainer: {
        position: "absolute",
        bottom: 0,
        right: 15,
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 15,
    },
    error: {
        marginTop: 0,
        marginBottom: 5,
    },
});
