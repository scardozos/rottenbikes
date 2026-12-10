import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, Alert, ScrollView } from 'react-native';
import Button from '../components/Button';
import Input from '../components/Input';
import BikeTypeToggle from '../components/BikeTypeToggle';
import ErrorBoundary from '../components/ErrorBoundary';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { ThemeContext } from '../context/ThemeContext';
import { useHeaderTitleInset } from '../utils/viewport';
import { LanguageContext } from '../context/LanguageContext';

import { useSession, BIKE_ORIGIN } from '../context/SessionContext';
import { isValidNumericalId, isValidHashId } from '../utils/validation';

const CreateBikeScreen = ({ route, navigation }) => {
    const { initialNumericalId, initialHashId, origin } = route.params || {};
    const { showToast } = useToast();
    const { theme } = useContext(ThemeContext);
    // Line the header title up with the form column on wide screens.
    useHeaderTitleInset(navigation, theme.layout.contentMax);
    const { t } = useContext(LanguageContext);
    const { validateBike } = useSession();

    const [numericalId, setNumericalId] = useState(initialNumericalId || '');
    const [hashId, setHashId] = useState(initialHashId || '');
    const [isElectric, setIsElectric] = useState(false);
    const [loading, setLoading] = useState(false);

    // Ensure we update state if params change while component is mounted (though usually it's a new mount)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => {
        if (initialNumericalId) setNumericalId(initialNumericalId);
        if (initialHashId) setHashId(initialHashId);
    }, [initialNumericalId, initialHashId]);

    // 'scan' when this creation was triggered by scanning an unknown QR code;
    // 'manual' (or anything else) when it came from manual ID entry.
    const wasScanned = origin === BIKE_ORIGIN.SCAN;

    const handleSubmit = async () => {
        setLoading(true);

        const numId = String(numericalId).trim();
        if (!isValidNumericalId(numId)) {
            showToast(t('invalid_numerical_id'), "error");
            setLoading(false);
            return;
        }

        const hId = hashId.trim();
        if (!isValidHashId(hId)) {
            showToast(t('invalid_hash_id'), "error");
            setLoading(false);
            return;
        }

        try {
            const response = await api.post('/bikes', {
                numerical_id: numId,
                hash_id: hId === '' ? null : hId,
                is_electric: isElectric,
                was_scanned: wasScanned
            });
            showToast(t('success'), "success");

            // Validate the newly created bike so we can review it
            validateBike(response.data.numerical_id, wasScanned ? BIKE_ORIGIN.SCAN : BIKE_ORIGIN.MANUAL);

            // Navigate to CreateReview (replacing CreateBike screen)
            navigation.replace('CreateReview', { bikeId: response.data.numerical_id });
        } catch (e) {

            console.error(e);
            const errMsg = e.response?.data?.error || t('error');
            showToast(errMsg, "error");
        } finally {
            setLoading(false);
        }
    };

    const styles = React.useMemo(() => createStyles(theme), [theme]);

    return (
        <ErrorBoundary>
            <CreateBikeContent {...{ styles, numericalId, setNumericalId, hashId, setHashId, isElectric, setIsElectric, loading, handleSubmit, t }} />
        </ErrorBoundary>
    );
};

const CreateBikeContent = ({ styles, numericalId, setNumericalId, hashId, setHashId, isElectric, setIsElectric, loading, handleSubmit, t }) => (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
            <Text style={styles.title} accessibilityRole="header">{t('add_new_bike')}</Text>

            <Input
                label={t('numerical_id')}
                placeholder={t('numerical_id_placeholder')}
                value={numericalId ? String(numericalId) : ''}
                onChangeText={setNumericalId}
                keyboardType="number-pad"
                inputMode="numeric"
            />

            <Input
                label={t('hash_id_input_label')}
                placeholder={t('hash_id_placeholder')}
                value={hashId}
                onChangeText={setHashId}
                autoCapitalize="none"
                autoCorrect={false}
            />

            <BikeTypeToggle isElectric={isElectric} onChange={setIsElectric} />

            <Button
                title={t('create_bike_btn')}
                onPress={handleSubmit}
                disabled={loading}
                loading={loading}
                variant="primary"
                size="lg"
                style={styles.submit}
            />
        </View>
    </ScrollView>
);

export const createBikeFormStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    content: {
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 48,
    },
    column: {
        width: '100%',
        maxWidth: theme.layout.contentMax,
        alignSelf: 'center',
    },
    title: {
        ...theme.typography.h1,
        color: theme.colors.text,
        paddingBottom: 12,
        marginBottom: 20,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.rule,
    },
    submit: {
        width: '100%',
        marginTop: 8,
    },
});

const createStyles = createBikeFormStyles;

export default CreateBikeScreen;
