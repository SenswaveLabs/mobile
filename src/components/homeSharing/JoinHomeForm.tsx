import React, { FC, useEffect, useState } from "react";
import { View } from "react-native";
import Input from "../common/Input";
import Button from "../common/Button";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useRouter } from "expo-router";
import { useToast } from "@/contexts/ToastProvider";
import { useHomes } from "@/contexts/domain/HomeProvider";

const JoinHomeForm: FC = () => {
    const httpClient = useHttpClient();
    const router = useRouter();
    const toast = useToast();
    const homes = useHomes();
    const [loading, setLoading] = useState<boolean>(false);
    const [code, setCode] = useState<string>("");
    const [codeError, setCodeError] = useState<string>("");

    const submitClicked = async () => {
        const payload = {
            password: code,
        };

        try {
            setLoading(true);

            if (!validateForm()) {
                return;
            }

            const result = await httpClient.put("/v1/homes/sharings", payload);

            if (result.isSuccess) {
                toast.success("Joined home.");

                if (!homes.current) {
                    await homes.initializeCurrentHome();
                }

                router.back();
            } else {
                toast.error("Failed to join home.");
            }
        } catch (error) {
            console.error(`Failed to join home: ${error}.`);
            toast.error("Failed to join home.");
        } finally {
            setLoading(false);
        }
    };

    const validateForm = (): boolean => {
        if (code === "") {
            setCodeError("");
            return false;
        }

        if (code.length < 3) {
            setCodeError("Too short password.");
            return false;
        }

        if (code.length > 24) {
            setCodeError("Too long password.");
            return false;
        }

        setCodeError("");

        return true;
    };

    useEffect(() => {
        validateForm();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [code]);

    return (
        <View
            style={{
                width: "100%",
                padding: 15,
                margin: 0,
            }}>
            <Input
                value={code}
                error={codeError}
                setValue={setCode}
                title="Join Code"
                placeholder="ABCDEFGH"
            />

            <Button
                marginStyles={{ marginTop: 10 }}
                name="Join Home"
                onPress={submitClicked}
                type="alternative"
                loading={loading}
            />
        </View>
    );
};

export default JoinHomeForm;
