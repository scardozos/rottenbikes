import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';
import Icon from './Icon';

// Mechanical / electric as a two-way choice, with the same icons the bikes list uses.
const BikeTypeToggle = ({ isElectric, onChange }) => {
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const styles = React.useMemo(() => createStyles(theme), [theme]);
    const options = [
        { electric: false, label: t('mechanical'), icon: 'bicycle' },
        { electric: true, label: t('electric'), icon: 'flash' },
    ];

    return (
        <View style={styles.container}>
            <Text style={styles.label}>{t('bike_type')}</Text>
            <View style={styles.segmented} accessibilityRole="radiogroup">
                {options.map((option, index) => {
                    const selected = option.electric === isElectric;
                    const color = selected ? theme.colors.buttonText : theme.colors.text;
                    return (
                        <TouchableOpacity
                            key={option.icon}
                            style={[styles.segment, index > 0 && styles.divider, selected && styles.active]}
                            onPress={() => onChange(option.electric)}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: selected }}
                            aria-checked={selected}
                        >
                            <Icon name={option.icon} size={Math.round(18 * theme.scale)} color={color} />
                            <Text style={[styles.text, { color }]}>{option.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
};

const createStyles = (theme) => StyleSheet.create({
    container: {
        marginBottom: 16,
    },
    label: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
        marginBottom: 6,
    },
    segmented: {
        flexDirection: 'row',
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
        overflow: 'hidden',
    },
    segment: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: Math.round(48 * theme.scale),
        backgroundColor: theme.colors.card,
    },
    divider: {
        borderLeftWidth: 1,
        borderLeftColor: theme.colors.border,
    },
    active: {
        backgroundColor: theme.colors.primary,
    },
    text: {
        ...theme.typography.bodyBold,
    },
});

export default BikeTypeToggle;
