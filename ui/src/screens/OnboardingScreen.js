import React, { useState, useContext, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Button from '../components/Button';
import Icon from '../components/Icon';
import { BrandMark } from '../components/AuthLayout';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';

const TOTAL_STEPS = 4;

// Step 3: the five rating criteria, each with its Ionicon
const RATING_CRITERIA = [
    { labelKey: 'breaks', descKey: 'onboarding_breaks_desc', icon: 'stop-circle-outline' },
    { labelKey: 'seat', descKey: 'onboarding_seat_desc', icon: 'resize-outline' },
    { labelKey: 'sturdiness', descKey: 'onboarding_sturdiness_desc', icon: 'construct-outline' },
    { labelKey: 'power', descKey: 'onboarding_power_desc', icon: 'flash-outline' },
    { labelKey: 'pedals', descKey: 'onboarding_pedals_desc', icon: 'bicycle-outline' },
];

const OnboardingScreen = ({ onFinish }) => {
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const [step, setStep] = useState(1);

    const styles = React.useMemo(() => createStyles(theme), [theme]);

    // Fade-in for each step's content
    const [stepFade] = useState(() => new Animated.Value(1));

    useEffect(() => {
        if (step === 1) return; // no fade on the initial step
        stepFade.setValue(0);
        Animated.timing(stepFade, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
        }).start();
    }, [step, stepFade]);

    const handleNext = () => {
        if (step < TOTAL_STEPS) {
            setStep(step + 1);
        } else if (onFinish) {
            onFinish();
        }
    };

    const handleBack = () => setStep((current) => Math.max(1, current - 1));

    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
            {/* Top bar: brand mark, then Skip (the last step uses "Get Started" instead) */}
            <View style={styles.topBar}>
                <BrandMark size={18} />
                {step < TOTAL_STEPS && (
                    <TouchableOpacity
                        onPress={onFinish}
                        style={styles.skipButton}
                        accessibilityRole="button"
                        accessibilityLabel={t('onboarding_skip')}
                    >
                        <Text style={styles.skipText}>{t('onboarding_skip')}</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Progress: one tile per step, laid like the mosaic */}
            <View
                style={styles.progressRow}
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 1, max: TOTAL_STEPS, now: step }}
            >
                {Array.from({ length: TOTAL_STEPS }, (_, i) => (
                    <View key={i} style={[styles.progressTile, i < step && styles.progressTileDone]} />
                ))}
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <Animated.View style={[styles.stepContainer, { opacity: stepFade }]}>
                    {step === 1 && (
                        <>
                            <View style={styles.visual}>
                                <Image
                                    source={require('../../assets/bicing_bike_qr.svg')}
                                    style={styles.illustration}
                                    contentFit="contain"
                                />
                            </View>
                            <Text style={styles.title} accessibilityRole="header">{t('onboarding_title_1')}</Text>
                            <Text style={styles.body}>{t('onboarding_body_1')}</Text>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <View style={styles.visual}>
                                <Image
                                    source={require('../../assets/bicing_bike_id.svg')}
                                    style={styles.illustration}
                                    contentFit="contain"
                                />
                            </View>
                            <Text style={styles.title} accessibilityRole="header">{t('onboarding_title_id')}</Text>
                            <Text style={styles.body}>{t('onboarding_body_id')}</Text>
                            <View style={styles.tip}>
                                <Icon name="bulb-outline" size={20} color={theme.colors.text} />
                                <Text style={styles.tipText}>{t('onboarding_pro_tip')}</Text>
                            </View>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            {/* Scan, add if new, then rate */}
                            <View style={[styles.visual, styles.flowRow]}>
                                {['scan-outline', 'add-circle-outline', 'star-outline'].map((icon, i) => (
                                    <React.Fragment key={icon}>
                                        {i > 0 && <Icon name="arrow-forward" size={18} color={theme.colors.subtext} />}
                                        <View style={styles.flowTile}>
                                            <Icon name={icon} size={30} color={theme.colors.text} />
                                        </View>
                                    </React.Fragment>
                                ))}
                            </View>
                            <Text style={styles.title} accessibilityRole="header">{t('onboarding_title_2')}</Text>
                            <Text style={styles.body}>{t('onboarding_body_2a')}</Text>
                            <Text style={[styles.body, styles.bodyNext]}>{t('onboarding_body_2b')}</Text>
                        </>
                    )}

                    {step === 4 && (
                        <>
                            <Text style={styles.title} accessibilityRole="header">{t('onboarding_title_3')}</Text>
                            <View style={styles.criteriaList}>
                                {RATING_CRITERIA.map((item) => (
                                    <View key={item.labelKey} style={styles.criteriaRow}>
                                        <Icon name={item.icon} size={24} color={theme.colors.text} style={styles.criteriaIcon} />
                                        <View style={styles.criteriaTexts}>
                                            <Text style={styles.criteriaLabel}>{t(item.labelKey)}</Text>
                                            <Text style={styles.criteriaDesc}>{t(item.descKey)}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}
                </Animated.View>
            </ScrollView>

            <View style={styles.footer}>
                <View style={styles.footerInner}>
                    {step > 1 && (
                        <Button
                            title={t('back')}
                            onPress={handleBack}
                            variant="outline"
                            size="lg"
                            style={styles.backButton}
                        />
                    )}
                    <Button
                        title={step < TOTAL_STEPS ? t('onboarding_next') : t('onboarding_get_started')}
                        onPress={handleNext}
                        variant="primary"
                        size="lg"
                        style={styles.nextButton}
                    />
                </View>
            </View>
        </SafeAreaView>
    );
};

const CONTENT_MAX = 480;

const createStyles = (theme) => StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        maxWidth: CONTENT_MAX,
        alignSelf: 'center',
        paddingLeft: 24,
        paddingRight: 8,
        minHeight: 56,
    },
    skipButton: {
        minHeight: 44,
        paddingHorizontal: 16,
        justifyContent: 'center',
    },
    skipText: {
        ...theme.typography.bodyBold,
        color: theme.colors.subtext,
    },
    progressRow: {
        flexDirection: 'row',
        gap: 3,
        width: '100%',
        maxWidth: CONTENT_MAX,
        alignSelf: 'center',
        paddingHorizontal: 24,
    },
    progressTile: {
        flex: 1,
        height: 6,
        borderRadius: 1,
        backgroundColor: theme.colors.border,
    },
    progressTileDone: {
        backgroundColor: theme.colors.primary,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
    },
    stepContainer: {
        flex: 1,
        justifyContent: 'center',
        alignSelf: 'center',
        width: '100%',
        maxWidth: CONTENT_MAX,
        paddingHorizontal: 24,
        paddingVertical: 24,
    },
    visual: {
        alignItems: 'center',
        marginBottom: 24,
    },
    illustration: {
        width: 240,
        height: 300,
    },
    flowRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 10,
    },
    flowTile: {
        width: 64,
        height: 64,
        borderRadius: theme.metrics.radii.md,
        borderWidth: 2,
        borderColor: theme.colors.rule,
        backgroundColor: theme.colors.card,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        ...theme.typography.h1,
        color: theme.colors.text,
        marginBottom: 12,
    },
    body: {
        ...theme.typography.body,
        color: theme.colors.subtext,
    },
    bodyNext: {
        marginTop: 12,
    },
    tip: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        marginTop: 20,
        padding: 14,
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
        backgroundColor: theme.colors.card,
    },
    tipText: {
        ...theme.typography.caption,
        flex: 1,
        color: theme.colors.text,
    },
    criteriaList: {
        marginTop: 8,
        borderTopWidth: 2,
        borderTopColor: theme.colors.rule,
    },
    criteriaRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 14,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
    },
    criteriaIcon: {
        marginTop: 1,
    },
    criteriaTexts: {
        flex: 1,
    },
    criteriaLabel: {
        ...theme.typography.bodyBold,
        color: theme.colors.text,
    },
    criteriaDesc: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
        marginTop: 2,
    },
    footer: {
        paddingHorizontal: 24,
        paddingVertical: 16,
        borderTopWidth: 2,
        borderTopColor: theme.colors.rule,
    },
    footerInner: {
        flexDirection: 'row',
        gap: 10,
        width: '100%',
        maxWidth: CONTENT_MAX - 48,
        alignSelf: 'center',
    },
    backButton: {
        flex: 1,
    },
    nextButton: {
        flex: 2,
    },
});

export default OnboardingScreen;
