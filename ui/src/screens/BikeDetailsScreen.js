import { useFocusEffect } from '@react-navigation/native';
import React, { useState, useCallback, useContext, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Pressable, Animated, Dimensions, useWindowDimensions, Easing, ActivityIndicator, Alert, Platform } from 'react-native';
import Icon from '../components/Icon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../components/Button';

import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { useSession } from '../context/SessionContext';
import { LanguageContext } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';

import ReviewItem from '../components/ReviewItem';
import HealthTrendBadge from '../components/HealthTrendBadge';
import ConditionTile from '../components/ConditionTile';
import storage from '../utils/storage';
import { getCondition, sortWorstFirst } from '../utils/ratings';
import { getRelativeTime } from '../utils/time';
import { sortReviews, getPreviewReviews } from '../utils/reviews';

const BikeDetailsScreen = ({ route, navigation }) => {
    const params = route.params || {};
    // Handle both object navigation and deep linking ID
    // We treat IDs as strings now to preserve leading zeros
    const initialBike = params.bike || { numerical_id: params.bikeId ? String(params.bikeId) : null };
    if (initialBike.numerical_id) {
        initialBike.numerical_id = String(initialBike.numerical_id);
    }
    const [bike, setBike] = useState(initialBike);
    const [reviews, setReviews] = useState([]);
    const [aggregates, setAggregates] = useState([]);
    const [loading, setLoading] = useState(true);
    // null | 'not_found' | 'failed': why the bike couldn't be shown.
    const [loadError, setLoadError] = useState(null);
    const [sortBy, setSortBy] = useState('date'); // 'date' | 'rating'
    const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'
    const [timeWindow, setTimeWindow] = useState('2w'); // '1w', '2w', 'overall'
    const [verdictChanged, setVerdictChanged] = useState(false);

    const REVIEWS_LIMIT = 5;
    const [reviewsOffset, setReviewsOffset] = useState(0);
    const [hasMoreReviews, setHasMoreReviews] = useState(true);
    const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
    const [totalReviews, setTotalReviews] = useState(0);
    const [isModalRendered, setIsModalRendered] = useState(false);
    const [slideAnim] = useState(() => new Animated.Value(Dimensions.get('window').height));
    const [fadeAnim] = useState(() => new Animated.Value(0));

    const openModal = useCallback(() => {
        setIsModalRendered(true);
    }, []);

    React.useEffect(() => {
        if (isModalRendered) {
            // Reset values to start state
            slideAnim.setValue(Dimensions.get('window').height);
            fadeAnim.setValue(0);

            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 300,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                })
            ]).start();
        }
    }, [isModalRendered, slideAnim, fadeAnim]);

    const closeModal = useCallback(() => {
        Animated.parallel([
            Animated.timing(slideAnim, {
                toValue: Dimensions.get('window').height,
                duration: 250,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 250,
                useNativeDriver: true,
            })
        ]).start(() => {
            setIsModalRendered(false);
        });
    }, [slideAnim, fadeAnim]);
    const [expandedReviews, setExpandedReviews] = useState(new Set());

    // Ref to track if we need to set the default window (first load or bike switch)
    const isFirstLoad = useRef(true);

    const { theme } = useContext(ThemeContext);
    const insets = useSafeAreaInsets();

    // The band replaces the stack header. Deep links have no history, so "back" then
    // resets this tab to its first screen (the bikes list or my reviews).
    const goBack = useCallback(() => {
        if (navigation.canGoBack()) {
            navigation.goBack();
            return;
        }
        const first = navigation.getState()?.routeNames?.[0];
        if (first) navigation.reset({ index: 0, routes: [{ name: first }] });
    }, [navigation]);

    const toggleReview = useCallback((reviewId, context) => {
        const key = `${reviewId}-${context}`;
        setExpandedReviews(prev => {
            const newSet = new Set(prev);
            if (newSet.has(key)) {
                newSet.delete(key);
            } else {
                newSet.add(key);
            }
            return newSet;
        });
    }, []);

    const { userToken, isAdmin } = useContext(AuthContext);
    const { validatedBikeId } = useSession();
    const { t } = useContext(LanguageContext);
    const { showToast } = useToast();

    // Determine if review is allowed based on session context
    // Using string comparison to handle leading zeros
    const isReviewAllowed = validatedBikeId != null && String(validatedBikeId) === String(bike.numerical_id);

    const handleAdminDeleteBike = useCallback(() => {
        const doDelete = async () => {
            try {
                await api.delete(`/admin/bikes/${bike.numerical_id}`);
                showToast(t('bike_deleted_success'), 'success');
                navigation.navigate('Home');
            } catch (e) {
                showToast(e.response?.data?.error || t('bike_delete_failed'), 'error');
            }
        };

        if (Platform.OS === 'web') {
            if (window.confirm(t('admin_delete_bike_confirm', { id: bike.numerical_id }))) {
                doDelete();
            }
        } else {
            Alert.alert(
                t('admin_delete_bike'),
                t('admin_delete_bike_confirm', { id: bike.numerical_id }),
                [
                    { text: t('cancel'), style: 'cancel' },
                    { text: t('delete'), style: 'destructive', onPress: doDelete }
                ]
            );
        }
    }, [bike.numerical_id, showToast, navigation, t]);

    const fetchData = useCallback(async (currentId) => {
        setLoading(true);
        setReviewsOffset(0);
        setHasMoreReviews(true);
        try {
            const targetId = currentId || bike.numerical_id;
            const res = await api.get(`/bikes/${targetId}/details?limit=${REVIEWS_LIMIT}&offset=0`);
            const details = res.data;

            setLoadError(null);
            setBike(prev => ({ ...prev, ...details }));
            const initialReviews = details.reviews || [];
            setReviews(initialReviews);
            setReviewsOffset(initialReviews.length);
            setHasMoreReviews(initialReviews.length === REVIEWS_LIMIT);
            setTotalReviews(details.total_reviews || 0);

            const ratings = details.ratings || [];
            setAggregates(ratings);

            // Smart Default Logic
            if (isFirstLoad.current) {
                const has2w = ratings.some(r => r.window === '2w');
                const defaultWindow = has2w ? '2w' : 'overall';
                setTimeWindow(defaultWindow);
                isFirstLoad.current = false;

                // A verdict that changed since this device last saw the bike stays marked
                // for this visit. Stored locally only; nothing leaves the device.
                // Best effort: a storage failure must never break loading the bike.
                // Keys use "." because native SecureStore allows only [A-Za-z0-9._-].
                const overallAgg = ratings.find(r => r.subcategory === 'overall' && r.window === defaultWindow);
                const condition = getCondition(overallAgg ? overallAgg.average_rating : null);
                const key = `seenVerdict.${details.numerical_id || targetId}`;
                try {
                    const seen = await storage.getItem(key);
                    setVerdictChanged(!!seen && !!condition && seen !== condition);
                    if (condition) await storage.setItem(key, condition);
                } catch (storageError) {
                    console.warn('Could not remember the verdict for this bike', storageError);
                }
            }
        } catch (e) {
            console.error("Failed to fetch bike details", e);
            setLoadError(e.response?.status === 404 ? 'not_found' : 'failed');
        } finally {
            setLoading(false);
        }
    }, [bike.numerical_id]);

    const fetchMoreReviews = async () => {
        if (loadingMoreReviews || !hasMoreReviews) return;
        setLoadingMoreReviews(true);
        try {
            const targetId = bike.numerical_id;
            const res = await api.get(`/bikes/${targetId}/reviews?limit=${REVIEWS_LIMIT}&offset=${reviewsOffset}`);
            const newReviews = res.data?.reviews || [];

            if (newReviews.length < REVIEWS_LIMIT) {
                setHasMoreReviews(false);
            }
            setReviews(prev => [...prev, ...newReviews]);
            setReviewsOffset(prev => prev + newReviews.length);
        } catch (e) {
            console.error("Failed to fetch more reviews", e);
        } finally {
            setLoadingMoreReviews(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            const currentRouteParams = route.params || {};
            const newId = currentRouteParams.bikeId || (currentRouteParams.bike ? currentRouteParams.bike.numerical_id : null);

            if (newId && String(newId) !== String(bike.numerical_id)) {
                isFirstLoad.current = true;
                setBike(prev => ({ ...prev, numerical_id: String(newId) }));
                fetchData(String(newId));
            } else {
                fetchData();
            }
        }, [route.params, bike.numerical_id, fetchData])
    );

    const { width: windowWidth } = useWindowDimensions();
    const wide = windowWidth >= WIDE_MIN;
    const contentMax = wide ? WIDE_CONTENT : CONTENT_MAX;
    const bleed = Math.max(16, (windowWidth - contentMax) / 2 + 16);
    const styles = React.useMemo(() => createStyles(theme), [theme]);

    const activeAgg = aggregates.find(a => a.subcategory === 'overall' && a.window === timeWindow);
    const overallRating = activeAgg ? activeAgg.average_rating : null;
    const condition = getCondition(overallRating);
    const partAggs = sortWorstFirst(aggregates.filter(agg => agg.subcategory !== 'overall' && agg.window === timeWindow));
    const weakest = partAggs[0];
    const latestReviewAt = reviews.length > 0 ? reviews.reduce((a, b) => (new Date(a.created_at) > new Date(b.created_at) ? a : b)).created_at : null;
    const partLabel = (sub) => t(sub) || sub;

    const verdictColor = condition ? theme.colors.condition[`${condition}Text`] : theme.colors.text;
    // An empty window on a bike that has older reports must not claim nobody rated it.
    const emptyWindowOnly = !condition && totalReviews > 0 && timeWindow !== 'overall';
    const noneWord = emptyWindowOnly ? t('verdict_none_window') : t('verdict_none');
    const reasonText = !condition
        ? (emptyWindowOnly ? t('verdict_none_window_hint', { window: t('window_overall') }) : t('verdict_none_hint'))
        : weakest && weakest.average_rating < 4
            ? t('weakest_part', { part: partLabel(weakest.subcategory), score: weakest.average_rating.toFixed(1) })
            : t('all_parts_good');

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            {/* Cobalt band: the bike number is the only headline */}
            <View style={[styles.band, { paddingTop: insets.top + 8, paddingHorizontal: bleed + 4, marginHorizontal: -bleed }]}>
                <TouchableOpacity
                    onPress={goBack}
                    style={styles.backButton}
                    accessibilityRole="button"
                    accessibilityLabel={t('back')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <Icon name="chevron-back" size={wide ? 26 : 22} color={theme.colors.onHeader} />
                    <Text style={[styles.backText, wide && styles.backTextWide]}>{navigation.canGoBack() ? t('back') : t('back_to_bikes')}</Text>
                </TouchableOpacity>
                <View style={styles.bandRow}>
                    <Text style={[styles.bikeNumber, wide && styles.bikeNumberWide]} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                        {t('bike_number', { numerical_id: bike.numerical_id })}
                    </Text>
                    <View style={[styles.typeChip, wide && styles.typeChipWide]}>
                        <Icon name={bike.is_electric ? 'flash' : 'bicycle'} size={wide ? 18 : 14} color={theme.colors.onHeader} />
                        <Text style={[styles.typeChipText, wide && styles.typeChipTextWide]}>
                            {bike.is_electric ? t('electric') : t('mechanical')}
                        </Text>
                    </View>
                </View>
                {isAdmin && bike.hash_id ? (
                    <Text style={[styles.hashText, wide && styles.hashTextWide]} numberOfLines={1} ellipsizeMode="middle">
                        {t('hash_id_label', { hash_id: bike.hash_id })}
                    </Text>
                ) : null}
            </View>

            {/* Verdict: the glazed tile and what to do */}
            <View style={[styles.verdictRow, wide && styles.verdictRowWide]}>
                <ConditionTile
                    condition={condition}
                    size={wide ? 196 : 128}
                    accessibilityLabel={condition ? t(`condition_${condition}`) : noneWord}
                />
                <View style={styles.verdictText}>
                    <Text style={[styles.verdictWord, wide && styles.verdictWordWide, { color: verdictColor }]}>
                        {condition ? t(`verdict_${condition}`) : noneWord}
                    </Text>
                    <Text style={[styles.verdictReason, wide && styles.verdictReasonWide]}>{reasonText}</Text>
                    {overallRating != null && (
                        <View style={styles.scoreRow}>
                            <Text style={[styles.scoreValue, wide && styles.scoreValueWide]}>{overallRating.toFixed(1)}</Text>
                            <Text style={[styles.scoreOutOf, wide && styles.scoreOutOfWide]}>{t('overall_out_of')}</Text>
                            {timeWindow === 'overall' && (
                                <View style={styles.trend}>
                                    <HealthTrendBadge aggregates={aggregates} subcategory="overall" />
                                </View>
                            )}
                        </View>
                    )}
                </View>
            </View>

            {verdictChanged && (
                <View style={styles.changedChip}>
                    <Icon name="refresh" size={14} color={theme.colors.text} />
                    <Text style={styles.changedText}>{t('verdict_changed')}</Text>
                </View>
            )}

            {/* Time window */}
            <View style={[styles.tabContainer, wide && styles.tabContainerWide]} accessibilityLabel={t('time_window_label')}>
                {['2w', '1w', 'overall'].map((window) => {
                    const active = timeWindow === window;
                    return (
                        <TouchableOpacity
                            key={window}
                            style={[styles.tabButton, wide && styles.tabButtonWide, active && styles.activeTabButton]}
                            onPress={() => setTimeWindow(window)}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                        >
                            <Text style={[styles.tabText, wide && styles.tabTextWide, active && styles.activeTabText]} numberOfLines={1}>
                                {t(`window_${window}`)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <View style={[styles.metaRow, wide && styles.metaRowWide]}>
                <Text style={[styles.metaText, wide && styles.metaTextWide]}>
                    {totalReviews === 1 ? t('report_single') : t('reports_total', { count: totalReviews })}
                    {latestReviewAt ? ` · ${t('last_report', { time: getRelativeTime(latestReviewAt, t) })}` : ''}
                </Text>
                {isReviewAllowed && (
                    <TouchableOpacity
                        onPress={() => navigation.navigate('UpdateBike', { bikeId: bike.numerical_id })}
                        style={styles.editLinkBtn}
                        activeOpacity={0.7}
                        accessibilityRole="link"
                    >
                        <Icon name="create-outline" size={wide ? 18 : 14} color={theme.colors.primary} />
                        <Text style={[styles.updateLink, wide && styles.metaTextWide]}>{t('incorrect_info_link')}</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Parts, worst first, each a tile cracked by severity */}
            {partAggs.length > 0 && (
                <View style={[styles.partsRow, wide && styles.partsRowWide]}>
                    {partAggs.map((agg, i) => {
                        const partCondition = getCondition(agg.average_rating);
                        const score = agg.average_rating.toFixed(1);
                        return (
                            <View
                                key={agg.subcategory}
                                style={[styles.partCell, wide && styles.partCellWide, i > 0 && styles.partCellDivider]}
                                accessible
                                accessibilityLabel={t('condition_tile_a11y', {
                                    part: partLabel(agg.subcategory),
                                    score,
                                    condition: t(`condition_${partCondition}`),
                                })}
                            >
                                <ConditionTile condition={partCondition} size={wide ? 58 : 36} />
                                <Text style={[styles.partScore, wide && styles.partScoreWide]}>{score}</Text>
                                <Text style={[styles.partLabel, wide && styles.partLabelWide]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                                    {partLabel(agg.subcategory)}
                                </Text>
                            </View>
                        );
                    })}
                </View>
            )}

            <Text style={[styles.sectionLabel, wide && styles.sectionLabelWide]}>{t('latest_reports')}</Text>
        </View>
    );

    const renderReviewItem = useCallback(({ item }, context) => {
        const key = `${item.review_id}-${context}`;
        const isExpanded = expandedReviews.has(key);

        return (
            <ReviewItem
                item={item}
                isExpanded={isExpanded}
                large={wide}
                onToggle={() => toggleReview(item.review_id, context)}
                onEdit={() => {
                    closeModal();
                    navigation.navigate('UpdateReview', { reviewId: item.review_id });
                }}
            />
        );
    }, [expandedReviews, toggleReview, closeModal, navigation, wide]);

    const sortedReviews = React.useMemo(() => sortReviews(reviews, sortBy, sortOrder), [reviews, sortBy, sortOrder]);
    const previewReviews = React.useMemo(() => getPreviewReviews(reviews, 3), [reviews]);

    return (
        <View style={styles.container}>
            {loading && !bike.created_at ? (
                <View style={styles.centerLoading}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
            ) : loadError && !bike.created_at ? (
                // Couldn't load: say why, offer a retry for network/server errors.
                <View style={styles.mainContent}>
                    <View style={[styles.band, { paddingTop: insets.top + 8, paddingHorizontal: bleed + 4, marginHorizontal: 0 }]}>
                        <TouchableOpacity
                            onPress={goBack}
                            style={styles.backButton}
                            accessibilityRole="button"
                            accessibilityLabel={t('back')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <Icon name="chevron-back" size={wide ? 24 : 22} color={theme.colors.onHeader} />
                            <Text style={[styles.backText, wide && styles.backTextWide]}>{navigation.canGoBack() ? t('back') : t('back_to_bikes')}</Text>
                        </TouchableOpacity>
                        <Text style={[styles.bikeNumber, wide && styles.bikeNumberWide]} accessibilityRole="header" numberOfLines={1}>
                            {t('bike_number', { numerical_id: bike.numerical_id })}
                        </Text>
                    </View>
                    <View style={[styles.errorBody, { maxWidth: contentMax }]}>
                        <Text style={styles.errorTitle}>
                            {loadError === 'not_found' ? t('bike_not_found_title') : t('bike_load_failed_title')}
                        </Text>
                        <Text style={styles.errorHint}>
                            {loadError === 'not_found' ? t('bike_not_found_hint') : t('bike_load_failed_hint')}
                        </Text>
                        {loadError === 'failed' && (
                            <Button title={t('retry')} onPress={() => fetchData()} variant="primary" size="lg" style={styles.errorButton} />
                        )}
                    </View>
                </View>
            ) : (
                <View style={styles.mainContent}>
                    <FlatList
                        ListHeaderComponent={renderHeader}
                        data={previewReviews}
                        keyExtractor={item => item.review_id ? item.review_id.toString() : Math.random().toString()}
                        renderItem={(props) => renderReviewItem(props, 'preview')}
                        contentContainerStyle={[styles.scrollList, { maxWidth: contentMax }]}
                        ListFooterComponent={
                            reviews.length === 0 ? (
                                <Text style={styles.emptyText}>{t('no_reviews')}</Text>
                            ) : (reviews.length > 3 || hasMoreReviews) ? (
                                <Button
                                    title={t('see_all_reviews', { count: totalReviews })}
                                    onPress={openModal}
                                    variant="ghost"
                                    style={styles.seeAllButton}
                                />
                            ) : null
                        }
                    />

                    {/* Bottom CTA Button */}
                    <View style={[styles.footerContainer, wide && styles.footerContainerWide, { paddingHorizontal: bleed }]}>
                        <Button
                            title={t('rate_this_bike')}
                            onPress={() => {
                                if (!userToken) {
                                    showToast(t('login_to_review_toast'), 'info');
                                    navigation.navigate('Home');
                                    return;
                                }
                                if (!isReviewAllowed) {
                                    showToast(t('scan_to_review_toast'), 'info');
                                    navigation.navigate('Home');
                                    return;
                                }
                                navigation.navigate('CreateReview', { bikeId: bike.numerical_id });
                            }}
                            variant="primary"
                            size="lg"
                            style={wide ? styles.ctaButtonWide : undefined}
                            textStyle={wide ? styles.ctaButtonTextWide : undefined}
                        />
                        {isAdmin && (
                            <Button
                                title={t('admin_delete_bike')}
                                onPress={handleAdminDeleteBike}
                                variant="outline"
                                size="sm"
                                style={{ marginTop: 8, borderColor: theme.colors.danger }}
                                textStyle={{ color: theme.colors.danger }}
                            />
                        )}
                    </View>
                </View>
            )}

            {/* Custom Bottom Sheet Modal for All Reviews */}
            {isModalRendered && (
                <View style={styles.customModalOverlay}>
                    <Pressable onPress={closeModal} style={StyleSheet.absoluteFill}>
                        <Animated.View style={[styles.customModalBackdrop, { opacity: fadeAnim }]} />
                    </Pressable>

                    <Animated.View style={[
                        styles.modalContent,
                        { maxWidth: contentMax, transform: [{ translateY: slideAnim }] }
                    ]}>
                        {/* Drag Handle Indicator */}
                        <View style={styles.dragHandleContainer}>
                            <View style={styles.dragHandle} />
                        </View>

                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{t('all_reviews')}</Text>
                            <TouchableOpacity
                                onPress={closeModal}
                                style={styles.closeButton}
                                accessibilityRole="button"
                                accessibilityLabel={t('close')}
                            >
                                <Icon name="close" size={24} color={theme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        {/* Sorting Chips Row */}
                        <View style={styles.modalSortRow}>
                            <TouchableOpacity
                                style={[styles.modalSortChip, sortBy === 'date' && styles.modalSortChipActive]}
                                onPress={() => setSortBy('date')}
                                accessibilityRole="button"
                                accessibilityState={{ selected: sortBy === 'date' }}
                                aria-selected={sortBy === 'date'}
                            >
                                <Icon
                                    name="time-outline"
                                    size={14}
                                    color={sortBy === 'date' ? theme.colors.buttonText : theme.colors.text}
                                />
                                <Text style={[styles.modalSortText, sortBy === 'date' && styles.modalSortTextActive]}>
                                    {t('sort_date')}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[styles.modalSortChip, styles.modalSortChipLast, sortBy === 'rating' && styles.modalSortChipActive]}
                                onPress={() => setSortBy('rating')}
                                accessibilityRole="button"
                                accessibilityState={{ selected: sortBy === 'rating' }}
                                aria-selected={sortBy === 'rating'}
                            >
                                <Icon
                                    name="star-outline"
                                    size={14}
                                    color={sortBy === 'rating' ? theme.colors.buttonText : theme.colors.text}
                                />
                                <Text style={[styles.modalSortText, sortBy === 'rating' && styles.modalSortTextActive]}>
                                    {t('sort_rating')}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.modalOrderToggle}
                                onPress={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                                accessibilityRole="button"
                                accessibilityLabel={`${t('sort_order_label')}: ${t(sortOrder === 'asc' ? 'sort_ascending' : 'sort_descending')}`}
                            >
                                <Icon name={sortOrder === 'asc' ? 'arrow-up' : 'arrow-down'} size={16} color={theme.colors.text} />
                            </TouchableOpacity>
                        </View>

                        <FlatList
                            data={sortedReviews}
                            keyExtractor={item => item.review_id ? 'modal-' + item.review_id.toString() : Math.random().toString()}
                            renderItem={(props) => renderReviewItem(props, 'modal')}
                            contentContainerStyle={styles.modalListContent}
                            onEndReached={fetchMoreReviews}
                            onEndReachedThreshold={0.5}
                            ListFooterComponent={() => {
                                if (loadingMoreReviews) {
                                    return <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginVertical: 15 }} />;
                                }
                                return null;
                            }}
                        />
                    </Animated.View>
                </View>
            )}
        </View>
    );
};

// Matches BikesListScreen on wide screens; the cobalt band still bleeds edge to edge.
const CONTENT_MAX = 640;
const WIDE_MIN = 900;
const WIDE_CONTENT = 1060;

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    mainContent: {
        flex: 1,
    },
    scrollList: {
        paddingHorizontal: 16,
        paddingBottom: theme.metrics.spacing.xl,
        width: '100%',
        maxWidth: CONTENT_MAX,
        alignSelf: 'center',
    },
    headerContainer: {
        marginBottom: theme.metrics.spacing.sm,
    },
    errorBody: {
        width: '100%',
        maxWidth: CONTENT_MAX,
        alignSelf: 'center',
        paddingHorizontal: 16,
        paddingTop: 28,
    },
    errorTitle: {
        ...theme.typography.h2,
        color: theme.colors.text,
    },
    errorHint: {
        ...theme.typography.body,
        color: theme.colors.subtext,
        marginTop: 8,
    },
    errorButton: {
        marginTop: 20,
        alignSelf: 'flex-start',
        minWidth: 160,
    },
    centerLoading: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    band: {
        backgroundColor: theme.colors.header,
        paddingBottom: 14,
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        minHeight: 44,
        marginLeft: -6,
        paddingRight: 8,
    },
    backText: {
        ...theme.typography.bodyBold,
        color: theme.colors.onHeader,
    },
    backTextWide: {
        fontSize: 21,
        lineHeight: 26,
    },
    bandRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 12,
    },
    bikeNumber: {
        ...theme.typography.display,
        color: theme.colors.onHeader,
        flexShrink: 1,
    },
    bikeNumberWide: {
        fontSize: 72,
        lineHeight: 76,
    },
    typeChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1.5,
        borderColor: theme.colors.onHeader,
        borderRadius: theme.metrics.radii.sm,
        paddingHorizontal: 8,
        paddingVertical: 4,
        marginBottom: 8,
    },
    typeChipWide: {
        gap: 7,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    typeChipText: {
        ...theme.typography.label,
        color: theme.colors.onHeader,
    },
    typeChipTextWide: {
        fontSize: 16,
        lineHeight: 20,
    },
    hashText: {
        ...theme.typography.small,
        color: theme.colors.onHeader,
        marginTop: 6,
    },
    hashTextWide: {
        fontSize: 17,
        lineHeight: 22,
    },
    verdictRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginTop: 16,
    },
    verdictRowWide: {
        gap: 28,
        marginTop: 28,
    },
    verdictText: {
        flex: 1,
    },
    verdictWord: {
        ...theme.typography.h1,
        fontSize: 34,
        lineHeight: 36,
    },
    verdictWordWide: {
        fontSize: 54,
        lineHeight: 58,
    },
    verdictReason: {
        ...theme.typography.body,
        color: theme.colors.text,
        marginTop: 6,
    },
    verdictReasonWide: {
        fontSize: 23,
        lineHeight: 31,
        marginTop: 10,
    },
    scoreRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        flexWrap: 'wrap',
        gap: 6,
        marginTop: 8,
    },
    scoreValue: {
        ...theme.typography.h2,
        color: theme.colors.text,
    },
    scoreValueWide: {
        fontSize: 39,
        lineHeight: 44,
    },
    scoreOutOf: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
    },
    scoreOutOfWide: {
        fontSize: 19,
        lineHeight: 25,
    },
    trend: {
        alignSelf: 'center',
    },
    changedChip: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 6,
        marginTop: 14,
        borderWidth: 1.5,
        borderColor: theme.colors.text,
        borderRadius: theme.metrics.radii.sm,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    changedText: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
    },
    tabContainer: {
        flexDirection: 'row',
        marginTop: 16,
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
        overflow: 'hidden',
    },
    tabContainerWide: {
        marginTop: 26,
    },
    tabButton: {
        flex: 1,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
    },
    tabButtonWide: {
        minHeight: 56,
    },
    activeTabButton: {
        backgroundColor: theme.colors.primary,
    },
    tabText: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
    },
    tabTextWide: {
        fontSize: 18,
        lineHeight: 22,
    },
    activeTabText: {
        color: theme.colors.buttonText,
    },
    metaRow: {
        marginTop: 10,
        gap: 6,
    },
    metaRowWide: {
        marginTop: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    metaText: {
        ...theme.typography.small,
        color: theme.colors.subtext,
    },
    metaTextWide: {
        fontSize: 18,
        lineHeight: 23,
    },
    editLinkBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        minHeight: 32,
    },
    updateLink: {
        ...theme.typography.small,
        color: theme.colors.primary,
        textDecorationLine: 'underline',
        flexShrink: 1,
    },
    partsRow: {
        flexDirection: 'row',
        marginTop: 14,
        borderTopWidth: 2,
        borderBottomWidth: 2,
        borderColor: theme.colors.rule,
    },
    partsRowWide: {
        marginTop: 22,
    },
    partCell: {
        flex: 1,
        alignItems: 'center',
        paddingTop: 12,
        paddingBottom: 10,
        paddingHorizontal: 2,
    },
    partCellWide: {
        paddingTop: 22,
        paddingBottom: 18,
    },
    partCellDivider: {
        borderLeftWidth: 1,
        borderLeftColor: theme.colors.border,
    },
    partScore: {
        ...theme.typography.h3,
        color: theme.colors.text,
        marginTop: 6,
    },
    partScoreWide: {
        fontSize: 30,
        lineHeight: 35,
        marginTop: 10,
    },
    partLabel: {
        ...theme.typography.small,
        fontSize: 12,
        color: theme.colors.subtext,
    },
    partLabelWide: {
        fontSize: 17,
        lineHeight: 21,
    },
    sectionLabel: {
        ...theme.typography.label,
        color: theme.colors.subtext,
        marginTop: 20,
        paddingBottom: 8,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.rule,
    },
    sectionLabelWide: {
        fontSize: 16,
        lineHeight: 20,
        marginTop: 30,
        paddingBottom: 12,
    },
    emptyText: {
        color: theme.colors.subtext,
        textAlign: 'center',
        marginVertical: 20,
        fontSize: 14,
    },
    seeAllButton: {
        marginTop: 10,
        marginBottom: 20,
    },
    footerContainer: {
        paddingVertical: 12,
        backgroundColor: theme.colors.background,
        borderTopWidth: 2,
        borderTopColor: theme.colors.rule,
    },
    footerContainerWide: {
        paddingVertical: 18,
    },
    ctaButtonWide: {
        minHeight: 58,
    },
    ctaButtonTextWide: {
        fontSize: 19,
    },
    customModalOverlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        justifyContent: 'flex-end',
    },
    customModalBackdrop: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    // Same width as the page content on wide screens; square-ish corners and a grout
    // rule on top instead of a big rounded, shadowed sheet.
    modalContent: {
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: theme.metrics.radii.md,
        borderTopRightRadius: theme.metrics.radii.md,
        borderTopWidth: 2,
        borderTopColor: theme.colors.rule,
        height: '80%',
        width: '100%',
        maxWidth: CONTENT_MAX,
        alignSelf: 'center',
        paddingHorizontal: theme.metrics.spacing.lg,
    },
    dragHandleContainer: {
        alignItems: 'center',
        paddingVertical: 10,
    },
    dragHandle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: theme.colors.border,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    modalTitle: {
        ...theme.typography.h2,
        color: theme.colors.text,
    },
    closeButton: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: -10,
    },
    // Segmented like the bikes list sort control.
    modalSortRow: {
        flexDirection: 'row',
        alignItems: 'stretch',
        paddingBottom: 12,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.rule,
    },
    modalSortChip: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
        paddingHorizontal: 14,
        gap: 6,
        backgroundColor: theme.colors.card,
        borderWidth: 1.5,
        borderRightWidth: 0,
        borderColor: theme.colors.fieldBorder,
        borderTopLeftRadius: theme.metrics.radii.md,
        borderBottomLeftRadius: theme.metrics.radii.md,
    },
    modalSortChipLast: {
        borderRightWidth: 1.5,
        borderTopLeftRadius: 0,
        borderBottomLeftRadius: 0,
        borderTopRightRadius: theme.metrics.radii.md,
        borderBottomRightRadius: theme.metrics.radii.md,
    },
    modalSortChipActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    modalSortText: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
    },
    modalSortTextActive: {
        color: theme.colors.buttonText,
    },
    modalOrderToggle: {
        marginLeft: 8,
        width: 44,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.card,
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
    },
    modalListContent: {
        paddingBottom: 40,
    },
});

export default BikeDetailsScreen;
