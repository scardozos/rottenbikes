import React, { useEffect, useMemo, useContext } from 'react';
import { Text, TouchableOpacity, StyleSheet, Animated, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';
import Icon from './Icon';

// Height of the tab bar above the safe area (see AppNavigator): the toast sits
// just above it so it never covers the tabs.
const TAB_BAR = Platform.OS === 'web' ? 68 : 49;
const GAP = 12;

const Toast = ({ message, type = 'success', onClose, duration = 4000 }) => {
    const { theme } = useTheme();
    const { t } = useContext(LanguageContext);
    const insets = useSafeAreaInsets();
    const opacity = useMemo(() => new Animated.Value(0), []);

    useEffect(() => {
        const anim = Animated.sequence([
            Animated.timing(opacity, {
                toValue: 1,
                duration: 200,
                useNativeDriver: Platform.OS !== 'web',
            }),
            Animated.delay(duration),
            Animated.timing(opacity, {
                toValue: 0,
                duration: 200,
                useNativeDriver: Platform.OS !== 'web',
            }),
        ]);

        anim.start(({ finished }) => {
            if (finished && onClose) onClose();
        });

        return () => anim.stop();
    }, [opacity, duration, onClose]);

    let backgroundColor = theme.colors.success;
    let textColor = theme.colors.onSuccess || theme.colors.buttonText;
    if (type === 'error') {
        backgroundColor = theme.colors.danger || theme.colors.error;
        textColor = theme.colors.onDanger || theme.colors.buttonText;
    } else if (type === 'info') {
        backgroundColor = theme.colors.primary;
        textColor = theme.colors.buttonText;
    }

    return (
        <Animated.View
            style={[
                styles.container,
                {
                    opacity,
                    backgroundColor,
                    bottom: insets.bottom + TAB_BAR + GAP,
                    borderRadius: theme.metrics.radii.md,
                    borderColor: theme.colors.rule,
                },
            ]}
            accessibilityLiveRegion="assertive"
            accessibilityRole="alert"
        >
            <Text style={[styles.message, theme.typography.bodyBold, { color: textColor }]}>{message}</Text>
            <TouchableOpacity
                onPress={onClose}
                style={styles.closeButton}
                accessibilityRole="button"
                accessibilityLabel={t('close')}
            >
                <Icon name="close" size={20} color={textColor} />
            </TouchableOpacity>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 16,
        right: 16,
        maxWidth: 560,
        alignSelf: 'center',
        marginHorizontal: 'auto',
        paddingVertical: 10,
        paddingLeft: 16,
        paddingRight: 4,
        borderWidth: 2,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 9999,
        elevation: 5,
    },
    message: {
        flex: 1,
    },
    closeButton: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default Toast;
