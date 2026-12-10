import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform, Linking } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import Button from './Button';

// How long a read pauses the scanner before it reads again.
const RESCAN_DELAY_MS = 2000;

// Bike stickers are QR codes; reading any other symbology only invites
// false reads off whatever else is in frame.
const BARCODE_SETTINGS = { barcodeTypes: ['qr'] };

const isWeb = Platform.OS === 'web';

// On web, a hidden tab must not keep the camera open.
const usePageVisible = () => {
    const [visible, setVisible] = useState(
        !isWeb || typeof document === 'undefined' || document.visibilityState !== 'hidden'
    );
    useEffect(() => {
        if (!isWeb || typeof document === 'undefined') return undefined;
        const onChange = () => setVisible(document.visibilityState !== 'hidden');
        document.addEventListener('visibilitychange', onChange);
        return () => document.removeEventListener('visibilitychange', onChange);
    }, []);
    return visible;
};

// One scanner for native and web: expo-camera reads barcodes on web too
// (BarcodeDetector, with a WASM fallback where the browser lacks it).
// The camera is mounted only while its screen is focused and visible:
// unmounting it releases the stream, so nothing reads in the background.
export const Scanner = ({ onScan, onClose, theme, t }) => {
    const [permission, requestPermission] = useCameraPermissions();
    const [mountError, setMountError] = useState(false);
    const isFocused = useIsFocused();
    const pageVisible = usePageVisible();
    const active = isFocused && pageVisible;

    const paused = useRef(false);
    const resumeTimer = useRef(null);
    const onScanRef = useRef(onScan);
    onScanRef.current = onScan;

    useEffect(() => {
        if (!active) {
            clearTimeout(resumeTimer.current);
            paused.current = false;
        }
    }, [active]);
    useEffect(() => () => clearTimeout(resumeTimer.current), []);

    const handleBarcode = ({ data }) => {
        if (paused.current || !data) return;
        paused.current = true;
        onScanRef.current(data);
        // Read again shortly: the screen decides whether to act (it ignores
        // reads while it is busy with the last one).
        resumeTimer.current = setTimeout(() => { paused.current = false; }, RESCAN_DELAY_MS);
    };

    const cancelButton = (variant) => onClose
        ? <Button title={t('cancel')} onPress={onClose} variant={variant} />
        : null;

    if (isWeb && typeof window !== 'undefined' && !window.isSecureContext) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>{t('camera_secure_context_error')}</Text>
                {cancelButton('ghost')}
            </View>
        );
    }

    if (mountError) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>{t('camera_unavailable_error')}</Text>
                <Button
                    title={t('retry')}
                    onPress={() => setMountError(false)}
                    variant="primary"
                    style={{ marginBottom: 10 }}
                />
                {cancelButton('ghost')}
            </View>
        );
    }

    // On web the browser asks for camera access itself when the stream opens,
    // so the permission screen is native-only.
    if (!isWeb) {
        if (!permission) {
            return (
                <View style={styles.center}>
                    <ActivityIndicator color={theme.colors.primary} />
                </View>
            );
        }
        if (!permission.granted) {
            return (
                <View style={styles.center}>
                    <Text style={styles.permissionText}>{t('camera_permission')}</Text>
                    <Button
                        onPress={requestPermission}
                        title={t('grant_permission')}
                        variant="primary"
                        style={{ marginBottom: 10 }}
                    />
                    <Button
                        onPress={() => Linking.openSettings()}
                        title={t('open_settings')}
                        variant="secondary"
                        style={{ marginBottom: 10 }}
                    />
                    {cancelButton('danger')}
                </View>
            );
        }
    }

    return (
        <View style={styles.fullScreen}>
            {active && (
                <CameraView
                    style={styles.camera}
                    facing="back"
                    onMountError={(error) => {
                        console.warn('[Scanner] camera failed to start:', error?.message ?? error);
                        setMountError(true);
                    }}
                    onBarcodeScanned={handleBarcode}
                    barcodeScannerSettings={BARCODE_SETTINGS}
                />
            )}
            {onClose && (
                <View style={styles.overlay}>
                    {cancelButton('danger')}
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    // The camera area is black in light and dark themes alike, so text here is light.
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#000000' },
    permissionText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22, marginBottom: 16, textAlign: 'center', paddingHorizontal: 20 },
    errorText: { color: '#FF8FA3', fontSize: 16, lineHeight: 22, marginBottom: 12, textAlign: 'center' },
    fullScreen: { flex: 1, width: '100%', height: '100%', position: 'relative', overflow: 'hidden', backgroundColor: '#000000' },
    camera: { flex: 1, width: '100%', height: '100%' },
    overlay: { position: 'absolute', bottom: 40, alignSelf: 'center', width: 150 }
});
