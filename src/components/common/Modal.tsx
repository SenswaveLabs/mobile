import { useModal } from "@/contexts/ModalProvider";
import { useTheme } from "@/contexts/ThemeProvider";
import { shadowStyles } from "@/styles/shadowStyles";
import React, { FC, ReactNode } from "react";
import { Modal as NativeModal, Pressable } from "react-native";
import { ScrollView } from "react-native-gesture-handler";

interface SenswaveModalProps {
    children: ReactNode;
}

const SenswaveModal: FC<SenswaveModalProps> = ({ children }) => {
    const theme = useTheme();
    const modal = useModal();

    return (
        <NativeModal
            style={{}}
            visible={modal.opened}
            transparent
            animationType="fade"
            onRequestClose={() => modal.close()}>
            <Pressable
                style={{
                    flex: 1,
                    backgroundColor: "rgba(0,0,0,0.5)",
                    justifyContent: "center",
                    alignItems: "center",
                }}
                onPress={() => modal.close()}>
                <Pressable
                    onPress={() => {}}
                    style={{
                        width: "85%",
                        maxHeight: "60%",
                        backgroundColor: theme.current.colors.background,
                        borderRadius: 12,
                        ...shadowStyles.default,
                    }}>
                    <ScrollView style={{ padding: 16 }} showsVerticalScrollIndicator={false}>
                        {children}
                    </ScrollView>
                </Pressable>
            </Pressable>
        </NativeModal>
    );
};

export default SenswaveModal;
