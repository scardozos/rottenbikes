import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView, Modal, ActivityIndicator, TouchableOpacity } from 'react-native';
import Button from '../components/Button';
import Input from '../components/Input';
import Icon from '../components/Icon';
import BikeTypeToggle from '../components/BikeTypeToggle';
import { createBikeFormStyles } from './CreateBikeScreen';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ThemeContext } from '../context/ThemeContext';
import { useHeaderTitleInset } from '../utils/viewport';
import { LanguageContext } from '../context/LanguageContext';
import { useSession } from '../context/SessionContext';
import { Scanner } from '../components/Scanner';



const UpdateBikeScreen = ({ route, navigation }) => {
    const { bikeId } = route.params || {};
    const { showToast } = useToast();
    const { theme } = useContext(ThemeContext);
    // Line the header title up with the form column on wide screens.
    useHeaderTitleInset(navigation, theme.layout.contentMax);
    const { t } = useContext(LanguageContext);
    const { validatedBikeId } = useSession();

    // Initialize styles first
    const styles = React.useMemo(() => createStyles(theme), [theme]);


    const [bike, setBike] = useState(null);
    const [hashId, setHashId] = useState('');
    const [isElectric, setIsElectric] = useState(false);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [showScanner, setShowScanner] = useState(false);
    const [confirmed, setConfirmed] = useState(false);

    // Initial Fetch & Security Check
    useEffect(() => {
        const checkAndFetch = async () => {
            // Security Check
            // Use String comparison to preserve leading zeros
            if (!bikeId || String(validatedBikeId) !== String(bikeId)) {
                showToast(t('unauthorized_update'), "error");
                navigation.goBack();
                return;
            }

            try {
                const res = await api.get(`/bikes/${bikeId}/details`);
                const details = res.data;
                setBike(details);
                setHashId(details.hash_id || '');
                setIsElectric(details.is_electric || false);
            } catch (e) {
                console.error("Failed to fetch bike for update", e);
                showToast(t('error_fetching_bike'), "error");
                navigation.goBack();
            } finally {
                setLoading(false);
            }
        };

        checkAndFetch();
    }, [bikeId, validatedBikeId, navigation, showToast, t]);

    const handleSubmit = async () => {
        setSubmitting(true);

        const hId = hashId.trim();
        if (hId !== '' && !/^[a-zA-Z0-9]+$/.test(hId)) {
            showToast(t('invalid_hash_id'), "error");
            setSubmitting(false);
            return;
        }

        try {
            await api.put(`/bikes/${bikeId}`, {
                hash_id: hId === '' ? null : hId,
                is_electric: isElectric
            });
            showToast(t('update_success'), "success");
            navigation.goBack(); // Return to details
        } catch (e) {
            console.error(e);
            const errMsg = e.response?.data?.error || t('error');
            showToast(errMsg, "error");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.container, styles.center]}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
            </View>
        );
    }

    if (!bike) return null;

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <View style={styles.column}>
                    <Text style={styles.title} accessibilityRole="header">
                        {t('bike_number', { numerical_id: bike.numerical_id })}
                    </Text>

                    <Input
                        label={t('hash_id_input_label')}
                        placeholder={t('hash_id_placeholder')}
                        value={hashId || ''}
                        onChangeText={setHashId}
                        autoCapitalize="none"
                        autoCorrect={false}
                        rightIcon={
                            <TouchableOpacity
                                onPress={() => setShowScanner(true)}
                                style={styles.scanButton}
                                accessibilityRole="button"
                                accessibilityLabel={t('scan')}
                            >
                                <Icon name="qr-code-outline" size={20} color={theme.colors.primary} />
                                <Text style={styles.scanText}>{t('scan')}</Text>
                            </TouchableOpacity>
                        }
                    />

                    <BikeTypeToggle isElectric={isElectric} onChange={setIsElectric} />

                    <View style={styles.confirmRow}>
                        <Switch
                            value={confirmed}
                            onValueChange={setConfirmed}
                            trackColor={{ false: theme.colors.fieldBorder, true: theme.colors.primary }}
                            thumbColor={theme.colors.buttonText}
                            activeThumbColor={theme.colors.buttonText}
                            ios_backgroundColor={theme.colors.fieldBorder}
                            accessibilityLabel={t('update_confirm_checkbox')}
                        />
                        <Text style={styles.confirmText}>{t('update_confirm_checkbox')}</Text>
                    </View>

                    <Button
                        title={t('update_bike_btn')}
                        onPress={handleSubmit}
                        disabled={submitting || !confirmed}
                        loading={submitting}
                        variant="primary"
                        size="lg"
                        style={styles.submit}
                    />
                </View>
            </ScrollView>

            <Modal visible={showScanner} animationType="slide">
                <Scanner
                    onScan={(data) => {
                        setHashId(data);
                        setShowScanner(false);
                    }}
                    onClose={() => setShowScanner(false)}
                    theme={theme}
                    t={t}
                />
            </Modal>
        </View>
    );
};

const createStyles = (theme) => {
    const form = createBikeFormStyles(theme);
    return {
        ...form,
        ...StyleSheet.create({
            center: {
                justifyContent: 'center',
                alignItems: 'center',
            },
            scanButton: {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                minHeight: 44,
                paddingLeft: 8,
            },
            scanText: {
                ...theme.typography.captionBold,
                color: theme.colors.primary,
            },
            confirmRow: {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                marginTop: 4,
                marginBottom: 20,
            },
            confirmText: {
                ...theme.typography.caption,
                flex: 1,
                color: theme.colors.text,
            },
        }),
    };
};

export default UpdateBikeScreen;


