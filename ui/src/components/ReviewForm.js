import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import Button from './Button';
import { useFocusRing } from './Input';
import Icon from './Icon';
import ConditionTile from './ConditionTile';
import { getCondition } from '../utils/ratings';

export const StarRating = ({ label, value, onValueChange, theme, styles, onInfoPress }) => {
    const handleStarPress = (star) => {
        if (Platform.OS !== 'web') {
            try {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch {
                // Fallback silently if haptics unavailable
            }
        }
        onValueChange(star);
    };

    // The tile glazes and cracks with the score, like the part tiles on Bike details.
    const condition = value > 0 ? getCondition(value) : null;

    return (
        <View style={styles.ratingRow}>
            <ConditionTile condition={condition} size={Math.round(44 * theme.scale)} />
            <View style={styles.ratingBody}>
            <View style={styles.labelRow}>
                <Text style={styles.ratingLabel}>{label}</Text>
                <TouchableOpacity
                    onPress={onInfoPress}
                    style={styles.infoButton}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    accessibilityRole="button"
                    accessibilityLabel={`${label} info`}
                >
                    <Icon name="information-circle-outline" size={Math.round(18 * theme.scale)} color={theme.colors.primary} />
                </TouchableOpacity>
            </View>
            <View style={styles.starsContainer}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                        key={star}
                        onPress={() => handleStarPress(star)}
                        style={styles.starTouchTarget}
                        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                        accessibilityRole="button"
                        accessibilityLabel={`${label}: ${star}/5`}
                        accessibilityState={{ selected: star === value }}
                    >
                        <Icon
                            name={star <= value ? 'star' : 'star-outline'}
                            size={Math.round(34 * theme.scale)}
                            color={star <= value ? theme.colors.star : theme.colors.border}
                        />
                    </TouchableOpacity>
                ))}
            </View>
            </View>
        </View>
    );
};

export const ReviewForm = ({
    title,
    breaks, setBreaks,
    seat, setSeat,
    sturdiness, setSturdiness,
    power, setPower,
    pedals, setPedals,
    overall,
    comment, setComment,
    onSubmit,
    onDelete,
    loading,
    submitButtonText,
    t, theme
}) => {
    const [modalVisible, setModalVisible] = useState(false);
    const [activeCategory, setActiveCategory] = useState(null);

    const handleInfoPress = (category) => {
        setActiveCategory(category);
        setModalVisible(true);
    };

    const styles = React.useMemo(() => createStyles(theme), [theme]);
    const commentRing = useFocusRing(theme);
    const overallCondition = overall !== null && overall !== undefined ? getCondition(overall) : null;

    return (
        <KeyboardAvoidingView
            style={styles.keyboardAvoid}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
            <ScrollView
                contentContainerStyle={styles.container}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets={true}
            >
                {title && <Text style={styles.title}>{title}</Text>}

                <View style={styles.ratingsList}>
                    <StarRating label={t('breaks')} value={breaks || 0} onValueChange={setBreaks} theme={theme} styles={styles} onInfoPress={() => handleInfoPress('breaks')} />
                    <StarRating label={t('seat')} value={seat || 0} onValueChange={setSeat} theme={theme} styles={styles} onInfoPress={() => handleInfoPress('seat')} />
                    <StarRating label={t('sturdiness')} value={sturdiness || 0} onValueChange={setSturdiness} theme={theme} styles={styles} onInfoPress={() => handleInfoPress('sturdiness')} />
                    <StarRating label={t('power')} value={power || 0} onValueChange={setPower} theme={theme} styles={styles} onInfoPress={() => handleInfoPress('power')} />
                    <StarRating label={t('pedals')} value={pedals || 0} onValueChange={setPedals} theme={theme} styles={styles} onInfoPress={() => handleInfoPress('pedals')} />

                </View>

                {/* What this rating would tell the next rider, before it is sent. */}
                <View style={styles.verdictPreview} accessibilityLiveRegion="polite">
                    <ConditionTile condition={overallCondition} size={Math.round(72 * theme.scale)} />
                    <View style={styles.verdictBody}>
                        {overallCondition ? (
                            <>
                                <Text style={styles.verdictLabel}>{t('overall_rating')}</Text>
                                <Text style={[styles.verdictWord, { color: theme.colors.condition[`${overallCondition}Text`] }]}>
                                    {t(`verdict_${overallCondition}`)}
                                </Text>
                                <Text style={styles.verdictScore}>
                                    {overall.toFixed(1)}<Text style={styles.verdictOutOf}> / 5</Text>
                                </Text>
                            </>
                        ) : (
                            <Text style={styles.verdictHint}>{t('please_rate')}</Text>
                        )}
                    </View>
                </View>

                <View style={styles.commentSection}>
                    <Text style={styles.inputLabel}>{t('comment')}</Text>
                    <TextInput
                        placeholder={t('write_review_placeholder')}
                        placeholderTextColor={theme.colors.placeholder}
                        style={[styles.textArea, commentRing.ringStyle]}
                        onFocus={commentRing.onFocus}
                        onBlur={commentRing.onBlur}
                        value={comment}
                        onChangeText={setComment}
                        multiline
                        textAlignVertical="top"
                    />
                </View>

                <View style={styles.actionsContainer}>
                    <Button
                        title={submitButtonText}
                        onPress={onSubmit}
                        disabled={loading}
                        loading={loading}
                        variant="primary"
                        size="lg"
                        style={styles.fullWidth}
                    />
                    {onDelete && (
                        <Button
                            title={t('delete')}
                            onPress={onDelete}
                            disabled={loading}
                            variant="danger"
                            size="md"
                            style={[styles.fullWidth, styles.deleteBtn]}
                        />
                    )}
                </View>

                {/* Info Modal */}
                <Modal
                    animationType="fade"
                    transparent={true}
                    visible={modalVisible}
                    onRequestClose={() => setModalVisible(false)}
                >
                    <View style={styles.centeredView}>
                        <View style={styles.modalView}>
                            {activeCategory && (
                                <>
                                    <Text style={styles.modalTitle}>{t(activeCategory) + ': ' + t('info_title')}</Text>
                                    <Text style={styles.modalDescription}>{t(activeCategory + '_desc')}</Text>

                                    <View style={styles.exampleContainer}>
                                        <View style={styles.exampleHeaderRow}>
                                            <ConditionTile condition="good" size={20} />
                                            <Text style={styles.exampleHeader}>5/5</Text>
                                        </View>
                                        <Text style={styles.exampleText}>{t(activeCategory + '_5star')}</Text>
                                    </View>

                                    <View style={styles.exampleContainer}>
                                        <View style={styles.exampleHeaderRow}>
                                            <ConditionTile condition="skip" size={20} />
                                            <Text style={styles.exampleHeader}>1/5</Text>
                                        </View>
                                        <Text style={styles.exampleText}>{t(activeCategory + '_1star')}</Text>
                                    </View>
                                </>
                            )}
                            <Button
                                title={t('info_close')}
                                onPress={() => setModalVisible(false)}
                                variant="primary"
                                size="md"
                                style={styles.modalCloseBtn}
                            />
                        </View>
                    </View>
                </Modal>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

export const createStyles = (theme) => StyleSheet.create({
    keyboardAvoid: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    container: {
        padding: theme.metrics.spacing.lg,
        paddingBottom: theme.metrics.spacing.xxl,
        width: '100%',
        maxWidth: theme.layout.contentMax,
        alignSelf: 'center',
    },
    // The bike's number, set like the band on Bike details; the header names the action.
    title: {
        ...theme.typography.h1,
        color: theme.colors.text,
        marginBottom: theme.metrics.spacing.lg,
    },
    // Parts sit between grout rules, one hairline apart: no card.
    ratingsList: {
        borderTopWidth: 2,
        borderTopColor: theme.colors.rule,
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
    },
    ratingBody: {
        flex: 1,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    ratingLabel: {
        ...theme.typography.bodyBold,
        color: theme.colors.text,
        marginRight: 4,
    },
    infoButton: {
        padding: 4,
    },
    starsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: -6,
    },
    starTouchTarget: {
        minWidth: Math.round(46 * theme.scale),
        minHeight: Math.round(44 * theme.scale),
        justifyContent: 'center',
        alignItems: 'center',
    },
    verdictPreview: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingVertical: 16,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.rule,
        marginBottom: theme.metrics.spacing.xl,
        minHeight: 104,
    },
    verdictBody: {
        flex: 1,
    },
    verdictLabel: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
    },
    verdictWord: {
        ...theme.typography.h2,
        marginTop: 2,
    },
    verdictScore: {
        ...theme.typography.h3,
        color: theme.colors.text,
        marginTop: 2,
    },
    verdictOutOf: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
    },
    verdictHint: {
        ...theme.typography.body,
        color: theme.colors.subtext,
    },
    commentSection: {
        marginBottom: theme.metrics.spacing.lg,
    },
    inputLabel: {
        ...theme.typography.bodyBold,
        color: theme.colors.text,
        marginBottom: 8,
    },
    textArea: {
        ...theme.typography.body,
        borderColor: theme.colors.fieldBorder,
        borderWidth: 1.5,
        borderRadius: theme.metrics.radii.md,
        backgroundColor: theme.colors.inputBackground,
        paddingHorizontal: 14,
        paddingVertical: 12,
        height: 120,
        color: theme.colors.text,
    },
    actionsContainer: {
        marginTop: 8,
        gap: 12,
    },
    fullWidth: {
        width: '100%',
    },
    deleteBtn: {
        marginTop: 4,
    },
    centeredView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        padding: 20,
    },
    modalView: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: theme.colors.card,
        borderRadius: theme.metrics.radii.md,
        padding: theme.metrics.spacing.xl,
        borderWidth: 2,
        borderColor: theme.colors.rule,
        ...(theme.shadows?.lg || {}),
    },
    modalTitle: {
        ...theme.typography.h3,
        marginBottom: 10,
        color: theme.colors.text,
    },
    modalDescription: {
        ...theme.typography.body,
        marginBottom: 16,
        color: theme.colors.text,
    },
    exampleContainer: {
        width: '100%',
        marginBottom: 10,
        padding: 12,
        backgroundColor: theme.colors.background,
        borderRadius: theme.metrics.radii.sm,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    exampleHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 6,
    },
    exampleHeader: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
    },
    exampleText: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
    },
    modalCloseBtn: {
        width: '100%',
        marginTop: 14,
    },
});

export default ReviewForm;
