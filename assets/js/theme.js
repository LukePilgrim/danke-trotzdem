/* Seitenfarben aus content.js (theme) als CSS-Variablen setzen – läuft im <head>, damit nichts flackert */
(function () {
    'use strict';
    const theme = (window.CONTENT || {}).theme || {};
    const VARS = { black: '--black', paper: '--paper', accent: '--accent', accentInk: '--accent-ink' };
    const isHex = (v) => /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v || '');
    const root = document.documentElement;
    Object.keys(VARS).forEach((k) => {
        if (isHex(theme[k])) root.style.setProperty(VARS[k], theme[k]);
    });
    if (isHex(theme.black)) {
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = theme.black;
    }
})();
