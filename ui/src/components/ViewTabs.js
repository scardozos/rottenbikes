import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';

// Underlined tabs that switch what a list shows (a filter). Deliberately unlike
// the boxed segmented sort control below it, so the two never read as one.
const ViewTabs = ({ options, value, onChange, large = false }) => {
    const { theme } = useContext(ThemeContext);
    const styles = React.useMemo(() => createStyles(theme), [theme]);

    return (
        <View style={[styles.container, large && styles.containerLarge]} accessibilityRole="tablist">
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <TouchableOpacity
                        key={option.value}
                        onPress={() => onChange(option.value)}
                        style={styles.tab}
                        activeOpacity={0.7}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        aria-selected={selected}
                    >
                        <Text style={[styles.label, large && styles.labelLarge, selected && styles.labelSelected]} numberOfLines={1}>
                            {option.label}
                        </Text>
                        <View style={[styles.bar, selected && styles.barSelected]} />
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const createStyles = (theme) => StyleSheet.create({
    container: {
        flexDirection: 'row',
        gap: 24,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
        marginBottom: theme.metrics.spacing.md,
    },
    containerLarge: {
        gap: 36,
        marginBottom: theme.metrics.spacing.lg,
    },
    tab: {
        minHeight: 44,
        justifyContent: 'flex-end',
    },
    label: {
        ...theme.typography.bodyBold,
        color: theme.colors.subtext,
        paddingBottom: 8,
    },
    labelLarge: {
        fontSize: 21,
        lineHeight: 26,
        paddingBottom: 10,
    },
    labelSelected: {
        color: theme.colors.text,
    },
    bar: {
        height: 3,
        marginBottom: -1,
        backgroundColor: 'transparent',
    },
    barSelected: {
        backgroundColor: theme.colors.primary,
    },
});

export default ViewTabs;
