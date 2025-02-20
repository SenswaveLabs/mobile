import React, { createContext, useContext, FC, PropsWithChildren } from "react";
import RootToast from "react-native-root-toast";
import { useTheme } from "./ThemeProvider";

interface ToastContextType {
    success: (message: string) => void;
    info: (message: string) => void;
    error: (message: string) => void;
}

const ToastContext = createContext<ToastContextType>({
    success: () => {
        console.debug("[Toast Context] Not initialized.");
    },
    error: () => {
        console.debug("[Toast Context] Not initialized.");
    },
    info: () => {
        console.debug("[Toast Context] Not initialized.");
    },
});

export const useToast = () => useContext(ToastContext);

export const ToastProvider: FC<PropsWithChildren> = ({ children }) => {
    const theme = useTheme();

    const success = (message: string) => {
        RootToast.show(message, {
            position: RootToast.positions.BOTTOM,
            duration: 4000,
            backgroundColor: theme.current.colors.success,
            textColor: theme.current.colors.secondary,
            shadow: true,
        });
    };

    const error = (message: string) => {
        RootToast.show(message, {
            position: RootToast.positions.BOTTOM,
            duration: 4000,
            backgroundColor: theme.current.colors.error,
            textColor: theme.current.colors.secondary,
            shadow: true,
        });
    };

    const info = (message: string) => {
        RootToast.show(message, {
            position: RootToast.positions.BOTTOM,
            duration: 4000,
            backgroundColor: theme.current.colors.info,
            textColor: theme.current.colors.secondary,
            shadow: true,
        });
    };

    return (
        <ToastContext.Provider value={{ success, error, info }}>{children}</ToastContext.Provider>
    );
};
