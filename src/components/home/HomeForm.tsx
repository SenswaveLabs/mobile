import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import CurrentHome from "./lists/CurrentHome";
import ImageButton from "../common/ImageButton";
import Input from "../common/Input";
import IconSelector from "../common/IconSelector";
import LocalizationSelector from "../common/LocalizationSelector";
import Divider from "../common/Divider";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { keyboardOffset } from "@/styles/defaultStyles";

const DefaultHomeIcon: string = "home-outline";

interface HomeFormProps {
    initName?: string;
    initIcon?: string;
    initIsOwner?: boolean;
    initLongitude?: number;
    initLatitude?: number;

    onSubmit: (values: any) => Promise<void>;
    edit?: boolean;
    children?: React.ReactNode;
}

function HomeForm({
    initName,
    initIcon,
    initIsOwner,
    initLongitude,
    initLatitude,
    onSubmit,
    edit = false,
    children,
}: HomeFormProps) {
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState<string>(initName ?? "");
    const [nameError, setNameError] = useState<string>("");
    const [icon, setIcon] = useState(initIcon ?? DefaultHomeIcon);
    const [longitude, setLongitude] = useState<number | undefined>(initLongitude);
    const [latitude, setLatitude] = useState<number | undefined>(initLatitude);

    const buttonClicked = async () => {
        if (loading) {
            console.info("[HomeForm] Form is processing");
            return;
        }

        if (!validateForm()) {
            console.info("[HomeForm] Form is invalid");
            return;
        }

        setLoading(true);

        let values: any = {};

        if (edit) {
            if (name !== initName) values.name = name;

            if (icon !== initIcon) values.icon = icon;

            if (longitude !== initLongitude) values.longitude = longitude;

            if (latitude !== initLatitude) values.latitude = latitude;
        } else {
            values = {
                name,
                icon,
                longitude,
                latitude,
            };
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

        return valid;
    };

    const isButtonVisible = () => {
        return (
            name !== (initName ?? "") ||
            icon !== (initIcon ?? DefaultHomeIcon) ||
            latitude !== initLatitude ||
            longitude !== initLongitude ||
            !edit
        );
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [name]);

    return (
        <View style={styles.container}>
            <View style={styles.displayContainer}>
                <CurrentHome
                    initName={name ?? ""}
                    initIcon={icon}
                    initIsOwner={initIsOwner}
                    disableClicks={true}
                />
            </View>

            <Divider style={{ paddingHorizontal: 15 }} />

            <KeyboardAwareScrollView
                bottomOffset={keyboardOffset }
                style={styles.scrollContainer}
                contentContainerStyle={{ paddingBottom: 80 }}>
                <View style={{ paddingHorizontal: 15 }}>
                    <Input
                        error={nameError}
                        value={name}
                        title="Name"
                        placeholder="Your home name"
                        setValue={setName}
                    />

                    <IconSelector defaultIcon={DefaultHomeIcon} onIconSelected={setIcon} />

                    <LocalizationSelector
                        onSelectLocation={(latitude: number, longitude: number) => {
                            setLatitude(latitude);
                            setLongitude(longitude);
                        }}
                        initLocation={{ latitude: latitude, longitude: longitude }}
                    />
                </View>

                <View style={{ paddingBottom: 20 }}>{children}</View>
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
        paddingHorizontal: 0,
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

export default HomeForm;
