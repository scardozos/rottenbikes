import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform, Linking } from 'react-native';
// Only import CameraView/Permissions for Native. Web uses html5-qrcode dynamically.
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import Button from './Button';

let WebScanner;
if (Platform.OS === 'web') {
    try {
        const scannerLib = require('@yudiel/react-qr-scanner');
        WebScanner = scannerLib.Scanner;
    } catch (e) {
        console.warn("Failed to load @yudiel/react-qr-scanner", e);
    }
}

// How long a read pauses the scanner before it reads again.
const RESCAN_DELAY_MS = 2000;

export const Scanner = ({ onScan, onClose, theme, t }) => {
    if (Platform.OS === 'web') {
        return <WebScannerWrapper onScan={onScan} onClose={onClose} theme={theme} t={t} />;
    }
    return <NativeScannerWrapper onScan={onScan} onClose={onClose} theme={theme} t={t} />;
};

const WebScannerWrapper = ({ onScan, onClose, theme, t }) => {
    // Check for Secure Context
    const isSecure = typeof window !== 'undefined' && window.isSecureContext;
    const isScanning = useRef(false);

    if (!isSecure) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>{t('camera_secure_context_error')}</Text>
                {onClose && <Button title={t('cancel')} onPress={onClose} variant="ghost" />}
            </View>
        );
    }

    if (!WebScanner) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>{t('scanner_not_loaded_error')}</Text>
                {onClose && <Button title={t('cancel')} onPress={onClose} variant="ghost" />}
            </View>
        );
    }

    return (
        <View style={styles.fullScreen}>
            <View style={styles.webScannerContainer}>
                <WebScanner
                    onScan={(result) => {
                        if (result && result.length > 0 && !isScanning.current) {
                            isScanning.current = true;
                            onScan(result[0].rawValue);
                            // Read again shortly: the screen decides whether to act (it
                            // ignores reads while it is busy with the last one).
                            setTimeout(() => { isScanning.current = false; }, RESCAN_DELAY_MS);
                        }
                    }}
                    components={{ audio: false, finder: false }}
                    styles={{ container: { width: "100%", height: "100%" } }}
                />
            </View>
            {onClose && (
                <View style={styles.overlay}>
                    <Button title={t('cancel')} onPress={onClose} variant="danger" />
                </View>
            )}
        </View>
    );
};

const NativeScannerWrapper = ({ onScan, onClose, theme, t }) => {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const isFocused = useIsFocused();

    useEffect(() => {
        if (isFocused) {
            setScanned(false);
        }
    }, [isFocused]);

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
                <Text style={styles.permissionText}>
                    {t('camera_permission')}
                </Text>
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
                {onClose && <Button onPress={onClose} title={t('cancel')} variant="danger" />}
            </View>
        );
    }

    return (
        <View style={styles.fullScreen}>
            {isFocused && (
                <CameraView
                    key={isFocused ? 'camera-active' : 'camera-inactive'}
                    style={styles.camera}
                    facing="back"
                    active={isFocused}
                    onCameraReady={() => console.log('[CameraView] camera ready')}
                    onMountError={(error) => console.error('[CameraView] mount error:', error)}
                    onBarcodeScanned={scanned ? undefined : ({ data }) => {
                        console.log('[CameraView] barcode scanned:', data);
                        setScanned(true);
                        onScan(data);
                        // Read again shortly (e.g. after a code the server rejected).
                        setTimeout(() => setScanned(false), RESCAN_DELAY_MS);
                    }}
                    barcodeScannerSettings={{
                        barcodeTypes: ["qr", "aztec", "ean13", "code128", "pdf417", "upc_e", "datamatrix"],
                    }}
                />
            )}
            {onClose && (
                <View style={styles.overlay}>
                    <Button title={t('cancel')} onPress={onClose} variant="danger" />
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
    fullScreen: { flex: 1, width: '100%', height: '100%', position: 'relative', overflow: 'hidden' },
    camera: { flex: 1, width: '100%', height: '100%' },
    webScannerContainer: { width: '100%', height: '100%', maxWidth: 500, maxHeight: 500, alignSelf: 'center' },
    overlay: { position: 'absolute', bottom: 40, alignSelf: 'center', width: 150 }
});

