import React, {
    createContext,
    useState,
    useEffect,
    useContext,
    FC,
    PropsWithChildren,
} from "react";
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
    current: Theme;
    updateTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeProperties>({
    current: Default,
    updateTheme: () => {
        console.debug("No theme update function provided.");
    },
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider: FC<PropsWithChildren> = ({ children }) => {
    const [theme, setTheme] = useState<Theme>(Default);

    const colorScheme = useColorScheme();

    useEffect(() => {
        const initialize: () => void = () => {
            // TODO: Impprove with persistence

            if (colorScheme === "dark") {
                setTheme({ type: "dark", colors: DarkMode });
                console.debug("[Theme Provider] Dark mode enabled.");
            } else {
                setTheme({ type: "light", colors: LightMode });
                console.debug("[Theme Provider] Light mode enabled.");
            }
        };
        initialize();
    }, [colorScheme]);

    const updateTheme = (newTheme: Theme) => {
        setTheme(newTheme);
        console.debug("[Theme Provider] Theme updated.");
    };

    return (
        <ThemeContext.Provider value={{ current: theme, updateTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};
