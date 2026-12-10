import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';
import { AuthContext } from '../context/AuthContext';
import { getRelativeTime } from '../utils/time';
import { getCondition } from '../utils/ratings';
import Icon from './Icon';
import Badge from './Badge';
import ConditionTile from './ConditionTile';

// One report in a list: a row between grout rules, like the bikes list, not a card.
// Tapping it shows the full comment and the score for each part.
const ReviewItem = React.memo(({ item, isExpanded, onToggle, onEdit }) => {
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const { userId } = useContext(AuthContext);
    const styles = React.useMemo(() => createStyles(theme), [theme]);

    const parts = item.ratings ? Object.entries(item.ratings).filter(([key]) => key !== 'overall') : [];
    const overall = item.ratings?.overall;
    const filledStars = Math.max(0, Math.min(5, Math.round(overall || 0)));
    const author = item.poster_username || t('anonymous');
    const canEdit = item.poster_id === userId && onEdit;
    const canExpand = parts.length > 0 || !!item.comment;

    return (
        <Pressable
            style={styles.row}
            onPress={canExpand ? onToggle : undefined}
            disabled={!canExpand}
            accessibilityRole="button"
            accessibilityState={{ expanded: isExpanded }}
            accessibilityLabel={`${t('review_by')} ${author}. ${overall != null ? `${overall.toFixed(1)} / 5` : ''}`}
        >
            <View style={styles.headerRow}>
                <View style={styles.stars}>
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Icon
                            key={i}
                            name={i <= filledStars ? 'star' : 'star-outline'}
                            size={Math.round(16 * theme.scale)}
                            color={i <= filledStars ? theme.colors.star : theme.colors.border}
                        />
                    ))}
                    {overall != null && <Text style={styles.score}>{overall.toFixed(1)}</Text>}
                </View>

                <View style={styles.headerRight}>
                    <Text style={styles.time}>{getRelativeTime(item.created_at, t)}</Text>
                    {canEdit && (
                        <TouchableOpacity
                            onPress={onEdit}
                            style={styles.editButton}
                            accessibilityRole="button"
                            accessibilityLabel={t('edit_review')}
                            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                        >
                            <Icon name="create-outline" size={Math.round(15 * theme.scale)} color={theme.colors.primary} />
                            <Text style={styles.editText}>{t('edit')}</Text>
                        </TouchableOpacity>
                    )}
                    {canExpand && (
                        <Icon
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={Math.round(18 * theme.scale)}
                            color={theme.colors.subtext}
                        />
                    )}
                </View>
            </View>

            {item.comment ? (
                <Text style={styles.comment} numberOfLines={isExpanded ? undefined : 3}>
                    {item.comment}
                </Text>
            ) : null}

            {isExpanded && parts.length > 0 && (
                <View style={styles.parts}>
                    {parts.map(([key, score]) => (
                        <View key={key} style={styles.part}>
                            <ConditionTile condition={getCondition(score)} size={Math.round(28 * theme.scale)} />
                            <Text style={styles.partLabel} numberOfLines={1}>{t(key) || key}</Text>
                            <Text style={styles.partScore}>{score}</Text>
                        </View>
                    ))}
                </View>
            )}

            <View style={styles.footerRow}>
                <Text style={styles.author} numberOfLines={1}>{author}</Text>
                {item.was_scanned && (
                    <Badge
                        label={t('qr_verified')}
                        variant="success"
                        size="sm"
                        icon={<Icon name="qr-code-outline" size={11} color={theme.colors.success} />}
                    />
                )}
            </View>
        </Pressable>
    );
});

const createStyles = (theme) => StyleSheet.create({
    row: {
        paddingVertical: Math.round(14 * theme.scale),
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    stars: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    score: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
        marginLeft: 6,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    time: {
        ...theme.typography.small,
        color: theme.colors.subtext,
    },
    editButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        minHeight: 24,
    },
    editText: {
        ...theme.typography.captionBold,
        color: theme.colors.primary,
    },
    comment: {
        ...theme.typography.body,
        color: theme.colors.text,
        marginTop: Math.round(8 * theme.scale),
    },
    parts: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        rowGap: Math.round(12 * theme.scale),
        marginTop: Math.round(14 * theme.scale),
    },
    part: {
        width: '50%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: Math.round(10 * theme.scale),
        paddingRight: 16,
    },
    partLabel: {
        ...theme.typography.body,
        flex: 1,
        color: theme.colors.subtext,
    },
    partScore: {
        ...theme.typography.bodyBold,
        color: theme.colors.text,
    },
    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 8,
    },
    author: {
        ...theme.typography.small,
        color: theme.colors.subtext,
        flexShrink: 1,
    },
});

ReviewItem.displayName = 'ReviewItem';

export default ReviewItem;
