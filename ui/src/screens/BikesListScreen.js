import { useFocusEffect } from '@react-navigation/native';
import React, { useEffect, useState, useContext, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl, useWindowDimensions } from 'react-native';
import { headerTitleInset } from '../utils/viewport';
import api from '../services/api';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';
import SortDropdown from '../components/SortDropdown';
import { isNumeric } from '../utils/validation';
import { uniqueBy } from '../utils/reviews';
import Button from '../components/Button';
import Icon from '../components/Icon';
import ConditionTile from '../components/ConditionTile';
import ViewTabs from '../components/ViewTabs';
import { getRelativeTime } from '../utils/time';
import { AuthContext } from '../context/AuthContext';
import { getCondition } from '../utils/ratings';
import Input from '../components/Input';
import EmptyState from '../components/EmptyState';

// One list on every screen size; on wide screens it widens and its rows scale up.
const GUTTER = 16;
const WIDE_MIN = 900;
const WIDE_CONTENT = 1060;

// Admin meta line. The list shows hash IDs on every row or on none: each row
// measures its full "ID · Added" text off-screen and reports when it can't fit
// on one line, which hides IDs for the whole list (never a truncated ID).
const FitMetaLine = ({ full, fallback, showFull, onOverflow, style }) => {
    const [available, setAvailable] = useState(0);
    const [needed, setNeeded] = useState(0);
    const measured = available > 0 && needed > 0;
    const overflows = measured && needed > available + 0.5;
    useEffect(() => {
        if (overflows) onOverflow();
    }, [overflows, onOverflow]);
    const measureAvailable = (e) => setAvailable(e.nativeEvent.layout.width);
    const measureNeeded = (e) => setNeeded(e.nativeEvent.layout.width);
    return (
        <View onLayout={measureAvailable}>
            <Text style={style} numberOfLines={1}>{showFull && measured && !overflows ? full : fallback}</Text>
            <View
                style={fitStyles.measure}
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                aria-hidden
            >
                <Text style={style} onLayout={measureNeeded}>{full}</Text>
            </View>
        </View>
    );
};

const fitStyles = StyleSheet.create({
    measure: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: 10000,
        flexDirection: 'row',
        alignItems: 'flex-start',
        opacity: 0,
    },
});

const BikesListScreen = ({ navigation, route }) => {
    const [bikes, setBikes] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [serverSearchQuery, setServerSearchQuery] = useState('');
    const [sortOption, setSortOption] = useState('recent');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [error, setError] = useState(false);
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const { isAdmin, userToken } = useContext(AuthContext);
    // "All bikes" or "Rated by me". Kept in the route params so the URL
    // (bikes?view=mine) survives reloads; old /my-reviews links land here too.
    const paramView = route?.params?.view;
    const requestedView = paramView
        ? (paramView === 'mine' ? 'mine' : 'all')
        : (route?.path?.includes('my-reviews') ? 'mine' : 'all');
    const view = userToken ? requestedView : 'all';
    const mine = view === 'mine';
    const requestSeq = useRef(0);
    const setView = useCallback((next) => {
        if (next === view) return;
        setBikes([]);
        setHasMore(true);
        setError(false);
        setLoading(true);
        navigation.setParams({ view: next });
    }, [navigation, view]);
    const { width: windowWidth } = useWindowDimensions();
    const wide = windowWidth >= WIDE_MIN;
    // Hash IDs show on all rows or none (see FitMetaLine); re-check on resize.
    const [idsFit, setIdsFit] = useState(true);
    useEffect(() => { setIdsFit(true); }, [windowWidth]);
    const hideIds = useCallback(() => setIdsFit(false), []);
    const contentMax = wide ? WIDE_CONTENT : 640;
    // Line the header title up with the list's left edge.
    const titleInset = headerTitleInset(windowWidth, contentMax, GUTTER);
    useEffect(() => {
        navigation.setOptions({ headerTitleContainerStyle: { paddingLeft: titleInset } });
    }, [navigation, titleInset]);

    const fetchBikes = async (isRefresh = false) => {
        if (loadingMore && !isRefresh) return;
        // A newer refresh (another view, search or sort) wins over this one.
        const seq = isRefresh ? ++requestSeq.current : requestSeq.current;
        const nextOffset = isRefresh ? 0 : bikes.length;
        if (!isRefresh && !hasMore) return;

        if (isRefresh) {
            if (bikes.length === 0) {
                setLoading(true);
            }
        } else {
            setLoadingMore(true);
        }

        try {
            const limit = 20;
            const ratedBy = mine ? '&rated_by=me' : '';
            const bikesRes = await api.get(`/bikes?limit=${limit}&offset=${nextOffset}&q=${encodeURIComponent(serverSearchQuery)}&sort=${sortOption}${ratedBy}`);
            if (seq !== requestSeq.current) return;
            const data = bikesRes.data || [];

            if (data.length < limit) {
                setHasMore(false);
            } else {
                setHasMore(true);
            }

            if (isRefresh) {
                setBikes(data);
            } else {
                setBikes(prev => {
                    const combined = [...prev, ...data];
                    return uniqueBy(combined, (v) => v.numerical_id);
                });
            }
            setError(false);
        } catch (e) {
            if (seq !== requestSeq.current) return;
            console.error('Fetch bikes error:', e);
            if (isRefresh || bikes.length === 0) {
                setError(true);
            }
        } finally {
            if (seq === requestSeq.current) {
                setLoading(false);
                setRefreshing(false);
                setLoadingMore(false);
            }
        }
    };

    const onRefresh = () => {
        setRefreshing(true);
        fetchBikes(true);
    };

    useFocusEffect(
        useCallback(() => {
            fetchBikes(true);
        }, [serverSearchQuery, sortOption, view])
    );

    // Debounce search query before sending to server
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setServerSearchQuery(searchQuery);
        }, 500);
        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    const styles = React.useMemo(() => createStyles(theme), [theme]);

    const renderItem = useCallback(({ item }) => {
        const condition = getCondition(item.average_rating);
        const verdict = condition ? t(`verdict_${condition}`) : t('verdict_none');
        const number = t('bike_number', { numerical_id: item.numerical_id });
        const typeLabel = item.is_electric ? t('electric') : t('mechanical');
        const score = item.average_rating != null ? item.average_rating.toFixed(1) : null;
        // When anyone last rated it: fresher than when the bike was added. Unrated bikes
        // already say so in the verdict, so they get no line.
        const lastRated = item.last_rated_at ? t('last_rated_label', { time: getRelativeTime(item.last_rated_at, t) }) : '';
        return (
            <TouchableOpacity
                style={[styles.row, wide && styles.rowWide]}
                onPress={() => navigation.navigate('BikeDetails', { bikeId: item.numerical_id })}
                activeOpacity={0.6}
                accessibilityRole="button"
                accessibilityLabel={[number, typeLabel, verdict, score ? t('overall_out_of', { score }) : null, mine ? null : lastRated].filter(Boolean).join(', ')}
            >
                <ConditionTile condition={condition} size={wide ? 94 : 52} />
                <View style={styles.rowBody}>
                    <View style={[styles.rowTitleLine, wide && styles.rowTitleLineWide]}>
                        <Text style={[styles.bikeNumber, wide && styles.bikeNumberWide]} numberOfLines={1}>{number}</Text>
                        <Icon
                            name={item.is_electric ? 'flash' : 'bicycle'}
                            size={wide ? 19 : 14}
                            color={theme.colors.subtext}
                        />
                        <Text style={[styles.typeText, wide && styles.typeTextWide]} numberOfLines={1}>{typeLabel}</Text>
                    </View>
                    <Text
                        style={[styles.verdict, wide && styles.verdictWide, { color: condition ? theme.colors.condition[`${condition}Text`] : theme.colors.subtext }]}
                        numberOfLines={1}
                    >
                        {verdict}
                    </Text>
                    {mine && item.my_rating != null ? (
                        <Text style={[styles.metaText, wide && styles.metaTextWide]} numberOfLines={1}>
                            <Text style={styles.myScore}>{t('my_rating_label', { score: Number(item.my_rating).toFixed(1) })}</Text>
                            {item.my_rated_at ? ` · ${getRelativeTime(item.my_rated_at, t)}` : ''}
                        </Text>
                    ) : isAdmin && item.hash_id ? (
                        <FitMetaLine
                            showFull={idsFit}
                            onOverflow={hideIds}
                            style={[styles.metaText, wide && styles.metaTextWide]}
                            full={[t('bike_id_label', { id: item.hash_id }), lastRated].filter(Boolean).join(' · ')}
                            fallback={lastRated}
                        />
                    ) : lastRated ? (
                        <Text style={[styles.metaText, wide && styles.metaTextWide]} numberOfLines={1}>{lastRated}</Text>
                    ) : null}
                </View>
                {score ? <Text style={[styles.score, wide && styles.scoreWide]}>{score}</Text> : null}
                <Icon name="chevron-forward" size={wide ? 26 : 20} color={theme.colors.subtext} />
            </TouchableOpacity>
        );
    }, [navigation, styles, theme, t, isAdmin, wide, mine, idsFit, hideIds]);

    const handleCreateSearchBike = () => {
        const numeric = isNumeric(searchQuery);
        const params = {};
        if (numeric) {
            params.initialNumericalId = searchQuery;
        } else {
            params.initialHashId = searchQuery;
        }
        navigation.navigate('CreateBike', params);
    };

    const renderHeader = () => (
        <>
            {userToken ? (
                <ViewTabs
                    options={[
                        { value: 'all', label: t('view_all_bikes') },
                        { value: 'mine', label: t('view_rated_by_me') },
                    ]}
                    value={view}
                    onChange={setView}
                    large={wide}
                />
            ) : null}
            <View style={wide ? styles.controlsWide : null}>
            <Input
                placeholder={t('search_list_placeholder')}
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
                leftIcon={<Icon name="search-outline" size={wide ? 22 : 20} color={theme.colors.subtext} />}
                containerStyle={wide ? styles.searchContainerWide : styles.searchContainer}
                style={wide ? styles.searchInputWrapperWide : undefined}
                inputStyle={wide ? styles.searchInputWide : undefined}
            />
            <View style={wide ? styles.sortWide : null}>
                <SortDropdown selectedSort={sortOption} onSortChange={setSortOption} large={wide} />
            </View>
            </View>
            <View style={[styles.listRule, wide && styles.listRuleWide]} />
        </>
    );

    return (
        <View style={styles.container}>
            {(
                <FlatList
                    style={{ width: '100%' }}
                    data={bikes}
                    keyExtractor={item => item.numerical_id.toString()}
                    renderItem={renderItem}
                    ListHeaderComponent={renderHeader}
                    contentContainerStyle={[styles.listContent, { maxWidth: contentMax + GUTTER * 2 }]}
                    contentInsetAdjustmentBehavior="never"
                        automaticallyAdjustContentInsets={false}
                        automaticallyAdjustsScrollIndicatorInsets={false}
                        refreshControl={
                            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
                        }
                        contentOffset={{ x: 0, y: 0 }}
                        onEndReached={() => {
                            if (!loadingMore && hasMore && !error) {
                                fetchBikes(false);
                            }
                        }}
                        onEndReachedThreshold={0.5}
                        ListFooterComponent={() => {
                            if (error && bikes.length > 0) {
                                return (
                                    <View style={styles.footerAction}>
                                        <Text style={styles.errorText}>{t('error')}</Text>
                                        <Button title={t('retry')} onPress={() => fetchBikes(false)} variant="primary" size="sm" />
                                    </View>
                                );
                            }
                            if (loadingMore) {
                                return <ActivityIndicator size="small" color={theme.colors.primary} style={styles.footerLoading} />;
                            }
                            if (!hasMore && bikes.length > 0) {
                                return <Text style={styles.endText}>{t('no_more_bikes')}</Text>;
                            }
                            return null;
                        }}
                        ListEmptyComponent={() => {
                            if (loading) {
                                return (
                                    <View style={styles.centerLoading}>
                                        <ActivityIndicator size="large" color={theme.colors.primary} />
                                    </View>
                                );
                            }
                            if (error) {
                                return (
                                    <EmptyState
                                        icon="alert-circle-outline"
                                        title={t('error')}
                                        description={t('scan_lookup_failed')}
                                        action={<Button title={t('retry')} onPress={() => fetchBikes(true)} variant="primary" />}
                                    />
                                );
                            }
                            if (mine) {
                                return searchQuery ? (
                                    <EmptyState
                                        icon="search-outline"
                                        title={t('mine_no_match', { query: searchQuery })}
                                    />
                                ) : (
                                    <EmptyState
                                        icon="star-outline"
                                        title={t('mine_empty_title')}
                                        description={t('mine_empty_hint')}
                                        action={<Button title={t('mine_empty_action')} onPress={() => navigation.navigate('Home')} variant="primary" />}
                                    />
                                );
                            }
                            if (!loading) {
                                return (
                                    <EmptyState
                                        icon="bicycle-outline"
                                        title={searchQuery ? t('no_bikes_found', { query: searchQuery }) : t('no_bikes_available')}
                                        action={
                                            isNumeric(searchQuery) ? (
                                                <Button
                                                    title={t('create_new_bike', { numerical_id: searchQuery })}
                                                    onPress={handleCreateSearchBike}
                                                    variant="primary"
                                                    size="sm"
                                                />
                                            ) : null
                                        }
                                    />
                                );
                            }
                            return null;
                        }}
                    />
            )}
        </View>
    );
};

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    searchContainer: {
        marginBottom: theme.metrics.spacing.md,
    },
    listContent: {
        paddingBottom: theme.metrics.spacing.xxl,
        paddingHorizontal: GUTTER,
        paddingTop: theme.metrics.spacing.lg,
        width: '100%',
        alignSelf: 'center',
    },
    controlsWide: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 24,
    },
    searchContainerWide: {
        flex: 1,
        marginBottom: 0,
    },
    searchInputWrapperWide: {
        minHeight: 58,
        paddingHorizontal: 16,
    },
    searchInputWide: {
        fontSize: 19,
    },
    sortWide: {
        width: 440,
    },
    rowWide: {
        minHeight: 130,
        gap: 24,
        paddingVertical: 20,
    },
    rowTitleLineWide: {
        gap: 9,
    },
    bikeNumberWide: {
        fontSize: 39,
        lineHeight: 44,
    },
    typeTextWide: {
        fontSize: 18,
        lineHeight: 23,
    },
    verdictWide: {
        fontSize: 24,
        lineHeight: 30,
        marginTop: 4,
    },
    metaTextWide: {
        fontSize: 18,
        lineHeight: 23,
        marginTop: 4,
    },
    scoreWide: {
        fontSize: 33,
        lineHeight: 38,
    },
    // The list opens on a grout rule, like the parts row on Bike details.
    listRule: {
        height: 2,
        backgroundColor: theme.colors.rule,
        marginTop: theme.metrics.spacing.lg,
    },
    listRuleWide: {
        marginTop: 22,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: 80,
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth * 2,
        borderBottomColor: theme.colors.border,
    },
    rowBody: {
        flex: 1,
        minWidth: 0,
    },
    rowTitleLine: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    bikeNumber: {
        ...theme.typography.h2,
        color: theme.colors.text,
        marginRight: 4,
        letterSpacing: -0.5,
    },
    typeText: {
        ...theme.typography.small,
        color: theme.colors.subtext,
        flexShrink: 1,
    },
    verdict: {
        ...theme.typography.bodyBold,
        marginTop: 2,
    },
    myScore: {
        fontFamily: theme.typography.captionBold.fontFamily,
        color: theme.colors.text,
    },
    metaText: {
        ...theme.typography.small,
        color: theme.colors.subtext,
        marginTop: 2,
    },
    score: {
        ...theme.typography.h3,
        color: theme.colors.text,
    },
    centerLoading: {
        marginTop: 40,
        alignItems: 'center',
    },
    footerAction: {
        marginVertical: 16,
        alignItems: 'center',
    },
    footerLoading: {
        marginVertical: 16,
    },
    errorText: {
        ...theme.typography.body,
        color: theme.colors.error,
        marginBottom: 8,
    },
    endText: {
        ...theme.typography.caption,
        textAlign: 'center',
        color: theme.colors.subtext,
        marginVertical: 16,
    },
});

export default BikesListScreen;
