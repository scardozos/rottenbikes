import React from 'react';
import { View } from 'react-native';
import Svg, { Rect, Polygon } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

// The condition tile: a glazed square that is whole when the bike (or part) is sound,
// cracked when it needs a check, and shattered into trencadís when it's a skip.
// Shards are drawn in a 100-unit box and laid on charcoal grout.

const SHARDS = {
    good: [[0, 0, 100, 0, 100, 100, 0, 100]],
    check: [
        [0, 0, 62, 0, 48, 46, 0, 38],
        [62, 0, 100, 0, 100, 58, 48, 46],
        [0, 38, 48, 46, 100, 58, 100, 100, 0, 100],
    ],
    skip: [
        [0, 0, 41, 0, 33, 29, 0, 21],
        [41, 0, 79, 0, 66, 24, 33, 29],
        [79, 0, 100, 0, 100, 34, 66, 24],
        [0, 21, 33, 29, 29, 56, 0, 50],
        [33, 29, 66, 24, 70, 51, 29, 56],
        [66, 24, 100, 34, 100, 64, 70, 51],
        [0, 50, 29, 56, 21, 80, 0, 77],
        [29, 56, 70, 51, 60, 84, 21, 80],
        [70, 51, 100, 64, 100, 100, 80, 100, 60, 84],
        [0, 77, 21, 80, 37, 100, 0, 100],
        [21, 80, 60, 84, 80, 100, 37, 100],
    ],
};

const toPoints = (coords) => {
    const pairs = [];
    for (let i = 0; i < coords.length; i += 2) {
        pairs.push(`${coords[i]},${coords[i + 1]}`);
    }
    return pairs.join(' ');
};

const ConditionTile = ({ condition, size = 40, style, accessibilityLabel }) => {
    const { theme } = useTheme();
    const glazes = theme.colors.condition;
    const fill = condition ? glazes[condition] : glazes.none;
    const shards = SHARDS[condition] || SHARDS.good;
    // Keep the grout line a constant pixel width whatever the tile size.
    const groutPx = Math.max(1.5, size / 40);
    const stroke = (groutPx * 100) / size;

    return (
        <View
            style={[{ width: size, height: size }, style]}
            accessible={!!accessibilityLabel}
            accessibilityRole={accessibilityLabel ? 'image' : undefined}
            accessibilityLabel={accessibilityLabel}
        >
            <Svg width={size} height={size} viewBox="0 0 100 100">
                <Rect x="0" y="0" width="100" height="100" fill={theme.colors.grout} />
                {shards.map((coords, i) => (
                    <Polygon
                        key={i}
                        points={toPoints(coords)}
                        fill={fill}
                        stroke={theme.colors.grout}
                        strokeWidth={stroke}
                        strokeLinejoin="round"
                    />
                ))}
            </Svg>
        </View>
    );
};

export default ConditionTile;
