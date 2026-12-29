(function () {
    'use strict';

    const C = window.CONTENT || {};
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);
    // Pfade relativ zur Seite auflösen ("/assets/..." und "\" aus Windows-Pfaden tolerieren)
    const src = (p) => {
        const s = String(p || '').trim().replace(/\\/g, '/');
        return /^(https?:)?\/\//i.test(s) ? s : s.replace(/^(\.\/|\/)+/, '');
    };
    const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
    const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

    function placeholder(label, glyph = 'dt') {
        return `<div class="placeholder"><span><b>${esc(glyph)}</b>${esc(label)}</span></div>`;
    }

    /* ---------- simple text bindings ---------- */
    document.querySelectorAll('[data-content]').forEach((el) => {
        el.textContent = get(el.dataset.content) ?? '';
    });
    $('#year').textContent = new Date().getFullYear();

    /* ---------- about ---------- */
    const about = C.about || {};
    $('#about-paragraphs').innerHTML = (about.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('');
    $('#facts').innerHTML = (about.facts || [])
        .map((f) => `<li><strong>${esc(f.value)}</strong><span>${esc(f.label)}</span></li>`)
        .join('');
    $('#about-media').innerHTML = about.image
        ? `<img src="${esc(src(about.image))}" alt="">`
        : '<div class="about__placeholder"><span>Gruppenbild folgt</span></div>';

    /* ---------- hero shout: every letter gets its own wave delay ---------- */
    (function shout() {
        const el = $('#shout');
        const text = (C.site || {}).shout || '';
        el.setAttribute('aria-label', text);
        el.innerHTML = [...text]
            .map((ch, i) => `<span aria-hidden="true" style="--i:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`)
            .join('');
    })();

    /* ---------- bandmix ---------- */
    (function bandmix() {
        const url = (C.site || {}).bandmix;
        if (!url) return;
        $('#bandmix-link').href = url;
        $('#bandmix-wrap').hidden = false;
        document.querySelectorAll('.js-bandmix').forEach((a) => {
            a.href = url;
            a.hidden = false;
        });
    })();

    /* ---------- members ---------- */
    $('#members').innerHTML = (C.members || [])
        .map((m) => `
            <li class="member reveal">
                <div class="member__img">
                    ${m.image ? `<img src="${esc(src(m.image))}" alt="${esc(m.name)}" loading="lazy">` : placeholder('Foto folgt', (m.name || '?').charAt(0))}
                </div>
                <h3 class="member__name">${esc(m.name)}</h3>
                <p class="member__role">${esc(m.role)}</p>
            </li>`)
        .join('');

    /* ---------- events ---------- */
    (function renderEvents() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const parsed = (C.events || [])
            .filter((e) => e && e.date)
            .map((e) => ({ ...e, d: new Date(e.date + 'T00:00:00') }))
            .filter((e) => !isNaN(e.d));
        const upcoming = parsed.filter((e) => e.d >= today).sort((a, b) => a.d - b.d);
        const past = parsed.filter((e) => e.d < today).sort((a, b) => b.d - a.d);

        const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
        const item = (e) => {
            const link = safeUrl(e.link);
            const venue = esc(e.venue || 'Location folgt');
            return `
            <li class="event reveal${link ? ' event--linked' : ''}">
                <div class="event__date">
                    <span class="event__day">${e.d.getDate()}</span>
                    <span class="event__month">${MONTHS[e.d.getMonth()]} ${String(e.d.getFullYear()).slice(2)}</span>
                </div>
                <div>
                    <p class="event__venue">${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">${venue} <span aria-hidden="true">↗</span></a>` : venue}</p>
                    <p class="event__meta">${[WEEKDAYS[e.d.getDay()], e.time ? esc(e.time) + ' Uhr' : '', esc(e.city), esc(e.info)].filter(Boolean).join(' · ')}</p>
                </div>
                ${link ? `<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">${esc(e.linkLabel || 'Zur Eventseite')} ↗</a>` : ''}
            </li>`;
        };

        $('#events-upcoming').innerHTML = upcoming.length
            ? upcoming.map(item).join('')
            : '<li class="event__empty">Gerade keine Termine – aber wir proben fleißig. Bald mehr!</li>';
        if (past.length) {
            $('#events-past').innerHTML = past.map(item).join('');
            $('#past-wrap').hidden = false;
        }

        /* Ticker: nächste Gigs zusätzlich zum festen Text mitlaufen lassen */
        const track = $('#ticker');
        if (track && upcoming.length) {
            const pad = (n) => String(n).padStart(2, '0');
            const gigs = upcoming
                .map((e) => [
                    `${pad(e.d.getDate())}.${pad(e.d.getMonth() + 1)}.${e.d.getFullYear()}`,
                    e.time ? e.time + ' Uhr' : '',
                    e.venue || 'Location folgt',
                ].filter(Boolean).join(' · ') + ' ✶ ')
                .join('');
            const text = track.firstElementChild.textContent + gigs;
            track.innerHTML = `<span>${esc(text)}</span><span>${esc(text)}</span>`;
            // Tempo konstant halten, egal wie lang der Text wird
            track.style.animationDuration = Math.max(30, text.length * 0.3) + 's';
        }
    })();

    /* ---------- contact (mail is assembled by JS to keep simple bots away) ---------- */
    (function renderMail() {
        const site = C.site || {};
        const link = $('#mail-link');
        if (!site.emailUser || !site.emailDomain) return;
        const addr = site.emailUser + '@' + site.emailDomain;
        link.textContent = addr;
        link.href = 'mailto:' + addr;
    })();

    /* ---------- instagram: Bilder liegen lokal, darunter Link zum Profil (nichts wird von Meta geladen) ---------- */
    (function renderInstagram() {
        $('#gallery').innerHTML = (C.gallery || [])
            .map((g) => `<figure class="reveal">${g.image ? `<img src="${esc(src(g.image))}" alt="${esc(g.alt)}" loading="lazy">` : placeholder(g.alt || 'Bild folgt')}</figure>`)
            .join('');
        const handle = ((C.instagram || {}).handle || '').replace(/^@/, '').trim();
        if (!handle) return;
        const link = $('#insta-link');
        const url = `https://www.instagram.com/${encodeURIComponent(handle)}/`;
        link.href = url;
        link.textContent = `@${handle} auf Instagram ↗`;
        $('#insta-follow').hidden = false;
        document.querySelectorAll('.js-insta').forEach((a) => {
            a.href = url;
            a.hidden = false;
        });
    })();

    /* ---------- stage: South-Park-style band figures on top of the player ---------- */
    (function stage() {
        const el = $('#stage');
        const dudes = (C.stage || []).filter(Boolean);
        if (!el || !dudes.length) return;
        const INSTRUMENTS = ['guitar', 'bass', 'drums', 'vocals'];
        const HATS = { beanie: '#ff4b2b', cap: '#2b5ea8', party: '#ff4b2b', straw: '#e3c27a' };
        const color = (v, fallback) => (/^#[0-9a-f]{3,8}$/i.test(v || '') ? v : fallback);
        const cartoonFace = '<span class="dude__eyes"></span><span class="dude__mouth"></span>';

        // Foto nicht ladbar → zurück zum Comic-Gesicht (auch wenn es mehrere Bildteile gibt)
        window.dtFaceError = (img) => {
            const head = img.closest('.dude__head');
            if (!head || !head.classList.contains('has-face')) return;
            head.classList.remove('has-face');
            head.querySelectorAll('.dude__face, .dude__maw').forEach((n) => n.remove());
            head.insertAdjacentHTML('afterbegin', cartoonFace);
        };

        el.innerHTML = dudes.map((d, i) => {
            const inst = INSTRUMENTS.includes(d.instrument) ? d.instrument : 'guitar';
            // ältere Einträge: "hat" war nur eine Farbe → Mütze in dieser Farbe
            const legacyColor = color(d.hat, '');
            const hat = legacyColor ? 'beanie' : (HATS[d.hat] ? d.hat : '');
            const hatColor = hat ? color(d.hatColor, legacyColor || HATS[hat]) : '';
            const jaw = Math.min(90, Math.max(30, parseFloat(d.jaw) || 65));
            const vars = [
                `--i:${i}`,
                `--jaw:${jaw}%`,
                `--skin:${color(d.skin, '#f2c9a0')}`,
                `--shirt:${color(d.shirt, '#2b5ea8')}`,
                `--pants:${color(d.pants, '#333')}`,
                `--inst:${color(d.color, '#c0392b')}`,
                hat ? `--hat:${hatColor}` : '',
            ].filter(Boolean).join(';');
            const fretHand = '<span class="fret-hand"></span>';
            const gear = {
                guitar: `<span class="inst inst--guitar">${fretHand}</span>`,
                bass: `<span class="inst inst--guitar inst--bass">${fretHand}</span>`,
                vocals: '<span class="inst inst--mic"></span>',
                drums: '<span class="kit"><span class="kit__snare"></span><span class="kit__kick"><img src="assets/img/logo-schwarz.png" alt=""></span></span><span class="hihat"><span class="hihat__bottom"></span><span class="hihat__top"></span></span>',
            }[inst];
            const img = (cls) => `<img class="dude__face ${cls}" src="${esc(src(d.face))}" alt="" onerror="dtFaceError(this)">`;
            let face = '';
            if (d.face) {
                // Sänger: Foto wird in Ober- und Unterkiefer geteilt, der Kiefer klappt beim Singen
                face = inst === 'vocals'
                    ? `<span class="dude__maw"></span>${img('dude__face--top')}${img('dude__face--jaw')}`
                    : img('');
            }
            return `
                <div class="dude dude--${inst}" style="${vars}" title="${esc(d.name)}">
                    <span class="dude__legs"></span>
                    <span class="dude__body"></span>
                    ${gear}
                    <span class="dude__arm dude__arm--a"></span>
                    <span class="dude__arm dude__arm--b"></span>
                    <span class="dude__head${face ? ' has-face' : ''}">
                        ${face || cartoonFace}
                        ${hat ? `<span class="dude__hat hat--${hat}"></span>` : ''}
                    </span>
                </div>`;
        }).join('');
    })();

    /* ---------- audio player ---------- */
    (function player() {
        const tracks = (C.tracks || []).filter((t) => t && t.file);
        const root = $('#player');
        const audio = $('#audio');
        const list = $('#playlist');
        const btnPlay = $('#btn-play');
        const seek = $('#seek');
        const vol = $('#volume');
        const mini = $('#mini');
        const miniPlay = $('#mini-play');
        const miniSeek = $('#mini-seek');
        let index = 0;
        let miniActive = false;
        let mainVisible = false;

        if (!tracks.length) {
            $('#player-title').textContent = 'Bald gibt\'s hier was auf die Ohren.';
            root.querySelector('.player__controls').hidden = true;
            return;
        }

        const fmt = (s) => {
            if (!isFinite(s)) return '0:00';
            const m = Math.floor(s / 60);
            return m + ':' + String(Math.floor(s % 60)).padStart(2, '0');
        };
        const fill = (input) => {
            const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
            input.style.setProperty('--fill', pct + '%');
        };

        list.innerHTML = tracks
            .map((t, i) => `<li data-i="${i}"><button type="button"><span>${esc(t.title)}</span><small>${esc(t.note)}</small></button></li>`)
            .join('');

        function select(i, autoplay) {
            index = (i + tracks.length) % tracks.length;
            const t = tracks[index];
            audio.src = src(t.file);
            $('#player-title').textContent = t.title;
            $('#mini-title').textContent = t.title;
            $('#player-note').textContent = t.note || '';
            list.querySelectorAll('li').forEach((li) => li.classList.toggle('is-current', +li.dataset.i === index));
            [seek, miniSeek].forEach((r) => { r.value = 0; fill(r); });
            $('#time-current').textContent = '0:00';
            $('#time-total').textContent = '0:00';
            $('#mini-time').textContent = '0:00';
            if ('mediaSession' in navigator) {
                navigator.mediaSession.metadata = new MediaMetadata({
                    title: t.title,
                    artist: 'Danke Trotzdem',
                    artwork: [{ src: 'assets/img/logo-schwarz.png', type: 'image/png' }],
                });
            }
            if (autoplay) audio.play().catch(() => {});
        }

        const toggle = () => (audio.paused ? audio.play().catch(() => {}) : audio.pause());
        const prev = () => {
            if (audio.currentTime > 3) audio.currentTime = 0;
            else select(index - 1, !audio.paused);
        };
        const next = () => select(index + 1, !audio.paused);

        btnPlay.addEventListener('click', toggle);
        $('#btn-prev').addEventListener('click', prev);
        $('#btn-next').addEventListener('click', next);
        miniPlay.addEventListener('click', toggle);
        $('#mini-prev').addEventListener('click', prev);
        $('#mini-next').addEventListener('click', next);
        list.addEventListener('click', (ev) => {
            const li = ev.target.closest('li');
            if (!li) return;
            const i = +li.dataset.i;
            if (i === index) toggle();
            else select(i, true);
        });

        const setPlayState = (playing) => {
            root.classList.toggle('is-playing', playing);
            mini.classList.toggle('is-playing', playing);
            [btnPlay, miniPlay].forEach((b) => {
                b.textContent = playing ? '❚❚' : '▶';
                b.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
            });
        };
        audio.addEventListener('play', () => {
            setPlayState(true);
            miniActive = true;
            updateMini();
        });
        audio.addEventListener('pause', () => setPlayState(false));
        audio.addEventListener('ended', () => select(index + 1, index + 1 < tracks.length));
        audio.addEventListener('loadedmetadata', () => {
            $('#time-total').textContent = fmt(audio.duration);
        });
        audio.addEventListener('timeupdate', () => {
            if (!audio.duration) return;
            const pct = (audio.currentTime / audio.duration) * 100;
            [seek, miniSeek].forEach((r) => { r.value = pct; fill(r); });
            $('#time-current').textContent = fmt(audio.currentTime);
            $('#mini-time').textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
        });
        audio.addEventListener('error', () => {
            const li = list.querySelector(`li[data-i="${index}"]`);
            if (li) {
                li.classList.add('is-missing');
                li.querySelector('small').textContent = 'Datei fehlt';
            }
            $('#player-note').textContent = 'MP3 nicht gefunden: ' + tracks[index].file;
            $('#mini-time').textContent = 'Datei fehlt';
        });

        [seek, miniSeek].forEach((r) => r.addEventListener('input', () => {
            fill(r);
            if (audio.duration) audio.currentTime = (r.value / 100) * audio.duration;
        }));
        vol.addEventListener('input', () => {
            audio.volume = +vol.value;
            fill(vol);
        });
        audio.volume = +vol.value;
        fill(vol);

        if ('mediaSession' in navigator) {
            navigator.mediaSession.setActionHandler('previoustrack', () => select(index - 1, true));
            navigator.mediaSession.setActionHandler('nexttrack', () => select(index + 1, true));
        }

        /* Mini-Player: erscheint, sobald Musik läuft – außer der große Player ist gerade sichtbar */
        function updateMini() {
            const open = miniActive && !mainVisible;
            mini.classList.toggle('is-open', open);
            mini.setAttribute('aria-hidden', String(!open));
            mini.querySelectorAll('button, a, input').forEach((el) => (el.tabIndex = open ? 0 : -1));
            document.body.classList.toggle('has-mini', open);
        }
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([en]) => {
                mainVisible = en.isIntersecting;
                updateMini();
            }, { threshold: 0.35 }).observe(root);
        }
        $('#mini-close').addEventListener('click', () => {
            audio.pause();
            miniActive = false;
            updateMini();
        });
        $('#hero-listen').addEventListener('click', (ev) => {
            ev.preventDefault();
            if (audio.paused) audio.play().catch(() => {});
            miniActive = true;
            updateMini();
        });

        select(0, false);
    })();

    /* ---------- navigation ---------- */
    (function nav() {
        const header = $('.nav');
        const toggle = $('.nav__toggle');
        const links = $('#nav-links');
        const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 40);
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        toggle.addEventListener('click', () => {
            const open = toggle.getAttribute('aria-expanded') !== 'true';
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
            links.classList.toggle('is-open', open);
        });
        links.addEventListener('click', (ev) => {
            if (!ev.target.closest('a')) return;
            toggle.setAttribute('aria-expanded', 'false');
            links.classList.remove('is-open');
        });

        if (!('IntersectionObserver' in window)) return;
        const map = new Map([...links.querySelectorAll('a')].map((a) => [a.getAttribute('href').slice(1), a]));
        const spy = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                links.querySelectorAll('a').forEach((a) => a.classList.remove('is-active'));
                const a = map.get(en.target.id);
                if (a) a.classList.add('is-active');
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));
    })();

    /* ---------- reveal on scroll ---------- */
    (function reveal() {
        const els = document.querySelectorAll('.reveal');
        if (!('IntersectionObserver' in window)) {
            els.forEach((el) => el.classList.add('is-visible'));
            return;
        }
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (!en.isIntersecting) return;
                en.target.classList.add('is-visible');
                io.unobserve(en.target);
            });
        }, { threshold: 0.12 });
        els.forEach((el) => io.observe(el));
    })();
})();
