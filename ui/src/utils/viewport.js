import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';

export const WIDE_MIN = 900;
export const DESKTOP_SCALE = 1.25;

export const LAYOUT = {
    narrow: { contentMax: 640, readingMax: 620, authMax: 440 },
    wide: { contentMax: 1060, readingMax: 1060, authMax: 560 },
};

export const isWideViewport = (width) => width >= WIDE_MIN;

export const scaleSize = (value, scale) => Math.round(value * scale);

export const buildResponsiveTheme = (base, wide) => {
    if (!wide) return base;
    const scale = DESKTOP_SCALE;
    const scaledTypography = {};
    for (const [key, style] of Object.entries(base.typography)) {
        scaledTypography[key] = {
            ...style,
            fontSize: scaleSize(style.fontSize, scale),
            ...(style.lineHeight != null ? { lineHeight: scaleSize(style.lineHeight, scale) } : null),
        };
    }
    const scaledSpacing = {};
    for (const [key, val] of Object.entries(base.metrics.spacing)) {
        scaledSpacing[key] = scaleSize(val, scale);
    }
    return {
        ...base,
        wide: true,
        scale,
        layout: LAYOUT.wide,
        typography: scaledTypography,
        metrics: {
            ...base.metrics,
            spacing: scaledSpacing,
        },
    };
};

export const headerTitleInset = (windowWidth, maxWidth, gutter = 16) =>
    Math.max(0, (windowWidth - maxWidth) / 2 - gutter);

// Lines a stack header's title up with a centred content column of maxWidth
// (whose own left edge sits at the screen edge plus `gutter` on narrow screens).
export const useHeaderTitleInset = (navigation, maxWidth, gutter = 16) => {
    const { width } = useWindowDimensions();
    const inset = headerTitleInset(width, maxWidth, gutter);
    useEffect(() => {
        navigation.setOptions({ headerTitleContainerStyle: { paddingLeft: inset } });
    }, [navigation, inset]);
};
