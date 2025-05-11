import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import ImageButton from "@/components/common/ImageButton";
import Input from "@/components/common/Input";
import { WidgetType } from "@/types/DeviceTypes";
import WidgetListTile from "./WidgetListTile";
import Dropdown, { Option } from "@/components/common/Dropdown";
import ButtonForm from "@/components/device/widgets/forms/ButtonForm";
import OperationTile from "../operation/OperationTile";
import { useWidgetDetails } from "@/contexts/custom/WidgetDetailsProvider";
import Text from "@/components/common/Text";
import DisplayNumberForm from "./forms/DisplayNumberForm";

const WidgetTypes: Option[] = [
    { name: "Button", value: "Button" },
    { name: "Display Number", value: "DisplayNumber" },
];

interface WidgetFormProps {
    initName?: string;
    initType?: WidgetType;
    initEnabled?: boolean;
    initConfiguration?: any;

    onSubmit: (values: any) => Promise<void>;
    edit?: boolean;
}

function WidgetForm({ onSubmit, edit = false }: WidgetFormProps) {
    const widgetDetails = useWidgetDetails();

    const [loading, setLoading] = useState(false);

    const buttonClicked = async () => {
        if (loading) {
            console.info("[WidgetForm] Form is processing");
            return;
        }

        const validation = widgetDetails.validateDto();

        if (!validation) {
            console.info("[WidgetForm] Form is invalid");
            return;
        }

        setLoading(true);

        const values = widgetDetails.toAddDto();

        await onSubmit(values);

        setLoading(false);
    };

    useEffect(() => {
        widgetDetails.validateDto();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [widgetDetails.widget?.name, widgetDetails.widget?.type]);

    const typeSelected = (value: string) => {
        widgetDetails.setWidget({
            ...widgetDetails.widget!,
            type: value as WidgetType,
            configuration: {},
        });
    };

    const overrideName = (value: string) => {
        widgetDetails.setWidget({
            ...widgetDetails.widget!,
            name: value,
        });
    };

    const buttonVisible = () => {
        return !edit;
    };

    if (widgetDetails.operation === undefined || widgetDetails.widget === undefined) {
        return (
            <Text size="medium" color="error">
                {" "}
                Failed to initialize.{" "}
            </Text>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.displayContainer}>
                <View style={{ marginBottom: 20, marginTop: 10 }}>
                    <Text
                        style={{ paddingBottom: 10 }}
                        size="medium"
                        color="onBackground"
                        bold={true}>
                        Operation
                    </Text>
                    <OperationTile
                        id=""
                        name={widgetDetails.operation!.name}
                        type={widgetDetails.operation!.type}
                        disablePress={true}
                    />
                </View>

                <Text size="medium" color="onBackground" bold={true}>
                    Widget
                </Text>
                <WidgetListTile
                    id=""
                    name={widgetDetails.widget.name}
                    type={widgetDetails.widget.type}
                    enabled={widgetDetails.widget.enabled ?? true}
                    disablePress={true}
                />
            </View>

            <ScrollView
                style={styles.scrollContainer}
                contentContainerStyle={{ paddingBottom: 80 }}>
                <Input
                    error={widgetDetails.errors.nameError}
                    value={widgetDetails.widget.name}
                    title="Name"
                    placeholder="Widget name"
                    setValue={overrideName}
                    editable={!edit}
                />

                <Dropdown
                    title={"Widget Type"}
                    options={WidgetTypes}
                    selectedValue={widgetDetails.widget.type}
                    onSelected={typeSelected}
                    disablePress={edit}
                    marginStyles={{ marginBottom: 10 }}
                />

                {widgetDetails.widget.type === "Button" && <ButtonForm edit={edit} />}
                {widgetDetails.widget.type === "DisplayNumber" && <DisplayNumberForm edit={edit} />}
            </ScrollView>

            {buttonVisible() && (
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
    displayContainer: {
        padding: 15,
        paddingTop: 0,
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

export default WidgetForm;
