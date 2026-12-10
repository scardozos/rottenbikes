import { useEffect } from 'react';
import { Platform, Dimensions, useWindowDimensions } from 'react-native';

// Big screens (desktop monitors, especially vertical ones) draw the whole app
// larger, the way browser zoom would, instead of a small phone-sized layout
// floating in empty space. Phones, tablets and ordinary laptop screens stay 1x.
//
// The zoom is the smaller of the width and height ratios to a reference size,
// so a tall monitor scales by its width and a wide one by its height.
const REFERENCE_WIDTH = 915;
const REFERENCE_HEIGHT = 900;
const MAX_ZOOM = 1.5;

export const computeZoom = (width, height) => {
    if (Platform.OS !== 'web' || !width || !height) return 1;
    const zoom = Math.min(width / REFERENCE_WIDTH, height / REFERENCE_HEIGHT);
    // Two decimals avoid sub-pixel churn while a window is being resized.
    return Math.max(1, Math.min(MAX_ZOOM, Math.round(zoom * 100) / 100));
};

// Size of the window in the app's own (zoomed) pixels.
export const toViewport = ({ width, height }) => {
    const zoom = computeZoom(width, height);
    return { width: width / zoom, height: height / zoom, zoom };
};

export const getViewport = () => toViewport(Dimensions.get('window'));

// Like useWindowDimensions, but in the app's own (zoomed) pixels.
export const useViewport = () => toViewport(useWindowDimensions());

// Exposes the zoom factor as --rb-zoom on <html> and keeps it current on resize.
// webStyles.js applies `zoom: var(--rb-zoom, 1)` to #root and RNW modal portals
// rather than <html> itself, so third-party overlays appended to <body> (like
// hCaptcha's challenge popup) stay in true 1x viewport coordinates. Web only.
export const installWebZoom = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') return;
    const apply = () => {
        const zoom = computeZoom(window.innerWidth, window.innerHeight);
        if (zoom === 1) {
            document.documentElement.style.removeProperty('--rb-zoom');
        } else {
            document.documentElement.style.setProperty('--rb-zoom', String(zoom));
        }
    };
    apply();
    window.addEventListener('resize', apply);
};

// Lines a stack header's title up with a centred content column of maxWidth
// (whose own left edge sits at the screen edge plus `gutter` on narrow screens).
export const useHeaderTitleInset = (navigation, maxWidth, gutter = 16) => {
    const { width } = useViewport();
    const inset = Math.max(0, (width - maxWidth) / 2 - gutter);
    useEffect(() => {
        navigation.setOptions({ headerTitleContainerStyle: { paddingLeft: inset } });
    }, [navigation, inset]);
};
