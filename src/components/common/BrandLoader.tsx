import React, { FC, ReactNode, useEffect } from "react";
import Animated, {
    Easing,
    ReduceMotion,
    SharedValue,
    useAnimatedProps,
    useSharedValue,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, Path } from "react-native-svg";

// The mark from the app icon (src/assets/icon.png): five hexagon cells, the centre one cut by a
// wave. Drawn in the icon's 1024 grid.
const LIT = "#F7B817";
const DIM = "#7A6331";
const SPACING = 162;
const RADIUS = 148;
const CORNER = 24;
const SQRT3 = Math.sqrt(3);
// One loop: a soft dip in brightness travels across the cells.
const LOOP_MS = 1800;

const cellCentre = (q: number, r: number): [number, number] => [
    512 + SPACING * SQRT3 * (q + r / 2),
    512 + SPACING * 1.5 * r,
];

function hexagon(cx: number, cy: number): string {
    const points = [...Array(6)].map((_, i) => {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        return [cx + RADIUS * Math.cos(angle), cy + RADIUS * Math.sin(angle)];
    });
    let path = "";
    points.forEach((corner, i) => {
        const previous = points[(i + 5) % 6];
        const next = points[(i + 1) % 6];
        const t = CORNER / RADIUS;
        const start = [
            corner[0] + (previous[0] - corner[0]) * t,
            corner[1] + (previous[1] - corner[1]) * t,
        ];
        const end = [corner[0] + (next[0] - corner[0]) * t, corner[1] + (next[1] - corner[1]) * t];
        path += `${i ? "L" : "M"}${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
        path += `Q${corner[0].toFixed(1)} ${corner[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
    });
    return `${path}Z`;
}

const LEFT = cellCentre(-1, 0);
const CENTRE = cellCentre(0, 0);
const RIGHT = cellCentre(1, 0);
const TOP = cellCentre(1, -1);
const BOTTOM = cellCentre(-1, 1);

const waveY = CENTRE[1] + 12;
const waveLeft = CENTRE[0] - RADIUS;
const waveRight = CENTRE[0] + RADIUS;
const WAVE =
    `M${waveLeft} ${waveY + 20}C${waveLeft + 60} ${waveY - 58} ${CENTRE[0] - 50} ${waveY - 58} ` +
    `${CENTRE[0]} ${waveY}S${waveRight - 60} ${waveY + 58} ${waveRight} ${waveY - 20}`;

const AnimatedG = Animated.createAnimatedComponent(G);

interface CellProperties {
    progress: SharedValue<number>;
    order: number;
    children: ReactNode;
}

const Cell: FC<CellProperties> = ({ progress, order, children }) => {
    const animatedProps = useAnimatedProps(() => {
        // Distance of this cell from the travelling dip, 0 at its centre and 0.5 opposite.
        const phase = (((progress.value - order / 5) % 1) + 1) % 1;
        const distance = Math.abs(phase - 0.5);
        const dip = Math.max(0, 1 - distance * 4);
        return { opacity: 1 - 0.55 * dip };
    });
    return <AnimatedG animatedProps={animatedProps}>{children}</AnimatedG>;
};

interface BrandLoaderProperties {
    size?: number;
    // Colour of the gap that cuts the wave; the screen background behind the loader.
    gapColor: string;
}

/** The Senswave mark with its cells dimming in turn; still when the system reduces motion. */
const BrandLoader: FC<BrandLoaderProperties> = ({ size = 96, gapColor }) => {
    const progress = useSharedValue(0);

    useEffect(() => {
        progress.value = withRepeat(
            withTiming(1, {
                duration: LOOP_MS,
                easing: Easing.linear,
                reduceMotion: ReduceMotion.System,
            }),
            -1,
            false,
            undefined,
            ReduceMotion.System,
        );
    }, [progress]);

    return (
        <Svg
            width={size}
            height={size}
            viewBox="96 96 832 832"
            accessibilityRole="progressbar"
            accessibilityLabel="Loading">
            <Defs>
                <ClipPath id="brand-loader-centre">
                    <Path d={hexagon(CENTRE[0], CENTRE[1])} />
                </ClipPath>
            </Defs>
            <Cell progress={progress} order={0}>
                <Path d={hexagon(LEFT[0], LEFT[1])} fill={LIT} />
            </Cell>
            <Cell progress={progress} order={1}>
                <Path d={hexagon(BOTTOM[0], BOTTOM[1])} fill={LIT} />
            </Cell>
            <Cell progress={progress} order={2}>
                <G clipPath="url(#brand-loader-centre)">
                    <Path d={hexagon(CENTRE[0], CENTRE[1])} fill={DIM} />
                    <Path d={`${WAVE}V${CENTRE[1] + RADIUS}H${waveLeft}Z`} fill={LIT} />
                    <Path d={WAVE} fill="none" stroke={gapColor} strokeWidth={26} />
                </G>
            </Cell>
            <Cell progress={progress} order={3}>
                <Path d={hexagon(TOP[0], TOP[1])} fill={LIT} />
            </Cell>
            <Cell progress={progress} order={4}>
                <Path d={hexagon(RIGHT[0], RIGHT[1])} fill={DIM} />
            </Cell>
        </Svg>
    );
};

export default BrandLoader;
