import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import ImageButton from "../common/ImageButton";
import Input from "../common/Input";
import RoomTile from "./tiles/RoomTile";
import Divider from "../common/Divider";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { keyboardOffset } from "@/styles/defaultStyles";

interface RoomFormProps {
    initName?: string;

    onSubmit: (values: any) => Promise<void>;
    edit?: boolean;
}

function RoomForm({ initName, onSubmit, edit = false }: RoomFormProps) {
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState<string>(initName ?? "");
    const [nameError, setNameError] = useState<string>("");

    const buttonClicked = async () => {
        if (loading) {
            console.info("[RoomForm] Form is processing");
            return;
        }

        if (!validateForm()) {
            console.info("[RoomForm] Form is invalid");
            return;
        }

        setLoading(true);

        const values = {
            name,
        };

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

        return valid;
    };

    const isButtonVisible = () => {
        return name !== (initName ?? "") || !edit;
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name]);

    return (
        <View style={styles.container}>
            <View style={styles.displayContainer}>
                <RoomTile id={""} name={name ?? ""} disableClicks={true} />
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

export default RoomForm;
