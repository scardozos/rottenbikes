'use strict';

const { describe, it, eq, finish } = require('./helpers');
const { loadModule } = require('../load-module');

const makeEnv = (width, height, os = 'web') => {
    const listeners = {};
    const props = {};
    const mockWindow = {
        innerWidth: width,
        innerHeight: height,
        addEventListener: (event, fn) => {
            listeners[event] = listeners[event] || [];
            listeners[event].push(fn);
        },
    };
    const mockDocument = {
        documentElement: {
            style: {
                zoom: '',
                setProperty: (k, v) => { props[k] = v; },
                removeProperty: (k) => { delete props[k]; },
            },
        },
    };
    const mod = loadModule('src/utils/viewport.js', {
        mocks: {
            react: { useEffect: () => {} },
            'react-native': {
                Platform: { OS: os },
                Dimensions: { get: () => ({ width, height }) },
                useWindowDimensions: () => ({ width, height }),
            },
        },
        globals: {
            window: mockWindow,
            document: mockDocument,
        },
    });
    const triggerResize = (w, h) => {
        mockWindow.innerWidth = w;
        mockWindow.innerHeight = h;
        (listeners.resize || []).forEach((fn) => fn());
    };
    return { mod, mockDocument, props, triggerResize };
};

describe('viewport zoom', () => {
    it('scales up big desktop screens and caps at 1.5', () => {
        const { mod } = makeEnv(2560, 1440);
        eq(mod.computeZoom(1920, 1080), 1.2);
        eq(mod.computeZoom(2560, 1440), 1.5);
        eq(mod.computeZoom(800, 900), 1);
    });

    it('stays 1 on native platforms', () => {
        const { mod } = makeEnv(2560, 1440, 'ios');
        eq(mod.computeZoom(2560, 1440), 1);
    });

    it('sets --rb-zoom on <html> without zooming <html> itself and updates on resize', () => {
        const { mod, mockDocument, props, triggerResize } = makeEnv(2560, 1440);
        mod.installWebZoom();
        eq(props['--rb-zoom'], '1.5');
        eq(mockDocument.documentElement.style.zoom, '');

        triggerResize(1920, 1080);
        eq(props['--rb-zoom'], '1.2');
        eq(mockDocument.documentElement.style.zoom, '');

        triggerResize(800, 900);
        eq(props['--rb-zoom'], undefined);
        eq(mockDocument.documentElement.style.zoom, '');
    });
});

finish();
