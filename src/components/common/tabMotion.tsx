import React, { FC, ReactNode, useEffect, useRef, useState } from "react";
import { StyleProp, StyleSheet, TextStyle, View } from "react-native";
import Animated, {
    Easing,
    FadeInLeft,
    FadeInRight,
    interpolateColor,
    ReduceMotion,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";

// One timing for every tab change, so marker, label and content read as a single move.
const easing = Easing.bezier(0.16, 1, 0.3, 1);
const timing = { duration: 280, easing, reduceMotion: ReduceMotion.System };
const SECTION_OFFSET = 24;

/**
 * Shows the pressed tab at once and hands the change to the owner on the next frame, so the
 * marker is already moving while the new section renders.
 */
export function useTabSelection<T extends string>(
    value: T | undefined,
    onChange: (key: T) => void,
): [T | undefined, (key: T) => void] {
    const [pressed, setPressed] = useState<T | undefined>(undefined);
    const frame = useRef<number | undefined>(undefined);
    const latestChange = useRef(onChange);
    latestChange.current = onChange;

    useEffect(
        () => () => {
            if (frame.current !== undefined) cancelAnimationFrame(frame.current);
        },
        [],
    );

    const select = (key: T) => {
        if (frame.current !== undefined) cancelAnimationFrame(frame.current);
        setPressed(key);
        frame.current = requestAnimationFrame(() => {
            frame.current = undefined;
            // Cleared together with the owner's update; a refused change returns the marker.
            setPressed(undefined);
            if (key !== value) latestChange.current(key);
        });
    };
    return [pressed ?? value, select];
}

/** 0–1 selection progress that starts settled and animates only later changes. */
function useSelectedProgress(selected: boolean) {
    const progress = useSharedValue(selected ? 1 : 0);
    useEffect(() => {
        progress.value = withTiming(selected ? 1 : 0, timing);
    }, [progress, selected]);
    return progress;
}

interface TabLabelProps {
    selected: boolean;
    color: string;
    selectedColor: string;
    style?: StyleProp<TextStyle>;
    numberOfLines?: number;
    children: ReactNode;
}

export const TabLabel: FC<TabLabelProps> = ({
    selected,
    color,
    selectedColor,
    style,
    numberOfLines,
    children,
}) => {
    const progress = useSelectedProgress(selected);
    const animated = useAnimatedStyle(() => ({
        color: interpolateColor(progress.value, [0, 1], [color, selectedColor]),
    }));
    return (
        <Animated.Text numberOfLines={numberOfLines} style={[style, animated]}>
            {children}
        </Animated.Text>
    );
};

/** Crossfades two colors of the same glyph; icon fonts do not take an animated color. */
export const TabIcon: FC<{ selected: boolean; icon: ReactNode; selectedIcon: ReactNode }> = ({
    selected,
    icon,
    selectedIcon,
}) => {
    const progress = useSelectedProgress(selected);
    const idle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
    const active = useAnimatedStyle(() => ({ opacity: progress.value }));
    return (
        <View>
            <Animated.View style={idle}>{icon}</Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, active]}>{selectedIcon}</Animated.View>
        </View>
    );
};

export interface TabFrame {
    x: number;
    width: number;
}

/** Selected fill behind content-sized tabs. Mount it once the selected tab is measured. */
export const TabPill: FC<{ frame: TabFrame; color: string }> = ({ frame, color }) => {
    const x = useSharedValue(frame.x);
    const width = useSharedValue(frame.width);
    useEffect(() => {
        x.value = withTiming(frame.x, timing);
        width.value = withTiming(frame.width, timing);
    }, [x, width, frame.x, frame.width]);
    const animated = useAnimatedStyle(() => ({
        width: width.value,
        transform: [{ translateX: x.value }],
    }));
    return (
        <Animated.View
            pointerEvents="none"
            style={[styles.pill, { backgroundColor: color }, animated]}
        />
    );
};

interface TabUnderlineProps {
    /** Relative tab widths, in order. */
    grow: number[];
    index: number;
    color: string;
    /** Space between tabs. */
    gap?: number;
    /** Horizontal padding of the tab row. */
    inset?: number;
}

/** Selected underline for tabs that share the row width; needs no per-tab measurement. */
export const TabUnderline: FC<TabUnderlineProps> = ({ grow, index, color, gap = 0, inset = 0 }) => {
    const total = grow.reduce((sum, item) => sum + item, 0);
    const before = grow.slice(0, Math.max(0, index)).reduce((sum, item) => sum + item, 0);
    const start = before / total;
    const size = (grow[index] ?? 0) / total;
    const left = useSharedValue(start);
    const width = useSharedValue(size);
    useEffect(() => {
        left.value = withTiming(start, timing);
        width.value = withTiming(size, timing);
    }, [left, width, start, size]);
    const animated = useAnimatedStyle(() => ({
        left: `${left.value * 100}%`,
        width: `${width.value * 100}%`,
    }));
    return (
        // Widening the track by one gap makes every tab own an equal share including its gap.
        <View pointerEvents="none" style={[styles.track, { left: inset, right: inset - gap }]}>
            <Animated.View style={[styles.underline, { paddingRight: gap }, animated]}>
                <View style={[styles.line, { backgroundColor: color }]} />
            </Animated.View>
        </View>
    );
};

interface SectionTransitionProps {
    section: string;
    /** The side the section's tab sits on. */
    from: "left" | "right";
    children: ReactNode;
}

/** Brings a newly selected section in from its tab's side; the first one appears in place. */
export const SectionTransition: FC<SectionTransitionProps> = ({ section, from, children }) => {
    const [initial] = useState(section);
    const switched = useRef(false);
    useEffect(() => {
        if (section !== initial) switched.current = true;
    }, [section, initial]);
    const entrance = from === "right" ? FadeInRight : FadeInLeft;
    return (
        <Animated.View
            key={section}
            style={styles.section}
            entering={
                switched.current || section !== initial
                    ? entrance
                          .duration(timing.duration)
                          .easing(easing)
                          .withInitialValues({
                              transform: [
                                  {
                                      translateX:
                                          from === "right" ? SECTION_OFFSET : -SECTION_OFFSET,
                                  },
                              ],
                          })
                          .reduceMotion(ReduceMotion.System)
                    : undefined
            }>
            {children}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    pill: { position: "absolute", left: 0, top: 0, bottom: 0, borderRadius: 24 },
    track: { position: "absolute", bottom: 0, height: 2 },
    underline: { position: "absolute", top: 0, bottom: 0 },
    line: { flex: 1 },
    section: { flex: 1 },
});
