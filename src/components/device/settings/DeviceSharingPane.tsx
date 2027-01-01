import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import Button from "@/components/common/Button";
import ContentSection from "@/components/common/ContentSection";
import Loading from "@/components/common/Loading";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useHttpClient } from "@/contexts/HttpClientProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import {
    accessLabel,
    DEVICE_ACCESS,
    DeviceSharing,
    readDeviceSharings,
} from "@/utils/deviceSharing";
import { requestFailure } from "@/utils/requestFailure";
import { CircleAlert } from "lucide-react-native";
import React, { FC, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const LOAD_FAILED = "Couldn't load access to this device. Try again.";
const SAVE_FAILED = "Couldn't change the access. Try again.";

/** The access of every person of the home to one device. Only the owner of the home sees it. */
const DeviceSharingPane: FC<{ deviceId: string }> = ({ deviceId }) => {
    const httpClient = useHttpClient();
    const { colors } = useTheme().current;
    const [people, setPeople] = useState<DeviceSharing[]>();
    const [loadError, setLoadError] = useState("");
    const [saving, setSaving] = useState("");
    const [saveError, setSaveError] = useState({ email: "", message: "" });
    const lock = useRef(false);
    const request = useRef(0);

    const load = async () => {
        const current = ++request.current;
        setLoadError("");
        try {
            const response = await httpClient.get(`v1/devices/sharings?deviceId=${deviceId}`);
            if (!response.isSuccess || !response.response) throw new Error(LOAD_FAILED);
            const items = readDeviceSharings(await response.response.json());
            if (current === request.current) setPeople(items);
        } catch {
            if (current === request.current) setLoadError(LOAD_FAILED);
        }
    };

    useEffect(() => {
        setPeople(undefined);
        void load();
        // The HTTP client changes identity on renders; only the device starts a read.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deviceId]);

    /** Without a type the access from the home applies again. */
    const change = async (person: DeviceSharing, sharingType?: string) => {
        const unchanged = sharingType
            ? !!person.sharingId && person.sharingType === sharingType
            : !person.sharingId;
        if (lock.current || unchanged) return;
        lock.current = true;
        setSaving(person.friendEmail);
        setSaveError({ email: "", message: "" });
        let message = "";
        try {
            const response = sharingType
                ? await httpClient.put("v1/devices/sharings", {
                      deviceId,
                      sharingType,
                      friendEmail: person.friendEmail,
                  })
                : await httpClient.delete(`v1/devices/sharings/${person.sharingId}`);
            if (response.isSuccess) await load();
            else message = requestFailure(response, SAVE_FAILED);
        } catch {
            message = SAVE_FAILED;
        } finally {
            lock.current = false;
            setSaving("");
        }
        if (message) setSaveError({ email: person.friendEmail, message });
    };

    return (
        <ScrollView contentContainerStyle={styles.pane}>
            <ContentSection
                title="Sharing"
                helper="Access of people in this home to this device. Access set here replaces their access from the home.">
                <View style={styles.people}>
                    {!!loadError && (
                        <View style={styles.error}>
                            <Alert
                                icon={CircleAlert}
                                variant="destructive"
                                accessibilityRole="alert"
                                accessibilityLiveRegion="polite">
                                <AlertDescription>{loadError}</AlertDescription>
                            </Alert>
                            <Button
                                name="Retry"
                                type="brand-outline"
                                loading={false}
                                onPress={() => void load()}
                            />
                        </View>
                    )}
                    {!people && !loadError && <Loading />}
                    {people?.length === 0 && (
                        <Text style={[styles.text, { color: colors.authMuted }]}>
                            Nobody else has access to this home. Invite people in the Sharing tab of
                            the home settings first.
                        </Text>
                    )}
                    {people?.map((person) => (
                        <View key={person.friendEmail} style={styles.person}>
                            <BottomSheetSelect
                                title={person.friendEmail}
                                sheetTitle="Access to this device"
                                value={accessLabel(person)}
                                disabled={!!saving}
                                options={[
                                    {
                                        label: "Same as home",
                                        description: "Follows the access to the home.",
                                        selected: !person.sharingId,
                                        onPress: () => void change(person),
                                    },
                                    ...DEVICE_ACCESS.map(({ type, label, description }) => ({
                                        label,
                                        description,
                                        selected: !!person.sharingId && person.sharingType === type,
                                        onPress: () => void change(person, type),
                                    })),
                                ]}
                            />
                            {saveError.email === person.friendEmail && (
                                <Text
                                    accessibilityLiveRegion="polite"
                                    style={[styles.text, { color: colors.error }]}>
                                    {saveError.message}
                                </Text>
                            )}
                        </View>
                    ))}
                </View>
            </ContentSection>
        </ScrollView>
    );
};

export default DeviceSharingPane;

const styles = StyleSheet.create({
    pane: {
        flexGrow: 1,
        width: "100%",
        maxWidth: 448,
        alignSelf: "center",
        padding: 16,
    },
    people: { gap: 24, paddingTop: 8 },
    person: { gap: 6 },
    error: { gap: 12 },
    text: { fontSize: 14, lineHeight: 20 },
});
