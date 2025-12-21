import { View, StyleSheet, ScrollView } from "react-native";
import Input from "@/components/common/Input"
import { useState } from "react";
import OperationTile from "@/components/device/operation/OperationTile";
import Text from "@/components/common/Text";

interface AddAutomationResultProps {
    automationId: string;
}

export default function AddAutomationResult({ automationId }: AddAutomationResultProps) {
    const [automationResultName, setAutomationResultName] = useState<string>('');
    const [resultOperationId, setResultOperationId] = useState<string>('');
    const [valueToSend, setValueToSend] = useState<string>('');

    return (
        <View style={styles.wrapper}>
            <Input
                error={""}
                value={automationResultName}
                title="Name"
                placeholder="Automation result name"
                setValue={setAutomationResultName}
            />

            <View>
                    <Text
                        style={{ paddingBottom: 10 }}
                        size="medium"
                        color="onBackground"
                        bold={true}>
                        Operation
                    </Text>
                    {resultOperationId ? (
                        <OperationTile
                            id=""
                            name="OperationName"
                            type="Boolean"
                            disablePress={true}
                        />
                    ) : (
                    <Text size="medium" color="error">
                        TODO
                    </Text>
                    )}
            </View>

            <Input
                error={""}
                value={valueToSend}
                title="Value to send"
                placeholder="Value to send"
                setValue={setValueToSend}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        flex: 1,
        gap: "10",
        paddingHorizontal: 15,
    }
});