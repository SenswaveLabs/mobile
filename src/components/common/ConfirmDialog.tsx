import React, { FC } from "react";
import Dialog from "@/components/common/Dialog";
import Icon from "@/components/common/Icon";

interface ConfirmDialogProps {
    visible: boolean;
    title: string;
    content: string;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
}

const ConfirmDialog: FC<ConfirmDialogProps> = ({
    visible,
    title,
    content,
    confirmLabel = "Remove",
    onConfirm,
    onCancel,
}) => {
    return (
        <Dialog
            visible={visible}
            onDismiss={onCancel}
            title={title}
            content={content}
            icon={<Icon icon="alert-outline" size={24} color="error" />}
            actions={[
                { label: "Cancel", onPress: onCancel, variant: "text" },
                { label: confirmLabel, onPress: onConfirm, variant: "filled", destructive: true },
            ]}
        />
    );
};

export default ConfirmDialog;
