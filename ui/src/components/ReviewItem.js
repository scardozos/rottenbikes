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
const ReviewItem = React.memo(({ item, isExpanded, onToggle, onEdit, large = false }) => {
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
            style={[styles.row, large && styles.rowLarge]}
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
                            size={large ? 22 : 16}
                            color={i <= filledStars ? theme.colors.star : theme.colors.border}
                        />
                    ))}
                    {overall != null && <Text style={[styles.score, large && styles.scoreLarge]}>{overall.toFixed(1)}</Text>}
                </View>

                <View style={styles.headerRight}>
                    <Text style={[styles.time, large && styles.metaLarge]}>{getRelativeTime(item.created_at, t)}</Text>
                    {canEdit && (
                        <TouchableOpacity
                            onPress={onEdit}
                            style={styles.editButton}
                            accessibilityRole="button"
                            accessibilityLabel={t('edit_review')}
                            hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                        >
                            <Icon name="create-outline" size={large ? 19 : 15} color={theme.colors.primary} />
                            <Text style={[styles.editText, large && styles.editTextLarge]}>{t('edit')}</Text>
                        </TouchableOpacity>
                    )}
                    {canExpand && (
                        <Icon
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={large ? 23 : 18}
                            color={theme.colors.subtext}
                        />
                    )}
                </View>
            </View>

            {item.comment ? (
                <Text style={[styles.comment, large && styles.commentLarge]} numberOfLines={isExpanded ? undefined : 3}>
                    {item.comment}
                </Text>
            ) : null}

            {isExpanded && parts.length > 0 && (
                <View style={styles.parts}>
                    {parts.map(([key, score]) => (
                        <View key={key} style={styles.part}>
                            <ConditionTile condition={getCondition(score)} size={large ? 42 : 28} />
                            <Text style={[styles.partLabel, large && styles.partTextLarge]} numberOfLines={1}>{t(key) || key}</Text>
                            <Text style={[styles.partScore, large && styles.partTextLarge]}>{score}</Text>
                        </View>
                    ))}
                </View>
            )}

            <View style={styles.footerRow}>
                <Text style={[styles.author, large && styles.metaLarge]} numberOfLines={1}>{author}</Text>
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
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
    },
    rowLarge: {
        paddingVertical: 22,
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
    scoreLarge: {
        fontSize: 19,
        lineHeight: 24,
        marginLeft: 8,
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
    metaLarge: {
        fontSize: 17,
        lineHeight: 22,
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
    editTextLarge: {
        fontSize: 18,
        lineHeight: 22,
    },
    comment: {
        ...theme.typography.body,
        color: theme.colors.text,
        marginTop: 8,
    },
    commentLarge: {
        fontSize: 21,
        lineHeight: 29,
        marginTop: 12,
    },
    parts: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        rowGap: 12,
        marginTop: 14,
    },
    part: {
        width: '50%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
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
    partTextLarge: {
        fontSize: 20,
        lineHeight: 26,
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
