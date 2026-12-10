import { Platform } from 'react-native';

// Web-only global CSS. Text fields draw their own focus ring (see
// components/Input useFocusRing), so the browser's default outline is turned
// off for them only; buttons and links keep theirs for keyboard users.
// Selection and caret take the app's cobalt.
//
// Big-screen zoom (--rb-zoom, set by utils/viewport) is scoped to #root and
// react-native-web's portaled modals instead of <html>, so third-party
// overlays mounted directly on <body> (e.g. hCaptcha's challenge popup) keep
// true 1x viewport coordinates and don't overflow the screen.
const CSS = `
#root, body > div:not(#root) [aria-modal="true"] { zoom: var(--rb-zoom, 1); }
#root { position: fixed; inset: 0; height: auto; }
input:focus, textarea:focus { outline: none; }
::selection { background: rgba(43, 95, 194, 0.28); }
input, textarea { caret-color: #2B5FC2; }
`;

export const installWebStyles = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById('rb-web-styles')) return;
    const el = document.createElement('style');
    el.id = 'rb-web-styles';
    el.textContent = CSS;
    document.head.appendChild(el);
};
