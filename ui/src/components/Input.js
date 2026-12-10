import React, { forwardRef, useState, useCallback } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

// Focus ring for text fields. Browsers draw their own outline on top of our
// border; that outline is turned off for inputs (utils/webStyles) and fields
// show this instead: a cobalt border thickened by a spread shadow, so the
// layout doesn't move. Pass the field's own onFocus/onBlur to keep them working.
export const useFocusRing = (theme, { onFocus, onBlur } = {}) => {
    const [focused, setFocused] = useState(false);
    const handleFocus = useCallback((e) => { setFocused(true); onFocus?.(e); }, [onFocus]);
    const handleBlur = useCallback((e) => { setFocused(false); onBlur?.(e); }, [onBlur]);
    const ringStyle = focused
        ? { borderColor: theme.colors.primary, boxShadow: `0 0 0 1px ${theme.colors.primary}` }
        : null;
    return { focused, ringStyle, onFocus: handleFocus, onBlur: handleBlur };
};

const Input = forwardRef(({
    label,
    error,
    leftIcon,
    rightIcon,
    containerStyle,
    inputStyle,
    labelStyle,
    errorStyle,
    style,
    onFocus,
    onBlur,
    ...props
}, ref) => {
    const { theme } = useTheme();
    const scale = theme?.scale || 1;
    const ring = useFocusRing(theme, { onFocus, onBlur });

    return (
        <View style={[styles.container, containerStyle]}>
            {label && (
                <Text style={[
                    styles.label,
                    theme.fonts.bold,
                    { color: theme.colors.text, fontSize: Math.round(14 * scale) },
                    labelStyle,
                ]}>
                    {label}
                </Text>
            )}
            <View style={[
                styles.inputWrapper,
                {
                    backgroundColor: theme.colors.inputBackground,
                    borderColor: error ? theme.colors.error : theme.colors.fieldBorder,
                    borderRadius: theme.metrics.radii.md,
                    minHeight: Math.round(48 * scale),
                    paddingHorizontal: Math.round(12 * scale),
                },
                style,
                ring.ringStyle,
            ]}>
                {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}
                <TextInput
                    ref={ref}
                    placeholderTextColor={theme.colors.placeholder}
                    style={[
                        styles.input,
                        theme.fonts.regular,
                        { color: theme.colors.text, fontSize: Math.round(16 * scale) },
                        inputStyle,
                    ]}
                    {...props}
                    onFocus={ring.onFocus}
                    onBlur={ring.onBlur}
                />
                {rightIcon && <View style={styles.rightIcon}>{rightIcon}</View>}
            </View>
            {error && (
                <Text style={[
                    styles.errorText,
                    { color: theme.colors.error, fontSize: Math.round(12 * scale) },
                    errorStyle,
                ]}>
                    {error}
                </Text>
            )}
        </View>
    );
});

Input.displayName = 'Input';

const styles = StyleSheet.create({
    container: {
        marginBottom: 12,
        width: '100%',
    },
    label: {
        fontSize: 14,
        marginBottom: 6,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        minHeight: 48,
        paddingHorizontal: 12,
    },
    input: {
        flex: 1,
        height: '100%',
        paddingVertical: 10,
        fontSize: 16,
    },
    leftIcon: {
        marginRight: 8,
    },
    rightIcon: {
        marginLeft: 8,
    },
    errorText: {
        fontSize: 12,
        marginTop: 4,
    },
});

export default Input;
