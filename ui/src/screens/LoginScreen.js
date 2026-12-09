import React, { useContext, useState, useEffect } from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Input from '../components/Input';
import AuthLayout, { createAuthStyles } from '../components/AuthLayout';
import HCaptchaView from '../components/HCaptchaView';
import { AuthContext, emailsOnlyCode } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { LanguageContext } from '../context/LanguageContext';
import LoginCodeForm from '../components/LoginCodeForm';

const LoginScreen = ({ navigation }) => {
    const [identifier, setIdentifier] = useState('');
    const [step, setStep] = useState(1); // 1: Form, 2: Email sent, enter code
    // Poll token from the request: with the emailed code, it logs this device in.
    const [pollToken, setPollToken] = useState(null);
    const { requestLogin, verifyLoginCode, lastUsername } = useContext(AuthContext);
    const { showToast } = useToast();
    const { theme } = useContext(ThemeContext);
    const { t } = useContext(LanguageContext);
    const [loading, setLoading] = useState(false);
    const [showCaptcha, setShowCaptcha] = useState(false);

    const HCAPTCHA_SITEKEY = (typeof window !== 'undefined' && window.EXPO_PUBLIC_HCAPTCHA_SITEKEY) || process.env.EXPO_PUBLIC_HCAPTCHA_SITEKEY;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => {
        if (lastUsername && !identifier) {
            setIdentifier(lastUsername);
        }
    }, [lastUsername, identifier]);

    const handleRequestLink = async () => {
        if (!identifier.trim()) {
            showToast(t('email_or_username'), "error");
            return;
        }
        setShowCaptcha(true);
    };

    const completeRequestLink = async (captchaToken) => {
        setShowCaptcha(false);
        setLoading(true);
        try {
            setPollToken(await requestLogin(identifier.trim(), captchaToken));
            setStep(2);
        } catch (e) {
            const errMsg = e.message || t('error');
            showToast(errMsg, 'error');
        } finally {
            setLoading(false);
        }
    };

    const styles = React.useMemo(() => createAuthStyles(theme), [theme]);

    return (
        <>
            {step === 1 ? (
                <AuthLayout title={t('login')}>
                    <Input
                        label={t('email_or_username')}
                        placeholder={t('email_or_username')}
                        value={identifier}
                        onChangeText={setIdentifier}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        returnKeyType="go"
                        onSubmitEditing={handleRequestLink}
                    />
                    <Button
                        title={t('get_magic_link')}
                        onPress={handleRequestLink}
                        loading={loading}
                        disabled={loading}
                        variant="primary"
                        size="lg"
                        style={styles.primaryButton}
                    />

                    <View style={styles.switchRow}>
                        <Text style={styles.switchPrompt}>{t('no_account_prompt')}</Text>
                        <TouchableOpacity
                            onPress={() => navigation.navigate('Register')}
                            accessibilityRole="link"
                            hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                        >
                            <Text style={styles.switchLink}>{t('register')}</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        onPress={() => navigation.navigate('Privacy')}
                        accessibilityRole="link"
                        style={styles.privacyTouch}
                    >
                        <Text style={styles.privacyLink}>{t('privacy_and_terms_title')}</Text>
                    </TouchableOpacity>
                </AuthLayout>
            ) : (
                <AuthLayout
                    smallTitle
                    title={emailsOnlyCode
                        ? t('login_code_requested', { identifier })
                        : t('magic_link_requested', { identifier })}
                    lead={emailsOnlyCode
                        ? t('check_email_if_account_code', { identifier })
                        : t('check_email_if_account', { identifier })}
                >
                    <LoginCodeForm
                        key={pollToken}
                        onSubmit={(code) => verifyLoginCode(pollToken, code)}
                    />
                    <Button
                        title={t('resend_link')}
                        onPress={handleRequestLink}
                        variant="ghost"
                        size="md"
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
                            {t('complete_challenge_login')}
                        </Text>
                        <View style={styles.captchaWrapper}>
                            <HCaptchaView
                                siteKey={HCAPTCHA_SITEKEY}
                                onVerify={completeRequestLink}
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

export default LoginScreen;
