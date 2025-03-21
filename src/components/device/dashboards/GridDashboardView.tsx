import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Dimensions } from "react-native";
import WidgetView from "../widgets/WidgetView";
import { useTheme } from "@/contexts/ThemeProvider";
import { useDashboards } from "@/contexts/custom/DashboardProvider";

const InvalidWidget = (id: string): CalculatedWidget => {
    return {
        id: id,
        name: "Unknown",
        type: -1,
        configuration: {},
        updatedAtUtc: "",
        createdAtUtc: "",
    };
};

export type CalculatedWidget = {
    id: string;
    name: string;
    type: number;

    configuration: any;

    updatedAtUtc: string;
    createdAtUtc: string;
};

type PositionedWidget = {
    widgetId: string;
    row: number;
    rowSpan: number;
    column: number;
    columnSpan: number;
};

type GridDashboardConfiguration = {
    columns: number;
    rows: number;
    calculatedWidgets: any[];
    positionedWidgets: PositionedWidget[];
};

export default function GridDashboardView() {
    const theme = useTheme();
    const dashboards = useDashboards();

    const [rows, setRows] = useState(0);
    const [columns, setColumns] = useState(0);
    const [positionedWidgets, setPositionedWidgets] = useState<PositionedWidget[]>([]);
    const [calculatedWidgets, setCalculatedWidgets] = useState<CalculatedWidget[]>([]);

    useEffect(() => {
        if (!dashboards.currentDashboard) {
            console.warn("[GridDashboardView] No current dashboard found.");
            return;
        }

        const configuration = dashboards.currentDashboard!
            .configuration as GridDashboardConfiguration;

        setRows(configuration.rows);
        setColumns(configuration.columns);
        setPositionedWidgets(configuration.positionedWidgets);
        setCalculatedWidgets(configuration.calculatedWidgets);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dashboards.currentDashboard]);

    const paddingHorizontal = 15;
    const gap = 7;

    // Get screen width and height to calculate grid sizes
    const screenWidth = Dimensions.get("window").width - 2 * paddingHorizontal;
    const screenHeight = Dimensions.get("window").height - 200; // Subtract extra padding

    // Define grid item width & height including the gap
    const gridItemWidth = (screenWidth - (columns - 1) * gap) / columns;
    const gridItemHeight = (screenHeight - (rows - 1) * gap) / rows;

    if (!positionedWidgets || !calculatedWidgets) {
        return (
            <View style={styles.container}>
                <Text>Failed to fetch dashboard please refresh.</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {positionedWidgets.map((widget, index) => {
                const calculatedWidget =
                    calculatedWidgets.find((w) => w.id === widget.widgetId) ||
                    InvalidWidget(widget.widgetId);

                return (
                    <View
                        key={`r${widget.row}` + `c${widget.column}`}
                        style={{
                            position: "absolute",
                            justifyContent: "center",
                            alignItems: "center",
                            borderRadius: 8,
                            width:
                                gridItemWidth * widget.columnSpan + gap * (widget.columnSpan - 1),
                            height: gridItemHeight * widget.rowSpan + gap * (widget.rowSpan - 1),
                            left: widget.column * (gridItemWidth + gap),
                            top: widget.row * (gridItemHeight + gap),
                            borderColor: theme.current.colors.secondary,
                            borderWidth: 1.5,
                        }}>
                        <WidgetView widget={calculatedWidget} />
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        position: "absolute",
        left: 15,
        paddingHorizontal: 15,
        paddingTop: 20,
    },
});
