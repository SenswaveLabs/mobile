import React, { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useSignalR } from "../SignalRProvider";
import { useHomes } from "./HomeProvider";

interface LiveUpdateProperties {
    addDeviceTileCallback: (deviceId: string, callback: (message: string) => Promise<any>) => void;
    addDeviceCallback: (deviceId: string, callback: (message: string) => Promise<any>) => void;
    addWidgetCallback: (deviceId: string, callback: (message: string) => Promise<any>) => void;
    addHomeDataSourceCallback: (callback: (message: string) => Promise<any>) => void;
}

const LiveUpdateContext = createContext<LiveUpdateProperties>({
    addDeviceTileCallback: (deviceId: string, callback: (message: string) => Promise<any>) => {},
    addDeviceCallback: (deviceId: string, callback: (message: string) => Promise<any>) => {},

    addWidgetCallback: (widgetId: string, callback: (message: string) => Promise<any>) => {},

    addHomeDataSourceCallback: (callback: (message: string) => Promise<any>) => {},
});

type WidgetsActionUpdate = {
    deviceId: string;
    items: string[];
};

export const useLiveUpdate = () => useContext(LiveUpdateContext);

export const LiveUpdateProvider = ({ children }: any) => {
    const signalR = useSignalR();
    const home = useHomes();

    const addDeviceTileCallback = useCallback(
        (deviceId: string, callback: (message: string) => Promise<any>) => {
            devicesCallbacks.current.set(deviceId, callback);
            console.debug(`[Live Update] Callback set for device: ${deviceId}`);
        },
        [],
    );

    const addWidgetCallback = useCallback(
        (widgetId: string, callback: (message: string) => Promise<any>) => {
            widgetsCallbacks.current.set(widgetId, callback);
            console.debug(`[Live Update] Callback set for widget: ${widgetId}`);
        },
        [],
    );

    const addDeviceCallback = useCallback(
        (deviceId: string, callback: (message: string) => Promise<any>) => {
            deviceCallbacks.current.set(deviceId, callback);
            console.debug(`[Live Update] Callback set for device: ${deviceId}`);
        },
        [],
    );

    const addHomeDataSourceCallback = useCallback((callback: (message: string) => Promise<any>) => {
        homeDataSourceCallback.current = callback;
        console.debug(`[Live Update] Callback set for home data source`);
    }, []);

    const devicesCallbacks = useRef<Map<string, (message: string) => Promise<any>>>(new Map());
    const homeDataSourceCallback = useRef<(message: string) => Promise<any>>(() =>
        Promise.resolve(),
    );
    const widgetsCallbacks = useRef<Map<string, (message: string) => Promise<any>>>(new Map());
    const deviceCallbacks = useRef<Map<string, (message: string) => Promise<any>>>(new Map());

    useEffect(() => {
        if (signalR.data.connection) {
            signalR.data.connection.off("Update");

            signalR.data.connection.on("Update", (updateType: string, data: any) => {
                console.info(`[Live Update] Received update: ${updateType}`);

                if (updateType === "deviceTileActionUpdate") {
                    try {
                        const deviceId = data.deviceId;
                        const callback = devicesCallbacks.current.get(deviceId);
                        if (callback) {
                            callback(data);
                        }
                    } catch (error) {
                        console.error(
                            "[Live Update] Error executing deviceTileActionUpdate",
                            error,
                        );
                    }
                } else if (updateType === "widgetsActionUpdate") {
                    try {
                        const updateData = data as WidgetsActionUpdate;

                        const deviceCallback = deviceCallbacks.current.get(updateData.deviceId);

                        if (deviceCallback) {
                            deviceCallback(data);
                        }

                        // for (const widgetId of updateData.items) {
                        //     const callback = widgetsCallbacks.current.get(widgetId);
                        //     if (callback) {
                        //         callback(data);
                        //     }
                        // }
                    } catch (error) {
                        console.error(
                            `[Live Update] Error executing deviceTileActionUpdate ${error}`,
                        );
                    }
                } else if (updateType === "dataSourceStateUpdate") {
                    try {
                        console.info("[Live Update] DataSourceStateUpdate");
                        const callback = homeDataSourceCallback.current;
                        if (callback) {
                            callback(data);
                        }
                    } catch (error) {
                        console.error("[Live Update] Error executing dataSourceStateUpdate", error);
                    }
                } else {
                    console.info(`[Live Update] Unknown update type: ${updateType}`);
                }
            });

            signalR.data.connection.on(
                "AccessNotGrantedToHome",
                (homeId: string, message: string) => {
                    console.error("[Live Update] Access not granted to home:", homeId);
                },
            );
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signalR.data.connection]);

    useEffect(() => {
        if (home.current && signalR.data.connection) {
            console.info(`[Live Update] Observing updates for new home: ${home.current.id}`);
            signalR.data.connection.invoke("Initialize", home.current.id);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [home.current, signalR.data.connection]);

    const value = {
        addDeviceTileCallback,
        addDeviceCallback,
        addWidgetCallback,
        addHomeDataSourceCallback,
    };

    return <LiveUpdateContext.Provider value={value}>{children}</LiveUpdateContext.Provider>;
};
