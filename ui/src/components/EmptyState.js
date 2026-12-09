import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import Icon from './Icon';

// A quiet, centred message for an empty list: icon, heading, hint, optional action.
const EmptyState = ({
    icon = 'file-tray-outline',
    title,
    description,
    action,
    style,
}) => {
    const { theme } = useTheme();

    return (
        <View style={[styles.container, style]}>
            {typeof icon === 'string' ? (
                <Icon name={icon} size={36} color={theme.colors.subtext} style={styles.icon} />
            ) : (
                <View style={styles.icon}>{icon}</View>
            )}
            {title && (
                <Text style={[styles.text, theme.typography.h3, { color: theme.colors.text }]}>
                    {title}
                </Text>
            )}
            {description && (
                <Text style={[styles.text, styles.description, theme.typography.body, { color: theme.colors.subtext }]}>
                    {description}
                </Text>
            )}
            {action && <View style={styles.action}>{action}</View>}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        paddingHorizontal: 24,
        width: '100%',
    },
    icon: {
        marginBottom: 12,
    },
    text: {
        textAlign: 'center',
        maxWidth: 420,
    },
    description: {
        marginTop: 6,
    },
    action: {
        marginTop: 20,
    },
});

export default EmptyState;
