import React, { createContext, useState, useContext, ReactNode, useCallback } from "react";

export interface MenuItem {
    id: string;
    name: string;
    onPress: () => void;
}

interface MenuContextProps {
    enabled: boolean;
    menuItems: MenuItem[];
    initialize: (items: MenuItem[]) => void;
    reset: () => void;
}

const MenuContext = createContext<MenuContextProps>({
    enabled: false,
    menuItems: [],
    initialize: () => {
        console.info("[MenuContext] Provider not initialized");
    },
    reset: () => {
        console.info("[MenuContext] Provider not initialized");
    },
});

export const useMenu = () => useContext(MenuContext);

export const MenuProvider = ({ children }: { children: ReactNode }) => {
    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
    const [enabled, setEnabled] = useState<boolean>(false);

    const reset = () => {
        if (menuItems.length !== 0) {
            console.info("[MenuProvider] Menu items reset.");
            setMenuItems([]);
            setEnabled(false);
        }

        console.info("[MenuProvider] Skipping menu items reset.");
    };

    const initialize = useCallback((items: MenuItem[]) => {
        if (items.length === 0) {
            console.warn("[MenuProvider] No menu items provided");
            return;
        }

        setMenuItems((prevItems) => {
            const isSame = JSON.stringify(prevItems) === JSON.stringify(items);

            if (isSame) {

                console.log(prevItems)
                console.log(items)

                console.info("[MenuProvider] Menu items are the same, not updating");
                return prevItems;
            }

            console.info("[MenuProvider] Menu items updated");
            return items;
        });

        setEnabled(true);
    }, []);

    console.info("[MenuProvider] Initialized.");

    return (
        <MenuContext.Provider value={{ enabled, menuItems, initialize, reset }}>
            {children}
        </MenuContext.Provider>
    );
};
