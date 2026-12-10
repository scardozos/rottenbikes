import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';

const SORT_OPTIONS = [
    { value: 'recent', labelKey: 'sort_recent' },
    { value: 'rating', labelKey: 'sort_rating' },
    { value: 'most_reviewed', labelKey: 'sort_most_reviewed' },
];

const SortDropdown = ({ selectedSort, onSortChange, large = false }) => {
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);

    const styles = React.useMemo(() => createStyles(theme), [theme]);

    // A segmented control, the same shape as the window selector on Bike details.
    return (
        <View style={styles.container} accessibilityRole="tablist">
            {SORT_OPTIONS.map((option, index) => {
                const isSelected = selectedSort === option.value;
                return (
                    <TouchableOpacity
                        key={option.value}
                        onPress={() => onSortChange(option.value)}
                        style={[
                            styles.segment,
                            large && styles.segmentLarge,
                            index > 0 && styles.segmentDivider,
                            isSelected && styles.segmentActive,
                        ]}
                        activeOpacity={0.7}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: isSelected }}
                        aria-selected={isSelected}
                    >
                        <Text
                            style={[styles.segmentText, large && styles.segmentTextLarge, isSelected && styles.segmentTextActive]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.85}
                        >
                            {t(option.labelKey) || option.labelKey}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const createStyles = (theme) => StyleSheet.create({
    container: {
        flexDirection: 'row',
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
        overflow: 'hidden',
    },
    segment: {
        flex: 1,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    segmentLarge: {
        minHeight: 58,
        paddingHorizontal: 12,
    },
    segmentDivider: {
        borderLeftWidth: 1,
        borderLeftColor: theme.colors.border,
    },
    segmentActive: {
        backgroundColor: theme.colors.primary,
        borderLeftColor: theme.colors.primary,
    },
    segmentText: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
    },
    segmentTextLarge: {
        fontSize: 17,
        lineHeight: 21,
    },
    segmentTextActive: {
        color: theme.colors.buttonText,
    },
});

export default SortDropdown;
