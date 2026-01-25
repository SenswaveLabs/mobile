import Divider from "@/components/common/Divider";
import IconSelector from "@/components/common/IconSelector";
import ImageButton from "@/components/common/ImageButton";
import Input from "@/components/common/Input";
import RoomTile from "@/components/room/tiles/RoomTile";
import { keyboardOffset } from "@/styles/defaultStyles";
import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const DefaultHomeIcon: string = "grid-outline";

const DefaultIcons = [
    "grid-outline",
    "grid",
    "apps-outline",
    "apps",
    "layers-outline",
    "layers",
    "albums-outline",
    "albums",
    "briefcase-outline",
    "briefcase",
    "pie-chart-outline",
    "pie-chart",
    "stats-chart-outline",
    "stats-chart",
    "list-outline",
    "list",
    "clipboard-outline",
    "clipboard",
    "document-text-outline",
    "document-text",
    "create-outline",
    "create",
    "filter-outline",
    "filter",
    "options-outline",
    "options",
    "settings-outline",
    "settings",
    "analytics-outline",
    "analytics",
    "construct-outline",
    "construct",
] as string[];

interface DashboardFormProps {
    deviceId: string;

    initName?: string;
    initIcon?: string;
    initConfiguration?: any;

    onSubmit: (values: any) => Promise<void>;
    edit?: boolean;
}

function DashboardForm({
    deviceId,
    initName,
    initIcon,
    initConfiguration,
    onSubmit,
    edit = false,
}: DashboardFormProps) {
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState<string>(initName ?? "");
    const [nameError, setNameError] = useState<string>("");
    const [icon, setIcon] = useState(initIcon ?? DefaultHomeIcon);

    const [rows, setRows] = useState(initConfiguration?.rows ?? 6);
    const [rowsError, setRowsError] = useState<string>("");
    const [columns, setColumns] = useState(initConfiguration?.columns ?? 4);
    const [columnsError, setColumnsError] = useState<string>("");

    const buttonClicked = async () => {
        if (loading) {
            console.info("[DashboardForm] Form is processing");
            return;
        }

        if (!validateForm()) {
            console.info("[DashboardForm] Form is invalid");
            return;
        }

        setLoading(true);

        const values: any = {};

        if (name !== initName) {
            values.name = name;
        }

        if (icon !== initIcon) {
            values.icon = icon;
        }

        if (!edit) {
            values.deviceId = deviceId;
            values.configuration = { rows, columns };
        }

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

        if (rows < 1) {
            valid = false;
            setRowsError("Must be at least 1.");
        } else if (rows > 10) {
            valid = false;
            setRowsError("Must be at most 10.");
        } else {
            setRowsError("");
        }

        if (columns < 1) {
            valid = false;
            setColumnsError("Must be at least 1.");
        } else if (columns > 5) {
            valid = false;
            setColumnsError("Must be at most 5.");
        } else {
            setColumnsError("");
        }

        return valid;
    };

    const isButtonVisible = () => {
        return name !== (initName ?? "") || icon !== (initIcon ?? DefaultHomeIcon) || !edit;
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name]);

    return (
        <View style={styles.container}>
            <View style={styles.displayContainer}>
                <RoomTile name={name} id={""} disableClicks={true} />
            </View>

            <Divider style={{ paddingHorizontal: 15 }} />

            <KeyboardAwareScrollView
                bottomOffset={keyboardOffset}
                style={styles.scrollContainer}
                contentContainerStyle={{ paddingBottom: 80 }}>
                <Input
                    error={nameError}
                    value={name}
                    title="Name"
                    placeholder="Your home name"
                    setValue={setName}
                />

                <IconSelector
                    defaultIcon={DefaultHomeIcon}
                    onIconSelected={setIcon}
                    iconList={DefaultIcons}
                />

                <View style={{ flexDirection: "row" }}>
                    <View style={{ width: "50%", paddingRight: 8 }}>
                        <Input
                            error={rowsError}
                            value={rows.toString()}
                            title="Rows"
                            placeholder="Number of rows"
                            setValue={(value) => setRows(Number(value))}
                            keyboardType="numeric"
                            editable={!edit}
                        />
                    </View>

                    <View style={{ width: "50%", paddingLeft: 8 }}>
                        <Input
                            error={columnsError}
                            value={columns.toString()}
                            title="Columns"
                            placeholder="Number of columns"
                            setValue={(value) => setColumns(Number(value))}
                            keyboardType="numeric"
                            editable={!edit}
                        />
                    </View>
                </View>
            </KeyboardAwareScrollView>

            {isButtonVisible() && (
                <View style={styles.buttonContainer}>
                    <ImageButton
                        size={40}
                        icon={edit ? "checkmark-outline" : "add-outline"}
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
        paddingHorizontal: 15,
        paddingTop: 5,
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

export default DashboardForm;
