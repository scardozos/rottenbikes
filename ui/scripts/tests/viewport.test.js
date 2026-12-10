'use strict';

const { describe, it, eq, finish } = require('./helpers');
const { loadModule } = require('../load-module');

const { headerTitleInset } = loadModule('src/utils/viewport.js', {
    mocks: {
        react: { useEffect: () => {} },
        'react-native': { useWindowDimensions: () => ({ width: 1200, height: 800 }) },
    },
});

describe('headerTitleInset', () => {
    it('returns 0 when the viewport fits within the content column', () => {
        eq(headerTitleInset(390, 640), 0);
        eq(headerTitleInset(640, 640), 0);
        eq(headerTitleInset(672, 640), 0);
    });

    it('aligns the header title with a centred content column on wide viewports', () => {
        eq(headerTitleInset(1200, 640), 264);
        eq(headerTitleInset(1440, 960), 224);
        eq(headerTitleInset(1200, 640, 24), 256);
    });
});

finish();
