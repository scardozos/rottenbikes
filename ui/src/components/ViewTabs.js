import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';

// Underlined tabs that switch what a list shows (a filter). Deliberately unlike
// the boxed segmented sort control below it, so the two never read as one.
const ViewTabs = ({ options, value, onChange }) => {
    const { theme } = useContext(ThemeContext);
    const styles = React.useMemo(() => createStyles(theme), [theme]);

    return (
        <View style={styles.container} accessibilityRole="tablist">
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
                        <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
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
        gap: Math.round(24 * theme.scale),
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
        marginBottom: theme.metrics.spacing.md,
    },
    tab: {
        minHeight: Math.round(44 * theme.scale),
        justifyContent: 'flex-end',
    },
    label: {
        ...theme.typography.bodyBold,
        color: theme.colors.subtext,
        paddingBottom: Math.round(8 * theme.scale),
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
