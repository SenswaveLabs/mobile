import React, { createContext, useState, useContext, ReactNode, useCallback } from "react";

export interface MenuItem {
    name: string;
    onPress: () => void;
}

interface MenuContextProps {
    enabled: boolean;
    menuItems: MenuItem[];
    initialize: (items: MenuItem[]) => void;
}

const MenuContext = createContext<MenuContextProps>({
    enabled: false,
    menuItems: [],
    initialize: (items: MenuItem[]) => {
        console.info("[MenuContext] Provider not initialized");
    },
});

export const useMenu = () => useContext(MenuContext);

export const MenuProvider = ({ children }: { children: ReactNode }) => {
    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
    const [enabled, setEnabled] = useState<boolean>(false);

    const initialize = useCallback((items: MenuItem[]) => {
        if (items.length === 0) {
            console.warn("[MenuProvider] No menu items provided");
            setMenuItems([]);
            setEnabled(false);
            return;
        }

        // ✅ Only update if the items actually changed (avoiding unnecessary rerenders)
        setMenuItems((prevItems) => {
            const isSame = JSON.stringify(prevItems) === JSON.stringify(items);
            if (isSame) return prevItems; // No update needed

            console.info("[MenuProvider] Menu items updated");
            return items;
        });

        setEnabled(true);
    }, []);

    console.info("[MenuProvider] Initialized");

    return (
        <MenuContext.Provider value={{ enabled, menuItems, initialize }}>
            {children}
        </MenuContext.Provider>
    );
};
