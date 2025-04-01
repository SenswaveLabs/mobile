import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import OperationTile from "./OperationTile";
import Input from "@/components/common/Input";
import ImageButton from "@/components/common/ImageButton";
import { OperationType } from "@/contexts/custom/DeviceListProvider";
import Dropdown, { Option } from "@/components/common/Dropdown";
import JsonPathSelector from "@/components/common/JsonPathSelector";
import { useToast } from "@/contexts/ToastProvider";

const TypeOptions: Option[] = [
    { name: "Boolean Value", value: "BooleanValue" },
    { name: "Number Value", value: "NumberValue" },
    { name: "Integer Value", value: "IntegerValue" },
    { name: "Text Value", value: "TextValue" },
];

const MappingOptions: Option[] = [
    { name: "Plain Text", value: "text" },
    { name: "Json", value: "json" },
];

const IntegerNumericOptions: Option[] = [
    { name: "Enable Range Check", value: "check" },
    { name: "Disable Range Check", value: "nocheck" },
];

interface OperationFormProps {
    deviceId?: string;
    initName?: string;
    initTopic?: string;
    initType?: OperationType;
    initConfiguration?: any;

    onSubmit: (values: any) => Promise<void>;
    edit?: boolean;
}

function OperationForm({
    deviceId,
    initName,
    initTopic,
    initType,
    initConfiguration,

    onSubmit,
    edit = false,
}: OperationFormProps) {
    const toast = useToast();

    const [loading, setLoading] = useState(false);
    const [name, setName] = useState<string>(initName ?? "");
    const [nameError, setNameError] = useState<string>("");

    const [topic, setTopic] = useState<string>(initTopic ?? "");
    const [topicError, setTopicError] = useState<string>("");

    const [type, setType] = useState<OperationType>(initType ?? "BooleanValue");
    const [mapping, setMapping] = useState<string>(initConfiguration?.isJson ? "json" : "text");
    const [jsonNames, setJsonNames] = useState<string[]>(initConfiguration?.jsonNames ?? []);
    const [numericTypeCheck, setNumericTypeCheck] = useState<string>("nocheck");

    const [minValue, setMinValue] = useState<number>(0);
    const [minValueError, setMinValueError] = useState<string>("");
    const [maxValue, setMaxValue] = useState<number>(100);

    const typeSelected = (value: string) => {
        setType(value as OperationType);
    };

    const mappingSelected = (value: string) => {
        setMapping(value);
    };

    const buttonClicked = async () => {
        if (loading) {
            console.info("[DeviceForm] Form is processing");
            return;
        }

        if (!validateForm()) {
            console.info("[DeviceForm] Form is invalid");
            return;
        }

        setLoading(true);

        let values: any = {
            deviceId: deviceId,
            name: name,
            topic: topic,
            type: type,
            configuration: {
                isJson: mapping === "json",
            },
        };

        if (values.configuration.isJson) {
            values.configuration.jsonNames = jsonNames;
        }

        if (type === "NumberValue" || type === "IntegerValue") {
            values.configuration.numericTypeCheck = numericTypeCheck === "check";
            if (numericTypeCheck === "check") {
                values.configuration.minValue = minValue;
                values.configuration.maxValue = maxValue;
            }
        }

        console.debug("[DeviceForm] Submitting form with values: ", values);
        await onSubmit(values);

        setLoading(false);
    };

    const validateForm = (): boolean => {
        let valid: boolean = true;

        if (name === "") {
            valid = false;
            setNameError("");
        } else if (name.length > 64) {
            valid = false;
            setNameError("Name is too long.");
        } else if (name.length < 3) {
            valid = false;
            setNameError("Name is too short.");
        } else {
            setNameError("");
        }

        if (topic === "") {
            valid = false;
            setTopicError("");
        } else if (topic.length > 256) {
            valid = false;
            setTopicError("Topic is too long.");
        } else if (topic.length < 3) {
            valid = false;
            setTopicError("Topic is too short.");
        } else {
            setTopicError("");
        }

        if (minValue >= maxValue) {
            valid = false;
            setMinValueError("Min value is greater than max value.");
        } else {
            setMinValueError("");
        }

        if (mapping === "json" && jsonNames.length === 0) {
            valid = false;
            toast.info("Please add json field.");
        }

        return valid;
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name, topic, minValue, maxValue]);

    return (
        <View style={styles.container}>
            <View style={{ padding: 15, paddingBottom: 25 }}>
                <OperationTile id={""} name={name} type={type} disablePress={true} />
            </View>

            <ScrollView
                style={styles.scrollContainer}
                contentContainerStyle={{ paddingBottom: 80 }}>
                <Input
                    error={nameError}
                    value={name}
                    title="Name"
                    placeholder="Operation name"
                    setValue={setName}
                    editable={!edit}
                />

                <Input
                    error={topicError}
                    value={topic}
                    title="Topic"
                    placeholder="example/nested/topic"
                    setValue={setTopic}
                    editable={!edit}
                />

                <Dropdown
                    title={"Operation Type"}
                    options={TypeOptions}
                    selectedValue={type}
                    onSelected={typeSelected}
                    disablePress={edit}
                    marginStyles={{ marginBottom: 10 }}
                />

                {(type === "NumberValue" || type === "IntegerValue") && (
                    <Dropdown
                        title={"Numeric Value Check"}
                        options={IntegerNumericOptions}
                        selectedValue={numericTypeCheck}
                        onSelected={setNumericTypeCheck}
                        disablePress={edit}
                        marginStyles={{ marginBottom: 10 }}
                    />
                )}

                {numericTypeCheck === "check" &&
                    (type === "NumberValue" || type === "IntegerValue") && (
                        <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
                            <View style={{ width: "50%" }}>
                                <Input
                                    error={minValueError}
                                    value={minValue.toString()}
                                    title="Min Value"
                                    placeholder="0"
                                    setValue={(value: string) => {
                                        setMinValue(Number(value));
                                    }}
                                    editable={!edit}
                                />
                            </View>
                            <View style={{ width: "50%" }}>
                                <Input
                                    error={""}
                                    value={maxValue.toString()}
                                    title="Max Value"
                                    placeholder="100"
                                    setValue={(value: string) => {
                                        setMaxValue(Number(value));
                                    }}
                                    editable={!edit}
                                />
                            </View>
                        </View>
                    )}

                <Dropdown
                    title={"Data Mapping Type"}
                    options={MappingOptions}
                    selectedValue={mapping}
                    onSelected={mappingSelected}
                    disablePress={edit}
                    marginStyles={{ marginBottom: 10 }}
                />

                {mapping === "json" && (
                    <JsonPathSelector
                        editable={!edit}
                        jsonNames={jsonNames}
                        setJsonNames={setJsonNames}
                    />
                )}
            </ScrollView>

            {!edit && (
                <View style={styles.buttonContainer}>
                    <ImageButton
                        size={40}
                        icon={"add-outline"}
                        loading={loading}
                        onPress={buttonClicked}
                    />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 0,
        margin: 0,
        marginTop: 0,
    },
    scrollContainer: {
        flex: 1,
        paddingHorizontal: 15,
        margin: 0,
    },
    buttonContainer: {
        position: "absolute",
        bottom: 0,
        right: 15,
        justifyContent: "flex-end",
        alignItems: "center",
        marginBottom: 15,
    },
});

export default OperationForm;
