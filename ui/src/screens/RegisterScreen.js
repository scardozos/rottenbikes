import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, Modal, Switch, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Input from '../components/Input';
import AuthLayout, { createAuthStyles } from '../components/AuthLayout';
import { AuthContext, emailsOnlyCode } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { LanguageContext } from '../context/LanguageContext';
import HCaptchaView from '../components/HCaptchaView';
import { useToast } from '../context/ToastContext';
import { isValidUsername, isValidEmail } from '../utils/validation';
import LoginCodeForm from '../components/LoginCodeForm';

const RegisterScreen = ({ navigation }) => {
    const [username, setUsername] = useState('');
    const [usernameError, setUsernameError] = useState('');
    const [email, setEmail] = useState('');
    const [emailError, setEmailError] = useState('');
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [showCaptcha, setShowCaptcha] = useState(false);
    const [step, setStep] = useState(1); // 1: Form, 2: Email sent, enter code
    // Poll token from the request: with the emailed code, it logs this device in.
    const [pollToken, setPollToken] = useState(null);
    const [loading, setLoading] = useState(false);
    const { register, verifyLoginCode } = useContext(AuthContext);
    const { showToast } = useToast();
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);

    const HCAPTCHA_SITEKEY = (typeof window !== 'undefined' && window.EXPO_PUBLIC_HCAPTCHA_SITEKEY) || process.env.EXPO_PUBLIC_HCAPTCHA_SITEKEY;

    const handleRegister = () => {
        setEmailError('');
        setUsernameError('');

        if (!email.trim() || !username.trim()) {
            showToast(t('please_fill_all'), "error");
            return;
        }

        if (!isValidUsername(username.trim())) {
            setUsernameError(t('username_invalid'));
            return;
        }

        if (!isValidEmail(email.trim())) {
            setEmailError(t('email_invalid'));
            return;
        }

        if (!acceptedTerms) {
            showToast(t('must_accept_terms'), "error");
            return;
        }

        setShowCaptcha(true);
    };

    const completeRegistration = async (token) => {
        setLoading(true);
        try {
            setPollToken(await register(username.trim(), email.trim(), token));
            setStep(2);
            setShowCaptcha(false);
        } catch (e) {
            setShowCaptcha(false);
            const errMsg = e.message || t('registration_failed');
            showToast(errMsg, 'error');
        } finally {
            setLoading(false);
        }
    };

    const styles = React.useMemo(() => createStyles(theme), [theme]);
    const openPrivacy = () => navigation.navigate('Privacy');

    return (
        <>
            {step === 1 ? (
                <AuthLayout title={t('register')}>
                    <Input
                        label={t('username')}
                        placeholder={t('username')}
                        value={username}
                        onChangeText={(text) => {
                            setUsername(text);
                            if (usernameError) setUsernameError('');
                        }}
                        autoCapitalize="none"
                        autoCorrect={false}
                        error={usernameError}
                    />

                    <Input
                        label={t('email')}
                        placeholder={t('email')}
                        value={email}
                        onChangeText={(text) => {
                            setEmail(text);
                            if (emailError) setEmailError('');
                        }}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        error={emailError}
                    />

                    <View style={styles.termsRow}>
                        <Switch
                            trackColor={{ false: theme.colors.fieldBorder, true: theme.colors.primary }}
                            thumbColor={theme.colors.buttonText}
                            activeThumbColor={theme.colors.buttonText}
                            ios_backgroundColor={theme.colors.fieldBorder}
                            onValueChange={setAcceptedTerms}
                            value={acceptedTerms}
                            accessibilityLabel={`${t('i_agree_to')} ${t('privacy_and_terms_title')}`}
                        />
                        <Text style={styles.termsText}>
                            {t('i_agree_to')}{' '}
                            <Text
                                style={styles.termsLink}
                                onPress={openPrivacy}
                                accessibilityRole="link"
                            >
                                {t('privacy_and_terms_title')}
                            </Text>
                        </Text>
                    </View>

                    <Button
                        title={t('register')}
                        onPress={handleRegister}
                        disabled={!acceptedTerms || loading}
                        loading={loading}
                        variant="primary"
                        size="lg"
                        style={styles.primaryButton}
                    />

                    <View style={styles.switchRow}>
                        <Text style={styles.switchPrompt}>{t('has_account_prompt')}</Text>
                        <TouchableOpacity
                            onPress={() => navigation.navigate('Login')}
                            accessibilityRole="link"
                            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                        >
                            <Text style={styles.switchLink}>{t('login')}</Text>
                        </TouchableOpacity>
                    </View>
                </AuthLayout>
            ) : (
                <AuthLayout
                    smallTitle
                    title={t('registration_successful')}
                    lead={emailsOnlyCode
                        ? t('code_sent', { email })
                        : `${t('magic_link_sent', { email })} ${t('check_email')}`}
                >
                    <LoginCodeForm
                        key={pollToken}
                        onSubmit={(code) => verifyLoginCode(pollToken, code)}
                    />
                    <Button
                        title={t('back')}
                        onPress={() => setStep(1)}
                        variant="ghost"
                        size="md"
                    />
                </AuthLayout>
            )}

            <Modal visible={showCaptcha} animationType="slide">
                <SafeAreaView style={styles.captchaSafeArea} edges={['top', 'bottom']}>
                    <View style={styles.captchaContainer}>
                        <Text style={styles.captchaTitle}>
                            {t('complete_challenge_register')}
                        </Text>
                        <View style={styles.captchaWrapper}>
                            <HCaptchaView
                                siteKey={HCAPTCHA_SITEKEY}
                                onVerify={completeRegistration}
                                onExpired={() => {
                                    setShowCaptcha(false);
                                    showToast(t('captcha_expired'), "error");
                                }}
                                onError={() => {
                                    setShowCaptcha(false);
                                    showToast(t('captcha_failed'), "error");
                                }}
                            />
                        </View>
                        <Button
                            title={t('cancel')}
                            onPress={() => setShowCaptcha(false)}
                            variant="outline"
                            size="md"
                            style={styles.captchaCancel}
                        />
                    </View>
                </SafeAreaView>
            </Modal>
        </>
    );
};

const createStyles = (theme) => {
    const auth = createAuthStyles(theme);
    return {
        ...auth,
        ...StyleSheet.create({
            termsRow: {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                marginTop: 4,
                marginBottom: 20,
            },
            termsText: {
                ...theme.typography.caption,
                flex: 1,
                color: theme.colors.text,
            },
            termsLink: {
                ...theme.typography.captionBold,
                color: theme.colors.primary,
                textDecorationLine: 'underline',
            },
        }),
    };
};

export default RegisterScreen;
