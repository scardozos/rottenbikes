import React, { useContext } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';
import { computeTrend } from '../utils/ratings';

import Icon from './Icon';

const HealthTrendBadge = ({ aggregates, subcategory = 'overall' }) => {
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const styles = React.useMemo(() => createStyles(theme), [theme]);

    if (!aggregates || aggregates.length === 0) return null;

    const w2 = aggregates.find(a => a.subcategory === subcategory && a.window === '2w')?.average_rating;
    const w1 = aggregates.find(a => a.subcategory === subcategory && a.window === '1w')?.average_rating;

    // We need at least w1 and w2 to compare trends
    if (w1 == null || w2 == null) return null;

    const trend = computeTrend(w1, w2);
    let iconName = 'arrow-forward';
    let color = theme.colors.subtext;
    let label = t(`trend_${trend}`);

    if (trend === 'improving') {
        iconName = 'trending-up';
        color = theme.colors.success;
    } else if (trend === 'degrading') {
        iconName = 'trending-down';
        color = theme.colors.danger || theme.colors.error;
    }

    // A plain arrow and label in the trend colour: no pill.
    return (
        <View style={styles.trend}>
            <Icon name={iconName} size={16} color={color} />
            <Text style={[styles.label, { color }]}>{label}</Text>
        </View>
    );
};

const createStyles = (theme) => StyleSheet.create({
    trend: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        marginTop: 6,
    },
    label: {
        ...theme.typography.captionBold,
    },
});

export default HealthTrendBadge;
