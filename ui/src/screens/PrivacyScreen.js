import React, { useContext } from 'react';
import { View, ScrollView, Text, StyleSheet, Platform, Linking } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { useHeaderTitleInset } from '../utils/viewport';
import { LanguageContext } from '../context/LanguageContext';

const CONTACT_EMAIL = 'privacy@rottenbik.es';

const openExternal = (onOpen, url) => () => onOpen(url);

const Bullets = ({ items, t, styles }) => (
    <View style={styles.bulletList}>
        {items.map((key) => (
            <View key={key} style={styles.bulletRow}>
                <View style={styles.bulletMark} />
                <Text style={styles.bulletText}>{t(key)}</Text>
            </View>
        ))}
    </View>
);

const ExternalLink = ({ url, onOpen, styles, children }) => (
    <Text style={styles.link} onPress={openExternal(onOpen, url)} accessibilityRole="link">
        {children}
    </Text>
);

const PrivacyScreen = ({ navigation }) => {
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const styles = React.useMemo(() => createStyles(theme), [theme]);
    // Line the header title up with the text column on wide screens.
    useHeaderTitleInset(navigation, theme.layout.readingMax);

    const handleLinkPress = (url) => {
        if (Platform.OS === 'web') {
            window.open(url, '_blank');
        } else {
            Linking.openURL(url);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
            <View style={styles.column}>
                <Text style={styles.sectionTitle} accessibilityRole="header">{t('privacy_policy_title')}</Text>
                <Text style={styles.updated}>{t('privacy_last_updated')}</Text>
                <Text style={styles.paragraph}>{t('privacy_intro')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('controller_title')}</Text>
                <Text style={styles.paragraph}>{t('controller_text')}</Text>
                <ExternalLink styles={styles} onOpen={handleLinkPress} url={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</ExternalLink>

                <Text style={styles.subTitle} accessibilityRole="header">{t('data_collection_title')}</Text>
                <Bullets t={t} styles={styles} items={['data_collection_account', 'data_collection_content', 'data_collection_scans', 'data_collection_session', 'data_collection_moderation']} />
                <Text style={styles.paragraph}>{t('data_collection_not')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('legal_basis_title')}</Text>
                <Text style={styles.paragraph}>{t('legal_basis_text')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('storage_title')}</Text>
                <Text style={styles.paragraph}>{t('storage_text')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('third_party_title')}</Text>

                <Text style={styles.minorTitle} accessibilityRole="header">{t('mailtrap_title')}</Text>
                <Text style={styles.paragraph}>{t('mailtrap_text')}</Text>
                <ExternalLink styles={styles} onOpen={handleLinkPress} url="https://docs.mailtrap.io/account-and-organization/privacy-and-security/gdpr-compliance">{t('mailtrap_link_text')}</ExternalLink>

                <Text style={styles.minorTitle} accessibilityRole="header">{t('hcaptcha_title')}</Text>
                <Text style={styles.paragraph}>{t('hcaptcha_text')}</Text>
                <ExternalLink styles={styles} onOpen={handleLinkPress} url="https://www.hcaptcha.com/privacy">{t('hcaptcha_link_text')}</ExternalLink>

                <Text style={styles.subTitle} accessibilityRole="header">{t('transfers_title')}</Text>
                <Text style={styles.paragraph}>{t('transfers_text')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('retention_title')}</Text>
                <Bullets t={t} styles={styles} items={['retention_account', 'retention_login', 'retention_deletion', 'retention_moderation']} />

                <Text style={styles.subTitle} accessibilityRole="header">{t('rights_title')}</Text>
                <Text style={styles.paragraph}>{t('rights_text')}</Text>
                <ExternalLink styles={styles} onOpen={handleLinkPress} url="https://www.aepd.es">{t('aepd_link_text')}</ExternalLink>

                <Text style={styles.subTitle} accessibilityRole="header">{t('age_title')}</Text>
                <Text style={styles.paragraph}>{t('age_text')}</Text>

                <Text style={[styles.sectionTitle, styles.sectionTitleNext]} accessibilityRole="header">{t('terms_conditions_title')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('legal_owner_title')}</Text>
                <Text style={styles.paragraph}>{t('legal_owner_text')}</Text>
                <ExternalLink styles={styles} onOpen={handleLinkPress} url={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</ExternalLink>

                <Text style={styles.subTitle} accessibilityRole="header">{t('affiliation_title')}</Text>
                <Text style={styles.paragraph}>{t('affiliation_text')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('user_content_title')}</Text>
                <Text style={styles.paragraph}>{t('user_content_text')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('abuse_policy_title')}</Text>
                <Text style={styles.paragraph}>{t('abuse_policy_text')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('rate_limits_title')}</Text>
                <Text style={styles.paragraph}>{t('rate_limits_text')}</Text>

                <Text style={styles.subTitle} accessibilityRole="header">{t('accuracy_title')}</Text>
                <Text style={styles.paragraph}>{t('accuracy_text')}</Text>
            </View>
        </ScrollView>
    );
};

const createStyles = (theme) => {
    // Long-form reading gets a little more line height than UI body text.
    const readingLine = Math.round(25 * theme.scale);
    return StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.colors.background,
        },
        contentContainer: {
            paddingHorizontal: 20,
            paddingTop: Math.round(24 * theme.scale),
            paddingBottom: Math.round(56 * theme.scale),
        },
        column: {
            width: '100%',
            maxWidth: theme.layout.readingMax,
            alignSelf: 'center',
        },
        sectionTitle: {
            ...theme.typography.h1,
            color: theme.colors.text,
            paddingBottom: Math.round(12 * theme.scale),
            marginBottom: Math.round(12 * theme.scale),
            borderBottomWidth: 2,
            borderBottomColor: theme.colors.rule,
        },
        sectionTitleNext: {
            marginTop: Math.round(56 * theme.scale),
        },
        updated: {
            ...theme.typography.caption,
            color: theme.colors.subtext,
            marginBottom: Math.round(16 * theme.scale),
        },
        subTitle: {
            ...theme.typography.h3,
            color: theme.colors.text,
            marginTop: Math.round(32 * theme.scale),
            marginBottom: Math.round(8 * theme.scale),
        },
        minorTitle: {
            ...theme.typography.bodyBold,
            color: theme.colors.text,
            marginTop: Math.round(20 * theme.scale),
            marginBottom: Math.round(4 * theme.scale),
        },
        paragraph: {
            ...theme.typography.body,
            lineHeight: readingLine,
            color: theme.colors.text,
            marginBottom: Math.round(12 * theme.scale),
        },
        bulletList: {
            marginBottom: Math.round(12 * theme.scale),
            gap: Math.round(8 * theme.scale),
        },
        bulletRow: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: Math.round(12 * theme.scale),
        },
        // A small square tile as the bullet; aligned to the first line's x-height.
        bulletMark: {
            width: Math.round(6 * theme.scale),
            height: Math.round(6 * theme.scale),
            marginTop: Math.round(10 * theme.scale),
            backgroundColor: theme.colors.subtext,
        },
        bulletText: {
            ...theme.typography.body,
            lineHeight: readingLine,
            flex: 1,
            color: theme.colors.text,
        },
        link: {
            ...theme.typography.bodyBold,
            alignSelf: 'flex-start',
            color: theme.colors.primary,
            textDecorationLine: 'underline',
            marginBottom: Math.round(12 * theme.scale),
        },
    });
};

export default PrivacyScreen;
