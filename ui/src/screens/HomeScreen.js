import React, { useState, useRef, useContext, useEffect } from 'react';
import { Text, View, StyleSheet, Platform, KeyboardAvoidingView, Pressable, Keyboard, TextInput } from 'react-native';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ThemeContext } from '../context/ThemeContext';
import { useSession, BIKE_ORIGIN } from '../context/SessionContext';
import { LanguageContext } from '../context/LanguageContext';
import { Scanner } from '../components/Scanner';
import { isNumeric } from '../utils/validation';
import Button from '../components/Button';
import Icon from '../components/Icon';
import ErrorBoundary from '../components/ErrorBoundary';

const HomeScreen = ({ navigation }) => {
    const { theme } = useContext(ThemeContext);
    const { validateBike } = useSession();
    const [manualId, setManualId] = useState('');
    const [isInputActive, setIsInputActive] = useState(false);
    const [entryFocused, setEntryFocused] = useState(false);
    // A lookup that found no bike: { kind: 'number', id } or { kind: 'qr', hash }.
    const [notFound, setNotFound] = useState(null);
    const { showToast } = useToast();
    const { t } = useContext(LanguageContext);
    const isScanning = useRef(false);

    // Monitor keyboard visibility on Native
    useEffect(() => {
        if (Platform.OS !== 'web') {
            const showSubscription = Keyboard.addListener('keyboardDidShow', () => setIsInputActive(true));
            const hideSubscription = Keyboard.addListener('keyboardDidHide', () => setIsInputActive(false));
            return () => {
                showSubscription.remove();
                hideSubscription.remove();
            };
        }
    }, []);

    const handleManualSubmit = async () => {
        if (!manualId.trim()) return;

        if (!isNumeric(manualId.trim())) {
            showToast(t('invalid_numerical_id'), "error");
            return;
        }

        const bikeId = manualId.trim();

        try {
            await api.get(`/bikes/${bikeId}/details`);
            validateBike(bikeId, BIKE_ORIGIN.MANUAL);
            navigation.navigate('BikesList', { screen: 'BikeDetails', params: { bikeId } });
            setManualId('');
        } catch (e) {
            if (e.response && e.response.status === 404) {
                setNotFound({ kind: 'number', id: bikeId });
            } else {
                const errMsg = e.response?.data?.error || t('scan_lookup_failed');
                showToast(errMsg, "error");
            }
        }
    };

    const handleScanSuccess = async (data) => {
        if (isScanning.current) return;
        isScanning.current = true;

        try {
            // Lookup by QR hash via the scan endpoint: the server records the
            // scan, which later marks reviews submitted for this bike as
            // scan-backed (was_scanned) for moderation.
            const response = await api.get(`/scan/${encodeURIComponent(data)}`);
            const bike = response.data;

            if (bike && bike.numerical_id) {
                showToast(t('found_bike', { id: bike.numerical_id }), "success");
                isScanning.current = false;
                validateBike(bike.numerical_id, BIKE_ORIGIN.SCAN);
                navigation.navigate('BikesList', { screen: 'BikeDetails', params: { bikeId: bike.numerical_id } });
            } else {
                isScanning.current = false;
            }
        } catch (e) {
            if (e.response && e.response.status === 404) {
                // Unknown QR: offer to create the bike, flagged as scan-born. Scanning
                // stays paused until the rider adds the bike or cancels.
                setNotFound({ kind: 'qr', hash: data });
            } else if (e.response && e.response.status === 400) {
                // A QR code that isn't a bike's (a website, a ticket...).
                showToast(t('qr_not_a_bike'), 'error');
                isScanning.current = false;
            } else {
                const errMsg = e.response?.data?.error || t('scan_lookup_failed');
                showToast(errMsg, "error");
                isScanning.current = false;
            }
        }
    };

    const dismissNotFound = () => {
        setNotFound(null);
        isScanning.current = false;
    };

    const addNotFoundBike = () => {
        const params = notFound.kind === 'qr'
            ? { initialHashId: notFound.hash, origin: BIKE_ORIGIN.SCAN }
            : { initialNumericalId: notFound.id, origin: BIKE_ORIGIN.MANUAL };
        dismissNotFound();
        navigation.navigate('BikesList', { screen: 'CreateBike', params });
    };

    const stylesInternal = React.useMemo(() => createStyles(theme), [theme]);

    const isMobileWeb = Platform.OS === 'web' && /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const showCamera = (Platform.OS !== 'web' || isMobileWeb);
    const shouldRenderCamera = showCamera && !isInputActive;

    // The bike number typed the way it is printed on the frame: Nº 1234, in the
    // same heavy type as the band on Bike details.
    const numberEntry = (
        <View style={stylesInternal.entryRow}>
            <View style={[stylesInternal.entryField, entryFocused && stylesInternal.entryFieldFocused]}>
                <Text style={stylesInternal.entryPrefix} accessibilityElementsHidden importantForAccessibility="no">{t('bike_number', { numerical_id: '' }).trim()}</Text>
                <TextInput
                    style={stylesInternal.entryInput}
                    placeholder="1234"
                    placeholderTextColor={theme.colors.placeholder}
                    keyboardType="number-pad"
                    inputMode="numeric"
                    maxLength={6}
                    value={manualId}
                    onChangeText={(v) => setManualId(v.replace(/\D/g, ''))}
                    returnKeyType="go"
                    onSubmitEditing={handleManualSubmit}
                    onFocus={() => { setEntryFocused(true); if (Platform.OS === 'web') setIsInputActive(true); }}
                    onBlur={() => { setEntryFocused(false); if (Platform.OS === 'web') setIsInputActive(false); }}
                    accessibilityLabel={t('bike_id_placeholder')}
                />
            </View>
            <Button
                title={t('go')}
                onPress={handleManualSubmit}
                disabled={!manualId}
                variant="primary"
                size="lg"
                style={stylesInternal.goButton}
            />
        </View>
    );

    const notFoundPanel = notFound ? (
        <View style={stylesInternal.notFound} accessibilityLiveRegion="polite">
            <Text style={stylesInternal.notFoundTitle}>
                {notFound.kind === 'qr'
                    ? t('not_found_qr_title')
                    : t('not_found_number_title', { id: notFound.id })}
            </Text>
            <Text style={stylesInternal.notFoundHint}>{t('not_found_hint')}</Text>
            <View style={stylesInternal.notFoundActions}>
                <Button title={t('cancel')} onPress={dismissNotFound} variant="outline" style={stylesInternal.notFoundButton} />
                <Button title={t('add_this_bike')} onPress={addNotFoundBike} variant="primary" style={stylesInternal.notFoundButton} />
            </View>
        </View>
    ) : null;

    const content = (
        <KeyboardAvoidingView
            style={stylesInternal.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
            {showCamera ? (
                <>
                    <View style={stylesInternal.cameraContainer}>
                        {shouldRenderCamera ? (
                            <>
                                <ErrorBoundary>
                                    <Scanner onScan={handleScanSuccess} theme={theme} t={t} />
                                </ErrorBoundary>
                                {/* Viewfinder: where to put the QR sticker. */}
                                <View style={stylesInternal.viewfinderLayer} pointerEvents="none">
                                    <Text style={stylesInternal.viewfinderLabel}>{t('scan_qr')}</Text>
                                    <View style={stylesInternal.viewfinder}>
                                        <View style={[stylesInternal.corner, stylesInternal.cornerTL]} />
                                        <View style={[stylesInternal.corner, stylesInternal.cornerTR]} />
                                        <View style={[stylesInternal.corner, stylesInternal.cornerBL]} />
                                        <View style={[stylesInternal.corner, stylesInternal.cornerBR]} />
                                    </View>
                                </View>
                            </>
                        ) : (
                            <View style={stylesInternal.scannerPaused}>
                                <Icon name="camera-reverse-outline" size={40} color="#9AA0A8" />
                                <Text style={stylesInternal.scannerPausedText}>{t('scanner_paused')}</Text>
                            </View>
                        )}
                    </View>

                    <View style={stylesInternal.entryPanel}>
                        {notFoundPanel}
                        <Text style={stylesInternal.entryLabel}>{t('enter_manual_id')}</Text>
                        {numberEntry}
                    </View>
                </>
            ) : (
                // No camera on desktop: typing the number is the main action.
                <View style={stylesInternal.desktopStage}>
                    <View style={stylesInternal.desktopBlock}>
                        <View style={stylesInternal.desktopIntro}>
                            <Icon name="qr-code-outline" size={28} color={theme.colors.subtext} />
                            <Text style={stylesInternal.desktopSubtitle}>{t('desktop_subtitle')}</Text>
                        </View>
                        {numberEntry}
                        {notFound && <View style={stylesInternal.desktopNotFound}>{notFoundPanel}</View>}
                    </View>
                </View>
            )}
        </KeyboardAvoidingView>
    );

    if (Platform.OS === 'web') {
        return content;
    }

    return (
        <Pressable onPress={Keyboard.dismiss} style={{ flex: 1 }}>
            {content}
        </Pressable>
    );
};

const VIEWFINDER = 230;
const CORNER = 34;
const CORNER_STROKE = 5;

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    cameraContainer: {
        flex: 1,
        backgroundColor: '#000000',
        overflow: 'hidden',
    },
    // Laid over the camera. Spelled out: RN 0.88 dropped StyleSheet.absoluteFillObject.
    viewfinderLayer: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    viewfinderLabel: {
        ...theme.typography.bodyBold,
        color: '#FFFFFF',
        marginBottom: 16,
        textShadowColor: 'rgba(0,0,0,0.6)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    viewfinder: {
        width: VIEWFINDER,
        height: VIEWFINDER,
    },
    corner: {
        position: 'absolute',
        width: CORNER,
        height: CORNER,
        borderColor: '#FFFFFF',
    },
    cornerTL: { top: 0, left: 0, borderTopWidth: CORNER_STROKE, borderLeftWidth: CORNER_STROKE },
    cornerTR: { top: 0, right: 0, borderTopWidth: CORNER_STROKE, borderRightWidth: CORNER_STROKE },
    cornerBL: { bottom: 0, left: 0, borderBottomWidth: CORNER_STROKE, borderLeftWidth: CORNER_STROKE },
    cornerBR: { bottom: 0, right: 0, borderBottomWidth: CORNER_STROKE, borderRightWidth: CORNER_STROKE },
    scannerPaused: {
        flex: 1,
        backgroundColor: '#000000',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    scannerPausedText: {
        ...theme.typography.body,
        color: '#9AA0A8',
    },
    // Below the camera, on a grout rule: no card.
    entryPanel: {
        paddingHorizontal: theme.metrics.spacing.lg,
        paddingTop: theme.metrics.spacing.md,
        paddingBottom: theme.metrics.spacing.lg,
        backgroundColor: theme.colors.background,
        borderTopWidth: 2,
        borderTopColor: theme.colors.rule,
    },
    entryLabel: {
        ...theme.typography.captionBold,
        color: theme.colors.subtext,
        marginBottom: 8,
    },
    entryRow: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 10,
    },
    entryField: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 64,
        paddingHorizontal: 14,
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
        backgroundColor: theme.colors.inputBackground,
    },
    // The field draws its own focus ring, so the browser's is turned off on the input.
    entryFieldFocused: {
        borderColor: theme.colors.primary,
        borderWidth: 2.5,
        paddingHorizontal: 13,
    },
    entryPrefix: {
        ...theme.typography.h1,
        color: theme.colors.text,
        marginRight: 8,
    },
    entryInput: {
        ...theme.typography.h1,
        flex: 1,
        minWidth: 0,
        color: theme.colors.text,
        paddingVertical: 8,
        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
    },
    goButton: {
        minWidth: 88,
        minHeight: 64,
    },
    notFound: {
        padding: 14,
        marginBottom: 12,
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
        backgroundColor: theme.colors.card,
    },
    desktopNotFound: {
        marginTop: 16,
    },
    notFoundTitle: {
        ...theme.typography.bodyBold,
        color: theme.colors.text,
    },
    notFoundHint: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
        marginTop: 4,
    },
    notFoundActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 12,
    },
    notFoundButton: {
        flex: 1,
    },
    desktopStage: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.metrics.spacing.xl,
    },
    desktopBlock: {
        width: '100%',
        maxWidth: 520,
    },
    desktopIntro: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: theme.metrics.spacing.lg,
    },
    desktopSubtitle: {
        ...theme.typography.body,
        flex: 1,
        color: theme.colors.subtext,
    },
});

export default HomeScreen;
