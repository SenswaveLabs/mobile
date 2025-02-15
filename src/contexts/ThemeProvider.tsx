import React, { createContext, useState, ReactNode, useEffect } from "react";
import { useColorScheme } from "react-native";

type ThemeColors = {
    primary: string;
    secondary: string;
    background: string;
    complementary: string;
    textOnPrimary: string;
    textOnSecondary: string;
    textOnBackground: string;
    error: string;
    success: string;
    warning: string;
    info: string;
};

const LightMode: ThemeColors = {
    primary: "#F5F5F5",
    secondary: "#33363F",
    background: "#DFE6F8",
    complementary: "#EBAB17",
    textOnPrimary: "#33363F",
    textOnSecondary: "#F5F5F5",
    textOnBackground: "#33363F",
    error: "#DE7171",
    success: "#C1E1C1",
    warning: "#FFB74D",
    info: "#64B5F6",
};

const DarkMode: ThemeColors = {
    primary: "#1E1E1E",
    secondary: "#2A2A2A",
    background: "#121212",
    complementary: "#FFB74D",
    textOnPrimary: "#F5F5F5",
    textOnSecondary: "#E0E0E0",
    textOnBackground: "#F5F5F5",
    error: "#FF5252",
    success: "#81C784",
    warning: "#FFB74D",
    info: "#64B5F6",
};

type Theme = {
    type: "light" | "dark";
    colors: ThemeColors;
};

const Default: Theme = {
    type: "light",
    colors: LightMode,
};

interface ThemeProperties {
    theme: Theme;
}

export const ThemeContext = createContext<ThemeProperties>({
    theme: Default,
});

interface ThemeProviderProps {
    children: ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
    const [theme, setTheme] = useState<Theme>(Default);

    const colorScheme = useColorScheme();

    useEffect(() => {
        const initialize: () => void = () => {
            if (colorScheme === "dark") {
                setTheme({ type: "dark", colors: DarkMode });
            } else {
                setTheme({ type: "light", colors: LightMode });
            }
        };
        initialize();
    }, [colorScheme]);

    return <ThemeContext.Provider value={{ theme }}>{children}</ThemeContext.Provider>;
};
