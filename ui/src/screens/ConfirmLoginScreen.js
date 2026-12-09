import React, { useEffect, useContext, useState, useCallback } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import Button from '../components/Button';
import AuthLayout from '../components/AuthLayout';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';

const ConfirmLoginScreen = ({ route, navigation }) => {
    const { token } = route.params || {};

    const { completeLogin, userToken } = useContext(AuthContext);
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const [status, setStatus] = useState('loading'); // loading, ready, success, error
    const [errorMsg, setErrorMsg] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleContinueToApp = useCallback(() => {
        if (userToken) {
            try {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'Main' }],
                });
            } catch (e) {
                __DEV__ && console.log('reset navigation failed, navigating to Main:', e);
                navigation.navigate('Main');
            }
        } else {
            navigation.navigate('Public', { screen: 'Home' });
        }
    }, [userToken, navigation]);

    useEffect(() => {
        if (status === 'success' && userToken) {
            const timer = setTimeout(() => {
                handleContinueToApp();
            }, 600);
            return () => clearTimeout(timer);
        }
    }, [status, userToken, handleContinueToApp]);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => {
        if (!token) {
            setStatus('error');
            setErrorMsg(t('no_token'));
        } else {
            setStatus('ready');
        }
    }, [token]);

    const handleConfirm = async () => {
        setSubmitting(true);
        setStatus('loading');
        try {
            await completeLogin(token);
            setStatus('success');
        } catch (e) {
            setStatus('error');
            setErrorMsg(t('invalid_token'));
        } finally {
            setSubmitting(false);
        }
    };

    const styles = React.useMemo(() => createStyles(theme), [theme]);
    const goToLogin = () => navigation.navigate('Public', { screen: 'Login' });

    if (status === 'ready') {
        return (
            <AuthLayout title={t('finish_login')} lead={t('click_to_complete')}>
                <Button title={t('confirm_login_btn')} onPress={handleConfirm} disabled={submitting} loading={submitting} variant="primary" size="lg" style={styles.fullWidth} />
                <Button title={t('cancel')} onPress={goToLogin} variant="ghost" disabled={submitting} style={styles.fullWidth} />
            </AuthLayout>
        );
    }

    if (status === 'loading') {
        return (
            <AuthLayout title={t('confirming_login')}>
                <ActivityIndicator size="large" color={theme.colors.primary} style={styles.spinner} />
            </AuthLayout>
        );
    }

    if (status === 'error') {
        return (
            <AuthLayout title={errorMsg}>
                <Button title={t('back_to_login')} onPress={goToLogin} variant="primary" size="lg" style={styles.fullWidth} />
            </AuthLayout>
        );
    }

    if (status === 'success') {
        return (
            <AuthLayout title={t('login_confirmed_success')} lead={t('redirecting')}>
                <Button title={t('continue_to_app')} onPress={handleContinueToApp} variant="primary" size="lg" style={styles.fullWidth} />
            </AuthLayout>
        );
    }

    return null;
};

const createStyles = () => StyleSheet.create({
    fullWidth: {
        width: '100%',
    },
    spinner: {
        alignSelf: 'flex-start',
    },
});

export default ConfirmLoginScreen;
