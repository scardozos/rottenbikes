import React, { useContext } from 'react';
import { View, Text, StyleSheet, Platform, KeyboardAvoidingView, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemeContext } from '../context/ThemeContext';
import ConditionTile from './ConditionTile';

// The brand mark: the three verdict tiles and the name. Used where the app
// introduces itself (sign-in screens, onboarding).
export const BrandMark = ({ size }) => {
    const { theme } = useContext(ThemeContext);
    const tileSize = size ?? Math.round(22 * theme.scale);
    return (
        <View style={styles.brand} accessibilityRole="header" accessibilityLabel="RottenBikes">
            <View style={styles.tiles}>
                <ConditionTile condition="good" size={tileSize} />
                <ConditionTile condition="check" size={tileSize} />
                <ConditionTile condition="skip" size={tileSize} />
            </View>
            <Text style={[theme.typography.h3, { color: theme.colors.text }]}>RottenBikes</Text>
        </View>
    );
};

// Shell for the sign-in screens: brand mark, a big left-aligned heading, an
// optional lead paragraph, then the form. No card: the form sits on the page.
// smallTitle is for sentence-long headings (e.g. "Code sent to …").
const AuthLayout = ({ title, lead, smallTitle = false, children }) => {
    const { theme } = useContext(ThemeContext);
    return (
        <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.colors.background }]} edges={['top', 'bottom', 'left', 'right']}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={[styles.column, { maxWidth: theme.layout.authMax }]}>
                        <BrandMark />
                        {title ? (
                            <Text style={[smallTitle ? theme.typography.h2 : theme.typography.h1, styles.title, { color: theme.colors.text }]} accessibilityRole="header">
                                {title}
                            </Text>
                        ) : null}
                        {lead ? (
                            <Text style={[theme.typography.body, styles.lead, { color: theme.colors.subtext }]}>{lead}</Text>
                        ) : null}
                        <View style={[styles.body, { borderTopColor: theme.colors.rule }]}>
                            {children}
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
    },
    flex: {
        flex: 1,
    },
    scroll: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 24,
        paddingVertical: 32,
    },
    column: {
        width: '100%',
        maxWidth: 440,
        alignSelf: 'center',
    },
    brand: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    tiles: {
        flexDirection: 'row',
        gap: 3,
    },
    title: {
        marginTop: 28,
    },
    lead: {
        marginTop: 8,
    },
    body: {
        marginTop: 20,
        paddingTop: 20,
        borderTopWidth: 2,
    },
});

// Shared styles for the sign-in screens' contents.
export const createAuthStyles = (theme) => StyleSheet.create({
    primaryButton: {
        width: '100%',
        marginTop: 8,
    },
    switchRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
        marginTop: 24,
    },
    switchPrompt: {
        ...theme.typography.body,
        color: theme.colors.subtext,
    },
    switchLink: {
        ...theme.typography.bodyBold,
        color: theme.colors.primary,
    },
    privacyTouch: {
        alignSelf: 'flex-start',
        marginTop: 16,
        paddingVertical: 6,
    },
    privacyLink: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
        textDecorationLine: 'underline',
    },
    captchaSafeArea: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    captchaContainer: {
        flex: 1,
        width: '100%',
        maxWidth: theme.layout.authMax,
        alignSelf: 'center',
        padding: theme.metrics.spacing.lg,
    },
    captchaTitle: {
        ...theme.typography.h2,
        marginVertical: 16,
        color: theme.colors.text,
    },
    captchaWrapper: {
        flex: 1,
    },
    captchaCancel: {
        width: '100%',
        marginTop: 16,
    },
});

export default AuthLayout;
