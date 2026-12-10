'use strict';

const { describe, it, eq, finish } = require('./helpers');
const { loadModule } = require('../load-module');

const viewport = loadModule('src/utils/viewport.js', {
    mocks: {
        react: { useEffect: () => {} },
        'react-native': { useWindowDimensions: () => ({ width: 1200, height: 800 }) },
    },
});

const sampleTheme = {
    wide: false,
    scale: 1,
    layout: viewport.LAYOUT.narrow,
    typography: {
        h1: { fontSize: 32, lineHeight: 36 },
        body: { fontSize: 16, lineHeight: 22 },
        caption: { fontSize: 14, lineHeight: 19 },
    },
    metrics: {
        spacing: { sm: 8, md: 12, lg: 16 },
        radii: { md: 4 },
    },
};

describe('viewport layout', () => {
    it('returns 0 inset when the viewport fits within the content column', () => {
        eq(viewport.headerTitleInset(390, 640), 0);
        eq(viewport.headerTitleInset(640, 640), 0);
        eq(viewport.headerTitleInset(672, 640), 0);
    });

    it('aligns the header title with a centred content column on wide viewports', () => {
        eq(viewport.headerTitleInset(1200, 640), 264);
        eq(viewport.headerTitleInset(1440, 1060), 174);
        eq(viewport.headerTitleInset(1200, 640, 24), 256);
    });

    it('detects wide viewports at the 900px breakpoint', () => {
        eq(viewport.isWideViewport(899), false);
        eq(viewport.isWideViewport(900), true);
        eq(viewport.isWideViewport(1100), true);
    });
});

describe('buildResponsiveTheme', () => {
    it('leaves narrow themes unchanged at 1x', () => {
        const narrow = viewport.buildResponsiveTheme(sampleTheme, false);
        eq(narrow, sampleTheme);
    });

    it('scales typography, spacing, and column widths uniformly on wide viewports', () => {
        const wide = viewport.buildResponsiveTheme(sampleTheme, true);
        eq(wide.wide, true);
        eq(wide.scale, 1.25);
        eq(wide.layout.contentMax, 1060);
        eq(wide.layout.readingMax, 1060);
        eq(wide.layout.authMax, 560);
        eq(wide.typography.h1.fontSize, 40);
        eq(wide.typography.h1.lineHeight, 45);
        eq(wide.typography.body.fontSize, 20);
        eq(wide.typography.body.lineHeight, 28);
        eq(wide.typography.caption.fontSize, 18);
        eq(wide.metrics.spacing.lg, 20);
        eq(wide.metrics.radii.md, 4);
    });
});

finish();
