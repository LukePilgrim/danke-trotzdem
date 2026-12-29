(function () {
    'use strict';
    const site = (window.CONTENT || {}).site || {};
    if (!site.emailUser || !site.emailDomain) return;
    const addr = site.emailUser + '@' + site.emailDomain;
    document.querySelectorAll('#mail, .js-mail').forEach((a) => {
        a.textContent = addr;
        a.href = 'mailto:' + addr;
    });
})();
