import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import { useHomes } from "@/contexts/domain/HomeProvider";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useToast } from "@/contexts/ToastProvider";
import { isDevelopment } from "@/utils/configuration";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { FC } from "react";
import { View } from "react-native";

interface StartBrokerClientFormProps {
    brokerId: string;
}

const StartBrokerClientForm: FC<StartBrokerClientFormProps> = ({
    brokerId,
}: StartBrokerClientFormProps) => {
    const httpClient = useHttpClient();
    const toast = useToast();
    const router = useRouter();
    const homes = useHomes();

    const [loading, setLoading] = useState<boolean>(false);

    const usernameValue = isDevelopment() ? "App123" : "";
    const [username, setUsername] = useState(usernameValue);
    const [usernameError, setUsernameError] = useState("");

    const passwordValue = isDevelopment() ? "App123!!" : "";
    const [password, setPassword] = useState(passwordValue);
    const [passwordError, setPasswordError] = useState("");

    const submitClicked = async () => {
        setLoading(true);

        if (!validateForm()) {
            console.info("[Start Broker Client Page] Form is not valid.");
            setLoading(false);
            return;
        }

        const payload = {
            username: username,
            password: password,
        };

        try {
            const result = await httpClient.post(
                `v1/datasources/brokers/${brokerId}/clients`,
                payload,
            );
            if (result.isSuccess) {
                console.info("[Start Broker Client Page] Started broker client.");
                await homes.refreshCurrent();
                toast.success("Broker client started successfully.");
                router.back();
            } else {
                console.info("[Start Broker Client Page] Failed to start broker client.");
                toast.error("Failed to start broker client.");
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const validateForm = () => {
        let valid = true;

        if (username === "") {
            valid = false;
            setUsernameError("");
        } else if (username.length > 128) {
            valid = false;
            setUsernameError("Username is too long.");
        } else if (username.length < 3) {
            valid = false;
            setUsernameError("Username is too short.");
        } else {
            setUsernameError("");
        }

        if (password === "") {
            valid = false;
            setPasswordError("");
        } else if (password.length > 64) {
            valid = false;
            setPasswordError("Password is too long.");
        } else if (password.length < 3) {
            valid = false;
            setPasswordError("Password is too short.");
        } else {
            setPasswordError("");
        }

        return valid;
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [username, password]);

    return (
        <View style={{ flex: 1 }}>
            <Input
                title="Username"
                value={username}
                setValue={setUsername}
                error={usernameError}
                placeholder={"HomeWebApp"}
            />

            <Input
                title="Password"
                value={password}
                setValue={setPassword}
                error={passwordError}
                placeholder="Password"
                password={true}
            />

            <Button
                marginStyles={{ marginTop: 20 }}
                name="Start Broker Client"
                onPress={submitClicked}
                loading={loading}
            />
        </View>
    );
};

export default StartBrokerClientForm;
