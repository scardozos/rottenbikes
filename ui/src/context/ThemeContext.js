import React, { createContext, useState, useEffect, useContext, useMemo } from 'react';
import { Appearance, useWindowDimensions } from 'react-native';
import storage from '../utils/storage';
import { LAYOUT, buildResponsiveTheme, isWideViewport } from '../utils/viewport';

export const ThemeContext = createContext();

// Trencadís world: whitewash ground, charcoal grout, a cobalt glaze shell,
// and three flat glazes reserved for bike condition (see DESIGN.md).

const metrics = {
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
    // Tiles, not pills: small radii everywhere except true pill controls.
    radii: { sm: 2, md: 4, lg: 6, xl: 12, pill: 9999 },
};

// Schibsted Grotesk, loaded in App.js. Two weights only, to keep the bundle light:
// regular for reading, extra bold for numbers, verdicts, headings and labels.
export const fontFamilies = {
    regular: 'SchibstedGrotesk_400Regular',
    bold: 'SchibstedGrotesk_800ExtraBold',
};

const fonts = {
    regular: { fontFamily: fontFamilies.regular, fontWeight: '400' },
    medium: { fontFamily: fontFamilies.regular, fontWeight: '400' },
    bold: { fontFamily: fontFamilies.bold, fontWeight: '800' },
    heavy: { fontFamily: fontFamilies.bold, fontWeight: '800' },
};

const typography = {
    display: { fontFamily: fontFamilies.bold, fontSize: 48, lineHeight: 50, letterSpacing: -1 },
    h1: { fontFamily: fontFamilies.bold, fontSize: 32, lineHeight: 36, letterSpacing: -0.5 },
    h2: { fontFamily: fontFamilies.bold, fontSize: 24, lineHeight: 28 },
    h3: { fontFamily: fontFamilies.bold, fontSize: 20, lineHeight: 24 },
    body: { fontFamily: fontFamilies.regular, fontSize: 16, lineHeight: 22 },
    bodyBold: { fontFamily: fontFamilies.bold, fontSize: 16, lineHeight: 22 },
    caption: { fontFamily: fontFamilies.regular, fontSize: 14, lineHeight: 19 },
    captionBold: { fontFamily: fontFamilies.bold, fontSize: 14, lineHeight: 19 },
    small: { fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 17 },
    label: { fontFamily: fontFamilies.bold, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase' },
};

// No soft card shadows in this world: structure comes from grout lines and colour.
// Only floating layers (sheets, toasts) get a real offset shadow.
const flat = { shadowColor: 'transparent', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 };

const baseTheme = {
    metrics,
    typography,
    fonts,
    wide: false,
    scale: 1,
    layout: LAYOUT.narrow,
};

export const themes = {
    dark: {
        ...baseTheme,
        dark: true,
        colors: {
            primary: '#3468D1', // cobalt glaze
            secondary: '#6E9BF0',
            header: '#2B5FC2',
            onHeader: '#FFFFFF',
            background: '#17191D', // charcoal grout
            card: '#22252B',
            text: '#EEF1F4',
            subtext: '#A9AEB6',
            border: '#3A3E46', // hairline
            fieldBorder: '#7A808A',
            grout: '#0E0F12', // heavy rules and tile grout
            rule: '#EEF1F4',
            notification: '#3468D1',
            inputBackground: '#2A2E35',
            placeholder: '#9AA0A8',
            // State colours stay off the condition glazes, which mean bike condition only.
            error: '#FF8FA3',
            danger: '#FF8FA3',
            onDanger: '#17191D',
            success: '#6E9BF0',
            onSuccess: '#17191D',
            warning: '#C9A3D9', // violet shard: electric bikes and highlights
            star: '#EEF1F4', // review stars in ink, never a condition glaze
            ghostBackground: 'rgba(255, 255, 255, 0.08)',
            buttonText: '#FFFFFF',
            // Condition glazes: reserved for bike condition, nothing else.
            condition: {
                good: '#3FB993',
                check: '#E8B53A',
                skip: '#EE6E57',
                none: '#3A3E46',
                onGood: '#17191D',
                onCheck: '#17191D',
                onSkip: '#17191D',
                goodText: '#3FB993',
                checkText: '#E8B53A',
                skipText: '#EE6E57',
            },
        },
        shadows: {
            sm: flat,
            md: flat,
            lg: { shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 12 },
        }
    },
    light: {
        ...baseTheme,
        dark: false,
        colors: {
            primary: '#1F4FA3', // cobalt glaze
            secondary: '#2B5FC2',
            header: '#1F4FA3',
            onHeader: '#FFFFFF',
            background: '#F3F5F7', // whitewashed lime
            card: '#FFFFFF',
            text: '#24262B', // charcoal grout
            subtext: '#50545B',
            border: '#C9CDD3', // hairline
            fieldBorder: '#6A6F77',
            grout: '#24262B', // heavy rules and tile grout
            rule: '#24262B',
            notification: '#1F4FA3',
            inputBackground: '#FFFFFF',
            placeholder: '#6A6F77',
            // State colours stay off the condition glazes, which mean bike condition only.
            error: '#A3123A',
            danger: '#A3123A',
            onDanger: '#FFFFFF',
            success: '#1F4FA3',
            onSuccess: '#FFFFFF',
            warning: '#7A3E8E', // violet shard: electric bikes and highlights
            star: '#24262B', // review stars in ink, never a condition glaze
            ghostBackground: 'rgba(36, 38, 43, 0.06)',
            buttonText: '#FFFFFF',
            // Condition glazes: reserved for bike condition, nothing else.
            condition: {
                good: '#1F7A63',
                check: '#D9A21B',
                skip: '#B83A26',
                none: '#C9CDD3',
                onGood: '#FFFFFF',
                onCheck: '#24262B',
                onSkip: '#FFFFFF',
                goodText: '#1F7A63',
                checkText: '#8A6208',
                skipText: '#B83A26',
            },
        },
        shadows: {
            sm: flat,
            md: flat,
            lg: { shadowColor: '#24262B', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.18, shadowRadius: 16, elevation: 12 },
        }
    }
};

export const ThemeProvider = ({ children }) => {
    // Without a saved choice, follow the phone's own light/dark setting.
    const [themeName, setThemeName] = useState(() => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light'));
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await storage.getItem('userTheme');
            if (savedTheme) {
                setThemeName(savedTheme);
            }
        } catch (e) {
            console.log('Failed to load theme', e);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleTheme = async () => {
        const newTheme = themeName === 'dark' ? 'light' : 'dark';
        setThemeName(newTheme);
        try {
            await storage.setItem('userTheme', newTheme);
        } catch (e) {
            console.log('Failed to save theme', e);
        }
    };

    const { width } = useWindowDimensions();
    const wide = isWideViewport(width);
    const theme = useMemo(() => buildResponsiveTheme(themes[themeName], wide), [themeName, wide]);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const contextValue = useMemo(() => ({ theme, themeName, toggleTheme, isDark: themeName === 'dark' }), [theme, themeName]);

    return (
        <ThemeContext.Provider value={contextValue}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
