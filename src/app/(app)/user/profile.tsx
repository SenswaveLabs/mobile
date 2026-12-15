import React, { type FC, useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text as NativeText, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { CircleAlert } from "lucide-react-native";
import Button from "@/components/common/Button";
import BottomSheetSelect from "@/components/common/BottomSheetSelect";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import ContentSection from "@/components/common/ContentSection";
import TabBar, { TabBarItem } from "@/components/common/TabBar";
import DataSourcesPane from "@/components/dataSource/DataSourcesPane";
import DefaultHeader from "@/components/headers/DefaultHeader";
import AppInformation from "@/components/user/AppInformation";
import RemoveAccountDialog from "@/components/user/RemoveAccountDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useTheme } from "@/contexts/ThemeProvider";
import { ThemeMode, useUser } from "@/contexts/domain/UserProvider";
import { useSession } from "@/contexts/SessionProvider";

const themeOptions = [
    { label: "Light", value: ThemeMode.Light },
    { label: "Dark", value: ThemeMode.Dark },
    { label: "System", value: ThemeMode.Default },
];

type ProfileTab = "account" | "sources" | "about";

const profileTabs: TabBarItem<ProfileTab>[] = [
    { key: "account", label: "Account" },
    { key: "sources", label: "Data sources", grow: 1.3 },
    { key: "about", label: "About" },
];

const toProfileTab = (value?: string | string[]): ProfileTab => {
    const first = Array.isArray(value) ? value[0] : value;
    return profileTabs.find((tab) => tab.key === first)?.key ?? "account";
};

const Profile: FC = () => {
    const { tab: tabParam } = useLocalSearchParams<{ tab?: string | string[] }>();
    const [tab, setTab] = useState<ProfileTab>(() => toProfileTab(tabParam));
    // Data sources read on first open, then stay mounted so returning does not reload them.
    const [sourcesOpened, setSourcesOpened] = useState(tab === "sources");
    const theme = useTheme();
    const user = useUser();
    const session = useSession();
    const [pending, setPending] = useState<"theme" | "delete" | null>(null);
    const [themeError, setThemeError] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [identityError, setIdentityError] = useState<string | null>(null);
    const [identityLoading, setIdentityLoading] = useState(false);
    const [showSignOutDialog, setShowSignOutDialog] = useState(false);
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const mutationLock = useRef(false);
    const focusVersion = useRef(0);
    const email = user.data?.email?.trim() ?? "";
    const hasIdentity = email.length > 0;
    const selectedTheme = user.data?.theme ?? ThemeMode.Default;
    const selectedThemeLabel =
        themeOptions.find((option) => option.value === selectedTheme)?.label ?? "System";

    useFocusEffect(
        useCallback(() => {
            const version = ++focusVersion.current;
            return () => {
                if (focusVersion.current === version) focusVersion.current++;
            };
        }, []),
    );

    const updateTheme = async (value: ThemeMode) => {
        if (!hasIdentity || mutationLock.current || value === selectedTheme) return;

        mutationLock.current = true;
        const requestVersion = focusVersion.current;
        setPending("theme");
        setThemeError(null);

        try {
            const result = await user.updateTheme(value);
            if (focusVersion.current === requestVersion && !result.isSuccess) {
                setThemeError(result.errorMessage || "Failed to update theme.");
            }
        } catch (error) {
            if (focusVersion.current === requestVersion) {
                setThemeError(
                    error instanceof Error && error.message
                        ? error.message
                        : "Failed to update theme.",
                );
            }
        } finally {
            mutationLock.current = false;
            setPending(null);
        }
    };

    const retryAccountDetails = async () => {
        if (identityLoading) return;

        const requestVersion = focusVersion.current;
        setIdentityLoading(true);
        setIdentityError(null);

        try {
            const result = await user.getUserData({ silent: true });
            if (focusVersion.current === requestVersion && !result.isSuccess) {
                setIdentityError(result.errorMessage || "Failed to load account details.");
            }
        } catch (error) {
            if (focusVersion.current === requestVersion) {
                setIdentityError(
                    error instanceof Error && error.message
                        ? error.message
                        : "Failed to load account details.",
                );
            }
        } finally {
            setIdentityLoading(false);
        }
    };

    const removeAccount = async () => {
        if (!hasIdentity || mutationLock.current) return;

        setShowDeleteDialog(false);
        mutationLock.current = true;
        const requestVersion = focusVersion.current;
        setPending("delete");
        setDeleteError(null);

        try {
            const result = await user.removeUserAccount();
            if (focusVersion.current === requestVersion && !result.isSuccess) {
                setDeleteError(result.errorMessage || "Failed to remove account.");
            }
        } catch (error) {
            if (focusVersion.current === requestVersion) {
                setDeleteError(
                    error instanceof Error && error.message
                        ? error.message
                        : "Failed to remove account.",
                );
            }
        } finally {
            mutationLock.current = false;
            setPending(null);
        }
    };

    const openDeleteDialog = () => {
        if (!hasIdentity || mutationLock.current) return;
        setShowDeleteDialog(true);
    };

    const changeTab = (next: ProfileTab) => {
        if (next === "sources") setSourcesOpened(true);
        setTab(next);
    };

    return (
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog} asChild>
            <View style={[styles.screen, { backgroundColor: theme.current.colors.background }]}>
                <RemoveAccountDialog
                    visible={showDeleteDialog}
                    onConfirm={removeAccount}
                    onCancel={() => setShowDeleteDialog(false)}
                />
                <ConfirmDialog
                    visible={showSignOutDialog}
                    title="Sign out?"
                    content="You need to sign in again to use Senswave on this device. Your homes and devices stay as they are."
                    confirmLabel="Sign out"
                    destructive={false}
                    iconName="log-out-outline"
                    onConfirm={() => {
                        setShowSignOutDialog(false);
                        session.logout();
                    }}
                    onCancel={() => setShowSignOutDialog(false)}
                />
                <Stack.Screen
                    options={{
                        header: () => (
                            <DefaultHeader
                                titlePrefix="My profile"
                                subtitle={email || undefined}
                                variant="brand"
                            />
                        ),
                    }}
                />
                <TabBar
                    items={profileTabs}
                    value={tab}
                    onChange={changeTab}
                    accessibilityLabel="My profile sections"
                />
                {sourcesOpened && (
                    <View style={tab === "sources" ? styles.screen : styles.hidden}>
                        <DataSourcesPane />
                    </View>
                )}
                {tab === "about" && <AppInformation />}
                <ScrollView
                    style={tab === "account" ? styles.screen : styles.hidden}
                    contentContainerStyle={styles.scrollContent}>
                    <View style={styles.column}>
                        {!hasIdentity && (
                            <View style={styles.identityRecovery}>
                                <NativeText
                                    style={[
                                        styles.value,
                                        { color: theme.current.colors.authForeground },
                                    ]}>
                                    Account details unavailable
                                </NativeText>
                                <NativeText
                                    style={[
                                        styles.helper,
                                        { color: theme.current.colors.authMuted },
                                    ]}>
                                    You can change the theme or delete your account after the
                                    details load.
                                </NativeText>
                                {identityError && (
                                    <Alert icon={CircleAlert} variant="destructive">
                                        <AlertDescription>{identityError}</AlertDescription>
                                    </Alert>
                                )}
                                <Button
                                    name="Retry account details"
                                    type="brand-outline"
                                    loading={identityLoading}
                                    disabled={identityLoading}
                                    onPress={retryAccountDetails}
                                    style={styles.actionButton}
                                />
                            </View>
                        )}

                        <ContentSection title="Preferences">
                            <View style={styles.preferences}>
                                <View>
                                    <BottomSheetSelect
                                        title="Theme"
                                        value={selectedThemeLabel}
                                        disabled={!hasIdentity || pending !== null}
                                        busy={pending === "theme"}
                                        options={themeOptions.map((option) => ({
                                            label: option.label,
                                            selected: selectedTheme === option.value,
                                            onPress: () => updateTheme(option.value),
                                        }))}
                                    />
                                    {themeError && (
                                        <Alert
                                            icon={CircleAlert}
                                            variant="destructive"
                                            style={styles.themeError}>
                                            <AlertDescription>{themeError}</AlertDescription>
                                        </Alert>
                                    )}
                                </View>
                                <View accessible style={styles.readout}>
                                    <NativeText
                                        style={[
                                            styles.label,
                                            { color: theme.current.colors.authForeground },
                                        ]}>
                                        Language
                                    </NativeText>
                                    <NativeText
                                        style={[
                                            styles.value,
                                            { color: theme.current.colors.authMuted },
                                        ]}>
                                        English
                                    </NativeText>
                                </View>
                            </View>
                        </ContentSection>

                        <Button
                            name="Sign out"
                            type="brand-outline"
                            loading={false}
                            onPress={() => setShowSignOutDialog(true)}
                            style={styles.signOut}
                        />

                        <ContentSection
                            title="Delete account"
                            helper="Permanently deletes your account and the homes you own, with their devices, automations and data sources. People you share those homes with lose access."
                            separated
                            actions={
                                <>
                                    {deleteError && (
                                        <Alert
                                            icon={CircleAlert}
                                            variant="destructive"
                                            style={styles.deleteError}>
                                            <AlertDescription>{deleteError}</AlertDescription>
                                        </Alert>
                                    )}
                                    <AlertDialogTrigger asChild>
                                        <Button
                                            name="Delete account"
                                            type="brand-destructive"
                                            loading={pending === "delete"}
                                            disabled={!hasIdentity || pending !== null}
                                            onPress={openDeleteDialog}
                                            style={styles.actionButton}
                                        />
                                    </AlertDialogTrigger>
                                </>
                            }
                        />
                    </View>
                </ScrollView>
            </View>
        </AlertDialog>
    );
};

export default Profile;

const styles = StyleSheet.create({
    screen: { flex: 1 },
    scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 },
    column: { width: "100%", maxWidth: 448, alignSelf: "center" },
    hidden: { display: "none" },
    identityRecovery: { gap: 12, marginBottom: 24 },
    readout: { gap: 4 },
    label: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
    helper: { fontSize: 14, lineHeight: 20 },
    value: { fontSize: 16, lineHeight: 24 },
    signOut: { width: "100%", marginTop: 32 },
    preferences: { gap: 24 },
    actionButton: { width: "100%" },
    themeError: { marginTop: 12 },
    deleteError: { marginBottom: 12 },
});
