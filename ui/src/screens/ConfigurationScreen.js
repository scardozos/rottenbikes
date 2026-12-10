import React, { useContext, useState } from 'react';
import { useHeaderTitleInset } from '../utils/viewport';
import { View, ScrollView, Text, Switch, StyleSheet, TouchableOpacity, Modal, Alert, Platform } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';
import { AuthContext } from '../context/AuthContext';
import { LanguageContext } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import AdminModerationPanel from '../components/AdminModerationPanel';
import Button from '../components/Button';
import Input from '../components/Input';
import Icon from '../components/Icon';

const ConfigurationScreen = ({ navigation }) => {
    const { theme, isDark, toggleTheme } = useContext(ThemeContext);
    const { logout, username, isAdmin } = useContext(AuthContext);
    const { t, language, changeLanguage } = useContext(LanguageContext);
    const [deleteModalVisible, setDeleteModalVisible] = useState(false);
    const [confirmUsername, setConfirmUsername] = useState('');
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteContent, setDeleteContent] = useState(false);
    const { showToast } = useToast();

    const styles = React.useMemo(() => createStyles(theme), [theme]);

    // Line the header title up with the content column on wide screens.
    useHeaderTitleInset(navigation, theme.layout.contentMax);

    const handleDeleteAccount = async () => {
        if (confirmUsername !== username) return;

        setIsDeleting(true);
        try {
            await api.delete('/auth/user', {
                data: { delete_poster_subresources: deleteContent }
            });
            setDeleteModalVisible(false);
            showToast(t('delete_account_success'), 'success');
            // On successful deletion, logout to clear state and redirect. The
            // server already revoked every session along with the account.
            logout({ revokeSession: false });
        } catch (error) {
            console.error('Failed to delete account:', error);
            setIsDeleting(false);
            showToast(t('delete_account_error'), 'error');
        }
    };

    const openPrivacy = () => navigation.navigate('Privacy');
    const openDeleteModal = () => {
        setConfirmUsername('');
        setDeleteContent(false);
        setDeleteModalVisible(true);
    };

    const handleLogout = () => {
        if (Platform.OS === 'web') {
            const confirmed = window.confirm(t('logout_confirm_desc'));
            if (confirmed) {
                logout();
            }
        } else {
            Alert.alert(
                t('logout_confirm_title'),
                t('logout_confirm_desc'),
                [
                    { text: t('cancel'), style: 'cancel' },
                    {
                        text: t('logout'),
                        style: 'destructive',
                        onPress: () => logout()
                    }
                ]
            );
        }
    };

    const canDelete = confirmUsername === username && !isDeleting;

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
            <View style={styles.column}>
                {username ? (
                    <Text style={styles.signedInAs}>{t('logged_in_as', { username })}</Text>
                ) : null}

                <Text style={styles.sectionTitle} accessibilityRole="header">{t('appearance')}</Text>
                <View style={styles.row}>
                    <Text style={styles.rowLabel}>{t('dark_mode')}</Text>
                    <Switch
                        trackColor={{ false: theme.colors.fieldBorder, true: theme.colors.primary }}
                        thumbColor={theme.colors.buttonText}
                        activeThumbColor={theme.colors.buttonText}
                        ios_backgroundColor={theme.colors.fieldBorder}
                        onValueChange={toggleTheme}
                        value={isDark}
                        accessibilityLabel={t('dark_mode')}
                    />
                </View>

                <Text style={styles.sectionTitle} accessibilityRole="header">{t('language')}</Text>
                <View style={styles.segmented} accessibilityRole="radiogroup">
                    {LANGUAGES.map(({ code, name }, index) => {
                        const selected = language === code;
                        return (
                            <TouchableOpacity
                                key={code}
                                style={[styles.segment, index > 0 && styles.segmentDivider, selected && styles.segmentActive]}
                                onPress={() => changeLanguage(code)}
                                accessibilityRole="radio"
                                accessibilityState={{ checked: selected }}
                                aria-checked={selected}
                            >
                                <Text style={[styles.segmentText, selected && styles.segmentTextActive]} numberOfLines={1}>
                                    {name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <Text style={styles.sectionTitle} accessibilityRole="header">{t('account')}</Text>
                <TouchableOpacity style={styles.row} onPress={openPrivacy} accessibilityRole="link">
                    <Text style={styles.rowLabel}>{t('privacy_and_terms_title')}</Text>
                    <Icon name="chevron-forward" size={Math.round(20 * theme.scale)} color={theme.colors.subtext} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.row} onPress={handleLogout} accessibilityRole="button">
                    <Text style={styles.rowLabel}>{t('logout')}</Text>
                    <Icon name="log-out-outline" size={Math.round(20 * theme.scale)} color={theme.colors.subtext} />
                </TouchableOpacity>

                {isAdmin && (
                    <>
                        <Text style={styles.sectionTitle} accessibilityRole="header">{t('admin_section')}</Text>
                        <View style={styles.adminBody}>
                            <AdminModerationPanel />
                        </View>
                    </>
                )}

                <Text style={[styles.sectionTitle, styles.dangerTitle]} accessibilityRole="header">{t('danger_zone')}</Text>
                <TouchableOpacity style={styles.row} onPress={openDeleteModal} accessibilityRole="button">
                    <Text style={[styles.rowLabel, styles.dangerLabel]}>{t('delete_account')}</Text>
                    <Icon name="trash-outline" size={Math.round(20 * theme.scale)} color={theme.colors.danger} />
                </TouchableOpacity>
            </View>

            <Modal
                animationType="fade"
                transparent={true}
                visible={deleteModalVisible}
                onRequestClose={() => setDeleteModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle} accessibilityRole="header">{t('delete_account_confirm_title')}</Text>

                        <View style={styles.warningBox}>
                            <Icon name="warning-outline" size={Math.round(20 * theme.scale)} color={theme.colors.danger} />
                            <Text style={styles.warningText}>{t('delete_account_warning')}</Text>
                        </View>

                        <View style={styles.toggleRow}>
                            <Switch
                                trackColor={{ false: theme.colors.fieldBorder, true: theme.colors.danger }}
                                thumbColor={theme.colors.buttonText}
                                activeThumbColor={theme.colors.buttonText}
                                ios_backgroundColor={theme.colors.fieldBorder}
                                onValueChange={setDeleteContent}
                                value={deleteContent}
                                accessibilityLabel={t('also_delete_content')}
                            />
                            <Text style={styles.toggleLabel}>{t('also_delete_content')}</Text>
                        </View>

                        <Input
                            label={t('delete_account_instruction', { username })}
                            placeholder={username}
                            value={confirmUsername}
                            onChangeText={setConfirmUsername}
                            autoCapitalize="none"
                            autoCorrect={false}
                        />

                        <View style={styles.modalButtons}>
                            <Button
                                title={t('cancel')}
                                onPress={() => setDeleteModalVisible(false)}
                                disabled={isDeleting}
                                variant="outline"
                                style={styles.modalButton}
                            />
                            <Button
                                title={isDeleting ? t('deleting') : t('delete')}
                                onPress={handleDeleteAccount}
                                disabled={!canDelete}
                                loading={isDeleting}
                                variant="danger"
                                style={styles.modalButton}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
};

// Each language is listed in its own language.
const LANGUAGES = [
    { code: 'ca', name: 'Català' },
    { code: 'es', name: 'Español' },
    { code: 'en', name: 'English' },
];

const createStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    contentContainer: {
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 48,
    },
    column: {
        width: '100%',
        maxWidth: theme.layout.contentMax,
        alignSelf: 'center',
    },
    signedInAs: {
        ...theme.typography.caption,
        color: theme.colors.subtext,
        marginTop: Math.round(12 * theme.scale),
    },
    sectionTitle: {
        ...theme.typography.label,
        color: theme.colors.subtext,
        marginTop: Math.round(28 * theme.scale),
        paddingBottom: Math.round(8 * theme.scale),
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.rule,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        minHeight: Math.round(56 * theme.scale),
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
    },
    rowLabel: {
        ...theme.typography.body,
        flex: 1,
        color: theme.colors.text,
    },
    segmented: {
        flexDirection: 'row',
        marginTop: Math.round(12 * theme.scale),
        borderWidth: 1.5,
        borderColor: theme.colors.fieldBorder,
        borderRadius: theme.metrics.radii.md,
        overflow: 'hidden',
    },
    segment: {
        flex: 1,
        minHeight: Math.round(44 * theme.scale),
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
        backgroundColor: theme.colors.card,
    },
    segmentDivider: {
        borderLeftWidth: 1,
        borderLeftColor: theme.colors.border,
    },
    segmentActive: {
        backgroundColor: theme.colors.primary,
    },
    segmentText: {
        ...theme.typography.captionBold,
        color: theme.colors.text,
    },
    segmentTextActive: {
        color: theme.colors.buttonText,
    },
    adminBody: {
        paddingTop: 12,
    },
    dangerTitle: {
        color: theme.colors.danger,
    },
    dangerLabel: {
        color: theme.colors.danger,
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalContent: {
        width: '100%',
        maxWidth: theme.layout.authMax,
        padding: Math.round(20 * theme.scale),
        backgroundColor: theme.colors.background,
        borderRadius: theme.metrics.radii.md,
        borderTopWidth: 4,
        borderTopColor: theme.colors.danger,
    },
    modalTitle: {
        ...theme.typography.h2,
        color: theme.colors.text,
        marginBottom: 16,
    },
    warningBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        padding: 12,
        marginBottom: 16,
        borderWidth: 1.5,
        borderColor: theme.colors.danger,
        borderRadius: theme.metrics.radii.md,
    },
    warningText: {
        ...theme.typography.caption,
        flex: 1,
        color: theme.colors.text,
    },
    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
    },
    toggleLabel: {
        ...theme.typography.body,
        flex: 1,
        color: theme.colors.text,
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 4,
    },
    modalButton: {
        flex: 1,
    },
});

export default ConfigurationScreen;
