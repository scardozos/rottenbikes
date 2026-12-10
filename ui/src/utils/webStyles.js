import { Platform } from 'react-native';

// Web-only global CSS. Text fields draw their own focus ring (see
// components/Input useFocusRing), so the browser's default outline is turned
// off for them only; buttons and links keep theirs for keyboard users.
// Selection and caret take the app's cobalt.
const CSS = `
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
