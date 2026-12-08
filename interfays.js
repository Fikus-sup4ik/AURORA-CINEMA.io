/*!
 * ANDRPROD — premium interface plugin for Lampa
 * Version: 1.1.9
 *
 * Install: Lampa → Settings → Extensions → Add plugin → URL of andrprod.js
 *
 * The plugin only uses public Lampa APIs (Lampa.ContentRows, Lampa.Maker,
 * Lampa.Router, Lampa.Favorite, Lampa.Timeline, Lampa.Account, Lampa.Api …)
 * and never replaces playback, search, bookmarks or history.
 * Written in ES5 so it also runs on old TV browsers.
 */
(function () {
    'use strict';

    if (window.andrprod_ready) return;
    window.andrprod_ready = true;

    // Version: raised with every build (1.0.1, 1.0.2, 1.0.3 ...) and shown next to the logo,
    // so it is easy to see which file is installed.
    var VERSION = '1.1.9';
    // Where this file was loaded from: lets the plugin manager find (and protect) ANDRPROD in the list.
    var SELF_SRC = (function () {
        try { return String((document.currentScript && document.currentScript.src) || ''); } catch (e) { return ''; }
    })();

    /**
     * Built-in keys. Users can't change them: there are no fields for keys or sources in the settings.
     * Fill them in before `node build.js` if you want IMDb/KP ratings from these services or the Twitch page.
     *  omdb  — omdbapi.com key (IMDb rating; without it imdbapi.dev is used when reachable)
     *  kp    — kinopoiskapiunofficial.tech key (Kinopoisk + IMDb ratings)
     *  twitch_client_id + twitch_token — Twitch Helix (the "Streams" menu item appears only when both are set)
     *  lists_url — site-lists.json published by tools/update-lists.js (daily GitHub Action); it keeps the
     *              Київстар ТБ / MEGOGO / SWEET.TV "popular" rows fresh. Empty: the lists built into this file are used.
     */
    var BUILTIN = { omdb: '', kp: '', twitch_client_id: '', twitch_token: '', lists_url: '' };
    var CSS = ":root{\n--andr-accent: #8b5cf6;\n--andr-accent-rgb: 139, 92, 246;\n--andr-accent-2: #c084fc;\n--andr-radius: 1.2em;\n--andr-glow: 0.6;\n--andr-panel: 0.7;\n--andr-poster: 1;\n--andr-gap: 1;\n--andr-speed: 1;\n--andr-bg: #0a0812;\n--andr-surface-rgb: 24, 20, 34;\n--andr-text: #ffffff;\n--andr-text-2: rgba(232, 226, 245, 0.68);\n--andr-line: rgba(255, 255, 255, 0.08);\n--andr-chip: rgba(255, 255, 255, 0.04);\n}\nbody.andr--light{\n--andr-bg: #f3f1f8;\n--andr-surface-rgb: 255, 255, 255;\n--andr-text: #17121f;\n--andr-text-2: rgba(40, 30, 60, 0.62);\n--andr-line: rgba(20, 10, 40, 0.10);\n--andr-chip: rgba(20, 10, 40, 0.04);\n}\nbody:not(.andr) .andr-logo,\nbody:not(.andr) .andr-nav,\nbody:not(.andr) .andr-avatar,\nbody:not(.andr) .andr-card-info,\nbody:not(.andr) .andr-bg{ display: none !important; }\nbody.andr{\nbackground: var(--andr-bg);\ncolor: var(--andr-text);\n}\nbody.andr .andr-bg{\nposition: fixed;\nleft: 0; top: 0; right: 0; bottom: 0;\npointer-events: none;\nz-index: 0;\nbackground-color: var(--andr-bg);\nbackground-size: cover;\nbackground-position: center;\n}\nbody.andr .andr-bg::after{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: radial-gradient(ellipse at 70% -10%, rgba(var(--andr-accent-rgb), 0.22), transparent 55%),\nlinear-gradient(180deg, rgba(0,0,0,0) 40%, var(--andr-bg) 100%);\n}\nbody.andr--light .andr-bg::after{\nbackground: radial-gradient(ellipse at 70% -10%, rgba(var(--andr-accent-rgb), 0.18), transparent 55%);\n}\nbody.andr .wrap{ position: relative; z-index: 2; }\nbody.andr .background{ display: none !important; }\nbody.andr--bg-space .andr-bg{\nbackground-image:\nradial-gradient(1px 1px at 12% 22%, rgba(255,255,255,0.9), transparent 60%),\nradial-gradient(1px 1px at 72% 12%, rgba(255,255,255,0.8), transparent 60%),\nradial-gradient(1.5px 1.5px at 40% 70%, rgba(255,255,255,0.7), transparent 60%),\nradial-gradient(1px 1px at 88% 64%, rgba(255,255,255,0.8), transparent 60%),\nradial-gradient(1px 1px at 22% 86%, rgba(255,255,255,0.6), transparent 60%),\nradial-gradient(1px 1px at 58% 38%, rgba(255,255,255,0.7), transparent 60%),\nradial-gradient(ellipse at 80% 20%, rgba(var(--andr-accent-rgb), 0.35), transparent 50%),\nradial-gradient(ellipse at 15% 80%, rgba(40, 90, 200, 0.28), transparent 55%),\nlinear-gradient(160deg, #05040b, #0d0920 60%, #05040b);\nbackground-size: 220px 220px, 300px 300px, 260px 260px, 340px 340px, 280px 280px, 200px 200px, cover, cover, cover;\n}\nbody.andr--bg-mountains .andr-bg{\nbackground-image:\nlinear-gradient(180deg, rgba(0,0,0,0) 55%, var(--andr-bg) 100%),\nurl(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='none'><path d='M0 620 L220 430 L380 560 L560 360 L760 560 L940 410 L1140 590 L1320 440 L1600 600 L1600 900 L0 900Z' fill='%23161226'/><path d='M0 720 L180 600 L360 700 L600 540 L820 700 L1060 580 L1260 720 L1440 620 L1600 700 L1600 900 L0 900Z' fill='%230e0b19'/></svg>\"),\nradial-gradient(ellipse at 60% 10%, rgba(var(--andr-accent-rgb), 0.45), transparent 60%),\nlinear-gradient(180deg, #1a1030, #0a0812 70%);\nbackground-size: cover, 100% 100%, cover, cover;\nbackground-repeat: no-repeat;\n}\nbody.andr--bg-cinema .andr-bg{\nbackground-image:\nradial-gradient(ellipse at 50% 120%, rgba(255, 140, 50, 0.25), transparent 55%),\nradial-gradient(ellipse at 50% -20%, rgba(var(--andr-accent-rgb), 0.35), transparent 55%),\nrepeating-linear-gradient(90deg, rgba(255,255,255,0.015) 0 2px, transparent 2px 6px),\nlinear-gradient(180deg, #0b0812, #120c1c 50%, #07050c);\n}\nbody.andr--bg-abstract .andr-bg{\nbackground-image:\nradial-gradient(circle at 20% 30%, rgba(var(--andr-accent-rgb), 0.45), transparent 35%),\nradial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.30), transparent 35%),\nradial-gradient(circle at 70% 80%, rgba(34, 211, 238, 0.22), transparent 35%),\nradial-gradient(circle at 30% 85%, rgba(249, 115, 22, 0.18), transparent 35%),\nlinear-gradient(135deg, #0a0812, #120b22);\n}\nbody.andr--bg-custom .andr-bg{ background-image: var(--andr-bg-image); }\nbody.andr--bg-custom .andr-bg::after{\nbackground: linear-gradient(180deg, rgba(10,8,18,0.55), var(--andr-bg) 95%);\n}\n@keyframes andr-logo-in{\n0%   { opacity: 0; transform: translateX(-0.8em) skewX(-12deg); filter: blur(6px); }\n100% { opacity: 1; transform: none; filter: blur(0); }\n}\n@keyframes andr-fade-up{\n0%   { opacity: 0; transform: translateY(1em); }\n100% { opacity: 1; transform: translateY(0); }\n}\n@keyframes andr-live{\n0%   { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }\n70%  { box-shadow: 0 0 0 0.5em rgba(239, 68, 68, 0); }\n100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }\n}\n@keyframes andr-shine{\n0%   { background-position: -200% 0; }\n100% { background-position: 200% 0; }\n}\nbody.andr--noanim *,\nbody.andr--noanim *::before,\nbody.andr--noanim *::after{\nanimation: none !important;\ntransition: none !important;\n}\nbody.andr .head{\nbackground: linear-gradient(180deg, rgba(var(--andr-surface-rgb), calc(var(--andr-panel) * 0.9)), rgba(var(--andr-surface-rgb), calc(var(--andr-panel) * 0.55)));\nborder-bottom: 1px solid var(--andr-line);\n-webkit-backdrop-filter: blur(1.4em);\nbackdrop-filter: blur(1.4em);\n}\nbody.andr .head__body{\nfont-size: 0.84em;\npadding-top: calc(0.55em * var(--andr-gap));\npadding-bottom: calc(0.55em * var(--andr-gap));\n}\nbody.andr .head__logo-icon{ display: none; }\nbody.andr .head__title{ display: none; }\nbody.andr .head__time{ display: none; }\nbody.andr .head__markers{ margin-left: 0.6em; }\nbody.andr .head .open--profile,\nbody.andr .head .open--friends{ display: none !important; }\nbody.andr .andr-logo{\ndisplay: flex;\nalign-items: center;\nflex-shrink: 0;\nmargin-right: 1.4em;\ncursor: pointer;\n}\nbody.andr .andr-logo__mark{\nwidth: 2.1em;\nheight: 2.1em;\nmargin-right: 0.55em;\nflex-shrink: 0;\nfilter: drop-shadow(0 0 calc(0.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9));\n}\nbody.andr .andr-logo--custom .andr-logo__mark,\nbody.andr .andr-logo--custom .andr-logo__text{ display: none; }\nbody.andr .andr-logo__img{\nheight: 2.2em;\nmax-width: 12em;\nobject-fit: contain;\n}\nbody.andr .andr-logo__text{\nfont-size: 1.75em;\nfont-weight: 800;\nfont-style: italic;\nletter-spacing: 0.08em;\nline-height: 1;\nbackground: linear-gradient(90deg, #fff 0%, #fff 35%, var(--andr-accent-2) 50%, #fff 65%, #fff 100%);\nbackground-size: 200% 100%;\n-webkit-background-clip: text;\nbackground-clip: text;\ncolor: transparent;\nanimation: andr-logo-in calc(1.1s * var(--andr-speed)) cubic-bezier(.2,.8,.2,1) both,\nandr-shine calc(6s * var(--andr-speed)) linear calc(1.2s * var(--andr-speed)) infinite;\n}\nbody.andr--light .andr-logo__text{\nbackground-image: linear-gradient(90deg, #17121f 0%, #17121f 35%, var(--andr-accent) 50%, #17121f 65%, #17121f 100%);\n}\nbody.andr .andr-logo__beta{\nmargin-left: 0.5em;\nfont-size: 0.72em;\npadding: 0.15em 0.5em;\nborder-radius: 0.5em;\nbackground: rgba(var(--andr-accent-rgb), 0.25);\ncolor: var(--andr-accent-2);\nborder: 1px solid rgba(var(--andr-accent-rgb), 0.45);\nalign-self: flex-start;\n}\nbody.andr .andr-nav{\ndisplay: flex;\nalign-items: center;\nmargin-right: auto;\npadding: 0.3em;\nborder-radius: 1.2em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\nmin-width: 0;\noverflow: hidden;\n}\nbody.andr .andr-nav__item{\ndisplay: flex;\nalign-items: center;\npadding: 0.55em 0.9em;\nborder-radius: 0.9em;\ncolor: var(--andr-text);\nwhite-space: nowrap;\nfont-size: 1em;\ncursor: pointer;\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed)), transform calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-nav__item svg{\nwidth: 1.25em;\nheight: 1.25em;\nmargin-right: 0.5em;\nflex-shrink: 0;\n}\nbody.andr .andr-nav__item.active{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7), inset 0 0 0 1px rgba(255,255,255,0.25);\n}\nbody.andr .andr-nav__item.focus,\nbody.andr .andr-nav__item.hover{\nbackground: rgba(255,255,255,0.12);\nbox-shadow: inset 0 0 0 2px rgba(var(--andr-accent-rgb), 0.9), 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.5);\n}\nbody.andr--light .andr-nav__item.focus,\nbody.andr--light .andr-nav__item.hover{ background: rgba(var(--andr-accent-rgb), 0.12); }\nbody.andr .andr-nav__item.active.focus{ transform: scale(1.04); }\nbody.andr .head__action{\nborder: 1px solid var(--andr-line);\nbackground: var(--andr-chip);\nmargin-left: 0.7em;\ncolor: var(--andr-text);\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed));\n}\nbody.andr .head__action.focus,\nbody.andr .head__action.hover{\nbackground: var(--andr-accent);\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .head__action.active::after{\nbackground-color: #e879f9;\nborder-color: var(--andr-bg);\n}\nbody.andr .andr-avatar{\nwidth: auto;\npadding: 0.25em 0.6em 0.25em 0.25em;\nborder-radius: 2em;\n}\nbody.andr .andr-avatar__img{\nwidth: 2.25em;\nheight: 2.25em;\nborder-radius: 100%;\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)) center/cover;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nfont-weight: 700;\ncolor: #fff;\nflex-shrink: 0;\noverflow: hidden;\n}\nbody.andr .andr-avatar__img img{ width: 100%; height: 100%; object-fit: cover; }\nbody.andr .andr-avatar__chev{\nwidth: 0.9em;\nheight: 0.9em;\nmargin-left: 0.4em;\nopacity: 0.8;\n}\nbody.andr .wrap__left{\nbackground: rgba(var(--andr-surface-rgb), calc(var(--andr-panel) + 0.15));\n-webkit-backdrop-filter: blur(1.4em);\nbackdrop-filter: blur(1.4em);\nborder-right: 1px solid var(--andr-line);\n}\nbody.andr .menu__item{\nborder-radius: 0.9em;\ntransition: background-color calc(0.2s * var(--andr-speed));\n}\nbody.andr .menu__item.focus,\nbody.andr .menu__item.hover,\nbody.andr .menu__item.traverse{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .menu__item.focus .menu__ico,\nbody.andr .menu__item.hover .menu__ico{ filter: none; }\nbody.andr .items-line{ padding-bottom: calc(2.6em * var(--andr-gap)); }\nbody.andr .items-line__title{\nposition: relative;\npadding-left: 0.75em;\nfont-weight: 600;\ncolor: var(--andr-text);\n}\nbody.andr .items-line__title::before{\ncontent: \"\";\nposition: absolute;\nleft: 0;\ntop: 0.12em;\nbottom: 0.12em;\nwidth: 0.2em;\nborder-radius: 0.2em;\nbackground: linear-gradient(180deg, var(--andr-accent-2), var(--andr-accent));\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .items-line__title .full-person{ margin-left: -0.75em; }\nbody.andr .items-line__title:has(.full-person)::before{ display: none; }\nbody.andr .items-line__more{\nborder-radius: 1em;\nbackground: transparent;\ncolor: var(--andr-text-2);\nborder: 1px solid transparent;\n}\nbody.andr .items-line__more::after{ content: \" \\203A\"; }\nbody.andr .items-line__more.focus,\nbody.andr .items-line__more.hover{\nbackground: var(--andr-accent);\ncolor: #fff;\nbox-shadow: 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7);\n}\nbody.andr .items-line .mapping--line .card:not(.card--collection):not(.card--wide){\nwidth: calc(12.75em * var(--andr-poster));\n}\nbody.andr .card__img,\nbody.andr .card__view{\nborder-radius: var(--andr-radius);\n}\nbody.andr .card__view{\ntransition: transform calc(0.25s * var(--andr-speed)) cubic-bezier(.2,.8,.2,1), box-shadow calc(0.25s * var(--andr-speed));\nbox-shadow: 0 0.6em 1.4em rgba(0,0,0,0.35);\n}\nbody.andr .card__view::before{\ncontent: \"\";\nposition: absolute;\nleft: 0; right: 0; bottom: 0;\nheight: 45%;\nborder-radius: 0 0 var(--andr-radius) var(--andr-radius);\nbackground: linear-gradient(180deg, transparent, rgba(0,0,0,0.75));\nopacity: 0;\ntransition: opacity calc(0.25s * var(--andr-speed));\nz-index: 1;\npointer-events: none;\n}\nbody.andr .card.focus .card__view::before,\nbody.andr .card.hover .card__view::before{ opacity: 1; }\nbody.andr .card.focus .card__view::after,\nbody.andr .card.hover .card__view::after{\nborder-color: var(--andr-accent);\nborder-width: 0.22em;\nborder-radius: calc(var(--andr-radius) + 0.4em);\nbox-shadow: 0 0 calc(1.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.75);\n}\nbody.andr .card.focus .card__view,\nbody.andr .card.hover .card__view{ transform: translateY(-0.25em); }\nbody.andr .card.focus .card__title{ color: var(--andr-accent-2); }\nbody.andr--light .card.focus .card__title{ color: var(--andr-accent); }\nbody.andr .card__title{ color: var(--andr-text); }\nbody.andr .card__age{ color: var(--andr-text-2); }\nbody.andr .card__vote{\nbackground: rgba(10, 8, 18, 0.72);\n-webkit-backdrop-filter: blur(0.5em);\nbackdrop-filter: blur(0.5em);\nborder: 1px solid rgba(255,255,255,0.12);\ncolor: #fff;\nfont-weight: 600;\nz-index: 2;\n}\nbody.andr .card__vote::before{\ncontent: \"\\2605\";\ncolor: #fbbf24;\nmargin-right: 0.25em;\n}\nbody.andr .card__quality{\nbackground: rgba(10, 8, 18, 0.72);\nborder: 1px solid rgba(var(--andr-accent-rgb), 0.8);\ncolor: #fff;\nfont-weight: 700;\nborder-radius: 0.5em;\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\nz-index: 2;\n}\nbody.andr .andr-card-info{\nposition: absolute;\nleft: 0.7em; right: 4.6em; bottom: 0.75em;\nz-index: 2;\nfont-size: 0.85em;\nline-height: 1.3;\ncolor: #fff;\nopacity: 0;\ntransform: translateY(0.5em);\ntransition: opacity calc(0.25s * var(--andr-speed)), transform calc(0.25s * var(--andr-speed));\npointer-events: none;\n}\nbody.andr .andr-card-info__genre{\ncolor: rgba(255,255,255,0.8);\nwhite-space: nowrap;\noverflow: hidden;\ntext-overflow: ellipsis;\n}\nbody.andr .card.focus .andr-card-info,\nbody.andr .card.hover .andr-card-info{ opacity: 1; transform: translateY(0); }\nbody.andr--cards-minimal .items-line .card .card__title,\nbody.andr--cards-minimal .items-line .card .card__age{ display: none; }\nbody.andr--cards-minimal .card__view{ box-shadow: none; }\nbody.andr--cards-minimal .card.focus .card__view::after,\nbody.andr--cards-minimal .card.hover .card__view::after{ box-shadow: none; border-width: 0.15em; }\nbody.andr--cards-classic .card__view::before,\nbody.andr--cards-classic .andr-card-info{ display: none; }\nbody.andr--cards-classic .card.focus .card__view::after,\nbody.andr--cards-classic .card.hover .card__view::after{ border-color: #fff; box-shadow: none; }\nbody.andr--cards-classic .card.focus .card__view{ transform: none; }\nbody.andr .selectbox__content,\nbody.andr .modal__content,\nbody.andr .settings__content,\nbody.andr .settings-input__content{\nbackground-color: rgba(var(--andr-surface-rgb), calc(var(--andr-panel) + 0.25));\n-webkit-backdrop-filter: blur(1.6em);\nbackdrop-filter: blur(1.6em);\nborder: 1px solid var(--andr-line);\n}\nbody.andr .selectbox-item.focus,\nbody.andr .settings-folder.focus,\nbody.andr .settings-param.focus{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)) !important;\ncolor: #fff !important;\n}\nbody.andr .selectbox-item.focus .settings-folder__icon,\nbody.andr .settings-folder.focus .settings-folder__icon,\nbody.andr .selectbox-item.focus .selectbox-item__checkbox{ filter: none !important; }\nbody.andr .full-start__button.focus,\nbody.andr .full-start-new__button.focus,\nbody.andr .simple-button.focus{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7);\n}\nbody.andr--light .settings__content,\nbody.andr--light .selectbox__content,\nbody.andr--light .modal__content{ color: var(--andr-text); }\nbody.andr .andr-btn{\ndisplay: inline-flex;\nalign-items: center;\njustify-content: center;\npadding: 0.75em 1.4em;\nborder-radius: 1em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\ncolor: var(--andr-text);\nfont-size: 1.05em;\nwhite-space: nowrap;\ncursor: pointer;\nmargin-right: 0.9em;\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed)), transform calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-btn svg{ width: 1.3em; height: 1.3em; margin-right: 0.6em; flex-shrink: 0; }\nbody.andr .andr-btn--icon svg{ margin-right: 0; }\nbody.andr .andr-btn--primary{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\nborder-color: rgba(255,255,255,0.2);\ncolor: #fff;\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\nmin-width: 9em;\n}\nbody.andr .andr-btn.focus,\nbody.andr .andr-btn.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\ntransform: scale(1.04);\nbox-shadow: 0 0 0 2px rgba(255,255,255,0.85), 0 0 calc(1.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.85);\n}\nbody.andr .andr-btn.is-active{\nborder-color: rgba(var(--andr-accent-rgb), 0.9);\nbackground: rgba(var(--andr-accent-rgb), 0.22);\n}\nbody.andr .andr-hero{\nposition: relative;\nmargin: 0 1.5em calc(1.6em * var(--andr-gap));\nheight: 29em;\nborder-radius: calc(var(--andr-radius) + 0.6em);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), 0.6);\nborder: 1px solid var(--andr-line);\nanimation: andr-fade-up calc(0.6s * var(--andr-speed)) ease both;\n}\nbody.andr .andr-hero__bg{\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground-size: cover;\nbackground-position: center top;\nopacity: 0;\ntransform: scale(1.04);\ntransition: opacity calc(0.8s * var(--andr-speed)) ease, transform calc(6s * var(--andr-speed)) ease;\n}\nbody.andr .andr-hero__bg.loaded{ opacity: 1; transform: scale(1); }\nbody.andr .andr-hero::after{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: linear-gradient(90deg, rgba(10,8,18,0.96) 0%, rgba(10,8,18,0.82) 30%, rgba(10,8,18,0.15) 62%, rgba(10,8,18,0) 100%),\nlinear-gradient(0deg, rgba(10,8,18,0.85) 0%, rgba(10,8,18,0) 40%);\npointer-events: none;\n}\nbody.andr .andr-hero__body{\nposition: absolute;\nleft: 3.4em;\ntop: 2.4em;\nbottom: 2.2em;\nwidth: 46%;\nz-index: 2;\ndisplay: flex;\nflex-direction: column;\njustify-content: center;\ncolor: #fff;\n}\nbody.andr .andr-hero__logo{\nmax-width: 85%;\nmax-height: 6.5em;\nobject-fit: contain;\nobject-position: left center;\nmargin-bottom: 1em;\nfilter: drop-shadow(0 0.2em 1em rgba(0,0,0,0.6));\nalign-self: flex-start;\n}\nbody.andr .andr-hero__title{\nfont-size: 3.1em;\nfont-weight: 800;\nline-height: 1.05;\nmargin-bottom: 0.35em;\nletter-spacing: 0.01em;\ntext-shadow: 0 0.1em 0.6em rgba(0,0,0,0.5);\n}\nbody.andr .andr-hero__meta{\ndisplay: flex;\nflex-wrap: wrap;\nalign-items: center;\nmargin-bottom: 1.1em;\n}\nbody.andr .andr-tag{\ndisplay: inline-flex;\nalign-items: center;\npadding: 0.3em 0.65em;\nmargin: 0 0.5em 0.5em 0;\nborder-radius: 0.55em;\nborder: 1px solid rgba(255,255,255,0.16);\nbackground: rgba(255,255,255,0.06);\nfont-size: 0.95em;\nwhite-space: nowrap;\n}\nbody.andr .andr-tag--accent{\nborder-color: var(--andr-accent);\ncolor: #fff;\nbackground: rgba(var(--andr-accent-rgb), 0.25);\nfont-weight: 700;\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-tag--star::before{ content: \"\\2605\"; color: #fbbf24; margin-right: 0.35em; }\nbody.andr .andr-tag__tmdb{\nbackground: #01b4e4;\ncolor: #04141c;\nfont-weight: 800;\nfont-size: 0.75em;\npadding: 0.05em 0.35em;\nborder-radius: 0.25em;\nmargin-right: 0.45em;\n}\nbody.andr .andr-hero__descr{\nfont-size: 1.15em;\nline-height: 1.45;\ncolor: rgba(255,255,255,0.86);\nmargin-bottom: 1.4em;\ndisplay: -webkit-box;\n-webkit-line-clamp: 3;\n-webkit-box-orient: vertical;\noverflow: hidden;\n}\nbody.andr .andr-hero__buttons{ display: flex; flex-wrap: wrap; }\nbody.andr .andr-hero__arrow{\nposition: absolute;\ntop: 50%;\nz-index: 3;\nwidth: 3em;\nheight: 3em;\nmargin-top: -1.5em;\nborder-radius: 100%;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\ncolor: #fff;\nbackground: rgba(10,8,18,0.35);\nborder: 1px solid rgba(255,255,255,0.12);\ncursor: pointer;\n}\nbody.andr .andr-hero__arrow svg{ width: 1.3em; height: 1.3em; }\nbody.andr .andr-hero__arrow--prev{ left: 0.6em; }\nbody.andr .andr-hero__arrow--next{ right: 0.6em; }\nbody.andr .andr-hero__arrow.focus,\nbody.andr .andr-hero__arrow.hover{\nbackground: var(--andr-accent);\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-hero__dots{\nposition: absolute;\nleft: 50%;\nbottom: 1.1em;\ntransform: translateX(-50%);\ndisplay: flex;\nz-index: 3;\n}\nbody.andr .andr-hero__dot{\nwidth: 0.55em;\nheight: 0.55em;\nborder-radius: 1em;\nmargin: 0 0.25em;\nbackground: rgba(255,255,255,0.35);\ncursor: pointer;\ntransition: width calc(0.3s * var(--andr-speed)), background-color calc(0.3s * var(--andr-speed));\n}\nbody.andr .andr-hero__dot.active{\nwidth: 1.6em;\nbackground: var(--andr-accent-2);\nbox-shadow: 0 0 calc(0.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-hero--loading .andr-hero__body{ opacity: 0; }\nbody.andr .andr-chips{ padding: 0 1.5em calc(1.8em * var(--andr-gap)); }\nbody.andr .andr-chips .scroll__body{ display: flex; }\nbody.andr .andr-chip{\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nflex-shrink: 0;\nmin-width: 11.5em;\npadding: 0.9em 1.4em;\nmargin-right: 0.9em;\nborder-radius: 1.1em;\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\ncolor: var(--andr-text);\nfont-size: 1.1em;\nwhite-space: nowrap;\ncursor: pointer;\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed)), transform calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-chip svg{ width: 1.35em; height: 1.35em; margin-right: 0.65em; flex-shrink: 0; }\nbody.andr .andr-chip.active{\nbackground: linear-gradient(135deg, rgba(var(--andr-accent-rgb), 0.75), rgba(var(--andr-accent-rgb), 0.45));\nborder-color: var(--andr-accent-2);\ncolor: #fff;\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-chip.focus,\nbody.andr .andr-chip.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\ntransform: translateY(-0.15em);\nbox-shadow: 0 0 0 2px rgba(255,255,255,0.8), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-row{ padding-bottom: calc(2.6em * var(--andr-gap)); }\nbody.andr .andr-row .scroll__body{ display: flex; padding: 0.6em 0; }\nbody.andr .andr-row__head{\ndisplay: flex;\nalign-items: center;\npadding: 0 1.5em;\nmargin-bottom: 1.1em;\n}\nbody.andr .andr-row__title{\nfont-size: 1.6em;\nfont-weight: 600;\ndisplay: flex;\nalign-items: center;\nmargin-right: auto;\n}\nbody.andr .andr-row__badge{\ndisplay: inline-flex;\nalign-items: center;\nfont-size: 0.6em;\nmargin-left: 0.8em;\npadding: 0.25em 0.6em;\nborder-radius: 0.5em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\ncolor: var(--andr-text-2);\nfont-weight: 400;\n}\nbody.andr .andr-brand{\ndisplay: inline-flex;\nalign-items: center;\njustify-content: center;\nheight: 1.7em;\npadding: 0 0.6em;\nmargin-right: 0.6em;\nborder-radius: 0.45em;\nfont-weight: 900;\nfont-size: 0.75em;\nletter-spacing: 0.03em;\ncolor: #fff;\nwhite-space: nowrap;\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(0,0,0,0.35);\n}\nbody.andr .andr-status-card{\nflex-shrink: 0;\nwidth: 30em;\nmin-height: 9em;\npadding: 1.4em 1.6em;\nmargin-right: 1em;\nborder-radius: var(--andr-radius);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px dashed rgba(var(--andr-accent-rgb), 0.55);\ncolor: var(--andr-text);\ncursor: pointer;\n}\nbody.andr .andr-status-card__title{ font-size: 1.25em; font-weight: 600; margin-bottom: 0.5em; }\nbody.andr .andr-status-card__text{ color: var(--andr-text-2); line-height: 1.4; }\nbody.andr .andr-status-card.focus,\nbody.andr .andr-status-card.hover{\nborder-style: solid;\nborder-color: var(--andr-accent);\nbox-shadow: 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .andr-live{\nflex-shrink: 0;\nwidth: 24em;\nmargin-right: 1.1em;\ncursor: pointer;\n}\nbody.andr .andr-live__view{\nposition: relative;\npadding-bottom: 56.25%;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: #1b1528;\ntransition: transform calc(0.25s * var(--andr-speed)), box-shadow calc(0.25s * var(--andr-speed));\n}\nbody.andr .andr-live__view img{\nposition: absolute;\nleft: 0; top: 0;\nwidth: 100%; height: 100%;\nobject-fit: cover;\n}\nbody.andr .andr-live__badge{\nposition: absolute;\nleft: 0.7em; top: 0.7em;\npadding: 0.2em 0.55em;\nborder-radius: 0.4em;\nbackground: #ef4444;\ncolor: #fff;\nfont-weight: 800;\nfont-size: 0.85em;\nletter-spacing: 0.05em;\nanimation: andr-live 2s infinite;\n}\nbody.andr .andr-live__viewers{\nposition: absolute;\nleft: 0.7em; bottom: 0.7em;\npadding: 0.2em 0.55em;\nborder-radius: 0.4em;\nbackground: rgba(0,0,0,0.7);\ncolor: #fff;\nfont-size: 0.85em;\n}\nbody.andr .andr-live__info{ display: flex; margin-top: 0.8em; }\nbody.andr .andr-live__avatar{\nwidth: 2.6em;\nheight: 2.6em;\nborder-radius: 100%;\nmargin-right: 0.7em;\nflex-shrink: 0;\nbackground: #2a2140;\nobject-fit: cover;\nborder: 2px solid #9146ff;\n}\nbody.andr .andr-live__text{ min-width: 0; }\nbody.andr .andr-live__title{ font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\nbody.andr .andr-live__channel,\nbody.andr .andr-live__game{ color: var(--andr-text-2); font-size: 0.9em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\nbody.andr .andr-live.focus .andr-live__view,\nbody.andr .andr-live.hover .andr-live__view{\ntransform: translateY(-0.25em);\nbox-shadow: 0 0 0 0.2em #9146ff, 0 0 calc(1.8em * var(--andr-glow)) rgba(145, 70, 255, 0.75);\n}\nbody.andr .andr-page{\npadding: 1.5em 1.5em 3em;\ncolor: var(--andr-text);\nanimation: andr-fade-up calc(0.4s * var(--andr-speed)) ease both;\n}\nbody.andr .andr-page__layout{ display: flex; align-items: flex-start; }\nbody.andr .andr-side{\nwidth: 17em;\nflex-shrink: 0;\nmargin-right: 1.6em;\npadding: 0.8em;\nborder-radius: calc(var(--andr-radius) + 0.4em);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\n-webkit-backdrop-filter: blur(1.2em);\nbackdrop-filter: blur(1.2em);\n}\nbody.andr .andr-side__item{\ndisplay: flex;\nalign-items: center;\npadding: 0.85em 1em;\nborder-radius: 0.9em;\nfont-size: 1.05em;\nmargin-bottom: 0.2em;\ncursor: pointer;\ncolor: var(--andr-text);\n}\nbody.andr .andr-side__item svg{ width: 1.3em; height: 1.3em; margin-right: 0.8em; flex-shrink: 0; opacity: 0.9; }\nbody.andr .andr-side__count{ margin-left: auto; font-size: 0.85em; color: var(--andr-text-2); }\nbody.andr .andr-side__item.active{\nbackground: rgba(var(--andr-accent-rgb), 0.22);\nbox-shadow: inset 0.2em 0 0 var(--andr-accent);\n}\nbody.andr .andr-side__item.focus,\nbody.andr .andr-side__item.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .andr-side__item.focus .andr-side__count,\nbody.andr .andr-side__item.hover .andr-side__count{ color: #fff; }\nbody.andr .andr-main{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-panel{\npadding: 1.6em;\nmargin-bottom: 1.4em;\nborder-radius: calc(var(--andr-radius) + 0.4em);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\n}\nbody.andr .andr-panel__title{ font-size: 1.45em; font-weight: 700; margin-bottom: 1em; display: flex; align-items: center; }\nbody.andr .andr-panel__title::before{\ncontent: \"\";\nwidth: 0.2em; height: 1em;\nmargin-right: 0.6em;\nborder-radius: 0.2em;\nbackground: var(--andr-accent);\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-panel__text{ color: var(--andr-text-2); line-height: 1.5; margin-bottom: 1em; }\nbody.andr .andr-profile-head{\ndisplay: flex;\nalign-items: center;\npadding: 2em;\nmargin-bottom: 1.4em;\nborder-radius: calc(var(--andr-radius) + 0.6em);\nbackground: linear-gradient(120deg, rgba(var(--andr-accent-rgb), 0.35), rgba(var(--andr-surface-rgb), var(--andr-panel)) 55%);\nborder: 1px solid var(--andr-line);\nposition: relative;\noverflow: hidden;\n}\nbody.andr .andr-profile-head__avatar{\nwidth: 9em;\nheight: 9em;\nborder-radius: 100%;\nflex-shrink: 0;\nmargin-right: 2em;\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nfont-size: 1em;\ncolor: #fff;\noverflow: hidden;\nbox-shadow: 0 0 0 0.3em rgba(255,255,255,0.12), 0 0 calc(2.5em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7);\n}\nbody.andr .andr-profile-head__avatar span{ font-size: 3.6em; font-weight: 800; }\nbody.andr .andr-profile-head__avatar img{ width: 100%; height: 100%; object-fit: cover; }\nbody.andr .andr-profile-head__info{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-profile-head__name{ font-size: 2.4em; font-weight: 800; line-height: 1.1; }\nbody.andr .andr-profile-head__nick{ color: var(--andr-text-2); font-size: 1.15em; margin: 0.35em 0 0.7em; }\nbody.andr .andr-profile-head__row{ display: flex; flex-wrap: wrap; align-items: center; margin-bottom: 1em; }\nbody.andr .andr-status{ display: inline-flex; align-items: center; margin-right: 1em; }\nbody.andr .andr-status::before{\ncontent: \"\";\nwidth: 0.65em; height: 0.65em;\nborder-radius: 100%;\nmargin-right: 0.45em;\nbackground: #9ca3af;\n}\nbody.andr .andr-status--online::before{ background: #22c55e; box-shadow: 0 0 0.6em #22c55e; }\nbody.andr .andr-stats{ display: flex; flex-wrap: wrap; margin: 0 -0.5em 1.4em; }\nbody.andr .andr-stat{\nflex: 1 1 10em;\nmargin: 0 0.5em 1em;\npadding: 1.2em 1.4em;\nborder-radius: var(--andr-radius);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\ncursor: pointer;\n}\nbody.andr .andr-stat__value{ font-size: 2em; font-weight: 800; }\nbody.andr .andr-stat__label{ color: var(--andr-text-2); margin-top: 0.2em; }\nbody.andr .andr-stat.focus,\nbody.andr .andr-stat.hover{\nborder-color: var(--andr-accent);\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-grid{ display: flex; flex-wrap: wrap; margin: 0 -0.6em; }\nbody.andr .andr-grid .card{\nwidth: calc(11em * var(--andr-poster));\nmargin: 0 0.6em 1.4em;\n}\nbody.andr .andr-progress{\nposition: absolute;\nleft: 0.6em; right: 0.6em; bottom: 0.6em;\nheight: 0.3em;\nborder-radius: 1em;\nbackground: rgba(255,255,255,0.25);\nz-index: 3;\noverflow: hidden;\n}\nbody.andr .andr-progress > div{\nheight: 100%;\nbackground: linear-gradient(90deg, var(--andr-accent), var(--andr-accent-2));\nbox-shadow: 0 0 0.6em rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-empty{\npadding: 2em;\ntext-align: center;\ncolor: var(--andr-text-2);\nborder-radius: var(--andr-radius);\nborder: 1px dashed var(--andr-line);\nmargin-bottom: 1.4em;\n}\nbody.andr .andr-buttons{ display: flex; flex-wrap: wrap; }\nbody.andr .andr-buttons .andr-btn{ margin-bottom: 0.8em; }\nbody.andr .andr-opt{\ndisplay: flex;\nalign-items: center;\nflex-wrap: wrap;\npadding: 0.9em 0;\nborder-bottom: 1px solid var(--andr-line);\n}\nbody.andr .andr-opt:last-child{ border-bottom: 0; }\nbody.andr .andr-opt__name{ width: 13em; flex-shrink: 0; font-size: 1.05em; }\nbody.andr .andr-opt__values{ display: flex; flex-wrap: wrap; align-items: center; flex-grow: 1; }\nbody.andr .andr-opt__values .andr-btn{ margin: 0.25em 0.6em 0.25em 0; padding: 0.55em 1em; font-size: 0.95em; }\nbody.andr .andr-opt__value{ min-width: 4em; text-align: center; font-weight: 700; margin-right: 0.6em; }\nbody.andr .andr-swatch{\nwidth: 1.1em;\nheight: 1.1em;\nborder-radius: 100%;\nmargin-right: 0.5em;\nflex-shrink: 0;\nbox-shadow: 0 0 0 2px rgba(255,255,255,0.25);\n}\nbody.andr .andr-layout-item{\ndisplay: flex;\nalign-items: center;\npadding: 0.55em 0.8em;\nmargin-bottom: 0.5em;\nborder-radius: 0.9em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\n}\nbody.andr .andr-layout-item--off{ opacity: 0.45; }\nbody.andr .andr-layout-item__name{ flex-grow: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-layout-item .andr-btn{ margin: 0 0 0 0.5em; padding: 0.45em 0.8em; }\nbody.andr .andr-live-grid{ display: flex; flex-wrap: wrap; margin: 0 -0.55em; }\nbody.andr .andr-live-grid .andr-live{ margin: 0 0.55em 1.6em; width: calc(33.33% - 1.1em); }\nbody.andr--density-compact{ --andr-gap: 0.7; }\nbody.andr--density-comfortable{ --andr-gap: 1.3; }\nbody.andr--light .head__action svg,\nbody.andr--light .andr-nav__item svg{ color: var(--andr-text); }\nbody.andr--light .menu__text,\nbody.andr--light .menu__ico{ color: var(--andr-text); }\nbody.andr--light .andr-hero__body{ color: #fff; }\nbody.andr .andr-hero .andr-btn:not(.andr-btn--primary):not(.focus):not(.hover){\ncolor: #fff;\nbackground: rgba(255,255,255,0.08);\nborder-color: rgba(255,255,255,0.16);\n}\nbody.andr--light .andr-bg::after{\nbackground: linear-gradient(180deg, rgba(243,241,248,0.80), rgba(243,241,248,0.93));\n}\nbody.andr--light .items-line__title,\nbody.andr--light .andr-row__title{ color: var(--andr-text); }\nbody.andr--light .card__vote{ color: #fff; }\nbody.andr .head .head__markers,\nbody.andr .head .full--screen{ display: none !important; }\nbody.andr.andr--home .head__backward{ display: none !important; }\nbody.andr:not(.andr--nav-side) .head__menu-icon,\nbody.andr:not(.andr--nav-side) .wrap__left,\nbody.andr:not(.andr--nav-side) .menu{ display: none !important; }\nbody.andr:not(.andr--nav-side) .wrap__content{ margin-left: 0 !important; padding-left: 0 !important; }\nbody.andr .head__action{ border-radius: 100%; }\nbody.andr .head__action.andr-avatar{ border-radius: 2em; }\nbody.andr .andr-logo__mark{ cursor: pointer; }\nbody.andr .andr-hero{\nmargin: 0 0 calc(1.4em * var(--andr-gap));\nheight: 31em;\nborder-radius: 0;\nborder: 0;\nbackground: transparent;\n}\nbody.andr .andr-hero__bg{\nleft: 30%;\nbackground-position: center 20%;\n-webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 38%), linear-gradient(0deg, transparent 0%, #000 32%);\n-webkit-mask-composite: source-in;\nmask-image: linear-gradient(90deg, transparent 0%, #000 38%), linear-gradient(0deg, transparent 0%, #000 32%);\nmask-composite: intersect;\n}\nbody.andr .andr-hero::after{\nbackground: linear-gradient(90deg, rgba(10,8,18,0.45) 0%, rgba(10,8,18,0.25) 35%, rgba(10,8,18,0) 55%);\n}\nbody.andr .andr-hero__body{ left: 5.2em; width: 46%; max-width: 44em; top: 1.5em; bottom: 3.2em; }\nbody.andr .andr-hero__buttons{ flex-wrap: nowrap; }\nbody.andr .andr-hero__logo{ max-height: 7.5em; max-width: 90%; }\nbody.andr .andr-hero__descr{ font-size: 1.1em; color: rgba(255,255,255,0.78); }\nbody.andr .andr-hero__arrow{ width: 3.2em; height: 3.2em; margin-top: -1.6em; background: rgba(var(--andr-surface-rgb), 0.55); }\nbody.andr .andr-hero__arrow--prev{ left: 1.2em; }\nbody.andr .andr-hero__arrow--next{ right: 1.2em; }\nbody.andr .andr-hero__dots{ bottom: 0.8em; }\nbody.andr .andr-tag{ border-radius: 0.5em; background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.14); }\nbody.andr .andr-tag--accent{ background: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)); border-color: transparent; }\nbody.andr .andr-tag--src{ border-color: rgba(1,180,228,0.45); }\nbody.andr .andr-hero__buttons .andr-btn{ padding: 0.85em 1.6em; border-radius: 0.9em; }\nbody.andr .andr-hero__buttons .andr-btn--primary{ min-width: 10.5em; }\nbody.andr .andr-chips{ padding: 0 0 calc(2em * var(--andr-gap)); }\nbody.andr .andr-chips .scroll{ width: 100%; }\nbody.andr .andr-chips .scroll__content{ width: 100% !important; box-sizing: border-box; }\nbody.andr .andr-chips .scroll__body{ width: 100% !important; box-sizing: border-box; }\nbody.andr .andr-chips .andr-chip span{ overflow: hidden; text-overflow: ellipsis; }\nbody.andr .andr-chips .andr-chip{ flex: 1 1 0; min-width: 0; margin-right: 1em; padding: 1em 0.3em; border-radius: 1em; font-size: 0.95em; }\nbody.andr .andr-chips .andr-chip svg{ margin-right: 0.5em; }\nbody.andr .andr-chips .andr-chip:last-child{ margin-right: 0; }\nbody.andr .andr-row__title > span:first-child:not(.andr-brand){ position: relative; padding-left: 0.75em; }\nbody.andr .andr-row__title > span:first-child:not(.andr-brand)::before{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0.12em; bottom: 0.12em;\nwidth: 0.2em;\nborder-radius: 0.2em;\nbackground: linear-gradient(180deg, var(--andr-accent-2), var(--andr-accent));\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-wide{\nposition: relative;\nflex-shrink: 0;\nwidth: calc((100vw - 3em - 5em) / 6);\nmin-width: 13em;\npadding-bottom: 0;\nheight: calc((100vw - 8em) / 6 * 0.58);\nmin-height: 7.5em;\nmargin-right: 1em;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), 0.9);\nborder: 1px solid var(--andr-line);\ncursor: pointer;\ntransition: transform calc(0.25s * var(--andr-speed)), box-shadow calc(0.25s * var(--andr-speed));\n}\nbody.andr .andr-wide__img{ position: absolute; left: 0; top: 0; right: 0; bottom: 0; background-size: cover; background-position: center; }\nbody.andr .andr-wide__shade{ position: absolute; left: 0; right: 0; bottom: 0; height: 65%; background: linear-gradient(0deg, rgba(8,6,14,0.92), rgba(8,6,14,0)); }\nbody.andr .andr-wide__title{ position: absolute; left: 0.8em; right: 0.8em; bottom: 0.7em; font-weight: 700; font-size: 1.05em; line-height: 1.2; color: #fff; text-shadow: 0 0.1em 0.4em rgba(0,0,0,0.8); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-wide__logo{ position: absolute; left: 0.8em; bottom: 0.7em; max-width: 62%; max-height: 42%; object-fit: contain; object-position: left bottom; filter: drop-shadow(0 0.1em 0.5em rgba(0,0,0,0.8)); }\nbody.andr .andr-wide__q{ position: absolute; top: 0.55em; right: 0.55em; padding: 0.15em 0.5em; border-radius: 0.4em; font-size: 0.8em; font-weight: 800; color: #fff; background: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)); box-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7); }\nbody.andr .andr-wide__vote{ position: absolute; right: 0.6em; bottom: 0.6em; font-size: 0.85em; font-weight: 700; color: #fff; padding: 0.1em 0.45em; border-radius: 0.4em; background: rgba(0,0,0,0.55); }\nbody.andr .andr-wide__vote::before{ content: \"\\2605\"; color: #fbbf24; margin-right: 0.25em; }\nbody.andr .andr-wide.focus,\nbody.andr .andr-wide.hover{\ntransform: translateY(-0.2em) scale(1.03);\nborder-color: var(--andr-accent-2);\nbox-shadow: 0 0 0 2px var(--andr-accent-2), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-cont{\nposition: relative;\nflex-shrink: 0;\nwidth: calc((100vw - 3em - 2em) / 3);\nmin-width: 19em;\nheight: 7.6em;\nmargin-right: 1em;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), 0.95);\nborder: 1px solid var(--andr-line);\ncursor: pointer;\ntransition: transform calc(0.25s * var(--andr-speed)), box-shadow calc(0.25s * var(--andr-speed));\n}\nbody.andr .andr-cont__img{\nposition: absolute; top: 0; right: 0; bottom: 0; width: 58%;\nbackground-size: cover; background-position: center;\n}\nbody.andr .andr-cont__img::after{\ncontent: \"\"; position: absolute; left: 0; top: 0; right: 0; bottom: 0;\nbackground: linear-gradient(90deg, rgba(var(--andr-surface-rgb), 1) 0%, rgba(var(--andr-surface-rgb), 0.55) 45%, rgba(var(--andr-surface-rgb), 0.05) 100%);\n}\nbody.andr .andr-cont__body{ position: absolute; left: 1em; top: 0; bottom: 0.6em; right: 1em; display: flex; align-items: center; z-index: 1; }\nbody.andr .andr-cont__play{\nwidth: 3em; height: 3em; flex-shrink: 0; margin-right: 0.9em; border-radius: 100%;\ndisplay: flex; align-items: center; justify-content: center; color: #fff;\nbackground: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.25);\n}\nbody.andr .andr-cont__play svg{ width: 1.1em; height: 1.1em; margin-left: 0.15em; }\nbody.andr .andr-cont__text{ min-width: 0; }\nbody.andr .andr-cont__title{ font-size: 1.15em; font-weight: 700; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-cont__sub{ margin-top: 0.3em; color: var(--andr-text-2); font-size: 0.95em; }\nbody.andr .andr-cont__time{ position: absolute; right: 0.9em; bottom: 0.85em; z-index: 1; font-size: 0.85em; color: rgba(255,255,255,0.85); }\nbody.andr .andr-cont__bar{ position: absolute; left: 0; right: 0; bottom: 0; height: 0.3em; background: rgba(255,255,255,0.12); z-index: 1; }\nbody.andr .andr-cont__bar div{ height: 100%; background: linear-gradient(90deg, var(--andr-accent), var(--andr-accent-2)); box-shadow: 0 0 calc(0.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9); }\nbody.andr .andr-cont.focus,\nbody.andr .andr-cont.hover{\ntransform: translateY(-0.2em);\nborder-color: var(--andr-accent-2);\nbox-shadow: 0 0 0 2px var(--andr-accent-2), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-cont.focus .andr-cont__play,\nbody.andr .andr-cont.hover .andr-cont__play{ background: var(--andr-accent); border-color: transparent; box-shadow: 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9); }\nbody.andr .andr-group{\ndisplay: flex;\nalign-items: center;\npadding: 0.4em 1.5em 1.4em;\nfont-size: 0.95em;\nfont-weight: 700;\nletter-spacing: 0.14em;\ntext-transform: uppercase;\ncolor: var(--andr-text-2);\n}\nbody.andr .andr-group span{ flex-shrink: 0; margin-right: 1em; }\nbody.andr .andr-group::after{\ncontent: \"\";\nflex: 1 1 auto;\nheight: 1px;\nbackground: linear-gradient(90deg, rgba(var(--andr-accent-rgb), 0.6), rgba(var(--andr-accent-rgb), 0));\n}\nbody.andr .andr-line--brand .items-line__title{ padding-left: 0; display: flex; align-items: center; }\nbody.andr .andr-line--brand .items-line__title::before{ display: none; }\nbody.andr .andr-brand{\nheight: 2em;\npadding: 0 0.85em;\nmargin-right: 0.75em;\nborder-radius: 0.6em;\nfont-size: 0.8em;\nbox-shadow: 0 0.3em 1em rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.18);\n}\nbody.andr .andr-row__badge{\nfont-size: 0.55em;\npadding: 0.3em 0.75em;\nborder-radius: 2em;\nbackground: rgba(var(--andr-accent-rgb), 0.12);\nborder-color: rgba(var(--andr-accent-rgb), 0.35);\ncolor: var(--andr-text-2);\nletter-spacing: 0.02em;\n}\nbody.andr .card__title{\nfont-weight: 600;\ndisplay: -webkit-box;\n-webkit-line-clamp: 1;\n-webkit-box-orient: vertical;\noverflow: hidden;\n}\nbody.andr .card__age{ font-size: 0.9em; opacity: 0.85; }\nbody.andr .card__img{ background-color: rgba(var(--andr-surface-rgb), 0.9); }\nbody.andr .card__view{ box-shadow: 0 0.8em 1.8em rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.06); }\nbody.andr .card__vote{ border-radius: 0.55em; padding: 0.2em 0.45em; font-size: 0.95em; }\nbody.andr .card__type{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nfont-weight: 700;\nborder-radius: 0.45em;\nbox-shadow: 0 0 calc(0.7em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .card.focus .card__view,\nbody.andr .card.hover .card__view{ transform: translateY(-0.3em) scale(1.02); }\nbody.andr .items-line__head{ margin-bottom: 0.4em; }\nbody.andr .items-line__title{ font-size: 1.55em; letter-spacing: 0.01em; }\nbody.andr .items-line__more{ font-size: 0.95em; padding: 0.4em 0.9em; }\nbody:not(.andr) .andr-stage{ display: none !important; }\nbody.andr .andr-stage{\nposition: fixed;\nleft: 0; top: 0; right: 0; bottom: 0;\nz-index: 1;\npointer-events: none;\nopacity: 0;\ntransition: opacity calc(0.6s * var(--andr-speed)) ease;\n}\nbody.andr.andr--home .andr-stage{ opacity: 1; }\nbody.andr .andr-stage__img{\nposition: absolute;\ntop: 0; right: 0;\nwidth: 78%;\nheight: 88%;\nbackground-size: cover;\nbackground-position: center 20%;\nopacity: 0;\ntransition: opacity calc(0.9s * var(--andr-speed)) ease;\n-webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.65) 30%, #000 60%), linear-gradient(0deg, transparent 0%, #000 45%);\n-webkit-mask-composite: source-in;\nmask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.65) 30%, #000 60%), linear-gradient(0deg, transparent 0%, #000 45%);\nmask-composite: intersect;\n}\nbody.andr .andr-stage__img.visible{ opacity: 0.38; }\nbody.andr .andr-stage__shade{\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: radial-gradient(ellipse at 20% 100%, rgba(var(--andr-accent-rgb), 0.18), transparent 55%),\nlinear-gradient(180deg, rgba(10,8,18,0.35) 0%, rgba(10,8,18,0) 30%, rgba(10,8,18,0.55) 100%);\n}\nbody.andr--light .andr-stage{ display: none; }\nbody.andr .wrap{ position: relative; z-index: 2; }\nbody.andr .andr-chips .scroll__content,\nbody.andr .andr-chips .scroll__body{ width: auto !important; }\nbody.andr .andr-chips .andr-chip{\nflex: 0 0 auto;\nmin-width: 0;\nmargin-right: 0.7em;\npadding: 0.62em 1.25em;\nborder-radius: 2em;\nfont-size: 0.95em;\nfont-weight: 500;\nbackground: rgba(255,255,255,0.06);\nborder: 1px solid rgba(255,255,255,0.1);\n-webkit-backdrop-filter: blur(1em);\nbackdrop-filter: blur(1em);\n}\nbody.andr .andr-chips .andr-chip svg{ width: 1.15em; height: 1.15em; margin-right: 0.5em; opacity: 0.85; }\nbody.andr .andr-chips .andr-chip.active{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\nborder-color: transparent;\nbox-shadow: 0 0.4em 1.4em rgba(var(--andr-accent-rgb), 0.45);\n}\nbody.andr .andr-chips .andr-chip.focus,\nbody.andr .andr-chips .andr-chip.hover{ transform: scale(1.06); }\nbody.andr .items-line .card--wide{\nwidth: calc((100vw - 3em - 4em) / 5);\nmin-width: 15em;\nmargin-right: 1em;\n}\nbody.andr .card--wide .card__view{ padding-bottom: 56.25%; border-radius: calc(var(--andr-radius) + 2px); overflow: visible; }\nbody.andr .card--wide .card__img{ border-radius: calc(var(--andr-radius) + 2px); }\nbody.andr .card--wide .card__view::before{\nopacity: 1;\nheight: 70%;\nbackground: linear-gradient(0deg, rgba(6,5,12,0.92) 0%, rgba(6,5,12,0.45) 45%, rgba(6,5,12,0) 100%);\nborder-radius: 0 0 calc(var(--andr-radius) + 2px) calc(var(--andr-radius) + 2px);\n}\nbody.andr .card--wide .card__promo{\nposition: absolute;\nleft: 0.9em; right: 0.9em; bottom: 0.8em;\npadding: 0;\nbackground: none;\nz-index: 2;\n}\nbody.andr .card--wide .card__promo-text{ display: none; }\nbody.andr .card--wide .card__promo-title{\nfont-size: 1.15em;\nfont-weight: 700;\nline-height: 1.2;\ncolor: #fff;\ntext-shadow: 0 0.1em 0.5em rgba(0,0,0,0.8);\ndisplay: -webkit-box;\n-webkit-line-clamp: 2;\n-webkit-box-orient: vertical;\noverflow: hidden;\n}\nbody.andr .card--wide.andr-has-logo .card__promo{ display: none; }\nbody.andr .andr-card-logo{\nposition: absolute;\nleft: 0.9em; bottom: 0.8em;\nmax-width: 58%;\nmax-height: 40%;\nobject-fit: contain;\nobject-position: left bottom;\nz-index: 2;\nfilter: drop-shadow(0 0.15em 0.6em rgba(0,0,0,0.85));\n}\nbody.andr .card--wide .card__vote{ display: none; }\nbody.andr .card--wide .card__type{ top: 0.7em; left: auto; right: 0.7em; z-index: 3; }\nbody.andr .card--wide.focus .card__view,\nbody.andr .card--wide.hover .card__view{ transform: scale(1.05); }\nbody.andr .card--wide.focus,\nbody.andr .card--wide.hover{ z-index: 2; }\nbody.andr .andr-card-rates{\nposition: absolute;\nleft: 0.7em; top: 0.7em;\nz-index: 3;\ndisplay: flex;\nflex-wrap: wrap;\n}\nbody.andr .andr-rate{\ndisplay: inline-flex;\nalign-items: center;\nmargin: 0 0.35em 0.35em 0;\npadding: 0.18em 0.45em 0.18em 0.2em;\nborder-radius: 0.45em;\nfont-size: 0.8em;\nfont-weight: 700;\ncolor: #fff;\nbackground: rgba(8,6,14,0.72);\n-webkit-backdrop-filter: blur(0.6em);\nbackdrop-filter: blur(0.6em);\nborder: 1px solid rgba(255,255,255,0.12);\nline-height: 1.2;\nwhite-space: nowrap;\n}\nbody.andr .andr-rate b{\nfont-size: 0.78em;\nfont-weight: 900;\npadding: 0.08em 0.32em;\nmargin-right: 0.35em;\nborder-radius: 0.3em;\nletter-spacing: 0.02em;\n}\nbody.andr .andr-rate--tmdb b{ background: linear-gradient(90deg, #90cea1, #01b4e4); color: #04141c; }\nbody.andr .andr-rate--imdb b{ background: #f5c518; color: #000; }\nbody.andr .andr-rate--kp b{ background: #ff6600; color: #fff; }\nbody.andr .andr-hero__rates{ display: inline-flex; align-items: center; margin: 0 0 0.5em 0.2em; }\nbody.andr .andr-hero__rates .andr-rate{ font-size: 0.95em; margin: 0 0.5em 0 0; padding: 0.3em 0.6em 0.3em 0.3em; }\nbody.andr .card:not(.card--wide) .card__vote{\nborder-radius: 0.45em;\nbackground: rgba(8,6,14,0.72);\n}\nbody.andr .andr-wide .andr-card-rates{ font-size: 0.95em; }\nbody.andr .andr-hero__bg.loaded{ opacity: 0.95; }\nbody.andr:not(.andr--light) .andr-hero__bg{ display: none; }\nbody.andr:not(.andr--light) .andr-hero::after{\nbackground: linear-gradient(90deg, rgba(8,6,14,0.7) 0%, rgba(8,6,14,0.35) 36%, rgba(8,6,14,0) 58%);\n}\nbody.andr.andr--stage-hero .andr-stage__img.visible{ opacity: 1; }\nbody.andr.andr--stage-hero .andr-stage__shade{\nbackground: radial-gradient(ellipse at 15% 100%, rgba(var(--andr-accent-rgb), 0.16), transparent 55%),\nlinear-gradient(180deg, rgba(8,6,14,0) 0%, rgba(8,6,14,0) 45%, rgba(8,6,14,0.75) 100%);\n}\nbody.andr.andr--home .head{\nbackground: linear-gradient(180deg, rgba(8,6,14,0.62) 0%, rgba(8,6,14,0.22) 100%);\nborder-bottom-color: rgba(255,255,255,0.05);\n-webkit-backdrop-filter: blur(1.1em) saturate(1.3);\nbackdrop-filter: blur(1.1em) saturate(1.3);\n}\nbody.andr .andr-pyear{\nposition: absolute;\ntop: 0.55em; right: 0.55em;\nz-index: 3;\npadding: 0.2em 0.5em;\nborder-radius: 0.45em;\nbackground: rgba(8,6,14,0.72);\n-webkit-backdrop-filter: blur(0.5em);\nbackdrop-filter: blur(0.5em);\nborder: 1px solid rgba(255,255,255,0.14);\ncolor: #fff;\nfont-size: 0.85em;\nfont-weight: 700;\nline-height: 1.2;\n}\nbody.andr .card:not(.card--wide) .card__vote{\ntop: auto; left: auto;\nright: 0.55em; bottom: 0.55em;\npadding: 0.22em 0.5em;\nborder-radius: 0.45em;\nfont-weight: 800;\nline-height: 1.2;\n}\nbody.andr .card:not(.card--wide) .card__vote::before{ color: #fff; }\nbody.andr .card .card__vote.andr-v--hi{ background: rgba(22,163,74,0.92); border-color: rgba(255,255,255,0.2); }\nbody.andr .card .card__vote.andr-v--mid{ background: rgba(202,138,4,0.92); border-color: rgba(255,255,255,0.2); }\nbody.andr .card .card__vote.andr-v--lo{ background: rgba(220,38,38,0.9); border-color: rgba(255,255,255,0.2); }\nbody.andr .card:not(.card--wide) .card__quality{ left: 0.55em; bottom: 0.55em; right: auto; top: auto; }\nbody.andr .card:not(.card--wide) .card__type{\nfont-size: 0.78em;\npadding: 0.25em 0.5em;\nbackground: rgba(var(--andr-accent-rgb), 0.88);\nbox-shadow: none;\n}\nbody.andr .andr-row--tiles .scroll__body{ padding: 0.6em 0 0.4em; }\nbody.andr .andr-tile{\nflex: 0 0 auto;\nwidth: 15em;\nmargin-right: 1.1em;\ncursor: pointer;\n}\nbody.andr .andr-tile__in{\nposition: relative;\nheight: 7.6em;\nborder-radius: 1.1em;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\noverflow: hidden;\nbackground: linear-gradient(145deg, rgba(255,255,255,0.1), rgba(255,255,255,0.03));\nborder: 1px solid rgba(255,255,255,0.1);\n-webkit-backdrop-filter: blur(1em);\nbackdrop-filter: blur(1em);\nbox-shadow: 0 0.8em 1.8em rgba(0,0,0,0.35);\ntransition: transform calc(0.2s * var(--andr-speed)) ease, background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-tile__in::before{\ncontent: \"\";\nposition: absolute;\nleft: -30%; top: -60%;\nwidth: 80%; height: 120%;\nbackground: radial-gradient(closest-side, rgba(var(--andr-accent-rgb), 0.22), transparent);\npointer-events: none;\n}\nbody.andr .andr-tile__logo{\nposition: relative;\nmax-width: 62%;\nmax-height: 44%;\nobject-fit: contain;\nfilter: drop-shadow(0 0.15em 0.5em rgba(0,0,0,0.45));\n}\nbody.andr .andr-tile--mono .andr-tile__logo{ filter: invert(1) drop-shadow(0 0.15em 0.5em rgba(0,0,0,0.45)); }\nbody.andr .andr-tile--plate .andr-tile__logo{\nmax-width: 52%;\nmax-height: 38%;\npadding: 0.45em 0.7em;\nborder-radius: 0.6em;\nbackground: #fff;\nbox-sizing: content-box;\nfilter: none;\n}\nbody.andr .andr-tile__name{\nposition: relative;\npadding: 0 0.6em;\ncolor: #fff;\nfont-size: 1.3em;\nfont-weight: 800;\ntext-align: center;\nletter-spacing: 0.02em;\n}\nbody.andr .andr-tile--word .andr-tile__name{ color: var(--andr-tile-c); font-size: 1.55em; font-style: italic; }\nbody.andr .andr-tile__label{\nmargin-top: 0.55em;\ncolor: var(--andr-text-2);\nfont-size: 0.95em;\ntext-align: center;\nwhite-space: nowrap;\noverflow: hidden;\ntext-overflow: ellipsis;\n}\nbody.andr .andr-tile.focus .andr-tile__in,\nbody.andr .andr-tile.hover .andr-tile__in{\nbackground: linear-gradient(135deg, rgba(var(--andr-accent-rgb), 0.55), rgba(var(--andr-accent-rgb), 0.2));\nborder-color: rgba(255,255,255,0.85);\ntransform: scale(1.06);\nbox-shadow: 0 0 0 0.12em rgba(255,255,255,0.9), 0 0 calc(2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.75);\n}\nbody.andr .andr-tile.focus .andr-tile__label,\nbody.andr .andr-tile.hover .andr-tile__label{ color: #fff; }\nbody.andr .full-start__background.loaded{\nopacity: 0.92 !important;\n-webkit-mask-image: linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.75) 35%, #000 60%);\nmask-image: linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.75) 35%, #000 60%);\n}\nbody.andr .andr-full{ position: relative; }\nbody.andr .andr-full > *{ position: relative; z-index: 1; }\nbody.andr .andr-full > .andr-full__bg{\nposition: absolute;\nz-index: 0;\nleft: -1.5em; right: -1.5em; top: -6em;\nheight: calc(100vh + 2em);\nbackground-size: cover;\nbackground-position: center 20%;\nopacity: 0;\ntransition: opacity calc(0.6s * var(--andr-speed)) ease;\n-webkit-mask-image: linear-gradient(0deg, transparent 0%, #000 45%);\nmask-image: linear-gradient(0deg, transparent 0%, #000 45%);\n}\nbody.andr .andr-full > .andr-full__bg.loaded{ opacity: 0.9; }\nbody.andr .andr-full .full-start-new__left{ display: none; }\nbody.andr .andr-full .full-start-new__body{\nmin-height: calc(100vh - 10em);\nalign-items: flex-end;\npadding-bottom: 1.2em;\n}\nbody.andr .andr-full .full-start-new__right{ max-width: 54em; padding-left: 1.2em; }\nbody.andr .andr-full .full-start-new__head{\nfont-size: 0.95em;\nletter-spacing: 0.12em;\ntext-transform: uppercase;\ncolor: rgba(255,255,255,0.7);\n}\nbody.andr .andr-full .full-start-new__title{ text-shadow: 0 0.2em 1.2em rgba(0,0,0,0.6); }\nbody.andr .andr-full__title--logo{ margin: 0.3em 0 0.5em; }\nbody.andr .andr-full__logo{\ndisplay: block;\nmax-width: 30em;\nmax-height: 8.5em;\nobject-fit: contain;\nobject-position: left bottom;\nfilter: drop-shadow(0 0.3em 1.2em rgba(0,0,0,0.6));\n}\nbody.andr .andr-full .full-start-new__tagline{ color: rgba(255,255,255,0.7); font-style: italic; }\nbody.andr .andr-full .full-start-new__rate-line{ display: flex; flex-wrap: wrap; align-items: center; font-size: 1.25em; margin-bottom: 0.4em; }\nbody.andr .andr-full .full-start-new__rate-line > *{ margin: 0 0.6em 0.5em 0; }\nbody.andr .andr-full .full-start__rate{\ndisplay: inline-flex;\nalign-items: stretch;\npadding: 0;\noverflow: hidden;\nborder-radius: 0.55em;\nbackground: rgba(8,6,14,0.62);\nborder: 1px solid rgba(255,255,255,0.14);\nfont-size: 1.05em;\n}\nbody.andr .andr-full .full-start__rate > div{ display: flex; align-items: center; margin: 0; }\nbody.andr .andr-full .full-start__rate > div:first-child{ padding: 0.28em 0.6em; font-weight: 800; color: #fff; }\nbody.andr .andr-full .full-start__rate > div:last-child{ order: -1; padding: 0.28em 0.5em; font-size: 0.78em; font-weight: 800; }\nbody.andr .andr-full .rate--tmdb > div:last-child{ background: #01b4e4; color: #04121a; }\nbody.andr .andr-full .rate--imdb > div:last-child{ background: #f5c518; color: #000; }\nbody.andr .andr-full .rate--kp > div:last-child{ background: #ff6600; color: #fff; }\nbody.andr .andr-full .andr-v--hi > div:first-child{ color: #4ade80; }\nbody.andr .andr-full .andr-v--mid > div:first-child{ color: #fbbf24; }\nbody.andr .andr-full .andr-v--lo > div:first-child{ color: #f87171; }\nbody.andr .andr-full .full-start__pg,\nbody.andr .andr-full .full-start__status,\nbody.andr .andr-full .andr-full__time,\nbody.andr .andr-full .andr-full__q{\npadding: 0.28em 0.6em;\nborder-radius: 0.55em;\nborder: 1px solid rgba(255,255,255,0.22);\nbackground: rgba(8,6,14,0.45);\ncolor: #fff;\nfont-size: 0.95em;\nfont-weight: 600;\n}\nbody.andr .andr-full .andr-full__q{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\nborder-color: rgba(255,255,255,0.25);\nfont-weight: 800;\n}\nbody.andr .andr-full .full-start-new__details{ color: rgba(255,255,255,0.78); }\nbody.andr .andr-full__descr{\nmax-width: 46em;\nmargin: 0.7em 0 1em;\ncolor: rgba(255,255,255,0.84);\nfont-size: 1.1em;\nline-height: 1.5;\ndisplay: -webkit-box;\n-webkit-line-clamp: 3;\n-webkit-box-orient: vertical;\noverflow: hidden;\ntext-shadow: 0 0.1em 0.6em rgba(0,0,0,0.6);\n}\nbody.andr .andr-full .full-start-new__reactions{ font-size: 0.85em; }\nbody.andr .andr-full .full-start__button{\nborder-radius: 2em;\nbackground: rgba(255,255,255,0.1);\nborder: 1px solid rgba(255,255,255,0.14);\n-webkit-backdrop-filter: blur(1em);\nbackdrop-filter: blur(1em);\n}\nbody.andr .andr-full .full-start__button.button--play{\nbackground: #fff;\ncolor: #0b0b10;\npadding-left: 1.5em;\npadding-right: 1.7em;\nfont-weight: 700;\n}\nbody.andr .andr-full .full-start__button.focus,\nbody.andr .andr-full .full-start__button.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nborder-color: rgba(255,255,255,0.3);\n}\nbody.andr .card--wide .card__quality{\nright: 0.7em; bottom: 0.7em; top: auto; left: auto;\nz-index: 3;\npadding: 0.2em 0.5em;\nfont-size: 0.8em;\n}\nbody.andr .andr-nav--compact .andr-nav__item{ padding: 0.5em 0.6em; font-size: 0.88em; }\nbody.andr .andr-nav--compact{ padding: 0.25em; }\nbody.andr .andr-nav--compact ~ .head__actions .head__action{ margin-left: 0.5em; }\nbody.andr .andr-nav--compact .andr-nav__item svg{ margin-right: 0.35em; }\nbody.andr .andr-logo--small .andr-logo__beta{ display: none; }\nbody.andr .andr-logo--small .andr-logo__text{ font-size: 1.4em; }\nbody.andr .andr-logo--small{ margin-right: 0.8em; }\nbody.andr .andr-nav--icons .andr-nav__item span{ display: none; }\nbody.andr .andr-nav--icons .andr-nav__item svg{ margin-right: 0; }\nbody.andr .andr-nav--icons .andr-nav__item.active span{ display: inline; }\nbody.andr .andr-nav--icons .andr-nav__item.active svg{ margin-right: 0.4em; }\n@media screen and (max-width: 767px){\nbody.andr .head__body{ font-size: 1em; padding-left: 0.6em; padding-right: 0.6em; }\nbody.andr .andr-logo{ margin-right: 0.5em; }\nbody.andr .andr-logo__beta{ display: none; }\nbody.andr .andr-logo__text{ font-size: 1.15em; }\nbody.andr .andr-logo__mark{ width: 1.8em; height: 1.8em; margin-right: 0.3em; }\nbody.andr .andr-nav{\nflex: 1 1 auto;\nmargin-right: 0.3em;\noverflow-x: auto;\noverflow-y: hidden;\n-webkit-overflow-scrolling: touch;\nscrollbar-width: none;\n}\nbody.andr .andr-nav::-webkit-scrollbar{ display: none; }\nbody.andr .andr-nav__item{ padding: 0.5em 0.65em; flex-shrink: 0; }\nbody.andr .andr-nav__item svg{ margin-right: 0; }\nbody.andr .andr-nav__item span{ display: none; }\nbody.andr .andr-nav__item.active span{ display: inline; margin-left: 0.4em; }\nbody.andr .head__action{ margin-left: 0.4em; }\nbody.andr .head__backward,\nbody.andr .head .open--search,\nbody.andr .head .open--settings,\nbody.andr .head .open--broadcast,\nbody.andr .head .head__markers,\nbody.andr .head .full--screen{ display: none !important; }\nbody.andr .andr-avatar{ padding: 0.2em; }\nbody.andr .andr-avatar__chev{ display: none; }\nbody.andr .andr-hero{ height: 30em; margin: 0 0.8em 1.2em; }\nbody.andr .andr-hero__body{ left: 1.4em; right: 1.4em; width: auto; top: auto; bottom: 2.4em; }\nbody.andr .andr-hero::after{ background: linear-gradient(0deg, rgba(10,8,18,0.97) 10%, rgba(10,8,18,0.6) 55%, rgba(10,8,18,0.1) 100%); }\nbody.andr .andr-hero__title{ font-size: 2.2em; }\nbody.andr .andr-hero__descr{ -webkit-line-clamp: 2; font-size: 1em; }\nbody.andr .andr-hero__arrow{ display: none; }\nbody.andr .andr-hero__buttons .andr-btn{ padding: 0.65em 0.9em; margin-right: 0.5em; min-width: 0; }\nbody.andr .andr-chips, body.andr .andr-row__head{ padding-left: 0.8em; padding-right: 0.8em; }\nbody.andr .andr-row .scroll__body{ padding-left: 0.8em; }\nbody.andr .andr-chip{ min-width: 0; padding: 0.75em 1em; }\nbody.andr .andr-page{ padding: 1em 0.8em 6em; }\nbody.andr .andr-page__layout{ display: block; }\nbody.andr .andr-side{ width: auto; margin: 0 0 1em; display: flex; overflow-x: auto; padding: 0.5em; }\nbody.andr .andr-side__item{ flex-shrink: 0; margin: 0 0.3em 0 0; }\nbody.andr .andr-side__count{ display: none; }\nbody.andr .andr-profile-head{ display: block; text-align: center; padding: 1.4em; }\nbody.andr .andr-profile-head__avatar{ margin: 0 auto 1em; width: 7em; height: 7em; }\nbody.andr .andr-profile-head__row{ justify-content: center; }\nbody.andr .andr-opt__name{ width: 100%; margin-bottom: 0.5em; }\nbody.andr .andr-live{ width: 18em; }\nbody.andr .andr-live-grid .andr-live{ width: calc(100% - 1.1em); }\nbody.andr .andr-status-card{ width: 22em; }\nbody.andr .andr-grid .card{ width: calc(33.33% - 1.2em); }\nbody.andr .activity__body{ overflow-x: hidden; }\nbody.andr .andr-hero{ height: 30em; margin: 0 0 1.2em; }\nbody.andr .andr-hero__bg{ left: 0; }\nbody.andr .andr-hero__bg{ -webkit-mask-image: linear-gradient(0deg, transparent 0%, #000 60%); mask-image: linear-gradient(0deg, transparent 0%, #000 60%); }\nbody.andr .andr-hero::after{ background: linear-gradient(0deg, rgba(10,8,18,0.9) 10%, rgba(10,8,18,0.3) 55%, rgba(10,8,18,0) 100%); }\nbody.andr .andr-hero__body{ left: 1.4em; right: 1.4em; width: auto; top: auto; bottom: 2.4em; }\nbody.andr .andr-chips .andr-chip{ flex: 0 0 auto; margin-right: 0.6em; padding: 0.75em 1em; }\nbody.andr .andr-chips .scroll__content, body.andr .andr-chips .scroll__body{ width: auto !important; }\nbody.andr .andr-chips{ padding-left: 0; padding-right: 0; }\nbody.andr .andr-row .scroll__body{ padding-left: 0; }\nbody.andr .andr-wide{ width: 16em; height: 9.3em; min-width: 0; }\nbody.andr .andr-cont{ width: 20em; min-width: 0; }\n}\n@media screen and (min-width: 768px) and (max-width: 1100px){\nbody.andr .andr-live-grid .andr-live{ width: calc(50% - 1.1em); }\n}\n@media screen and (max-width: 767px){\nbody.andr .andr-full .full-start-new__body{ min-height: 0; padding-top: 42vw; padding-bottom: 0.6em; }\nbody.andr .andr-full .full-start-new__right{ margin-top: 0; padding-left: 0; }\nbody.andr .andr-full__logo{ max-width: 80vw; max-height: 6em; }\nbody.andr .andr-full .full-start-new__rate-line{ font-size: 1.05em; }\nbody.andr .full-start__background.loaded{\n-webkit-mask-image: linear-gradient(0deg, rgba(0,0,0,0.35) 40%, #000 75%);\nmask-image: linear-gradient(0deg, rgba(0,0,0,0.35) 40%, #000 75%);\n}\nbody.andr .andr-full > .andr-full__bg{ height: 90vw; top: -4em; left: -1em; right: -1em; }\nbody.andr .andr-tile{ width: 11em; margin-right: 0.8em; }\nbody.andr .andr-tile__in{ height: 5.8em; }\n}\nbody.andr .andr-nav{\nflex: 1 1 auto;\noverflow-x: auto;\noverflow-y: hidden;\n-webkit-overflow-scrolling: touch;\nscrollbar-width: none;\ncursor: grab;\n}\nbody.andr .andr-nav::-webkit-scrollbar{ display: none; }\nbody.andr .andr-nav.andr-nav--over:not(.andr-nav--end){\n-webkit-mask-image: linear-gradient(90deg, #000 85%, transparent);\nmask-image: linear-gradient(90deg, #000 85%, transparent);\n}\nbody.andr .andr-nav.andr-nav--over:not(.andr-nav--start):not(.andr-nav--end){\n-webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 88%, transparent);\nmask-image: linear-gradient(90deg, transparent, #000 8%, #000 88%, transparent);\n}\nbody.andr .andr-nav.andr-nav--over.andr-nav--end:not(.andr-nav--start){\n-webkit-mask-image: linear-gradient(90deg, transparent, #000 12%);\nmask-image: linear-gradient(90deg, transparent, #000 12%);\n}\nbody.andr .andr-nav__item{ flex-shrink: 0; }\nbody.andr .andr-nav__ico{ display: flex; align-items: center; justify-content: center; width: 1.25em; height: 1.25em; margin-right: 0.5em; flex-shrink: 0; }\nbody.andr .andr-nav__ico svg,\nbody.andr .andr-nav__ico img{ width: 1.25em; height: 1.25em; margin: 0; }\nbody.andr .andr-nav__item > svg{ display: none; }\nbody.andr .andr-opt--nav .andr-opt__values{ flex-wrap: wrap; }\nbody.andr .andr-opt--nav .andr-btn{ margin-bottom: 0.6em; }\nbody.andr .andr-btn__check{ display: none; }\nbody.andr .andr-btn.is-active .andr-btn__check{ display: inline-flex; }\nbody.andr .andr-btn__check svg{ margin-right: 0.4em; }\n@media screen and (max-width: 767px){\nbody.andr .andr-nav__item{ padding: 0.5em 0.7em; font-size: 0.92em; }\nbody.andr .andr-nav__item span.andr-nav__ico{ display: flex; margin-right: 0.35em; }\nbody.andr .andr-nav__item span.andr-nav__text{ display: inline; margin-left: 0; }\nbody.andr .andr-nav__item.active span.andr-nav__text{ margin-left: 0; }\n}\n@media screen and (max-width: 767px){\nbody.andr .head__body{ flex-wrap: wrap; }\nbody.andr .andr-logo{ margin-right: auto; }\nbody.andr .andr-nav{\norder: 10;\nflex: 1 0 100%;\nwidth: 100%;\nmargin: 0.45em 0 0;\npadding: 0.25em;\nborder-radius: 1em;\n}\n}\nbody.andr .andr-tile--own .andr-tile__logo{ max-height: 62%; max-width: 72%; }\nbody.andr .andr-pl{ display: flex; flex-direction: column; gap: 0.6em; margin-bottom: 1.5em; }\nbody.andr .andr-pl__row{\ndisplay: flex; align-items: center; gap: 1em;\npadding: 0.9em 1.1em; border-radius: 1em;\nbackground: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.08);\n}\nbody.andr .andr-pl__row.is-off{ opacity: 0.55; }\nbody.andr .andr-pl__icon{ flex: 0 0 auto; width: 2.4em; height: 2.4em; display: flex; align-items: center; justify-content: center; border-radius: 0.7em; background: rgba(var(--andr-accent-rgb), 0.18); color: var(--andr-accent); }\nbody.andr .andr-pl__icon svg{ width: 1.3em; height: 1.3em; }\nbody.andr .andr-pl__info{ flex: 1 1 auto; min-width: 0; }\nbody.andr .andr-pl__name{ font-weight: 700; font-size: 1.05em; color: var(--andr-text, #fff); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-pl__url{ color: var(--andr-text-2); font-size: 0.8em; margin-top: 0.2em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-pl__tags{ display: flex; flex-wrap: wrap; gap: 0.4em; margin-top: 0.45em; }\nbody.andr .andr-pl__tags:empty{ display: none; }\nbody.andr .andr-pl__actions{ flex: 0 0 auto; display: flex; gap: 0.5em; }\nbody.andr .andr-tag--warn{ border-color: rgba(251,191,36,0.55); color: #fde68a; background: rgba(251,191,36,0.12); }\nbody.andr .andr-pl__notice{ color: #fde68a; }\n@media (max-width: 767px){\nbody.andr .andr-pl__row{ flex-wrap: wrap; }\nbody.andr .andr-pl__actions{ flex: 1 0 100%; }\nbody.andr .andr-pl__actions .andr-btn{ flex: 1 1 0; justify-content: center; }\n}\nbody.andr .andr-cz{ display: flex; align-items: flex-start; }\nbody.andr .andr-cz__menu{\nwidth: 14em;\nflex-shrink: 0;\nmargin-right: 1.4em;\npadding: 0.6em;\nborder-radius: calc(var(--andr-radius) + 0.3em);\nbackground: rgba(var(--andr-surface-rgb), calc(var(--andr-panel) * 0.8));\nborder: 1px solid var(--andr-line);\n}\nbody.andr .andr-cz__tab{\ndisplay: flex;\nalign-items: center;\npadding: 0.7em 0.9em;\nborder-radius: 0.8em;\nmargin-bottom: 0.15em;\ncursor: pointer;\ncolor: var(--andr-text);\n}\nbody.andr .andr-cz__tab svg{ width: 1.2em; height: 1.2em; margin-right: 0.7em; flex-shrink: 0; opacity: 0.9; }\nbody.andr .andr-cz__tab.active{ background: rgba(var(--andr-accent-rgb), 0.2); box-shadow: inset 0.18em 0 0 var(--andr-accent); }\nbody.andr .andr-cz__tab.focus,\nbody.andr .andr-cz__tab.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-cz__dot{ width: 0.55em; height: 0.55em; border-radius: 100%; background: #ef4444; margin-left: auto; box-shadow: 0 0 0.6em #ef4444; }\nbody.andr .andr-cz__body{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-cz__note{ margin-top: 1em; opacity: 0.75; }\nbody.andr .andr-opt__hint{ font-size: 0.78em; color: var(--andr-text-2); margin-top: 0.35em; padding-right: 1em; line-height: 1.35; }\nbody.andr .andr-opt__name{ align-self: flex-start; padding-top: 0.45em; }\n@media screen and (max-width: 767px){\nbody.andr .andr-cz{ display: block; }\nbody.andr .andr-cz__menu{ width: auto; margin: 0 0 1em 0; display: flex; overflow-x: auto; padding: 0.4em; }\nbody.andr .andr-cz__tab{ flex-shrink: 0; margin: 0 0.2em 0 0; white-space: nowrap; }\nbody.andr .andr-opt__name{ width: 100%; margin-bottom: 0.4em; }\n}\nbody.andr .andr-bg::before{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: rgba(0, 0, 0, var(--andr-dim, 0));\n}\nbody.andr--noglass *{\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr--notitles .card .card__title,\nbody.andr--notitles .card .card__age,\nbody.andr--notitles .andr-wide__title{ display: none !important; }\nbody.andr--nobadges .card__vote,\nbody.andr--nobadges .card__quality,\nbody.andr--nobadges .andr-wide__vote,\nbody.andr--nobadges .andr-wide__q,\nbody.andr--nobadges .andr-card-rates{ display: none !important; }\nbody.andr--head-solid .head{\nbackground: rgb(var(--andr-surface-rgb)) !important;\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr--head-clear .head{\nbackground: linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0)) !important;\nborder-bottom-color: transparent !important;\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr--light.andr--head-clear .head{ background: transparent !important; }\nbody.andr.andr--clock .head__time{\ndisplay: flex !important;\nflex-direction: column;\nalign-items: flex-end;\nmargin-left: 0.8em;\nline-height: 1.1;\n}\nbody.andr.andr--clock .head__time-now{ font-size: 1.5em; font-weight: 600; }\nbody.andr.andr--clock .head__time-date,\nbody.andr.andr--clock .head__time-week{ font-size: 0.75em; color: var(--andr-text-2); }\nbody.andr--nodescr .andr-full__descr{ display: none !important; }\nbody.andr .andr-trailer{\nposition: fixed;\nleft: 0; top: 0; right: 0; bottom: 0;\nz-index: 1;\noverflow: hidden;\npointer-events: none;\nopacity: 0;\ntransition: opacity 1.2s ease;\n}\nbody.andr .andr-trailer.playing{ opacity: 1; }\nbody.andr .andr-trailer iframe{\nposition: absolute;\nleft: 50%; top: 50%;\nwidth: 100vw; height: 56.25vw;\nmin-width: 177.78vh; min-height: 100vh;\n-webkit-transform: translate(-50%, -50%) scale(1.15);\ntransform: translate(-50%, -50%) scale(1.15);\nborder: 0;\npointer-events: none;\n}\nbody.andr .andr-trailer__shade{\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: linear-gradient(90deg, rgba(8,6,14,0.78) 0%, rgba(8,6,14,0.35) 40%, rgba(0,0,0,0) 65%),\nlinear-gradient(0deg, rgba(8,6,14,0.85) 0%, rgba(0,0,0,0) 35%);\n}\nbody.andr--trailer .full-start__background,\nbody.andr--trailer .andr-full__bg,\nbody.andr--trailer .background{ opacity: 0 !important; transition: opacity 1.2s ease; }\nbody.andr .andr-moods{ margin: 0.6em 0 1.2em; }\nbody.andr .andr-pick__loading{ padding: 3em; text-align: center; opacity: 0.6; }\nbody.andr .andr-pick__loading svg{ width: 3em; height: 3em; -webkit-animation: andr-spin 1s linear infinite; animation: andr-spin 1s linear infinite; }\n@-webkit-keyframes andr-spin{ to{ -webkit-transform: rotate(360deg); } }\n@keyframes andr-spin{ to{ transform: rotate(360deg); } }\nbody.andr .andr-pick__card{ display: flex; align-items: flex-start; -webkit-animation: andr-pop 0.45s ease; animation: andr-pop 0.45s ease; }\n@-webkit-keyframes andr-pop{ from{ opacity: 0; -webkit-transform: translateY(1em) scale(0.97); } }\n@keyframes andr-pop{ from{ opacity: 0; transform: translateY(1em) scale(0.97); } }\nbody.andr .andr-pick__poster{\nwidth: 13em;\nflex-shrink: 0;\nmargin-right: 1.6em;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbox-shadow: 0 1em 2.5em rgba(0,0,0,0.5), 0 0 calc(2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.35);\n}\nbody.andr .andr-pick__poster img{ display: block; width: 100%; }\nbody.andr .andr-pick__info{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-pick__label{ text-transform: uppercase; letter-spacing: 0.12em; font-size: 0.8em; color: var(--andr-accent-2); margin-bottom: 0.4em; }\nbody.andr .andr-pick__title{ font-size: 2em; font-weight: 700; line-height: 1.15; margin-bottom: 0.5em; }\nbody.andr .andr-pick__meta{ display: flex; align-items: center; margin-bottom: 0.8em; }\nbody.andr .andr-pick__meta > *{ margin-right: 0.6em; }\nbody.andr .andr-pick__descr{ color: var(--andr-text-2); line-height: 1.5; margin-bottom: 1.2em; display: -webkit-box; -webkit-line-clamp: 6; -webkit-box-orient: vertical; overflow: hidden; }\n@media screen and (max-width: 767px){\nbody.andr .andr-pick__card{ display: block; }\nbody.andr .andr-pick__poster{ width: 10em; margin: 0 0 1em 0; }\nbody.andr .andr-pick__title{ font-size: 1.5em; }\n}\nbody.andr--safe{ --andr-safe-blur: 1.4em; }\nbody.andr--safe.andr--safe-light{ --andr-safe-blur: 0.6em; }\nbody.andr--safe-posters .card__img,\nbody.andr--safe-posters .card__view img,\nbody.andr--safe-posters .andr-wide__img,\nbody.andr--safe-posters .andr-cont__img,\nbody.andr--safe-posters .andr-pick__poster img,\nbody.andr--safe-posters .full-start__poster img,\nbody.andr--safe-posters .full-start-new__poster img,\nbody.andr--safe-posters .full-episode__img img,\nbody.andr--safe-posters .card-episode__img,\nbody.andr--safe-backdrops .andr-stage__img,\nbody.andr--safe-backdrops .andr-hero__bg,\nbody.andr--safe-backdrops .andr-full__bg,\nbody.andr--safe-backdrops .full-start__background,\nbody.andr--safe-backdrops .background,\nbody.andr--safe-backdrops .andr-live__view,\nbody.andr--safe-people .full-person__photo,\nbody.andr--safe-people .full-person__photo img,\nbody.andr--safe-titles .card__title,\nbody.andr--safe-titles .andr-wide__title,\nbody.andr--safe-titles .andr-wide__logo,\nbody.andr--safe-titles .andr-card-logo,\nbody.andr--safe-titles .andr-hero__title,\nbody.andr--safe-titles .andr-hero__logo,\nbody.andr--safe-titles .andr-cont__title,\nbody.andr--safe-titles .andr-pick__title,\nbody.andr--safe-titles .andr-full__logo,\nbody.andr--safe-titles .full-start-new__title,\nbody.andr--safe-titles .full-start-new__head,\nbody.andr--safe-titles .full-start__title,\nbody.andr--safe-titles .full-start__title-original,\nbody.andr--safe-titles .full-start-new__tagline,\nbody.andr--safe-titles .full-episode__name,\nbody.andr--safe-titles .card-episode__title,\nbody.andr--safe-titles .andr-live__title,\nbody.andr--safe-text .andr-full__descr,\nbody.andr--safe-text .full-descr__text,\nbody.andr--safe-text .andr-hero__descr,\nbody.andr--safe-text .andr-pick__descr,\nbody.andr--safe-text .andr-cont__sub,\nbody.andr--safe-personal .andr-profile-head__name,\nbody.andr--safe-personal .andr-profile-head__nick,\nbody.andr--safe-personal .andr-profile-head__avatar,\nbody.andr--safe-personal .andr-profile-head__row .andr-tag,\nbody.andr--safe-personal .andr-avatar__img,\nbody.andr--safe-personal .andr-pl__url,\nbody.andr--safe-personal .andr-live__channel,\nbody.andr--safe-personal .andr-live__avatar{\n-webkit-filter: blur(var(--andr-safe-blur)) !important;\nfilter: blur(var(--andr-safe-blur)) !important;\n}\nbody.andr--safe-posters .card__view,\nbody.andr--safe-posters .andr-wide,\nbody.andr--safe-posters .andr-pick__poster{ overflow: hidden; }\nbody.andr--safe-focus .card.focus .card__img,\nbody.andr--safe-focus .card.focus .card__view img,\nbody.andr--safe-focus .card.focus .card__title,\nbody.andr--safe-focus .andr-wide.focus .andr-wide__img,\nbody.andr--safe-focus .andr-wide.focus .andr-wide__title,\nbody.andr--safe-focus .andr-wide.focus .andr-wide__logo{\n-webkit-filter: none !important;\nfilter: none !important;\n}\nbody.andr--safe .andr-trailer{ display: none !important; }\nbody.andr--trailer .andr-trailer-hide{ opacity: 0 !important; visibility: hidden !important; -webkit-animation: none !important; animation: none !important; transition: opacity 1.2s ease, visibility 0s linear 1.2s !important; }\nbody.andr--trailer .wrap,\nbody.andr--trailer .head{ transition: opacity 0.8s ease; }\nbody.andr--trailer-full .wrap,\nbody.andr--trailer-full .head,\nbody.andr--trailer-full .navigation-bar{ opacity: 0 !important; }\nbody.andr--trailer-full .andr-trailer__shade{ opacity: 0; transition: opacity 0.8s ease; }\nbody.andr--trailer-full{ cursor: none; }\nbody.andr.andr--stage-page .andr-stage{ opacity: 1; }\nbody.andr .andr-picker__head{ min-height: 9em; display: flex; flex-direction: column; justify-content: flex-end; padding: 1em 0 1.2em; }\nbody.andr .andr-picker__label{ font-size: 2.6em; font-weight: 800; line-height: 1.1; text-shadow: 0 0.1em 0.6em rgba(0,0,0,0.5); }\nbody.andr .andr-picker__film{ margin-top: 0.4em; font-size: 1.05em; color: var(--andr-text-2); min-height: 1.3em; }\nbody.andr .andr-picker__film:not(:empty)::before{ content: \"▶ \"; color: var(--andr-accent-2); }\nbody.andr .andr-picker__tabs{ margin-bottom: 1em; }\nbody.andr .andr-picker__tabs .andr-btn.is-active{ background: rgba(var(--andr-accent-rgb), 0.25); border-color: var(--andr-accent); }\nbody.andr .andr-picker__grid{ display: flex; flex-wrap: wrap; margin-right: -1em; }\nbody.andr .andr-mtile{\nposition: relative;\nwidth: calc(25% - 1em);\nheight: 8.5em;\nmargin: 0 1em 1em 0;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\ncursor: pointer;\ntransition: transform calc(0.25s * var(--andr-speed)) ease, box-shadow calc(0.25s * var(--andr-speed)) ease;\n}\nbody.andr .andr-mtile__img{\nposition: absolute; left: 0; top: 0; right: 0; bottom: 0;\nbackground-size: cover; background-position: center 25%;\nopacity: 0; transition: opacity 0.5s ease;\n}\nbody.andr .andr-mtile__img.loaded{ opacity: 0.85; }\nbody.andr .andr-mtile__shade{ position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.1) 70%); }\nbody.andr .andr-mtile__name{ position: absolute; left: 0.8em; right: 0.8em; bottom: 0.6em; font-size: 1.25em; font-weight: 700; color: #fff; text-shadow: 0 0.1em 0.4em rgba(0,0,0,0.7); }\nbody.andr .andr-mtile.focus,\nbody.andr .andr-mtile.hover{\ntransform: scale(1.04);\nborder-color: var(--andr-accent);\nbox-shadow: 0 0 0 0.15em var(--andr-accent), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .andr-mtile.focus .andr-mtile__img,\nbody.andr .andr-mtile.hover .andr-mtile__img{ opacity: 1; }\n@media screen and (max-width: 1100px){ body.andr .andr-mtile{ width: calc(33.33% - 1em); } }\n@media screen and (max-width: 767px){\nbody.andr .andr-mtile{ width: calc(50% - 1em); height: 6.5em; }\nbody.andr .andr-picker__label{ font-size: 1.8em; }\nbody.andr .andr-picker__head{ min-height: 5em; }\n}\nbody.andr--safe-titles .andr-picker__film,\nbody.andr--safe-backdrops .andr-mtile__img{ -webkit-filter: blur(var(--andr-safe-blur)) !important; filter: blur(var(--andr-safe-blur)) !important; }\nbody.andr.andr--nav-side .andr-nav{ display: none !important; }\nbody.andr.andr--nav-bottom .head{ -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }\nbody.andr.andr--nav-bottom .andr-nav{\nposition: fixed;\nleft: 50%;\nbottom: 1.1em;\n-webkit-transform: translateX(-50%);\ntransform: translateX(-50%);\nflex: none;\nmax-width: calc(100vw - 3em);\nmargin: 0;\nz-index: 40;\nfont-size: 1.1em;\nbackground: rgba(var(--andr-surface-rgb), 0.94);\nbox-shadow: 0 0.6em 2em rgba(0,0,0,0.55);\n}\nbody.andr.andr--nav-bottom .wrap__content{ padding-bottom: 5em; }\nbody.andr.andr--nav-bottom .andr-logo{ margin-right: auto; }\nbody.andr.andr--navs-line .andr-nav{ background: transparent; border-color: transparent; }\nbody.andr.andr--navs-line.andr--nav-bottom .andr-nav{ background: rgba(var(--andr-surface-rgb), 0.94); }\nbody.andr.andr--navs-line .andr-nav__item{ border-radius: 0; background: transparent !important; box-shadow: inset 0 -0.18em 0 transparent; }\nbody.andr.andr--navs-line .andr-nav__item.active{ box-shadow: inset 0 -0.18em 0 var(--andr-accent) !important; color: var(--andr-text); }\nbody.andr.andr--navs-line .andr-nav__item.focus,\nbody.andr.andr--navs-line .andr-nav__item.hover{ color: var(--andr-accent-2) !important; box-shadow: inset 0 -0.18em 0 var(--andr-accent-2) !important; }\nbody.andr.andr--navs-icons .andr-nav__text{ display: none !important; }\nbody.andr.andr--navs-icons .andr-nav__ico{ margin-right: 0 !important; }\nbody.andr.andr--navs-text .andr-nav__ico{ display: none !important; }\nbody.andr--lite *,\nbody.andr--lite *::before,\nbody.andr--lite *::after{\n-webkit-transition: none !important;\ntransition: none !important;\n-webkit-animation: none !important;\nanimation: none !important;\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\nbox-shadow: none !important;\ntext-shadow: none !important;\n}\nbody.andr--lite .andr-stage__img{ -webkit-mask-image: none !important; mask-image: none !important; }\nbody.andr--lite .andr-stage__img::after{ content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0;\nbackground: linear-gradient(90deg, var(--andr-bg) 0%, rgba(10,8,18,0.55) 30%, rgba(10,8,18,0) 62%), linear-gradient(0deg, var(--andr-bg) 0%, rgba(10,8,18,0) 50%); }\nbody.andr--lite .andr-nav{ -webkit-mask-image: none !important; mask-image: none !important; }\nbody.andr--lite .andr-bg::after{ background: none !important; }\nbody.andr--lite .andr-trailer{ display: none !important; }\nbody.andr--lite .card.focus .card__view,\nbody.andr--lite .andr-mtile.focus,\nbody.andr--lite .andr-wide.focus{ outline: 0.2em solid var(--andr-accent); }\nbody.andr.andr--navz-small .andr-nav{ font-size: 0.86em; }\nbody.andr.andr--navz-large .andr-nav{ font-size: 1.16em; }\nbody.andr.andr--nava-center:not(.andr--nav-bottom) .andr-nav{ flex: 0 1 auto; margin-left: auto; margin-right: auto; }\nbody.andr.andr--logo-icon .andr-logo__text,\nbody.andr.andr--logo-icon .andr-logo__beta{ display: none; }\nbody.andr.andr--logo-text .andr-logo__mark{ display: none; }\nbody.andr .card__title{ font-size: calc(1em * var(--andr-title, 1)); }\nbody.andr .andr-wide__title{ font-size: calc(1.05em * var(--andr-title, 1)); }\nbody.andr--nozoom .card.focus .card__view,\nbody.andr--nozoom .card.hover .card__view,\nbody.andr--nozoom .andr-wide.focus,\nbody.andr--nozoom .andr-wide.hover,\nbody.andr--nozoom .andr-mtile.focus,\nbody.andr--nozoom .andr-mtile.hover{ -webkit-transform: none !important; transform: none !important; }\nbody.andr--trailer .andr-trailer-nobg{\nbackground-image: none !important;\nbackground-color: transparent !important;\n}\nbody.andr--trailer .andr-trailer-nopseudo::before,\nbody.andr--trailer .andr-trailer-nopseudo::after{\nbackground-image: none !important;\nbackground-color: transparent !important;\nopacity: 0 !important;\n}\nbody.andr .andr-full__logo{ max-height: min(8.5em, 24vh); }\nbody.andr .andr-full.andr-full--tight .andr-full__logo{ max-height: 17vh; }\nbody.andr .andr-full.andr-full--tight .andr-full__descr{ -webkit-line-clamp: 2; margin: 0.4em 0 0.6em; }\nbody.andr .andr-full.andr-full--tight .full-start-new__body{ padding-bottom: 0.6em; }\nbody.andr .andr-full.andr-full--tighter .andr-full__logo{ max-height: 13vh; }\nbody.andr .andr-full.andr-full--tighter .full-start-new__tagline,\nbody.andr .andr-full.andr-full--tighter .full-start-new__reactions{ display: none; }\nbody.andr .andr-full.andr-full--tighter .andr-full__title--logo{ margin: 0.1em 0 0.3em; }\nbody.andr .andr-full.andr-full--tightest .andr-full__descr{ display: none; }\nbody.andr--btn-small .full-start-new__buttons{ font-size: 0.8em; }\nbody.andr--btn-large .full-start-new__buttons{ font-size: 1.2em; }\nbody.andr .andr-logo__mark svg,\nbody.andr .andr-logo__mark img{ width: 100%; height: 100%; display: block; }\nbody.andr .andr-logo__mark img{ object-fit: contain; border-radius: 22%; }\nbody.andr.andr--navi-none .andr-nav__ico{ display: none !important; }\nbody.andr.andr--navi-app .andr-nav__ico{\nwidth: 1.7em; height: 1.7em;\nborder-radius: 0.5em;\nbackground: linear-gradient(135deg, var(--andr-ia, #7c3aed), var(--andr-ib, #c084fc));\ncolor: #fff;\nbox-shadow: 0 0.2em 0.6em rgba(0,0,0,0.35);\n}\nbody.andr.andr--navi-app .andr-nav__ico svg,\nbody.andr.andr--navi-app .andr-nav__ico img{ width: 1.1em; height: 1.1em; }\nbody.andr.andr--navi-app .andr-nav__item{ padding-left: 0.4em; }\nbody.andr .andr-mtile__ico{\nposition: absolute; left: 0.8em; top: 0.7em;\nwidth: 2.4em; height: 2.4em;\ndisplay: flex; align-items: center; justify-content: center;\nborder-radius: 0.75em;\nbackground: rgba(var(--andr-accent-rgb), 0.85);\ncolor: #fff;\nbox-shadow: 0 0.3em 1em rgba(0,0,0,0.4);\n}\nbody.andr .andr-mtile__ico svg{ width: 1.45em; height: 1.45em; }\nbody.andr .andr-launch .scroll__body{ padding: 0.6em 0 0.5em; }\nbody.andr .andr-app{\nposition: relative;\nflex: 0 0 auto;\nwidth: 16em;\nheight: 9em;\nmargin-right: 1.1em;\nborder-radius: 1em;\noverflow: hidden;\ncolor: #fff;\ncursor: pointer;\ndisplay: flex;\nflex-direction: column;\nalign-items: center;\njustify-content: center;\nbox-shadow: 0 0.4em 1.2em rgba(0,0,0,0.35);\ntransition: transform 0.2s ease, box-shadow 0.2s ease;\n}\nbody.andr .andr-app::before{\ncontent: '';\nposition: absolute; top: 0; right: 0; bottom: 0; left: 0;\nbackground: radial-gradient(120% 90% at 85% 0%, rgba(255,255,255,0.28), transparent 55%), linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.28));\npointer-events: none;\n}\nbody.andr .andr-app__ico{ position: relative; width: 3.3em; height: 3.3em; filter: drop-shadow(0 0.2em 0.4em rgba(0,0,0,0.35)); }\nbody.andr .andr-app__ico svg,\nbody.andr .andr-app__ico img{ width: 100%; height: 100%; }\nbody.andr .andr-app__name{ position: relative; margin-top: 0.55em; font-size: 1.15em; font-weight: 700; text-align: center; padding: 0 0.6em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; text-shadow: 0 0.1em 0.3em rgba(0,0,0,0.4); }\nbody.andr .andr-app.focus,\nbody.andr .andr-app:hover{ transform: scale(1.07); box-shadow: 0 0 0 0.2em #fff, 0 0.6em 1.8em rgba(0,0,0,0.5); }\nbody.andr.andr--nozoom .andr-app.focus{ transform: none; }\nbody.andr .andr-launch--small .andr-app{ width: 11.2em; height: 6.3em; border-radius: 0.8em; margin-right: 0.8em; }\nbody.andr .andr-launch--small .andr-app__ico{ width: 2.3em; height: 2.3em; }\nbody.andr .andr-launch--small .andr-app__name{ font-size: 0.95em; margin-top: 0.4em; }\nbody.andr .andr-appbtn{\ndisplay: flex; flex-direction: column; align-items: center;\nwidth: 6.4em;\npadding: 0.55em 0.3em 0.45em;\nmargin: 0 0.6em 0.6em 0;\nborder-radius: 0.9em;\nbackground: rgba(255,255,255,0.05);\nborder: 2px solid transparent;\ncursor: pointer;\n}\nbody.andr .andr-appbtn__ico{ width: 3.6em; height: 3.6em; display: flex; align-items: center; justify-content: center; }\nbody.andr .andr-appbtn__ico svg,\nbody.andr .andr-appbtn__ico img{ width: 100%; height: 100%; object-fit: contain; border-radius: 22%; }\nbody.andr .andr-appbtn__name{ margin-top: 0.4em; font-size: 0.85em; text-align: center; opacity: 0.85; }\nbody.andr .andr-appbtn.is-active{ border-color: var(--andr-accent); background: rgba(var(--andr-accent-rgb), 0.18); }\nbody.andr .andr-appbtn.focus,\nbody.andr .andr-appbtn:hover{ background: rgba(255,255,255,0.16); border-color: #fff; }\nbody.andr .andr-opt--apps{ flex-wrap: wrap; }\nbody.andr .andr-opt--apps .andr-opt__values{ flex-basis: 100%; margin-top: 0.6em; }\n.andr-boot-hidden{ opacity: 0 !important; transition: opacity 0.5s ease; }\n.andr-boot{\nposition: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 102;\ndisplay: flex; align-items: center; justify-content: center;\nbackground: #07060c;\ncolor: #fff;\nfont-family: inherit;\noverflow: hidden;\ntransition: opacity 0.45s ease;\nanimation: none;\n}\n.andr-boot--preview{ animation: andrBootFadeIn 0.3s ease both; }\n.andr-welcome, .andr-welcome *{ visibility: hidden !important; }\n.andr-boot--out{ opacity: 0; }\n.andr-boot__bg{\nposition: absolute; top: -20%; right: -20%; bottom: -20%; left: -20%;\nbackground: radial-gradient(40% 40% at 50% 50%, rgba(139,92,246,0.35), transparent 70%), radial-gradient(60% 50% at 20% 90%, rgba(236,72,153,0.18), transparent 70%);\nanimation: andrBootGlow 3s ease-in-out infinite alternate;\n}\n.andr-boot__center{ position: relative; display: flex; flex-direction: column; align-items: center; }\n.andr-boot__icon{ width: 7em; height: 7em; animation: andrBootIn 0.9s cubic-bezier(.2,.9,.3,1.3) both, andrBootPulse 1.8s ease-in-out 0.9s infinite; }\n.andr-boot__icon svg,\n.andr-boot__icon img{ width: 100%; height: 100%; object-fit: contain; border-radius: 22%; filter: drop-shadow(0 0 1.4em rgba(139,92,246,0.7)); }\n.andr-boot__name{ margin-top: 1.1em; font-size: 2em; font-weight: 800; letter-spacing: 0.35em; padding-left: 0.35em; background: linear-gradient(90deg, #e9d5ff, #a78bfa, #f0abfc); -webkit-background-clip: text; background-clip: text; color: transparent; animation: andrBootText 1.1s ease 0.3s both; }\n.andr-boot__bar{ margin-top: 1.4em; width: 12em; height: 0.22em; border-radius: 1em; background: rgba(255,255,255,0.1); overflow: hidden; }\n.andr-boot__bar i{ display: block; width: 35%; height: 100%; border-radius: 1em; background: linear-gradient(90deg, #7c3aed, #f0abfc); animation: andrBootBar 1.2s ease-in-out infinite; }\n.andr-boot--neon .andr-boot__bg{ background: radial-gradient(30% 30% at 50% 45%, rgba(168,85,247,0.25), transparent 70%); }\n.andr-boot--neon .andr-boot__icon{ position: relative; animation: andrBootIn 0.9s ease both; }\n.andr-boot--neon .andr-boot__icon::after{\ncontent: ''; position: absolute; top: -1.1em; right: -1.1em; bottom: -1.1em; left: -1.1em; border-radius: 50%;\nborder: 0.22em solid transparent; border-top-color: #c084fc; border-right-color: #7c3aed;\nbox-shadow: 0 0 1.5em rgba(168,85,247,0.6);\nanimation: andrBootSpin 1s linear infinite;\n}\n.andr-boot--neon .andr-boot__bar{ display: none; }\n.andr-boot--neon .andr-boot__name{ margin-top: 1.8em; }\n.andr-boot--minimal .andr-boot__bg{ display: none; }\n.andr-boot--minimal .andr-boot__icon{ width: 4.5em; height: 4.5em; animation: andrBootIn 0.7s ease both; }\n.andr-boot--minimal .andr-boot__icon svg{ filter: none; }\n.andr-boot--minimal .andr-boot__name{ font-size: 1.3em; letter-spacing: 0.5em; color: rgba(255,255,255,0.75); background: none; }\n.andr-boot--minimal .andr-boot__bar{ width: 6em; height: 0.12em; }\n.andr-boot--cinema{ background: #0b0a08; }\n.andr-boot--cinema .andr-boot__bg{ background: radial-gradient(55% 55% at 50% 50%, rgba(255,240,200,0.12), transparent 75%); animation: andrBootFlicker 0.18s steps(2) infinite; }\n.andr-boot__count{ position: absolute; width: 16em; height: 16em; left: 50%; top: 50%; margin: -8em 0 0 -8em; animation: andrBootHide 0.01s linear 2.4s both; }\n.andr-boot__count svg{ position: absolute; top: 0; right: 0; bottom: 0; left: 0; width: 100%; height: 100%; fill: none; stroke: rgba(255,255,255,0.35); stroke-width: 0.6; }\n.andr-boot__count .andr-boot__sweep{ stroke: rgba(255,255,255,0.12); stroke-width: 88; stroke-dasharray: 276.5; stroke-dashoffset: 276.5; transform: rotate(-90deg); transform-origin: 50% 50%; animation: andrBootSweep 0.8s linear 3; }\n.andr-boot__count span{ position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: flex; align-items: center; justify-content: center; font-size: 8em; font-weight: 800; color: #f5f0e6; opacity: 0; animation: andrBootNum 0.8s linear both; }\n.andr-boot__count span:nth-of-type(1){ animation-delay: 0s; }\n.andr-boot__count span:nth-of-type(2){ animation-delay: 0.8s; }\n.andr-boot__count span:nth-of-type(3){ animation-delay: 1.6s; }\n.andr-boot--cinema .andr-boot__center{ opacity: 0; animation: andrBootShow 0.6s ease 2.4s both; }\n.andr-boot--cinema .andr-boot__icon{ animation: andrBootIn 0.9s cubic-bezier(.2,.9,.3,1.3) 2.4s both; }\n.andr-boot--preview{ z-index: 100000; }\n@keyframes andrBootFadeIn{ from{ opacity: 0; } to{ opacity: 1; } }\n@keyframes andrBootIn{ from{ transform: scale(0.4); opacity: 0; } to{ transform: scale(1); opacity: 1; } }\n@keyframes andrBootPulse{ 0%,100%{ transform: scale(1); } 50%{ transform: scale(1.06); } }\n@keyframes andrBootText{ from{ opacity: 0; letter-spacing: 0.9em; } to{ opacity: 1; letter-spacing: 0.35em; } }\n@keyframes andrBootBar{ 0%{ transform: translateX(-110%); } 100%{ transform: translateX(300%); } }\n@keyframes andrBootGlow{ from{ opacity: 0.6; transform: scale(1); } to{ opacity: 1; transform: scale(1.08); } }\n@keyframes andrBootSpin{ to{ transform: rotate(360deg); } }\n@keyframes andrBootFlicker{ 0%{ opacity: 0.85; } 100%{ opacity: 1; } }\n@keyframes andrBootSweep{ to{ stroke-dashoffset: 0; } }\n@keyframes andrBootNum{ 0%{ opacity: 0; } 2%, 98%{ opacity: 1; } 100%{ opacity: 0; } }\n@keyframes andrBootHide{ to{ opacity: 0; visibility: hidden; } }\n@keyframes andrBootShow{ to{ opacity: 1; } }\nbody.andr--lite .andr-boot *, .andr-boot--lite *{ animation-duration: 0.01s !important; animation-iteration-count: 1 !important; }\nbody.andr .andr-row--svc .scroll__body{ padding: 0.6em 0 0.4em; }\nbody.andr .andr-svc{\nflex: 0 0 auto;\nwidth: 16em;\nmargin-right: 1.1em;\ncursor: pointer;\n}\nbody.andr .andr-svc__in{\nposition: relative;\nheight: 9em;\nborder-radius: 1em;\noverflow: hidden;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nbox-shadow: 0 0.4em 1.2em rgba(0,0,0,0.35);\ntransition: transform 0.2s ease, box-shadow 0.2s ease;\n}\nbody.andr .andr-svc__in::before{\ncontent: '';\nposition: absolute; top: 0; right: 0; bottom: 0; left: 0;\nbackground: radial-gradient(120% 90% at 85% 0%, rgba(255,255,255,0.22), transparent 55%);\npointer-events: none;\n}\nbody.andr .andr-svc__name{ position: relative; color: #fff; font-size: 1.5em; font-weight: 800; text-align: center; padding: 0 0.6em; }\nbody.andr .andr-svc__logo{ position: relative; max-width: 62%; max-height: 42%; object-fit: contain; }\nbody.andr .andr-svc--mono .andr-svc__logo{ filter: brightness(0) invert(1); }\nbody.andr .andr-svc__label{ margin-top: 0.5em; font-size: 0.95em; opacity: 0.75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }\nbody.andr .andr-svc.focus .andr-svc__in,\nbody.andr .andr-svc:hover .andr-svc__in{ transform: scale(1.06); box-shadow: 0 0 0 0.2em #fff, 0 0.6em 1.8em rgba(0,0,0,0.5); }\nbody.andr.andr--nozoom .andr-svc.focus .andr-svc__in{ transform: none; }\nbody.andr .andr-svc-group{ font-size: 1.4em; font-weight: 700; margin: 1.2em 0 0.7em; }\nbody.andr .andr-svc-grid{ display: flex; flex-wrap: wrap; }\nbody.andr .andr-svc-grid .andr-svc{ width: calc(25% - 1.1em); margin-bottom: 1.1em; }\nbody.andr .andr-svc-grid .andr-svc__in{ height: auto; aspect-ratio: 16 / 9; }\n@supports not (aspect-ratio: 1){ body.andr .andr-svc-grid .andr-svc__in{ height: 0; padding-top: 56.25%; } body.andr .andr-svc-grid .andr-svc__in > *{ position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); } }\n@media (max-width: 900px){ body.andr .andr-svc-grid .andr-svc{ width: calc(50% - 1.1em); } }\n@media (max-width: 480px){ body.andr .andr-svc{ width: 12em; } body.andr .andr-svc__in{ height: 6.75em; } }\nbody.andr .andr-mine-ico{ display:inline-flex; width:1.3em; height:1.3em; margin-right:.45em; vertical-align:middle; }\nbody.andr .andr-mine-ico svg{ width:100%; height:100%; }\nbody.andr .andr-mine-glyph{ width:3em; height:3em; padding:.55em; }\nbody.andr .andr-mine-glyph svg{ width:100%; height:100%; }\nbody:not(.andr) .andr-logo, body:not(.andr) .andr-nav, body:not(.andr) .andr-avatar,\nbody:not(.andr) .andr-hero, body:not(.andr) .andr-row, body:not(.andr) .andr-stage,\nbody:not(.andr) .andr-bg, body:not(.andr) .andr-trailer, body:not(.andr) .andr-trailer-tap{ display: none !important; }\nbody.andr .andr-trailer-tap{\nposition: fixed; right: 1.2em; bottom: 1.2em; z-index: 60;\ndisplay: flex; align-items: center; gap: .5em;\npadding: .7em 1.2em; border-radius: 2em;\nbackground: rgba(20,20,26,.82); color: #fff; font-size: 1.1em; font-weight: 600;\nbox-shadow: 0 .4em 1.4em rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.14);\n-webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);\ncursor: pointer;\n}\nbody.andr .andr-trailer-tap svg{ width: 1.2em; height: 1.2em; }\n.andr-support{display:flex;align-items:center;gap:2em;flex-wrap:wrap;margin-top:1em}\n.andr-support__qr{flex:0 0 auto;width:15em;padding:.8em;background:#fff;border-radius:1.2em;box-shadow:0 0 2.4em rgba(var(--andr-accent-rgb,168,85,247),.35)}\n.andr-support__qr img{display:block;width:100%;height:auto}\n.andr-support__info{flex:1 1 14em;min-width:12em}\n.andr-support__hint{opacity:.75;margin-bottom:.4em}\n.andr-support__url{font-size:1.3em;font-weight:700;margin-bottom:1em;word-break:break-all}\nbody.andr-os-tizen *, body.andr-os-webos *, body.andr-os-orsay *, body.andr-os-netcast *{\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr-perf-turbo .andr-stage{ display: none !important; }\nbody.andr-perf-turbo *, body.andr-perf-turbo *::before, body.andr-perf-turbo *::after{\n-webkit-filter: none !important;\nfilter: none !important;\n-webkit-mask-image: none !important;\nmask-image: none !important;\nwill-change: auto !important;\n}\nbody.andr-perf-turbo .card__img, body.andr-perf-turbo .andr-hero__bg{ image-rendering: auto; }\nbody.andr.andr-dev-touch .andr-btn{ min-height: 2.6em; }\nbody.andr.andr-dev-touch .andr-side__item{ min-height: 2.6em; }\nbody.andr.andr-dev-touch .andr-hero__arrow{ display: none; }\n@media (hover: none){\nbody.andr.andr-dev-touch .card.focus .card__view{ -webkit-transform: none; transform: none; }\n}\n@media screen and (max-height: 500px) and (orientation: landscape){\nbody.andr.andr-dev-phone .andr-hero{ min-height: 0 !important; height: 88vh !important; }\nbody.andr.andr-dev-phone .andr-hero__descr{ display: none; }\n}\nbody.andr .andr-ctrailer{\nposition: absolute; top: 0; left: 0; right: 0; bottom: 0;\noverflow: hidden; z-index: 4; opacity: 0;\nborder-radius: inherit; background: #000;\npointer-events: none;\ntransition: opacity 0.5s ease;\n}\nbody.andr .andr-ctrailer.playing{ opacity: 1; }\nbody.andr .andr-ctrailer iframe{ position: absolute; top: 50%; left: 50%; width: 100%; height: 100%; border: 0; pointer-events: none; }\nbody.andr.andr--wide-big .items-line .card--wide{ width: calc((100vw - 3em - 3em) / 4); }\nbody.andr.andr--wide-small .items-line .card--wide{ width: calc((100vw - 3em - 5em) / 6); min-width: 12em; }\nbody.andr.andr--wide-mini .items-line .card--wide{ width: calc((100vw - 3em - 6em) / 7); min-width: 10em; }\nbody.andr.andr--wide-big .andr-wide{ width: calc((100vw - 3em - 4em) / 5); height: calc((100vw - 7em) / 5 * 0.58); }\nbody.andr.andr--wide-small .andr-wide{ width: calc((100vw - 3em - 6em) / 7); height: calc((100vw - 9em) / 7 * 0.58); min-width: 11em; min-height: 6.4em; }\nbody.andr.andr--wide-mini .andr-wide{ width: calc((100vw - 3em - 7em) / 8); height: calc((100vw - 10em) / 8 * 0.58); min-width: 9.5em; min-height: 5.5em; }\nbody.andr.andr--wide-small .card--wide .card__promo-title, body.andr.andr--wide-mini .card--wide .card__promo-title{ font-size: 0.9em; }\nbody.andr.andr--hero-medium .andr-hero{ height: 24em; }\nbody.andr.andr--hero-small .andr-hero{ height: 18em; }\nbody.andr.andr--hero-mini .andr-hero{ height: 13em; }\nbody.andr.andr--hero-medium .andr-hero__logo{ max-height: 6em; }\nbody.andr.andr--hero-small .andr-hero__logo{ max-height: 4.6em; }\nbody.andr.andr--hero-mini .andr-hero__logo{ max-height: 3.4em; }\nbody.andr.andr--hero-medium .andr-hero__descr{ -webkit-line-clamp: 2; }\nbody.andr.andr--hero-small .andr-hero__descr,\nbody.andr.andr--hero-mini .andr-hero__descr,\nbody.andr.andr--hero-mini .andr-hero__meta,\nbody.andr.andr--hero-mini .andr-hero__rates{ display: none; }\nbody.andr.andr--hero-small .andr-hero__body,\nbody.andr.andr--hero-mini .andr-hero__body{ top: 1em; bottom: 2.2em; }\nbody.andr.andr--hero-mini .andr-hero__buttons{ font-size: 0.85em; }\nbody.andr.andr--heroshape-card .andr-hero{\nmargin: 0 1.5em calc(1.6em * var(--andr-gap));\nborder-radius: calc(var(--andr-radius) + 0.6em);\nborder: 1px solid var(--andr-line);\nbackground: rgba(var(--andr-surface-rgb), 0.6);\n}\nbody.andr.andr--heroshape-card .andr-hero__bg,\nbody.andr.andr--heroshape-card:not(.andr--light) .andr-hero__bg{\ndisplay: block; left: 0;\n-webkit-mask-image: none; mask-image: none;\n}\nbody.andr.andr--heroshape-card:not(.andr--light) .andr-hero::after{\nbackground: linear-gradient(90deg, rgba(8,6,14,0.85) 0%, rgba(8,6,14,0.55) 36%, rgba(8,6,14,0.05) 70%), linear-gradient(0deg, rgba(8,6,14,0.6) 0%, rgba(8,6,14,0) 40%);\n}\nbody.andr.andr--heroshape-card.andr--stage-hero .andr-stage__img.visible{ opacity: 0.2; }";

    /* =====================================================================
       Small helpers
       ===================================================================== */

    function esc(str) {
        return String(str === undefined || str === null ? '' : str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /** Native 'hover:enter' — reaches both jQuery and Lampa's own element listeners. */
    function fire(el) {
        if (!el) return;
        if (Lampa.Utils && Lampa.Utils.trigger) Lampa.Utils.trigger(el, 'hover:enter');
        else $(el).trigger('hover:enter');
    }

    function tr(key) { return Lampa.Lang.translate(key); }

    function sget(name, def) { return Lampa.Storage.get(name, def); }
    function sset(name, val) { Lampa.Storage.set(name, val); }

    function obj(v) { return v && typeof v === 'object' && !(v instanceof Array) ? v : {}; }

    function dateShift(days) {
        var d = new Date(Date.now() + days * 86400000);
        var m = d.getMonth() + 1, day = d.getDate();
        return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    }

    function year(card) {
        return ((card.release_date || card.first_air_date || '') + '').slice(0, 4);
    }

    function permit() {
        return (Lampa.Account && Lampa.Account.Permit) || {};
    }

    /** Settings of ANDRPROD are kept per CUB profile (or "default" without an account). */
    function profileKey() {
        var p = permit();
        try {
            if (p.access && p.profile && p.profile.id) return 'p' + p.profile.id;
        } catch (e) { }
        return 'default';
    }

    function onEnter(el, fn) {
        $(el).on('hover:enter', function (e) { fn.call(this, e); });
        return el;
    }

    function genres(card) {
        try {
            var type = card.name || card.original_name ? 'tv' : 'movie';
            return Lampa.Api.sources.tmdb.getGenresNameFromIds(type, card.genre_ids || []).slice(0, 2).join(', ');
        } catch (e) { return ''; }
    }

    function runtime(d) {
        var min = d.runtime || (d.episode_run_time && d.episode_run_time[0]) || 0;
        if (!min && d.number_of_seasons) return tr('andr_seasons') + ': ' + d.number_of_seasons;
        if (!min) return '';
        var h = Math.floor(min / 60), m = min % 60;
        return (h ? h + ' ' + tr('andr_h') + ' ' : '') + (m ? m + ' ' + tr('andr_m') : '');
    }

    /** Official title logo (TMDB images) for a card; calls done(url) only when one exists. */
    function titleLogo(card, size, done) {
        var type = card.media_type === 'tv' || card.name || card.original_name ? 'tv' : 'movie';
        var lang = sget('language', 'ru');
        Lampa.Api.sources.tmdb.get(type + '/' + card.id + '/images?include_image_language=' + lang + ',en,null', {}, function (json) {
            if (!json || !json.logos || !json.logos.length) return;
            var pick = json.logos.filter(function (l) { return l.iso_639_1 === lang; })[0] || json.logos.filter(function (l) { return l.iso_639_1 === 'en'; })[0] || json.logos[0];
            if (!pick || !pick.file_path || /\.svg$/i.test(pick.file_path)) return;
            done(Lampa.TMDB.image('t/p/' + size + pick.file_path));
        }, function () { }, { life: 1000 * 60 * 60 * 24 * 7 });
    }

    function backdrop(card, size) {
        var path = card.backdrop_path || card.poster_path;
        return path ? Lampa.TMDB.image('t/p/' + (size || 'w1280') + path) : '';
    }

    function poster(card) {
        return card.poster_path ? Lampa.TMDB.image('t/p/w300' + card.poster_path) : (card.img || '');
    }

    function openCard(card) {
        Lampa.Router.call('full', card);
    }

    /** Blue Button (the author's source plugin) component id, or '' when it is not installed. */
    var BB_ID = 'blue_button_next_v2_aggregator';
    function blueButton() {
        try { if (window.BB8 && window.BB8.COMPONENT_ID) return String(window.BB8.COMPONENT_ID); } catch (e) { }
        try { if (Lampa.Component && Lampa.Component.get && Lampa.Component.get(BB_ID)) return BB_ID; } catch (e) { }
        return '';
    }

    /**
     * «Watch»: straight to Blue Button's source list when it is installed;
     * otherwise opens the card and presses Lampa's own watch button there.
     */
    function watchCard(card) {
        if (!card) return;
        var id = blueButton();
        if (id) {
            Lampa.Activity.push({ url: '', title: card.title || card.name || 'BLUE-BUTTON', component: id, movie: card, page: 1 });
            return;
        }
        var done = false;
        var stop = function () { done = true; try { Lampa.Listener.remove('full', on); } catch (e) { } };
        var on = function (e) {
            if (done || !e || (e.type !== 'complite' && e.type !== 'complete')) return;
            stop();
            setTimeout(function () {
                try {
                    var r = e.object.activity.render();
                    var b = r.find('.button--play, .view--online, .view--torrent').filter(':visible').first();
                    if (b.length) b.trigger('hover:enter');
                } catch (x) { }
            }, 350);
        };
        Lampa.Listener.follow('full', on);
        setTimeout(function () { if (!done) stop(); }, 15000);
        openCard(card);
    }

    /** Minimal emitter compatible with Lampa's Emit interface (use/emit). */
    function Emitter() { this.components = []; }
    Emitter.prototype.use = function (m) { if (this.components.indexOf(m) < 0) this.components.push(m); };
    Emitter.prototype.emit = function (name) {
        var args = Array.prototype.slice.call(arguments, 1);
        var fn = 'on' + name.charAt(0).toUpperCase() + name.slice(1);
        var self = this;
        this.components.forEach(function (c) { if (typeof c[fn] === 'function') c[fn].apply(self, args); });
    };

    /* =====================================================================
       Icons (stroke icons, currentColor)
       ===================================================================== */

    function ic(path, vb) {
        return '<svg viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">' + path + '</svg>';
    }

    var I = {
        home: ic('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
        film: ic('<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M7 5l2 4M12 5l2 4M17 5l2 4"/>'),
        series: ic('<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 9h10M7 13h6"/>'),
        anime: ic('<path d="M5 4l3 4h8l3-4v9a7 7 0 0 1-14 0z"/><circle cx="9.5" cy="13" r="1"/><circle cx="14.5" cy="13" r="1"/><path d="M11 16.5h2"/>'),
        cartoon: ic('<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="6.5" r="2.5"/><circle cx="12" cy="13" r="7"/><circle cx="9.5" cy="12" r=".6"/><circle cx="14.5" cy="12" r=".6"/><path d="M10.5 15.5c.8.7 2.2.7 3 0"/>'),
        tv: ic('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 3 4 4 4-4"/>'),
        live: ic('<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>'),
        user: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
        bookmark: ic('<path d="M6 3h12v18l-6-4-6 4z"/>'),
        heart: ic('<path d="M12 20.5s-8-4.7-8-10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.6c0 5.6-8 10.3-8 10.3z"/>'),
        history: ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'),
        list: ic('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
        play: ic('<path d="M7 4v16l13-8z" fill="currentColor"/>'),
        playo: ic('<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z"/>'),
        download: ic('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'),
        sync: ic('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M4 4v4h4M20 20v-4h-4"/>'),
        bell: ic('<path d="M6 9a6 6 0 1 1 12 0c0 5 2 7 2 7H4s2-2 2-7M10 20a2 2 0 0 0 4 0"/>'),
        crown: ic('<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'),
        palette: ic('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-1.2-1-1.5-1-2.6 0-.9.7-1.7 1.7-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>'),
        layout: ic('<rect x="3" y="3" width="18" height="6" rx="1.5"/><rect x="3" y="12" width="18" height="4" rx="1.5"/><path d="M3 20h18"/>'),
        info: ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'),
        plus: ic('<path d="M12 5v14M5 12h14"/>'),
        check: ic('<path d="m5 12 5 5 9-10"/>'),
        puzzle: ic('<path d="M9 4h3a2 2 0 1 1 4 0h3v5a2 2 0 1 1 0 4v6h-5a2 2 0 1 0-4 0H5v-5a2 2 0 1 0 0-4V4z"/>'),
        trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
        power: ic('<path d="M12 3v9"/><path d="M6.3 6.3a8 8 0 1 0 11.4 0"/>'),
        dice: ic('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="8" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8" cy="16" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/>'),
        brush: ic('<path d="M14 4l6 6-8.5 8.5a3 3 0 0 1-4.2 0l-1.8-1.8a3 3 0 0 1 0-4.2z"/><path d="M4 20c1.5 0 3-1 3-3"/>'),
        cards: ic('<rect x="3" y="4" width="7" height="10" rx="1.5"/><rect x="14" y="4" width="7" height="10" rx="1.5"/><path d="M3 18h7M14 18h7"/>'),
        motion: ic('<path d="M4 12h9M4 7h5M4 17h5"/><circle cx="17" cy="12" r="3"/>'),
        left: ic('<path d="m15 5-7 7 7 7"/>'),
        right: ic('<path d="m9 5 7 7-7 7"/>'),
        up: ic('<path d="m5 15 7-7 7 7"/>'),
        down: ic('<path d="m5 9 7 7 7-7"/>'),
        chev: ic('<path d="m6 9 6 6 6-6"/>'),
        fire: ic('<path d="M12 3s5 4.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 1.5-4s.5 2.5 2.5 2.5C11 8 12 3 12 3z"/>'),
        trend: ic('<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
        star: ic('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>'),
        layers: ic('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
        smile: ic('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>'),
        grid: ic('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
        calendar: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
        edit: ic('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>'),
        reset: ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
        eye: ic('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
        eyeoff: ic('<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>'),
        logo: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="andrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--andr-accent-2)"/><stop offset="1" stop-color="var(--andr-accent)"/></linearGradient></defs><path d="M10 6.5c0-2.3 2.5-3.7 4.5-2.5l26 16.5c1.8 1.2 1.8 3.8 0 5L14.5 42c-2 1.2-4.5-.2-4.5-2.5z" fill="url(#andrg)"/><path d="M17 15.5v17L31 24z" fill="#0a0812" opacity=".55"/></svg>'
    };

    /* =====================================================================
       Translations (ru / uk / en, other languages fall back to en in Lampa)
       ===================================================================== */

    var LANG = {
        andr_home: ['Главная', 'Головна', 'Home'],
        andr_movies: ['Фильмы', 'Фільми', 'Movies'],
        andr_series: ['Сериалы', 'Серіали', 'Series'],
        andr_anime: ['Аниме', 'Аніме', 'Anime'],
        andr_cartoons: ['Мультфильмы', 'Мультфільми', 'Cartoons'],
        andr_tvonline: ['ТВ онлайн', 'ТБ онлайн', 'Live TV'],
        andr_streams: ['Трансляции', 'Трансляції', 'Streams'],
        andr_watch: ['Смотреть', 'Дивитися', 'Watch'],
        andr_to_list: ['В список', 'У список', 'Add to list'],
        andr_in_list: ['В списке', 'У списку', 'In list'],
        andr_details: ['Подробнее', 'Детальніше', 'Details'],
        andr_see_all: ['Смотреть всё', 'Дивитись усі', 'See all'],
        andr_chip_new: ['Новинки', 'Новинки', 'New'],
        andr_chip_popular: ['Популярное', 'Популярне', 'Popular'],
        andr_chip_top: ['Высокий рейтинг', 'Високий рейтинг', 'Top rated'],
        andr_chip_collections: ['Коллекции', 'Колекції', 'Collections'],
        andr_chip_genres: ['По жанрам', 'За жанрами', 'By genre'],
        andr_chip_picks: ['Подборки', 'Підбірки', 'Picks'],
        andr_chip_soon: ['Скоро', 'Незабаром', 'Coming soon'],
        andr_popular_on: ['Популярное на', 'Популярне на', 'Popular on'],
        andr_pf_ua: ['Украинские платформы', 'Українські платформи', 'Ukrainian platforms'],
        andr_pf_world: ['Международные платформы', 'Міжнародні платформи', 'International platforms'],
        andr_pf_ru: ['Русскоязычные платформы', 'Російськомовні платформи', 'Russian-language platforms'],
        andr_pf_region: ['регион', 'регіон', 'region'],
        andr_layout: ['Форма карточек (везде)', 'Форма карток (всюди)', 'Card shape (everywhere)'],
        andr_layout_wide: ['Горизонтальные (кадр + логотип)', 'Горизонтальні (кадр + логотип)', 'Horizontal (still + logo)'],
        andr_layout_poster: ['Вертикальные (постеры)', 'Вертикальні (постери)', 'Vertical (posters)'],
        andr_hero_size: ['Главный баннер: размер', 'Головний банер: розмір', 'Main banner: size'],
        andr_hero_size_text: ['Большой баннер вверху главной. Чем меньше, тем выше поднимаются ряды с фильмами', 'Великий банер угорі головної. Що менший, то вище піднімаються ряди з фільмами', 'The big banner on top of home. Smaller lifts the rows up'],
        andr_hero_big: ['Большой', 'Великий', 'Big'],
        andr_hero_medium: ['Средний', 'Середній', 'Medium'],
        andr_hero_small: ['Маленький', 'Маленький', 'Small'],
        andr_hero_mini: ['Мини', 'Міні', 'Mini'],
        andr_hero_shape: ['Главный баннер: форма', 'Головний банер: форма', 'Main banner: shape'],
        andr_hero_full: ['На всю ширину', 'На всю ширину', 'Full width'],
        andr_hero_card: ['Карточка с углами', 'Картка з кутами', 'Rounded card'],
        andr_wide_size: ['Размер горизонтальных карточек', 'Розмір горизонтальних карток', 'Wide card size'],
        andr_wide_size_text: ['Чем меньше, тем больше карточек помещается в ряд', 'Що менші, то більше карток вміщується в ряд', 'Smaller cards fit more in a row'],
        andr_wide_big: ['Большие · 4', 'Великі · 4', 'Big · 4'],
        andr_wide_normal: ['Средние · 5', 'Середні · 5', 'Medium · 5'],
        andr_wide_small: ['Маленькие · 6', 'Маленькі · 6', 'Small · 6'],
        andr_wide_mini: ['Мини · 7', 'Міні · 7', 'Mini · 7'],
        andr_s_omdb: ['Ключ OMDb (рейтинг IMDb)', 'Ключ OMDb (рейтинг IMDb)', 'OMDb key (IMDb rating)'],
        andr_s_omdb_d: ['Бесплатно: omdbapi.com/apikey.aspx. Без ключа рейтинг IMDb берётся с imdbapi.dev, если он доступен в вашей сети.', 'Безкоштовно: omdbapi.com/apikey.aspx. Без ключа рейтинг IMDb береться з imdbapi.dev, якщо він доступний у вашій мережі.', 'Free: omdbapi.com/apikey.aspx. Without a key the IMDb rating comes from imdbapi.dev when reachable.'],
        andr_s_kp: ['Ключ Kinopoisk API (рейтинг КП)', 'Ключ Kinopoisk API (рейтинг КП)', 'Kinopoisk API key (KP rating)'],
        andr_s_kp_d: ['Бесплатно: kinopoiskapiunofficial.tech. Даёт рейтинги КиноПоиска и IMDb.', 'Безкоштовно: kinopoiskapiunofficial.tech. Дає рейтинги КіноПошуку та IMDb.', 'Free: kinopoiskapiunofficial.tech. Gives Kinopoisk and IMDb ratings.'],
        andr_popular_now: ['Популярное сейчас', 'Популярне зараз', 'Popular now'],
        andr_pf_site: ['по данным сайта', 'за даними сайту', 'from the website'],
        andr_pf_originals: ['сериалы сервиса', 'серіали сервісу', 'own series'],
        andr_r_ua_movies: ['Новинки украинского кино', 'Новинки українського кіно', 'New Ukrainian movies'],
        andr_r_ua_tv: ['Украинские сериалы', 'Українські серіали', 'Ukrainian series'],
        andr_r_ru_movies: ['Новинки российского кино', 'Новинки російського кіно', 'New Russian movies'],
        andr_r_ru_tv: ['Российские сериалы', 'Російські серіали', 'Russian series'],
        andr_r_us_movies: ['Новинки кино США', 'Новинки кіно США', 'New US movies'],
        andr_r_eu_movies: ['Европейское кино', 'Європейське кіно', 'European cinema'],
        andr_r_kr_tv: ['Корейские дорамы', 'Корейські дорами', 'Korean dramas'],
        andr_r_tr_tv: ['Турецкие сериалы', 'Турецькі серіали', 'Turkish series'],
        andr_r_year_hits: ['Хиты года', 'Хіти року', 'Hits of the year'],
        andr_t_ua: ['Украинские стриминги и каналы', 'Українські стрімінги та канали', 'Ukrainian streaming & channels'],
        andr_t_ru: ['Российские стриминги', 'Російські стрімінги', 'Russian streaming'],
        andr_t_world: ['Мировые стриминги', 'Світові стрімінги', 'Global streaming'],
        andr_t_studios: ['Киностудии', 'Кіностудії', 'Film studios'],
        andr_t_kids: ['Детские каналы', 'Дитячі канали', 'Kids channels'],
        andr_t_mine: ['Мои сервисы', 'Мої сервіси', 'My services'],
        andr_cz_services: ['Стриминги', 'Стрімінги', 'Streaming'],
        andr_cz_menu: ['Меню и логотип', 'Меню і логотип', 'Menu and logo'],
        andr_mine_svc_text: ['Нажмите на сервис: скрыть, переставить, переименовать, свой логотип или цвет плитки. Галочка — показывается.', 'Натисніть на сервіс: сховати, переставити, перейменувати, свій логотип або колір плитки. Галочка — показується.', 'Select a service to hide, move, rename it or set its own logo or tile colour. Checked = shown.'],
        andr_mine_row: ['Ряд на главной', 'Ряд на головній', 'Row on home'],
        andr_mine_show: ['Показывать', 'Показувати', 'Show'],
        andr_mine_hide: ['Скрыть', 'Сховати', 'Hide'],
        andr_mine_left: ['← Раньше', '← Раніше', '← Earlier'],
        andr_mine_right: ['Позже →', 'Пізніше →', 'Later →'],
        andr_mine_rename: ['Переименовать', 'Перейменувати', 'Rename'],
        andr_mine_logo: ['Свой логотип', 'Свій логотип', 'Own logo'],
        andr_mine_color: ['Цвет плитки', 'Колір плитки', 'Tile colour'],
        andr_mine_reset: ['Сбросить', 'Скинути', 'Reset'],
        andr_mine_delete: ['Удалить', 'Видалити', 'Delete'],
        andr_mine_add: ['Добавить свой сервис', 'Додати свій сервіс', 'Add own service'],
        andr_mine_add_name: ['Название сервиса', 'Назва сервісу', 'Service name'],
        andr_mine_add_net: ['ID сети TMDB (необязательно, например 213 = Netflix)', 'ID мережі TMDB (необов\'язково, напр. 213 = Netflix)', 'TMDB network ID (optional, e.g. 213 = Netflix)'],
        andr_mine_reset_all: ['Сбросить всё в этом разделе', 'Скинути все в цьому розділі', 'Reset everything here'],
        andr_mine_logo_row: ['Логотип в шапке', 'Логотип у шапці', 'Header logo'],
        andr_mine_logo_text: ['Текст', 'Текст', 'Text'],
        andr_mine_logo_img: ['Своя картинка', 'Своя картинка', 'Own picture'],
        andr_mine_logo_ver: ['Версия', 'Версія', 'Version'],
        andr_mine_menu_row: ['Пункты меню', 'Пункти меню', 'Menu items'],
        andr_mine_menu_text: ['Нажмите на пункт: переименовать, сменить иконку, переставить', 'Натисніть на пункт: перейменувати, змінити іконку, переставити', 'Select an item to rename it, change its icon or move it'],
        andr_mine_icon: ['Иконка', 'Іконка', 'Icon'],
        andr_mine_quick: ['Быстрый доступ', 'Швидкий доступ', 'Quick access'],
        andr_mine_quick_text: ['Плитки 16:9 на главной: скрыть или переставить', 'Плитки 16:9 на головній: сховати або переставити', '16:9 tiles on home: hide or move'],
        andr_services: ['Стриминги', 'Стрімінги', 'Streaming'],
        andr_t_site: ['Популярное на сайте', 'Популярне на сайті', 'Popular on the website'],
        andr_t_new_tv: ['Новые сериалы', 'Нові серіали', 'New series'],
        andr_t_pop_tv: ['Популярные сериалы', 'Популярні серіали', 'Popular series'],
        andr_t_best_tv: ['Лучшие сериалы', 'Найкращі серіали', 'Best series'],
        andr_t_pop_movies: ['Популярные фильмы', 'Популярні фільми', 'Popular movies'],
        andr_t_new_movies: ['Новинки', 'Новинки', 'New releases'],
        andr_t_best_movies: ['Лучшие фильмы', 'Найкращі фільми', 'Best movies'],
        andr_t_studio_tv: ['Сериалы студии', 'Серіали студії', 'Studio series'],
        andr_t_originals: ['Оригинальные сериалы', 'Оригінальні серіали', 'Original series'],
        andr_r_horror_new: ['Свежие ужасы', 'Свіжі жахи', 'Fresh horror'],
        andr_r_comedy_new: ['Новые комедии', 'Нові комедії', 'New comedies'],
        andr_r_scifi: ['Фантастика последних лет', 'Фантастика останніх років', 'Recent sci-fi'],
        andr_r_crime_tv: ['Криминальные сериалы', 'Кримінальні серіали', 'Crime series'],
        andr_r_mini_tv: ['Мини-сериалы на вечер', 'Мінісеріали на вечір', 'Miniseries for tonight'],
        andr_r_docs: ['Документальное кино', 'Документальне кіно', 'Documentaries'],
        andr_r_90s: ['Классика 90-х', 'Класика 90-х', '90s classics'],
        andr_r_2010s: ['Лучшее 2010-х', 'Найкраще 2010-х', 'Best of the 2010s'],
        andr_r_gb_tv: ['Британские сериалы', 'Британські серіали', 'British series'],
        andr_r_es_tv: ['Испанские сериалы', 'Іспанські серіали', 'Spanish series'],
        andr_r_soon: ['Скоро в кино', 'Скоро в кіно', 'Coming soon'],
        andr_r_anime_new: ['Новое аниме', 'Нове аніме', 'New anime'],
        andr_pf_nodata_title: ['Нет открытых данных', 'Немає відкритих даних', 'No open data'],
        andr_pf_nodata_text: ['TMDB/JustWatch не публикует каталог этого сервиса. Нажмите, чтобы подключить свой источник (URL JSON в формате TMDB).', 'TMDB/JustWatch не публікує каталог цього сервісу. Натисніть, щоб підключити власне джерело (URL JSON у форматі TMDB).', 'TMDB/JustWatch does not publish this service catalog. Press to connect your own source (JSON URL in TMDB format).'],
        andr_pf_error: ['Источник недоступен', 'Джерело недоступне', 'Source unavailable'],
        andr_pf_error_text: ['Не удалось загрузить данные. Проверьте сеть или адрес источника.', 'Не вдалося завантажити дані. Перевірте мережу або адресу джерела.', 'Failed to load data. Check the network or the source URL.'],
        andr_twitch_title: ['Популярные трансляции Twitch', 'Популярні трансляції Twitch', 'Popular Twitch streams'],
        andr_twitch_connect: ['Подключите Twitch', 'Підключіть Twitch', 'Connect Twitch'],
        andr_twitch_connect_text: ['Для официального Twitch API нужен Client ID и токен (или Client Secret). Нажмите, чтобы открыть настройки ANDRPROD.', 'Для офіційного Twitch API потрібні Client ID і токен (або Client Secret). Натисніть, щоб відкрити налаштування ANDRPROD.', 'The official Twitch API needs a Client ID and a token (or Client Secret). Press to open ANDRPROD settings.'],
        andr_viewers: ['зрителей', 'глядачів', 'viewers'],
        andr_load_more: ['Загрузить ещё', 'Завантажити ще', 'Load more'],
        andr_language: ['Язык', 'Мова', 'Language'],
        andr_all: ['Все', 'Усі', 'All'],
        andr_profile: ['Мой профиль', 'Мій профіль', 'My profile'],
        andr_bookmarks: ['Закладки', 'Закладки', 'Bookmarks'],
        andr_history: ['История просмотра', 'Історія перегляду', 'Watch history'],
        andr_lists: ['Мои списки', 'Мої списки', 'My lists'],
        andr_continue: ['Продолжить просмотр', 'Продовжити перегляд', 'Continue watching'],
        andr_downloads: ['Загрузки', 'Завантаження', 'Downloads'],
        andr_sync: ['Синхронизация', 'Синхронізація', 'Sync'],
        andr_notifications: ['Уведомления', 'Сповіщення', 'Notifications'],
        andr_subscription: ['Подписка', 'Підписка', 'Subscription'],
        andr_nav_items: ['Пункты верхнего меню (отметьте нужные)', 'Пункти верхнього меню (позначте потрібні)', 'Top menu items (tick the ones you need)'],
        andr_customize: ['Кастомизация', 'Кастомізація', 'Customization'],
        andr_home_layout: ['Умная главная', 'Розумна головна', 'Smart home'],
        andr_edit_profile: ['Редактировать профиль', 'Редагувати профіль', 'Edit profile'],
        andr_to_lists: ['К спискам', 'До списків', 'Go to lists'],
        andr_online: ['В сети', 'У мережі', 'Online'],
        andr_offline: ['Не в сети', 'Не в мережі', 'Offline'],
        andr_guest: ['Гость', 'Гість', 'Guest'],
        andr_name: ['Имя', "Ім'я", 'Name'],
        andr_nick: ['Никнейм', 'Нікнейм', 'Nickname'],
        andr_avatar_url: ['Фото профиля (URL)', 'Фото профілю (URL)', 'Profile photo (URL)'],
        andr_avatar_file: ['Фото из файлов / галереи', 'Фото з файлів / галереї', 'Photo from files / gallery'],
        andr_avatar_file_text: ['Выбрать изображение на устройстве', 'Вибрати зображення на пристрої', 'Pick an image on this device'],
        andr_avatar_remove: ['Убрать фото', 'Прибрати фото', 'Remove photo'],
        andr_avatar_local: ['Своё фото', 'Власне фото', 'Own photo'],
        andr_avatar_saved: ['Фото профиля обновлено', 'Фото профілю оновлено', 'Profile photo updated'],
        andr_avatar_fail: ['Не удалось открыть изображение', 'Не вдалося відкрити зображення', 'Could not open the image'],
        andr_open_all: ['Открыть полностью', 'Відкрити повністю', 'Open full list'],
        andr_empty: ['Здесь пока пусто', 'Тут поки порожньо', 'Nothing here yet'],
        andr_friends: ['Друзья', 'Друзі', 'Friends'],
        andr_cub_profile: ['Сменить профиль CUB', 'Змінити профіль CUB', 'Switch CUB profile'],
        andr_cub_account: ['Аккаунт CUB', 'Акаунт CUB', 'CUB account'],
        andr_cub_none: ['Вход в CUB не выполнен — закладки и история хранятся только на этом устройстве.', 'Вхід у CUB не виконано — закладки та історія зберігаються лише на цьому пристрої.', 'Not signed in to CUB — bookmarks and history are stored only on this device.'],
        andr_cub_sync_on: ['Синхронизация включена: закладки, история и таймкоды синхронизируются через CUB.', 'Синхронізацію увімкнено: закладки, історія й таймкоди синхронізуються через CUB.', 'Sync is on: bookmarks, history and timecodes sync through CUB.'],
        andr_cub_sync_off: ['Вы вошли в CUB, но синхронизация выключена в настройках аккаунта.', 'Ви увійшли в CUB, але синхронізацію вимкнено в налаштуваннях акаунта.', 'Signed in to CUB, but sync is turned off in account settings.'],
        andr_open_account: ['Настройки аккаунта', 'Налаштування акаунта', 'Account settings'],
        andr_premium_on: ['CUB Premium активен, осталось дней:', 'CUB Premium активний, залишилось днів:', 'CUB Premium is active, days left:'],
        andr_premium_off: ['CUB Premium не активен.', 'CUB Premium не активний.', 'CUB Premium is not active.'],
        andr_premium_more: ['О CUB Premium', 'Про CUB Premium', 'About CUB Premium'],
        andr_torrserver: ['Загрузки работают через TorrServer — список торрентов, добавленных в ваш сервер.', 'Завантаження працюють через TorrServer — список торентів, доданих у ваш сервер.', 'Downloads work through TorrServer — the list of torrents added to your server.'],
        andr_torrserver_open: ['Мои торренты', 'Мої торенти', 'My torrents'],
        andr_torrserver_settings: ['Настроить TorrServer', 'Налаштувати TorrServer', 'Set up TorrServer'],
        andr_torrents_off: ['Торренты отключены в этой сборке Lampa.', 'Торенти вимкнено в цій збірці Lampa.', 'Torrents are disabled in this Lampa build.'],
        andr_notice_text: ['Уведомления Lampa и CUB: новые серии, озвучки и сообщения.', 'Сповіщення Lampa і CUB: нові серії, озвучки та повідомлення.', 'Lampa and CUB notifications: new episodes, voiceovers and messages.'],
        andr_notice_open: ['Открыть уведомления', 'Відкрити сповіщення', 'Open notifications'],
        andr_theme: ['Тема', 'Тема', 'Theme'],
        andr_theme_dark: ['Тёмная', 'Темна', 'Dark'],
        andr_theme_light: ['Светлая', 'Світла', 'Light'],
        andr_theme_system: ['Системная', 'Системна', 'System'],
        andr_palette: ['Цвет акцента', 'Колір акценту', 'Accent color'],
        andr_c_violet: ['Фиолетовый', 'Фіолетовий', 'Violet'],
        andr_c_blue: ['Синий', 'Синій', 'Blue'],
        andr_c_cyan: ['Голубой', 'Блакитний', 'Cyan'],
        andr_c_green: ['Зелёный', 'Зелений', 'Green'],
        andr_c_orange: ['Оранжевый', 'Помаранчевий', 'Orange'],
        andr_c_pink: ['Розовый', 'Рожевий', 'Pink'],
        andr_c_custom: ['Свой цвет', 'Свій колір', 'Custom'],
        andr_background: ['Фон', 'Фон', 'Background'],
        andr_bg_default: ['Стандартный', 'Стандартний', 'Default'],
        andr_bg_space: ['Космос', 'Космос', 'Space'],
        andr_bg_mountains: ['Горы', 'Гори', 'Mountains'],
        andr_bg_cinema: ['Кинематографический', 'Кінематографічний', 'Cinematic'],
        andr_bg_abstract: ['Абстрактный', 'Абстрактний', 'Abstract'],
        andr_bg_custom: ['Своё изображение', 'Власне зображення', 'Custom image'],
        andr_cards: ['Карточки', 'Картки', 'Cards'],
        andr_cards_modern: ['Современные', 'Сучасні', 'Modern'],
        andr_cards_minimal: ['Минималистичные', 'Мінімалістичні', 'Minimal'],
        andr_cards_classic: ['Классические', 'Класичні', 'Classic'],
        andr_radius: ['Скругление карточек', 'Заокруглення карток', 'Card radius'],
        andr_glow: ['Интенсивность свечения', 'Інтенсивність світіння', 'Glow intensity'],
        andr_panel: ['Прозрачность панелей', 'Прозорість панелей', 'Panel opacity'],
        andr_poster: ['Размер постеров', 'Розмір постерів', 'Poster size'],
        andr_density: ['Плотность интерфейса', 'Щільність інтерфейсу', 'Density'],
        andr_density_compact: ['Компактная', 'Компактна', 'Compact'],
        andr_density_normal: ['Обычная', 'Звичайна', 'Normal'],
        andr_density_comfortable: ['Просторная', 'Простора', 'Comfortable'],
        andr_anim: ['Анимации', 'Анімації', 'Animations'],
        andr_anim_speed: ['Скорость анимаций', 'Швидкість анімацій', 'Animation speed'],
        andr_on: ['Вкл', 'Увімк', 'On'],
        andr_off: ['Выкл', 'Вимк', 'Off'],
        andr_reset_style: ['Сбросить оформление', 'Скинути оформлення', 'Reset appearance'],
        andr_reset_done: ['Оформление сброшено', 'Оформлення скинуто', 'Appearance reset'],
        andr_layout_text: ['Скрывайте, показывайте и переставляйте подборки главной. Порядок сохраняется отдельно для каждого профиля.', 'Приховуйте, показуйте й переставляйте підбірки головної. Порядок зберігається окремо для кожного профілю.', 'Hide, show and reorder home rows. The order is saved per profile.'],
        andr_layout_empty: ['Откройте главную один раз, чтобы получить список подборок.', 'Відкрийте головну один раз, щоб отримати список підбірок.', 'Open the home screen once to get the list of rows.'],
        andr_layout_reset: ['Стандартный порядок', 'Стандартний порядок', 'Default order'],
        andr_layout_saved: ['Главная обновится при возврате на неё', 'Головна оновиться при поверненні на неї', 'Home will refresh when you return to it'],
        andr_settings: ['ANDRPROD', 'ANDRPROD', 'ANDRPROD'],
        andr_s_enable: ['Включить интерфейс ANDRPROD', 'Увімкнути інтерфейс ANDRPROD', 'Enable ANDRPROD interface'],
        andr_s_enable_text: ['после переключения Lampa перезапустится', 'після перемикання Lampa перезапуститься', 'Lampa restarts after switching'],
        andr_s_restart: ['Lampa перезапускается…', 'Lampa перезапускається…', 'Restarting Lampa…'],
        andr_trailer_tap: ['Трейлер', 'Трейлер', 'Trailer'],
        andr_s_region: ['Регион стриминговых подборок', 'Регіон стрімінгових підбірок', 'Streaming rows region'],
        andr_s_plugins: ['Другие интерфейсы и плагины', 'Інші інтерфейси та плагіни', 'Other interfaces and plugins'],
        andr_pl_ifaces: ['Другие интерфейсы', 'Інші інтерфейси', 'Other interfaces'],
        andr_pl_ifaces_text: ['Плагины, которые меняют вид Lampa (темы, Netflix/Apple TV-стили и т. п.). Вместе с ANDRPROD они могут спорить за оформление. С автовыключением ANDRPROD выключает все другие интерфейсы и плагины-подборки (ряды на главной) — по коду и по названию. Ваши плагины (fikus-sup4ik, Blue Button) не трогаются никогда. Ничего не удаляет. Включить обратно можно кнопкой у плагина; если плагин попал сюда по ошибке, нажмите «Не интерфейс».', 'Плагіни, що змінюють вигляд Lampa (теми, Netflix/Apple TV-стилі тощо). Разом з ANDRPROD вони можуть конфліктувати за оформлення. З автовимкненням ANDRPROD вимикає всі інші інтерфейси і плагіни-добірки (ряди на головній) — за кодом і за назвою. Ваші плагіни (fikus-sup4ik, Blue Button) не чіпаються ніколи. Нічого не видаляє. Увімкнути назад можна кнопкою біля плагіна; якщо плагін потрапив сюди помилково, натисніть «Не інтерфейс».', 'Plugins that change how Lampa looks (themes, Netflix/Apple TV styles…). They may fight with ANDRPROD over the design. With auto turn-off ANDRPROD switches off all other interfaces and collection plugins (home rows), by code and by name. The author’s own plugins (fikus-sup4ik, Blue Button) are never touched. Nothing is deleted. Turn one back on with its button; if a plugin is here by mistake, press «Not an interface».'],
        andr_pl_others: ['Остальные плагины', 'Інші плагіни', 'Other plugins'],
        andr_pl_is_iface: ['Это интерфейс', 'Це інтерфейс', 'It is an interface'],
        andr_pl_not_iface: ['Не интерфейс', 'Не інтерфейс', 'Not an interface'],
        andr_pl_scanning: ['Проверяю плагины…', 'Перевіряю плагіни…', 'Checking plugins…'],
        andr_pl_no_ifaces: ['Других интерфейсов не найдено. Если какой-то плагин всё же меняет вид, нажмите у него «Это интерфейс».', 'Інших інтерфейсів не знайдено. Якщо якийсь плагін усе ж змінює вигляд, натисніть у нього «Це інтерфейс».', 'No other interfaces found. If a plugin does change the look, press "It is an interface" on it.'],
        andr_pl_open_ext: ['Открыть «Расширения»', 'Відкрити «Розширення»', 'Open Extensions'],
        andr_pl_warn: ['Включён другой интерфейс', 'Увімкнено інший інтерфейс', 'Another interface is on'],
        andr_pl_warn_where: ['Выключить: Профиль → Плагины', 'Вимкнути: Профіль → Плагіни', 'Turn off: Profile → Plugins'],
        andr_plugins: ['Плагины', 'Плагіни', 'Plugins'],
        andr_pl_text: ['Здесь можно выключить или удалить другие плагины — например, другой интерфейс, который спорит с ANDRPROD. Изменения вступают в силу после перезапуска Lampa.', 'Тут можна вимкнути або видалити інші плагіни — наприклад, інший інтерфейс, що конфліктує з ANDRPROD. Зміни діють після перезапуску Lampa.', 'Turn off or remove other plugins here, e.g. another interface that conflicts with ANDRPROD. Changes apply after Lampa restarts.'],
        andr_pl_off_others: ['Выключить все другие', 'Вимкнути всі інші', 'Turn off all others'],
        andr_pl_rm_others: ['Удалить все другие', 'Видалити всі інші', 'Remove all others'],
        andr_pl_auto_on: ['Автовыключение интерфейсов и подборок: вкл', 'Автовимкнення інтерфейсів і добірок: увімк', 'Auto turn-off of interfaces and collections: on'],
        andr_pl_auto_off: ['Автовыключение интерфейсов и подборок: выкл', 'Автовимкнення інтерфейсів і добірок: вимк', 'Auto turn-off of interfaces and collections: off'],
        andr_pl_auto_done: ['ANDRPROD выключил другие интерфейсы и подборки', 'ANDRPROD вимкнув інші інтерфейси і добірки', 'ANDRPROD turned off other interfaces and collections'],
        andr_pl_restored: ['ANDRPROD снова включил ваши плагины', 'ANDRPROD знову увімкнув ваші плагіни', 'ANDRPROD turned your plugins back on'],
        andr_pl_later: ['Позже', 'Пізніше', 'Later'],
        andr_pl_uninstall: ['Удалить ANDRPROD', 'Видалити ANDRPROD', 'Remove ANDRPROD'],
        andr_pl_uninstall_q: ['Удалить ANDRPROD и включить обратно интерфейсы, которые он выключил?', 'Видалити ANDRPROD і ввімкнути назад інтерфейси, які він вимкнув?', 'Remove ANDRPROD and turn back on the interfaces it turned off?'],
        andr_pl_off_iface: ['Выключить все интерфейсы', 'Вимкнути всі інтерфейси', 'Turn off all interfaces'],
        andr_pl_on_all: ['Включить все', 'Увімкнути всі', 'Turn all on'],
        andr_pl_restart: ['Перезапустить Lampa', 'Перезапустити Lampa', 'Restart Lampa'],
        andr_pl_restart_need: ['Изменения сохранены. Перезапустите Lampa, чтобы они вступили в силу.', 'Зміни збережено. Перезапустіть Lampa, щоб вони набули чинності.', 'Saved. Restart Lampa to apply.'],
        andr_pl_off: ['Выключить', 'Вимкнути', 'Turn off'],
        andr_pl_on: ['Включить', 'Увімкнути', 'Turn on'],
        andr_pl_remove: ['Удалить', 'Видалити', 'Remove'],
        andr_pl_self: ['этот плагин', 'цей плагін', 'this plugin'],
        andr_pl_iface: ['интерфейс', 'інтерфейс', 'interface'],
        andr_pl_disabled: ['выключен', 'вимкнено', 'off'],
        andr_pl_failed: ['не загрузился', 'не завантажився', 'failed to load'],
        andr_pl_none: ['Других плагинов нет.', 'Інших плагінів немає.', 'No other plugins.'],
        andr_pl_account: ['Из аккаунта CUB', 'З акаунта CUB', 'From the CUB account'],
        andr_pl_account_text: ['Эти плагины подключены в аккаунте CUB и загружаются с сервера. Выключаются они в Lampa: Настройки → Расширения или на сайте cub.red.', 'Ці плагіни підключені в акаунті CUB і завантажуються з сервера. Вимикаються вони в Lampa: Налаштування → Розширення або на сайті cub.red.', 'These come from the CUB account and are loaded from its server. Turn them off in Lampa: Settings → Extensions, or on cub.red.'],
        andr_pl_confirm_rm: ['Удалить плагин?', 'Видалити плагін?', 'Remove the plugin?'],
        andr_pl_confirm_rm_all: ['Удалить все плагины, кроме ANDRPROD?', 'Видалити всі плагіни, крім ANDRPROD?', 'Remove all plugins except ANDRPROD?'],
        andr_yes: ['Да', 'Так', 'Yes'],
        andr_no: ['Отмена', 'Скасувати', 'Cancel'],
        andr_pl_noself: ['ANDRPROD не нашёл себя в списке, поэтому общие кнопки не трогают плагины с неизвестным адресом. Выключайте их по одному.', 'ANDRPROD не знайшов себе у списку, тому загальні кнопки не чіпають плагіни з невідомою адресою. Вимикайте їх по одному.', 'ANDRPROD could not find itself in the list, so bulk buttons skip unknown plugins. Turn them off one by one.'],
        andr_s_logo: ['Свой логотип (URL картинки)', 'Власний логотип (URL зображення)', 'Custom logo (image URL)'],
        andr_s_twitch_id: ['Twitch Client ID', 'Twitch Client ID', 'Twitch Client ID'],
        andr_s_twitch_token: ['Twitch OAuth токен (необязательно)', 'Twitch OAuth токен (необовʼязково)', 'Twitch OAuth token (optional)'],
        andr_s_twitch_secret: ['Twitch Client Secret (для app-токена)', 'Twitch Client Secret (для app-токена)', 'Twitch Client Secret (app token)'],
        andr_s_twitch_lang: ['Язык трансляций Twitch (ru, uk, en…)', 'Мова трансляцій Twitch (ru, uk, en…)', 'Twitch stream language (ru, uk, en…)'],
        andr_s_source: ['Источник для', 'Джерело для', 'Source for'],
        andr_s_open_settings: ['Открыть настройки ANDRPROD', 'Відкрити налаштування ANDRPROD', 'Open ANDRPROD settings'],
        andr_s_open_profile: ['Открыть профиль', 'Відкрити профіль', 'Open profile'],
        andr_s_open_custom: ['Открыть кастомизацию', 'Відкрити кастомізацію', 'Open customization'],
        andr_iptv_missing: ['IPTV-плагин не установлен. Откройте «Расширения», чтобы добавить его.', 'IPTV-плагін не встановлено. Відкрийте «Розширення», щоб додати його.', 'No IPTV plugin installed. Open Extensions to add one.'],
        andr_extensions: ['Расширения', 'Розширення', 'Extensions'],
        andr_added: ['Добавлено в закладки', 'Додано в закладки', 'Added to bookmarks'],
        andr_removed: ['Удалено из закладок', 'Видалено із закладок', 'Removed from bookmarks'],
        andr_list_like: ['Нравится', 'Подобається', 'Liked'],
        andr_list_wath: ['Позже', 'Пізніше', 'Later'],
        andr_list_look: ['Смотрю', 'Дивлюся', 'Watching'],
        andr_list_viewed: ['Просмотрено', 'Переглянуто', 'Viewed'],
        andr_list_scheduled: ['Запланировано', 'Заплановано', 'Scheduled'],
        andr_list_continued: ['Продолжение', 'Продовження', 'Continued'],
        andr_list_thrown: ['Брошено', 'Кинуто', 'Dropped'],
        andr_r_popular_movies: ['Популярные фильмы', 'Популярні фільми', 'Popular movies'],
        andr_r_new_movies: ['Новинки кино', 'Новинки кіно', 'New in cinemas'],
        andr_r_best_movies: ['Лучшие фильмы всех времён', 'Найкращі фільми всіх часів', 'Best movies of all time'],
        andr_r_most_watched: ['Самые просматриваемые', 'Найпопулярніші за переглядами', 'Most watched'],
        andr_r_week: ['Популярное за неделю', 'Популярне за тиждень', 'Popular this week'],
        andr_r_month: ['Популярное за месяц', 'Популярне за місяць', 'Popular this month'],
        andr_r_upcoming: ['Скоро выйдет', 'Незабаром вийде', 'Coming soon'],
        andr_r_popular_tv: ['Популярные сериалы', 'Популярні серіали', 'Popular series'],
        andr_r_new_tv: ['Новые сериалы', 'Нові серіали', 'New series'],
        andr_r_on_air: ['Продолжения сериалов', 'Продовження серіалів', 'Series returning'],
        andr_r_top_tv: ['Самые рейтинговые', 'Найрейтинговіші', 'Top rated series'],
        andr_r_mini: ['Популярные мини-сериалы', 'Популярні міні-серіали', 'Popular miniseries'],
        andr_r_popular_cartoons: ['Популярные мультфильмы', 'Популярні мультфільми', 'Popular cartoons'],
        andr_r_new_cartoons: ['Новинки мультфильмов', 'Новинки мультфільмів', 'New cartoons'],
        andr_r_best_cartoons: ['Лучшие мультфильмы', 'Найкращі мультфільми', 'Best cartoons'],
        andr_r_family: ['Семейное кино', 'Сімейне кіно', 'Family movies'],
        andr_r_cartoon_series: ['Мультсериалы', 'Мультсеріали', 'Animated series'],
        andr_r_popular_anime: ['Популярное аниме', 'Популярне аніме', 'Popular anime'],
        andr_r_new_anime: ['Новинки аниме', 'Новинки аніме', 'New anime'],
        andr_r_ongoing_anime: ['Продолжающиеся сезоны', 'Поточні сезони', 'Ongoing seasons'],
        andr_r_best_anime: ['Лучшее аниме всех времён', 'Найкраще аніме всіх часів', 'Best anime of all time'],
        andr_r_anime_movies: ['Аниме-фильмы', 'Аніме-фільми', 'Anime movies'],
        andr_r_top_tmdb: ['Топ TMDB', 'Топ TMDB', 'Top TMDB'],
        andr_r_top_tmdb_tv: ['Топ TMDB: сериалы', 'Топ TMDB: серіали', 'Top TMDB: series'],
        andr_r_top_imdb: ['Топ IMDb', 'Топ IMDb', 'Top IMDb'],
        andr_r_high: ['Высокий рейтинг', 'Високий рейтинг', 'Highly rated'],
        andr_r_recommend: ['Рекомендации для вас', 'Рекомендації для вас', 'Recommended for you'],
        andr_r_recommend_by: ['Потому что вы смотрели', 'Бо ви дивилися', 'Because you watched'],
        andr_row_hero: ['ANDRPROD: баннер', 'ANDRPROD: банер', 'ANDRPROD: banner'],
        andr_row_new: ['ANDRPROD: новинки кино', 'ANDRPROD: новинки кіно', 'ANDRPROD: new in cinemas'],
        andr_row_continue: ['ANDRPROD: продолжить просмотр', 'ANDRPROD: продовжити перегляд', 'ANDRPROD: continue watching'],
        andr_h: ['ч', 'год', 'h'],
        andr_m: ['мин', 'хв', 'm'],
        andr_left: ['Осталось', 'Залишилось', 'Left'],
        andr_seasons: ['Сезонов', 'Сезонів', 'Seasons'],
        andr_tv_short: ['Сериал', 'Серіал', 'Series'],
        andr_cz_look: ['Оформление', 'Оформлення', 'Appearance'],
        andr_cz_cards: ['Карточки', 'Картки', 'Cards'],
        andr_cz_head: ['Шапка и меню', 'Шапка і меню', 'Header and menu'],
        andr_cz_speed: ['Анимация и скорость', 'Анімація і швидкодія', 'Animation and speed'],
        andr_cz_motion: ['Анимация', 'Анімація', 'Animation'],
        andr_cz_full: ['Страница фильма', 'Сторінка фільму', 'Title page'],
        andr_cz_creator: ['Режим автора', 'Режим автора', 'Creator mode'],
        andr_cz_reset: ['Сброс', 'Скидання', 'Reset'],
        andr_cz_icons: ['Иконки и запуск', 'Іконки і запуск', 'Icons and startup'],
        andr_s_icons_text: ['Иконки меню, плитки 16:9, анимация запуска', 'Іконки меню, плитки 16:9, анімація запуску', 'Menu icons, 16:9 tiles, boot animation'],
        andr_appicon: ['Иконка приложения', 'Іконка застосунку', 'App icon'],
        andr_appicon_text: ['Для этого устройства', 'Для цього пристрою', 'For this device'],
        andr_appicon_note: ['Меняется в шапке, на экране загрузки и во вкладке браузера. Значок установленного приложения Lampa на ТВ плагин поменять не может — это делает только сама прошивка/APK.', 'Змінюється в шапці, на екрані завантаження і у вкладці браузера. Значок встановленого застосунку Lampa на ТВ плагін змінити не може — це робить лише сама прошивка/APK.', 'Changes the header, the boot screen and the browser tab. A plugin cannot change the installed Lampa app icon on the TV launcher — only the APK itself can.'],
        andr_ai_classic: ['Классика', 'Класика', 'Classic'],
        andr_ai_neon: ['Неон', 'Неон', 'Neon'],
        andr_ai_ukraine: ['Украина', 'Україна', 'Ukraine'],
        andr_ai_winter: ['Зима', 'Зима', 'Winter'],
        andr_ai_newyear: ['Новый год', 'Новий рік', 'New Year'],
        andr_ai_autumn: ['Осень', 'Осінь', 'Autumn'],
        andr_ai_sakura: ['Сакура', 'Сакура', 'Sakura'],
        andr_ai_gold: ['Золото', 'Золото', 'Gold'],
        andr_ai_cinema: ['Кинолента', 'Кіноплівка', 'Film strip'],
        andr_ai_url: ['Своя картинка', 'Своя картинка', 'Own picture'],
        andr_nav_icons: ['Иконки меню', 'Іконки меню', 'Menu icons'],
        andr_nav_icons_text: ['Кино-набор: хлопушка, ТВ, аниме-глаз, мишка, антенна, эфир', 'Кіно-набір: хлопавка, ТВ, аніме-око, ведмедик, антена, ефір', 'Cinema set: clapper, TV, anime eye, bear, antenna, on air'],
        andr_navi_cinema: ['Кино', 'Кіно', 'Cinema'],
        andr_navi_app: ['Цветные плитки', 'Кольорові плитки', 'Colour tiles'],
        andr_navi_classic: ['Классические', 'Класичні', 'Classic'],
        andr_navi_none: ['Без иконок', 'Без іконок', 'No icons'],
        andr_launch: ['Быстрый доступ', 'Швидкий доступ', 'Quick access'],
        andr_launcher: ['Плитки 16:9 на главной', 'Плитки 16:9 на головній', '16:9 tiles on home'],
        andr_launcher_text: ['Как на Smart TV: разделы и плагины крупными плитками', 'Як на Smart TV: розділи і плагіни великими плитками', 'Like a smart TV: sections and plugins as big tiles'],
        andr_launch_wide: ['Большие', 'Великі', 'Large'],
        andr_launch_small: ['Компактные', 'Компактні', 'Compact'],
        andr_boot: ['Анимация запуска', 'Анімація запуску', 'Boot animation'],
        andr_boot_text: ['Заменяет экран загрузки Lampa на этом устройстве', 'Замінює екран завантаження Lampa на цьому пристрої', 'Replaces the Lampa loading screen on this device'],
        andr_boot_pulse: ['Пульс', 'Пульс', 'Pulse'],
        andr_boot_cinema: ['Кино-отсчёт', 'Кіно-відлік', 'Film countdown'],
        andr_boot_neon: ['Неоновое кольцо', 'Неонове кільце', 'Neon ring'],
        andr_boot_minimal: ['Минимал', 'Мінімал', 'Minimal'],
        andr_boot_stock: ['Как в Lampa', 'Як у Lampa', 'Lampa default'],
        andr_boot_preview: ['Показать анимацию', 'Показати анімацію', 'Preview animation'],
        andr_bg_dim: ['Затемнение фона', 'Затемнення фону', 'Background dim'],
        andr_glass: ['Эффект стекла', 'Ефект скла', 'Glass effect'],
        andr_glass_text: ['Выключите на слабых телевизорах — станет плавнее', 'Вимкніть на слабких телевізорах — стане плавніше', 'Turn off on slow TVs for smoother scrolling'],
        andr_card_titles: ['Названия под карточками', 'Назви під картками', 'Titles under cards'],
        andr_badges: ['Рейтинг и качество на постерах', 'Рейтинг і якість на постерах', 'Rating and quality on posters'],
        andr_head_style: ['Стиль шапки', 'Стиль шапки', 'Header style'],
        andr_head_glass: ['Стекло', 'Скло', 'Glass'],
        andr_head_solid: ['Сплошная', 'Суцільна', 'Solid'],
        andr_head_clear: ['Прозрачная', 'Прозора', 'Transparent'],
        andr_clock: ['Часы в шапке', 'Годинник у шапці', 'Clock in header'],
        andr_trailer: ['Трейлер вместо обложки', 'Трейлер замість обкладинки', 'Trailer instead of backdrop'],
        andr_trailer_text: ['При открытии фильма через пару секунд на фоне начинает играть трейлер с YouTube. Если трейлера нет или YouTube недоступен — остаётся обычная обложка.', 'Коли відкриваєте фільм, за кілька секунд на фоні починає грати трейлер з YouTube. Якщо трейлера немає або YouTube недоступний — лишається звичайна обкладинка.', 'A YouTube trailer starts playing in the background a few seconds after you open a title. If there is none or YouTube is unavailable, the backdrop stays.'],
        andr_card_trailer: ['Трейлер на постере', 'Трейлер на постері', 'Trailer on a poster'],
        andr_card_trailer_text: ['Задержитесь на постере 4 секунды — трейлер запустится прямо в карточке (как в YouTube). Перелистнули — остановится. Вертикальные и горизонтальные карточки, кроме режима «Турбо».', 'Затримайтеся на постері 4 секунди — трейлер запуститься прямо в картці (як у YouTube). Перелистнули — зупиниться. Вертикальні й горизонтальні картки, крім режиму «Турбо».', 'Stay on a card for 4 seconds and its trailer plays right inside it (like YouTube). Move on and it stops. Vertical and wide cards, except «Turbo».'],
        andr_card_trailer_sound: ['Звук трейлера на постере', 'Звук трейлера на постері', 'Sound of the card trailer'],
        andr_card_trailer_sound_text: ['Если браузер не разрешит звук, трейлер пойдёт без звука', 'Якщо браузер не дозволить звук, трейлер піде без звуку', 'If the browser blocks sound, the trailer plays muted'],
        andr_trailer_sound: ['Звук трейлера', 'Звук трейлера', 'Trailer sound'],
        andr_trailer_sound_text: ['Некоторые ТВ и браузеры не дают автоматически играть со звуком — тогда трейлер не запустится, оставьте без звука.', 'Деякі ТВ і браузери не дозволяють автоматично грати зі звуком — тоді трейлер не запуститься, залиште без звуку.', 'Some TVs and browsers block autoplay with sound; then the trailer will not start, so keep it muted.'],
        andr_trailer_delay: ['Задержка трейлера', 'Затримка трейлера', 'Trailer delay'],
        andr_full_logo: ['Логотип вместо названия', 'Логотип замість назви', 'Logo instead of title'],
        andr_full_descr: ['Описание под названием', 'Опис під назвою', 'Synopsis under title'],
        andr_safe: ['Режим автора', 'Режим автора', 'Creator mode'],
        andr_safe_text: ['Для записи экрана и стримов: размывает названия, постеры и личные данные, чтобы на видео не было узнаваемых обложек и логотипов. Снижает риск жалоб, но не гарантирует, что YouTube, TikTok или Facebook не найдут совпадений — они в основном ищут по видео и звуку, поэтому сами фильмы и трейлеры в записи не показывайте.', 'Для запису екрана і стримів: розмиває назви, постери та особисті дані, щоб на відео не було впізнаваних обкладинок і логотипів. Знижує ризик скарг, але не гарантує, що YouTube, TikTok чи Facebook не знайдуть збігів — вони здебільшого шукають за відео і звуком, тому самі фільми й трейлери в записі не показуйте.', 'For screen recording and streams: blurs titles, posters and personal data so no recognisable covers or logos appear. It lowers the risk of claims but cannot guarantee YouTube, TikTok or Facebook will not match anything; they mostly match video and audio, so do not show the films or trailers themselves.'],
        andr_safe_on: ['Режим автора включён', 'Режим автора увімкнено', 'Creator mode is on'],
        andr_safe_titles: ['Размыть названия и логотипы', 'Розмити назви й логотипи', 'Blur titles and logos'],
        andr_safe_posters: ['Размыть постеры', 'Розмити постери', 'Blur posters'],
        andr_safe_backdrops: ['Размыть фоны и кадры', 'Розмити фони й кадри', 'Blur backdrops and stills'],
        andr_safe_text_opt: ['Размыть описания', 'Розмити описи', 'Blur synopses'],
        andr_safe_people: ['Размыть фото актёров', 'Розмити фото акторів', 'Blur cast photos'],
        andr_safe_personal: ['Скрыть личные данные', 'Приховати особисті дані', 'Hide personal data'],
        andr_safe_focus: ['Показывать выбранную карточку', 'Показувати вибрану картку', 'Reveal the focused card'],
        andr_safe_strength: ['Сила размытия', 'Сила розмиття', 'Blur strength'],
        andr_safe_light: ['Лёгкая', 'Легка', 'Light'],
        andr_safe_strong: ['Сильная', 'Сильна', 'Strong'],
        andr_safe_note: ['Трейлеры на фоне в этом режиме не играют.', 'Трейлери на фоні в цьому режимі не грають.', 'Background trailers do not play in this mode.'],
        andr_support: ['Поддержать автора', 'Підтримати автора', 'Support the author'],
        andr_support_text: ['ANDRPROD бесплатный. Если он вам нравится, можно поддержать автора через банку monobank — любая сумма помогает делать новые версии.', 'ANDRPROD безкоштовний. Якщо він вам подобається, можна підтримати автора через банку monobank — будь-яка сума допомагає робити нові версії.', 'ANDRPROD is free. If you like it, you can support the author through a monobank jar — any amount helps make new versions.'],
        andr_support_scan: ['Наведите камеру телефона на QR-код или откройте ссылку:', 'Наведіть камеру телефона на QR-код або відкрийте посилання:', 'Point your phone camera at the QR code or open the link:'],
        andr_support_open: ['Открыть ссылку', 'Відкрити посилання', 'Open the link'],
        andr_tonight: ['Что посмотреть?', 'Що подивитись?', 'What to watch?'],
        andr_tonight_text: ['Выберите настроение — ANDRPROD подберёт хороший фильм с высоким рейтингом. Не понравился — жмите «Другой».', 'Оберіть настрій — ANDRPROD підбере гарний фільм з високим рейтингом. Не сподобався — тисніть «Інший».', 'Pick a mood and ANDRPROD finds a well-rated film. Not into it? Press "Another".'],
        andr_mood_laugh: ['Посмеяться', 'Посміятись', 'Laugh'],
        andr_mood_scary: ['Пощекотать нервы', 'Полоскотати нерви', 'Get scared'],
        andr_mood_love: ['Романтика', 'Романтика', 'Romance'],
        andr_mood_adventure: ['Приключения', 'Пригоди', 'Adventure'],
        andr_mood_think: ['Подумать', 'Подумати', 'Something deep'],
        andr_mood_family: ['С семьёй', 'З родиною', 'With family'],
        andr_mood_action: ['Драйв и экшен', 'Драйв і екшн', 'Action'],
        andr_mood_scifi: ['Фантастика', 'Фантастика', 'Sci-fi'],
        andr_mood_crime: ['Детективы', 'Детективи', 'Crime'],
        andr_mood_cozy: ['Уютное', 'Затишне', 'Cozy'],
        andr_chip_mood: ['Под настроение', 'Під настрій', 'By mood'],
        andr_picker_movies: ['Жанры фильмов', 'Жанри фільмів', 'Movie genres'],
        andr_picker_tv: ['Жанры сериалов', 'Жанри серіалів', 'Series genres'],
        andr_nav_pos: ['Где меню разделов', 'Де меню розділів', 'Section menu position'],
        andr_nav_pos_text: ['Сбоку — классическое меню Lampa слева', 'Збоку — класичне меню Lampa ліворуч', 'Side is the classic Lampa menu on the left'],
        andr_nav_top: ['Сверху', 'Зверху', 'Top'],
        andr_nav_bottom: ['Снизу', 'Знизу', 'Bottom'],
        andr_nav_side: ['Сбоку', 'Збоку', 'Side'],
        andr_nav_style: ['Вид меню', 'Вигляд меню', 'Menu look'],
        andr_navs_pill: ['Капсула', 'Капсула', 'Pill'],
        andr_navs_line: ['Подчёркивание', 'Підкреслення', 'Underline'],
        andr_navs_icons: ['Только иконки', 'Лише іконки', 'Icons only'],
        andr_navs_text: ['Только текст', 'Лише текст', 'Text only'],
        andr_perf: ['Оптимизатор', 'Оптимізатор', 'Optimizer'],
        andr_perf_text: ['Ускоряет Lampa на слабых телевизорах и приставках: убирает анимации, размытие, свечение, трейлеры на фоне, лишние картинки и уменьшает постеры. «Авто» сам решает по устройству.', 'Пришвидшує Lampa на слабких телевізорах і приставках: прибирає анімації, розмиття, світіння, трейлери на фоні, зайві картинки і зменшує постери. «Авто» сам вирішує за пристроєм.', 'Speeds Lampa up on weak TVs and boxes: no animations, blur, glow, background trailers or extra images, smaller posters. «Auto» decides by the device.'],
        andr_perf_auto: ['Авто', 'Авто', 'Auto'],
        andr_perf_beauty: ['Красиво', 'Красиво', 'Beautiful'],
        andr_perf_fast: ['Быстро', 'Швидко', 'Fast'],
        andr_perf_turbo: ['Турбо', 'Турбо', 'Turbo'],
        andr_perf_device: ['Устройство', 'Пристрій', 'Device'],
        andr_perf_restart: ['Оптимизатор применён. Перезапустите Lampa, чтобы всё ускорилось полностью.', 'Оптимізатор застосовано. Перезапустіть Lampa, щоб усе пришвидшилось повністю.', 'Optimizer applied. Restart Lampa for the full speed-up.'],
        andr_dev_tv: ['телевизор', 'телевізор', 'TV'],
        andr_dev_phone: ['телефон', 'телефон', 'phone'],
        andr_dev_tablet: ['планшет', 'планшет', 'tablet'],
        andr_dev_desktop: ['компьютер', 'комп’ютер', 'computer'],
        andr_dev_browser: ['Браузер', 'Браузер', 'Browser'],
        andr_dev_weak: ['слабое', 'слабкий', 'low-end'],
        andr_lite: ['Режим для слабых устройств', 'Режим для слабких пристроїв', 'Low-end device mode'],
        andr_lite_text: ['Одной кнопкой: без анимаций, стекла, свечения, теней и трейлеров. Для старых ТВ и приставок. Сохраняется для этого устройства.', 'Однією кнопкою: без анімацій, скла, світіння, тіней і трейлерів. Для старих ТВ і приставок. Зберігається для цього пристрою.', 'One switch: no animations, glass, glow, shadows or trailers. For old TVs and boxes. Saved for this device.'],
        andr_nav_size: ['Размер меню', 'Розмір меню', 'Menu size'],
        andr_size_s: ['Маленький', 'Малий', 'Small'],
        andr_size_m: ['Обычный', 'Звичайний', 'Normal'],
        andr_size_l: ['Большой', 'Великий', 'Large'],
        andr_nav_align: ['Выравнивание меню', 'Вирівнювання меню', 'Menu alignment'],
        andr_align_left: ['Слева', 'Ліворуч', 'Left'],
        andr_align_center: ['По центру', 'По центру', 'Center'],
        andr_logo_style: ['Логотип', 'Логотип', 'Logo'],
        andr_logo_full: ['Значок и текст', 'Значок і текст', 'Icon and text'],
        andr_logo_icon: ['Только значок', 'Лише значок', 'Icon only'],
        andr_logo_text: ['Только текст', 'Лише текст', 'Text only'],
        andr_title_size: ['Размер названий', 'Розмір назв', 'Title size'],
        andr_focus_zoom: ['Увеличение при выборе', 'Збільшення при виборі', 'Zoom on focus'],
        andr_accent_mode: ['Акцент', 'Акцент', 'Accent'],
        andr_accent_grad: ['Градиент', 'Градієнт', 'Gradient'],
        andr_accent_solid: ['Однотонный', 'Однотонний', 'Solid'],
        andr_btn_size: ['Размер кнопок', 'Розмір кнопок', 'Button size'],
        andr_btn_size_text: ['Кнопки «Смотреть», источники и плагины (Lumio и др.) на странице фильма', 'Кнопки «Дивитися», джерела і плагіни (Lumio тощо) на сторінці фільму', 'Watch, sources and plugin buttons (Lumio etc.) on the title page'],
        andr_trailer_idle: ['Трейлер на весь экран через', 'Трейлер на весь екран через', 'Full-screen trailer after'],
        andr_mood_any: ['Удиви меня', 'Здивуй мене', 'Surprise me'],
        andr_tonight_open: ['Открыть', 'Відкрити', 'Open'],
        andr_tonight_more: ['Другой', 'Інший', 'Another'],
        andr_tonight_none: ['Ничего не нашлось, попробуйте другое настроение', 'Нічого не знайшлося, спробуйте інший настрій', 'Nothing found, try another mood'],
        andr_tonight_pick: ['Сегодня смотрим', 'Сьогодні дивимось', 'Tonight we watch'],
        andr_row_chips: ['ANDRPROD: категории', 'ANDRPROD: категорії', 'ANDRPROD: categories'],
        andr_picks_title: ['Подборки', 'Підбірки', 'Picks'],
        andr_collections_title: ['Коллекции', 'Колекції', 'Collections']
    };

    function addLang() {
        var data = {};
        for (var k in LANG) data[k] = { ru: LANG[k][0], uk: LANG[k][1], en: LANG[k][2], be: LANG[k][0] };
        Lampa.Lang.add(data);
    }

    /* =====================================================================
       Appearance config (per profile) + theme engine
       ===================================================================== */

    var ACCENTS = {
        violet: ['#8b5cf6', '#c084fc'],
        blue: ['#3b82f6', '#60a5fa'],
        cyan: ['#06b6d4', '#67e8f9'],
        green: ['#22c55e', '#86efac'],
        orange: ['#f97316', '#fdba74'],
        pink: ['#ec4899', '#f9a8d4']
    };

    var DEF = {
        theme: 'dark',
        accent: 'violet',
        custom_color: '#8b5cf6',
        bg: 'default',
        bg_image: '',
        cards: 'modern',
        layout: 'wide',
        radius: 12,
        glow: 60,
        panel: 70,
        poster: 100,
        density: 'normal',
        anim: true,
        anim_speed: 100,
        bg_dim: 0,
        glass: true,
        card_titles: true,
        badges: true,
        head_style: 'glass',
        clock: false,
        trailer: false,
        trailer_sound: false,
        trailer_delay: 2,
        trailer_idle: 5,
        card_trailer: true,
        card_trailer_sound: true,
        wide_size: 'normal',
        hero_size: 'big',
        hero_shape: 'full',
        nav_pos: 'top',
        nav_style: 'pill',
        nav_size: 'normal',
        nav_align: 'left',
        logo_style: 'full',
        nav_icons: 'cinema',
        launcher: 'wide',
        focus_zoom: true,
        accent_solid: false,
        title_size: 100,
        btn_size: 'normal',
        full_logo: true,
        full_descr: true,
        safe: false,
        safe_titles: true,
        safe_posters: true,
        safe_backdrops: true,
        safe_text: true,
        safe_people: false,
        safe_personal: true,
        safe_focus: false,
        safe_strength: 'strong'
    };

    var Cfg = {
        all: function () { return obj(sget('andrprod_cfg', '{}')); },
        get: function () {
            var mine = obj(Cfg.all()[profileKey()]), r = {};
            for (var k in DEF) r[k] = mine[k] !== undefined ? mine[k] : DEF[k];
            return r;
        },
        set: function (key, value) {
            var all = Cfg.all(), p = profileKey();
            all[p] = obj(all[p]);
            all[p][key] = value;
            sset('andrprod_cfg', all);
            Theme.apply();
        },
        reset: function () {
            var all = Cfg.all();
            delete all[profileKey()];
            sset('andrprod_cfg', all);
            Theme.apply();
        }
    };

    function hexRgb(hex) {
        var h = String(hex || '').replace('#', '');
        if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        if (!/^[0-9a-f]{6}$/i.test(h)) return null;
        return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
    }

    function mix(rgb, to, k) {
        return 'rgb(' + rgb.map(function (c, i) { return Math.round(c + (to[i] - c) * k); }).join(',') + ')';
    }

    /* =====================================================================
       Device + optimizer (1.1.2). Per device, not per profile.
       ===================================================================== */

    var Perf = {
        MODES: ['auto', 'beauty', 'fast', 'turbo'],

        /** Lampa's own options that cost the most on weak TVs. Old values are kept and put back on «beauty». */
        LAMPA: {
            fast: { animation: false, advanced_animation: false, glass_style: false, mask: false, background_type: 'simple', poster_size: 'w300' },
            turbo: { animation: false, advanced_animation: false, glass_style: false, mask: false, background: false, background_type: 'simple', poster_size: 'w200', card_views_type: 'preload' }
        },

        dev: null,

        /** What we run on: os, kind (tv / phone / tablet / desktop), touch, and a weak-device guess. */
        device: function () {
            if (Perf.dev) return Perf.dev;
            var P = Lampa.Platform || {};
            var is = function (n) { try { return !!(P.is && P.is(n)); } catch (e) { return false; } };
            var scr = function (n) { try { return !!(P.screen && P.screen(n)); } catch (e) { return false; } };
            var ua = String(navigator.userAgent || '');
            var os = is('tizen') ? 'tizen' : is('webos') ? 'webos' : is('orsay') ? 'orsay' : is('netcast') ? 'netcast' : is('apple_tv') ? 'apple_tv' : is('android') ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : 'browser';
            var tv = false;
            try { tv = P.tv ? !!P.tv() : false; } catch (e) { }
            if (/SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|AFT[A-Z]|Android TV|GoogleTV|\bTV\b/i.test(ua) || os === 'tizen' || os === 'webos' || os === 'orsay' || os === 'netcast' || os === 'apple_tv') tv = true;
            var touch = scr('touch') || ('ontouchstart' in window && !tv);
            var w = Math.min(window.screen ? screen.width : 0, window.screen ? screen.height : 0) || window.innerWidth;
            var kind = tv ? 'tv' : (scr('mobile') || (touch && w < 600)) ? 'phone' : touch ? 'tablet' : 'desktop';
            var mem = Number(navigator.deviceMemory) || 0;
            var cores = Number(navigator.hardwareConcurrency) || 0;
            var chrome = (ua.match(/Chrome\/(\d+)/) || [])[1];
            var weak = os === 'orsay' || os === 'netcast' ||
                (mem > 0 && mem <= 2) || (cores > 0 && cores <= 2) ||
                ((os === 'tizen' || os === 'webos') && !(mem >= 4)) ||
                (tv && chrome && +chrome < 70);
            Perf.dev = { os: os, kind: kind, touch: !!touch, tv: tv, mem: mem, cores: cores, weak: !!weak };
            return Perf.dev;
        },

        mode: function () { var v = String(sget('andrprod_perf', 'auto')); return Perf.MODES.indexOf(v) >= 0 ? v : 'auto'; },

        /** The level in effect: the user's choice, or for «auto» what the device can carry. */
        level: function () {
            var m = Perf.mode();
            if (m !== 'auto') return m;
            var old = sget('andrprod_lite', false);
            if (old === true || old === 'true') return 'fast';
            return Perf.device().weak ? 'fast' : 'beauty';
        },

        /** Sets Lampa's own heavy options for the level, remembering the user's values to restore them. */
        lampa: function (level) {
            var prev = obj(sget('andrprod_perf_prev', '{}'));
            var want = Perf.LAMPA[level] || {};
            var changed = false;
            Object.keys(prev).forEach(function (k) {
                if (!(k in want)) { try { Lampa.Storage.set(k, prev[k]); } catch (e) { } delete prev[k]; changed = true; }
            });
            Object.keys(want).forEach(function (k) {
                var cur;
                try { cur = Lampa.Storage.field ? Lampa.Storage.field(k) : Lampa.Storage.get(k); } catch (e) { cur = Lampa.Storage.get(k); }
                if (String(cur) === String(want[k])) return;
                if (!(k in prev)) prev[k] = cur === undefined ? '' : cur;
                try { Lampa.Storage.set(k, want[k]); } catch (e) { }
                changed = true;
            });
            sset('andrprod_perf_prev', prev);
            return changed;
        },

        set: function (mode) {
            sset('andrprod_perf', mode);
            if (mode !== 'auto') sset('andrprod_lite', false);
            Perf.apply(true);
        },

        /** Body classes for the device and the level; Lampa's options only when the level changed. */
        apply: function (user) {
            var d = Perf.device();
            var lv = Perf.level();
            var body = $('body');
            body.removeClass(function (i, cls) { return (cls.match(/(^|\s)andr-(dev|os|perf)-[\w-]+/g) || []).join(' '); });
            body.addClass('andr-dev-' + d.kind + ' andr-os-' + d.os + ' andr-perf-' + lv + (d.touch ? ' andr-dev-touch' : ''));
            var last = sget('andrprod_perf_applied', '');
            if (user || last !== lv) {
                sset('andrprod_perf_applied', lv);
                if (Perf.lampa(lv) && user) {
                    try { Lampa.Noty.show(tr('andr_perf_restart')); } catch (e) { }
                }
            }
            return lv;
        },

        label: function () {
            var d = Perf.device();
            var os = { tizen: 'Samsung Tizen', webos: 'LG webOS', orsay: 'Samsung Orsay', netcast: 'LG NetCast', apple_tv: 'Apple TV', android: 'Android', ios: 'iOS', browser: tr('andr_dev_browser') }[d.os];
            var kind = tr('andr_dev_' + d.kind);
            var hw = [];
            if (d.mem) hw.push(d.mem + ' GB RAM');
            if (d.cores) hw.push(d.cores + ' CPU');
            return os + ' · ' + kind + (hw.length ? ' · ' + hw.join(', ') : '') + (d.weak ? ' · ' + tr('andr_dev_weak') : '');
        }
    };

    var Theme = {
        mq: window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null,

        /** Light mode for weak / old devices: now any optimizer level above «beauty». */
        lite: function () { return Perf.level() !== 'beauty'; },

        enabled: function () { return sget('andrprod_enabled', true) !== false && sget('andrprod_enabled', true) !== 'false'; },

        apply: function () {
            var body = $('body');
            var root = document.documentElement.style;
            var c = Cfg.get();

            if (!Theme.enabled()) {
                body.removeClass(function (i, cls) { return (cls.match(/(^|\s)andr(--[\w-]+)?/g) || []).join(' '); });
                return;
            }

            var pair = c.accent === 'custom' ? [c.custom_color, null] : (ACCENTS[c.accent] || ACCENTS.violet);
            var rgb = hexRgb(pair[0]) || hexRgb(ACCENTS.violet[0]);

            root.setProperty('--andr-accent', 'rgb(' + rgb.join(',') + ')');
            root.setProperty('--andr-accent-rgb', rgb.join(', '));
            root.setProperty('--andr-accent-2', pair[1] || mix(rgb, [255, 255, 255], 0.38));
            root.setProperty('--andr-radius', (c.radius / 10) + 'em');
            root.setProperty('--andr-glow', String(c.glow / 100));
            root.setProperty('--andr-panel', String(c.panel / 100));
            root.setProperty('--andr-poster', String(c.poster / 100));
            root.setProperty('--andr-speed', String(100 / Math.max(25, c.anim_speed)));
            root.setProperty('--andr-bg-image', c.bg_image ? 'url("' + String(c.bg_image).replace(/"/g, '%22') + '")' : 'none');

            var light = c.theme === 'light' || (c.theme === 'system' && Theme.mq && Theme.mq.matches);

            body.removeClass(function (i, cls) { return (cls.match(/(^|\s)andr--[\w-]+/g) || []).join(' '); });
            body.addClass('andr');
            body.toggleClass('andr--light', !!light);
            body.addClass('andr--bg-' + (c.bg === 'custom' && !c.bg_image ? 'default' : c.bg));
            body.addClass('andr--cards-' + c.cards);
            body.addClass('andr--density-' + c.density);
            body.addClass('andr--wide-' + (c.wide_size || 'normal'));
            body.addClass('andr--hero-' + (c.hero_size || 'big'));
            body.addClass('andr--heroshape-' + (c.hero_shape || 'full'));
            body.toggleClass('andr--noanim', !c.anim);

            root.setProperty('--andr-dim', String(c.bg_dim / 100));
            body.toggleClass('andr--noglass', !c.glass);
            body.toggleClass('andr--notitles', !c.card_titles);
            body.toggleClass('andr--nobadges', !c.badges);
            body.addClass('andr--head-' + c.head_style);
            body.toggleClass('andr--clock', !!c.clock);
            body.addClass('andr--nav-' + c.nav_pos + ' andr--navs-' + c.nav_style + ' andr--navz-' + c.nav_size + ' andr--nava-' + c.nav_align + ' andr--logo-' + c.logo_style);
            body.toggleClass('andr--nozoom', !c.focus_zoom);
            body.addClass('andr--btn-' + c.btn_size + ' andr--navi-' + c.nav_icons);
            root.setProperty('--andr-title', String(c.title_size / 100));
            if (c.accent_solid) root.setProperty('--andr-accent-2', 'rgb(' + rgb.join(',') + ')');
            Perf.apply();
            var lite = Theme.lite();
            body.toggleClass('andr--lite', lite);
            if (lite) body.addClass('andr--noanim andr--noglass');
            if (lite && Trailer) Trailer.stop();
            if (Head.nav) setTimeout(Head.fit, 50);
            body.toggleClass('andr--nodescr', !c.full_descr);

            // creator mode: blur what could be recognised on a screen recording
            if (c.safe) {
                body.addClass('andr--safe andr--safe-' + c.safe_strength);
                ['titles', 'posters', 'backdrops', 'text', 'people', 'personal', 'focus'].forEach(function (k) {
                    body.toggleClass('andr--safe-' + k, !!c['safe_' + k]);
                });
                if (Trailer) Trailer.stop();
            }

            Head.updateLogo();
        },

        init: function () {
            Boot.css();

            if (!$('.andr-bg').length) $('body').prepend('<div class="andr-bg"></div>');

            if (Theme.mq) {
                var fn = function () { if (Cfg.get().theme === 'system') Theme.apply(); };
                if (Theme.mq.addEventListener) Theme.mq.addEventListener('change', fn);
                else if (Theme.mq.addListener) Theme.mq.addListener(fn);
            }

            Theme.apply();
        }
    };

    /* =====================================================================
       Local profile data (name, nickname, photo, unique id) per profile
       ===================================================================== */

    var Profile = {
        all: function () { return obj(sget('andrprod_profile', '{}')); },

        raw: function () {
            var all = Profile.all(), key = profileKey(), p = obj(all[key]);
            if (!p.uid) {
                var id = '';
                var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                for (var i = 0; i < 8; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
                p.uid = 'AP-' + id;
                p.created = Date.now();
                all[key] = p;
                sset('andrprod_profile', all);
            }
            return p;
        },

        save: function (key, value) {
            var all = Profile.all(), k = profileKey();
            var p = Profile.raw();
            p[key] = value;
            all[k] = p;
            sset('andrprod_profile', all);
            Head.updateAvatar();
        },

        data: function () {
            var p = Profile.raw(), perm = permit(), cub = {}, account = {};
            try { cub = perm.profile || {}; account = perm.account || {}; } catch (e) { }

            var cubAvatar = '';
            try {
                if (perm.token) cubAvatar = Lampa.Utils.protocol() + Lampa.Manifest.cub_domain + '/img/profiles/' + (cub.icon || 'l_1') + '.png';
            } catch (e) { }

            var email = account.email || '';
            var name = p.name || cub.name || (email ? email.split('@')[0] : '') || tr('andr_guest');

            return {
                uid: p.uid,
                created: p.created,
                name: name,
                nick: p.nick || (email ? '@' + email.split('@')[0] : '@' + name.toLowerCase().replace(/\s+/g, '')),
                avatar: p.avatar || cubAvatar,
                email: email,
                cub: !!perm.access,
                cub_id: account.id || ''
            };
        },

        initials: function (name) {
            var parts = String(name || '?').trim().split(/\s+/);
            return ((parts[0] || '?').charAt(0) + (parts[1] ? parts[1].charAt(0) : '')).toUpperCase();
        }
    };

    /* =====================================================================
       Header: ANDRPROD wordmark, top navigation, avatar
       ===================================================================== */

    function menuAction(action) {
        var item = $('.menu .menu__item[data-action="' + action + '"]');
        if (item.length) fire(item[0]);
        return item.length > 0;
    }

    function findIptvItem() {
        var found = null;
        $('.menu .menu__item').each(function () {
            var el = $(this), action = String(el.data('action') || ''), text = el.find('.menu__text').text();
            if (action === 'tv') return;
            if (/iptv|tv online|тв онлайн|тб онлайн|телевиден|телебач|канал/i.test(text + ' ' + action)) { found = el; return false; }
        });
        return found;
    }

    /* =====================================================================
       Icons: app icon variants, cinema glyphs, menu icon styles
       ===================================================================== */

    // Cinema glyphs (24x24 line icons, same style as I.*)
    var G = {
        clapper: ic('<path d="M4 10h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="m4 10-.6-2.6a1 1 0 0 1 .7-1.2l13.6-3.4a1 1 0 0 1 1.2.7L19.5 6 4 10z"/><path d="m8.2 5.3 2.6 3M12.9 4.1l2.6 3"/><path d="M10.5 13.2v4.6l3.8-2.3z" fill="currentColor"/>'),
        series: ic('<rect x="3" y="6.5" width="18" height="12" rx="2"/><path d="M6.5 3.5h11M8.5 21h7"/><path d="M10.5 10v5l4-2.5z" fill="currentColor"/>'),
        anime: ic('<path d="M2.8 12.5S6.2 6.8 12 6.8s9.2 5.7 9.2 5.7-3.4 5.7-9.2 5.7-9.2-5.7-9.2-5.7z"/><circle cx="12" cy="12.5" r="3.3"/><circle cx="13.2" cy="11.3" r=".9" fill="currentColor"/><path d="m18.8 2.5.6 1.5 1.6.6-1.6.6-.6 1.5-.6-1.5-1.6-.6 1.6-.6z" fill="currentColor"/>'),
        cartoon: ic('<circle cx="6.3" cy="6.3" r="2.6"/><circle cx="17.7" cy="6.3" r="2.6"/><circle cx="12" cy="13.2" r="7.3"/><ellipse cx="12" cy="15.8" rx="2.8" ry="2.1"/><circle cx="9.2" cy="11.6" r=".8" fill="currentColor"/><circle cx="14.8" cy="11.6" r=".8" fill="currentColor"/><path d="M11.3 15.2h1.4"/>'),
        tvon: ic('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="m8 3 4 4 4-4"/><path d="M6.5 11h3.4M8.2 11v5.5M12 11l1.9 5.5 1.9-5.5"/><circle cx="18.2" cy="10" r=".7" fill="currentColor"/>'),
        live: ic('<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.4 5.4a9.3 9.3 0 0 0 0 13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2"/>'),
        home: ic('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
        reel: ic('<circle cx="11" cy="11" r="8"/><circle cx="11" cy="11" r="1.4"/><circle cx="11" cy="6.3" r="1.7"/><circle cx="11" cy="15.7" r="1.7"/><circle cx="6.3" cy="11" r="1.7"/><circle cx="15.7" cy="11" r="1.7"/><path d="M17 17.5c1.5 1.5 3 2.5 4.5 2.5"/>'),
        popcorn: ic('<path d="M6 10h12l-1.6 10.2a1 1 0 0 1-1 .8H8.6a1 1 0 0 1-1-.8z"/><path d="M10 10.5 10.6 21M14 10.5 13.4 21"/><path d="M6.2 10a2.4 2.4 0 0 1 1.3-4.3 3 3 0 0 1 5.2-1.6 2.8 2.8 0 0 1 4.6 2 2.3 2.3 0 0 1 .5 3.9"/>'),
        masks: ic('<path d="M3 4.5c3-1.3 6.2-1.3 9.5 0v5.2c0 3.2-2 5.3-4.8 5.3S3 12.9 3 9.7z"/><path d="M5.6 8h.01M9.9 8h.01M5.8 11c1 .9 2.8.9 3.8 0"/><path d="M13.5 9.8c2.8-1 5.4-.9 7.5.3v5c0 3-1.9 5-4.5 5-1.6 0-3-.8-3.7-2.1"/><path d="M15.6 13.2h.01M19 13.2h.01M15.6 17.2c.9-.8 2.6-.8 3.4 0"/>'),
        ghost: ic('<path d="M5 21V11a7 7 0 0 1 14 0v10l-2.4-1.8L14.3 21 12 19.2 9.7 21l-2.3-1.8z"/><path d="M9.5 11h.01M14.5 11h.01"/><path d="M10.5 14.5a2 2 0 0 0 3 0"/>'),
        heart: ic('<path d="M12 20.5s-8-4.7-8-10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.6c0 5.6-8 10.3-8 10.3z"/>'),
        compass: ic('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/><path d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21"/>'),
        blast: ic('<path d="m12 2.5 1.9 4.6 4.7-1.8-1.8 4.7 4.6 1.9-4.6 1.9 1.8 4.7-4.7-1.8L12 21.5l-1.9-4.6-4.7 1.8 1.8-4.7-4.6-1.9 4.6-1.9-1.8-4.7 4.7 1.8z"/><circle cx="12" cy="12" r="2.6"/>'),
        bulb: ic('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5v-.5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/><path d="M12 7v4l2 1"/>'),
        ufo: ic('<path d="M8 9.5a4 4 0 0 1 8 0"/><ellipse cx="12" cy="11" rx="9" ry="2.8"/><path d="m8.5 14-2 6.5M15.5 14l2 6.5M12 14v7"/>'),
        detective: ic('<path d="M3 10.5h14M5 10.5c.5-3.5 1.6-6 5-6s4.5 2.5 5 6"/><path d="M6.5 7.8c2.2.9 4.8.9 7 0"/><circle cx="15.5" cy="16" r="3.3"/><path d="m18 18.5 3 3"/><path d="M5 14h5"/>'),
        cup: ic('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3"/><path d="M3 21h15"/>'),
        castle: ic('<path d="M4 21V9h3V6h2v3h6V6h2v3h3v12z"/><path d="M4 9V6.5M20 9V6.5M10 21v-4a2 2 0 0 1 4 0v4"/><path d="M12 6V2.5l3 1.2-3 1.2"/>'),
        globe: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>'),
        column: ic('<path d="M4 20h16M5 17h14M6 8h12M5 6l7-3 7 3"/><path d="M8 8v9M12 8v9M16 8v9"/>'),
        note: ic('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/><path d="M9 9l11-2"/>'),
        question: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8"/><path d="M12 17h.01"/>'),
        target: ic('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
        sword: ic('<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z"/><path d="m9 15 6-6M13 9h2v2"/>'),
        hat: ic('<path d="M2.5 15.5c3 2 16 2 19 0"/><path d="M6 15.2c-.4-3.2.3-7.4 2.4-8.7 1.1-.7 2.3.6 3.6.6s2.5-1.3 3.6-.6c2.1 1.3 2.8 5.5 2.4 8.7"/><path d="M6.4 12.5c3.5 1 7.7 1 11.2 0"/>'),
        balloon: ic('<path d="M12 15c-3.3 0-6-3-6-6.5S8.7 2.5 12 2.5s6 2.6 6 6-2.7 6.5-6 6.5z"/><path d="m11 15 1 1.5 1-1.5M12 16.5c0 2-2 2.3-2 4.5"/>'),
        news: ic('<path d="M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v10a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12.5h7M7 16h4"/>'),
        camera: ic('<rect x="2.5" y="7" width="13" height="10" rx="2"/><path d="m15.5 10.5 6-3v9l-6-3"/><circle cx="6" cy="4.5" r="1.8"/><circle cx="11" cy="4.5" r="1.8"/>'),
        mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
        bubbles: ic('<path d="M4 16.5V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7.5z"/><path d="M17 9h1.5a2 2 0 0 1 2 2v9l-3.2-2.7H11a2 2 0 0 1-2-2V14"/>'),
        trophy: ic('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5a3 3 0 0 0 3 4M17 5.5h2.5a3 3 0 0 1-3 4M12 14v3.5M8 21h8M9 17.5h6V21H9z"/>'),
        search: ic('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
        magnet: ic('<path d="M5 3h4v8a3 3 0 0 0 6 0V3h4v8a7 7 0 0 1-14 0z"/><path d="M5 7h4M15 7h4"/>'),
        star: ic('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>'),
        dice: ic('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="8" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8" cy="16" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/>'),
        smile: ic('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>')
    };

    // TMDB genre id -> glyph; mood id -> glyph
    var GENRE_ICON = {
        28: 'blast', 12: 'compass', 16: 'cartoon', 35: 'masks', 80: 'detective', 99: 'globe', 18: 'masks', 10751: 'cartoon',
        14: 'castle', 36: 'column', 27: 'ghost', 10402: 'note', 9648: 'question', 10749: 'heart', 878: 'ufo', 10770: 'tvon',
        53: 'target', 10752: 'sword', 37: 'hat', 10759: 'compass', 10762: 'balloon', 10763: 'news', 10764: 'camera',
        10765: 'ufo', 10766: 'bubbles', 10767: 'mic', 10768: 'sword'
    };
    var MOOD_ICON = { laugh: 'smile', scary: 'ghost', love: 'heart', adventure: 'compass', action: 'blast', think: 'bulb', family: 'cartoon', scifi: 'ufo', crime: 'detective', cozy: 'cup' };

    // Colours for "app" style icons and the 16:9 launcher tiles
    var TILE_COLORS = {
        main: ['#7c3aed', '#c084fc'], movie: ['#dc2626', '#f97316'], tv: ['#2563eb', '#38bdf8'], anime: ['#db2777', '#f472b6'],
        cartoon: ['#d97706', '#fbbf24'], iptv: ['#0d9488', '#2dd4bf'], live: ['#b91c1c', '#ef4444'], mood: ['#9333ea', '#f472b6'],
        tonight: ['#4f46e5', '#22d3ee'], services: ['#e11d48', '#7c3aed'], search: ['#334155', '#64748b']
    };
    var TILE_PALETTE = [['#7c3aed', '#a78bfa'], ['#0891b2', '#22d3ee'], ['#16a34a', '#4ade80'], ['#ea580c', '#fb923c'], ['#be123c', '#fb7185'], ['#4338ca', '#818cf8'], ['#0f766e', '#5eead4'], ['#a16207', '#facc15']];

    function tileColor(id) {
        if (TILE_COLORS[id]) return TILE_COLORS[id];
        var h = 0;
        for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
        return TILE_PALETTE[h % TILE_PALETTE.length];
    }

    /**
     * App icon: the Lampa logo mark in 50 looks. All drawn here (no pictures to download), 64x64.
     * uid keeps gradient ids unique when several icons are on one page.
     */
    var LAMPA_MARK = '<path d="M81.67 103.11C98.57 93.72 110 75.7 110 55 110 24.62 85.38 0 55 0S0 24.62 0 55c0 20.7 11.43 38.72 28.33 48.11C14.89 94.37 6 79.22 6 62c0-27.06 21.94-49 49-49s49 21.94 49 49c0 17.22-8.89 32.37-22.33 41.11z"/>' +
        '<path d="M92.95 80.01A41.8 41.8 0 0 0 97 62c0-23.2-18.8-42-42-42S13 38.8 13 62c0 6.44 1.45 12.55 4.05 18.01A39.2 39.2 0 0 1 16 71c0-21.54 17.46-39 39-39s39 17.46 39 39c0 3.1-.36 6.12-1.05 9.01z"/>' +
        '<path d="M55 89c14.36 0 26-11.64 26-26 0-5.07-1.45-9.8-3.96-13.8A30.9 30.9 0 0 1 86 71c0 17.12-13.88 31-31 31S24 88.12 24 71c0-8.5 3.42-16.2 8.96-21.8A25.9 25.9 0 0 0 29 63c0 14.36 11.64 26 26 26z"/>' +
        '<circle cx="55" cy="63" r="18"/>';

    var AppIcon = {
        seq: 0,

        // id, names [ru, uk, en], background [from, to] or colour, mark colour or [from, to], decoration
        V: [
            ['classic', ['Lampa', 'Lampa', 'Lampa'], ['#2a2d31', '#1d1f20'], '#fff'],
            ['violet', ['Фиолетовый', 'Фіолетовий', 'Violet'], ['#8b5cf6', '#4c1d95'], '#fff'],
            ['neon', ['Неон', 'Неон', 'Neon'], '#0d0a17', ['#f0abfc', '#8b5cf6'], 'glow'],
            ['white', ['Белый', 'Білий', 'White'], ['#ffffff', '#e5e7eb'], '#1d1f20'],
            ['black', ['Чёрный', 'Чорний', 'Black'], '#000', '#fff'],
            ['blue', ['Синий', 'Синій', 'Blue'], ['#3b82f6', '#1e3a8a'], '#fff'],
            ['cyan', ['Бирюза', 'Бірюза', 'Teal'], ['#22d3ee', '#0e7490'], '#fff'],
            ['green', ['Зелёный', 'Зелений', 'Green'], ['#4ade80', '#166534'], '#fff'],
            ['red', ['Красный', 'Червоний', 'Red'], ['#ef4444', '#7f1d1d'], '#fff'],
            ['orange', ['Оранжевый', 'Помаранчевий', 'Orange'], ['#fb923c', '#c2410c'], '#fff'],
            ['pink', ['Розовый', 'Рожевий', 'Pink'], ['#f9a8d4', '#be185d'], '#fff'],
            ['gold', ['Золото', 'Золото', 'Gold'], '#0c0a09', ['#fde68a', '#b45309'], 'frame'],
            ['silver', ['Серебро', 'Срібло', 'Silver'], ['#475569', '#0f172a'], ['#f8fafc', '#94a3b8']],
            ['sunset', ['Закат', 'Захід сонця', 'Sunset'], ['#f97316', '#7c3aed'], '#fff'],
            ['ocean', ['Океан', 'Океан', 'Ocean'], ['#06b6d4', '#1e1b4b'], '#fff', 'waves'],
            ['forest', ['Лес', 'Ліс', 'Forest'], ['#14532d', '#052e16'], '#bbf7d0', 'pines'],
            ['lava', ['Лава', 'Лава', 'Lava'], ['#7f1d1d', '#1c0a0a'], ['#fde047', '#ef4444'], 'glow'],
            ['ice', ['Лёд', 'Лід', 'Ice'], ['#e0f2fe', '#7dd3fc'], '#0c4a6e', 'frost'],
            ['rainbow', ['Радуга', 'Веселка', 'Rainbow'], 'rainbow', '#fff'],
            ['mint', ['Мята', "М'ята", 'Mint'], ['#99f6e4', '#14b8a6'], '#134e4a'],
            ['ukraine', ['Украина', 'Україна', 'Ukraine'], 'ua', '#fff'],
            ['ukraine2', ['Украина: знак', 'Україна: знак', 'Ukraine: mark'], '#111827', ['#0057b7', '#ffd700'], 'uamark'],
            ['winter', ['Зима', 'Зима', 'Winter'], ['#1e3a8a', '#0b1230'], '#fff', 'snow'],
            ['newyear', ['Новый год', 'Новий рік', 'New Year'], ['#2a2d31', '#1d1f20'], '#fff', 'hat'],
            ['xmas', ['Гирлянда', 'Гірлянда', 'Garland'], ['#14532d', '#022c22'], '#fff', 'garland'],
            ['autumn', ['Осень', 'Осінь', 'Autumn'], ['#f97316', '#7c2d12'], '#fff7ed', 'leaves'],
            ['spring', ['Весна', 'Весна', 'Spring'], ['#bef264', '#16a34a'], '#fff', 'flowers'],
            ['summer', ['Лето', 'Літо', 'Summer'], ['#fde047', '#f97316'], '#fff', 'sun'],
            ['sakura', ['Сакура', 'Сакура', 'Sakura'], ['#f9a8d4', '#be185d'], '#fff', 'sakura'],
            ['halloween', ['Хэллоуин', 'Хелловін', 'Halloween'], ['#1c1917', '#0c0a09'], ['#fb923c', '#ea580c'], 'bats'],
            ['valentine', ['Валентинка', 'Валентинка', 'Valentine'], ['#fb7185', '#9f1239'], '#fff', 'hearts'],
            ['night', ['Ночь', 'Ніч', 'Night'], ['#1e1b4b', '#020617'], '#fef9c3', 'stars'],
            ['space', ['Космос', 'Космос', 'Space'], ['#312e81', '#000'], '#fff', 'planet'],
            ['cinema', ['Кинолента', 'Кіноплівка', 'Film strip'], 'film', '#fff'],
            ['clapper', ['Хлопушка', 'Хлопавка', 'Clapper'], '#111827', '#fff', 'clap'],
            ['popcorn', ['Попкорн', 'Попкорн', 'Popcorn'], 'popcorn', '#fff', 'kernels'],
            ['3d', ['3D-очки', '3D-окуляри', '3D glasses'], ['#1d1f20', '#0b0b0b'], '#fff', 'anaglyph'],
            ['imax', ['Большой экран', 'Великий екран', 'Big screen'], ['#0ea5e9', '#0c4a6e'], '#fff', 'screen'],
            ['oscar', ['Премия', 'Премія', 'Award'], ['#1c1917', '#000'], ['#fde68a', '#d97706'], 'laurel'],
            ['noir', ['Нуар', 'Нуар', 'Noir'], ['#d4d4d4', '#262626'], '#000', 'blinds'],
            ['vhs', ['VHS', 'VHS', 'VHS'], ['#1e1b4b', '#0f0a1e'], '#fff', 'vhs'],
            ['retro', ['Ретро ТВ', 'Ретро ТБ', 'Retro TV'], ['#a16207', '#422006'], '#fef3c7', 'scan'],
            ['matrix', ['Матрица', 'Матриця', 'Matrix'], '#000', '#22c55e', 'code'],
            ['cyber', ['Киберпанк', 'Кіберпанк', 'Cyberpunk'], ['#f0abfc', '#0e7490'], '#fef08a', 'grid'],
            ['glitch', ['Глитч', 'Гліч', 'Glitch'], '#0b0b10', '#fff', 'glitch'],
            ['popart', ['Поп-арт', 'Поп-арт', 'Pop art'], ['#facc15', '#f43f5e'], '#111', 'dots'],
            ['pixel', ['8-бит', '8-біт', '8-bit'], ['#4338ca', '#1e1b4b'], '#fff', 'pixel'],
            ['carbon', ['Карбон', 'Карбон', 'Carbon'], 'carbon', ['#e5e7eb', '#9ca3af']],
            ['outline', ['Контур', 'Контур', 'Outline'], ['#2a2d31', '#1d1f20'], 'line'],
            ['glass', ['Стекло', 'Скло', 'Glass'], ['#a78bfa', '#38bdf8'], 'rgba(255,255,255,0.85)', 'shine']
        ],

        // the installed app's icon lives in the APK: no plugin can change it, so the logo stays the stock Lampa mark
        current: function () { return 'classic'; },
        url: function () { return ''; },
        find: function (id) { return AppIcon.V.filter(function (v) { return v[0] === id; })[0] || AppIcon.V[0]; },

        name: function (id) {
            var lang = String(sget('language', 'ru'));
            var n = AppIcon.find(id)[1];
            return lang === 'uk' ? n[1] : lang === 'en' ? n[2] : n[0];
        },

        svg: function (id) {
            var v = AppIcon.find(id);
            var u = 'andri' + (++AppIcon.seq);
            var defs = '', back = '', front = '', paint;
            var grad = function (gid, c, vertical) { return '<linearGradient id="' + u + gid + '" x1="0" y1="0" x2="' + (vertical ? 0 : 1) + '" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>'; };
            var rect = function (fill) { return '<rect x="2" y="2" width="60" height="60" rx="14" fill="' + fill + '"/>'; };
            var rnd = (function (seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; })(id.length * 97 + id.charCodeAt(0));

            // background
            var bg = v[2];
            defs += '<clipPath id="' + u + 'c"><rect x="2" y="2" width="60" height="60" rx="14"/></clipPath>';
            if (bg instanceof Array) { defs += grad('b', bg, true); back = rect('url(#' + u + 'b)'); }
            else if (bg === 'rainbow') { defs += '<linearGradient id="' + u + 'b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef4444"/><stop offset=".25" stop-color="#f59e0b"/><stop offset=".5" stop-color="#22c55e"/><stop offset=".75" stop-color="#3b82f6"/><stop offset="1" stop-color="#a855f7"/></linearGradient>'; back = rect('url(#' + u + 'b)'); }
            else if (bg === 'ua') back = '<g clip-path="url(#' + u + 'c)"><rect x="2" y="2" width="60" height="30" fill="#0057b7"/><rect x="2" y="32" width="60" height="30" fill="#ffd700"/></g>';
            else if (bg === 'film') {
                back = rect('#111827') + '<g fill="#e5e7eb">';
                for (var i = 0; i < 6; i++) back += '<rect x="' + (6 + i * 9.5) + '" y="5" width="5" height="4" rx="1"/><rect x="' + (6 + i * 9.5) + '" y="55" width="5" height="4" rx="1"/>';
                back += '</g>';
            }
            else if (bg === 'popcorn') {
                back = '<g clip-path="url(#' + u + 'c)">';
                for (var s = 0; s < 6; s++) back += '<rect x="' + (2 + s * 10) + '" y="2" width="10" height="60" fill="' + (s % 2 ? '#fff' : '#dc2626') + '"/>';
                back += '</g>';
            }
            else if (bg === 'carbon') {
                defs += '<pattern id="' + u + 'p" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#18181b"/><rect width="3" height="3" fill="#27272a"/><rect x="3" y="3" width="3" height="3" fill="#27272a"/></pattern>';
                back = rect('url(#' + u + 'p)');
            }
            else back = rect(bg);

            // mark colour
            var m = v[3];
            if (m instanceof Array) { defs += grad('m', m, true); paint = 'fill="url(#' + u + 'm)"'; }
            else if (m === 'line') paint = 'fill="none" stroke="#fff" stroke-width="5"';
            else paint = 'fill="' + m + '"';

            var my = 12, ms = 0.4;
            var deco = v[4] || '';
            var star = function (x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; };

            switch (deco) {
                case 'glow':
                    defs += '<filter id="' + u + 'f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>';
                    break;
                case 'frame':
                    front += '<rect x="3.5" y="3.5" width="57" height="57" rx="12.5" fill="none" stroke="url(#' + u + 'm)" stroke-width="1.6"/>';
                    break;
                case 'waves':
                    back += '<g clip-path="url(#' + u + 'c)" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"><path d="M2 52c6-4 12-4 18 0s12 4 18 0 12-4 18 0 6 4 6 4"/><path d="M2 58c6-4 12-4 18 0s12 4 18 0 12-4 18 0"/></g>';
                    break;
                case 'pines':
                    back += '<g fill="#166534" opacity=".8"><path d="M6 58 12 44l6 14z"/><path d="M46 58l6-16 6 16z"/><path d="M38 58l4-9 4 9z"/></g>';
                    break;
                case 'frost':
                    back += '<g stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8"><path d="M10 8v8M6 10l8 4M6 14l8-4"/><path d="M54 48v8M50 50l8 4M50 54l8-4"/></g>';
                    break;
                case 'uamark':
                    break;
                case 'snow':
                    for (var k = 0; k < 14; k++) back += star(4 + rnd() * 56, 4 + rnd() * 40, .6 + rnd() * 1.1, '#e0f2fe');
                    back += '<path d="M2 52c8-4 14-2 20 0s12 3 18 0 14-3 22 0v-2 4c0 4.4-3.6 8-8 8H10c-4.4 0-8-3.6-8-8z" fill="#f0f9ff"/>';
                    my = 9;
                    break;
                case 'hat':
                    front += '<path d="M14 26c3-11 14-17 26-13l5 13z" fill="#dc2626"/><path d="M11 27c9-3 25-3 36 0" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M39 13c4-2 9-1 11 3" stroke="#dc2626" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="51" cy="18" r="3.6" fill="#fff"/>';
                    my = 16;
                    break;
                case 'garland':
                    back += '<path d="M2 10q15 10 30 0t30 0" fill="none" stroke="#a3e635" stroke-width="1"/>';
                    ['#ef4444', '#facc15', '#3b82f6', '#ec4899', '#22c55e'].forEach(function (c, i) { back += star(7 + i * 12.5, 13.5 - (i % 2) * 2, 2.1, c); });
                    my = 15;
                    break;
                case 'leaves':
                    [[10, 10, -30, '#fbbf24'], [54, 12, 40, '#dc2626'], [9, 52, 20, '#ea580c'], [55, 53, -50, '#facc15']].forEach(function (l) {
                        back += '<path transform="translate(' + l[0] + ' ' + l[1] + ') rotate(' + l[2] + ')" d="M0-6c4 2 5 6 0 12-5-6-4-10 0-12z" fill="' + l[3] + '"/>';
                    });
                    break;
                case 'flowers':
                case 'sakura':
                    var pc = deco === 'sakura' ? '#fff1f7' : '#fef9c3';
                    [[10, 10, 1], [53, 12, .8], [10, 53, .7], [54, 52, 1]].forEach(function (f) {
                        back += '<g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')" fill="' + pc + '"><circle cy="-3" r="2.4"/><circle cx="2.9" cy="-.9" r="2.4"/><circle cx="1.8" cy="2.5" r="2.4"/><circle cx="-1.8" cy="2.5" r="2.4"/><circle cx="-2.9" cy="-.9" r="2.4"/><circle r="1.3" fill="' + (deco === 'sakura' ? '#f472b6' : '#f59e0b') + '"/></g>';
                    });
                    break;
                case 'sun':
                    back += '<g clip-path="url(#' + u + 'c)" stroke="#fff" stroke-opacity=".35" stroke-width="3">';
                    for (var r = 0; r < 12; r++) { var a = r * Math.PI / 6; back += '<path d="M32 34L' + (32 + Math.cos(a) * 46).toFixed(1) + ' ' + (34 + Math.sin(a) * 46).toFixed(1) + '"/>'; }
                    back += '</g>';
                    break;
                case 'bats':
                    back += '<g fill="#a8a29e"><path d="M10 12c2-2 4-2 5 0 1-2 3-2 5 0-2 0-3 1-5 3-2-2-3-3-5-3z"/><path d="M44 8c2-2 4-2 5 0 1-2 3-2 5 0-2 0-3 1-5 3-2-2-3-3-5-3z"/></g>';
                    break;
                case 'hearts':
                    [[10, 10, .7], [54, 14, .5], [12, 52, .5], [52, 52, .8]].forEach(function (h) {
                        back += '<path transform="translate(' + h[0] + ' ' + h[1] + ') scale(' + h[2] + ')" d="M0 6S-8 1-8-3a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 4-8 9-8 9z" fill="#ffe4e6" opacity=".85"/>';
                    });
                    break;
                case 'stars':
                    for (var t = 0; t < 16; t++) back += star(4 + rnd() * 56, 4 + rnd() * 56, .4 + rnd() * .9, '#fff');
                    back += '<path d="M52 8a7 7 0 1 0 4 12 6 6 0 0 1-4-12z" fill="#fef9c3"/>';
                    break;
                case 'planet':
                    for (var q = 0; q < 12; q++) back += star(4 + rnd() * 56, 4 + rnd() * 56, .4 + rnd() * .8, '#fff');
                    back += '<circle cx="51" cy="13" r="5" fill="#f97316"/><ellipse cx="51" cy="13" rx="9" ry="2.2" fill="none" stroke="#fde68a" stroke-width="1"/>';
                    break;
                case 'clap':
                    back += '<g clip-path="url(#' + u + 'c)"><rect x="2" y="2" width="60" height="11" fill="#f8fafc"/>';
                    for (var c2 = 0; c2 < 6; c2++) back += '<path d="M' + (4 + c2 * 11) + ' 2h5l-6 11h-5z" fill="#111827"/>';
                    back += '</g>';
                    my = 15;
                    break;
                case 'kernels':
                    front = '';
                    defs += '<filter id="' + u + 's"><feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-opacity=".5"/></filter>';
                    break;
                case 'anaglyph':
                    break;
                case 'screen':
                    back += '<path d="M6 12q26-6 52 0" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none"/>';
                    my = 14;
                    break;
                case 'laurel':
                    front += '<g fill="url(#' + u + 'm)" opacity=".9">';
                    for (var l2 = 0; l2 < 5; l2++) {
                        front += '<ellipse cx="' + (9 + l2 * 1.2) + '" cy="' + (48 - l2 * 7) + '" rx="1.6" ry="3.4" transform="rotate(' + (-30 + l2 * 8) + ' ' + (9 + l2 * 1.2) + ' ' + (48 - l2 * 7) + ')"/>';
                        front += '<ellipse cx="' + (55 - l2 * 1.2) + '" cy="' + (48 - l2 * 7) + '" rx="1.6" ry="3.4" transform="rotate(' + (30 - l2 * 8) + ' ' + (55 - l2 * 1.2) + ' ' + (48 - l2 * 7) + ')"/>';
                    }
                    front += '</g>';
                    ms = 0.34; my = 15;
                    break;
                case 'blinds':
                    back += '<g clip-path="url(#' + u + 'c)" fill="#000" opacity=".22">';
                    for (var b2 = 0; b2 < 7; b2++) back += '<rect x="2" y="' + (4 + b2 * 9) + '" width="60" height="4"/>';
                    back += '</g>';
                    break;
                case 'vhs':
                    back += '<g clip-path="url(#' + u + 'c)"><rect x="2" y="44" width="60" height="3" fill="#f43f5e"/><rect x="2" y="48" width="60" height="3" fill="#f59e0b"/><rect x="2" y="52" width="60" height="3" fill="#22d3ee"/></g>';
                    my = 8; ms = 0.36;
                    break;
                case 'scan':
                case 'code':
                    back += '<g clip-path="url(#' + u + 'c)" fill="' + (deco === 'code' ? '#16a34a' : '#000') + '" opacity="' + (deco === 'code' ? '.5' : '.18') + '">';
                    if (deco === 'scan') for (var sl = 0; sl < 20; sl++) back += '<rect x="2" y="' + (2 + sl * 3) + '" width="60" height="1"/>';
                    else for (var cl = 0; cl < 9; cl++) back += '<rect x="' + (5 + cl * 6.5) + '" y="' + (2 + rnd() * 20) + '" width="2" height="' + (14 + rnd() * 30) + '" rx="1"/>';
                    back += '</g>';
                    break;
                case 'grid':
                    back += '<g clip-path="url(#' + u + 'c)" stroke="#fff" stroke-opacity=".3" stroke-width=".8">';
                    for (var g2 = 0; g2 < 8; g2++) back += '<path d="M' + (2 + g2 * 8) + ' 2v60M2 ' + (2 + g2 * 8) + 'h60"/>';
                    back += '</g>';
                    break;
                case 'glitch':
                    break;
                case 'dots':
                    defs += '<pattern id="' + u + 'd" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.1" fill="#000" opacity=".25"/></pattern>';
                    back += rect('url(#' + u + 'd)');
                    break;
                case 'pixel':
                    break;
                case 'shine':
                    back += '<path d="M2 16C2 8.3 8.3 2 16 2h32c7.7 0 14 6.3 14 14v8C44 30 22 30 2 22z" fill="#fff" opacity=".22"/>';
                    break;
            }

            var tx = 32 - 55 * ms, ty = my;
            var mark = function (extra, dx, dy) { return '<g transform="translate(' + (tx + (dx || 0)).toFixed(2) + ' ' + (ty + (dy || 0)).toFixed(2) + ') scale(' + ms + ')" ' + extra + '>' + LAMPA_MARK + '</g>'; };
            var body;
            if (deco === 'glow') body = mark(paint + ' filter="url(#' + u + 'f)" opacity=".9"') + mark(paint);
            else if (deco === 'anaglyph' || deco === 'glitch') body = mark('fill="#22d3ee" opacity=".85"', -1.6, 0) + mark('fill="#f43f5e" opacity=".85"', 1.6, 0) + mark(paint);
            else if (deco === 'uamark') { defs += '<linearGradient id="' + u + 'u" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#0057b7"/><stop offset=".5" stop-color="#ffd700"/></linearGradient>'; body = mark('fill="url(#' + u + 'u)"'); }
            else if (deco === 'kernels') body = mark('fill="#fff" filter="url(#' + u + 's)"');
            else if (deco === 'pixel') {
                body = '<g fill="#fff">';
                // a stepped version of the mark: rings drawn as square blocks
                for (var py = 0; py < 11; py++) for (var px = 0; px < 12; px++) {
                    var dx = px - 5.5, dy = py - 6, d = Math.sqrt(dx * dx + dy * dy);
                    if (py > 9 && (d > 3.2)) continue;
                    if (d < 2.2 || (d > 3.2 && d < 4.2 && py > 3) || (d > 5 && d < 6 && py < 10)) body += '<rect x="' + (14 + px * 3) + '" y="' + (13 + py * 3) + '" width="2.8" height="2.8"/>';
                }
                body += '</g>';
            }
            else body = mark(paint);

            return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs>' + defs + '</defs>' + back + body + front + '</svg>';
        },

        /** Icon markup for the header / boot screen: a custom picture if set, else the chosen look. */
        html: function () {
            var url = AppIcon.url();
            if (url) return '<img class="andr-appicon__img" alt="" src="' + esc(url) + '">';
            return AppIcon.svg(AppIcon.current());
        },

        /**
         * Browser tab icon and the icon used when Lampa (web version) is added to a phone home screen.
         * The icon of an installed APK is inside the APK: a plugin cannot change it.
         */
        favicon: function () {
            try {
                var href = AppIcon.url() || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(AppIcon.svg(AppIcon.current()));
                ['icon', 'apple-touch-icon'].forEach(function (rel) {
                    var link = document.querySelector('link[rel="' + rel + '"]') || document.querySelector('link[rel~="' + rel + '"]');
                    if (!link) { link = document.createElement('link'); link.rel = rel; document.head.appendChild(link); }
                    link.href = href;
                });
            } catch (e) { }
        },

        apply: function () {
            if (Head.html) Head.html.find('.andr-logo__mark').html(AppIcon.html());
            AppIcon.favicon();
        }
    };

    /* =====================================================================
       Boot screen: replaces Lampa's loading screen (not drawn over it).
       Runs as soon as the file is loaded, while Lampa is still starting.
       ===================================================================== */

    var Boot = {
        STYLES: ['pulse', 'cinema', 'neon', 'minimal', 'stock'],

        style: function () { return String(sget('andrprod_boot', 'pulse') || 'pulse'); },

        markup: function (style) {
            var count = '';
            if (style === 'cinema') {
                count = '<div class="andr-boot__count"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="andr-boot__sweep" cx="50" cy="50" r="44"/><path d="M50 2v96M2 50h96"/></svg>' +
                    '<span>3</span><span>2</span><span>1</span></div>';
            }
            return '<div class="andr-boot andr-boot--' + style + (Theme.lite() ? ' andr-boot--lite' : '') + '">' +
                '<div class="andr-boot__bg"></div>' + count +
                '<div class="andr-boot__center">' +
                '<div class="andr-boot__icon">' + AppIcon.html() + '</div>' +
                '<div class="andr-boot__name">ANDRPROD</div>' +
                '<div class="andr-boot__bar"><i></i></div>' +
                '</div></div>';
        },

        css: function () {
            if (document.getElementById('andrprod-style')) return;
            var style = document.createElement('style');
            style.id = 'andrprod-style';
            style.textContent = CSS;
            document.head.appendChild(style);
        },

        /** Swaps Lampa's welcome picture and progress text for the chosen animation. Lampa removes it when ready. */
        run: function () {
            try {
                if (window.appready || !Theme.enabled()) return;
                var style = Boot.style();
                if (style === 'stock') return;
                var welcome = $('.welcome');
                if (!welcome.length) return;
                Boot.css();
                welcome.addClass('andr-welcome');
                $('.lp-step').parent().addClass('andr-boot-hidden');
                // on body, above Lampa's screen: it stays until its animation has played, even if Lampa is ready sooner
                Boot.el = $(Boot.markup(style)).appendTo('body');
                Boot.started = Date.now();
                Boot.min = style === 'cinema' ? 3300 : 1700;
                setTimeout(Boot.finish, 20000);
            } catch (e) { }
        },

        /** Called when Lampa is ready: fades out once the animation has had its time. */
        finish: function () {
            var el = Boot.el;
            if (!el) return;
            Boot.el = null;
            setTimeout(function () {
                el.addClass('andr-boot--out');
                setTimeout(function () { el.remove(); }, 500);
            }, Math.max(0, Boot.min - (Date.now() - Boot.started)) + 1200);
        },

        /** Plays the chosen animation once, full screen, so it can be seen without restarting. */
        preview: function (style) {
            var el = $(Boot.markup(style || Boot.style())).addClass('andr-boot--preview');
            $('body').append(el);
            var done = function () {
                window.removeEventListener('keydown', key, true);
                el.addClass('andr-boot--out');
                setTimeout(function () { el.remove(); }, 500);
            };
            var key = function (e) { e.preventDefault(); e.stopImmediatePropagation(); clearTimeout(t); done(); };
            window.addEventListener('keydown', key, true);
            el.on('click', function () { clearTimeout(t); done(); });
            var t = setTimeout(done, 3400);
        }
    };

    /* =====================================================================
       16:9 launcher tiles on the home screen, like a smart TV app row
       ===================================================================== */

    var Launcher = {
        items: function (all) {
            var list = Head.items().filter(function (n) { return n.id !== 'main'; }).map(function (n) {
                return { id: n.id, title: n.title, icon: n.mine_icon ? n.icon : G[{ movie: 'clapper', tv: 'series', anime: 'anime', cartoon: 'cartoon', iptv: 'tvon', services: 'reel', live: 'live' }[n.id]] || n.icon, run: n.run };
            });
            // streaming first: it is what people look for on a TV
            for (var si = 0; si < list.length; si++) if (list[si].id === 'services') { list.unshift(list.splice(si, 1)[0]); break; }
            var md = Mine.get();
            list = Mine.sort(list, md.launchOrder, function (n) { return n.id; });
            if (!all) list = list.filter(function (n) { return md.launchHidden.indexOf(n.id) < 0; });
            list.splice(Math.min(5, list.length), 0,
                { id: 'mood', title: tr('andr_chip_mood'), icon: G.smile, run: function () { Picker.open('mood'); } },
                { id: 'tonight', title: tr('andr_tonight'), icon: G.dice, run: function () { ProfilePage.open('tonight'); } }
            );
            return list;
        },

        row: function () {
            return function (call) {
                var shape = Cfg.get().launcher;
                call(customRowData({
                    title: tr('andr_launch'),
                    className: 'andr-launch andr-launch--' + shape,
                    build: function (row) {
                        Launcher.items().forEach(function (n) {
                            var c = tileColor(n.id);
                            var el = $('<div class="andr-app selector"><div class="andr-app__ico"></div><div class="andr-app__name"></div></div>');
                            el.css('background-image', 'linear-gradient(135deg, ' + c[0] + ', ' + c[1] + ')');
                            el.find('.andr-app__ico').html(n.icon);
                            el.find('.andr-app__name').text(n.title);
                            row.add(el, n.run);
                        });
                    }
                }));
            };
        }
    };

    var NAV_G = { main: 'home', movie: 'clapper', tv: 'series', anime: 'anime', cartoon: 'cartoon', iptv: 'tvon', services: 'reel', live: 'live' };

    /** Menu icon for the chosen icon set: classic line icons or the cinema set. */
    function navIcon(id, base) {
        if (Cfg.get().nav_icons === 'classic') return I[base];
        return G[NAV_G[id]] || I[base];
    }

    /* =====================================================================
       Personal overrides: menu items, logo, quick access, streaming tiles
       (saved per device, edited in Customize)
       ===================================================================== */

    var Mine = {
        get: function () {
            var d = sget('andrprod_mine', '{}');
            if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = {}; } }
            if (!d || typeof d !== 'object') d = {};
            ['nav', 'svc', 'groups', 'order', 'logo'].forEach(function (k) { if (!d[k] || typeof d[k] !== 'object' || d[k] instanceof Array) d[k] = {}; });
            ['custom', 'navOrder', 'launchHidden', 'launchOrder'].forEach(function (k) { if (!(d[k] instanceof Array)) d[k] = []; });
            return d;
        },
        edit: function (fn) { var d = Mine.get(); fn(d); sset('andrprod_mine', d); },

        /** Stable order by a saved id list; unknown ids keep their place after the listed ones. */
        sort: function (list, order, key) {
            if (!order || !order.length) return list;
            return list.map(function (x, i) {
                var p = order.indexOf(key(x));
                return { x: x, k: p < 0 ? 1000 + i : p, i: i };
            }).sort(function (a, b) { return a.k - b.k || a.i - b.i; }).map(function (o) { return o.x; });
        },

        /** Moves one id left (-1) or right (+1) in the current order and saves it. */
        move: function (ids, id, dir) {
            var i = ids.indexOf(id), j = i + dir;
            if (i < 0 || j < 0 || j >= ids.length) return ids;
            ids = ids.slice();
            ids[i] = ids[j]; ids[j] = id;
            return ids;
        },

        /** Menu items with personal names, icons and order. */
        nav: function (list) {
            var d = Mine.get();
            list.forEach(function (n) {
                var o = d.nav[n.id];
                if (!o) return;
                if (o.title) n.title = o.title;
                if (o.icon && G[o.icon]) { n.icon = G[o.icon]; n.mine_icon = true; }
            });
            var main = list.filter(function (n) { return n.id === 'main'; });
            var rest = list.filter(function (n) { return n.id !== 'main'; });
            return main.concat(Mine.sort(rest, d.navOrder, function (n) { return n.id; }));
        },

        /** Tiles of a streaming group: own services added, hidden ones dropped, own logo and colour applied. */
        items: function (g, withHidden) {
            var d = Mine.get();
            var list = g.items.concat(d.custom.filter(function (c) { return (c.group || 'mine') === g.key; }));
            list = Mine.sort(list, d.order[g.key], function (t) { return t.name; });
            return list.filter(function (t) { return withHidden || !(d.svc[t.name] && d.svc[t.name].hide); }).map(function (t) {
                var o = d.svc[t.name] || {};
                var c = {};
                for (var k in t) c[k] = t[k];
                if (o.logo) { c.img = o.logo; c.mine_logo = true; }
                if (o.color) c.color = o.color;
                if (o.title) c.label = o.title;
                c.hidden = !!o.hide;
                return c;
            });
        },

        groupOn: function (key) { return !Mine.get().groups[key]; }
    };

    var NAV = [
        { id: 'main', icon: 'home', title: 'andr_home', run: function () { if (!menuAction('main')) Lampa.Router.call('main', { title: tr('andr_home') }); } },
        { id: 'movie', icon: 'film', title: 'andr_movies', run: function () { Showcase.open('movie'); } },
        { id: 'tv', icon: 'series', title: 'andr_series', run: function () { Showcase.open('tv'); } },
        { id: 'anime', icon: 'anime', title: 'andr_anime', run: function () { Showcase.open('anime'); } },
        { id: 'cartoon', icon: 'cartoon', title: 'andr_cartoons', run: function () { Showcase.open('cartoon'); } },
        {
            id: 'iptv', icon: 'tv', title: 'andr_tvonline', run: function () {
                var item = findIptvItem();
                if (item) return fire(item[0]);
                Lampa.Select.show({
                    title: tr('andr_tvonline'),
                    items: [{ title: tr('andr_extensions'), subtitle: tr('andr_iptv_missing'), ext: true }],
                    onSelect: function () { Lampa.Extensions.show(); },
                    onBack: function () { Lampa.Controller.toggle('head'); }
                });
            }
        },
        { id: 'services', icon: 'tv', title: 'andr_services', run: function () { Tiles.page(); } },
        { id: 'live', icon: 'live', title: 'andr_streams', run: function () { Twitch.openPage(); } }
    ];

    var Head = {
        html: null,

        build: function () {
            var head = Lampa.Head.render();
            if (head.find('.andr-logo').length) return;

            var logo = $('<div class="andr-logo"><div class="andr-logo__mark">' + AppIcon.html() + '</div><div class="andr-logo__text">ANDRPROD</div><div class="andr-logo__beta">v' + VERSION + '</div></div>');
            logo.on('click', function () { NAV[0].run(); });

            var nav = $('<div class="andr-nav"></div>');
            Head.nav = nav;
            Head.renderNav();
            Head.scrollable(nav);

            var anchor = head.find('.head__menu-icon');
            if (anchor.length) anchor.after(logo); else head.find('.head__body').prepend(logo);
            logo.after(nav);

            var avatar = $('<div class="head__action selector andr-avatar"><div class="andr-avatar__img"></div><div class="andr-avatar__chev">' + I.chev + '</div></div>');
            onEnter(avatar, function () { ProfilePage.open('profile'); });
            var cubIcon = head.find('.open--profile');
            if (cubIcon.length) cubIcon.after(avatar); else head.find('.head__actions').append(avatar);

            Head.html = head;
            AppIcon.favicon();
            Head.updateAvatar();
            Head.updateLogo();

            var fitTimer;
            $(window).on('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(Head.fit, 150); });
            setTimeout(Head.fit, 50);
            setTimeout(Head.fit, 1500);
        },

        /** The navigation scrolls sideways instead of hiding labels; only the edge fades follow the width. */
        fit: function () {
            if (!Head.nav) return;
            // the phone header has two rows: keep the page content below it
            var wrap = document.querySelector('.wrap__content');
            if (wrap) wrap.style.paddingTop = window.innerWidth < 768 && Head.html ? Head.html[0].offsetHeight + 'px' : '';
            var n = Head.nav[0];
            var over = n.scrollWidth > n.clientWidth + 1;
            Head.nav.toggleClass('andr-nav--over', over);
            Head.nav.toggleClass('andr-nav--start', n.scrollLeft <= 2);
            Head.nav.toggleClass('andr-nav--end', n.scrollLeft + n.clientWidth >= n.scrollWidth - 2);
        },

        /** Every item: ANDRPROD sections plus the stock Lampa menu (and plugin items), minus hidden ones. */
        items: function () {
            var list = NAV.filter(function (n) { return n.id !== 'live' || Twitch.configured(); }).map(function (n) {
                return { id: n.id, title: tr(n.title), icon: navIcon(n.id, n.icon), run: n.run };
            });
            var iptv = findIptvItem();
            $('.menu .menu__item').each(function () {
                var el = $(this);
                var action = String(el.data('action') || '');
                var text = $.trim(el.find('.menu__text').text() || el.text());
                if (!text || el.closest('.andr-nav').length) return;
                if (/^(main|movie|tv|anime|cartoon|feed|console|edit)$/.test(action)) return;
                if (/shots|шотс|лента|стрічка|консоль|console/i.test(text + ' ' + action)) return;
                if (iptv && iptv[0] === this) return;
                var id = 'm_' + (action || text.toLowerCase().replace(/[^a-zа-яіїєё0-9]+/gi, '_'));
                if (list.some(function (x) { return x.id === id; })) return;
                list.push({
                    id: id,
                    title: text,
                    icon: el.find('.menu__ico').html() || I.list,
                    run: function () {
                        // look the item up again: Lampa may re-render its menu
                        var live = $('.menu .menu__item').filter(function () {
                            var a = String($(this).data('action') || '');
                            return action ? a === action : $.trim($(this).find('.menu__text').text()) === text;
                        })[0];
                        if (live) fire(live);
                    }
                });
            });
            return Mine.nav(list);
        },

        hidden: function () {
            var h = sget('andrprod_nav_hidden', '[]');
            if (typeof h === 'string') { try { h = JSON.parse(h); } catch (e) { h = []; } }
            return h instanceof Array ? h : [];
        },

        setHidden: function (id, hide) {
            var h = Head.hidden().filter(function (x) { return x !== id; });
            if (hide) h.push(id);
            sset('andrprod_nav_hidden', h);
            Head.renderNav();
        },

        renderNav: function () {
            var nav = Head.nav;
            if (!nav) return;
            var hidden = Head.hidden();
            var active = nav.find('.andr-nav__item.active').data('nav');
            nav.empty();
            Head.items().forEach(function (n) {
                if (n.id !== 'main' && hidden.indexOf(n.id) >= 0) return;
                var tc = tileColor(n.id);
                var el = $('<div class="andr-nav__item selector" data-nav="' + esc(n.id) + '"><span class="andr-nav__ico" style="--andr-ia:' + tc[0] + ';--andr-ib:' + tc[1] + '">' + n.icon + '</span><span class="andr-nav__text">' + esc(n.title) + '</span></div>');
                if (n.id === active) el.addClass('active');
                onEnter(el, n.run);
                // native listener: Lampa's head controller rebinds jQuery hover:focus handlers on its buttons
                el[0].addEventListener('hover:focus', function () { Head.reveal(el); });
                nav.append(el);
            });
            setTimeout(Head.fit, 30);
        },

        /** Keeps the focused item in view when moving with the remote / keyboard. */
        reveal: function (el) {
            var n = Head.nav[0], item = el[0];
            var left = item.offsetLeft - n.offsetLeft, pad = 24;
            if (left < n.scrollLeft + pad) Head.scrollTo(left - pad);
            else if (left + item.offsetWidth > n.scrollLeft + n.clientWidth - pad) Head.scrollTo(left + item.offsetWidth - n.clientWidth + pad);
        },

        scrollTo: function (x) {
            var n = Head.nav[0];
            x = Math.max(0, Math.min(x, n.scrollWidth - n.clientWidth));
            if (n.scrollTo) { try { n.scrollTo({ left: x, behavior: 'smooth' }); } catch (e) { n.scrollLeft = x; } }
            else n.scrollLeft = x;
        },

        /** Mouse wheel and drag scroll the bar on laptops; touch scrolls natively on phones and tablets. */
        scrollable: function (nav) {
            var n = nav[0];
            nav.on('scroll', function () { Head.fit(); });
            n.addEventListener('wheel', function (e) {
                if (n.scrollWidth <= n.clientWidth) return;
                var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
                n.scrollLeft += d;
                e.preventDefault();
            }, { passive: false });
            var down = false, sx = 0, sl = 0, moved = false;
            nav.on('mousedown', function (e) { down = true; moved = false; sx = e.pageX; sl = n.scrollLeft; });
            $(window).on('mousemove', function (e) {
                if (!down) return;
                if (Math.abs(e.pageX - sx) > 5) moved = true;
                if (moved) n.scrollLeft = sl - (e.pageX - sx);
            }).on('mouseup', function () { setTimeout(function () { down = false; }, 0); });
            // a drag must not count as a click on the item under the cursor
            n.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
            // plugin items appear in the Lampa menu later: rebuild when it changes
            var menu = $('.menu')[0];
            if (menu && window.MutationObserver) {
                var t;
                new MutationObserver(function () { clearTimeout(t); t = setTimeout(Head.renderNav, 300); }).observe(menu, { childList: true, subtree: true });
            }
        },

        updateAvatar: function () {
            if (!Head.html) return;
            var d = Profile.data();
            var box = Head.html.find('.andr-avatar__img');
            box.empty();
            if (d.avatar) {
                var img = $('<img alt="">');
                img.on('error', function () { box.text(Profile.initials(d.name)); });
                img.attr('src', d.avatar);
                box.append(img);
            } else box.text(Profile.initials(d.name));
        },

        updateLogo: function () {
            if (!Head.html) return;
            var ml = Mine.get().logo;
            var url = ml.img || '';
            var logo = Head.html.find('.andr-logo');
            logo.find('.andr-logo__text').text(ml.text || 'ANDRPROD');
            logo.find('.andr-logo__beta').toggle(!ml.nover);
            logo.find('.andr-logo__img').remove();
            if (url) {
                logo.prepend($('<img class="andr-logo__img" alt="ANDRPROD">').attr('src', url));
            }
            logo.toggleClass('andr-logo--custom', !!url);
        },

        active: function (object) {
            if (!Head.html || !object) return;
            var id = '';
            if (object.component === 'main') id = 'main';
            else if (object.component === 'andr_showcase') id = object.section;
            else if (object.component === 'andr_twitch') id = 'live';
            else if (object.component === 'category' && /^(movie|tv|anime)$/.test(object.url) && !object.genres) id = object.url;
            else id = 'm_' + ({ bookmarks: 'favorite', favorite: 'history' }[object.component] || object.component);
            $('body').toggleClass('andr--home', object.component === 'main');
            $('body').toggleClass('andr--stage-page', object.component === 'andr_picker');
            Head.html.find('.andr-nav__item').removeClass('active');
            var on = id ? Head.html.find('.andr-nav__item[data-nav="' + id + '"]') : $();
            on.addClass('active');
            if (on.length && Head.nav) setTimeout(function () { Head.reveal(on); }, 50);
        }
    };

    /* =====================================================================
       Custom line (implements the interface Lampa's Main expects from a row)
       ===================================================================== */

    function CustomRow(opt) {
        Emitter.call(this);
        this.opt = opt;
        this.data = opt.data || {};
        this.last = null;
    }
    CustomRow.prototype = Object.create(Emitter.prototype);

    CustomRow.prototype.create = function () {
        var self = this, opt = this.opt;

        this.html = $('<div class="andr-row layer--visible layer--render ' + (opt.className || '') + '"></div>');

        if (opt.title) {
            var head = $('<div class="andr-row__head"><div class="andr-row__title">' + (opt.brand || '') + '<span>' + esc(opt.title) + '</span>' + (opt.badge ? '<span class="andr-row__badge">' + esc(opt.badge) + '</span>' : '') + '</div></div>');
            if (opt.onMore) {
                var more = $('<div class="items-line__more selector">' + esc(tr('andr_see_all')) + '</div>');
                onEnter(more, opt.onMore);
                more.on('hover:focus', function () { self.last = more[0]; });
                head.append(more);
            }
            this.html.append(head);
        }

        this.scroll = new Lampa.Scroll({ horizontal: true, step: 300 });
        this.html.append(this.scroll.render(true));

        if (opt.build) opt.build.call(this, this);

        this.emit('create');
    };

    /** Adds a focusable element to the horizontal scroll. */
    CustomRow.prototype.add = function (el, enter) {
        var self = this;
        el = $(el);
        el.on('hover:focus', function () {
            self.last = el[0];
            self.scroll.update(el[0], true);
            self.emit('active');
        });
        el.on('hover:hover hover:touch', function () { self.last = el[0]; self.emit('active'); });
        if (enter) onEnter(el, enter);
        this.scroll.append(el[0]);
        return el;
    };

    CustomRow.prototype.toggle = function () {
        var self = this;
        Lampa.Controller.add('items_line', {
            link: this,
            toggle: function () {
                Lampa.Controller.collectionSet(self.html[0]);
                var first = self.scroll ? self.scroll.render(true).querySelector('.selector') : null;
                Lampa.Controller.collectionFocus(self.last || first || false, self.html[0]);
                self.emit('toggle');
            },
            right: function () { Navigator.move('right'); },
            left: function () {
                if (Navigator.canmove('left')) Navigator.move('left');
                else self.emit('left');
            },
            down: function () {
                if (self.opt.vertical && Navigator.canmove('down')) Navigator.move('down');
                else self.emit('down');
            },
            up: function () {
                if (self.opt.vertical && Navigator.canmove('up')) Navigator.move('up');
                else self.emit('up');
            },
            back: function () { self.emit('back'); }
        });
        Lampa.Controller.toggle('items_line');
    };

    CustomRow.prototype.render = function (js) { return js ? this.html[0] : this.html; };

    CustomRow.prototype.destroy = function () {
        if (this.opt.onDestroy) this.opt.onDestroy.call(this);
        if (this.scroll) this.scroll.destroy();
        if (this.html) this.html.remove();
        this.emit('destroy');
    };

    /** Wraps a CustomRow so Lampa's Main/partNext accepts it as a row. */
    function customRowData(opt) {
        return {
            title: opt.title || '',
            results: [{ andr_placeholder: true }],
            params: { createInstance: function () { return new CustomRow(opt); } }
        };
    }

    /* =====================================================================
       Ratings: TMDB (always), IMDb (imdbapi.dev or OMDb key), Kinopoisk (key)
       ===================================================================== */

    function xhr(url, headers, done) {
        try {
            var r = new XMLHttpRequest();
            r.open('GET', url, true);
            r.timeout = 12000;
            for (var h in headers || {}) r.setRequestHeader(h, headers[h]);
            r.onload = function () {
                var json = null;
                try { json = JSON.parse(r.responseText); } catch (e) { }
                done(r.status >= 200 && r.status < 300 ? json : null);
            };
            r.onerror = r.ontimeout = function () { done(null); };
            r.send();
        } catch (e) { done(null); }
    }

    var Ratings = {
        mem: {},
        waiting: {},

        key: function (card) { return (card.name || card.original_name || card.first_air_date ? 'tv' : 'movie') + '_' + card.id; },

        cached: function (card) {
            var k = Ratings.key(card);
            if (Ratings.mem[k]) return Ratings.mem[k];
            var store = obj(sget('andrprod_ratings', '{}'));
            var hit = store[k];
            if (hit && hit.t > Date.now() - 3 * 86400000) return (Ratings.mem[k] = hit);
            return null;
        },

        save: function (card, res) {
            var k = Ratings.key(card);
            res.t = Date.now();
            Ratings.mem[k] = res;
            var store = obj(sget('andrprod_ratings', '{}'));
            var keys = Object.keys(store);
            if (keys.length > 400) keys.sort(function (a, b) { return store[a].t - store[b].t; }).slice(0, 100).forEach(function (x) { delete store[x]; });
            store[k] = res;
            sset('andrprod_ratings', store);
        },

        /** done({imdb, kp}) — values are strings like "7.6" or empty. */
        get: function (card, done) {
            if (!card || !card.id) return done({});
            var hit = Ratings.cached(card);
            if (hit) return done(hit);
            var k = Ratings.key(card);
            if (Ratings.waiting[k]) return Ratings.waiting[k].push(done);
            Ratings.waiting[k] = [done];
            var finish = function (res) {
                Ratings.save(card, res);
                var list = Ratings.waiting[k] || [];
                delete Ratings.waiting[k];
                list.forEach(function (fn) { fn(res); });
            };
            var type = k.split('_')[0];
            Lampa.Api.sources.tmdb.get(type + '/' + card.id + '/external_ids', {}, function (ids) {
                var imdb = ids && ids.imdb_id;
                Ratings.fetch(imdb, card, finish);
            }, function () { finish({}); }, { life: 1000 * 60 * 60 * 24 * 30 });
        },

        fetch: function (imdb, card, done) {
            var res = { imdb: '', kp: '' };
            var kpKey = String(BUILTIN.kp || '').trim();
            var omdbKey = String(BUILTIN.omdb || '').trim();
            var num = function (v) { v = parseFloat(v); return v > 0 ? v.toFixed(1) : ''; };

            var stepImdb = function () {
                if (res.imdb || !imdb) return done(res);
                if (omdbKey) {
                    return xhr('https://www.omdbapi.com/?i=' + encodeURIComponent(imdb) + '&apikey=' + encodeURIComponent(omdbKey), {}, function (j) {
                        if (j && j.imdbRating && j.imdbRating !== 'N/A') res.imdb = num(j.imdbRating);
                        done(res);
                    });
                }
                xhr('https://api.imdbapi.dev/titles/' + encodeURIComponent(imdb), {}, function (j) {
                    if (j && j.rating && j.rating.aggregateRating) res.imdb = num(j.rating.aggregateRating);
                    done(res);
                });
            };

            if (kpKey && imdb) {
                xhr('https://kinopoiskapiunofficial.tech/api/v2.2/films?imdbId=' + encodeURIComponent(imdb), { 'X-API-KEY': kpKey }, function (j) {
                    var f = j && j.items && j.items[0];
                    if (f) {
                        res.kp = num(f.ratingKinopoisk);
                        res.imdb = num(f.ratingImdb);
                    }
                    stepImdb();
                });
            } else stepImdb();
        },

        /** Small rating badges: TMDB always, IMDb / KP when known. */
        badges: function (card, r) {
            var out = '';
            if (card.vote_average) out += '<span class="andr-rate andr-rate--tmdb"><b>TMDB</b>' + parseFloat(card.vote_average).toFixed(1) + '</span>';
            if (r && r.imdb) out += '<span class="andr-rate andr-rate--imdb"><b>IMDb</b>' + r.imdb + '</span>';
            if (r && r.kp) out += '<span class="andr-rate andr-rate--kp"><b>КП</b>' + r.kp + '</span>';
            return out;
        }
    };

    /* =====================================================================
       Stage: the big backdrop behind the home screen follows the focused title
       ===================================================================== */

    var Stage = {
        el: null,
        flip: false,
        timer: null,
        url: '',
        owner: 'hero',

        /** Who drives the backdrop: the hero banner or the focused card. The banner never overrides a card. */
        claim: function (who, card) {
            Stage.owner = who;
            $('body').toggleClass('andr--stage-hero', who === 'hero');
            if (card) Stage.set(card, who);
            // a card focus arms its own in-card trailer (focusCard); anything else stops it
            if (who !== 'card') Preview.stop();
        },

        init: function () {
            if ($('.andr-stage').length) return;
            Stage.el = $('<div class="andr-stage"><div class="andr-stage__img"></div><div class="andr-stage__img"></div><div class="andr-stage__shade"></div></div>');
            $('body').prepend(Stage.el);
        },

        set: function (card, who) {
            if (!Stage.el || !card) return;
            if ((who || 'card') !== Stage.owner) return;
            clearTimeout(Stage.timer);
            Stage.timer = setTimeout(function () {
                var url = backdrop(card, 'w1280');
                if (!url || url === Stage.url) return;
                Stage.url = url;
                var img = new Image();
                img.onload = function () {
                    if (Stage.url !== url) return;
                    var layers = Stage.el.find('.andr-stage__img');
                    Stage.flip = !Stage.flip;
                    var show = layers.eq(Stage.flip ? 1 : 0), hide = layers.eq(Stage.flip ? 0 : 1);
                    show.css('background-image', 'url("' + url + '")').addClass('visible');
                    hide.removeClass('visible');
                };
                img.src = url;
            }, 280);
        }
    };

    /* =====================================================================
       Poster preview (1.1.5): hold a poster in focus for 4 s and its trailer plays,
       muted, in place of the backdrop. Any move, opening the title or the player stops it.
       ===================================================================== */

    var Preview = {
        DELAY: 4000,
        timer: 0,
        seq: 0,
        el: null,
        card: null,

        on: function () {
            var c = Cfg.get();
            return c.card_trailer !== false && !c.safe && Theme.enabled() && Perf.level() !== 'turbo' && !Trailer.touch();
        },

        /** The card still holds the focus (remote) or the pointer (mouse). */
        held: function (el) {
            if (!el || !el[0] || !document.body.contains(el[0])) return false;
            return el.hasClass('focus') || el.hasClass('hover') || el.is(':hover');
        },

        /** Nothing on top of the page and no video playing. */
        ok: function (el) {
            if (!Preview.held(el) || Trailer.el) return false;
            try { if (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()) return false; } catch (e) { }
            // Rows use 'items_line' / 'content' / 'head' depending on the Lampa build; refuse only overlays.
            try { var n = String(Lampa.Controller.enabled().name || ''); if (/select|modal|keyboard|settings|player|menu|search|notice|android|torrent/i.test(n)) return false; } catch (e) { }
            return true;
        },

        /** Called on every card focus: after 4 s on the same card its trailer plays inside the card. */
        arm: function (card, el) {
            if (el && Preview.card && Preview.card[0] === el[0]) return;
            Preview.stop();
            if (!card || !el || !Preview.on()) return;
            var seq = Preview.seq;
            Preview.timer = setTimeout(function () {
                if (seq !== Preview.seq || !Preview.ok(el)) return;
                Trailer.videos(card, null, function (key) {
                    if (!key || seq !== Preview.seq || !Preview.ok(el)) return;
                    Preview.play(key, seq, el);
                });
            }, Preview.DELAY);
        },

        /** Sizes the player so a 16:9 video covers the card without black bars. */
        fit: function () {
            if (!Preview.el) return;
            var w = Preview.el.width(), h = Preview.el.height();
            if (!w || !h) return;
            // 1.3x: crops the YouTube title bar and control strip out of the small card
            var vw = Math.max(w, h * 16 / 9) * 1.3, vh = vw * 9 / 16;
            Preview.el.find('iframe').css({ width: Math.ceil(vw) + 'px', height: Math.ceil(vh) + 'px', marginLeft: -Math.ceil(vw / 2) + 'px', marginTop: -Math.ceil(vh / 2) + 'px' });
        },

        cmd: function (frame, func, args) {
            try { frame[0].contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (e) { }
        },

        play: function (key, seq, el) {
            var host = el.find('.card__view').first();
            if (!host.length) host = el;
            var sound = Cfg.get().card_trailer_sound !== false;
            var box = $('<div class="andr-ctrailer"><iframe frameborder="0" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe></div>');
            var frame = box.find('iframe');
            host.append(box);
            el.addClass('andr-ctrailer-on');
            Preview.el = box;
            Preview.card = el;
            Preview.fit();
            var listen = function () {
                try { frame[0].contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'andr-preview', channel: 'widget' }), '*'); } catch (err) { }
            };
            frame.on('load', function () { listen(); setTimeout(listen, 800); });
            Preview.onMessage = function (ev) {
                if (seq !== Preview.seq || !Preview.el || ev.source !== frame[0].contentWindow) return;
                var d;
                try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (err) { return; }
                if (!d) return;
                if (d.event === 'onError' || (d.info && d.info.videoData && d.info.videoData.errorCode)) return Preview.stop();
                // shown a moment later: YouTube flashes its title bar when a video starts
                if (d.info && d.info.playerState === 1 && !box.data('shown')) { box.data('shown', 1); setTimeout(function () { if (seq === Preview.seq) box.addClass('playing'); }, 3600); }
            };
            window.addEventListener('message', Preview.onMessage);
            frame.attr('src', Trailer.src(key, sound));
            // the browser refused sound without a tap: play it muted instead of not at all
            if (sound) Preview.retry = setTimeout(function () {
                if (seq === Preview.seq && !box.data('shown')) { Preview.cmd(frame, 'mute'); Preview.cmd(frame, 'playVideo'); }
            }, 3500);
            // YouTube blocked or slow: give up quietly, the poster stays
            Preview.watch = setTimeout(function () { if (seq === Preview.seq && !box.data('shown')) Preview.stop(); }, 12000);
            // focus or pointer left the card: stop at once
            Preview.poll = setInterval(function () { if (seq !== Preview.seq || !Preview.held(el)) Preview.stop(); }, 300);
        },

        stop: function () {
            Preview.seq++;
            clearTimeout(Preview.timer);
            clearTimeout(Preview.watch);
            clearTimeout(Preview.retry);
            clearInterval(Preview.poll);
            if (Preview.onMessage) { window.removeEventListener('message', Preview.onMessage); Preview.onMessage = null; }
            if (Preview.card) { Preview.card.removeClass('andr-ctrailer-on'); Preview.card = null; }
            if (Preview.el) {
                var el = Preview.el;
                Preview.el = null;
                el.find('iframe').attr('src', 'about:blank');
                el.remove();
            }
        }
    };

    /* =====================================================================
       Home rows as wide backdrop cards with the official title logo
       ===================================================================== */

    /** Turns a row of TMDB cards into wide backdrop cards (stock Lampa card style 'wide'). */
    function widenRow(json) {
        if (Cfg.get().layout !== 'wide') return;
        if (!json || !json.results || !json.results.length) return;
        if (json.params && json.params.createInstance) return;
        var list = json.results;
        var withBack = list.filter(function (c) { return c && c.backdrop_path && !c.profile_path && !(c.params && (c.params.createInstance || c.params.style)); });
        if (withBack.length < list.length * 0.7) return;
        // one shape per row: titles without a still are dropped instead of showing as a lone poster
        list = json.results = list.filter(function (c) { return c && c.backdrop_path; });
        list.forEach(function (c) {
            c.params = c.params || {};
            c.params.style = { name: 'wide' };
        });
        json.andr_wide = true;
    }

    function decorateWideCard(el, cd) {
        if (el.hasClass('andr-wide-done')) return;
        el.addClass('andr-wide-done');
        var view = el.find('.card__view');
        view.append('<div class="andr-card-rates">' + Ratings.badges(cd, Ratings.cached(cd)) + '</div>');
        titleLogo(cd, 'w300', function (url) {
            var logo = $('<img class="andr-card-logo" alt="">');
            logo.on('load', function () { view.append(logo); el.addClass('andr-has-logo'); });
            logo.attr('src', url);
        });
    }

    /** Poster cards: year in the corner, rating coloured by value (green / yellow / red). */
    function voteClass(v) {
        v = parseFloat(v) || 0;
        return v >= 7 ? 'andr-v--hi' : v >= 5.5 ? 'andr-v--mid' : 'andr-v--lo';
    }

    function decoratePosterCard(el, cd) {
        if (el.hasClass('andr-poster-done')) return;
        el.addClass('andr-poster-done');
        var view = el.find('.card__view');
        var y = year(cd);
        if (y && !view.find('.andr-pyear').length) view.append('<div class="andr-pyear">' + esc(y) + '</div>');
        var vote = view.find('.card__vote');
        if (vote.length) vote.addClass(voteClass(cd.vote_average || vote.text()));
    }

    function focusCard(el, cd) {
        Stage.claim('card', cd);
        Preview.arm(cd, el);
        if (el.data('andr-rated')) return;
        el.data('andr-rated', 1);
        Ratings.get(cd, function (r) {
            el.find('.andr-card-rates').html(Ratings.badges(cd, r));
        });
    }

    /* =====================================================================
       Hero banner (big cinematic carousel)
       ===================================================================== */

    function HeroRow(items) {
        CustomRow.call(this, { vertical: true });
        this.items = items;
        this.index = 0;
        this.timer = null;
    }
    HeroRow.prototype = Object.create(CustomRow.prototype);

    HeroRow.prototype.create = function () {
        var self = this;
        this.html = $('<div class="andr-hero andr-hero--loading layer--visible layer--render">' +
            '<div class="andr-hero__bg"></div>' +
            '<div class="andr-hero__body">' +
            '<div class="andr-hero__head"></div>' +
            '<div class="andr-hero__meta"></div>' +
            '<div class="andr-hero__descr"></div>' +
            '<div class="andr-hero__buttons"></div>' +
            '</div>' +
            '<div class="andr-hero__arrow andr-hero__arrow--prev selector">' + I.left + '</div>' +
            '<div class="andr-hero__arrow andr-hero__arrow--next selector">' + I.right + '</div>' +
            '<div class="andr-hero__dots"></div>' +
            '</div>');

        var buttons = this.html.find('.andr-hero__buttons');
        var watch = $('<div class="andr-btn andr-btn--primary selector">' + I.play + '<span>' + esc(tr('andr_watch')) + '</span></div>');
        var book = $('<div class="andr-btn selector andr-hero__book">' + I.bookmark + '<span>' + esc(tr('andr_to_list')) + '</span></div>');
        var info = $('<div class="andr-btn selector">' + I.info + '<span>' + esc(tr('andr_details')) + '</span></div>');
        buttons.append(watch, book, info);

        onEnter(watch, function () { watchCard(self.items[self.index]); });
        onEnter(info, function () { openCard(self.items[self.index]); });
        onEnter(book, function () {
            var card = self.items[self.index];
            Lampa.Favorite.toggle('book', card);
            Lampa.Noty.show(tr(Lampa.Favorite.check(card).book ? 'andr_added' : 'andr_removed'));
            self.paintBook();
        });

        onEnter(this.html.find('.andr-hero__arrow--prev'), function () { self.go(-1); });
        onEnter(this.html.find('.andr-hero__arrow--next'), function () { self.go(1); });

        var dots = this.html.find('.andr-hero__dots');
        this.items.forEach(function (c, i) {
            var dot = $('<div class="andr-hero__dot"></div>');
            dot.on('click', function () { self.show(i); });
            dots.append(dot);
        });

        this.html.find('.selector').on('hover:focus hover:hover', function () {
            self.last = this;
            self.emit('active');
            self.stop();
            Stage.claim('hero', self.items[self.index]);
        });

        Stage.claim('hero');
        this.show(0);
        this.play();
        this.emit('create');
    };

    HeroRow.prototype.paintBook = function () {
        var card = this.items[this.index];
        var inList = false;
        try { inList = Lampa.Favorite.check(card).book; } catch (e) { }
        var b = this.html.find('.andr-hero__book');
        b.toggleClass('is-active', !!inList);
        b.find('span').text(tr(inList ? 'andr_in_list' : 'andr_to_list'));
        b.find('svg').replaceWith($(inList ? I.check : I.bookmark));
    };

    HeroRow.prototype.show = function (i) {
        var self = this;
        var len = this.items.length;
        this.index = (i + len) % len;
        var card = this.items[this.index];
        var bg = this.html.find('.andr-hero__bg');
        var url = backdrop(card, 'original');

        bg.removeClass('loaded');
        Stage.set(card, 'hero');
        var img = new Image();
        img.onload = function () {
            if (self.items[self.index] !== card) return;
            bg.css('background-image', 'url("' + url + '")').addClass('loaded');
            self.html.removeClass('andr-hero--loading');
        };
        img.onerror = function () { self.html.removeClass('andr-hero--loading'); };
        img.src = url;

        var title = card.title || card.name || '';
        var head = this.html.find('.andr-hero__head');
        head.html('<div class="andr-hero__title">' + esc(title) + '</div>');
        this.loadLogo(card, head);

        this.paintMeta(card, null);
        this.loadDetails(card);
        Ratings.get(card, function (r) {
            if (self.items[self.index] === card) self.html.find('.andr-hero__rates').html(Ratings.badges(card, r));
        });
        this.html.find('.andr-hero__descr').text(card.overview || '');
        this.html.find('.andr-hero__dot').removeClass('active').eq(this.index).addClass('active');
        this.paintBook();
    };

    HeroRow.prototype.paintMeta = function (card, details) {
        var meta = [];
        var quality = card.release_quality || card.quality;
        if (quality) meta.push('<span class="andr-tag andr-tag--accent">' + esc(quality) + '</span>');
        if (year(card)) meta.push('<span class="andr-tag">' + esc(year(card)) + '</span>');
        var time = details ? runtime(details) : '';
        if (time) meta.push('<span class="andr-tag">' + esc(time) + '</span>');
        var g = genres(card);
        if (g) meta.push('<span class="andr-tag">' + esc(g) + '</span>');
        meta.push('<span class="andr-hero__rates">' + Ratings.badges(card, Ratings.cached(card)) + '</span>');
        this.html.find('.andr-hero__meta').html(meta.join(''));
    };

    /** Runtime (movie) or episode length / seasons (tv) from TMDB details. */
    HeroRow.prototype.loadDetails = function (card) {
        var self = this;
        var type = card.media_type === 'tv' || card.name ? 'tv' : 'movie';
        Lampa.Api.sources.tmdb.get(type + '/' + card.id, {}, function (json) {
            if (self.items[self.index] !== card || !json) return;
            self.paintMeta(card, json);
        }, function () { }, { life: 1000 * 60 * 60 * 24 * 7 });
    };

    /** Official title logo from TMDB images (falls back to text title). */
    HeroRow.prototype.loadLogo = function (card, head) {
        var self = this;
        titleLogo(card, 'w500', function (url) {
            if (self.items[self.index] !== card) return;
            var img = $('<img class="andr-hero__logo" alt="">');
            img.on('load', function () { head.find('.andr-hero__title').remove(); head.prepend(img); });
            img.attr('src', url);
        });
    };

    HeroRow.prototype.go = function (step) { this.show(this.index + step); };

    HeroRow.prototype.play = function () {
        var self = this;
        this.stop();
        this.timer = setInterval(function () {
            if (!self.html || !document.body.contains(self.html[0])) return;
            if (self.html.find('.focus').length) return;
            if (Stage.owner !== 'hero') return;
            self.go(1);
        }, 9000);
    };

    HeroRow.prototype.stop = function () { clearInterval(this.timer); };

    HeroRow.prototype.toggle = function () {
        var self = this;
        Lampa.Controller.add('items_line', {
            link: this,
            toggle: function () {
                Lampa.Controller.collectionSet(self.html[0]);
                Lampa.Controller.collectionFocus(self.last || self.html.find('.andr-btn--primary')[0], self.html[0]);
                self.emit('toggle');
            },
            right: function () {
                if (Navigator.canmove('right')) Navigator.move('right');
                else self.go(1);
            },
            left: function () {
                if (Navigator.canmove('left')) Navigator.move('left');
                else self.emit('left');
            },
            down: function () { self.emit('down'); },
            up: function () { self.emit('up'); },
            back: function () { self.emit('back'); }
        });
        Lampa.Controller.toggle('items_line');
    };

    HeroRow.prototype.destroy = function () {
        this.stop();
        if (this.html) this.html.remove();
        this.emit('destroy');
    };

    var Hero = {
        row: function () {
            return function (call) {
                Lampa.Api.sources.tmdb.get('trending/all/week', {}, function (json) {
                    var items = (json.results || []).filter(function (c) {
                        return c.backdrop_path && (c.media_type === 'movie' || c.media_type === 'tv') && c.overview;
                    }).slice(0, 6);
                    items.forEach(function (c) { c.source = 'tmdb'; });
                    if (!items.length) return call();
                    call({
                        title: '',
                        results: [{ andr_placeholder: true }],
                        params: { createInstance: function () { return new HeroRow(items); } }
                    });
                }, function () { call(); }, { life: 1000 * 60 * 60 * 6 });
            };
        }
    };

    /* =====================================================================
       "New in cinemas" — wide backdrop cards with title logos
       ===================================================================== */

    function wideCard(card) {
        var el = $('<div class="andr-wide selector"><div class="andr-wide__img"></div><div class="andr-wide__shade"></div><div class="andr-wide__title"></div></div>');
        var title = card.title || card.name || '';
        el.find('.andr-wide__title').text(title);
        var img = el.find('.andr-wide__img');
        var src = backdrop(card, 'w780');
        if (src) img.css('background-image', 'url("' + src + '")');
        var quality = card.release_quality || card.quality;
        if (quality) el.append('<div class="andr-wide__q">' + esc(quality) + '</div>');
        el.append('<div class="andr-card-rates">' + Ratings.badges(card, Ratings.cached(card)) + '</div>');
        el.on('hover:focus hover:hover', function () { focusCard(el, card); });
        titleLogo(card, 'w300', function (url) {
            var logo = $('<img class="andr-wide__logo" alt="">');
            logo.on('load', function () { el.find('.andr-wide__title').replaceWith(logo); });
            logo.attr('src', url);
        });
        return el;
    }

    var NewRow = {
        row: function () {
            return function (call) {
                // fresh releases of the last 60 days (the stock "Now playing" row is shown separately)
                var url = 'discover/movie?sort_by=popularity.desc&with_release_type=2|3|4|5&primary_release_date.gte=' + dateShift(-60) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=5';
                Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                    var items = (json.results || []).filter(function (c) { return c.backdrop_path; }).slice(0, 18);
                    if (!items.length) return call();
                    items.forEach(function (c) { c.source = 'tmdb'; });
                    // vertical cards chosen: a plain poster row like every other one
                    if (Cfg.get().layout !== 'wide') return call({ title: tr('andr_r_new_movies'), results: items, url: url, source: 'tmdb', page: 1, total_pages: 2 });
                    call(customRowData({
                        title: tr('andr_r_new_movies'),
                        className: 'andr-row--wide',
                        onMore: function () { Lampa.Router.call('category_full', { url: url, title: tr('andr_r_new_movies'), source: 'tmdb' }); },
                        build: function (row) {
                            items.forEach(function (c) { row.add(wideCard(c), function () { openCard(c); }); });
                        }
                    }));
                }, function () { call(); }, { life: 1000 * 60 * 60 * 6 });
            };
        }
    };

    /* =====================================================================
       "Continue watching" — wide progress cards from Lampa history + timeline
       ===================================================================== */

    function clock(sec) {
        sec = Math.max(0, Math.round(sec || 0));
        var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60;
        var pad = function (n) { return (n < 10 ? '0' : '') + n; };
        return (h ? h + ':' + pad(m) : m) + ':' + pad(s2);
    }

    /** Latest watched episode of a series: {season, episode, view} or null. */
    function lastEpisode(card) {
        var best = null;
        var seasons = Math.min(card.number_of_seasons || 3, 8);
        try {
            for (var s = 1; s <= seasons; s++) {
                for (var e = 1; e <= 30; e++) {
                    var v = Lampa.Timeline.watchedEpisode(card, s, e, true);
                    if (v && v.percent && (!best || (v.updated || 0) >= (best.view.updated || 0))) best = { season: s, episode: e, view: v };
                }
            }
        } catch (err) { }
        return best;
    }

    function continueInfo(card) {
        var tv = !!(card.original_name || card.name || card.first_air_date);
        var info = { percent: 0, sub: '', time: '' };
        try {
            if (tv) {
                var ep = lastEpisode(card);
                if (ep) {
                    info.percent = ep.view.percent;
                    info.sub = 'S' + ep.season + ' · E' + ep.episode;
                    if (ep.view.duration) info.time = clock(ep.view.time) + ' / ' + clock(ep.view.duration);
                } else info.sub = tr('andr_tv_short') + (year(card) ? ' · ' + year(card) : '');
            } else {
                var v = Lampa.Timeline.watched(card, true);
                info.percent = v && v.percent || 0;
                if (v && v.duration) {
                    var left = Math.max(0, Math.round((v.duration - v.time) / 60));
                    info.sub = tr('andr_left') + ' ' + left + ' ' + tr('andr_m');
                    info.time = clock(v.time) + ' / ' + clock(v.duration);
                } else info.sub = year(card) || '';
            }
        } catch (err) { }
        return info;
    }

    function continueCard(card) {
        var info = continueInfo(card);
        var el = $('<div class="andr-cont selector">' +
            '<div class="andr-cont__img"></div>' +
            '<div class="andr-cont__body">' +
            '<div class="andr-cont__play">' + I.play + '</div>' +
            '<div class="andr-cont__text"><div class="andr-cont__title"></div><div class="andr-cont__sub"></div></div>' +
            '</div>' +
            '<div class="andr-cont__time"></div>' +
            '<div class="andr-cont__bar"><div></div></div>' +
            '</div>');
        el.find('.andr-cont__title').text(card.title || card.name || '');
        el.find('.andr-cont__sub').text(info.sub);
        el.find('.andr-cont__time').text(info.time);
        el.find('.andr-cont__bar div').css('width', Math.min(100, info.percent || 0) + '%');
        if (!info.percent) el.find('.andr-cont__bar').addClass('hide');
        var src = backdrop(card, 'w780') || poster(card);
        if (src) el.find('.andr-cont__img').css('background-image', 'url("' + src + '")');
        return el;
    }

    var ContinueRow = {
        row: function () {
            return function (call) {
                var list = [];
                try {
                    list = Lampa.Favorite.continues('movie').concat(Lampa.Favorite.continues('tv'), Lampa.Favorite.continues('anime'));
                } catch (e) { }
                if (!list.length) return call();
                call(customRowData({
                    title: tr('andr_continue'),
                    className: 'andr-row--continue',
                    onMore: function () { ProfilePage.open('continue'); },
                    build: function (row) {
                        list.slice(0, 12).forEach(function (c) {
                            var el = continueCard(c);
                            el.on('hover:focus hover:hover', function () { Stage.claim('card', c); });
                            row.add(el, function () { openCard(c); });
                        });
                    }
                }));
            };
        }
    };

    /* =====================================================================
       Category chips under the banner
       ===================================================================== */

    var CHIPS = [
        { id: 'new', icon: 'fire', title: 'andr_chip_new', run: function () { Lampa.Router.call('category_full', { url: 'movie/now_playing', title: tr('andr_r_new_movies'), source: 'tmdb' }); } },
        { id: 'popular', icon: 'trend', title: 'andr_chip_popular', run: function () { Lampa.Router.call('category_full', { url: 'movie/popular', title: tr('andr_r_popular_movies'), source: 'tmdb' }); } },
        { id: 'top', icon: 'star', title: 'andr_chip_top', run: function () { Lampa.Router.call('category_full', { url: 'movie/top_rated', title: tr('andr_r_best_movies'), source: 'tmdb' }); } },
        { id: 'collections', icon: 'layers', title: 'andr_chip_collections', run: function () { Showcase.open('collections'); } },
        {
            id: 'genres', icon: 'grid', title: 'andr_chip_genres', run: function () { Picker.open('genres'); }
        },
        { id: 'mood', icon: 'smile', title: 'andr_chip_mood', run: function () { Picker.open('mood'); } },
        { id: 'picks', icon: 'bookmark', title: 'andr_chip_picks', run: function () { Showcase.open('picks'); } },
        { id: 'soon', icon: 'calendar', title: 'andr_chip_soon', run: function () { Lampa.Router.call('category_full', { url: 'movie/upcoming', title: tr('andr_r_upcoming'), source: 'tmdb' }); } }
    ];

    var Chips = {
        row: function () {
            return function (call) {
                call(customRowData({
                    className: 'andr-chips',
                    build: function (row) {
                        CHIPS.forEach(function (c, i) {
                            var el = $('<div class="andr-chip selector' + (i === 0 ? ' active' : '') + '">' + I[c.icon] + '<span>' + esc(tr(c.title)) + '</span></div>');
                            row.add(el, c.run);
                        });
                    }
                }));
            };
        }
    };

    /* =====================================================================
       Streaming platforms — real data from TMDB watch providers (JustWatch)
       ===================================================================== */

    /*
     * Where each row gets its data:
     *  - site:     popular titles taken from the service's own website (its "most popular" shelves),
     *              matched to TMDB cards by hand; the date says when the list was taken.
     *  - provider: TMDB watch providers (JustWatch data) for the region.
     *  - network:  the service's own series in TMDB (network id), newest popularity first.
     */
    var SITE_DATE = '03.12.2026';
    var PLATFORMS = [
        {
            key: 'kyivstar', group: 'ua', title: 'Київстар ТБ', color: '#00a3e0', site: 'tv.kyivstar.ua',
            movie: [1101412, 1493123, 1600580, 1340206, 1368337, 1122573, 1554125, 1261825, 1686683, 1658840, 1479369, 1341138, 1459612, 1325734, 1265063, 977942, 1400201, 24438, 1491911],
            tv: [286700, 342527, 340209, 305795, 247718, 153312, 338070, 310537, 1981, 65555, 104877, 71712, 245914, 279427, 282627, 335271, 52645, 334560, 338013]
        },
        {
            key: 'sweettv', group: 'ua', title: 'SWEET.TV', color: '#ff2d55', site: 'sweet.tv',
            movie: [1306884, 1483101, 1368337, 1153576, 1087328, 1518752, 872585, 361743, 70160, 675353, 752623, 1234821, 1071585, 392044, 402431],
            tv: [246386, 241549, 306813, 316068, 251597, 272418, 110173, 118189, 228079, 91520, 246864, 1408, 39351, 62560, 277044, 5920, 33907, 74447, 87108]
        },
        {
            key: 'megogo', group: 'ua', title: 'MEGOGO', color: '#0b72ff', site: 'megogo.net',
            movie: [1087328, 1329016, 1273221, 1325734, 1101383, 1083381, 1263337, 1377237, 438631, 1302904, 87513, 1081003, 601666, 274855],
            tv: [288130, 272418, 280880, 91520, 259909, 223397, 247718, 314360, 95350, 5920, 153312, 81723, 290856, 1668, 200875]
        },
        { key: 'netflix', group: 'world', title: 'Netflix', color: '#e50914', match: /^netflix$/i, regions: ['UA', 'US'] },
        { key: 'disney', group: 'world', title: 'Disney+', color: '#113ccf', match: /^disney plus$|^disney\+$/i, regions: ['US'] },
        { key: 'prime', group: 'world', title: 'Prime Video', color: '#00a8e1', match: /^amazon prime video$/i, regions: ['US'] },
        { key: 'max', group: 'world', title: 'Max', color: '#002be7', match: /^(hbo )?max$/i, regions: ['UA', 'US'] },
        { key: 'kinopoisk', group: 'ru', title: 'Кинопоиск', color: '#ff5500', network: 3827 },
        { key: 'ivi', group: 'ru', title: 'Иви', color: '#ea003d', network: 3923 },
        { key: 'okko', group: 'ru', title: 'Okko', color: '#5a2bd9', network: 3871 },
        { key: 'wink', group: 'ru', title: 'Wink', color: '#ff4f12', network: 5806 }
    ];

    /**
     * Fresh "popular" lists of Київстар ТБ / MEGOGO / SWEET.TV, published daily by tools/update-lists.js.
     * The file holds titles; each one is found in TMDB through Lampa and the match is cached for a week.
     * Any failure (no URL, network, bad file, too few matches) falls back to the lists built into the plugin.
     */
    var SiteLists = {
        json: null,
        waiting: null,
        TTL: 6 * 3600000,

        load: function (done) {
            var url = String(BUILTIN.lists_url || '').trim();
            if (!url) return done();
            if (SiteLists.json) return done();
            var cache = obj(sget('andrprod_sitelists', '{}'));
            if (cache.time && cache.time > Date.now() - SiteLists.TTL && SiteLists.valid(cache.json)) {
                SiteLists.json = cache.json;
                return done();
            }
            if (SiteLists.waiting) return SiteLists.waiting.push(done);
            SiteLists.waiting = [done];
            var finish = function (json) {
                if (SiteLists.valid(json)) {
                    SiteLists.json = json;
                    sset('andrprod_sitelists', { time: Date.now(), json: json });
                } else if (SiteLists.valid(cache.json)) {
                    SiteLists.json = cache.json; // stale but better than nothing
                }
                var list = SiteLists.waiting;
                SiteLists.waiting = null;
                list.forEach(function (fn) { fn(); });
            };
            var network = new Lampa.Reguest();
            network.timeout(10000);
            network.silent(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Math.floor(Date.now() / SiteLists.TTL), finish, function () { finish(null); });
        },

        valid: function (json) {
            return !!(json && json.platforms && typeof json.platforms === 'object' && /^\d{4}-\d\d-\d\d$/.test(json.updated || ''));
        },

        /** { date, items: [{type,title,year,original}] } with movies and series interleaved, or null. */
        get: function (key) {
            var p = SiteLists.json && SiteLists.json.platforms[key];
            if (!p) return null;
            var m = p.movie instanceof Array ? p.movie : [], t = p.tv instanceof Array ? p.tv : [];
            var items = [];
            var add = function (x, type) {
                if (!x || !x.title) return;
                // The site's own page may have shown it is really a series (or a film).
                items.push({ type: x.type === 'tv' || x.type === 'movie' ? x.type : type, title: String(x.title), year: +x.year || 0, original: x.original ? String(x.original) : '' });
            };
            for (var i = 0; i < Math.max(m.length, t.length); i++) {
                add(m[i], 'movie');
                add(t[i], 'tv');
            }
            if (items.length < 4) return null;
            var d = SiteLists.json.updated.split('-');
            return { key: key, date: d[2] + '.' + d[1] + '.' + d[0], items: items.slice(0, 40) };
        },

        /**
         * A spelling skeleton shared by Ukrainian and Russian titles (Lampa searches TMDB in the interface
         * language, so "Одіссея" comes back as "Одиссея"): і/ї/и/ы/й → и, є/э/ё → е, ґ → г, roman II → 2.
         */
        norm: function (s) {
            return String(s || '').toLowerCase()
                .replace(/\biii\b|ііі/g, '3').replace(/\bii\b|іі/g, '2')
                .replace(/[іїыйi]/g, 'и').replace(/[єэё]/g, 'е').replace(/ґ/g, 'г').replace(/ъ/g, 'ь')
                .replace(/[’'ʼ`«»"“”.,;!?\-–—()&]/g, ' ')
                .replace(/\s+/g, ' ').trim();
        },

        /** The full title and, for "Name: Subtitle", each part. */
        variants: function (s) {
            var n = SiteLists.norm(s);
            var parts = n.split(':').map(function (p) { return p.trim(); }).filter(function (p) { return p.length >= 4; });
            var full = n.replace(/:/g, ' ').replace(/\s+/g, ' ').trim();
            return [full].concat(parts.length > 1 ? parts : []);
        },

        distance: function (a, b) {
            if (Math.abs(a.length - b.length) > 2) return 99;
            var prev = [], cur, i, j;
            for (j = 0; j <= b.length; j++) prev[j] = j;
            for (i = 1; i <= a.length; i++) {
                cur = [i];
                for (j = 1; j <= b.length; j++) {
                    cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                }
                prev = cur;
            }
            return prev[b.length];
        },

        /** 0 = same title, 1 = same up to a letter or two, 2 = no match. */
        score: function (want, card) {
            var best = 2;
            [card.title, card.name, card.original_title, card.original_name].forEach(function (n) {
                if (!n) return;
                SiteLists.variants(n).forEach(function (have) {
                    want.forEach(function (w) {
                        if (w === have) best = 0;
                        else if (best > 1 && w.length >= 6 && SiteLists.distance(w, have) <= (w.length >= 10 ? 2 : 1)) best = 1;
                    });
                });
            });
            return best;
        },

        /** Best TMDB match by title (and year when known); null when nothing really matches. */
        pick: function (item, results, byYear) {
            var want = SiteLists.variants(item.title).concat(item.original ? SiteLists.variants(item.original) : []);
            var withArt = (results || []).filter(function (c) { return c && c.id && (c.poster_path || c.backdrop_path); });
            var year = function (c) { return +String(c.release_date || c.first_air_date || '').slice(0, 4); };
            var near = function (c) { return !item.year || Math.abs(year(c) - item.year) <= 1; };
            for (var level = 0; level <= 1; level++) {
                for (var i = 0; i < withArt.length; i++) {
                    if (SiteLists.score(want, withArt[i]) <= level && near(withArt[i])) return withArt[i];
                }
            }
            // Titles that differ completely between languages ("Над безоднею 2" / "Fall 2"): a search already
            // narrowed by the site's year is trusted when its top hit is from that year.
            if (byYear && withArt[0] && year(withArt[0]) === item.year) return withArt[0];
            return null;
        },

        /** Searches the declared type (with year, then without), then the other type: shelves mix films and series. */
        find: function (item, done) {
            var life = { life: 1000 * 60 * 60 * 24 * 7 };
            var other = item.type === 'tv' ? 'movie' : 'tv';
            var steps = [];
            // The original (English) title is the surest query when the site gave one.
            if (item.original) steps.push({ type: item.type, q: item.original, year: item.year, top: !!item.year }, { type: other, q: item.original, year: item.year });
            if (item.year) steps.push({ type: item.type, year: item.year, top: true }, { type: other, year: item.year });
            steps.push({ type: item.type }, { type: other });
            var next = function () {
                var s = steps.shift();
                if (!s) return done(null);
                var url = 'search/' + s.type + '?query=' + encodeURIComponent(s.q || item.title) +
                    (s.year ? (s.type === 'tv' ? '&first_air_date_year=' : '&year=') + s.year : '');
                Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                    var card = SiteLists.pick(item, json && json.results, !!s.top);
                    if (!card) return next();
                    if (s.type === 'tv' && !card.name) card.name = card.title;
                    done(card);
                }, next, life);
            };
            next();
        },

        /** Fields a card needs; matched cards are kept until the next published list, so later visits are instant. */
        FIELDS: ['id', 'title', 'name', 'original_title', 'original_name', 'poster_path', 'backdrop_path', 'vote_average',
            'release_date', 'first_air_date', 'overview', 'genre_ids', 'original_language', 'popularity', 'adult'],

        resolve: function (remote, done) {
            var lang = String(sget('tmdb_lang', '') || sget('language', '') || '');
            var stamp = remote.key + '|' + remote.date + '|' + lang;
            var store = obj(sget('andrprod_siteres', '{}'));
            if (store[remote.key] && store[remote.key].stamp === stamp && store[remote.key].list && store[remote.key].list.length >= 4) {
                return done({ results: store[remote.key].list.map(function (c) { return $.extend({}, c); }), region: 'site', date: remote.date });
            }

            var found = [], left = remote.items.length;
            remote.items.forEach(function (item, i) {
                SiteLists.find(item, function (card) {
                    if (card) found[i] = card;
                    if (--left) return;
                    var seen = {};
                    var list = found.filter(function (c) {
                        if (!c || seen[c.id]) return false;
                        seen[c.id] = 1;
                        return true;
                    }).slice(0, 30).map(function (c) {
                        var o = {};
                        SiteLists.FIELDS.forEach(function (f) { if (c[f] !== undefined) o[f] = c[f]; });
                        return o;
                    });
                    if (list.length < 4) return done(null);
                    store[remote.key] = { stamp: stamp, list: list };
                    sset('andrprod_siteres', store);
                    done({ results: list.map(function (c) { return $.extend({}, c); }), region: 'site', date: remote.date });
                });
            });
        }
    };

    var Platforms = {
        providers: null,

        /** TMDB list of every watch provider (cached for 3 days). */
        list: function (done) {
            if (Platforms.providers) return done(Platforms.providers);
            var cache = obj(sget('andrprod_providers', '{}'));
            if (cache.time && cache.time > Date.now() - 3 * 86400000 && cache.list) {
                Platforms.providers = cache.list;
                return done(cache.list);
            }
            var result = {}, left = 2;
            var finish = function () {
                if (--left) return;
                var list = [];
                for (var id in result) list.push(result[id]);
                if (list.length) {
                    Platforms.providers = list;
                    sset('andrprod_providers', { time: Date.now(), list: list });
                }
                done(list);
            };
            ['movie', 'tv'].forEach(function (type) {
                Lampa.Api.sources.tmdb.get('watch/providers/' + type, {}, function (json) {
                    (json.results || []).forEach(function (p) {
                        result[p.provider_id] = { id: p.provider_id, name: p.provider_name, logo: p.logo_path, regions: Object.keys(p.display_priorities || {}) };
                    });
                    finish();
                }, finish);
            });
        },

        regionOrder: function (pf, provider) {
            var user = String(sget('andrprod_region', 'UA') || 'UA').toUpperCase();
            var order = [user].concat(pf.regions, provider ? provider.regions.slice(0, 3) : []);
            return order.filter(function (r, i) { return r && order.indexOf(r) === i; });
        },

        brand: function (pf) {
            return '<span class="andr-brand" style="background:' + pf.color + ';color:' + (pf.text || '#fff') + '">' + esc(pf.title) + '</span>';
        },

        /** Tries regions in order until TMDB returns titles for the provider. */
        discover: function (pf, provider, regions, done) {
            var region = regions.shift();
            if (!region) return done(null);
            var resolved = obj(sget('andrprod_provider_region', '{}'));
            var url = 'discover/movie?sort_by=popularity.desc&with_watch_providers=' + provider.id + '&watch_region=' + region + '&with_watch_monetization_types=flatrate|free|ads';
            var tvUrl = url.replace('discover/movie', 'discover/tv');
            Lampa.Api.sources.tmdb.get(url, {}, function (movies) {
                Lampa.Api.sources.tmdb.get(tvUrl, {}, function (tv) {
                    var list = [];
                    var a = movies.results || [], b = tv.results || [];
                    for (var i = 0; i < Math.max(a.length, b.length); i++) {
                        if (a[i]) list.push(a[i]);
                        if (b[i]) list.push(b[i]);
                    }
                    if (!list.length) return Platforms.discover(pf, provider, regions, done);
                    resolved[pf.key] = region;
                    sset('andrprod_provider_region', resolved);
                    done({ region: region, results: list.slice(0, 20), url: (movies.total_results || 0) >= (tv.total_results || 0) ? url : tvUrl, total_pages: Math.max(movies.total_pages || 1, tv.total_pages || 1) });
                }, function () { Platforms.discover(pf, provider, regions, done); }, { life: 1000 * 60 * 60 * 24 });
            }, function () { Platforms.discover(pf, provider, regions, done); }, { life: 1000 * 60 * 60 * 24 });
        },

        /** User connected source: any URL that returns TMDB-like {results:[...]}. */
        custom: function (pf, url, done) {
            var network = new Lampa.Reguest();
            network.timeout(15000);
            network.silent(url, function (json) {
                var results = (json && (json.results || json.items || json)) || [];
                if (!(results instanceof Array)) results = [];
                results = results.filter(function (c) { return c && (c.title || c.name); });
                results.forEach(function (c) { c.source = c.source || 'tmdb'; });
                done(results.length ? { results: results, region: 'custom' } : null, !results.length);
            }, function () { done(null, true); });
        },

        /** Services without data are simply not shown (no dead rows asking the user for sources). */
        statusRow: function () { return undefined; },

        statusRowOld: function (pf, title, text) {
            return customRowData({
                title: tr('andr_popular_on') + ' ' + pf.title,
                brand: Platforms.brand(pf),
                build: function (row) {
                    var card = $('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(title) + '</div><div class="andr-status-card__text">' + esc(text) + '</div></div>');
                    row.add(card, function () { Settings.open(); });
                }
            });
        },

        /** The service's "popular" shelves: the fresh published list when there is one, else the built-in list. */
        site: function (pf, done) {
            SiteLists.load(function () {
                var remote = SiteLists.get(pf.key);
                if (!remote) return Platforms.siteLocal(pf, done);
                SiteLists.resolve(remote, function (res) {
                    if (res) done(res);
                    else Platforms.siteLocal(pf, done);
                });
            });
        },

        /** Loads the hand-matched TMDB cards built into the file, movies and series interleaved. */
        siteLocal: function (pf, done) {
            var order = [];
            var m = pf.movie || [], t = pf.tv || [];
            for (var i = 0; i < Math.max(m.length, t.length); i++) {
                if (m[i]) order.push('movie/' + m[i]);
                if (t[i]) order.push('tv/' + t[i]);
            }
            var cards = {}, left = order.length;
            if (!left) return done(null);
            order.forEach(function (url) {
                Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                    if (json && json.id && (json.poster_path || json.backdrop_path)) cards[url] = json;
                    if (!--left) finish();
                }, function () { if (!--left) finish(); }, { life: 1000 * 60 * 60 * 24 * 7 });
            });
            function finish() {
                var list = order.map(function (u) { return cards[u]; }).filter(Boolean);
                done(list.length ? { results: list, region: 'site', date: SITE_DATE } : null);
            }
        },

        /** The service's own series (TMDB network), without kids' animation. */
        network: function (pf, done) {
            var url = 'discover/tv?with_networks=' + pf.network + '&without_genres=16,10762&sort_by=popularity.desc';
            Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                var list = (json.results || []).filter(function (c) { return c.poster_path || c.backdrop_path; });
                done(list.length ? { results: list, region: 'network', url: url, total_pages: json.total_pages || 1 } : null);
            }, function () { done(null); }, { life: 1000 * 60 * 60 * 24 });
        },

        badge: function (res) {
            if (res.region === 'custom') return 'API';
            if (res.region === 'site') return tr('andr_pf_site') + ' · ' + (res.date || SITE_DATE);
            if (res.region === 'network') return tr('andr_pf_originals');
            return tr('andr_pf_region') + ' ' + res.region;
        },

        row: function (pf) {
            return function (call) {
                var custom = '';

                var deliver = function (res) {
                    res.results.forEach(function (c) { c.source = 'tmdb'; });
                    call({
                        title: tr('andr_popular_on') + ' ' + pf.title,
                        results: res.results,
                        url: res.url,
                        source: 'tmdb',
                        total_pages: res.url ? res.total_pages : 1,
                        andr_brand: pf.key,
                        andr_badge: Platforms.badge(res)
                    });
                };
                var fail = function () { call(Platforms.statusRow(pf, tr('andr_pf_error'), tr('andr_pf_error_text'))); };

                if (custom) {
                    return Platforms.custom(pf, custom, function (res) {
                        if (res) deliver(res);
                        else call(Platforms.statusRow(pf, tr('andr_pf_error'), tr('andr_pf_error_text')));
                    });
                }

                if (pf.movie || pf.tv) return Platforms.site(pf, function (res) { if (res) deliver(res); else fail(); });
                if (pf.network) return Platforms.network(pf, function (res) { if (res) deliver(res); else fail(); });

                Platforms.list(function (list) {
                    var provider = list.filter(function (p) { return pf.match.test(p.name); })[0];
                    if (!provider) return call(Platforms.statusRow(pf, tr('andr_pf_nodata_title'), tr('andr_pf_nodata_text')));
                    var known = obj(sget('andrprod_provider_region', '{}'))[pf.key];
                    var regions = Platforms.regionOrder(pf, provider);
                    if (known) regions = [known].concat(regions.filter(function (r) { return r !== known; }));
                    Platforms.discover(pf, provider, regions, function (res) {
                        if (res) deliver(res);
                        else call(Platforms.statusRow(pf, tr('andr_pf_nodata_title'), tr('andr_pf_nodata_text')));
                    });
                });
            };
        }
    };

    /* =====================================================================
       Twitch — official Helix API (requires the user's own Client ID)
       ===================================================================== */

    var Twitch = {
        clientId: function () { return String(BUILTIN.twitch_client_id || '').trim(); },

        configured: function () {
            return !!(Twitch.clientId() && BUILTIN.twitch_token);
        },

        token: function (ok, fail) {
            var id = Twitch.clientId();
            var user = String(BUILTIN.twitch_token || '').trim().replace(/^oauth:/, '').replace(/^Bearer\s+/i, '');
            if (!id) return fail('noid');
            if (user) return ok(user);

            var secret = ''.trim();
            if (!secret) return fail('notoken');

            var cached = obj(sget('andrprod_twitch_app', '{}'));
            if (cached.token && cached.id === id && cached.exp > Date.now() + 60000) return ok(cached.token);

            $.ajax({
                url: 'https://id.twitch.tv/oauth2/token',
                type: 'POST',
                data: { client_id: id, client_secret: secret, grant_type: 'client_credentials' },
                dataType: 'json',
                timeout: 15000,
                success: function (j) {
                    if (!j || !j.access_token) return fail('auth');
                    sset('andrprod_twitch_app', { token: j.access_token, id: id, exp: Date.now() + (j.expires_in || 3600) * 1000 });
                    ok(j.access_token);
                },
                error: function () { fail('auth'); }
            });
        },

        api: function (path, ok, fail, retry) {
            Twitch.token(function (token) {
                $.ajax({
                    url: 'https://api.twitch.tv/helix/' + path,
                    dataType: 'json',
                    timeout: 15000,
                    headers: { 'Client-ID': Twitch.clientId(), 'Authorization': 'Bearer ' + token },
                    success: ok,
                    error: function (xhr) {
                        if (xhr && xhr.status === 401 && !retry) {
                            sset('andrprod_twitch_app', {});
                            return Twitch.api(path, ok, fail, true);
                        }
                        fail(xhr && xhr.status === 401 ? 'auth' : 'network');
                    }
                });
            }, fail);
        },

        streams: function (params, ok, fail) {
            var q = 'streams?first=' + (params.first || 20);
            var lang = params.language !== undefined ? params.language : '';
            if (lang) q += '&language=' + encodeURIComponent(lang);
            if (params.after) q += '&after=' + encodeURIComponent(params.after);

            Twitch.api(q, function (json) {
                var list = (json && json.data) || [];
                var cursor = json && json.pagination && json.pagination.cursor;
                if (!list.length) return ok(list, cursor);
                var ids = list.map(function (s) { return 'id=' + encodeURIComponent(s.user_id); }).join('&');
                Twitch.api('users?' + ids, function (users) {
                    var map = {};
                    ((users && users.data) || []).forEach(function (u) { map[u.id] = u.profile_image_url; });
                    list.forEach(function (s) { s.avatar = map[s.user_id] || ''; });
                    ok(list, cursor);
                }, function () { ok(list, cursor); });
            }, fail);
        },

        thumb: function (s, w, h) {
            return String(s.thumbnail_url || '').replace('{width}', w).replace('{height}', h) + '?t=' + Math.floor(Date.now() / 300000);
        },

        viewers: function (n) {
            n = n || 0;
            return (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K' : n) + ' ' + tr('andr_viewers');
        },

        card: function (s) {
            var el = $('<div class="andr-live selector">' +
                '<div class="andr-live__view"><img alt=""><div class="andr-live__badge">LIVE</div><div class="andr-live__viewers"></div></div>' +
                '<div class="andr-live__info"><img class="andr-live__avatar" alt=""><div class="andr-live__text"><div class="andr-live__title"></div><div class="andr-live__channel"></div><div class="andr-live__game"></div></div></div>' +
                '</div>');
            el.find('.andr-live__view img').attr('src', Twitch.thumb(s, 640, 360));
            if (s.avatar) el.find('.andr-live__avatar').attr('src', s.avatar); else el.find('.andr-live__avatar').remove();
            el.find('.andr-live__viewers').text(Twitch.viewers(s.viewer_count));
            el.find('.andr-live__title').text(s.title || '');
            el.find('.andr-live__channel').text(s.user_name || s.user_login);
            el.find('.andr-live__game').text(s.game_name || '');
            return el;
        },

        /** Official embed player. Twitch requires the page hostname as "parent". */
        play: function (s) {
            var back = Lampa.Controller.enabled().name;
            var host = window.location.hostname || 'localhost';
            Lampa.Iframe.show({
                url: 'https://player.twitch.tv/?channel=' + encodeURIComponent(s.user_login) + '&parent=' + encodeURIComponent(host) + '&autoplay=true&muted=false',
                onBack: function () { Lampa.Controller.toggle(back || 'content'); }
            });
        },

        connectRow: function () {
            return customRowData({
                title: tr('andr_twitch_title'),
                brand: '<span class="andr-brand" style="background:#9146ff">Twitch</span>',
                build: function (row) {
                    var card = $('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(tr('andr_twitch_connect')) + '</div><div class="andr-status-card__text">' + esc(tr('andr_twitch_connect_text')) + '</div></div>');
                    row.add(card, function () { Settings.open(); });
                }
            });
        },

        row: function () {
            return function (call) {
                if (!Twitch.configured()) return call(Twitch.connectRow());
                Twitch.streams({ first: 20 }, function (list) {
                    if (!list.length) return call();
                    call(customRowData({
                        title: tr('andr_twitch_title'),
                        brand: '<span class="andr-brand" style="background:#9146ff">Twitch</span>',
                        onMore: function () { Twitch.openPage(); },
                        build: function (row) {
                            list.forEach(function (s) { row.add(Twitch.card(s), function () { Twitch.play(s); }); });
                        }
                    }));
                }, function (err) {
                    call(customRowData({
                        title: tr('andr_twitch_title'),
                        brand: '<span class="andr-brand" style="background:#9146ff">Twitch</span>',
                        build: function (row) {
                            var card = $('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(tr('andr_pf_error')) + ' (' + esc(err) + ')</div><div class="andr-status-card__text">' + esc(tr('andr_twitch_connect_text')) + '</div></div>');
                            row.add(card, function () { Settings.open(); });
                        }
                    }));
                });
            };
        },

        openPage: function () {
            Lampa.Activity.push({ url: '', title: tr('andr_twitch_title'), component: 'andr_twitch', page: 1 });
        }
    };

    /* =====================================================================
       Showcases: Movies / Series / Cartoons / Anime / Picks / Collections
       Uses Lampa.Maker('Main') so lines, cards, "more" and remote control
       behave exactly like the stock main screen.
       ===================================================================== */

    function tmdbRow(title, url, params) {
        return function (call) {
            Lampa.Api.sources.tmdb.get(url, params || {}, function (json) {
                json.title = title;
                if (!json.url) json.url = url;
                json.source = 'tmdb';
                call(json);
            }, call, { life: 1000 * 60 * 60 * 24 });
        };
    }

    function genreRows(type, extra) {
        var list = [];
        try { list = Lampa.Api.sources.tmdb.genres[type] || []; } catch (e) { }
        return list.map(function (g) {
            return tmdbRow(Lampa.Utils.capitalizeFirstLetter(tr(g.title.replace(/[^a-z_]/g, ''))), 'discover/' + type + '?sort_by=popularity.desc&with_genres=' + g.id + (extra || ''));
        });
    }

    function recommendRow() {
        return function (call) {
            var history = [];
            try { history = Lampa.Favorite.get({ type: 'history' }) || []; } catch (e) { }
            var base = history.filter(function (c) { return c && c.id && (c.source === 'tmdb' || c.source === 'cub' || !c.source); })[0];
            if (!base) return tmdbRow(tr('andr_chip_popular'), 'trending/all/day')(call);
            var type = base.name || base.original_name ? 'tv' : 'movie';
            Lampa.Api.sources.tmdb.get(type + '/' + base.id + '/recommendations', {}, function (json) {
                json.title = tr('andr_r_recommend_by') + ': ' + (base.title || base.name);
                call(json);
            }, call, { life: 1000 * 60 * 60 * 12 });
        };
    }

    function imdbRow() {
        return function (call) {
            var url = '';
            var pf = { key: 'imdb', title: 'IMDb', color: '#f5c518', text: '#000' };
            var status = function (t, x) {
                call(customRowData({
                    title: tr('andr_r_top_imdb'),
                    brand: Platforms.brand(pf),
                    build: function (row) {
                        row.add($('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(t) + '</div><div class="andr-status-card__text">' + esc(x) + '</div></div>'), function () { Settings.open(); });
                    }
                }));
            };
            if (!url) return call();
            Platforms.custom(pf, url, function (res) {
                if (!res) return call();
                call({ title: tr('andr_r_top_imdb'), results: res.results, andr_brand: 'imdb' });
            });
        };
    }

    var Showcase = {
        titles: { movie: 'andr_movies', tv: 'andr_series', anime: 'andr_anime', cartoon: 'andr_cartoons', picks: 'andr_picks_title', collections: 'andr_collections_title' },

        open: function (section, extra) {
            var o = { url: '', title: tr(Showcase.titles[section] || 'andr_home'), component: 'andr_showcase', section: section, source: 'tmdb', page: 1 };
            for (var k in extra || {}) o[k] = extra[k];
            Lampa.Activity.push(o);
        },

        parts: function (section, done, object) {
            var ja = '&with_genres=16&with_original_language=ja';
            var rows;
            if (section === 'movie') {
                rows = [
                    tmdbRow(tr('andr_r_popular_movies'), 'movie/popular'),
                    tmdbRow(tr('andr_r_new_movies'), 'movie/now_playing'),
                    tmdbRow(tr('andr_r_week'), 'trending/movie/week'),
                    tmdbRow(tr('andr_r_month'), 'discover/movie?sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-30) + '&primary_release_date.lte=' + dateShift(0)),
                    tmdbRow(tr('andr_r_most_watched'), 'discover/movie?sort_by=vote_count.desc'),
                    tmdbRow(tr('andr_r_best_movies'), 'movie/top_rated'),
                    tmdbRow(tr('andr_r_upcoming'), 'movie/upcoming')
                ].concat(genreRows('movie'));
            } else if (section === 'tv') {
                rows = [
                    tmdbRow(tr('andr_r_popular_tv'), 'tv/popular'),
                    tmdbRow(tr('andr_r_new_tv'), 'discover/tv?sort_by=popularity.desc&first_air_date.gte=' + dateShift(-90) + '&vote_count.gte=10'),
                    tmdbRow(tr('andr_r_on_air'), 'tv/on_the_air'),
                    tmdbRow(tr('andr_r_top_tv'), 'tv/top_rated'),
                    tmdbRow(tr('andr_r_mini'), 'discover/tv?sort_by=popularity.desc&with_type=2')
                ].concat(genreRows('tv'));
            } else if (section === 'cartoon') {
                rows = [
                    tmdbRow(tr('andr_r_popular_cartoons'), 'discover/movie?sort_by=popularity.desc&with_genres=16'),
                    tmdbRow(tr('andr_r_new_cartoons'), 'discover/movie?sort_by=popularity.desc&with_genres=16&primary_release_date.gte=' + dateShift(-180) + '&primary_release_date.lte=' + dateShift(0)),
                    tmdbRow(tr('andr_r_best_cartoons'), 'discover/movie?sort_by=vote_average.desc&with_genres=16&vote_count.gte=1500'),
                    tmdbRow(tr('andr_r_family'), 'discover/movie?sort_by=popularity.desc&with_genres=10751'),
                    tmdbRow(tr('andr_r_cartoon_series'), 'discover/tv?sort_by=popularity.desc&with_genres=16&without_original_language=ja')
                ];
            } else if (section === 'anime') {
                rows = [
                    tmdbRow(tr('andr_r_popular_anime'), 'discover/tv?sort_by=popularity.desc' + ja),
                    tmdbRow(tr('andr_r_new_anime'), 'discover/tv?sort_by=popularity.desc' + ja + '&first_air_date.gte=' + dateShift(-120)),
                    tmdbRow(tr('andr_r_ongoing_anime'), 'discover/tv?sort_by=popularity.desc' + ja + '&with_status=0'),
                    tmdbRow(tr('andr_r_best_anime'), 'discover/tv?sort_by=vote_average.desc' + ja + '&vote_count.gte=300'),
                    tmdbRow(tr('andr_r_anime_movies'), 'discover/movie?sort_by=popularity.desc' + ja)
                ];
            } else if (section === 'picks') {
                rows = [
                    recommendRow(),
                    tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated'),
                    tmdbRow(tr('andr_r_top_tmdb_tv'), 'tv/top_rated'),
                    tmdbRow(tr('andr_r_high'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=2000&primary_release_date.gte=' + dateShift(-365 * 5))
                ].concat(genreRows('movie'));
            } else if (section === 'collections') {
                return Showcase.collections(done);
            } else if (section === 'mood') {
                var m = MOODS.filter(function (x) { return x.id === (object && object.mood); })[0] || MOODS[0];
                var mg = '&without_genres=99,10770&with_genres=' + encodeURIComponent(m.movie);
                rows = [
                    tmdbRow(tr('andr_r_popular_movies'), 'discover/movie?sort_by=popularity.desc&vote_count.gte=150' + mg),
                    tmdbRow(tr('andr_r_new_movies'), 'discover/movie?sort_by=popularity.desc&vote_count.gte=20' + mg + '&primary_release_date.gte=' + dateShift(-365) + '&primary_release_date.lte=' + dateShift(0)),
                    tmdbRow(tr('andr_r_best_movies'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=1500' + mg),
                    tmdbRow(tr('andr_r_popular_tv'), 'discover/tv?sort_by=popularity.desc&vote_count.gte=50&without_genres=10763,10764,10767&with_genres=' + encodeURIComponent(m.tv)),
                    tmdbRow(tr('andr_r_top_tv'), 'discover/tv?sort_by=vote_average.desc&vote_count.gte=500&with_genres=' + encodeURIComponent(m.tv))
                ];
            }
            done(rows || []);
        },

        /** CUB collections — the same list the stock CUB source uses. */
        collections: function (done) {
            var network = new Lampa.Reguest();
            network.silent(Lampa.Utils.protocol() + Lampa.Manifest.cub_domain + '/api/collections/list?category=new', function (data) {
                var rows = ((data && data.results) || []).map(function (c) {
                    return function (call) {
                        Lampa.Api.sources.cub.list({ url: 'collections/' + c.id }, function (json) {
                            json.title = Lampa.Utils.capitalizeFirstLetter(c.title || '');
                            json.url = 'collections/' + c.id;
                            json.source = 'cub';
                            call(json);
                        }, function () { call(); });
                    };
                });
                done(rows.length ? rows : [tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated')]);
            }, function () {
                done([tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated')]);
            });
        },

        component: function (object) {
            var comp = Lampa.Maker.make('Main', object);
            var parts = null;

            comp.use({
                onCreate: function () {
                    var self = this;
                    (object.section === 'tile' ? function (sec, cb) { cb(Tiles.parts(object.tile || {})); } : Showcase.parts)(object.section, function (list) {
                        // same card shape as on the home screen
                        parts = (list || []).map(function (p) { return typeof p === 'function' && !p.andr_wrapped ? wrapCall(p) : p; });
                        Lampa.Api.partNext(parts, 6, self.build.bind(self), self.empty.bind(self));
                    }, object);
                },
                onNext: function (resolve, reject) {
                    if (parts) Lampa.Api.partNext(parts, 6, resolve.bind(this), reject.bind(this));
                    else reject.call(this);
                },
                onInstance: function (item, data) {
                    item.use({
                        onMore: function () { Lampa.Router.call('category_full', { url: data.url, title: data.title, source: data.source || 'tmdb' }); },
                        onInstance: function (card, cdata) {
                            card.use({
                                onEnter: function () { openCard(cdata); },
                                onFocus: function () { Lampa.Background.change(Lampa.Utils.cardImgBackground(cdata)); }
                            });
                        }
                    });
                }
            });

            return comp;
        }
    };

    /* =====================================================================
       Picker: "By mood" and "By genre" as picture tiles. Focusing a tile
       puts a popular film of that mood/genre behind the page.
       ===================================================================== */

    var MOODS = [
        { id: 'laugh', movie: '35', tv: '35' },
        { id: 'scary', movie: '27|53', tv: '9648|80' },
        { id: 'love', movie: '10749', tv: '10766|18' },
        { id: 'adventure', movie: '12|14', tv: '10759|10765' },
        { id: 'action', movie: '28', tv: '10759' },
        { id: 'think', movie: '18|9648|36', tv: '18|9648' },
        { id: 'family', movie: '10751|16', tv: '10751|16' },
        { id: 'scifi', movie: '878', tv: '10765' },
        { id: 'crime', movie: '80', tv: '80' },
        { id: 'cozy', movie: '10751,35', tv: '35,10751' }
    ];

    var Picker = {
        open: function (mode) {
            Lampa.Activity.push({ url: '', title: tr(mode === 'mood' ? 'andr_chip_mood' : 'andr_chip_genres'), component: 'andr_picker', mode: mode || 'mood', page: 1 });
        },

        tiles: function (mode) {
            if (mode === 'mood') {
                return MOODS.map(function (m) {
                    return { id: m.id, title: tr('andr_mood_' + m.id), url: 'discover/movie?sort_by=popularity.desc&vote_count.gte=150&without_genres=99,10770&with_genres=' + encodeURIComponent(m.movie), mood: m };
                });
            }
            var type = mode === 'genres_tv' ? 'tv' : 'movie';
            var list = [];
            try { list = Lampa.Api.sources.tmdb.genres[type] || []; } catch (e) { }
            return list.map(function (g) {
                return {
                    id: g.id, type: type,
                    title: Lampa.Utils.capitalizeFirstLetter(tr(String(g.title).replace(/[^a-z_]/g, ''))),
                    url: 'discover/' + type + '?sort_by=popularity.desc&vote_count.gte=50&with_genres=' + g.id
                };
            });
        },

        /** Most popular title of a tile that has a still; falls back to what is popular now. */
        top: function (t, done, used) {
            if (t.film !== undefined) return done(t.film);
            used = used || {};
            var pick = function (json) {
                var list = (json && json.results || []).filter(function (c) { return c.backdrop_path; });
                // every tile gets its own film: skip the ones other tiles already show
                var f = list.filter(function (c) { return !used[c.id]; })[0] || list[0] || null;
                if (f) used[f.id] = true;
                return f;
            };
            Lampa.Api.sources.tmdb.get(t.url, {}, function (json) {
                var f = pick(json);
                if (f) { t.film = f; return done(f); }
                Lampa.Api.sources.tmdb.get((t.type || 'movie') + '/popular', {}, function (j2) { t.film = pick(j2); done(t.film); }, function () { t.film = null; done(null); });
            }, function () { t.film = null; done(null); }, { life: 60 * 12 });
        },

        enter: function (t) {
            if (t.mood) return Showcase.open('mood', { mood: t.mood.id, title: t.title });
            Lampa.Router.call('category', { url: t.type, title: t.title, genres: t.id, id: t.id, source: 'tmdb' });
        },

        component: function (object) {
            var page = new Page(object, {
                create: function (ready) {
                    var self = this;
                    var mode = object.mode || 'mood';
                    var tabs = $('<div class="andr-buttons andr-picker__tabs"></div>');
                    [['mood', 'andr_chip_mood'], ['genres', 'andr_picker_movies'], ['genres_tv', 'andr_picker_tv']].forEach(function (x) {
                        var b = btn(tr(x[1]), x[0] === 'mood' ? 'smile' : 'grid', function () {
                            if (object.mode === x[0]) return;
                            object.mode = x[0];
                            draw(true);
                        });
                        b.attr('data-mode', x[0]);
                        tabs.append(b);
                    });
                    var head = $('<div class="andr-picker__head"><div class="andr-picker__label"></div><div class="andr-picker__film"></div></div>');
                    var grid = $('<div class="andr-picker__grid"></div>');
                    this.body.append(head, tabs, grid);

                    var draw = function (focusFirst) {
                        mode = object.mode;
                        tabs.find('.andr-btn').removeClass('is-active').filter('[data-mode="' + mode + '"]').addClass('is-active');
                        grid.empty();
                        var used = {};
                        Picker.tiles(mode).forEach(function (t) {
                            var el = $('<div class="andr-mtile selector"><div class="andr-mtile__img"></div><div class="andr-mtile__shade"></div><div class="andr-mtile__ico"></div><div class="andr-mtile__name"></div></div>');
                            el.find('.andr-mtile__ico').html(G[t.mood ? MOOD_ICON[t.id] : GENRE_ICON[t.id]] || G.reel);
                            el.find('.andr-mtile__name').text(t.title);
                            Picker.top(t, function (f) {
                                if (f) el.find('.andr-mtile__img').css('background-image', 'url("' + backdrop(f, 'w780') + '")').addClass('loaded');
                            }, used);
                            var show = function () {
                                head.find('.andr-picker__label').text(t.title);
                                Picker.top(t, function (f) {
                                    head.find('.andr-picker__film').text(f ? (f.title || f.name || '') : '');
                                    if (f) Stage.claim('card', f);
                                });
                            };
                            el.on('hover:focus hover:hover', show);
                            onEnter(el, function () { Picker.enter(t); });
                            grid.append(el);
                        });
                        var first = grid.find('.selector')[0];
                        if (first) $(first).trigger('hover:hover');
                        self.refresh(focusFirst ? first : tabs.find('.is-active')[0]);
                    };

                    draw(false);
                    ready();
                }
            });
            return page;
        }
    };

    /* =====================================================================
       Generic page component (profile / twitch) with remote-control support
       ===================================================================== */

    function Page(object, builder) {
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
        var html = $('<div class="andr-page-wrap"></div>');
        var body = $('<div class="andr-page"></div>');
        var last = null;
        var self = this;

        this.object = object;
        this.body = body;
        this.scroll = scroll;

        /** Re-scan selectors after the content changed. */
        this.refresh = function (focus) {
            body.find('.selector').each(function () {
                var el = $(this);
                if (el.data('andr-bound')) return;
                el.data('andr-bound', true);
                el.on('hover:focus', function () { last = this; scroll.update(this, true); });
                el.on('hover:hover hover:touch', function () { last = this; });
            });
            Lampa.Layer.visible(scroll.render(true));
            if (focus) last = focus;
            if (Lampa.Activity.active() && Lampa.Activity.active().activity === self.activity && Lampa.Controller.enabled().name === 'content') {
                Lampa.Controller.collectionSet(scroll.render(true));
                Lampa.Controller.collectionFocus(last || false, scroll.render(true));
            }
        };

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            scroll.append(body[0]);
            html.append(scroll.render(true));
            builder.create.call(this, function () {
                self.refresh();
                self.activity.loader(false);
                self.activity.toggle();
            });
            return this.render();
        };

        /**
         * Lampa's Navigator only steps sideways onto a selector that shares the
         * row band, so a tab column next to a panel whose first button sits
         * lower was a dead end on remotes. Fall back to the nearest selector
         * in that direction.
         */
        var jump = function (dir) {
            var root = scroll.render(true);
            var cur = root.querySelector('.selector.focus') || last;
            if (!cur || !cur.getBoundingClientRect) return false;
            var a = cur.getBoundingClientRect();
            var ax = a.left + a.width / 2, ay = a.top + a.height / 2;
            var best = null, score = Infinity;
            var list = root.querySelectorAll('.selector');
            for (var i = 0; i < list.length; i++) {
                var el = list[i];
                if (el === cur) continue;
                var b = el.getBoundingClientRect();
                if (!b.width || !b.height) continue;
                var bx = b.left + b.width / 2, by = b.top + b.height / 2, s;
                if (dir === 'right') { if (b.left < a.right - 2) continue; s = (b.left - a.right) + Math.abs(by - ay) * 2; }
                else if (dir === 'left') { if (b.right > a.left + 2) continue; s = (a.left - b.right) + Math.abs(by - ay) * 2; }
                else if (dir === 'down') { if (b.top < a.bottom - 2 || b.right < a.left - a.width || b.left > a.right + a.width) continue; s = (b.top - a.bottom) + Math.abs(bx - ax) * 2; }
                else { if (b.bottom > a.top + 2) continue; s = (a.top - b.bottom) + Math.abs(bx - ax) * 2; }
                if (s < score) { score = s; best = el; }
            }
            if (!best) return false;
            last = best;
            Lampa.Controller.collectionSet(root);
            Lampa.Controller.collectionFocus(best, root);
            return true;
        };
        /** Leaving a tabbed panel to the left lands on its open tab. */
        var toTab = function () {
            var root = scroll.render(true);
            var cur = root.querySelector('.selector.focus');
            var box = cur && $(cur).closest('.andr-cz__body')[0];
            if (!box) return false;
            var a = cur.getBoundingClientRect(), list = box.querySelectorAll('.selector');
            var tab = null, gap = Infinity;
            for (var i = 0; i < list.length; i++) {
                var b = list[i].getBoundingClientRect();
                if (list[i] !== cur && b.width && b.right <= a.left + 2 && b.bottom > a.top && b.top < a.bottom && a.left - b.right < gap) {
                    gap = a.left - b.right;
                    tab = list[i];
                }
            }
            if (!tab) tab = root.querySelector('.andr-cz__tab.active');
            if (!tab) return false;
            last = tab;
            Lampa.Controller.collectionSet(root);
            Lampa.Controller.collectionFocus(tab, root);
            return true;
        };
        var go = function (dir, fallback) {
            if (dir === 'left' && toTab()) return;
            if (Navigator.canmove(dir)) Navigator.move(dir);
            else if (!jump(dir) && fallback) fallback();
        };
        this.jump = jump;

        this.start = function () {
            if (Lampa.Activity.active() && Lampa.Activity.active().activity !== this.activity) return;
            Lampa.Controller.add('content', {
                link: this,
                toggle: function () {
                    Lampa.Controller.collectionSet(scroll.render(true));
                    Lampa.Controller.collectionFocus(last || false, scroll.render(true));
                },
                left: function () { go('left', function () { Lampa.Controller.toggle('menu'); }); },
                right: function () { go('right'); },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else Lampa.Controller.toggle('head');
                },
                down: function () { go('down'); },
                back: function () { Lampa.Activity.backward(); }
            });
            Lampa.Controller.toggle('content');
        };

        this.pause = function () { };
        this.stop = function () { };
        this.render = function () { return html; };
        this.destroy = function () {
            if (builder.destroy) builder.destroy.call(this);
            scroll.destroy();
            html.remove();
        };
    }

    /** Native Lampa card for grids (keeps long-press menu, marks, timeline). */
    function makeCard(data, progress) {
        var card = new Lampa.Card(data, { card_category: true });
        card.create();
        card.onEnter = function () { openCard(data); };
        card.onFocus = function () { Lampa.Background.change(Lampa.Utils.cardImgBackground(data)); };
        var el = card.render(true);
        if (progress) {
            var bar = document.createElement('div');
            bar.className = 'andr-progress';
            bar.innerHTML = '<div style="width:' + Math.min(100, Math.max(2, progress)) + '%"></div>';
            var view = el.querySelector('.card__view');
            if (view) view.appendChild(bar);
        }
        return el;
    }

    /* =====================================================================
       Twitch page
       ===================================================================== */

    var TwitchPage = {
        component: function (object) {
            var cursor = null, lang = '';
            return new Page(object, {
                create: function (ready) {
                    var page = this, body = this.body;

                    var draw = function (reset, done) {
                        if (reset) { body.empty(); cursor = null; }
                        if (!Twitch.configured()) {
                            body.html('<div class="andr-panel"><div class="andr-panel__title">' + esc(tr('andr_twitch_connect')) + '</div><div class="andr-panel__text">' + esc(tr('andr_twitch_connect_text')) + '</div><div class="andr-buttons"></div></div>');
                            body.find('.andr-buttons').append(onEnter($('<div class="andr-btn andr-btn--primary selector">' + esc(tr('andr_s_open_settings')) + '</div>'), function () { Settings.open(); }));
                            return done();
                        }

                        if (!body.find('.andr-live-grid').length) {
                            var bar = $('<div class="andr-panel"><div class="andr-panel__title">' + esc(tr('andr_twitch_title')) + '</div><div class="andr-buttons"></div></div>');
                            var langBtn = $('<div class="andr-btn selector">' + I.list + '<span>' + esc(tr('andr_language')) + ': ' + esc(lang || tr('andr_all')) + '</span></div>');
                            onEnter(langBtn, function () {
                                var codes = ['', 'ru', 'uk', 'en', 'de', 'es', 'fr', 'pl', 'ja', 'ko', 'pt'];
                                Lampa.Select.show({
                                    title: tr('andr_language'),
                                    items: codes.map(function (c) { return { title: c ? c.toUpperCase() : tr('andr_all'), code: c, selected: c === lang }; }),
                                    onSelect: function (a) { lang = a.code; Lampa.Controller.toggle('content'); draw(true, function () { page.refresh(); }); },
                                    onBack: function () { Lampa.Controller.toggle('content'); }
                                });
                            });
                            bar.find('.andr-buttons').append(langBtn);
                            body.append(bar, '<div class="andr-live-grid"></div>');
                        }

                        Twitch.streams({ first: 24, after: cursor, language: lang }, function (list, next) {
                            cursor = next;
                            body.find('.andr-load-more').remove();
                            var grid = body.find('.andr-live-grid');
                            list.forEach(function (s) { grid.append(onEnter(Twitch.card(s).addClass('selector'), function () { Twitch.play(s); })); });
                            if (!list.length && !grid.children().length) grid.append('<div class="andr-empty">' + esc(tr('andr_empty')) + '</div>');
                            if (cursor && list.length) {
                                var more = $('<div class="andr-buttons andr-load-more"><div class="andr-btn selector">' + I.down + '<span>' + esc(tr('andr_load_more')) + '</span></div></div>');
                                onEnter(more.find('.andr-btn'), function () { draw(false, function () { page.refresh(grid.children().last()[0]); }); });
                                body.append(more);
                            }
                            done();
                        }, function (err) {
                            body.append('<div class="andr-empty">' + esc(tr('andr_pf_error')) + ' (' + esc(err) + ')</div>');
                            done();
                        });
                    };

                    draw(true, ready);
                }
            });
        }
    };

    /* =====================================================================
       Profile page with left panel
       ===================================================================== */

    var LISTS = ['like', 'wath', 'look', 'viewed', 'scheduled', 'continued', 'thrown'];

    function favCount(type) {
        try { return (Lampa.Favorite.get({ type: type }) || []).length; } catch (e) { return 0; }
    }

    function cardProgress(card) {
        try {
            if (card.original_name || card.name) return 0;
            return Lampa.Timeline.watched(card) || 0;
        } catch (e) { return 0; }
    }

    var SECTIONS = [
        { id: 'profile', icon: 'user', title: 'andr_profile' },
        { id: 'customize', icon: 'palette', title: 'andr_customize' },
        { id: 'tonight', icon: 'dice', title: 'andr_tonight' },
        { id: 'layout', icon: 'layout', title: 'andr_home_layout' },
        { id: 'bookmarks', icon: 'bookmark', title: 'andr_bookmarks', count: function () { return favCount('book'); } },
        { id: 'history', icon: 'history', title: 'andr_history', count: function () { return favCount('history'); } },
        { id: 'lists', icon: 'list', title: 'andr_lists' },
        { id: 'continue', icon: 'playo', title: 'andr_continue' },
        { id: 'downloads', icon: 'download', title: 'andr_downloads' },
        { id: 'sync', icon: 'sync', title: 'andr_sync' },
        { id: 'notifications', icon: 'bell', title: 'andr_notifications' },
        { id: 'subscription', icon: 'crown', title: 'andr_subscription' },
        { id: 'plugins', icon: 'puzzle', title: 'andr_plugins' },
        { id: 'support', icon: 'heart', title: 'andr_support' }
    ];

    function btn(text, icon, fn, primary) {
        return onEnter($('<div class="andr-btn selector' + (primary ? ' andr-btn--primary' : '') + '">' + (icon ? I[icon] : '') + '<span>' + esc(text) + '</span></div>'), fn);
    }

    function panel(title, text) {
        var p = $('<div class="andr-panel"><div class="andr-panel__title">' + esc(title) + '</div></div>');
        if (text) p.append('<div class="andr-panel__text">' + esc(text) + '</div>');
        return p;
    }

    function openSettings(name) {
        Lampa.Controller.toggle('settings');
        if (name) setTimeout(function () { Lampa.Settings.create(name); }, 10);
    }

    /* =====================================================================
       Support the author (monobank jar, the author's own QR picture)
       ===================================================================== */

    var Support = {
        URL: 'https://send.monobank.ua/7svuxTzQsS',
        QR: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAXwAAAGMAQAAAADxDiR+AAAIo0lEQVR42u1cza7jthX+DmWMWCCotOtdVXqDpLvZtNa8yTzCLLtILNp5gb5B5kWKkdEuupy+AQ3M4i7lYALQgcTThSRbkmWJnKTJjO/l4gLX8udDnn8e8ogYXuMo4DnuE/BhHkC8/Mk8WxmZ35QstB+gQukHMDB+gBKVrxysH0CD/QAFoH5V1QCPBgqs+fYoJyhk2mdKTEXqtWgLzItaXH8QGx9ABcjKi8IKK681GEANdYPFPAU5/uhHVrOAeGyj/0AxByiBoTLVamHR6Uj5PmBos+JKu4GsP4e3Ltra+0lWI8mPAUUG9JXpRxd7iHs/+X4sxyvAiCkZXs4bEBhswvO/FcggmjMgajXwzNQX82tggPqzfosHI+d8NQdWWA7sRfH4+BCWM957+P/PCMb2Jya83oXqI74C4gkAkzrbDwZ68WYox46tumOdCZmYVd78Z0HMxcsJtqYjFSi6JbyYNtFTo2SNwQHnoPWIh0a7xoDH848aMIBUd0t4Pe1bCwBJM8XEErNOWj0hZoa5XkPWd3firK71xBIgGn3gNrINpPQRDwDTNeBnRGcjSwFAmtYWXk9TMHiDh2psnEBG6loXBICS1FDCq+qyBDsOw8xchMx2IVDlHZfAzCpiXkr9qA/AehnQyolLsZy/DNMoYtQr7ox5NtyeLa4iuIzszFbjFtzfnwHlCqhT8OxQ+HiWQxExm4DmAbZlbCkAxICpl+RQtCYmgIXQ346XrYkJQLmIAS86xWQGM5cIeGGoqF0DU2f7C3Iw7ZQsAIRqEfBN1apGHVYAjn8yC4DTH2yjGtUKTnNasWfOFzTRTKAJGKtlhCoGFKplNukGUMaOc0oHa3BZS9l8UaeOFJpc0CMzlt1UMkdA495Eq7V2GSBsp94AhIsg+tzhb5e/2kTjNuwOE8F5GDHAIuZy8btbVjiK1uWV8FoDjROE275PTOZhN0ZxAfwdqaP2iSYXXznLGzZocjteHjq55HwicFHXz7CIUHoC5IDCkYiI1K6W7SMiSkESh+bBaEq2VaYCVRsw+RI5p9ZQ+S7arDwBpTsFsgDwVvpRqFXsDmAA/0bqRaHOkCFhZo1NeEyBE9HWAth1uZXqAZTCR1eT6yi8R+Ahh6xA4ej3TENBA3jwoJACirQHIC6BPwPAliTAJIHvmTXIRPt39pSCidLBog1uFK3iKVciIKtbCWI5PaWVBXvZtGBPJ0DuTq+TtO6tYQdgn5OMd1gd0wkfIQD1OHbSGyDKEegkR6ivAa8rzynFtSdA+rrKlS9AePlL4bBzuLa4VX9zZA7vAjYHRfT1fmtP6RRATm4tblOg8m7q3jkbgCnSYHlaWwT/TXftJlE7UVjNRaBb2dQXxqUDEaXYGQA4RnuF49f6r4EBtv0wjckK1vlP9sWfocQ35N9/mrEM4y1ypCAc0ilRM3N/K21DZoXQJIoNEkUmuTwz4XRl/SkeTbkDdkykdsDhnTpFe0sy2luWhxS1xFbdoFBMeb7qbrl0oDpgfmVxWpPi41qBy0QBkd4tU6CeE4vvUJfOJloiBwCEJimoQmIRMisg0UBYIr8y0YiVBdYKwFpVbRJD9iqZe7bpGxXQW9qqyCSvLHCgWp5oa3FIEZjDWrHxmxJ9cVyqXLVVJ5ZYr5n7pwfKhhpUoTm9vRVQ4jGDqru1ada5RcTqXNZnZlZkooJMu+Wd4NJE7I/T57C7DChvpz8Koc5HhwhkkGzZ3JSDQ8nyvuJ0mtvT+pVCf+e2A6J9LUPtQSG+52wG2JE5KAzLBhaHlH6STTi+w22ZbxT9dSgQZrc0ts2Q+lbdmLO+adNPw1X2ItCGDPL+dRBmS6yB4Ml7vks2A5CJWKHPJcUm0n9D2Fz5cIjTdF10vQebXl2uJgDY09pE6Be1JNIhbEwhu4fM+PcHrC5xerMLDQPHVPduWDEOPzxzqef5iA0wMGlWbJBY3M69x9sRcrqI+Xtvy+anxLNcAjGzHbKpC6DPhcHfTFuby2fjLUqoExvwzQj0BOutQMJEEtucJIATUXt6LQ/q/5W30pe2j/suMAdiA+QBG2xFqMGBSfZbg0Q9m+hvBEj2Wxsyi/CYbnN5SsEy0WAJsHz2fJdKIttQ51tmnduQNcggaUqtQXs+5bBDoXvXJQ0ySbfoUwob6oMFIrYI96R8ajPPJiomr+1VbjtFAGtm0z0wkSaLRG/m9tN3x9Z4yaaZ9VqFBjhn4Vs2CdtgNqv8ZYnu53mGUt4GbEkC9JPEupZImI+UAjiSqOVh3qazp2aim9BECgj3AmFjhIkKjukshfjm9uf5mPNTE93dqb3YsBFI9AYANghZPWczfc9nEbKi9twp2VpEOmfWa8f9NPvG6YHgaum5hgrSD/DYXYj99HorgDUbJGoTtlne1iJhGzalhwKBYxStuvBtfaa0b83DGZCl6lsod0CNR3yPwh1Q4URQ2h1gAEZWXgGyueNRlU5cC7s1CgB5GXpkM38EvHSp+ItqWlcE0N5/WZLD6+ZOuOttWMUcQFgfbaXKywmcbyg5Anho08rZeBpA5uy/1Kd6vmL5e7YPSL0paI+7MwKefBVw6uy5sF449leoopd1SuMASHwDyoceYFU5rLnrmBeObV9n6Qq3admzsIix9A4OAKhXSDRAfBSOTVNhJ3AxYPKMpxwILltWJrxJ++5+WdQyKro79ABS46nesWP3wDlkSevUggKsunv3rJyOi6qOgkDhFkllC6Cui9etNQaA+rjEmxoAyrgDZMs9E+rQ78UvZ98Lwk17dc7FugtZEv9x8QGXlr0XOLk4WJWd37rgwqPcou0Bb6Pqol1XPUDp0jNp6JIvfeUSqE3PAQTKof3u/ar3qgmz6L6ZETGXXZwOF3plN4Qa8aDktdQ0rj4g9UpD/5k20ZMdR9E08JfCN7w5A9JWWM6AGPgGTn64KxVKsl4vnXrRNKC5T4n+peE1JXy+78H6H6gyhC7itbMKAAAAAElFTkSuQmCC',

        open: function () {
            var url = Support.URL;
            try { if (window.AndroidJS && AndroidJS.openBrowser) return AndroidJS.openBrowser(url); } catch (e) { }
            try { if (Lampa.Android && Lampa.Android.openBrowser) return Lampa.Android.openBrowser(url); } catch (e) { }
            try { window.open(url, '_blank'); } catch (e) { }
        },

        draw: function (main) {
            var p = panel(tr('andr_support'), tr('andr_support_text'));
            var box = $('<div class="andr-support"><div class="andr-support__qr"><img alt="QR"></div><div class="andr-support__info"><div class="andr-support__hint"></div><div class="andr-support__url"></div><div class="andr-buttons"></div></div></div>');
            box.find('img').attr('src', Support.QR);
            box.find('.andr-support__hint').text(tr('andr_support_scan'));
            box.find('.andr-support__url').text(Support.URL.replace(/^https?:\/\//, ''));
            box.find('.andr-buttons').append(btn(tr('andr_support_open'), 'heart', Support.open, true));
            p.append(box);
            main.append(p);
        }
    };

    var ProfilePage = {
        open: function (section) {
            var active = Lampa.Activity.active();
            if (active && active.component === 'andr_profile' && active.activity && active.activity.component && active.activity.component.andrShow) {
                return active.activity.component.andrShow(section || 'profile');
            }
            Lampa.Activity.push({ url: '', title: tr('andr_profile'), component: 'andr_profile', section: section || 'profile', page: 1 });
        },

        component: function (object) {
            var page = new Page(object, {
                create: function (ready) {
                    var self = this;
                    var layout = $('<div class="andr-page__layout"><div class="andr-side"></div><div class="andr-main"></div></div>');
                    this.body.append(layout);
                    this.side = layout.find('.andr-side');
                    this.main = layout.find('.andr-main');

                    SECTIONS.forEach(function (s) {
                        var count = s.count ? s.count() : null;
                        var el = $('<div class="andr-side__item selector" data-section="' + s.id + '">' + I[s.icon] + '<span>' + esc(tr(s.title)) + '</span>' + (count !== null ? '<span class="andr-side__count">' + count + '</span>' : '') + '</div>');
                        onEnter(el, function () { self.andrShow(s.id, true); });
                        self.side.append(el);
                    });

                    this.andrShow(object.section || 'profile');
                    ready();
                }
            });

            page.andrShow = function (id, fromSide) {
                object.section = id;
                page.side.find('.andr-side__item').removeClass('active').filter('[data-section="' + id + '"]').addClass('active');
                page.main.empty();
                ProfilePage.sections[id] ? ProfilePage.sections[id](page.main, page) : ProfilePage.sections.profile(page.main, page);
                var focus = fromSide ? page.main.find('.selector')[0] : null;
                page.refresh(focus || page.side.find('.active')[0]);
            };

            return page;
        },

        grid: function (main, items, progress) {
            if (!items.length) return main.append('<div class="andr-empty">' + esc(tr('andr_empty')) + '</div>');
            var grid = $('<div class="andr-grid"></div>');
            items.slice(0, 60).forEach(function (c) { grid.append(makeCard(c, progress ? cardProgress(c) : 0)); });
            main.append(grid);
        },

        sections: {
            profile: function (main, page) {
                var d = Profile.data();
                var online = navigator.onLine !== false;
                var head = $('<div class="andr-profile-head">' +
                    '<div class="andr-profile-head__avatar"></div>' +
                    '<div class="andr-profile-head__info">' +
                    '<div class="andr-profile-head__name"></div>' +
                    '<div class="andr-profile-head__nick"></div>' +
                    '<div class="andr-profile-head__row"><span class="andr-status ' + (online ? 'andr-status--online' : '') + '">' + esc(tr(online ? 'andr_online' : 'andr_offline')) + '</span><span class="andr-tag">ID: ' + esc(d.uid) + '</span>' + (d.cub_id ? '<span class="andr-tag">CUB #' + esc(d.cub_id) + '</span>' : '') + '</div>' +
                    '<div class="andr-buttons"></div>' +
                    '</div></div>');
                head.find('.andr-profile-head__name').text(d.name);
                head.find('.andr-profile-head__nick').text(d.nick);
                var av = head.find('.andr-profile-head__avatar');
                if (d.avatar) {
                    var img = $('<img alt="">').on('error', function () { av.html('<span>' + esc(Profile.initials(d.name)) + '</span>'); });
                    av.append(img.attr('src', d.avatar));
                } else av.html('<span>' + esc(Profile.initials(d.name)) + '</span>');

                var buttons = head.find('.andr-buttons');
                buttons.append(btn(tr('andr_edit_profile'), 'edit', function () { ProfilePage.edit(page); }, true));
                buttons.append(btn(tr('andr_to_lists'), 'list', function () { page.andrShow('lists', true); }));
                if (permit().access) buttons.append(btn(tr('andr_cub_profile'), 'user', function () { fire($('.head .open--profile')[0]); }));
                // Lampa's friends button lives here instead of a second person icon in the header
                if ($('.head .open--friends').length) buttons.append(btn(tr('andr_friends'), 'user', function () { fire($('.head .open--friends')[0]); }));
                main.append(head);

                var stats = $('<div class="andr-stats"></div>');
                [['bookmarks', 'book', 'andr_bookmarks'], ['history', 'history', 'andr_history'], ['lists', 'like', 'andr_list_like'], ['lists', 'look', 'andr_list_look']].forEach(function (s) {
                    var el = $('<div class="andr-stat selector"><div class="andr-stat__value">' + favCount(s[1]) + '</div><div class="andr-stat__label">' + esc(tr(s[2])) + '</div></div>');
                    onEnter(el, function () { page.andrShow(s[0], true); });
                    stats.append(el);
                });
                main.append(stats);

                var cont = Lampa.Favorite.continues ? Lampa.Favorite.continues('movie').concat(Lampa.Favorite.continues('tv')) : [];
                if (cont.length) {
                    main.append(panel(tr('andr_continue')));
                    ProfilePage.grid(main, cont.slice(0, 12), true);
                }
            },

            bookmarks: function (main) {
                var p = panel(tr('andr_bookmarks'));
                p.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_open_all'), 'bookmark', function () { menuAction('favorite') || Lampa.Router.call('bookmarks', { title: tr('andr_bookmarks') }); })));
                main.append(p);
                ProfilePage.grid(main, Lampa.Favorite.get({ type: 'book' }) || []);
            },

            history: function (main) {
                var p = panel(tr('andr_history'));
                p.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_open_all'), 'history', function () { menuAction('history') || Lampa.Router.call('favorite', Lampa.Favorite.historyActivity()); })));
                main.append(p);
                ProfilePage.grid(main, Lampa.Favorite.get({ type: 'history' }) || [], true);
            },

            lists: function (main) {
                var p = panel(tr('andr_lists'));
                var stats = $('<div class="andr-stats"></div>');
                LISTS.forEach(function (type) {
                    var el = $('<div class="andr-stat selector"><div class="andr-stat__value">' + favCount(type) + '</div><div class="andr-stat__label">' + esc(tr('andr_list_' + type)) + '</div></div>');
                    onEnter(el, function () { Lampa.Router.call('favorite', { type: type, title: tr('andr_list_' + type) }); });
                    stats.append(el);
                });
                p.append(stats);
                main.append(p);
            },

            'continue': function (main) {
                main.append(panel(tr('andr_continue')));
                var list = [];
                try { list = Lampa.Favorite.continues('movie').concat(Lampa.Favorite.continues('tv')); } catch (e) { }
                ProfilePage.grid(main, list, true);
            },

            downloads: function (main) {
                var p = panel(tr('andr_downloads'), window.lampa_settings && window.lampa_settings.torrents_use === false ? tr('andr_torrents_off') : tr('andr_torrserver'));
                var b = $('<div class="andr-buttons"></div>');
                if (!(window.lampa_settings && window.lampa_settings.torrents_use === false)) {
                    var url = Lampa.Storage.field('torrserver_url') || Lampa.Storage.get('torrserver_url', '');
                    p.append('<div class="andr-panel__text">TorrServer: <b>' + esc(url || '—') + '</b></div>');
                    b.append(btn(tr('andr_torrserver_open'), 'download', function () { Lampa.Router.call('mytorrents', { title: tr('andr_torrserver_open') }); }, true));
                    b.append(btn(tr('andr_torrserver_settings'), 'edit', function () { openSettings('server'); }));
                }
                p.append(b);
                main.append(p);
            },

            sync: function (main) {
                var perm = permit();
                var text = !perm.access ? tr('andr_cub_none') : (perm.sync ? tr('andr_cub_sync_on') : tr('andr_cub_sync_off'));
                var p = panel(tr('andr_sync'), text);
                var d = Profile.data();
                if (d.email) p.append('<div class="andr-panel__text">' + esc(tr('andr_cub_account')) + ': <b>' + esc(d.email) + '</b></div>');
                var b = $('<div class="andr-buttons"></div>');
                b.append(btn(tr('andr_open_account'), 'sync', function () { openSettings('account'); }, true));
                if (perm.access) b.append(btn(tr('andr_cub_profile'), 'user', function () { fire($('.head .open--profile')[0]); }));
                p.append(b);
                main.append(p);
            },

            notifications: function (main) {
                var p = panel(tr('andr_notifications'), tr('andr_notice_text'));
                p.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_notice_open'), 'bell', function () { Lampa.Notice.open(); }, true)));
                main.append(p);
            },

            subscription: function (main) {
                var days = 0;
                try { days = Lampa.Account.hasPremium(); } catch (e) { }
                var p = panel(tr('andr_subscription'), days > 0 ? tr('andr_premium_on') + ' ' + days : tr('andr_premium_off'));
                var b = $('<div class="andr-buttons"></div>');
                b.append(btn(tr('andr_premium_more'), 'crown', function () {
                    if (Lampa.Account.Modal && Lampa.Account.Modal.premium) Lampa.Account.Modal.premium();
                    else if (Lampa.Account.showCubPremium) Lampa.Account.showCubPremium();
                }, true));
                if (!permit().access) b.append(btn(tr('andr_open_account'), 'user', function () { openSettings('account'); }));
                p.append(b);
                main.append(p);
            },

            customize: function (main, page) { Customize.draw(main, page); },

            layout: function (main, page) { Layout.draw(main, page); },

            plugins: function (main, page) { PluginManager.draw(main, page); },
            tonight: function (main, page) { Tonight.draw(main, page); },
            support: function (main) { Support.draw(main); }
        },

        edit: function (page) {
            var d = Profile.data();
            var raw = Profile.raw();
            var items = [
                    { title: tr('andr_name'), subtitle: d.name, field: 'name' },
                    { title: tr('andr_nick'), subtitle: d.nick, field: 'nick' },
                    { title: tr('andr_avatar_url'), subtitle: Photo.local(raw.avatar) ? tr('andr_avatar_local') : (raw.avatar || '—'), field: 'avatar' }
                ];
            if (Photo.can()) items.push({ title: tr('andr_avatar_file'), subtitle: tr('andr_avatar_file_text'), field: 'photo' });
            if (raw.avatar) items.push({ title: tr('andr_avatar_remove'), field: 'remove' });
            Lampa.Select.show({
                title: tr('andr_edit_profile'),
                items: items,
                onSelect: function (a) {
                    var back = function () { Lampa.Controller.toggle('content'); page.andrShow('profile'); };
                    if (a.field === 'remove') { Profile.save('avatar', ''); return back(); }
                    if (a.field === 'photo') {
                        back();
                        Photo.pick(function (url) {
                            Profile.save('avatar', url);
                            page.andrShow('profile');
                            try { Lampa.Noty.show(tr('andr_avatar_saved')); } catch (e) { }
                        });
                        return;
                    }
                    var start = a.field === 'avatar' ? (Photo.local(raw.avatar) ? '' : raw.avatar || '') : (raw[a.field] || d[a.field]);
                    Lampa.Input.edit({ title: a.title, value: start, free: true, nosave: true }, function (value) {
                        value = String(value || '').trim();
                        if (a.field === 'avatar' && !value && Photo.local(raw.avatar)) value = raw.avatar;
                        Profile.save(a.field, value);
                        Lampa.Controller.toggle('content');
                        page.andrShow('profile');
                    });
                },
                onBack: function () { Lampa.Controller.toggle('content'); }
            });
        }
    };

    /* =====================================================================
       Photo — own profile picture from files / gallery (phones, tablets, laptops).
       The image is cut to a square, scaled to 256 px and kept as a small JPEG data URL.
       ===================================================================== */

    var Photo = {
        SIZE: 256,

        /** TVs have no file picker; everything with touch or a mouse does. */
        can: function () {
            var d = Perf.device();
            if (d.tv) return false;
            var i = document.createElement('input');
            i.type = 'file';
            return i.type === 'file' && !!window.FileReader && !!document.createElement('canvas').getContext;
        },

        local: function (url) { return /^data:image\//.test(String(url || '')); },

        pick: function (done) {
            $('.andr-photo-input').remove();
            var input = $('<input type="file" accept="image/*" class="andr-photo-input" style="position:fixed;left:-1000px;top:0;width:1px;height:1px;opacity:0">');
            $('body').append(input);
            input.on('change', function () {
                var file = this.files && this.files[0];
                input.remove();
                if (!file) return;
                Photo.read(file, function (url) {
                    if (url) done(url);
                    else { try { Lampa.Noty.show(tr('andr_avatar_fail')); } catch (e) { } }
                });
            });
            input[0].click();
        },

        read: function (file, done) {
            if (file.type && !/^image\//.test(file.type)) return done('');
            var reader = new FileReader();
            reader.onerror = function () { done(''); };
            reader.onload = function () {
                var img = new Image();
                img.onerror = function () { done(''); };
                img.onload = function () {
                    try {
                        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
                        if (!w || !h) return done('');
                        var side = Math.min(w, h), n = Photo.SIZE;
                        var c = document.createElement('canvas');
                        c.width = n; c.height = n;
                        var ctx = c.getContext('2d');
                        ctx.fillStyle = '#16131f';
                        ctx.fillRect(0, 0, n, n);
                        ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, n, n);
                        done(c.toDataURL('image/jpeg', 0.86));
                    } catch (e) { done(''); }
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        }
    };

    /* =====================================================================
       Plugin manager — turn off / remove other plugins (e.g. a second interface)
       Uses Lampa.Plugins (the same list as Settings → Extensions); a script that is
       already running can't be unloaded, so changes apply after a restart.
       ===================================================================== */

    var PluginManager = {
        dirty: false,
        scanning: false,

        /** Names that usually mean "a whole other interface / theme". A hint, combined with the code check below. */
        IFACE: /interface|theme|themes|style|styles|design|skin|appearance|newui|new_ui|redesign|netflix|apple ?tv|appletv|flixio|likhtar|drxaos|cardify|prisma|vitrina|oblik|tema|\bui\b|_ui\b|-ui\b/i,

        /** Lampa parts a full interface restyles; a plugin that styles many of them is an interface. */
        CORE: ['card', 'full-start', 'full-start-new', 'head', 'menu', 'items-line', 'background', 'settings', 'selectbox',
            'navigation-bar', 'wrap', 'scroll', 'activity', 'full-descr', 'card__view', 'card__title', 'head__actions', 'menu__item',
            'items-cards', 'full-start__poster', 'full-start__background', 'card--wide', 'simple-button', 'full-person', 'player'],

        bare: function (url) { return String(url || '').replace(/^https?:/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase(); },

        list: function () {
            try { if (Lampa.Plugins && Lampa.Plugins.get) return Lampa.Plugins.get(); } catch (e) { }
            var raw = sget('plugins', '[]');
            return raw instanceof Array ? raw.map(function (p) { return typeof p === 'string' ? { url: p, status: 1 } : p; }) : [];
        },

        save: function (all) {
            PluginManager.dirty = true;
            try { if (Lampa.Plugins && Lampa.Plugins.save) return Lampa.Plugins.save(); } catch (e) { }
            sset('plugins', all);
        },

        remove: function (plug, all) {
            PluginManager.dirty = true;
            try { if (Lampa.Plugins && Lampa.Plugins.remove) return Lampa.Plugins.remove(plug); } catch (e) { }
            sset('plugins', all.filter(function (p) { return p !== plug; }));
        },

        isSelf: function (p) {
            var url = PluginManager.bare(p.url);
            if (SELF_SRC && url === PluginManager.bare(SELF_SRC)) return true;
            // Fallback when the script came from Lampa's cache (no src): the file or the plugin's own name.
            return /(^|\/)andrprod(\.min)?\.js$/.test(url) || /^andrprod$/i.test(String(p.name || ''));
        },

        name: function (p) {
            if (p.name) return String(p.name);
            var u = PluginManager.bare(p.url).replace(/^\/\//, '');
            var file = u.split('/').pop() || u;
            var host = u.split('/')[0];
            return file === host ? host : file + ' · ' + host;
        },

        failed: function (p) {
            try { return (Lampa.Plugins.errors() || []).indexOf(p.url) >= 0; } catch (e) { return false; }
        },

        /** Interface score of a plugin's source text: true when it restyles a large part of Lampa. */
        score: function (src) {
            src = String(src || '');
            var core = 0;
            PluginManager.CORE.forEach(function (c) {
                // the exact Lampa class, not .card-xxx of a plugin's own UI
                var re = new RegExp('(^|[\\s,>}"\'(])\\.' + c + '(?![a-z0-9_\\-])[^{};]{0,80}\\{[^}]{0,400}(background|color|border|display|font|padding|margin|width|height|transform|opacity|radius)', 'i');
                if (re.test(src)) core++;
            });
            var tpl = (src.match(/Template\.add\(\s*['"](full_start_new|full_start|card|card_episode|head|menu|items_line|settings|selectbox|player|card_collection)['"]/g) || []).length;
            // 1.1.4: replacing one of Lampa's own screen templates is enough to be an interface
            return core >= 9 || tpl >= 1;
        },

        /** 1.1.4: plugins that add their own rows / collections to the home screen. */
        rows: function (src) { return /ContentRows\.add\s*\(/.test(String(src || '')); },

        /** Names of collection / home-row plugins. */
        ROWS: /collection|podbor|подбор|добірк|selection|new_?released|novink|новинк|studio|streaming|стрімінг|стриминг|top_?bar|home_?rows|main_?rows|categor/i,

        /** The author's own plugins (Blue Button and the rest): never switched off. */
        own: function (p) { return /fikus-sup4ik/i.test(String(p.url || '')) || /blue.?button|синя кнопка|синяя кнопка/i.test(String(p.name || '')); },

        /** What the user said (marks), else the code check (cached a week), else the name. */
        marks: function () { return obj(sget('andrprod_pl_marks', '{}')); },
        mark: function (p, kind) {
            var m = PluginManager.marks();
            m[PluginManager.bare(p.url)] = kind;
            sset('andrprod_pl_marks', m);
        },
        kinds: function () { return obj(sget('andrprod_pl_kinds3', '{}')); },

        isIface: function (p) { return PluginManager.sure(p); },

        /** Downloads each plugin once a week and checks its code. done() when every one is checked. */
        scan: function (plugins, done) {
            var kinds = PluginManager.kinds();
            var week = 7 * 86400000;
            var todo = plugins.filter(function (p) {
                var k = kinds[PluginManager.bare(p.url)];
                return !PluginManager.isSelf(p) && !(k && k.t > Date.now() - week);
            });
            if (!todo.length) return done(false);
            var left = todo.length;
            todo.forEach(function (p) {
                var finish = function (src) {
                    if (src !== null) {
                        kinds = PluginManager.kinds();
                        kinds[PluginManager.bare(p.url)] = { ui: PluginManager.score(src), rows: PluginManager.rows(src), t: Date.now() };
                        sset('andrprod_pl_kinds3', kinds);
                    }
                    if (!--left) done(true);
                };
                $.ajax({ url: String(p.url), dataType: 'text', timeout: 10000, cache: true })
                    .done(function (src) { finish(src); })
                    .fail(function () { finish(null); });
            });
        },

        confirm: function (title, yes) {
            Lampa.Select.show({
                title: title,
                items: [{ title: tr('andr_yes'), yes: true }, { title: tr('andr_no') }],
                onSelect: function (a) { Lampa.Controller.toggle('content'); if (a.yes) yes(); },
                onBack: function () { Lampa.Controller.toggle('content'); }
            });
        },

        row: function (x, all, redraw, iface) {
            var self = PluginManager.isSelf(x);
            var tags = [];
            if (self) tags.push('<span class="andr-tag andr-tag--accent">' + esc(tr('andr_pl_self')) + '</span>');
            else if (iface) tags.push('<span class="andr-tag andr-tag--warn">' + esc(tr('andr_pl_iface')) + '</span>');
            if (!x.status) tags.push('<span class="andr-tag">' + esc(tr('andr_pl_disabled')) + '</span>');
            if (PluginManager.failed(x)) tags.push('<span class="andr-tag andr-tag--warn">' + esc(tr('andr_pl_failed')) + '</span>');

            var row = $('<div class="andr-pl__row' + (x.status ? '' : ' is-off') + '">' +
                '<div class="andr-pl__icon">' + I[iface || self ? 'layers' : 'puzzle'] + '</div>' +
                '<div class="andr-pl__info"><div class="andr-pl__name"></div><div class="andr-pl__url"></div><div class="andr-pl__tags">' + tags.join('') + '</div></div>' +
                '<div class="andr-pl__actions"></div></div>');
            row.find('.andr-pl__name').text(PluginManager.name(x));
            row.find('.andr-pl__url').text(String(x.url || ''));
            if (self) {
                row.find('.andr-pl__actions').append(btn(tr('andr_pl_uninstall'), 'trash', function () {
                    PluginManager.confirm(tr('andr_pl_uninstall_q'), function () { PluginManager.uninstall(x, all); });
                }));
                return row;
            }

            var actions = row.find('.andr-pl__actions');
            actions.append(btn(tr(x.status ? 'andr_pl_off' : 'andr_pl_on'), x.status ? 'power' : 'check', function () {
                x.status = x.status ? 0 : 1;
                // the user turned it back on: auto mode leaves it alone from now on
                PluginManager.keep(x, !!x.status);
                PluginManager.save(all);
                redraw();
            }, iface && x.status));
            actions.append(btn(tr(iface ? 'andr_pl_not_iface' : 'andr_pl_is_iface'), iface ? 'puzzle' : 'layers', function () {
                PluginManager.mark(x, iface ? 'other' : 'ui');
                redraw();
            }));
            actions.append(btn(tr('andr_pl_remove'), 'trash', function () {
                PluginManager.confirm(tr('andr_pl_confirm_rm') + ' ' + PluginManager.name(x), function () {
                    PluginManager.remove(x, all);
                    redraw();
                });
            }));
            return row;
        },

        draw: function (main, page) {
            var redraw = function () {
                if (!main.closest('body').length) return;
                main.empty();
                PluginManager.draw(main, page);
                page.refresh(main.find('.selector')[0]);
            };
            var all = PluginManager.list();
            var selfFound = all.some(PluginManager.isSelf);
            var others = all.filter(function (p) { return !PluginManager.isSelf(p); });
            var ifaces = others.filter(PluginManager.isIface);
            var rest = others.filter(function (p) { return !PluginManager.isIface(p); });

            if (!PluginManager.scanning && !PluginManager.scanned) {
                PluginManager.scanning = true;
                PluginManager.scan(others, function (changed) {
                    PluginManager.scanning = false;
                    PluginManager.scanned = true;
                    if (changed) redraw();
                });
            }

            /* --- Interfaces --- */
            var p = panel(tr('andr_pl_ifaces'), tr('andr_pl_ifaces_text'));
            if (PluginManager.dirty) p.append('<div class="andr-panel__text andr-pl__notice">' + esc(tr('andr_pl_restart_need')) + '</div>');
            var on = ifaces.filter(function (x) { return x.status; });
            var b = $('<div class="andr-buttons"></div>');
            // 1.1.2: only the interfaces listed above, only after a yes, nothing automatic
            if (on.length) b.append(btn(tr('andr_pl_off_iface') + ' (' + on.length + ')', 'power', function () {
                PluginManager.confirm(tr('andr_pl_off_iface') + ': ' + on.map(PluginManager.name).slice(0, 4).join(', ') + '?', function () {
                    on.forEach(function (x) { x.status = 0; });
                    PluginManager.save(all);
                    redraw();
                });
            }, true));
            if (PluginManager.dirty) b.append(btn(tr('andr_pl_restart'), 'reset', function () { window.location.reload(); }, !on.length));
            b.append(btn(tr(PluginManager.auto() ? 'andr_pl_auto_on' : 'andr_pl_auto_off'), PluginManager.auto() ? 'check' : 'power', function () {
                sset('andrprod_pl_auto', !PluginManager.auto());
                redraw();
            }));
            if (b.children().length) p.append(b);
            main.append(p);

            var box = $('<div class="andr-pl"></div>');
            all.filter(PluginManager.isSelf).forEach(function (x) { box.append(PluginManager.row(x, all, redraw, true)); });
            ifaces.forEach(function (x) { box.append(PluginManager.row(x, all, redraw, true)); });
            if (!ifaces.length) box.append('<div class="andr-empty">' + esc(tr(PluginManager.scanning ? 'andr_pl_scanning' : 'andr_pl_no_ifaces')) + '</div>');
            main.append(box);

            /* --- Everything else --- */
            var p2 = panel(tr('andr_pl_others'), selfFound || !others.length ? '' : tr('andr_pl_noself'));
            var b2 = $('<div class="andr-buttons"></div>');
            // 1.1.2: no bulk "turn off / delete the others" any more: those are the user's own feature plugins
            if (rest.some(function (x) { return !x.status; })) b2.append(btn(tr('andr_pl_on_all'), 'check', function () {
                rest.forEach(function (x) { x.status = 1; });
                PluginManager.save(all);
                redraw();
            }));
            if (b2.children().length) p2.append(b2);
            main.append(p2);

            var box2 = $('<div class="andr-pl"></div>');
            rest.forEach(function (x) { box2.append(PluginManager.row(x, all, redraw, false)); });
            if (!rest.length) box2.append('<div class="andr-empty">' + esc(tr('andr_pl_none')) + '</div>');
            main.append(box2);

            var acc = sget('account_plugins', '[]');
            acc = acc instanceof Array ? acc.filter(function (x) { return x && x.url; }) : [];
            if (acc.length) {
                var ap = panel(tr('andr_pl_account'), tr('andr_pl_account_text'));
                var ab = $('<div class="andr-pl"></div>');
                acc.forEach(function (x) {
                    var iface = PluginManager.isIface(x);
                    var row = $('<div class="andr-pl__row' + (x.status ? '' : ' is-off') + '"><div class="andr-pl__icon">' + I[iface ? 'layers' : 'puzzle'] + '</div><div class="andr-pl__info"><div class="andr-pl__name"></div><div class="andr-pl__url"></div>' + (iface ? '<div class="andr-pl__tags"><span class="andr-tag andr-tag--warn">' + esc(tr('andr_pl_iface')) + '</span></div>' : '') + '</div></div>');
                    row.find('.andr-pl__name').text(x.name || PluginManager.name(x));
                    row.find('.andr-pl__url').text(String(x.url));
                    ab.append(row);
                });
                ap.append(ab);
                ap.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_pl_open_ext'), 'puzzle', function () { openSettings('plugins'); })));
                main.append(ap);
            }
        },

        /** Auto switch-off of OTHER INTERFACES (1.1.3): on by default; feature plugins are never touched. */
        auto: function () { var v = sget('andrprod_pl_auto', true); return v !== false && v !== 'false'; },

        /**
         * To be switched off (1.1.4): the user's mark wins; the author's own plugins never;
         * otherwise any interface or collection plugin, by its code or by its name.
         */
        sure: function (p) {
            if (PluginManager.isSelf(p)) return false;
            var key = PluginManager.bare(p.url), m = PluginManager.marks()[key], k = PluginManager.kinds()[key];
            if (m) return m === 'ui';
            if (PluginManager.own(p)) return false;
            if (k && (k.ui || k.rows)) return true;
            var id = String(p.url || '') + ' ' + String(p.name || '');
            return PluginManager.IFACE.test(id) || PluginManager.ROWS.test(id);
        },

        autoList: function () { var l = sget('andrprod_pl_autooff', '[]'); return l instanceof Array ? l : []; },
        keepList: function () { var l = sget('andrprod_pl_keep', '[]'); return l instanceof Array ? l : []; },

        keep: function (p, on) {
            var key = PluginManager.bare(p.url);
            var keepL = PluginManager.keepList().filter(function (k) { return k !== key; });
            if (on && PluginManager.isIface(p)) keepL.push(key);
            sset('andrprod_pl_keep', keepL);
            sset('andrprod_pl_autooff', PluginManager.autoList().filter(function (k) { return k !== key; }));
        },

        /** Removes ANDRPROD and turns back on the interfaces it switched off, then restarts Lampa. */
        uninstall: function (self, all) {
            var off = PluginManager.autoList();
            all.forEach(function (p) { if (off.indexOf(PluginManager.bare(p.url)) >= 0) p.status = 1; });
            sset('andrprod_pl_autooff', []);
            PluginManager.save(all);
            PluginManager.remove(self, all);
            setTimeout(function () { window.location.reload(); }, 600);
        },

        /**
         * On start (1.1.3): turns back on what older versions wrongly switched off (feature plugins),
         * then switches off other interfaces that are on (only «sure» ones, remembered, reversible).
         */
        /** The pre-1.1 address ".../AURORA-CINEMA.io/interfays" (no .js, v1.0.5) is removed from the list. */
        legacy: function () {
            var all = PluginManager.list(), gone = 0;
            all.slice().forEach(function (p) {
                var url = PluginManager.bare(p && p.url);
                if (!/aurora-cinema\.io/.test(url) || !/\/interfays$/.test(url)) return;
                if (SELF_SRC && url === PluginManager.bare(SELF_SRC)) return;
                PluginManager.remove(p, PluginManager.list());
                gone++;
            });
            if (gone) PluginManager.save(PluginManager.list());
            return gone;
        },

        warn: function () {
            try { PluginManager.legacy(); } catch (e) { }
            setTimeout(function () {
                var all = PluginManager.list();
                var others = all.filter(function (p) { return !PluginManager.isSelf(p); });
                if (!others.length) return;
                PluginManager.scan(others, function () {
                    var keepL = PluginManager.keepList();
                    var off = PluginManager.autoList();
                    var back = [], down = [];
                    others.forEach(function (p) {
                        var key = PluginManager.bare(p.url);
                        var i = off.indexOf(key);
                        if (i >= 0 && !PluginManager.sure(p)) {
                            off.splice(i, 1);
                            if (!p.status) { p.status = 1; back.push(p); }
                        }
                        else if (p.status && PluginManager.auto() && keepL.indexOf(key) < 0 && PluginManager.sure(p)) {
                            p.status = 0;
                            if (off.indexOf(key) < 0) off.push(key);
                            down.push(p);
                        }
                    });
                    sset('andrprod_pl_autooff', off);
                    if (back.length || down.length) {
                        PluginManager.save(all);
                        var t = [];
                        if (down.length) t.push(tr('andr_pl_auto_done') + ': ' + down.map(PluginManager.name).slice(0, 3).join(', '));
                        if (back.length) t.push(tr('andr_pl_restored') + ': ' + back.map(PluginManager.name).slice(0, 3).join(', '));
                        try {
                            Lampa.Select.show({
                                title: t.join('. '),
                                items: [{ title: tr('andr_pl_restart'), yes: true }, { title: tr('andr_pl_later') }],
                                onSelect: function (a) { if (a.yes) window.location.reload(); else Lampa.Controller.toggle('content'); },
                                onBack: function () { Lampa.Controller.toggle('content'); }
                            });
                        } catch (e) { }
                        return;
                    }
                    if (PluginManager.auto()) return;
                    var ui = others.filter(function (p) { return p.status && keepL.indexOf(PluginManager.bare(p.url)) < 0 && PluginManager.sure(p); });
                    var day = new Date().toISOString().slice(0, 10);
                    if (!ui.length || sget('andrprod_pl_warned', '') === day) return;
                    sset('andrprod_pl_warned', day);
                    try {
                        Lampa.Noty.show(tr('andr_pl_warn') + ': ' + ui.map(PluginManager.name).slice(0, 3).join(', ') + '. ' + tr('andr_pl_warn_where'), { time: 9000 });
                    } catch (e) { }
                });
            }, 8000);
        }
    };

    /* =====================================================================
       Customization (applied instantly, saved per profile)
       ===================================================================== */

    var Customize = {
        tab: 'look',

        TABS: [
            { id: 'look', icon: 'brush', title: 'andr_cz_look' },
            { id: 'cards', icon: 'cards', title: 'andr_cz_cards' },
            { id: 'head', icon: 'layout', title: 'andr_cz_head' },
            { id: 'motion', icon: 'motion', title: 'andr_cz_speed' },
            { id: 'icons', icon: 'clapper', title: 'andr_cz_icons' },
            { id: 'services', icon: 'tvon', title: 'andr_cz_services' },
            { id: 'menu', icon: 'list', title: 'andr_cz_menu' },
            { id: 'full', icon: 'film', title: 'andr_cz_full' },
            { id: 'creator', icon: 'eyeoff', title: 'andr_cz_creator' },
            { id: 'reset', icon: 'reset', title: 'andr_cz_reset' }
        ],

        draw: function (main, page) {
            var c = Cfg.get();
            var tab = Customize.tab;
            var wrap = $('<div class="andr-cz"><div class="andr-cz__menu"></div><div class="andr-cz__body"></div></div>');
            var menu = wrap.find('.andr-cz__menu');
            var body = wrap.find('.andr-cz__body');
            main.append(wrap);

            var redraw = function (focusBody) {
                main.empty();
                Customize.draw(main, page);
                var f = focusBody ? main.find('.andr-cz__body .selector')[0] : main.find('.andr-cz__tab.active')[0];
                page.refresh(f);
            };

            Customize.TABS.forEach(function (t) {
                var el = $('<div class="andr-cz__tab selector' + (t.id === tab ? ' active' : '') + '">' + (I[t.icon] || G[t.icon]) + '<span>' + esc(tr(t.title)) + '</span>' + (t.id === 'creator' && c.safe ? '<span class="andr-cz__dot"></span>' : '') + '</div>');
                onEnter(el, function () {
                    if (Customize.tab === t.id) return;
                    Customize.tab = t.id;
                    redraw(false);
                });
                menu.append(el);
            });

            var p = panel(tr(Customize.TABS.filter(function (t) { return t.id === tab; })[0].title));
            body.append(p);

            var row = function (name, hint) {
                var r = $('<div class="andr-opt"><div class="andr-opt__name"></div><div class="andr-opt__values"></div></div>');
                r.find('.andr-opt__name').text(tr(name));
                if (hint) r.find('.andr-opt__name').append($('<div class="andr-opt__hint"></div>').text(tr(hint)));
                p.append(r);
                return r;
            };

            var choice = function (name, key, options, hint, after) {
                var r = row(name, hint);
                options.forEach(function (o) {
                    var b = $('<div class="andr-btn selector' + (c[key] === o.value ? ' is-active' : '') + '">' + (o.swatch ? '<span class="andr-swatch" style="background:' + o.swatch + '"></span>' : '') + '<span>' + esc(tr(o.title)) + '</span></div>');
                    onEnter(b, function () {
                        if (o.before) return o.before(function () { Cfg.set(key, o.value); redraw(true); });
                        Cfg.set(key, o.value);
                        c[key] = o.value;
                        if (key === 'layout') Layout.changed = true;
                        r.find('.andr-btn').removeClass('is-active');
                        b.addClass('is-active');
                        if (after) after(o.value);
                    });
                    r.find('.andr-opt__values').append(b);
                });
            };

            var toggle = function (name, key, hint, after) {
                choice(name, key, [
                    { value: true, title: 'andr_on' },
                    { value: false, title: 'andr_off' }
                ], hint, after);
            };

            var range = function (name, key, min, max, step, unit) {
                var r = row(name);
                var val = $('<div class="andr-opt__value"></div>');
                var paint = function () { val.text(Cfg.get()[key] + (unit || '')); };
                var change = function (d) {
                    var v = Math.min(max, Math.max(min, Cfg.get()[key] + d));
                    Cfg.set(key, v);
                    paint();
                };
                r.find('.andr-opt__values').append(
                    onEnter($('<div class="andr-btn andr-btn--icon selector">' + I.left + '</div>'), function () { change(-step); }),
                    val,
                    onEnter($('<div class="andr-btn andr-btn--icon selector">' + I.right + '</div>'), function () { change(step); })
                );
                paint();
            };

            if (tab === 'look') {
                choice('andr_theme', 'theme', [
                    { value: 'dark', title: 'andr_theme_dark' },
                    { value: 'light', title: 'andr_theme_light' },
                    { value: 'system', title: 'andr_theme_system' }
                ]);

                var colors = ['violet', 'blue', 'cyan', 'green', 'orange', 'pink'].map(function (k) {
                    return { value: k, title: 'andr_c_' + k, swatch: ACCENTS[k][0] };
                });
                colors.push({
                    value: 'custom', title: 'andr_c_custom', swatch: c.custom_color,
                    before: function (apply) {
                        Lampa.Input.edit({ title: tr('andr_c_custom') + ' (#RRGGBB)', value: c.custom_color, free: true, nosave: true }, function (v) {
                            v = String(v || '').trim();
                            if (v && v.charAt(0) !== '#') v = '#' + v;
                            if (hexRgb(v)) Cfg.set('custom_color', v);
                            Lampa.Controller.toggle('content');
                            apply();
                        });
                    }
                });
                choice('andr_palette', 'accent', colors);

                choice('andr_background', 'bg', [
                    { value: 'default', title: 'andr_bg_default' },
                    { value: 'space', title: 'andr_bg_space' },
                    { value: 'mountains', title: 'andr_bg_mountains' },
                    { value: 'cinema', title: 'andr_bg_cinema' },
                    { value: 'abstract', title: 'andr_bg_abstract' },
                    {
                        value: 'custom', title: 'andr_bg_custom',
                        before: function (apply) {
                            Lampa.Input.edit({ title: tr('andr_bg_custom') + ' (URL)', value: c.bg_image, free: true, nosave: true }, function (v) {
                                Cfg.set('bg_image', String(v || '').trim());
                                Lampa.Controller.toggle('content');
                                apply();
                            });
                        }
                    }
                ]);

                choice('andr_accent_mode', 'accent_solid', [
                    { value: false, title: 'andr_accent_grad' },
                    { value: true, title: 'andr_accent_solid' }
                ]);
                range('andr_bg_dim', 'bg_dim', 0, 80, 10, '%');
                range('andr_radius', 'radius', 0, 30, 2, '');
                range('andr_glow', 'glow', 0, 100, 10, '%');
                range('andr_panel', 'panel', 20, 100, 10, '%');
                toggle('andr_glass', 'glass', 'andr_glass_text');
            }
            else if (tab === 'cards') {
                choice('andr_hero_size', 'hero_size', [
                    { value: 'big', title: 'andr_hero_big' },
                    { value: 'medium', title: 'andr_hero_medium' },
                    { value: 'small', title: 'andr_hero_small' },
                    { value: 'mini', title: 'andr_hero_mini' }
                ], 'andr_hero_size_text', function () { Theme.apply(); });
                choice('andr_hero_shape', 'hero_shape', [
                    { value: 'full', title: 'andr_hero_full' },
                    { value: 'card', title: 'andr_hero_card' }
                ], null, function () { Theme.apply(); });
                choice('andr_layout', 'layout', [
                    { value: 'wide', title: 'andr_layout_wide' },
                    { value: 'poster', title: 'andr_layout_poster' }
                ]);
                choice('andr_wide_size', 'wide_size', [
                    { value: 'big', title: 'andr_wide_big' },
                    { value: 'normal', title: 'andr_wide_normal' },
                    { value: 'small', title: 'andr_wide_small' },
                    { value: 'mini', title: 'andr_wide_mini' }
                ], 'andr_wide_size_text', function () { Theme.apply(); });
                choice('andr_cards', 'cards', [
                    { value: 'modern', title: 'andr_cards_modern' },
                    { value: 'minimal', title: 'andr_cards_minimal' },
                    { value: 'classic', title: 'andr_cards_classic' }
                ]);
                range('andr_poster', 'poster', 70, 140, 10, '%');
                choice('andr_density', 'density', [
                    { value: 'compact', title: 'andr_density_compact' },
                    { value: 'normal', title: 'andr_density_normal' },
                    { value: 'comfortable', title: 'andr_density_comfortable' }
                ]);
                range('andr_title_size', 'title_size', 70, 150, 10, '%');
                toggle('andr_focus_zoom', 'focus_zoom');
                toggle('andr_card_titles', 'card_titles');
                toggle('andr_badges', 'badges');
            }
            else if (tab === 'head') {
                choice('andr_head_style', 'head_style', [
                    { value: 'glass', title: 'andr_head_glass' },
                    { value: 'solid', title: 'andr_head_solid' },
                    { value: 'clear', title: 'andr_head_clear' }
                ]);
                choice('andr_nav_pos', 'nav_pos', [
                    { value: 'top', title: 'andr_nav_top' },
                    { value: 'bottom', title: 'andr_nav_bottom' },
                    { value: 'side', title: 'andr_nav_side' }
                ], 'andr_nav_pos_text');
                choice('andr_nav_style', 'nav_style', [
                    { value: 'pill', title: 'andr_navs_pill' },
                    { value: 'line', title: 'andr_navs_line' },
                    { value: 'icons', title: 'andr_navs_icons' },
                    { value: 'text', title: 'andr_navs_text' }
                ]);
                choice('andr_nav_size', 'nav_size', [
                    { value: 'small', title: 'andr_size_s' },
                    { value: 'normal', title: 'andr_size_m' },
                    { value: 'large', title: 'andr_size_l' }
                ]);
                choice('andr_nav_align', 'nav_align', [
                    { value: 'left', title: 'andr_align_left' },
                    { value: 'center', title: 'andr_align_center' }
                ]);
                choice('andr_logo_style', 'logo_style', [
                    { value: 'full', title: 'andr_logo_full' },
                    { value: 'icon', title: 'andr_logo_icon' },
                    { value: 'text', title: 'andr_logo_text' }
                ]);
                toggle('andr_clock', 'clock');

                // top menu items: on = shown
                var nav = row('andr_nav_items');
                nav.addClass('andr-opt--nav');
                var hidden = Head.hidden();
                Head.items().forEach(function (n) {
                    if (n.id === 'main') return;
                    var b = $('<div class="andr-btn selector' + (hidden.indexOf(n.id) < 0 ? ' is-active' : '') + '"><span class="andr-btn__check">' + I.check + '</span><span>' + esc(n.title) + '</span></div>');
                    onEnter(b, function () {
                        var hide = b.hasClass('is-active');
                        b.toggleClass('is-active', !hide);
                        Head.setHidden(n.id, hide);
                    });
                    nav.find('.andr-opt__values').append(b);
                });
            }
            else if (tab === 'motion') {
                var lr = row('andr_perf', 'andr_perf_text');
                lr.find('.andr-opt__name').append($('<div class="andr-opt__hint andr-opt__device"></div>').text(tr('andr_perf_device') + ': ' + Perf.label() + ' → ' + tr('andr_perf_' + Perf.level())));
                Perf.MODES.forEach(function (v) {
                    var lb = $('<div class="andr-btn selector' + (Perf.mode() === v ? ' is-active' : '') + '"><span>' + esc(tr('andr_perf_' + v)) + '</span></div>');
                    onEnter(lb, function () { Perf.set(v); Theme.apply(); redraw(true); });
                    lr.find('.andr-opt__values').append(lb);
                });
                toggle('andr_anim', 'anim');
                range('andr_anim_speed', 'anim_speed', 50, 200, 25, '%');
            }
            else if (tab === 'icons') {
                choice('andr_nav_icons', 'nav_icons', [
                    { value: 'cinema', title: 'andr_navi_cinema' },
                    { value: 'app', title: 'andr_navi_app' },
                    { value: 'classic', title: 'andr_navi_classic' },
                    { value: 'none', title: 'andr_navi_none' }
                ], 'andr_nav_icons_text', function () { Head.renderNav(); });

                choice('andr_launcher', 'launcher', [
                    { value: 'wide', title: 'andr_launch_wide' },
                    { value: 'small', title: 'andr_launch_small' },
                    { value: 'off', title: 'andr_off' }
                ], 'andr_launcher_text', function () { Layout.changed = true; });

                // boot animation: saved per device, replaces Lampa's loading screen
                var br = row('andr_boot', 'andr_boot_text');
                Boot.STYLES.forEach(function (st) {
                    var bb = $('<div class="andr-btn selector' + (Boot.style() === st ? ' is-active' : '') + '"><span></span></div>');
                    bb.find('span').text(tr('andr_boot_' + st));
                    onEnter(bb, function () {
                        sset('andrprod_boot', st);
                        br.find('.andr-btn').removeClass('is-active');
                        bb.addClass('is-active');
                        if (st !== 'stock') Boot.preview(st);
                    });
                    br.find('.andr-opt__values').append(bb);
                });
                var pb = $('<div class="andr-buttons"></div>');
                pb.append(btn(tr('andr_boot_preview'), 'play', function () { Boot.preview(Boot.style() === 'stock' ? 'pulse' : Boot.style()); }));
                p.append(pb);
            }
            else if (tab === 'services') {
                var back = function () { Lampa.Controller.toggle('content'); };
                var ask = function (title, value, done) {
                    Lampa.Input.edit({ title: title, value: value || '', free: true, nosave: true }, function (v) {
                        back();
                        done(String(v == null ? '' : v).trim());
                    });
                };
                p.append($('<div class="andr-panel__text"></div>').text(tr('andr_mine_svc_text')));
                TILE_ROWS.forEach(function (g) {
                    var all = Mine.items(g, true);
                    if (!all.length && g.key === 'mine') return;
                    var gr = row(g.title);
                    gr.addClass('andr-opt--nav');
                    var on = Mine.groupOn(g.key);
                    var gb = $('<div class="andr-btn selector' + (on ? ' is-active' : '') + '"><span class="andr-btn__check">' + I.check + '</span><span></span></div>');
                    gb.find('span').last().text(tr('andr_mine_row'));
                    onEnter(gb, function () {
                        Mine.edit(function (d) { if (on) d.groups[g.key] = true; else delete d.groups[g.key]; });
                        Layout.changed = true;
                        redraw(true);
                    });
                    gr.find('.andr-opt__values').append(gb);
                    all.forEach(function (t) {
                        var sb = $('<div class="andr-btn selector' + (t.hidden ? '' : ' is-active') + '"><span class="andr-btn__check">' + I.check + '</span><span></span></div>');
                        sb.find('span').last().text(t.label || t.name);
                        onEnter(sb, function () {
                            var names = all.map(function (x) { return x.name; });
                            var own = Mine.get().custom.some(function (c) { return c.name === t.name; });
                            var items = [
                                { title: tr(t.hidden ? 'andr_mine_show' : 'andr_mine_hide'), a: 'hide' },
                                { title: tr('andr_mine_left'), a: 'left' },
                                { title: tr('andr_mine_right'), a: 'right' },
                                { title: tr('andr_mine_rename'), a: 'title' },
                                { title: tr('andr_mine_logo'), a: 'logo' },
                                { title: tr('andr_mine_color'), a: 'color' },
                                { title: tr('andr_mine_reset'), a: 'reset' }
                            ];
                            if (own) items.push({ title: tr('andr_mine_delete'), a: 'delete' });
                            Lampa.Select.show({
                                title: t.label || t.name,
                                items: items,
                                onBack: back,
                                onSelect: function (it) {
                                    var set = function (k, v) {
                                        Mine.edit(function (d) {
                                            var o = d.svc[t.name] || {};
                                            if (v === '' || v === false) delete o[k]; else o[k] = v;
                                            d.svc[t.name] = o;
                                        });
                                        Layout.changed = true;
                                        redraw(true);
                                    };
                                    if (it.a === 'hide') { back(); set('hide', !t.hidden); }
                                    else if (it.a === 'left' || it.a === 'right') {
                                        back();
                                        Mine.edit(function (d) { d.order[g.key] = Mine.move(names, t.name, it.a === 'left' ? -1 : 1); });
                                        Layout.changed = true;
                                        redraw(true);
                                    }
                                    else if (it.a === 'title') ask(tr('andr_mine_rename'), t.label || t.name, function (v) { set('title', v === t.name ? '' : v); });
                                    else if (it.a === 'logo') ask(tr('andr_mine_logo') + ' (URL PNG / SVG)', (Mine.get().svc[t.name] || {}).logo, function (v) { set('logo', v); });
                                    else if (it.a === 'color') ask(tr('andr_mine_color') + ' (#RRGGBB)', t.color, function (v) {
                                        if (v && v.charAt(0) !== '#') v = '#' + v;
                                        set('color', hexRgb(v) ? v : '');
                                    });
                                    else if (it.a === 'reset') { back(); Mine.edit(function (d) { delete d.svc[t.name]; }); Layout.changed = true; redraw(true); }
                                    else if (it.a === 'delete') {
                                        back();
                                        Mine.edit(function (d) {
                                            d.custom = d.custom.filter(function (c) { return c.name !== t.name; });
                                            delete d.svc[t.name];
                                        });
                                        Layout.changed = true;
                                        redraw(true);
                                    }
                                }
                            });
                        });
                        gr.find('.andr-opt__values').append(sb);
                    });
                });
                var sbtn = $('<div class="andr-buttons"></div>');
                sbtn.append(btn(tr('andr_mine_add'), 'plus', function () {
                    ask(tr('andr_mine_add_name'), '', function (name) {
                        if (!name) return;
                        ask(tr('andr_mine_add_net'), '', function (net) {
                            ask(tr('andr_mine_logo') + ' (URL PNG / SVG)', '', function (logo) {
                                net = String(net).replace(/[^0-9|]/g, '');
                                Mine.edit(function (d) {
                                    d.custom = d.custom.filter(function (c) { return c.name !== name; });
                                    d.custom.push({ name: name, net: net, img: logo || '', group: 'mine' });
                                });
                                Layout.changed = true;
                                redraw(true);
                            });
                        });
                    });
                }));
                sbtn.append(btn(tr('andr_mine_reset_all'), 'reset', function () {
                    Mine.edit(function (d) { d.svc = {}; d.groups = {}; d.order = {}; d.custom = []; });
                    Layout.changed = true;
                    redraw(true);
                }));
                p.append(sbtn);
            }
            else if (tab === 'menu') {
                var mback = function () { Lampa.Controller.toggle('content'); };
                var mask = function (title, value, done) {
                    Lampa.Input.edit({ title: title, value: value || '', free: true, nosave: true }, function (v) {
                        mback();
                        done(String(v == null ? '' : v).trim());
                    });
                };
                var md = Mine.get();

                // the logo in the header
                var lr2 = row('andr_mine_logo_row');
                var logoBtn = function (title, fn) {
                    var b = $('<div class="andr-btn selector"><span></span></div>');
                    b.find('span').text(title);
                    onEnter(b, fn);
                    lr2.find('.andr-opt__values').append(b);
                    return b;
                };
                logoBtn(tr('andr_mine_logo_text') + ': ' + (md.logo.text || 'ANDRPROD'), function () {
                    mask(tr('andr_mine_logo_text'), md.logo.text || 'ANDRPROD', function (v) {
                        Mine.edit(function (d) { if (v && v !== 'ANDRPROD') d.logo.text = v.slice(0, 24); else delete d.logo.text; });
                        Head.updateLogo();
                        redraw(true);
                    });
                });
                logoBtn(tr('andr_mine_logo_img') + (md.logo.img ? ' ✓' : ''), function () {
                    mask(tr('andr_mine_logo_img') + ' (URL PNG / SVG)', md.logo.img, function (v) {
                        Mine.edit(function (d) { if (v) d.logo.img = v; else delete d.logo.img; });
                        Head.updateLogo();
                        redraw(true);
                    });
                });
                var vb = logoBtn(tr('andr_mine_logo_ver'), function () {
                    Mine.edit(function (d) { if (d.logo.nover) delete d.logo.nover; else d.logo.nover = true; });
                    Head.updateLogo();
                    redraw(true);
                });
                if (!md.logo.nover) vb.addClass('is-active');

                // menu items: rename, icon, order
                var items = Head.items().filter(function (n) { return n.id !== 'main'; });
                var ids = items.map(function (n) { return n.id; });
                var mr = row('andr_mine_menu_row', 'andr_mine_menu_text');
                mr.addClass('andr-opt--nav');
                items.forEach(function (n) {
                    var b = $('<div class="andr-btn selector' + (Customize.pick === n.id ? ' is-active' : '') + '"><span class="andr-mine-ico">' + n.icon + '</span><span></span></div>');
                    b.find('span').last().text(n.title);
                    onEnter(b, function () {
                        Lampa.Select.show({
                            title: n.title,
                            items: [
                                { title: tr('andr_mine_rename'), a: 'title' },
                                { title: tr('andr_mine_icon'), a: 'icon' },
                                { title: tr('andr_mine_left'), a: 'left' },
                                { title: tr('andr_mine_right'), a: 'right' },
                                { title: tr('andr_mine_reset'), a: 'reset' }
                            ],
                            onBack: mback,
                            onSelect: function (it) {
                                var done = function () { Head.renderNav(); Layout.changed = true; redraw(true); };
                                if (it.a === 'title') mask(tr('andr_mine_rename'), n.title, function (v) {
                                    Mine.edit(function (d) { var o = d.nav[n.id] || {}; if (v) o.title = v; else delete o.title; d.nav[n.id] = o; });
                                    done();
                                });
                                else if (it.a === 'icon') { mback(); Customize.pick = n.id; redraw(true); }
                                else if (it.a === 'left' || it.a === 'right') {
                                    mback();
                                    Mine.edit(function (d) { d.navOrder = Mine.move(ids, n.id, it.a === 'left' ? -1 : 1); });
                                    done();
                                }
                                else if (it.a === 'reset') { mback(); Mine.edit(function (d) { delete d.nav[n.id]; }); done(); }
                            }
                        });
                    });
                    mr.find('.andr-opt__values').append(b);
                });

                // icon picker for the chosen item
                var picked = items.filter(function (n) { return n.id === Customize.pick; })[0];
                if (picked) {
                    var ir = row(tr('andr_mine_icon') + ': ' + picked.title);
                    ir.addClass('andr-opt--nav');
                    Object.keys(G).forEach(function (gk) {
                        var gb2 = $('<div class="andr-btn andr-btn--icon selector andr-mine-glyph">' + G[gk] + '</div>');
                        onEnter(gb2, function () {
                            Mine.edit(function (d) { var o = d.nav[picked.id] || {}; o.icon = gk; d.nav[picked.id] = o; });
                            Customize.pick = '';
                            Head.renderNav();
                            Layout.changed = true;
                            redraw(true);
                        });
                        ir.find('.andr-opt__values').append(gb2);
                    });
                }

                // quick access tiles on the home screen: on = shown
                var all2 = Launcher.items(true);
                var lids = all2.map(function (n) { return n.id; });
                var qr = row('andr_mine_quick', 'andr_mine_quick_text');
                qr.addClass('andr-opt--nav');
                all2.forEach(function (n) {
                    var shown = md.launchHidden.indexOf(n.id) < 0;
                    var b = $('<div class="andr-btn selector' + (shown ? ' is-active' : '') + '"><span class="andr-btn__check">' + I.check + '</span><span></span></div>');
                    b.find('span').last().text(n.title);
                    onEnter(b, function () {
                        Lampa.Select.show({
                            title: n.title,
                            items: [
                                { title: tr(shown ? 'andr_mine_hide' : 'andr_mine_show'), a: 'hide' },
                                { title: tr('andr_mine_left'), a: 'left' },
                                { title: tr('andr_mine_right'), a: 'right' }
                            ],
                            onBack: mback,
                            onSelect: function (it) {
                                mback();
                                Mine.edit(function (d) {
                                    if (it.a === 'hide') {
                                        d.launchHidden = d.launchHidden.filter(function (x) { return x !== n.id; });
                                        if (shown) d.launchHidden.push(n.id);
                                    } else d.launchOrder = Mine.move(lids, n.id, it.a === 'left' ? -1 : 1);
                                });
                                Layout.changed = true;
                                redraw(true);
                            }
                        });
                    });
                    qr.find('.andr-opt__values').append(b);
                });

                var mb = $('<div class="andr-buttons"></div>');
                mb.append(btn(tr('andr_mine_reset_all'), 'reset', function () {
                    Mine.edit(function (d) { d.nav = {}; d.navOrder = []; d.logo = {}; d.launchHidden = []; d.launchOrder = []; });
                    Customize.pick = '';
                    Head.renderNav();
                    Head.updateLogo();
                    Layout.changed = true;
                    redraw(true);
                }));
                p.append(mb);
            }
            else if (tab === 'full') {
                toggle('andr_trailer', 'trailer', 'andr_trailer_text', function (on) { if (!on) Trailer.stop(); });
                toggle('andr_trailer_sound', 'trailer_sound', 'andr_trailer_sound_text');
                toggle('andr_card_trailer', 'card_trailer', 'andr_card_trailer_text', function (on) { if (!on) Preview.stop(); });
                toggle('andr_card_trailer_sound', 'card_trailer_sound', 'andr_card_trailer_sound_text', function () { Preview.stop(); });
                range('andr_trailer_delay', 'trailer_delay', 0, 10, 1, ' s');
                range('andr_trailer_idle', 'trailer_idle', 0, 30, 2, ' s');
                choice('andr_btn_size', 'btn_size', [
                    { value: 'small', title: 'andr_size_s' },
                    { value: 'normal', title: 'andr_size_m' },
                    { value: 'large', title: 'andr_size_l' }
                ], 'andr_btn_size_text');
                toggle('andr_full_logo', 'full_logo');
                toggle('andr_full_descr', 'full_descr');
            }
            else if (tab === 'creator') {
                p.append($('<div class="andr-panel__text"></div>').text(tr('andr_safe_text')));
                toggle('andr_safe', 'safe', null, function () { redraw(true); });
                if (c.safe) {
                    toggle('andr_safe_titles', 'safe_titles');
                    toggle('andr_safe_posters', 'safe_posters');
                    toggle('andr_safe_backdrops', 'safe_backdrops');
                    toggle('andr_safe_text_opt', 'safe_text');
                    toggle('andr_safe_people', 'safe_people');
                    toggle('andr_safe_personal', 'safe_personal');
                    toggle('andr_safe_focus', 'safe_focus');
                    choice('andr_safe_strength', 'safe_strength', [
                        { value: 'light', title: 'andr_safe_light' },
                        { value: 'strong', title: 'andr_safe_strong' }
                    ]);
                    p.append($('<div class="andr-panel__text andr-cz__note"></div>').text(tr('andr_safe_note')));
                }
            }
            else if (tab === 'reset') {
                var b = $('<div class="andr-buttons"></div>');
                b.append(btn(tr('andr_reset_style'), 'reset', function () {
                    Cfg.reset();
                    Lampa.Noty.show(tr('andr_reset_done'));
                    Customize.tab = 'look';
                    redraw(false);
                }));
                p.append(b);
            }
        },

        open: function () { ProfilePage.open('customize'); }
    };

    /* =====================================================================
       Smart home: order / visibility of home rows.
       Uses the stock Lampa storage (content_rows_main_order), so the native
       editor in Settings → Channels and this editor stay in sync.
       ===================================================================== */

    var Layout = {
        orderKey: 'content_rows_main_order',
        knownKey: 'content_rows_main_known',

        profile: function () {
            var p = permit();
            var id = p.access && p.profile && p.profile.id;
            return id ? 'profile_' + id : 'default';
        },

        state: function () {
            var all = obj(sget(Layout.orderKey, '{}'));
            var cur = obj(all[Layout.profile()]);
            var known = sget(Layout.knownKey, '[]');
            known = known instanceof Array ? known : [];
            var names = known.map(function (r) { return r.name; });
            var order = (cur.order || []).filter(function (n, i, a) { return names.indexOf(n) >= 0 && a.indexOf(n) === i; });
            names.forEach(function (n, i) {
                if (order.indexOf(n) >= 0) return;
                var pos = 0;
                for (var j = i - 1; j >= 0; j--) {
                    var k = order.indexOf(names[j]);
                    if (k >= 0) { pos = k + 1; break; }
                }
                order.splice(pos, 0, n);
            });
            return { all: all, order: order, hidden: (cur.hidden || []).slice(), known: known };
        },

        save: function (order, hidden) {
            var all = obj(sget(Layout.orderKey, '{}'));
            all[Layout.profile()] = { order: order, hidden: hidden };
            sset(Layout.orderKey, all);
            Layout.changed = true;
        },

        reset: function () {
            var all = obj(sget(Layout.orderKey, '{}'));
            delete all[Layout.profile()];
            sset(Layout.orderKey, all);
            Layout.changed = true;
        },

        draw: function (main, page) {
            var st = Layout.state();
            var titles = {};
            st.known.forEach(function (r) { titles[r.name] = r.title; });

            var p = panel(tr('andr_home_layout'), tr('andr_layout_text'));
            main.append(p);

            if (!st.known.length) {
                p.append('<div class="andr-empty">' + esc(tr('andr_layout_empty')) + '</div>');
                return;
            }

            var redraw = function (focusName, cls) {
                main.empty();
                Layout.draw(main, page);
                var f = focusName ? main.find('.andr-layout-item[data-name="' + focusName + '"] .' + cls)[0] : null;
                page.refresh(f);
            };

            st.order.forEach(function (name, i) {
                var off = st.hidden.indexOf(name) >= 0;
                var item = $('<div class="andr-layout-item' + (off ? ' andr-layout-item--off' : '') + '"><div class="andr-layout-item__name"></div></div>');
                item.attr('data-name', name);
                item.find('.andr-layout-item__name').text((i + 1) + '. ' + (titles[name] || name));

                var move = function (d) {
                    var j = i + d;
                    if (j < 0 || j >= st.order.length) return;
                    var o = st.order.slice();
                    o.splice(i, 1);
                    o.splice(j, 0, name);
                    Layout.save(o, st.hidden);
                    redraw(name, d < 0 ? 'andr-up' : 'andr-down');
                };

                item.append(
                    onEnter($('<div class="andr-btn andr-btn--icon selector andr-up">' + I.up + '</div>'), function () { move(-1); }),
                    onEnter($('<div class="andr-btn andr-btn--icon selector andr-down">' + I.down + '</div>'), function () { move(1); }),
                    onEnter($('<div class="andr-btn andr-btn--icon selector andr-vis">' + (off ? I.eyeoff : I.eye) + '</div>'), function () {
                        var h = st.hidden.slice();
                        var k = h.indexOf(name);
                        if (k >= 0) h.splice(k, 1); else h.push(name);
                        Layout.save(st.order, h);
                        redraw(name, 'andr-vis');
                    })
                );
                p.append(item);
            });

            var b = $('<div class="andr-buttons" style="margin-top:1em"></div>');
            b.append(btn(tr('andr_layout_reset'), 'reset', function () { Layout.reset(); redraw(); }));
            p.append(b);
        }
    };

    /* =====================================================================
       Home rows registration (Lampa.ContentRows — native, reorderable)
       ===================================================================== */

    function registerRows() {
        if (!Lampa.ContentRows) return;

        Lampa.ContentRows.add({
            name: 'andr_hero', title: tr('andr_row_hero'), index: 0, screen: ['main'],
            call: function () { return Theme.enabled() ? Hero.row() : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_chips', title: tr('andr_row_chips'), index: 1, screen: ['main'],
            call: function () { return Theme.enabled() ? Chips.row() : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_new', title: tr('andr_row_new'), index: 2, screen: ['main'],
            call: function () { return Theme.enabled() ? NewRow.row() : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_continue', title: tr('andr_row_continue'), index: 3, screen: ['main'],
            call: function () { return Theme.enabled() ? ContinueRow.row() : null; }
        });

        PLATFORMS.forEach(function (pf, i) {
            Lampa.ContentRows.add({
                name: 'andr_pf_' + pf.key,
                title: tr('andr_popular_on') + ' ' + pf.title,
                index: 6 + i,
                screen: ['main'],
                call: function () { return Theme.enabled() ? Platforms.row(pf) : null; }
            });
        });

        Lampa.ContentRows.add({
            name: 'andr_top_tmdb', title: tr('andr_r_top_tmdb'), index: 19, screen: ['main'],
            call: function () { return Theme.enabled() ? tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated') : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_recommend', title: tr('andr_r_recommend'), index: 20, screen: ['main'],
            call: function () { return Theme.enabled() ? recommendRow() : null; }
        });

        TILE_ROWS.forEach(function (g) {
            Lampa.ContentRows.add({
                name: 'andr_tiles_' + g.key, title: tr(g.title), index: g.index, screen: ['main'],
                call: function () { return Theme.enabled() ? Tiles.row(g) : null; }
            });
        });

        COLLECTIONS.forEach(function (c, i) {
            Lampa.ContentRows.add({
                name: 'andr_col_' + c.key, title: tr(c.title), index: 21 + i, screen: ['main'],
                call: function () { return Theme.enabled() ? tmdbRow(tr(c.title), c.url()) : null; }
            });
        });

        // registered last: rows added later at a lower index would push it down
        Lampa.ContentRows.add({
            name: 'andr_launch', title: tr('andr_launch'), index: 2, screen: ['main'],
            call: function () { return Theme.enabled() && Cfg.get().launcher !== 'off' ? Launcher.row() : null; }
        });
    }

    /** Extra shelves on the home screen: by country of production and "hits of the year". */
    var COLLECTIONS = [
        { key: 'ua_movies', title: 'andr_r_ua_movies', url: function () { return 'discover/movie?with_origin_country=UA&sort_by=popularity.desc&primary_release_date.lte=' + dateShift(0) + '&primary_release_date.gte=' + dateShift(-730) + '&with_runtime.gte=60'; } },
        { key: 'ua_tv', title: 'andr_r_ua_tv', url: function () { return 'discover/tv?with_origin_country=UA&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-1460); } },
        { key: 'us_movies', title: 'andr_r_us_movies', url: function () { return 'discover/movie?with_origin_country=US&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-120) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=10'; } },
        { key: 'year_hits', title: 'andr_r_year_hits', url: function () { return 'discover/movie?sort_by=vote_count.desc&primary_release_year=' + new Date().getFullYear(); } },
        { key: 'eu_movies', title: 'andr_r_eu_movies', url: function () { return 'discover/movie?with_origin_country=FR|DE|ES|IT|GB|PL|SE|DK|NO&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365) + '&vote_count.gte=20'; } },
        { key: 'kr_tv', title: 'andr_r_kr_tv', url: function () { return 'discover/tv?with_origin_country=KR&without_genres=16&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-730); } },
        { key: 'tr_tv', title: 'andr_r_tr_tv', url: function () { return 'discover/tv?with_origin_country=TR&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-1095); } },
        { key: 'ru_movies', title: 'andr_r_ru_movies', url: function () { return 'discover/movie?with_origin_country=RU&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-730) + '&primary_release_date.lte=' + dateShift(0) + '&with_runtime.gte=60'; } },
        { key: 'ru_tv', title: 'andr_r_ru_tv', url: function () { return 'discover/tv?with_origin_country=RU&without_genres=16,10762&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-1095); } },
        { key: 'horror_new', title: 'andr_r_horror_new', url: function () { return 'discover/movie?with_genres=27&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=20'; } },
        { key: 'comedy_new', title: 'andr_r_comedy_new', url: function () { return 'discover/movie?with_genres=35&without_genres=16&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=20'; } },
        { key: 'scifi', title: 'andr_r_scifi', url: function () { return 'discover/movie?with_genres=878&sort_by=vote_count.desc&primary_release_date.gte=' + dateShift(-365 * 3) + '&primary_release_date.lte=' + dateShift(0); } },
        { key: 'crime_tv', title: 'andr_r_crime_tv', url: function () { return 'discover/tv?with_genres=80&without_genres=16&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 3) + '&vote_count.gte=30'; } },
        { key: 'mini_tv', title: 'andr_r_mini_tv', url: function () { return 'discover/tv?with_type=2&without_genres=16,10762,10764&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 2) + '&vote_count.gte=20'; } },
        { key: 'docs', title: 'andr_r_docs', url: function () { return 'discover/movie?with_genres=99&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365 * 2) + '&vote_count.gte=10'; } },
        { key: 'gb_tv', title: 'andr_r_gb_tv', url: function () { return 'discover/tv?with_origin_country=GB&without_genres=16,10762,10764,10767&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 3) + '&vote_count.gte=20'; } },
        { key: 'es_tv', title: 'andr_r_es_tv', url: function () { return 'discover/tv?with_origin_country=ES&without_genres=16,10764,10767&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 4) + '&vote_count.gte=10'; } },
        { key: 'anime_new', title: 'andr_r_anime_new', url: function () { return 'discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-180); } },
        { key: 'soon', title: 'andr_r_soon', url: function () { return 'discover/movie?sort_by=popularity.desc&with_release_type=2|3&primary_release_date.gte=' + dateShift(1) + '&primary_release_date.lte=' + dateShift(90); } },
        { key: '2010s', title: 'andr_r_2010s', url: function () { return 'discover/movie?sort_by=vote_average.desc&vote_count.gte=8000&primary_release_date.gte=2010-01-01&primary_release_date.lte=2019-12-31'; } },
        { key: '90s', title: 'andr_r_90s', url: function () { return 'discover/movie?sort_by=vote_count.desc&primary_release_date.gte=1990-01-01&primary_release_date.lte=1999-12-31'; } }
    ];

    /* =====================================================================
       Logo tiles: streaming services, TV channels and film studios
       ===================================================================== */

    /** Service logos that TMDB doesn't have (inline, no extra requests). */
    var LOGO_MEGOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALQAAACECAMAAAAOafGtAAABIFBMVEUhw7EAAAD///////8A//////8hxLD///////////////8hxrMAf38ktrT///8jxK8hxrMhxbIhxbICqqojtpEjxbAauq4exLEA/38A/wAAv38ZxbAexLEZtJoo1bIzzJkmqqoAmZk/f38AqlUa2b8arJkAzJkAVVUgva0zmZkAVaofxbIcv60AAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADrr1UMAAAAYHRSTlP+APwEATHKcU7Sj60CDq0nj05wAwcWES4CAQQQTgoHBwoFBAMKDgUDLwUDYSwBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADkRKoxAAAGZElEQVR42u2cCZPiKhCAQUJuczlG5+nM3rvv/P9/7wEJBhIIEHU0W3RtWasdmi9NdwNOEECTBAF5ed9u39i7PIA3lyCnr7sfL+2O9zcvwKCn9rZ1lRGpmnoP7ay6EFNrfx3OFeujqVuLDgzQRwgPVQi4hBnjDm6LfGgyMHTR7Fm3i6FfA1hWQJawKr+Szl5vFRf7WnBKj30yuGUOmoDVI4NMsvrTLYIkZ8iZqoOSheUyT//dALV02Ncxk6TbN6HafljPUs9AB20FtJLV+TXYdJxOOmQqs9R66AA2YE6yM7nmuNjLpzqcNX+YcQnQ17oDMEhVGvNc4w5SRTOD8ayFr87Qwc5ktsd2nW5oySgtbDd6VwPtANbAQmh5ooNtj0wuLisr0612GLWe/s/KMk30rUP5y2dKxjQXv7lBB3BvaZpVVVZzzUI89722t7vTBYgWugb2Uh1syh8N5jqztxrunaErB+huwTDv7NejbTAL8eEGDfPMyT4J7Xe6VJlZxdgH81A/chfoALaOHXShrcvI3DyZqKLOzdM5LIG76Ko2vZU6c7eXfXGqHjunPJSrdpBPkR2D2ZSJN4Wm2GTncRS6yhcjE9GtUHXQzcJ+QPjPiSVeTqTfl4RLbR00c6Iuppc6h3n735Ybei+rcLmls2aFADQF6gpomkJVc67rurmG2BU6gN8y8ATSuEG/rBH6tEbo/VNAVy4lL4Db8DmgHSaXfMHS407Qrw7Q+yeBVrv6d4Ju1wj9HImY/bHC8HCEXqWnSw/toZ8e+vMaoV88tIf20B7aQ3toD+2hPbSH9tAe2kN7aA/toT20/1rMfz/toe8kVf77/3VrlX+x/bG+v42v9CmEtzU+7/F1jdBXPnh1I3F68Mp4iOGDpHaC3j0HdOn0MOHixzZvKuRUQO70BOThCaCzALo9P70Ln3duudHj9ffKw3seZLhTSJ+cob9nTxsd+oMMj3f1wRk6CNrs0XN4sOSU3EMLSNYGwZLziI8MkLBcch7xwQuQM/y17Ljq46jDevYsGJg/onl+SFxnf86fXwOG44OHB9SQanvFuXFG/bP+WOyQHaaC1/4WwnvZZOFHEdfl9b+FwC3sy7pput9YyLLwptLZrMjPQ9SHFlr90oIRmmIPZnY/d+3+8/aW8vb29uXXcDrU5riuBTQzdtzt7vHTHst6AG4/BnA/ceEAcIXioT20h/bQHtpdEJHlamhWC3qA0Nie+gNJNDZ1PRvU0FaNZE+j65w8flWqkVmt4lBYBygmgi9Xk8aYfoCE9vQDSbA8EORfHKVFUaQxmvZrocadOsKKu2LNqVpoDuINkeRCjWAkf8A/EaUQb4n8P0q4JonQCMuohnFxMZxiaNO8gyYYfHjwxg2atCgkHZa6HauTWHImMZRKpuW7IpfiZNq8h96k7FrSInGDRjBOZCW1KzKP1BtZjYqROpVHMd4omnNo9oa4u79vW2gF1CaShmGiFqiH/oR7RobmhOwCTTGHG1NAp4PEQq+9p5I0irvgS4fhV6lFrKG/gqiLUcdS8zhOE+6xAZq+GW5MAY0V9ejSa9plRNRlB5qoMVeLQ3EJjoR5AdHox1DVvLOe8pEaoKmtS4ApoVUluugzok8vnEpp1PeTon5qiKTo4lDdILO7iuU5pZCa99YKwdPkFobgVUBHXERVl7dswBEeBElpzY2RjhNx0BBMubfIIMej1peITi7vubkeWoj3xJSIkaDCvPTw/4q3LKlFUzwVUR/GVJ1OOuADkQ7TYXdR3EMPBT6NXKDjvrjOQkc8ShGKBQs8pDtP6qGF5pEEjfGl4iyBHnsaydDwOmiog+ZkGEZLwyPRQbuGRzwJD96dHB64T/QYaj1NKimVOMJokoisULEkSnj1HKvFEqdMRCqprB4SEbGQHiUiXagk3cQQGUsempY81DtTGlD3kjeuFnLJg6OSh9lYsmWTHnq6A1BMLuI8ZJ5ckvHkIofD/OTSzeHsVQddDNP4ZSkmzdNRVPA+hmleUKez0/igFydyRfMCCdBsue26nlYtaaS26hXPzIKpq5/z1gXoLtwdNwHTpenGvDRF2uX0ZIMxtzRdvnNRrfINmwA4swlI0XxzxrVou5Xqt1spvma7VcRWuzWA+jXKcJH8wWgphEdacedKFtp4ZmNLltSqjS0SNrbIrjm4yfc01t8RqL7acP8K4X8iWH4JJYQ5JAAAAABJRU5ErkJggg==';
    var LOGO_SWEETTV = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAAA6CAMAAAA9W5R1AAABIFBMVEVUXmaq5+rn7+Seo6ie3+LckHYdWWbl+Prv2KJijpUXKjTia2fc9PYVNkSt6Ou5VlJre4R8//8A//+m3+O3QjvU5ujaMB/cqaIHcXGUHhpkrKx/f383jZitra0teIS2usFZoKrpxHEAAP87iJSQvcIAqqpUp6s/Pz8AVarEPkBnx9J/f//cf4AAf/9Vf6oAAFV72eORucD9/v3VJhsAAADUKCHY/v7R/v756eYuOUX619Pwt7L///94zNK4KiTMVlB20NK4ODHJHRa5IxrhJxvIODHNYlvomJP2yMTUdW/LSkUoMzziKiL749rrqqbSaWW4HBXQ1dfHQzs2RE30w7zqpJz6/PzalpG6WlfFyczkiYXYioUkLTePlZmlqKv3/f0EPXRYAAAAYHRSTlP+6fT+mv/7Wv/y/v+g/hj//AIBZv8j//8C/wQCjAPo/5L/AdueA18EA/9KAv8CBgOCZv7/AP/9lf7+//8FhP//g//////////////+///////+//7//y3///7///7//2vb19RGAAAPk0lEQVR42uVcaUOjyBYlm5poq622vU3PPvP2LVA2ARoGCFsWQnZNtP3//+Ld2qAgJPbzzYd+LzW2o1CBqsO9p869t1BSSprxUtnz9reXRslRaQOod/j74rD+8eTjx3qdfKt/3KNWr18eLjAGF8YTYGGbend6Wblp51q1Wjjwf94qlcvFH5Qfi+aVBwtOvrqsVzaRUcd3d+o+wXVTqR8aBJAtYOGTlyfbbGj8udLeM7guDSVnXFLerHJGVR1Wc9b1+fO4vV/e+PFVzrgkASsjZ1VHRz80jvIfvnuotffMuhaGgJYkYFXPdTxq/HB0VKSuWk3dM7geBbQkAas8W1WPqqkX6ks1Za59Q+sk80QGlvGmiFWunb0N218xWqqqDrWhpu7qMYSmPWvoJ6cvc2BldqVGr0v6B+5KWBW/Nqz0kYXb2Xp7D8vq7e6xi+YPjQ9GBpbx7u/croK3UUl/zbazh1L7ylheO0scGVribzMczXJID/f2eZ64UASwPiiXDCttchWK3aqPRKKqkTiQ2t1XBdbMRANAAsmjbWDpJsJYIXT7TAlxqrznYBnKgvPV8m2Q7/b42MRaVB2K1P/wVdEWg0KWR+2nwDp7LskvSKCIwbpQUm2urbVCv5uS4OfrcsQvAYucR87tc5fEQ+UlBev04rKAR006L/O0Kjcv9aFEymuzeLlcxrqWLkDtLzRANe2nanrQiPzjRjAblnQchvo6ikbRKtCHRbC6g8T/crDULxmN6GHGBQELEg31AijTVqvT3ICrevSaD7FWXBHVOOqZrpskrjcZzYeY5SyftHmGRDwajSw/0rPRxNAB92MrsO5P3MQFInZdzwq04tMILNtMCFHD6aVWtCz3KcvKbO/1se+PRr4fiQTdjkdkxNZ6E66bS2xaElDXKyw+h0dHXIOOO51pv9U5L5hP9Ye0R9G0Zr6dyGgwQJgYZNMK1LYP04I1yPH0dMh24iAHJZP0SDhJcB85IUSpHXswn0EXczVe3HpxbtAzC+GLgw0RNnetuOiGvSCI5/MNkIUekyAI5vNYm5kOaYkldA49PF442CgzrVcQUmOwDm9IdNM4YoYznnb6nel9f5qPbY6EUPFzjrXmNhsMzIZAZkdagMicruUgE2uDLqxbgyRVO3P3WkbdrjzRCBguBYI3x1zl74HkAb8N/OTaqwIUDoKfkKtvBwuPDyEzbvsyjAx+M3VRTOLxdWVvVsZaf1ZOFcmAVAN1shSM8bTVAeOadlqSCFdmegUdr08cYSx4xihZaiaZlOxw01d92qcrpzIkcqCr3CVdwp5LDcfz6P+ho4BWYNOD7Bakmeuck+FrwakkLgcLPkZ6dLtO3A7oZwaCFakWfVROuVw7MQwDwDq84elQBkb14OBFh7T7exEuMWEjZGsABW4QbkJc6Fq2NLg3GaBssQtoVxxRW0uHR353l1g3yszLXBO5CaJ2mT543UMEV3LNhF+IujiA1ZVRZpBxKWchdkn8LYZHIw8ItFY6vdCmj8IMtmktAMs42TC55vfNgxcUr35fyjvjkM70LvPD2MWTgK/eqNEYeQjMzIZZrFw6No+RaGwyLxpwR9FsOj0b7L6RsOl6o+U8GHnOACbn8bkMew7+LMxvEi2DZUTmBf/5Gres1NzkRN8BFh7RNdKpUZN7pxQfsM9Pwi1BD4ClGBsJ0MpCWdQBrnsKFzijsOxFZ8NChBi5dLBWSBb/2LLtNbN9PECXLXURGytAdszm4NJfffxYEYDclV1/xjybeRo1kzXR6GCDVnqa2wh3MiweyP2SLZxFPgAMTh1VZw8qSe3Id+j4oi1Lal15LymnN5vMj+s7J+cHLYLWFJwx1RH621vysMc1wdfJTdCcHwhDfpyAtRa6kUEjZi8rlxAQtvsGMZSu3NPSpZMqI0Ig4MEDQkpWmLoldblIFaBAHm72LoInPYj33jKn5QylTejD9PRtMQ9eDT/dFJNWoFexuF/83OTc1eow61JvGY2oacijnjEGKXJFJIvyJ/QosyAgH0ZaFvUN8ELVZkCmjK6OZFgm4TzuGlPCF+lkxDxYE6Cw9FkITd0qSmVrNpuxHgEinJUS6GtGvNZwF1j1LGl1rGZgXXwAuP7F4Jp27vvnVRLhR1w7cIYfniG6GFqFJTc26QOn1rJ0yZMl8FAjVNmyB3Y2R2JXOvhkQIgmTmEfiKcDN3XTFCz/SVHqi4kU8nwGbsDRJ1dxt2ZxbjBYJ1nSJ7nVBMvC5dbFSZM7Y+uB3IMC/1lKZal6izj5rnNPVesxYgkzOzum7kMQn11TsBrYC2k7DodDSNNBqk4NMKXD6WXm0HBaVatVOF9VAwovCv4jsITYUB0xaROlXohyhL/RMFgfs9n5V7oAFk7dKITqW2BarakQ/9SmnYf015FD2RfUOQQpAl4RZRKylgNymBDmVJIR0loypiFrE6I/Q5KONY+5RYN9liys6Vlrwohy9VywmG/LVBG39aeu0a7mwYKljCXp06yzccrhkkSsOiAo7jJ3Q2ReoN1BRHt+zL1+zhZr/OxmmCKc3pAqUyInRhQB7Fu+k2lNJIh4ACyiCgjlDlMJileE9bPBwo8gE/HswZrz9hdaVlbREMo/+KfD5nktF2j3+9PMssBLBkyVdsEZXdNiQZ3G1n+8fgbYdsDkAzqxAGsnOj4MpeVwHYRpPW34UCMDiweGqV6XiZc+E6z2in2skRq+LF9p28FaiAQvZm/yYF3mtzqMWx0RrLbeo3LzmvFwGtT51FDwguMzhtFwGIlRa888ClZA1kVBNIpQkZAmtJnJIR7upGrc/C/AmtkU8Z6a+qQbtXdb1mNFLCpW82BBGsd43NgVIvU7kph30M9MhDKLGCA8B7ICIqbAqFj3NB4hgu/NiZCkMsJyWODn2bl2Zd+GXOnjC02yE7Rh4fVcsNoWAavrhnz5ycXVpZx12GyO03I1ySGnYOE9NafVzc+dY84Sj2trHAbLgwGnHRrjzDxqDQ0mI/Bs1sQszBkhdTjo0zWCmtVxqBWamrILVv5a2elngxW4lPcCqpjhaVvaE2AZBy2Jckzl5LFSETgLkoNQISspJ0qdYsSIM3MeSr0I0WhetQgyjk+eHHICsuwQWR9oNIqmOnPNPtgrDfhZwD1IyisSzwZLY0HTLY8X3GBX1UI5lX5Rvp32qWlVWb6dgGXA1yK/+whnOrF/jfudjrRRPVTD+QgIqUtzczSiWTNprfWIYphlrO/PPCEDEbPZeOUqh6ZyiBv/nmBBVIvoGJbkh10iC4P1TjpVTqat8cZqCKa1sactemu+xfWRcwDr/LuyC4YRl0cULBbCTVYeBpDaDaWHSUMWQGUULjvlj3aOtkRUO8BShfLzNrB0lr0IWGQ2UndtelBIPuugAFb78Ucwq8ONso72mpQj7sALp1tqh8OIDfyM3FelOSyPks5xyvpw6Ji6ayA6Wi7ewfertnMaBOVPs2R+GVjDJRSg0wz7NrBYDgAdW3T9iHfveTCkC+X021a1mBVUXgnbj3KgSZLU2aSszAg8unCxxELDSVUAcudCko39s2dCtgbnV9K8Aljplc1/a7DcGBqlaIUjz6Z8zKuC+J6sNBNaHuTHXC8oBtKFUQeCSCk8qQ1+X+B8lmL8fJBZ1gynHqofLyu5PV2CeJBa4IR5ytIjf8Xvw1LvLOLiUQQZDcuq4fRtqpOsNGma8Fg60CA21PQGRt1h58MJK1MgK4bTmqZHtsP9JuSW5QWxf4YXf/WYyjanF2bJP3w5L5iPzkKxRoEyrHaKLDCsC7waYoGObzrG30ZvN6XGyYkA3ZgaluC4M6jRuD0Clxr3iAjwmBVhmc40UjdNxq/kQRq8NDL6YPk9HAFChIhrXpjVmSkFJBtLDBSfnkAcihd9t6G2qc7lJYvEH5JUIqVOltPhKdku7uEcCwYUIZSChfRdhnVqvMdgXRjNF1KtJk0l8MYgyxnxAkWlkpMPUmEtVCFTivPZXg9Pgj5CNxUsEGU7bKDrIoPQ9DM3SdO5zvQ7H79svmY5ApeLOCGC7CJ8AdVy0uw6hHqAf5xcswJFxBIjLKNNxD8KxDRSWvdxtmayaJ70F6yzlHfKrxAo9/v3nQqeiV8sfd3kGG2M5btI77EtYzwQTtjyKo8ZF2N7OUtBMo0pyzkRqEamECzzqbu+xjfCoNw5VuqIhgRn8TCUJeOEujkHqx0kmbsNHGHvy7CXFcmCnRtp8GYHvNfhjfHtAcnwfYcfQlRWJxTU+z02LIEoz9xBNjkWsf01W7I8fvwsTa1GJMzDcxFryOraTKmMM50ZpU9bG5l5q8KGSWvHGP0uO9Pturdq+CfWxVvz5+Mi5saD7rUpSIRVwoe+S2Td1A2+MeS9ckkTone5Uv+wDKyHPjDWg6gbQt8l5bisqmevBCxHDn3GQiFgyWx/4ObX6tiipQ+ma2XzTEyYqMHEzWVqPCstlE2SLL8DGUyVqE0kpFb1KzezR/NME6QWempbCa1KcLCMl0YdozUtaCdh/+0dY/QaENb0PK/e1bllu6mVu66viws0y8nIdgYMl6Aba7UW+LaL55m4rumN5oXT4apnmy69iTkR90zoI76pyCR7JELfhBVA2CgAaWCGlmv3VlUxYcpx1p/cREM3s71UTn8CR7xnSas7qbjNQQXB0BxXa1IfG9bGrlJVX416HniRaVsNPX92ZtEtig2BPlc2rcNEaknMtIqgrYK4pPDQrobLxjG0xlLPAzmMI8uDJeaYba/RgtGZtRIdS4uPIf0KPQqPYH7lTSaeN9khssAJ3xjintJF80XnXuLItKT8zpwqrh92JKjyQKda6asDqgaFk7IdrpBPx624HRZvmv1d98SRa4r4qaUjKf+cqqo7N/4Z4m7lNyC2AC2itx5wcZUAUpVYPuKOVaexxHqo7NuLA69w/iW/D/7x/EUH9NbnZgdLdBIn1+6ZZz7cT3kx/+G79p69k7IAUyq8YfFOeWweYDiw/XTuH6j+xNuO1DHFj3jiw93+2dWHzXd3/gG8xSvQ4G13ahWWvil8Tfv3DKup9DDeN7t6pfyl7EUnQzmtfPuCbzaaSlK/k2/S+b69iwLvC8AettL3Df8Irxv+RI0LFMJ9Hqs9NCvY0Z1/PTP3JisoLyPdmjWdpjgBkwFUe/Yqa7taL7ybufGONBSgf60cQHvxguxx6N+3gPGlZm28Z7x+uPnW78bb98YbXLN//ObgQDogTWqeN3GSZl8avCZxU3k8PCUJhqf+VIHygagKY3H4zfffQKs/Hh7+E/5awSfcfit8/Vby9em3/8V+nz7VcftUf1xAw3XAU+Piyb/rQBfGN/v9NzAMo+xvYCj/BgbvwrR/kphNAAAAAElFTkSuQmCC';

    var TILE_ROWS = [
        {
            key: 'ua', title: 'andr_t_ua', index: 2, items: [
                { name: 'Київстар ТБ', pf: 'kyivstar', net: '8582' },
                { name: 'MEGOGO', pf: 'megogo', img: LOGO_MEGOGO },
                { name: 'SWEET.TV', pf: 'sweettv', img: LOGO_SWEETTV },
                { name: '1+1', net: '1254|7496' },
                { name: 'СТБ', net: '1206' },
                { name: 'ICTV', net: '1166' },
                { name: 'Новий канал', net: '3510' },
                { name: 'ТЕТ', net: '1326' },
                { name: 'Суспільне', net: '4222' },
                { name: 'Інтер', net: '1635' }
            ]
        },
        {
            key: 'world', title: 'andr_t_world', index: 3, items: [
                { name: 'Netflix', net: '213' },
                { name: 'Disney+', net: '2739' },
                { name: 'HBO', net: '49' },
                { name: 'Max', net: '3186' },
                { name: 'Prime Video', net: '1024' },
                { name: 'Apple TV+', net: '2552' },
                { name: 'Paramount+', net: '4330' },
                { name: 'Hulu', net: '453' },
                { name: 'Peacock', net: '3353' },
                { name: 'Crunchyroll', net: '1112' },
                { name: 'YouTube', net: '247' },
                { name: 'Showtime', net: '67' },
                { name: 'STARZ', net: '318' },
                { name: 'AMC', net: '174' },
                { name: 'FX', net: '88' },
                { name: 'MGM+', net: '6219' },
                { name: 'discovery+', net: '4353' },
                { name: 'Viaplay', net: '2869' },
                { name: 'BBC One', net: '4' },
                { name: 'National Geographic', net: '43' }
            ]
        },
        {
            key: 'kids', title: 'andr_t_kids', index: 4, items: [
                { name: 'Cartoon Network', net: '56' },
                { name: 'Nickelodeon', net: '13' },
                { name: 'Disney Channel', net: '54' }
            ]
        },
        { key: 'mine', title: 'andr_t_mine', index: 5, items: [] },
        {
            key: 'ru', title: 'andr_t_ru', index: 17, items: [
                { name: 'Кинопоиск', net: '3827' },
                { name: 'START', net: '2493' },
                { name: 'Иви', net: '3923' },
                { name: 'Okko', net: '3871' },
                { name: 'Wink', net: '5806' },
                { name: 'Premier', net: '2859' },
                { name: 'more.tv', net: '3882' },
                { name: 'ТНТ', net: '1191' },
                { name: 'СТС', net: '806' }
            ]
        },
        {
            key: 'studios', title: 'andr_t_studios', index: 18, items: [
                { name: 'Marvel Studios', co: '420' },
                { name: 'DC', co: '429|9993|128064' },
                { name: 'Pixar', co: '3' },
                { name: 'Walt Disney Pictures', co: '2' },
                { name: 'DreamWorks Animation', co: '521' },
                { name: 'Illumination', co: '6704' },
                { name: 'Sony Pictures Animation', co: '2251' },
                { name: 'Warner Bros. Pictures', co: '174' },
                { name: 'Universal Pictures', co: '33' },
                { name: 'Lucasfilm', co: '1' },
                { name: 'A24', co: '41077' }
            ]
        }
    ];

    /** Brand background for 16:9 service tiles: [from, to, logo look]. mono = logo drawn white. */
    var BRAND = {
        'Netflix': ['#1f1f1f', '#000', 'own'], 'Disney+': ['#1450c8', '#061848', 'mono'], 'HBO': ['#2a2a2a', '#000', 'mono'], 'Max': ['#0030ff', '#06124a', 'mono'],
        'Prime Video': ['#00a8e1', '#0a3a5e', 'mono'], 'Apple TV+': ['#3a3a3c', '#000', 'mono'], 'Paramount+': ['#0064ff', '#001e5a', 'mono'], 'Hulu': ['#1ce783', '#0a6b3c', 'mono'],
        'Peacock': ['#ffffff', '#dcdce0', 'own'], 'Crunchyroll': ['#f47521', '#a8460c', 'mono'], 'YouTube': ['#ff1a1a', '#8f0000', 'mono'], 'Showtime': ['#c40000', '#4a0000', 'mono'],
        'STARZ': ['#2b2b2b', '#000', 'mono'], 'AMC': ['#333', '#0a0a0a', 'mono'], 'FX': ['#2b2b2b', '#000', 'mono'], 'MGM+': ['#c9a54e', '#5a4518', 'mono'],
        'discovery+': ['#2175d9', '#0a2c63', 'mono'], 'Viaplay': ['#2a1660', '#0b0520', 'mono'], 'BBC One': ['#d40000', '#5c0000', 'mono'], 'National Geographic': ['#ffffff', '#dcdce0', 'own'],
        'Cartoon Network': ['#2b2b2b', '#000', 'mono'], 'Nickelodeon': ['#ff7a00', '#a34700', 'mono'], 'Disney Channel': ['#1a73e8', '#0b2e66', 'mono'],
        'Київстар ТБ': ['#00a3e0', '#0047a0', 'mono'], 'MEGOGO': ['#1c1c1f', '#000', 'own'], 'SWEET.TV': ['#6d28d9', '#2a0d63', 'own'], '1+1': ['#2b2b2b', '#000', 'own'],
        'СТБ': ['#ffffff', '#dcdce0', 'own'], 'ICTV': ['#f59e0b', '#8a4f05', 'mono'], 'Новий канал': ['#ffffff', '#dcdce0', 'own'], 'ТЕТ': ['#f97316', '#8a3a0a', 'mono'],
        'Суспільне': ['#1f1f1f', '#000', 'mono'], 'Інтер': ['#1d4ed8', '#132f7a', 'mono'],
        'Кинопоиск': ['#ff6600', '#8f3900', 'mono'], 'START': ['#2b2b2b', '#000', 'mono'], 'Иви': ['#ea003d', '#6e001d', 'mono'], 'Okko': ['#5b21b6', '#1e0a4a', 'mono'],
        'Wink': ['#ff4f12', '#7a2508', 'mono'], 'Premier': ['#2b2b2b', '#000', 'mono'], 'more.tv': ['#2b2b2b', '#000', 'mono'], 'ТНТ': ['#2b2b2b', '#000', 'mono'], 'СТС': ['#f43f5e', '#7a1027', 'mono']
    };

    var Tiles = {
        /** A 16:9 tile in the service's colours, like an app on a smart TV home screen. */
        app: function (t) {
            var b = BRAND[t.name] || ['#2b2b2b', '#000', 'mono'];
            var rgb = t.color && hexRgb(t.color);
            if (rgb) b = ['rgb(' + rgb.join(',') + ')', mix(rgb, [0, 0, 0], 0.65), b[2]];
            if (t.mine_logo) b = [b[0], b[1], 'own'];
            var el = $('<div class="andr-svc selector"><div class="andr-svc__in"><div class="andr-svc__name"></div></div><div class="andr-svc__label"></div></div>');
            el.find('.andr-svc__in').css('background-image', 'linear-gradient(135deg, ' + b[0] + ', ' + b[1] + ')');
            el.find('.andr-svc__label').text(t.label || t.name);
            var name = el.find('.andr-svc__name').text(t.name);
            var put = function (url) {
                var img = $('<img class="andr-svc__logo" alt="">').attr('src', url);
                img.on('load', function () { name.replaceWith(img); el.addClass('andr-svc--' + b[2]); });
            };
            if (t.img) put(t.img); else Tiles.logo(t, put);
            return el;
        },

        /** Page with every service as 16:9 tiles, grouped. */
        page: function () {
            Lampa.Activity.push({ url: '', title: tr('andr_services'), component: 'andr_services', page: 1 });
        },

        component: function (object) {
            return new Page(object, {
                create: function (ready) {
                    var self = this;
                    self.body.append($('<div class="andr-picker__head"><div class="andr-picker__label"></div></div>').find('.andr-picker__label').text(tr('andr_services')).end());
                    TILE_ROWS.forEach(function (g) {
                        if (g.key === 'studios' || !Mine.groupOn(g.key)) return;
                        var items = Mine.items(g);
                        if (!items.length) return;
                        self.body.append($('<div class="andr-svc-group"></div>').text(tr(g.title)));
                        var grid = $('<div class="andr-svc-grid"></div>');
                        items.forEach(function (t) { grid.append(onEnter(Tiles.app(t), function () { Tiles.open(t); })); });
                        self.body.append(grid);
                    });
                    self.refresh(self.body.find('.selector')[0]);
                    ready();
                }
            });
        },

        /** TMDB logo of a network / company (cached for a month); done(url) only when it exists. */
        logo: function (t, done) {
            var id = String(t.net || t.co || '').split('|')[0];
            if (!id) return;
            Lampa.Api.sources.tmdb.get((t.net ? 'network/' : 'company/') + id, {}, function (json) {
                if (json && json.logo_path && !/\.svg$/i.test(json.logo_path)) done(Lampa.TMDB.image('t/p/w300' + json.logo_path));
            }, function () { }, { life: 1000 * 60 * 60 * 24 * 30 });
        },

        tile: function (t) {
            var el = $('<div class="andr-tile selector"><div class="andr-tile__in"><div class="andr-tile__name"></div></div><div class="andr-tile__label"></div></div>');
            el.find('.andr-tile__label').text(t.label || t.name);
            var name = el.find('.andr-tile__name').text(t.word || t.name);
            if (t.word) el.addClass('andr-tile--word').find('.andr-tile__in').css('--andr-tile-c', t.color || '#fff');
            if (t.img) {
                name.replaceWith($('<img class="andr-tile__logo" alt="">').attr('src', t.img));
                el.addClass('andr-tile--logo andr-tile--plain andr-tile--own');
            } else if (!t.word) Tiles.logo(t, function (url) {
                Tiles.inspect(url, function (look, img) {
                    $(img).addClass('andr-tile__logo');
                    name.replaceWith(img);
                    el.addClass('andr-tile--logo andr-tile--' + look);
                });
            });
            return el;
        },

        /**
         * Picks how a logo is shown on the dark tile by reading its pixels:
         * grey/black logos are inverted to light, colourful dark ones get a white plate,
         * the rest keep their own colours. Falls back to a plate when pixels can't be read.
         */
        inspect: function (url, done) {
            var img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = function () {
                var look = 'plate';
                try {
                    var w = 48, h = Math.max(8, Math.round(48 * img.naturalHeight / img.naturalWidth));
                    var c = document.createElement('canvas');
                    c.width = w; c.height = h;
                    var x = c.getContext('2d');
                    x.drawImage(img, 0, 0, w, h);
                    var d = x.getImageData(0, 0, w, h).data, n = 0, lum = 0, sat = 0;
                    for (var k = 0; k < d.length; k += 4) {
                        if (d[k + 3] < 40) continue;
                        n++;
                        lum += (0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]) / 255;
                        sat += (Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2])) / 255;
                    }
                    if (n) {
                        lum /= n; sat /= n;
                        if (sat < 0.3) look = lum < 0.6 ? 'mono' : 'plain';
                        else look = lum < 0.36 ? 'plate' : 'plain';
                    }
                } catch (e) { look = 'plate'; }
                done(look, img);
            };
            img.onerror = function () {
                // the image may sit in the cache without CORS headers: show it as is, on a plate
                var plain = new Image();
                plain.onload = function () { done('plate', plain); };
                plain.src = url;
            };
            // own URL variant so a cached copy without CORS headers can't block reading the pixels
            img.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'andr=1';
        },

        open: function (t) {
            Lampa.Activity.push({ url: '', title: t.name, component: 'andr_showcase', section: 'tile', tile: t, source: 'tmdb', page: 1 });
        },

        /** Rows of the service / studio page. */
        parts: function (t) {
            var today = dateShift(0);
            var rows = [];
            if (t.pf) {
                var pf = PLATFORMS.filter(function (p) { return p.key === t.pf; })[0];
                if (pf) rows.push(function (call) {
                    Platforms.site(pf, function (res) {
                        if (!res) return call();
                        res.results.forEach(function (c) { c.source = 'tmdb'; });
                        call({ title: tr('andr_t_site') + ' ' + pf.site + ' · ' + (res.date || SITE_DATE), results: res.results });
                    });
                });
            }
            if (t.net) {
                var n = 'discover/tv?with_networks=' + t.net + '&without_genres=10762';
                rows.push(tmdbRow(tr(t.pf ? 'andr_t_originals' : 'andr_t_pop_tv'), n + '&sort_by=popularity.desc'));
                rows.push(tmdbRow(tr('andr_t_new_tv'), n + '&sort_by=first_air_date.desc&first_air_date.lte=' + today + '&vote_count.gte=2'));
                rows.push(tmdbRow(tr('andr_t_best_tv'), n + '&sort_by=vote_average.desc&vote_count.gte=30'));
            }
            if (t.co) {
                var m = 'discover/movie?with_companies=' + t.co;
                rows.push(tmdbRow(tr('andr_t_pop_movies'), m + '&sort_by=popularity.desc'));
                rows.push(tmdbRow(tr('andr_t_new_movies'), m + '&sort_by=primary_release_date.desc&primary_release_date.lte=' + today + '&vote_count.gte=5'));
                rows.push(tmdbRow(tr('andr_t_best_movies'), m + '&sort_by=vote_average.desc&vote_count.gte=300'));
                rows.push(tmdbRow(tr('andr_t_studio_tv'), 'discover/tv?with_companies=' + t.co + '&sort_by=popularity.desc'));
            }
            if (t.pf && !t.net) {
                rows.push(tmdbRow(tr('andr_r_ua_movies'), COLLECTIONS[0].url()));
                rows.push(tmdbRow(tr('andr_r_ua_tv'), COLLECTIONS[1].url()));
            }
            return rows;
        },

        row: function (group) {
            return function (call) {
                var items = Mine.groupOn(group.key) ? Mine.items(group) : [];
                if (!items.length) return call();
                call(customRowData({
                    title: tr(group.title),
                    className: group.key === 'studios' ? 'andr-row--tiles' : 'andr-row--tiles andr-row--svc',
                    onMore: group.key === 'studios' ? null : Tiles.page,
                    build: function (row) {
                        items.forEach(function (t) { row.add(group.key === 'studios' ? Tiles.tile(t) : Tiles.app(t), function () { Tiles.open(t); }); });
                    }
                }));
            };
        }
    };

    /* =====================================================================
       Home screen clean-up and the side menu lock
       ===================================================================== */

    /** Rows of other modules that ANDRPROD keeps off the home screen. */
    var HIDDEN_ROWS = ['shots_main'];

    function hideForeignRows() {
        var original = Lampa.ContentRows && Lampa.ContentRows.call;
        if (!original) return;
        Lampa.ContentRows.call = function (screen, params, calls) {
            var result = original.apply(this, arguments);
            if (Theme.enabled() && screen === 'main' && calls && calls.length) {
                for (var i = calls.length - 1; i >= 0; i--) {
                    if (calls[i] && HIDDEN_ROWS.indexOf(calls[i].row_name) >= 0) calls.splice(i, 1);
                }
                for (var j = 0; j < calls.length; j++) {
                    if (typeof calls[j] === 'function' && !calls[j].andr_wrapped) calls[j] = wrapCall(calls[j]);
                    else if (calls[j] && typeof calls[j] === 'object') widenRow(calls[j]);
                }
            }
            return result;
        };
    }

    function wrapCall(fn) {
        var wrapped = function (call) {
            return fn(function (json) {
                try { widenRow(json); } catch (e) { }
                call(json);
            });
        };
        wrapped.andr_wrapped = true;
        for (var k in fn) if (fn.hasOwnProperty(k)) wrapped[k] = fn[k];
        return wrapped;
    }

    /** The Lampa side menu is not used: every way into it leads to the top navigation instead. */
    function lockMenu() {
        var ctrl = Lampa.Controller;
        var toggle = ctrl.toggle;
        ctrl.toggle = function (name) {
            if (name === 'menu' && Theme.enabled() && Cfg.get().nav_pos !== 'side') {
                if (Lampa.Menu && Lampa.Menu.close) try { Lampa.Menu.close(); } catch (e) { }
                return toggle.call(ctrl, 'head');
            }
            return toggle.apply(ctrl, arguments);
        };
        if (Lampa.Menu && Lampa.Menu.toggle) {
            var menuToggle = Lampa.Menu.toggle;
            Lampa.Menu.toggle = function () { if (!Theme.enabled() || Cfg.get().nav_pos === 'side') return menuToggle.apply(this, arguments); };
        }
    }

    /* =====================================================================
       Line decorations: brand badges, "see all", hover info on cards
       ===================================================================== */

    function decorateLines() {
        Lampa.Listener.follow('line', function (e) {
            if (!Theme.enabled() || !e || !e.line) return;
            var html = $(e.line.render ? e.line.render(true) : []);
            var data = e.data || {};

            if (e.type === 'create') {
                if (data.andr_brand) {
                    var pf = PLATFORMS.filter(function (p) { return p.key === data.andr_brand; })[0] || (data.andr_brand === 'imdb' ? { title: 'IMDb', color: '#f5c518', text: '#000' } : null);
                    var title = html.find('.items-line__title');
                    if (pf && title.length && !title.find('.andr-brand').length) {
                        // brand pill + short caption instead of repeating the service name
                        if (pf.group) title.text(tr('andr_popular_now'));
                        title.prepend(Platforms.brand(pf));
                        html.addClass('andr-line--brand');
                    }
                    if (data.andr_badge) title.append('<span class="andr-row__badge">' + esc(data.andr_badge) + '</span>');
                    // section header above the first service of each group
                    var first = pf && pf.group && PLATFORMS.filter(function (p) { return p.group === pf.group; })[0];
                    if (first && first.key === pf.key && !html.find('.andr-group').length) {
                        html.prepend('<div class="andr-group"><span>' + esc(tr('andr_pf_' + pf.group)) + '</span></div>');
                    }
                }
            }

            if (e.type === 'visible') {
                html.find('.items-line__more').text(tr('andr_see_all'));
            }

            if (e.type === 'append' && e.items && e.items.length) {
                var item = e.items[e.items.length - 1];
                var cd = item && item.data;
                var el = item && item.render ? $(item.render(true)) : null;
                if (!cd || !el || !el.hasClass('card')) return;
                if (!el.data('andr-focus')) {
                    el.data('andr-focus', 1);
                    el.on('hover:focus hover:hover', function () { focusCard(el, cd); });
                }
                if (el.hasClass('card--wide')) return decorateWideCard(el, cd);
                decoratePosterCard(el, cd);
                if (el.find('.andr-card-info').length) return;
                var g = genres(cd);
                if (!g) return;
                el.find('.card__view').append('<div class="andr-card-info"><div class="andr-card-info__genre">' + esc(g) + '</div></div>');
            }
        });
    }

    /* =====================================================================
       "What to watch?" — a mood picker that finds a well-rated film
       ===================================================================== */

    var Tonight = {
        MOODS: [
            { id: 'laugh', genres: '35' },
            { id: 'scary', genres: '27|53' },
            { id: 'love', genres: '10749' },
            { id: 'adventure', genres: '12|14|878' },
            { id: 'action', genres: '28' },
            { id: 'think', genres: '18|9648|36' },
            { id: 'family', genres: '10751|16' },
            { id: 'any', genres: '' }
        ],
        mood: 'any',
        seen: [],

        find: function (mood, done) {
            var page = 1 + Math.floor(Math.random() * 8);
            var url = 'discover/movie?sort_by=popularity.desc&vote_average.gte=7&vote_count.gte=400&without_genres=99,10770&page=' + page +
                (mood.genres ? '&with_genres=' + encodeURIComponent(mood.genres) : '');
            Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                var list = (json && json.results || []).filter(function (m) { return m.poster_path && m.overview && Tonight.seen.indexOf(m.id) < 0; });
                if (!list.length && page > 1) {
                    return Lampa.Api.sources.tmdb.get(url.replace(/page=\d+/, 'page=1'), {}, function (j2) {
                        var l2 = (j2 && j2.results || []).filter(function (m) { return m.poster_path && Tonight.seen.indexOf(m.id) < 0; });
                        done(l2[Math.floor(Math.random() * l2.length)] || null);
                    }, function () { done(null); });
                }
                done(list[Math.floor(Math.random() * list.length)] || null);
            }, function () { done(null); }, { life: 60 * 6 });
        },

        draw: function (main, page) {
            var p = panel(tr('andr_tonight'), tr('andr_tonight_text'));
            var chips = $('<div class="andr-buttons andr-moods"></div>');
            var result = $('<div class="andr-pick"></div>');
            p.append(chips, result);
            main.append(p);

            var roll = function (focusResult) {
                var mood = Tonight.MOODS.filter(function (m) { return m.id === Tonight.mood; })[0] || Tonight.MOODS[7];
                result.html('<div class="andr-pick__loading">' + I.dice + '</div>');
                Tonight.find(mood, function (m) {
                    result.empty();
                    if (!m) {
                        result.append($('<div class="andr-empty"></div>').text(tr('andr_tonight_none')));
                        return page.refresh();
                    }
                    Tonight.seen.push(m.id);
                    if (Tonight.seen.length > 60) Tonight.seen.shift();
                    m.source = 'tmdb';

                    var year = String(m.release_date || '').slice(0, 4);
                    var vote = Math.round((m.vote_average || 0) * 10) / 10;
                    var card = $('<div class="andr-pick__card">' +
                        '<div class="andr-pick__poster"><img alt=""></div>' +
                        '<div class="andr-pick__info">' +
                        '<div class="andr-pick__label"></div>' +
                        '<div class="andr-pick__title"></div>' +
                        '<div class="andr-pick__meta"><span class="andr-rate andr-rate--tmdb ' + voteClass(vote) + '">TMDB ' + vote + '</span>' + (year ? '<span class="andr-tag">' + esc(year) + '</span>' : '') + '</div>' +
                        '<div class="andr-pick__descr"></div>' +
                        '<div class="andr-buttons"></div>' +
                        '</div></div>');
                    card.find('img').attr('src', poster(m));
                    card.find('.andr-pick__label').text(tr('andr_tonight_pick'));
                    card.find('.andr-pick__title').text(m.title || m.name || '');
                    card.find('.andr-pick__descr').text(m.overview || '');
                    card.find('.andr-buttons').append(
                        btn(tr('andr_tonight_open'), 'play', function () { openCard(m); }, true),
                        btn(tr('andr_tonight_more'), 'dice', function () { roll(true); })
                    );
                    result.append(card);
                    page.refresh(focusResult ? card.find('.selector')[0] : null);
                });
            };

            Tonight.MOODS.forEach(function (m) {
                var b = btn(tr('andr_mood_' + m.id), m.id === 'any' ? 'dice' : '', function () {
                    Tonight.mood = m.id;
                    chips.find('.andr-btn').removeClass('is-active');
                    b.addClass('is-active');
                    roll(true);
                });
                if (m.id === Tonight.mood) b.addClass('is-active');
                chips.append(b);
            });

            roll(false);
        }
    };

    /* =====================================================================
       Trailer behind the film page (optional, off by default).
       A muted YouTube embed fades in over the backdrop only once it really
       plays; if YouTube is blocked or there is no trailer the backdrop stays.
       ===================================================================== */

    var Trailer = {
        el: null,
        timer: 0,
        watch: 0,
        activity: null,
        seq: 0,

        pick: function (list) {
            list = (list || []).filter(function (v) { return v && v.site === 'YouTube' && v.key; });
            var lang = String(Lampa.Storage.get('language', 'ru'));
            var rank = function (v) {
                var r = 0;
                if (v.type === 'Trailer') r += 4; else if (v.type === 'Teaser') r += 2;
                if (v.iso_639_1 === lang) r += 3; else if (v.iso_639_1 === 'en') r += 1;
                if (v.official) r += 1;
                return r;
            };
            list.sort(function (a, b) { return rank(b) - rank(a); });
            return list[0] && (list[0].type === 'Trailer' || list[0].type === 'Teaser') ? list[0].key : '';
        },

        videos: function (movie, data, done) {
            var have = data && data.videos && data.videos.results;
            var key = Trailer.pick(have);
            if (key) return done(key);
            var type = movie.name || movie.original_name ? 'tv' : 'movie';
            if (!movie.id || (movie.source && movie.source !== 'tmdb')) return done('');
            Lampa.Api.sources.tmdb.get(type + '/' + movie.id + '/videos?include_video_language=' + Lampa.Storage.get('language', 'ru') + ',en,null', {}, function (json) {
                done(Trailer.pick(json && json.results));
            }, function () { done(''); });
        },

        start: function (e) {
            var c = Cfg.get();
            if (!c.trailer || c.safe || Theme.lite() || e.type !== 'complite' || !Theme.enabled()) return;
            var movie = e.data && e.data.movie;
            var activity = e.object && e.object.activity;
            if (!movie || !activity) return;

            Trailer.stop();
            var seq = ++Trailer.seq;
            Trailer.activity = activity;

            Trailer.videos(movie, e.data, function (key) {
                if (!key || seq !== Trailer.seq || !Trailer.here()) return;
                Trailer.timer = setTimeout(function () {
                    if (seq !== Trailer.seq || !Trailer.here()) return;
                    Trailer.play(key, c.trailer_sound);
                }, Math.max(0, c.trailer_delay) * 1000);
            });
        },

        here: function () {
            var a = Lampa.Activity.active();
            if (!a || a.activity !== Trailer.activity) return false;
            if (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()) return false;
            return true;
        },

        touch: function () {
            try { if (Lampa.Platform.screen('mobile') || Lampa.Platform.screen('touch')) return true; } catch (e) { }
            return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
        },

        /** Trailer in YouTube itself: the Lampa app hands it to the YouTube app, a browser opens a tab. */
        external: function (key) {
            try { if (Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openYoutube) return Lampa.Android.openYoutube(key); } catch (e) { }
            window.open('https://www.youtube.com/watch?v=' + key, '_blank');
        },

        /**
         * Phones and tablets refuse to start a video by themselves: a button over the page starts it with a
         * tap (a tap lets the page play video). If YouTube refuses to play inside the app, it opens YouTube.
         */
        offer: function (key, sound, external) {
            if (!Trailer.here()) return;
            if (Trailer.tap) Trailer.tap.remove();
            var b = $('<div class="andr-trailer-tap">' + I.play + '<span></span></div>');
            b.find('span').text(tr('andr_trailer_tap'));
            b.on('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                b.remove();
                Trailer.tap = null;
                var f = Trailer.el && Trailer.el.find('iframe');
                if (external || !f || !f.length) return Trailer.external(key);
                Trailer.tapped = Date.now();
                f.attr('src', Trailer.src(key, sound));
            });
            $('body').append(b);
            Trailer.tap = b;
        },

        src: function (key, sound) {
            var origin = location.protocol.indexOf('http') === 0 ? '&origin=' + encodeURIComponent(location.protocol + '//' + location.host) : '';
            return 'https://www.youtube.com/embed/' + key + '?autoplay=1&mute=' + (sound ? 0 : 1) +
                '&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&loop=1&playlist=' + key +
                '&enablejsapi=1' + origin;
        },

        play: function (key, sound) {
            var src = Trailer.src(key, sound);
            var touch = Trailer.touch();
            Trailer.tapped = 0;
            var box = $('<div class="andr-trailer"><iframe frameborder="0" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe><div class="andr-trailer__shade"></div></div>');
            var frame = box.find('iframe');
            $('body').append(box);
            Trailer.el = box;

            var listen = function () {
                try { frame[0].contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'andr', channel: 'widget' }), '*'); } catch (err) { }
            };
            frame.on('load', function () { listen(); setTimeout(listen, 800); });
            frame.attr('src', src);

            Trailer.onMessage = function (ev) {
                if (!Trailer.el || !/youtube/.test(String(ev.origin || ''))) return;
                var d;
                try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (err) { return; }
                if (!d) return;
                var state = d.info && d.info.playerState;
                if (d.event === 'onError' || (d.event === 'infoDelivery' && d.info && d.info.videoData && d.info.videoData.errorCode)) {
                    if (!touch) return Trailer.stop();
                    return Trailer.offer(key, sound, true);
                }
                if (state === 1 && !box.hasClass('playing')) {
                    box.addClass('playing');
                    if (Trailer.tap) { Trailer.tap.remove(); Trailer.tap = null; }
                    $('body').addClass('andr--trailer');
                    Trailer.cover();
                    // other plugins may draw their cover later: look again
                    setTimeout(function () { if (Trailer.el) Trailer.cover(); }, 1500);
                    setTimeout(function () { if (Trailer.el) Trailer.cover(); }, 4000);
                    Trailer.idle();
                }
            };
            window.addEventListener('message', Trailer.onMessage);

            // nothing played in time (blocked YouTube, autoplay refused): keep the backdrop
            var started = Date.now(), tick = 0;
            Trailer.watch = setInterval(function () {
                if (!Trailer.here()) return Trailer.stop();
                var idleFor = Date.now() - started;
                if (touch && !box.hasClass('playing')) {
                    // autoplay refused: let a tap start it; if even the tap doesn't help, offer YouTube
                    if (!Trailer.tap && !Trailer.tapped && idleFor > 3500) Trailer.offer(key, sound, false);
                    if (Trailer.tapped && Date.now() - Trailer.tapped > 12000 && !Trailer.tap) Trailer.offer(key, sound, true);
                    return;
                }
                if (!box.hasClass('playing') && idleFor > 15000) return Trailer.stop();
                // keep catching covers that other plugins add later
                if (box.hasClass('playing') && ++tick % 4 === 0) Trailer.cover();
            }, 700);
        },

        /**
         * Clears everything that would cover the trailer: pictures (Lampa's backdrop, posters added by
         * other interface plugins, even fixed layers outside the page), picture backgrounds incl. ::before /
         * ::after, and page-sized dark layers. Buttons and text stay; only their backgrounds go.
         */
        cover: function () {
            var W = window.innerWidth, H = window.innerHeight;
            var box = Trailer.el && Trailer.el[0];
            var keep = '.head, .andr-bg, .andr-stage, .andr-trailer, .selectbox, .settings, .modal, .noty, .player, .notice';
            var solid = function (c) {
                var m = String(c || '').match(/rgba?\(([^)]+)\)/);
                if (!m) return false;
                var p = m[1].split(',');
                return p.length < 4 || parseFloat(p[3]) > 0.3;
            };
            $('body *').each(function () {
                var el = this;
                if (/^(SCRIPT|STYLE|IFRAME|svg|path)$/i.test(el.tagName) || el === box) return;
                var w = el.offsetWidth, h = el.offsetHeight;
                if (w < W * 0.45 || h < H * 0.35) return;
                if ($(el).closest(keep).length) return;
                var tag = el.tagName;
                if (tag === 'IMG' || tag === 'VIDEO' || tag === 'CANVAS' || tag === 'PICTURE') return $(el).addClass('andr-trailer-hide');
                var cs = window.getComputedStyle(el);
                var bgi = String(cs.backgroundImage || '');
                var huge = w >= W * 0.8 && h >= H * 0.5;
                if (bgi.indexOf('url(') >= 0 || (huge && (bgi.indexOf('gradient') >= 0 || solid(cs.backgroundColor)))) $(el).addClass('andr-trailer-nobg');
                ['::before', '::after'].forEach(function (p) {
                    var ps = window.getComputedStyle(el, p);
                    var pi = String(ps && ps.backgroundImage || '');
                    if (pi.indexOf('url(') >= 0 || (huge && (pi.indexOf('gradient') >= 0 || solid(ps.backgroundColor)))) $(el).addClass('andr-trailer-nopseudo');
                });
            });
        },

        /** No key or touch for a while: hide the page and show the trailer full screen; any input brings it back. */
        idle: function () {
            var wait = Math.max(0, Cfg.get().trailer_idle) * 1000;
            if (!wait) return;
            var arm = function () {
                clearTimeout(Trailer.idleTimer);
                Trailer.idleTimer = setTimeout(function () { if (Trailer.el && Trailer.here()) $('body').addClass('andr--trailer-full'); }, wait);
            };
            Trailer.wake = function (e) {
                if ($('body').hasClass('andr--trailer-full')) {
                    $('body').removeClass('andr--trailer-full');
                    // the first key only brings the page back
                    if (e && e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); }
                }
                arm();
            };
            window.addEventListener('keydown', Trailer.wake, true);
            window.addEventListener('mousemove', Trailer.wake, true);
            window.addEventListener('touchstart', Trailer.wake, true);
            window.addEventListener('wheel', Trailer.wake, true);
            arm();
        },

        stop: function () {
            Trailer.seq++;
            clearTimeout(Trailer.idleTimer);
            if (Trailer.wake) {
                window.removeEventListener('keydown', Trailer.wake, true);
                window.removeEventListener('mousemove', Trailer.wake, true);
                window.removeEventListener('touchstart', Trailer.wake, true);
                window.removeEventListener('wheel', Trailer.wake, true);
                Trailer.wake = null;
            }
            $('.andr-trailer-hide, .andr-trailer-nobg, .andr-trailer-nopseudo').removeClass('andr-trailer-hide andr-trailer-nobg andr-trailer-nopseudo');
            $('body').removeClass('andr--trailer-full');
            clearTimeout(Trailer.timer);
            clearInterval(Trailer.watch);
            if (Trailer.onMessage) window.removeEventListener('message', Trailer.onMessage);
            Trailer.onMessage = null;
            $('body').removeClass('andr--trailer');
            if (Trailer.tap) { Trailer.tap.remove(); Trailer.tap = null; }
            Trailer.tapped = 0;
            if (Trailer.el) {
                var el = Trailer.el;
                Trailer.el = null;
                el.find('iframe').attr('src', 'about:blank');
                el.remove();
            }
        }
    };

    /* =====================================================================
       Film / series page: cinematic layout with the title logo and ratings
       ===================================================================== */

    var FullPage = {
        /** The buttons (Watch, sources, plugins) must always be on screen: shrink the top part step by step until they fit. */
        fit: function (root, tries) {
            var btns = root.find('.full-start-new__buttons')[0];
            if (!btns || !root.closest('body').length) return;
            // while the page is still sliding / fading in, positions are wrong: wait for it to settle
            var moving = false;
            for (var el = root[0]; el && el !== document.body; el = el.parentNode) {
                var cs = window.getComputedStyle(el);
                if ((cs.transform && cs.transform !== 'none') || parseFloat(cs.opacity) < 1) { moving = true; break; }
            }
            if (moving || !btns.getBoundingClientRect().height) {
                tries = (tries || 0) + 1;
                if (tries < 40) setTimeout(function () { FullPage.fit(root, tries); }, 250);
                return;
            }
            // measured again a few times while the page settles; the last measure wins
            var room = function () {
                var r = btns.getBoundingClientRect();
                return !r.height || r.bottom <= window.innerHeight - 16;
            };
            root.removeClass('andr-full--tight andr-full--tighter andr-full--tightest');
            if (room()) return;
            root.addClass('andr-full--tight');
            if (room()) return;
            root.addClass('andr-full--tighter');
            if (room()) return;
            root.addClass('andr-full--tightest');
        },

        init: function () {
            Lampa.Listener.follow('full', function (e) {
                if (e.type !== 'complite' || !Theme.enabled()) return;
                try { FullPage.decorate(e); } catch (err) { console.log('ANDRPROD', 'full', err); }
                try { Trailer.start(e); } catch (err) { console.log('ANDRPROD', 'trailer', err); }
            });
        },

        decorate: function (e) {
            var render = $(e.object && e.object.activity ? e.object.activity.render() : []);
            var movie = e.data && e.data.movie;
            var root = render.find('.full-start-new');
            if (!movie || !root.length || root.hasClass('andr-full')) return;
            root.addClass('andr-full');

            // some layouts (mobile) render no backdrop of their own: add the film still behind the page
            if (!render.find('.full-start__background').length) {
                var still = backdrop(movie, 'w1280');
                if (still) {
                    var bg = $('<div class="andr-full__bg"></div>');
                    root.prepend(bg);
                    var pic = new Image();
                    pic.onload = function () { bg.css('background-image', 'url("' + still + '")').addClass('loaded'); };
                    pic.src = still;
                }
            }

            // the official logo instead of the text title
            var title = root.find('.full-start-new__title');
            if (Cfg.get().full_logo) titleLogo(movie, 'w500', function (url) {
                var img = $('<img class="andr-full__logo" alt="">');
                img.on('load', function () { title.addClass('andr-full__title--logo').empty().append(img); FullPage.fit(root); });
                img.attr('src', url);
            });

            // ratings: colour the stock TMDB badge, fill IMDb / KP when known
            var line = root.find('.full-start-new__rate-line');
            line.find('.rate--tmdb').addClass(voteClass(movie.vote_average));
            var quality = movie.release_quality || movie.quality;
            if (quality && !line.find('.andr-full__q').length) line.prepend('<div class="andr-full__q">' + esc(quality) + '</div>');
            Ratings.get(movie, function (r) {
                if (r.imdb) line.find('.rate--imdb').removeClass('hide').addClass(voteClass(r.imdb)).children().first().text(r.imdb);
                if (r.kp) line.find('.rate--kp').removeClass('hide').addClass(voteClass(r.kp)).children().first().text(r.kp);
            });

            // a short synopsis right under the title, like a streaming service
            var already = movie.overview && root.text().indexOf(String(movie.overview).slice(0, 60)) >= 0;
            if (movie.overview && !already && !root.find('.andr-full__descr').length) {
                $('<div class="andr-full__descr"></div>').text(movie.overview).insertAfter(root.find('.full-start-new__details'));
            }

            // ratings, reactions and plugin buttons arrive later: check again
            [300, 2000, 5000].forEach(function (t) { setTimeout(function () { FullPage.fit(root); }, t); });
            root.on('hover:focus', '.full-start__button', function () {
                var b = root.find('.full-start-new__buttons')[0];
                if (b && b.getBoundingClientRect().bottom > window.innerHeight - 16) FullPage.fit(root);
            });
        }
    };

    /* =====================================================================
       Lampa settings section
       ===================================================================== */

    var Settings = {
        open: function () { openSettings('andrprod'); },

        restart: function () {
            try { Lampa.Noty.show(tr('andr_s_restart')); } catch (e) { }
            setTimeout(function () { window.location.reload(); }, 700);
        },

        init: function (off) {
            var api = Lampa.SettingsApi;
            if (!api) return;

            api.addComponent({ component: 'andrprod', name: 'ANDRPROD', icon: I.logo });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_enabled', type: 'trigger', 'default': true },
                field: { name: tr('andr_s_enable'), description: 'ANDRPROD v' + VERSION + ' · ' + tr('andr_s_enable_text') },
                // restart instead of tearing the interface down live: nothing half-built can stay on screen
                onChange: function () { Settings.restart(); }
            });
            if (off) return;

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_perf', type: 'select', values: { auto: tr('andr_perf_auto'), beauty: tr('andr_perf_beauty'), fast: tr('andr_perf_fast'), turbo: tr('andr_perf_turbo') }, 'default': 'auto' },
                field: { name: tr('andr_perf'), description: tr('andr_perf_text') },
                onChange: function (v) { Perf.set(typeof v === 'string' ? v : Perf.mode()); Theme.apply(); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_profile', type: 'button' },
                field: { name: tr('andr_s_open_profile') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('profile'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_custom', type: 'button' },
                field: { name: tr('andr_s_open_custom') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('customize'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_icons', type: 'button' },
                field: { name: tr('andr_cz_icons'), description: tr('andr_s_icons_text') },
                onChange: function () { Lampa.Controller.toggle('content'); Customize.tab = 'icons'; ProfilePage.open('customize'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_tonight', type: 'button' },
                field: { name: tr('andr_tonight') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('tonight'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_plugins', type: 'button' },
                field: { name: tr('andr_s_plugins') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('plugins'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_region', type: 'select', values: { UA: 'Україна (UA)', US: 'USA (US)', PL: 'Polska (PL)', DE: 'Deutschland (DE)', KZ: 'Қазақстан (KZ)', RU: 'Россия (RU)', GB: 'United Kingdom (GB)' }, 'default': 'UA' },
                field: { name: tr('andr_s_region') },
                onChange: function () { sset('andrprod_provider_region', {}); }
            });

        }
    };

    /* =====================================================================
       Boot
       ===================================================================== */

    function start() {
        Boot.finish();
        addLang();
        // interface off: stock Lampa only, plus the switch to turn it back on
        if (!Theme.enabled()) {
            Settings.init(true);
            return;
        }
        Theme.init();
        Stage.init();
        Head.build();
        registerRows();
        hideForeignRows();
        lockMenu();
        decorateLines();
        FullPage.init();
        Settings.init();
        PluginManager.warn();

        Lampa.Component.add('andr_showcase', Showcase.component);
        Lampa.Component.add('andr_picker', Picker.component);
        Lampa.Component.add('andr_services', Tiles.component);
        Lampa.Component.add('andr_profile', ProfilePage.component);
        Lampa.Component.add('andr_twitch', TwitchPage.component);

        Lampa.Listener.follow('activity', function (e) {
            if (e.type === 'start') {
                Preview.stop();
                Head.active(e.object);
                if (Layout.changed && e.component === 'main') {
                    Layout.changed = false;
                    setTimeout(function () { Lampa.Activity.refresh && Lampa.Activity.refresh(); }, 50);
                }
            }
        });

        try { if (Lampa.Player && Lampa.Player.listener) Lampa.Player.listener.follow('start', function () { Preview.stop(); }); } catch (e) { }
        var active = Lampa.Activity.active();
        if (active) Head.active(active);

        // Per-profile appearance: re-apply when the CUB profile changes.
        Lampa.Listener.follow('profile', function () { Theme.apply(); Head.updateAvatar(); });
        if (Lampa.Storage.listener) Lampa.Storage.listener.follow('change', function (e) {
            if (e.name === 'account') { Theme.apply(); Head.updateAvatar(); }
            if (e.name === 'andrprod_enabled' && !Theme.enabled()) Settings.restart();
        });

        window.ANDRPROD = {
            version: VERSION,
            config: Cfg,
            profile: Profile,
            platforms: PLATFORMS,
            openProfile: ProfilePage.open,
            openCustomize: Customize.open,
            openTwitch: Twitch.openPage,
            openShowcase: Showcase.open,
            /** Lets other plugins register their own platform source: fn(done) → done({results}) */
            registerPlatform: function (pf, loader) {
                PLATFORMS.push(pf);
                Lampa.ContentRows.add({
                    name: 'andr_pf_' + pf.key, title: tr('andr_popular_on') + ' ' + pf.title, index: 6 + PLATFORMS.length, screen: ['main'],
                    call: function () {
                        return function (call) {
                            loader(function (res) {
                                if (res && res.results && res.results.length) call({ title: tr('andr_popular_on') + ' ' + pf.title, results: res.results, andr_brand: pf.key });
                                else call(Platforms.statusRow(pf, tr('andr_pf_nodata_title'), tr('andr_pf_nodata_text')));
                            });
                        };
                    }
                });
            }
        };
    }

    Boot.run();

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
/*!
 * ANDRPROD — premium interface plugin for Lampa
 * Version: 1.1.8
 *
 * Install: Lampa → Settings → Extensions → Add plugin → URL of andrprod.js
 *
 * The plugin only uses public Lampa APIs (Lampa.ContentRows, Lampa.Maker,
 * Lampa.Router, Lampa.Favorite, Lampa.Timeline, Lampa.Account, Lampa.Api …)
 * and never replaces playback, search, bookmarks or history.
 * Written in ES5 so it also runs on old TV browsers.
 */
(function () {
    'use strict';

    if (window.andrprod_ready) return;
    window.andrprod_ready = true;

    // Version: raised with every build (1.0.1, 1.0.2, 1.0.3 ...) and shown next to the logo,
    // so it is easy to see which file is installed.
    var VERSION = '1.1.8';
    // Where this file was loaded from: lets the plugin manager find (and protect) ANDRPROD in the list.
    var SELF_SRC = (function () {
        try { return String((document.currentScript && document.currentScript.src) || ''); } catch (e) { return ''; }
    })();

    /**
     * Built-in keys. Users can't change them: there are no fields for keys or sources in the settings.
     * Fill them in before `node build.js` if you want IMDb/KP ratings from these services or the Twitch page.
     *  omdb  — omdbapi.com key (IMDb rating; without it imdbapi.dev is used when reachable)
     *  kp    — kinopoiskapiunofficial.tech key (Kinopoisk + IMDb ratings)
     *  twitch_client_id + twitch_token — Twitch Helix (the "Streams" menu item appears only when both are set)
     *  lists_url — site-lists.json published by tools/update-lists.js (daily GitHub Action); it keeps the
     *              Київстар ТБ / MEGOGO / SWEET.TV "popular" rows fresh. Empty: the lists built into this file are used.
     */
    var BUILTIN = { omdb: '', kp: '', twitch_client_id: '', twitch_token: '', lists_url: '' };
    var CSS = ":root{\n--andr-accent: #8b5cf6;\n--andr-accent-rgb: 139, 92, 246;\n--andr-accent-2: #c084fc;\n--andr-radius: 1.2em;\n--andr-glow: 0.6;\n--andr-panel: 0.7;\n--andr-poster: 1;\n--andr-gap: 1;\n--andr-speed: 1;\n--andr-bg: #0a0812;\n--andr-surface-rgb: 24, 20, 34;\n--andr-text: #ffffff;\n--andr-text-2: rgba(232, 226, 245, 0.68);\n--andr-line: rgba(255, 255, 255, 0.08);\n--andr-chip: rgba(255, 255, 255, 0.04);\n}\nbody.andr--light{\n--andr-bg: #f3f1f8;\n--andr-surface-rgb: 255, 255, 255;\n--andr-text: #17121f;\n--andr-text-2: rgba(40, 30, 60, 0.62);\n--andr-line: rgba(20, 10, 40, 0.10);\n--andr-chip: rgba(20, 10, 40, 0.04);\n}\nbody:not(.andr) .andr-logo,\nbody:not(.andr) .andr-nav,\nbody:not(.andr) .andr-avatar,\nbody:not(.andr) .andr-card-info,\nbody:not(.andr) .andr-bg{ display: none !important; }\nbody.andr{\nbackground: var(--andr-bg);\ncolor: var(--andr-text);\n}\nbody.andr .andr-bg{\nposition: fixed;\nleft: 0; top: 0; right: 0; bottom: 0;\npointer-events: none;\nz-index: 0;\nbackground-color: var(--andr-bg);\nbackground-size: cover;\nbackground-position: center;\n}\nbody.andr .andr-bg::after{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: radial-gradient(ellipse at 70% -10%, rgba(var(--andr-accent-rgb), 0.22), transparent 55%),\nlinear-gradient(180deg, rgba(0,0,0,0) 40%, var(--andr-bg) 100%);\n}\nbody.andr--light .andr-bg::after{\nbackground: radial-gradient(ellipse at 70% -10%, rgba(var(--andr-accent-rgb), 0.18), transparent 55%);\n}\nbody.andr .wrap{ position: relative; z-index: 2; }\nbody.andr .background{ display: none !important; }\nbody.andr--bg-space .andr-bg{\nbackground-image:\nradial-gradient(1px 1px at 12% 22%, rgba(255,255,255,0.9), transparent 60%),\nradial-gradient(1px 1px at 72% 12%, rgba(255,255,255,0.8), transparent 60%),\nradial-gradient(1.5px 1.5px at 40% 70%, rgba(255,255,255,0.7), transparent 60%),\nradial-gradient(1px 1px at 88% 64%, rgba(255,255,255,0.8), transparent 60%),\nradial-gradient(1px 1px at 22% 86%, rgba(255,255,255,0.6), transparent 60%),\nradial-gradient(1px 1px at 58% 38%, rgba(255,255,255,0.7), transparent 60%),\nradial-gradient(ellipse at 80% 20%, rgba(var(--andr-accent-rgb), 0.35), transparent 50%),\nradial-gradient(ellipse at 15% 80%, rgba(40, 90, 200, 0.28), transparent 55%),\nlinear-gradient(160deg, #05040b, #0d0920 60%, #05040b);\nbackground-size: 220px 220px, 300px 300px, 260px 260px, 340px 340px, 280px 280px, 200px 200px, cover, cover, cover;\n}\nbody.andr--bg-mountains .andr-bg{\nbackground-image:\nlinear-gradient(180deg, rgba(0,0,0,0) 55%, var(--andr-bg) 100%),\nurl(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='none'><path d='M0 620 L220 430 L380 560 L560 360 L760 560 L940 410 L1140 590 L1320 440 L1600 600 L1600 900 L0 900Z' fill='%23161226'/><path d='M0 720 L180 600 L360 700 L600 540 L820 700 L1060 580 L1260 720 L1440 620 L1600 700 L1600 900 L0 900Z' fill='%230e0b19'/></svg>\"),\nradial-gradient(ellipse at 60% 10%, rgba(var(--andr-accent-rgb), 0.45), transparent 60%),\nlinear-gradient(180deg, #1a1030, #0a0812 70%);\nbackground-size: cover, 100% 100%, cover, cover;\nbackground-repeat: no-repeat;\n}\nbody.andr--bg-cinema .andr-bg{\nbackground-image:\nradial-gradient(ellipse at 50% 120%, rgba(255, 140, 50, 0.25), transparent 55%),\nradial-gradient(ellipse at 50% -20%, rgba(var(--andr-accent-rgb), 0.35), transparent 55%),\nrepeating-linear-gradient(90deg, rgba(255,255,255,0.015) 0 2px, transparent 2px 6px),\nlinear-gradient(180deg, #0b0812, #120c1c 50%, #07050c);\n}\nbody.andr--bg-abstract .andr-bg{\nbackground-image:\nradial-gradient(circle at 20% 30%, rgba(var(--andr-accent-rgb), 0.45), transparent 35%),\nradial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.30), transparent 35%),\nradial-gradient(circle at 70% 80%, rgba(34, 211, 238, 0.22), transparent 35%),\nradial-gradient(circle at 30% 85%, rgba(249, 115, 22, 0.18), transparent 35%),\nlinear-gradient(135deg, #0a0812, #120b22);\n}\nbody.andr--bg-custom .andr-bg{ background-image: var(--andr-bg-image); }\nbody.andr--bg-custom .andr-bg::after{\nbackground: linear-gradient(180deg, rgba(10,8,18,0.55), var(--andr-bg) 95%);\n}\n@keyframes andr-logo-in{\n0%   { opacity: 0; transform: translateX(-0.8em) skewX(-12deg); filter: blur(6px); }\n100% { opacity: 1; transform: none; filter: blur(0); }\n}\n@keyframes andr-fade-up{\n0%   { opacity: 0; transform: translateY(1em); }\n100% { opacity: 1; transform: translateY(0); }\n}\n@keyframes andr-live{\n0%   { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }\n70%  { box-shadow: 0 0 0 0.5em rgba(239, 68, 68, 0); }\n100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }\n}\n@keyframes andr-shine{\n0%   { background-position: -200% 0; }\n100% { background-position: 200% 0; }\n}\nbody.andr--noanim *,\nbody.andr--noanim *::before,\nbody.andr--noanim *::after{\nanimation: none !important;\ntransition: none !important;\n}\nbody.andr .head{\nbackground: linear-gradient(180deg, rgba(var(--andr-surface-rgb), calc(var(--andr-panel) * 0.9)), rgba(var(--andr-surface-rgb), calc(var(--andr-panel) * 0.55)));\nborder-bottom: 1px solid var(--andr-line);\n-webkit-backdrop-filter: blur(1.4em);\nbackdrop-filter: blur(1.4em);\n}\nbody.andr .head__body{\nfont-size: 0.84em;\npadding-top: calc(0.55em * var(--andr-gap));\npadding-bottom: calc(0.55em * var(--andr-gap));\n}\nbody.andr .head__logo-icon{ display: none; }\nbody.andr .head__title{ display: none; }\nbody.andr .head__time{ display: none; }\nbody.andr .head__markers{ margin-left: 0.6em; }\nbody.andr .head .open--profile,\nbody.andr .head .open--friends{ display: none !important; }\nbody.andr .andr-logo{\ndisplay: flex;\nalign-items: center;\nflex-shrink: 0;\nmargin-right: 1.4em;\ncursor: pointer;\n}\nbody.andr .andr-logo__mark{\nwidth: 2.1em;\nheight: 2.1em;\nmargin-right: 0.55em;\nflex-shrink: 0;\nfilter: drop-shadow(0 0 calc(0.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9));\n}\nbody.andr .andr-logo--custom .andr-logo__mark,\nbody.andr .andr-logo--custom .andr-logo__text{ display: none; }\nbody.andr .andr-logo__img{\nheight: 2.2em;\nmax-width: 12em;\nobject-fit: contain;\n}\nbody.andr .andr-logo__text{\nfont-size: 1.75em;\nfont-weight: 800;\nfont-style: italic;\nletter-spacing: 0.08em;\nline-height: 1;\nbackground: linear-gradient(90deg, #fff 0%, #fff 35%, var(--andr-accent-2) 50%, #fff 65%, #fff 100%);\nbackground-size: 200% 100%;\n-webkit-background-clip: text;\nbackground-clip: text;\ncolor: transparent;\nanimation: andr-logo-in calc(1.1s * var(--andr-speed)) cubic-bezier(.2,.8,.2,1) both,\nandr-shine calc(6s * var(--andr-speed)) linear calc(1.2s * var(--andr-speed)) infinite;\n}\nbody.andr--light .andr-logo__text{\nbackground-image: linear-gradient(90deg, #17121f 0%, #17121f 35%, var(--andr-accent) 50%, #17121f 65%, #17121f 100%);\n}\nbody.andr .andr-logo__beta{\nmargin-left: 0.5em;\nfont-size: 0.72em;\npadding: 0.15em 0.5em;\nborder-radius: 0.5em;\nbackground: rgba(var(--andr-accent-rgb), 0.25);\ncolor: var(--andr-accent-2);\nborder: 1px solid rgba(var(--andr-accent-rgb), 0.45);\nalign-self: flex-start;\n}\nbody.andr .andr-nav{\ndisplay: flex;\nalign-items: center;\nmargin-right: auto;\npadding: 0.3em;\nborder-radius: 1.2em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\nmin-width: 0;\noverflow: hidden;\n}\nbody.andr .andr-nav__item{\ndisplay: flex;\nalign-items: center;\npadding: 0.55em 0.9em;\nborder-radius: 0.9em;\ncolor: var(--andr-text);\nwhite-space: nowrap;\nfont-size: 1em;\ncursor: pointer;\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed)), transform calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-nav__item svg{\nwidth: 1.25em;\nheight: 1.25em;\nmargin-right: 0.5em;\nflex-shrink: 0;\n}\nbody.andr .andr-nav__item.active{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7), inset 0 0 0 1px rgba(255,255,255,0.25);\n}\nbody.andr .andr-nav__item.focus,\nbody.andr .andr-nav__item.hover{\nbackground: rgba(255,255,255,0.12);\nbox-shadow: inset 0 0 0 2px rgba(var(--andr-accent-rgb), 0.9), 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.5);\n}\nbody.andr--light .andr-nav__item.focus,\nbody.andr--light .andr-nav__item.hover{ background: rgba(var(--andr-accent-rgb), 0.12); }\nbody.andr .andr-nav__item.active.focus{ transform: scale(1.04); }\nbody.andr .head__action{\nborder: 1px solid var(--andr-line);\nbackground: var(--andr-chip);\nmargin-left: 0.7em;\ncolor: var(--andr-text);\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed));\n}\nbody.andr .head__action.focus,\nbody.andr .head__action.hover{\nbackground: var(--andr-accent);\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .head__action.active::after{\nbackground-color: #e879f9;\nborder-color: var(--andr-bg);\n}\nbody.andr .andr-avatar{\nwidth: auto;\npadding: 0.25em 0.6em 0.25em 0.25em;\nborder-radius: 2em;\n}\nbody.andr .andr-avatar__img{\nwidth: 2.25em;\nheight: 2.25em;\nborder-radius: 100%;\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)) center/cover;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nfont-weight: 700;\ncolor: #fff;\nflex-shrink: 0;\noverflow: hidden;\n}\nbody.andr .andr-avatar__img img{ width: 100%; height: 100%; object-fit: cover; }\nbody.andr .andr-avatar__chev{\nwidth: 0.9em;\nheight: 0.9em;\nmargin-left: 0.4em;\nopacity: 0.8;\n}\nbody.andr .wrap__left{\nbackground: rgba(var(--andr-surface-rgb), calc(var(--andr-panel) + 0.15));\n-webkit-backdrop-filter: blur(1.4em);\nbackdrop-filter: blur(1.4em);\nborder-right: 1px solid var(--andr-line);\n}\nbody.andr .menu__item{\nborder-radius: 0.9em;\ntransition: background-color calc(0.2s * var(--andr-speed));\n}\nbody.andr .menu__item.focus,\nbody.andr .menu__item.hover,\nbody.andr .menu__item.traverse{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .menu__item.focus .menu__ico,\nbody.andr .menu__item.hover .menu__ico{ filter: none; }\nbody.andr .items-line{ padding-bottom: calc(2.6em * var(--andr-gap)); }\nbody.andr .items-line__title{\nposition: relative;\npadding-left: 0.75em;\nfont-weight: 600;\ncolor: var(--andr-text);\n}\nbody.andr .items-line__title::before{\ncontent: \"\";\nposition: absolute;\nleft: 0;\ntop: 0.12em;\nbottom: 0.12em;\nwidth: 0.2em;\nborder-radius: 0.2em;\nbackground: linear-gradient(180deg, var(--andr-accent-2), var(--andr-accent));\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .items-line__title .full-person{ margin-left: -0.75em; }\nbody.andr .items-line__title:has(.full-person)::before{ display: none; }\nbody.andr .items-line__more{\nborder-radius: 1em;\nbackground: transparent;\ncolor: var(--andr-text-2);\nborder: 1px solid transparent;\n}\nbody.andr .items-line__more::after{ content: \" \\203A\"; }\nbody.andr .items-line__more.focus,\nbody.andr .items-line__more.hover{\nbackground: var(--andr-accent);\ncolor: #fff;\nbox-shadow: 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7);\n}\nbody.andr .items-line .mapping--line .card:not(.card--collection):not(.card--wide){\nwidth: calc(12.75em * var(--andr-poster));\n}\nbody.andr .card__img,\nbody.andr .card__view{\nborder-radius: var(--andr-radius);\n}\nbody.andr .card__view{\ntransition: transform calc(0.25s * var(--andr-speed)) cubic-bezier(.2,.8,.2,1), box-shadow calc(0.25s * var(--andr-speed));\nbox-shadow: 0 0.6em 1.4em rgba(0,0,0,0.35);\n}\nbody.andr .card__view::before{\ncontent: \"\";\nposition: absolute;\nleft: 0; right: 0; bottom: 0;\nheight: 45%;\nborder-radius: 0 0 var(--andr-radius) var(--andr-radius);\nbackground: linear-gradient(180deg, transparent, rgba(0,0,0,0.75));\nopacity: 0;\ntransition: opacity calc(0.25s * var(--andr-speed));\nz-index: 1;\npointer-events: none;\n}\nbody.andr .card.focus .card__view::before,\nbody.andr .card.hover .card__view::before{ opacity: 1; }\nbody.andr .card.focus .card__view::after,\nbody.andr .card.hover .card__view::after{\nborder-color: var(--andr-accent);\nborder-width: 0.22em;\nborder-radius: calc(var(--andr-radius) + 0.4em);\nbox-shadow: 0 0 calc(1.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.75);\n}\nbody.andr .card.focus .card__view,\nbody.andr .card.hover .card__view{ transform: translateY(-0.25em); }\nbody.andr .card.focus .card__title{ color: var(--andr-accent-2); }\nbody.andr--light .card.focus .card__title{ color: var(--andr-accent); }\nbody.andr .card__title{ color: var(--andr-text); }\nbody.andr .card__age{ color: var(--andr-text-2); }\nbody.andr .card__vote{\nbackground: rgba(10, 8, 18, 0.72);\n-webkit-backdrop-filter: blur(0.5em);\nbackdrop-filter: blur(0.5em);\nborder: 1px solid rgba(255,255,255,0.12);\ncolor: #fff;\nfont-weight: 600;\nz-index: 2;\n}\nbody.andr .card__vote::before{\ncontent: \"\\2605\";\ncolor: #fbbf24;\nmargin-right: 0.25em;\n}\nbody.andr .card__quality{\nbackground: rgba(10, 8, 18, 0.72);\nborder: 1px solid rgba(var(--andr-accent-rgb), 0.8);\ncolor: #fff;\nfont-weight: 700;\nborder-radius: 0.5em;\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\nz-index: 2;\n}\nbody.andr .andr-card-info{\nposition: absolute;\nleft: 0.7em; right: 4.6em; bottom: 0.75em;\nz-index: 2;\nfont-size: 0.85em;\nline-height: 1.3;\ncolor: #fff;\nopacity: 0;\ntransform: translateY(0.5em);\ntransition: opacity calc(0.25s * var(--andr-speed)), transform calc(0.25s * var(--andr-speed));\npointer-events: none;\n}\nbody.andr .andr-card-info__genre{\ncolor: rgba(255,255,255,0.8);\nwhite-space: nowrap;\noverflow: hidden;\ntext-overflow: ellipsis;\n}\nbody.andr .card.focus .andr-card-info,\nbody.andr .card.hover .andr-card-info{ opacity: 1; transform: translateY(0); }\nbody.andr--cards-minimal .items-line .card .card__title,\nbody.andr--cards-minimal .items-line .card .card__age{ display: none; }\nbody.andr--cards-minimal .card__view{ box-shadow: none; }\nbody.andr--cards-minimal .card.focus .card__view::after,\nbody.andr--cards-minimal .card.hover .card__view::after{ box-shadow: none; border-width: 0.15em; }\nbody.andr--cards-classic .card__view::before,\nbody.andr--cards-classic .andr-card-info{ display: none; }\nbody.andr--cards-classic .card.focus .card__view::after,\nbody.andr--cards-classic .card.hover .card__view::after{ border-color: #fff; box-shadow: none; }\nbody.andr--cards-classic .card.focus .card__view{ transform: none; }\nbody.andr .selectbox__content,\nbody.andr .modal__content,\nbody.andr .settings__content,\nbody.andr .settings-input__content{\nbackground-color: rgba(var(--andr-surface-rgb), calc(var(--andr-panel) + 0.25));\n-webkit-backdrop-filter: blur(1.6em);\nbackdrop-filter: blur(1.6em);\nborder: 1px solid var(--andr-line);\n}\nbody.andr .selectbox-item.focus,\nbody.andr .settings-folder.focus,\nbody.andr .settings-param.focus{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)) !important;\ncolor: #fff !important;\n}\nbody.andr .selectbox-item.focus .settings-folder__icon,\nbody.andr .settings-folder.focus .settings-folder__icon,\nbody.andr .selectbox-item.focus .selectbox-item__checkbox{ filter: none !important; }\nbody.andr .full-start__button.focus,\nbody.andr .full-start-new__button.focus,\nbody.andr .simple-button.focus{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7);\n}\nbody.andr--light .settings__content,\nbody.andr--light .selectbox__content,\nbody.andr--light .modal__content{ color: var(--andr-text); }\nbody.andr .andr-btn{\ndisplay: inline-flex;\nalign-items: center;\njustify-content: center;\npadding: 0.75em 1.4em;\nborder-radius: 1em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\ncolor: var(--andr-text);\nfont-size: 1.05em;\nwhite-space: nowrap;\ncursor: pointer;\nmargin-right: 0.9em;\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed)), transform calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-btn svg{ width: 1.3em; height: 1.3em; margin-right: 0.6em; flex-shrink: 0; }\nbody.andr .andr-btn--icon svg{ margin-right: 0; }\nbody.andr .andr-btn--primary{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\nborder-color: rgba(255,255,255,0.2);\ncolor: #fff;\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\nmin-width: 9em;\n}\nbody.andr .andr-btn.focus,\nbody.andr .andr-btn.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\ntransform: scale(1.04);\nbox-shadow: 0 0 0 2px rgba(255,255,255,0.85), 0 0 calc(1.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.85);\n}\nbody.andr .andr-btn.is-active{\nborder-color: rgba(var(--andr-accent-rgb), 0.9);\nbackground: rgba(var(--andr-accent-rgb), 0.22);\n}\nbody.andr .andr-hero{\nposition: relative;\nmargin: 0 1.5em calc(1.6em * var(--andr-gap));\nheight: 29em;\nborder-radius: calc(var(--andr-radius) + 0.6em);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), 0.6);\nborder: 1px solid var(--andr-line);\nanimation: andr-fade-up calc(0.6s * var(--andr-speed)) ease both;\n}\nbody.andr .andr-hero__bg{\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground-size: cover;\nbackground-position: center top;\nopacity: 0;\ntransform: scale(1.04);\ntransition: opacity calc(0.8s * var(--andr-speed)) ease, transform calc(6s * var(--andr-speed)) ease;\n}\nbody.andr .andr-hero__bg.loaded{ opacity: 1; transform: scale(1); }\nbody.andr .andr-hero::after{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: linear-gradient(90deg, rgba(10,8,18,0.96) 0%, rgba(10,8,18,0.82) 30%, rgba(10,8,18,0.15) 62%, rgba(10,8,18,0) 100%),\nlinear-gradient(0deg, rgba(10,8,18,0.85) 0%, rgba(10,8,18,0) 40%);\npointer-events: none;\n}\nbody.andr .andr-hero__body{\nposition: absolute;\nleft: 3.4em;\ntop: 2.4em;\nbottom: 2.2em;\nwidth: 46%;\nz-index: 2;\ndisplay: flex;\nflex-direction: column;\njustify-content: center;\ncolor: #fff;\n}\nbody.andr .andr-hero__logo{\nmax-width: 85%;\nmax-height: 6.5em;\nobject-fit: contain;\nobject-position: left center;\nmargin-bottom: 1em;\nfilter: drop-shadow(0 0.2em 1em rgba(0,0,0,0.6));\nalign-self: flex-start;\n}\nbody.andr .andr-hero__title{\nfont-size: 3.1em;\nfont-weight: 800;\nline-height: 1.05;\nmargin-bottom: 0.35em;\nletter-spacing: 0.01em;\ntext-shadow: 0 0.1em 0.6em rgba(0,0,0,0.5);\n}\nbody.andr .andr-hero__meta{\ndisplay: flex;\nflex-wrap: wrap;\nalign-items: center;\nmargin-bottom: 1.1em;\n}\nbody.andr .andr-tag{\ndisplay: inline-flex;\nalign-items: center;\npadding: 0.3em 0.65em;\nmargin: 0 0.5em 0.5em 0;\nborder-radius: 0.55em;\nborder: 1px solid rgba(255,255,255,0.16);\nbackground: rgba(255,255,255,0.06);\nfont-size: 0.95em;\nwhite-space: nowrap;\n}\nbody.andr .andr-tag--accent{\nborder-color: var(--andr-accent);\ncolor: #fff;\nbackground: rgba(var(--andr-accent-rgb), 0.25);\nfont-weight: 700;\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-tag--star::before{ content: \"\\2605\"; color: #fbbf24; margin-right: 0.35em; }\nbody.andr .andr-tag__tmdb{\nbackground: #01b4e4;\ncolor: #04141c;\nfont-weight: 800;\nfont-size: 0.75em;\npadding: 0.05em 0.35em;\nborder-radius: 0.25em;\nmargin-right: 0.45em;\n}\nbody.andr .andr-hero__descr{\nfont-size: 1.15em;\nline-height: 1.45;\ncolor: rgba(255,255,255,0.86);\nmargin-bottom: 1.4em;\ndisplay: -webkit-box;\n-webkit-line-clamp: 3;\n-webkit-box-orient: vertical;\noverflow: hidden;\n}\nbody.andr .andr-hero__buttons{ display: flex; flex-wrap: wrap; }\nbody.andr .andr-hero__arrow{\nposition: absolute;\ntop: 50%;\nz-index: 3;\nwidth: 3em;\nheight: 3em;\nmargin-top: -1.5em;\nborder-radius: 100%;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\ncolor: #fff;\nbackground: rgba(10,8,18,0.35);\nborder: 1px solid rgba(255,255,255,0.12);\ncursor: pointer;\n}\nbody.andr .andr-hero__arrow svg{ width: 1.3em; height: 1.3em; }\nbody.andr .andr-hero__arrow--prev{ left: 0.6em; }\nbody.andr .andr-hero__arrow--next{ right: 0.6em; }\nbody.andr .andr-hero__arrow.focus,\nbody.andr .andr-hero__arrow.hover{\nbackground: var(--andr-accent);\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-hero__dots{\nposition: absolute;\nleft: 50%;\nbottom: 1.1em;\ntransform: translateX(-50%);\ndisplay: flex;\nz-index: 3;\n}\nbody.andr .andr-hero__dot{\nwidth: 0.55em;\nheight: 0.55em;\nborder-radius: 1em;\nmargin: 0 0.25em;\nbackground: rgba(255,255,255,0.35);\ncursor: pointer;\ntransition: width calc(0.3s * var(--andr-speed)), background-color calc(0.3s * var(--andr-speed));\n}\nbody.andr .andr-hero__dot.active{\nwidth: 1.6em;\nbackground: var(--andr-accent-2);\nbox-shadow: 0 0 calc(0.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-hero--loading .andr-hero__body{ opacity: 0; }\nbody.andr .andr-chips{ padding: 0 1.5em calc(1.8em * var(--andr-gap)); }\nbody.andr .andr-chips .scroll__body{ display: flex; }\nbody.andr .andr-chip{\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nflex-shrink: 0;\nmin-width: 11.5em;\npadding: 0.9em 1.4em;\nmargin-right: 0.9em;\nborder-radius: 1.1em;\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\ncolor: var(--andr-text);\nfont-size: 1.1em;\nwhite-space: nowrap;\ncursor: pointer;\ntransition: background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed)), transform calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-chip svg{ width: 1.35em; height: 1.35em; margin-right: 0.65em; flex-shrink: 0; }\nbody.andr .andr-chip.active{\nbackground: linear-gradient(135deg, rgba(var(--andr-accent-rgb), 0.75), rgba(var(--andr-accent-rgb), 0.45));\nborder-color: var(--andr-accent-2);\ncolor: #fff;\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-chip.focus,\nbody.andr .andr-chip.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\ntransform: translateY(-0.15em);\nbox-shadow: 0 0 0 2px rgba(255,255,255,0.8), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-row{ padding-bottom: calc(2.6em * var(--andr-gap)); }\nbody.andr .andr-row .scroll__body{ display: flex; padding: 0.6em 0; }\nbody.andr .andr-row__head{\ndisplay: flex;\nalign-items: center;\npadding: 0 1.5em;\nmargin-bottom: 1.1em;\n}\nbody.andr .andr-row__title{\nfont-size: 1.6em;\nfont-weight: 600;\ndisplay: flex;\nalign-items: center;\nmargin-right: auto;\n}\nbody.andr .andr-row__badge{\ndisplay: inline-flex;\nalign-items: center;\nfont-size: 0.6em;\nmargin-left: 0.8em;\npadding: 0.25em 0.6em;\nborder-radius: 0.5em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\ncolor: var(--andr-text-2);\nfont-weight: 400;\n}\nbody.andr .andr-brand{\ndisplay: inline-flex;\nalign-items: center;\njustify-content: center;\nheight: 1.7em;\npadding: 0 0.6em;\nmargin-right: 0.6em;\nborder-radius: 0.45em;\nfont-weight: 900;\nfont-size: 0.75em;\nletter-spacing: 0.03em;\ncolor: #fff;\nwhite-space: nowrap;\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(0,0,0,0.35);\n}\nbody.andr .andr-status-card{\nflex-shrink: 0;\nwidth: 30em;\nmin-height: 9em;\npadding: 1.4em 1.6em;\nmargin-right: 1em;\nborder-radius: var(--andr-radius);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px dashed rgba(var(--andr-accent-rgb), 0.55);\ncolor: var(--andr-text);\ncursor: pointer;\n}\nbody.andr .andr-status-card__title{ font-size: 1.25em; font-weight: 600; margin-bottom: 0.5em; }\nbody.andr .andr-status-card__text{ color: var(--andr-text-2); line-height: 1.4; }\nbody.andr .andr-status-card.focus,\nbody.andr .andr-status-card.hover{\nborder-style: solid;\nborder-color: var(--andr-accent);\nbox-shadow: 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .andr-live{\nflex-shrink: 0;\nwidth: 24em;\nmargin-right: 1.1em;\ncursor: pointer;\n}\nbody.andr .andr-live__view{\nposition: relative;\npadding-bottom: 56.25%;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: #1b1528;\ntransition: transform calc(0.25s * var(--andr-speed)), box-shadow calc(0.25s * var(--andr-speed));\n}\nbody.andr .andr-live__view img{\nposition: absolute;\nleft: 0; top: 0;\nwidth: 100%; height: 100%;\nobject-fit: cover;\n}\nbody.andr .andr-live__badge{\nposition: absolute;\nleft: 0.7em; top: 0.7em;\npadding: 0.2em 0.55em;\nborder-radius: 0.4em;\nbackground: #ef4444;\ncolor: #fff;\nfont-weight: 800;\nfont-size: 0.85em;\nletter-spacing: 0.05em;\nanimation: andr-live 2s infinite;\n}\nbody.andr .andr-live__viewers{\nposition: absolute;\nleft: 0.7em; bottom: 0.7em;\npadding: 0.2em 0.55em;\nborder-radius: 0.4em;\nbackground: rgba(0,0,0,0.7);\ncolor: #fff;\nfont-size: 0.85em;\n}\nbody.andr .andr-live__info{ display: flex; margin-top: 0.8em; }\nbody.andr .andr-live__avatar{\nwidth: 2.6em;\nheight: 2.6em;\nborder-radius: 100%;\nmargin-right: 0.7em;\nflex-shrink: 0;\nbackground: #2a2140;\nobject-fit: cover;\nborder: 2px solid #9146ff;\n}\nbody.andr .andr-live__text{ min-width: 0; }\nbody.andr .andr-live__title{ font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\nbody.andr .andr-live__channel,\nbody.andr .andr-live__game{ color: var(--andr-text-2); font-size: 0.9em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\nbody.andr .andr-live.focus .andr-live__view,\nbody.andr .andr-live.hover .andr-live__view{\ntransform: translateY(-0.25em);\nbox-shadow: 0 0 0 0.2em #9146ff, 0 0 calc(1.8em * var(--andr-glow)) rgba(145, 70, 255, 0.75);\n}\nbody.andr .andr-page{\npadding: 1.5em 1.5em 3em;\ncolor: var(--andr-text);\nanimation: andr-fade-up calc(0.4s * var(--andr-speed)) ease both;\n}\nbody.andr .andr-page__layout{ display: flex; align-items: flex-start; }\nbody.andr .andr-side{\nwidth: 17em;\nflex-shrink: 0;\nmargin-right: 1.6em;\npadding: 0.8em;\nborder-radius: calc(var(--andr-radius) + 0.4em);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\n-webkit-backdrop-filter: blur(1.2em);\nbackdrop-filter: blur(1.2em);\n}\nbody.andr .andr-side__item{\ndisplay: flex;\nalign-items: center;\npadding: 0.85em 1em;\nborder-radius: 0.9em;\nfont-size: 1.05em;\nmargin-bottom: 0.2em;\ncursor: pointer;\ncolor: var(--andr-text);\n}\nbody.andr .andr-side__item svg{ width: 1.3em; height: 1.3em; margin-right: 0.8em; flex-shrink: 0; opacity: 0.9; }\nbody.andr .andr-side__count{ margin-left: auto; font-size: 0.85em; color: var(--andr-text-2); }\nbody.andr .andr-side__item.active{\nbackground: rgba(var(--andr-accent-rgb), 0.22);\nbox-shadow: inset 0.2em 0 0 var(--andr-accent);\n}\nbody.andr .andr-side__item.focus,\nbody.andr .andr-side__item.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1.2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .andr-side__item.focus .andr-side__count,\nbody.andr .andr-side__item.hover .andr-side__count{ color: #fff; }\nbody.andr .andr-main{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-panel{\npadding: 1.6em;\nmargin-bottom: 1.4em;\nborder-radius: calc(var(--andr-radius) + 0.4em);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\n}\nbody.andr .andr-panel__title{ font-size: 1.45em; font-weight: 700; margin-bottom: 1em; display: flex; align-items: center; }\nbody.andr .andr-panel__title::before{\ncontent: \"\";\nwidth: 0.2em; height: 1em;\nmargin-right: 0.6em;\nborder-radius: 0.2em;\nbackground: var(--andr-accent);\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-panel__text{ color: var(--andr-text-2); line-height: 1.5; margin-bottom: 1em; }\nbody.andr .andr-profile-head{\ndisplay: flex;\nalign-items: center;\npadding: 2em;\nmargin-bottom: 1.4em;\nborder-radius: calc(var(--andr-radius) + 0.6em);\nbackground: linear-gradient(120deg, rgba(var(--andr-accent-rgb), 0.35), rgba(var(--andr-surface-rgb), var(--andr-panel)) 55%);\nborder: 1px solid var(--andr-line);\nposition: relative;\noverflow: hidden;\n}\nbody.andr .andr-profile-head__avatar{\nwidth: 9em;\nheight: 9em;\nborder-radius: 100%;\nflex-shrink: 0;\nmargin-right: 2em;\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nfont-size: 1em;\ncolor: #fff;\noverflow: hidden;\nbox-shadow: 0 0 0 0.3em rgba(255,255,255,0.12), 0 0 calc(2.5em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7);\n}\nbody.andr .andr-profile-head__avatar span{ font-size: 3.6em; font-weight: 800; }\nbody.andr .andr-profile-head__avatar img{ width: 100%; height: 100%; object-fit: cover; }\nbody.andr .andr-profile-head__info{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-profile-head__name{ font-size: 2.4em; font-weight: 800; line-height: 1.1; }\nbody.andr .andr-profile-head__nick{ color: var(--andr-text-2); font-size: 1.15em; margin: 0.35em 0 0.7em; }\nbody.andr .andr-profile-head__row{ display: flex; flex-wrap: wrap; align-items: center; margin-bottom: 1em; }\nbody.andr .andr-status{ display: inline-flex; align-items: center; margin-right: 1em; }\nbody.andr .andr-status::before{\ncontent: \"\";\nwidth: 0.65em; height: 0.65em;\nborder-radius: 100%;\nmargin-right: 0.45em;\nbackground: #9ca3af;\n}\nbody.andr .andr-status--online::before{ background: #22c55e; box-shadow: 0 0 0.6em #22c55e; }\nbody.andr .andr-stats{ display: flex; flex-wrap: wrap; margin: 0 -0.5em 1.4em; }\nbody.andr .andr-stat{\nflex: 1 1 10em;\nmargin: 0 0.5em 1em;\npadding: 1.2em 1.4em;\nborder-radius: var(--andr-radius);\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\ncursor: pointer;\n}\nbody.andr .andr-stat__value{ font-size: 2em; font-weight: 800; }\nbody.andr .andr-stat__label{ color: var(--andr-text-2); margin-top: 0.2em; }\nbody.andr .andr-stat.focus,\nbody.andr .andr-stat.hover{\nborder-color: var(--andr-accent);\nbox-shadow: 0 0 calc(1.4em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-grid{ display: flex; flex-wrap: wrap; margin: 0 -0.6em; }\nbody.andr .andr-grid .card{\nwidth: calc(11em * var(--andr-poster));\nmargin: 0 0.6em 1.4em;\n}\nbody.andr .andr-progress{\nposition: absolute;\nleft: 0.6em; right: 0.6em; bottom: 0.6em;\nheight: 0.3em;\nborder-radius: 1em;\nbackground: rgba(255,255,255,0.25);\nz-index: 3;\noverflow: hidden;\n}\nbody.andr .andr-progress > div{\nheight: 100%;\nbackground: linear-gradient(90deg, var(--andr-accent), var(--andr-accent-2));\nbox-shadow: 0 0 0.6em rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-empty{\npadding: 2em;\ntext-align: center;\ncolor: var(--andr-text-2);\nborder-radius: var(--andr-radius);\nborder: 1px dashed var(--andr-line);\nmargin-bottom: 1.4em;\n}\nbody.andr .andr-buttons{ display: flex; flex-wrap: wrap; }\nbody.andr .andr-buttons .andr-btn{ margin-bottom: 0.8em; }\nbody.andr .andr-opt{\ndisplay: flex;\nalign-items: center;\nflex-wrap: wrap;\npadding: 0.9em 0;\nborder-bottom: 1px solid var(--andr-line);\n}\nbody.andr .andr-opt:last-child{ border-bottom: 0; }\nbody.andr .andr-opt__name{ width: 13em; flex-shrink: 0; font-size: 1.05em; }\nbody.andr .andr-opt__values{ display: flex; flex-wrap: wrap; align-items: center; flex-grow: 1; }\nbody.andr .andr-opt__values .andr-btn{ margin: 0.25em 0.6em 0.25em 0; padding: 0.55em 1em; font-size: 0.95em; }\nbody.andr .andr-opt__value{ min-width: 4em; text-align: center; font-weight: 700; margin-right: 0.6em; }\nbody.andr .andr-swatch{\nwidth: 1.1em;\nheight: 1.1em;\nborder-radius: 100%;\nmargin-right: 0.5em;\nflex-shrink: 0;\nbox-shadow: 0 0 0 2px rgba(255,255,255,0.25);\n}\nbody.andr .andr-layout-item{\ndisplay: flex;\nalign-items: center;\npadding: 0.55em 0.8em;\nmargin-bottom: 0.5em;\nborder-radius: 0.9em;\nbackground: var(--andr-chip);\nborder: 1px solid var(--andr-line);\n}\nbody.andr .andr-layout-item--off{ opacity: 0.45; }\nbody.andr .andr-layout-item__name{ flex-grow: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-layout-item .andr-btn{ margin: 0 0 0 0.5em; padding: 0.45em 0.8em; }\nbody.andr .andr-live-grid{ display: flex; flex-wrap: wrap; margin: 0 -0.55em; }\nbody.andr .andr-live-grid .andr-live{ margin: 0 0.55em 1.6em; width: calc(33.33% - 1.1em); }\nbody.andr--density-compact{ --andr-gap: 0.7; }\nbody.andr--density-comfortable{ --andr-gap: 1.3; }\nbody.andr--light .head__action svg,\nbody.andr--light .andr-nav__item svg{ color: var(--andr-text); }\nbody.andr--light .menu__text,\nbody.andr--light .menu__ico{ color: var(--andr-text); }\nbody.andr--light .andr-hero__body{ color: #fff; }\nbody.andr .andr-hero .andr-btn:not(.andr-btn--primary):not(.focus):not(.hover){\ncolor: #fff;\nbackground: rgba(255,255,255,0.08);\nborder-color: rgba(255,255,255,0.16);\n}\nbody.andr--light .andr-bg::after{\nbackground: linear-gradient(180deg, rgba(243,241,248,0.80), rgba(243,241,248,0.93));\n}\nbody.andr--light .items-line__title,\nbody.andr--light .andr-row__title{ color: var(--andr-text); }\nbody.andr--light .card__vote{ color: #fff; }\nbody.andr .head .head__markers,\nbody.andr .head .full--screen{ display: none !important; }\nbody.andr.andr--home .head__backward{ display: none !important; }\nbody.andr:not(.andr--nav-side) .head__menu-icon,\nbody.andr:not(.andr--nav-side) .wrap__left,\nbody.andr:not(.andr--nav-side) .menu{ display: none !important; }\nbody.andr:not(.andr--nav-side) .wrap__content{ margin-left: 0 !important; padding-left: 0 !important; }\nbody.andr .head__action{ border-radius: 100%; }\nbody.andr .head__action.andr-avatar{ border-radius: 2em; }\nbody.andr .andr-logo__mark{ cursor: pointer; }\nbody.andr .andr-hero{\nmargin: 0 0 calc(1.4em * var(--andr-gap));\nheight: 31em;\nborder-radius: 0;\nborder: 0;\nbackground: transparent;\n}\nbody.andr .andr-hero__bg{\nleft: 30%;\nbackground-position: center 20%;\n-webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 38%), linear-gradient(0deg, transparent 0%, #000 32%);\n-webkit-mask-composite: source-in;\nmask-image: linear-gradient(90deg, transparent 0%, #000 38%), linear-gradient(0deg, transparent 0%, #000 32%);\nmask-composite: intersect;\n}\nbody.andr .andr-hero::after{\nbackground: linear-gradient(90deg, rgba(10,8,18,0.45) 0%, rgba(10,8,18,0.25) 35%, rgba(10,8,18,0) 55%);\n}\nbody.andr .andr-hero__body{ left: 5.2em; width: 46%; max-width: 44em; top: 1.5em; bottom: 3.2em; }\nbody.andr .andr-hero__buttons{ flex-wrap: nowrap; }\nbody.andr .andr-hero__logo{ max-height: 7.5em; max-width: 90%; }\nbody.andr .andr-hero__descr{ font-size: 1.1em; color: rgba(255,255,255,0.78); }\nbody.andr .andr-hero__arrow{ width: 3.2em; height: 3.2em; margin-top: -1.6em; background: rgba(var(--andr-surface-rgb), 0.55); }\nbody.andr .andr-hero__arrow--prev{ left: 1.2em; }\nbody.andr .andr-hero__arrow--next{ right: 1.2em; }\nbody.andr .andr-hero__dots{ bottom: 0.8em; }\nbody.andr .andr-tag{ border-radius: 0.5em; background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.14); }\nbody.andr .andr-tag--accent{ background: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)); border-color: transparent; }\nbody.andr .andr-tag--src{ border-color: rgba(1,180,228,0.45); }\nbody.andr .andr-hero__buttons .andr-btn{ padding: 0.85em 1.6em; border-radius: 0.9em; }\nbody.andr .andr-hero__buttons .andr-btn--primary{ min-width: 10.5em; }\nbody.andr .andr-chips{ padding: 0 0 calc(2em * var(--andr-gap)); }\nbody.andr .andr-chips .scroll{ width: 100%; }\nbody.andr .andr-chips .scroll__content{ width: 100% !important; box-sizing: border-box; }\nbody.andr .andr-chips .scroll__body{ width: 100% !important; box-sizing: border-box; }\nbody.andr .andr-chips .andr-chip span{ overflow: hidden; text-overflow: ellipsis; }\nbody.andr .andr-chips .andr-chip{ flex: 1 1 0; min-width: 0; margin-right: 1em; padding: 1em 0.3em; border-radius: 1em; font-size: 0.95em; }\nbody.andr .andr-chips .andr-chip svg{ margin-right: 0.5em; }\nbody.andr .andr-chips .andr-chip:last-child{ margin-right: 0; }\nbody.andr .andr-row__title > span:first-child:not(.andr-brand){ position: relative; padding-left: 0.75em; }\nbody.andr .andr-row__title > span:first-child:not(.andr-brand)::before{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0.12em; bottom: 0.12em;\nwidth: 0.2em;\nborder-radius: 0.2em;\nbackground: linear-gradient(180deg, var(--andr-accent-2), var(--andr-accent));\nbox-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9);\n}\nbody.andr .andr-wide{\nposition: relative;\nflex-shrink: 0;\nwidth: calc((100vw - 3em - 5em) / 6);\nmin-width: 13em;\npadding-bottom: 0;\nheight: calc((100vw - 8em) / 6 * 0.58);\nmin-height: 7.5em;\nmargin-right: 1em;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), 0.9);\nborder: 1px solid var(--andr-line);\ncursor: pointer;\ntransition: transform calc(0.25s * var(--andr-speed)), box-shadow calc(0.25s * var(--andr-speed));\n}\nbody.andr .andr-wide__img{ position: absolute; left: 0; top: 0; right: 0; bottom: 0; background-size: cover; background-position: center; }\nbody.andr .andr-wide__shade{ position: absolute; left: 0; right: 0; bottom: 0; height: 65%; background: linear-gradient(0deg, rgba(8,6,14,0.92), rgba(8,6,14,0)); }\nbody.andr .andr-wide__title{ position: absolute; left: 0.8em; right: 0.8em; bottom: 0.7em; font-weight: 700; font-size: 1.05em; line-height: 1.2; color: #fff; text-shadow: 0 0.1em 0.4em rgba(0,0,0,0.8); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-wide__logo{ position: absolute; left: 0.8em; bottom: 0.7em; max-width: 62%; max-height: 42%; object-fit: contain; object-position: left bottom; filter: drop-shadow(0 0.1em 0.5em rgba(0,0,0,0.8)); }\nbody.andr .andr-wide__q{ position: absolute; top: 0.55em; right: 0.55em; padding: 0.15em 0.5em; border-radius: 0.4em; font-size: 0.8em; font-weight: 800; color: #fff; background: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2)); box-shadow: 0 0 calc(0.8em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.7); }\nbody.andr .andr-wide__vote{ position: absolute; right: 0.6em; bottom: 0.6em; font-size: 0.85em; font-weight: 700; color: #fff; padding: 0.1em 0.45em; border-radius: 0.4em; background: rgba(0,0,0,0.55); }\nbody.andr .andr-wide__vote::before{ content: \"\\2605\"; color: #fbbf24; margin-right: 0.25em; }\nbody.andr .andr-wide.focus,\nbody.andr .andr-wide.hover{\ntransform: translateY(-0.2em) scale(1.03);\nborder-color: var(--andr-accent-2);\nbox-shadow: 0 0 0 2px var(--andr-accent-2), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-cont{\nposition: relative;\nflex-shrink: 0;\nwidth: calc((100vw - 3em - 2em) / 3);\nmin-width: 19em;\nheight: 7.6em;\nmargin-right: 1em;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), 0.95);\nborder: 1px solid var(--andr-line);\ncursor: pointer;\ntransition: transform calc(0.25s * var(--andr-speed)), box-shadow calc(0.25s * var(--andr-speed));\n}\nbody.andr .andr-cont__img{\nposition: absolute; top: 0; right: 0; bottom: 0; width: 58%;\nbackground-size: cover; background-position: center;\n}\nbody.andr .andr-cont__img::after{\ncontent: \"\"; position: absolute; left: 0; top: 0; right: 0; bottom: 0;\nbackground: linear-gradient(90deg, rgba(var(--andr-surface-rgb), 1) 0%, rgba(var(--andr-surface-rgb), 0.55) 45%, rgba(var(--andr-surface-rgb), 0.05) 100%);\n}\nbody.andr .andr-cont__body{ position: absolute; left: 1em; top: 0; bottom: 0.6em; right: 1em; display: flex; align-items: center; z-index: 1; }\nbody.andr .andr-cont__play{\nwidth: 3em; height: 3em; flex-shrink: 0; margin-right: 0.9em; border-radius: 100%;\ndisplay: flex; align-items: center; justify-content: center; color: #fff;\nbackground: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.25);\n}\nbody.andr .andr-cont__play svg{ width: 1.1em; height: 1.1em; margin-left: 0.15em; }\nbody.andr .andr-cont__text{ min-width: 0; }\nbody.andr .andr-cont__title{ font-size: 1.15em; font-weight: 700; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-cont__sub{ margin-top: 0.3em; color: var(--andr-text-2); font-size: 0.95em; }\nbody.andr .andr-cont__time{ position: absolute; right: 0.9em; bottom: 0.85em; z-index: 1; font-size: 0.85em; color: rgba(255,255,255,0.85); }\nbody.andr .andr-cont__bar{ position: absolute; left: 0; right: 0; bottom: 0; height: 0.3em; background: rgba(255,255,255,0.12); z-index: 1; }\nbody.andr .andr-cont__bar div{ height: 100%; background: linear-gradient(90deg, var(--andr-accent), var(--andr-accent-2)); box-shadow: 0 0 calc(0.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9); }\nbody.andr .andr-cont.focus,\nbody.andr .andr-cont.hover{\ntransform: translateY(-0.2em);\nborder-color: var(--andr-accent-2);\nbox-shadow: 0 0 0 2px var(--andr-accent-2), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.8);\n}\nbody.andr .andr-cont.focus .andr-cont__play,\nbody.andr .andr-cont.hover .andr-cont__play{ background: var(--andr-accent); border-color: transparent; box-shadow: 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.9); }\nbody.andr .andr-group{\ndisplay: flex;\nalign-items: center;\npadding: 0.4em 1.5em 1.4em;\nfont-size: 0.95em;\nfont-weight: 700;\nletter-spacing: 0.14em;\ntext-transform: uppercase;\ncolor: var(--andr-text-2);\n}\nbody.andr .andr-group span{ flex-shrink: 0; margin-right: 1em; }\nbody.andr .andr-group::after{\ncontent: \"\";\nflex: 1 1 auto;\nheight: 1px;\nbackground: linear-gradient(90deg, rgba(var(--andr-accent-rgb), 0.6), rgba(var(--andr-accent-rgb), 0));\n}\nbody.andr .andr-line--brand .items-line__title{ padding-left: 0; display: flex; align-items: center; }\nbody.andr .andr-line--brand .items-line__title::before{ display: none; }\nbody.andr .andr-brand{\nheight: 2em;\npadding: 0 0.85em;\nmargin-right: 0.75em;\nborder-radius: 0.6em;\nfont-size: 0.8em;\nbox-shadow: 0 0.3em 1em rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.18);\n}\nbody.andr .andr-row__badge{\nfont-size: 0.55em;\npadding: 0.3em 0.75em;\nborder-radius: 2em;\nbackground: rgba(var(--andr-accent-rgb), 0.12);\nborder-color: rgba(var(--andr-accent-rgb), 0.35);\ncolor: var(--andr-text-2);\nletter-spacing: 0.02em;\n}\nbody.andr .card__title{\nfont-weight: 600;\ndisplay: -webkit-box;\n-webkit-line-clamp: 1;\n-webkit-box-orient: vertical;\noverflow: hidden;\n}\nbody.andr .card__age{ font-size: 0.9em; opacity: 0.85; }\nbody.andr .card__img{ background-color: rgba(var(--andr-surface-rgb), 0.9); }\nbody.andr .card__view{ box-shadow: 0 0.8em 1.8em rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.06); }\nbody.andr .card__vote{ border-radius: 0.55em; padding: 0.2em 0.45em; font-size: 0.95em; }\nbody.andr .card__type{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nfont-weight: 700;\nborder-radius: 0.45em;\nbox-shadow: 0 0 calc(0.7em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .card.focus .card__view,\nbody.andr .card.hover .card__view{ transform: translateY(-0.3em) scale(1.02); }\nbody.andr .items-line__head{ margin-bottom: 0.4em; }\nbody.andr .items-line__title{ font-size: 1.55em; letter-spacing: 0.01em; }\nbody.andr .items-line__more{ font-size: 0.95em; padding: 0.4em 0.9em; }\nbody:not(.andr) .andr-stage{ display: none !important; }\nbody.andr .andr-stage{\nposition: fixed;\nleft: 0; top: 0; right: 0; bottom: 0;\nz-index: 1;\npointer-events: none;\nopacity: 0;\ntransition: opacity calc(0.6s * var(--andr-speed)) ease;\n}\nbody.andr.andr--home .andr-stage{ opacity: 1; }\nbody.andr .andr-stage__img{\nposition: absolute;\ntop: 0; right: 0;\nwidth: 78%;\nheight: 88%;\nbackground-size: cover;\nbackground-position: center 20%;\nopacity: 0;\ntransition: opacity calc(0.9s * var(--andr-speed)) ease;\n-webkit-mask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.65) 30%, #000 60%), linear-gradient(0deg, transparent 0%, #000 45%);\n-webkit-mask-composite: source-in;\nmask-image: linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.65) 30%, #000 60%), linear-gradient(0deg, transparent 0%, #000 45%);\nmask-composite: intersect;\n}\nbody.andr .andr-stage__img.visible{ opacity: 0.38; }\nbody.andr .andr-stage__shade{\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: radial-gradient(ellipse at 20% 100%, rgba(var(--andr-accent-rgb), 0.18), transparent 55%),\nlinear-gradient(180deg, rgba(10,8,18,0.35) 0%, rgba(10,8,18,0) 30%, rgba(10,8,18,0.55) 100%);\n}\nbody.andr--light .andr-stage{ display: none; }\nbody.andr .wrap{ position: relative; z-index: 2; }\nbody.andr .andr-chips .scroll__content,\nbody.andr .andr-chips .scroll__body{ width: auto !important; }\nbody.andr .andr-chips .andr-chip{\nflex: 0 0 auto;\nmin-width: 0;\nmargin-right: 0.7em;\npadding: 0.62em 1.25em;\nborder-radius: 2em;\nfont-size: 0.95em;\nfont-weight: 500;\nbackground: rgba(255,255,255,0.06);\nborder: 1px solid rgba(255,255,255,0.1);\n-webkit-backdrop-filter: blur(1em);\nbackdrop-filter: blur(1em);\n}\nbody.andr .andr-chips .andr-chip svg{ width: 1.15em; height: 1.15em; margin-right: 0.5em; opacity: 0.85; }\nbody.andr .andr-chips .andr-chip.active{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\nborder-color: transparent;\nbox-shadow: 0 0.4em 1.4em rgba(var(--andr-accent-rgb), 0.45);\n}\nbody.andr .andr-chips .andr-chip.focus,\nbody.andr .andr-chips .andr-chip.hover{ transform: scale(1.06); }\nbody.andr .items-line .card--wide{\nwidth: calc((100vw - 3em - 4em) / 5);\nmin-width: 15em;\nmargin-right: 1em;\n}\nbody.andr .card--wide .card__view{ padding-bottom: 56.25%; border-radius: calc(var(--andr-radius) + 2px); overflow: visible; }\nbody.andr .card--wide .card__img{ border-radius: calc(var(--andr-radius) + 2px); }\nbody.andr .card--wide .card__view::before{\nopacity: 1;\nheight: 70%;\nbackground: linear-gradient(0deg, rgba(6,5,12,0.92) 0%, rgba(6,5,12,0.45) 45%, rgba(6,5,12,0) 100%);\nborder-radius: 0 0 calc(var(--andr-radius) + 2px) calc(var(--andr-radius) + 2px);\n}\nbody.andr .card--wide .card__promo{\nposition: absolute;\nleft: 0.9em; right: 0.9em; bottom: 0.8em;\npadding: 0;\nbackground: none;\nz-index: 2;\n}\nbody.andr .card--wide .card__promo-text{ display: none; }\nbody.andr .card--wide .card__promo-title{\nfont-size: 1.15em;\nfont-weight: 700;\nline-height: 1.2;\ncolor: #fff;\ntext-shadow: 0 0.1em 0.5em rgba(0,0,0,0.8);\ndisplay: -webkit-box;\n-webkit-line-clamp: 2;\n-webkit-box-orient: vertical;\noverflow: hidden;\n}\nbody.andr .card--wide.andr-has-logo .card__promo{ display: none; }\nbody.andr .andr-card-logo{\nposition: absolute;\nleft: 0.9em; bottom: 0.8em;\nmax-width: 58%;\nmax-height: 40%;\nobject-fit: contain;\nobject-position: left bottom;\nz-index: 2;\nfilter: drop-shadow(0 0.15em 0.6em rgba(0,0,0,0.85));\n}\nbody.andr .card--wide .card__vote{ display: none; }\nbody.andr .card--wide .card__type{ top: 0.7em; left: auto; right: 0.7em; z-index: 3; }\nbody.andr .card--wide.focus .card__view,\nbody.andr .card--wide.hover .card__view{ transform: scale(1.05); }\nbody.andr .card--wide.focus,\nbody.andr .card--wide.hover{ z-index: 2; }\nbody.andr .andr-card-rates{\nposition: absolute;\nleft: 0.7em; top: 0.7em;\nz-index: 3;\ndisplay: flex;\nflex-wrap: wrap;\n}\nbody.andr .andr-rate{\ndisplay: inline-flex;\nalign-items: center;\nmargin: 0 0.35em 0.35em 0;\npadding: 0.18em 0.45em 0.18em 0.2em;\nborder-radius: 0.45em;\nfont-size: 0.8em;\nfont-weight: 700;\ncolor: #fff;\nbackground: rgba(8,6,14,0.72);\n-webkit-backdrop-filter: blur(0.6em);\nbackdrop-filter: blur(0.6em);\nborder: 1px solid rgba(255,255,255,0.12);\nline-height: 1.2;\nwhite-space: nowrap;\n}\nbody.andr .andr-rate b{\nfont-size: 0.78em;\nfont-weight: 900;\npadding: 0.08em 0.32em;\nmargin-right: 0.35em;\nborder-radius: 0.3em;\nletter-spacing: 0.02em;\n}\nbody.andr .andr-rate--tmdb b{ background: linear-gradient(90deg, #90cea1, #01b4e4); color: #04141c; }\nbody.andr .andr-rate--imdb b{ background: #f5c518; color: #000; }\nbody.andr .andr-rate--kp b{ background: #ff6600; color: #fff; }\nbody.andr .andr-hero__rates{ display: inline-flex; align-items: center; margin: 0 0 0.5em 0.2em; }\nbody.andr .andr-hero__rates .andr-rate{ font-size: 0.95em; margin: 0 0.5em 0 0; padding: 0.3em 0.6em 0.3em 0.3em; }\nbody.andr .card:not(.card--wide) .card__vote{\nborder-radius: 0.45em;\nbackground: rgba(8,6,14,0.72);\n}\nbody.andr .andr-wide .andr-card-rates{ font-size: 0.95em; }\nbody.andr .andr-hero__bg.loaded{ opacity: 0.95; }\nbody.andr:not(.andr--light) .andr-hero__bg{ display: none; }\nbody.andr:not(.andr--light) .andr-hero::after{\nbackground: linear-gradient(90deg, rgba(8,6,14,0.7) 0%, rgba(8,6,14,0.35) 36%, rgba(8,6,14,0) 58%);\n}\nbody.andr.andr--stage-hero .andr-stage__img.visible{ opacity: 1; }\nbody.andr.andr--stage-hero .andr-stage__shade{\nbackground: radial-gradient(ellipse at 15% 100%, rgba(var(--andr-accent-rgb), 0.16), transparent 55%),\nlinear-gradient(180deg, rgba(8,6,14,0) 0%, rgba(8,6,14,0) 45%, rgba(8,6,14,0.75) 100%);\n}\nbody.andr.andr--home .head{\nbackground: linear-gradient(180deg, rgba(8,6,14,0.62) 0%, rgba(8,6,14,0.22) 100%);\nborder-bottom-color: rgba(255,255,255,0.05);\n-webkit-backdrop-filter: blur(1.1em) saturate(1.3);\nbackdrop-filter: blur(1.1em) saturate(1.3);\n}\nbody.andr .andr-pyear{\nposition: absolute;\ntop: 0.55em; right: 0.55em;\nz-index: 3;\npadding: 0.2em 0.5em;\nborder-radius: 0.45em;\nbackground: rgba(8,6,14,0.72);\n-webkit-backdrop-filter: blur(0.5em);\nbackdrop-filter: blur(0.5em);\nborder: 1px solid rgba(255,255,255,0.14);\ncolor: #fff;\nfont-size: 0.85em;\nfont-weight: 700;\nline-height: 1.2;\n}\nbody.andr .card:not(.card--wide) .card__vote{\ntop: auto; left: auto;\nright: 0.55em; bottom: 0.55em;\npadding: 0.22em 0.5em;\nborder-radius: 0.45em;\nfont-weight: 800;\nline-height: 1.2;\n}\nbody.andr .card:not(.card--wide) .card__vote::before{ color: #fff; }\nbody.andr .card .card__vote.andr-v--hi{ background: rgba(22,163,74,0.92); border-color: rgba(255,255,255,0.2); }\nbody.andr .card .card__vote.andr-v--mid{ background: rgba(202,138,4,0.92); border-color: rgba(255,255,255,0.2); }\nbody.andr .card .card__vote.andr-v--lo{ background: rgba(220,38,38,0.9); border-color: rgba(255,255,255,0.2); }\nbody.andr .card:not(.card--wide) .card__quality{ left: 0.55em; bottom: 0.55em; right: auto; top: auto; }\nbody.andr .card:not(.card--wide) .card__type{\nfont-size: 0.78em;\npadding: 0.25em 0.5em;\nbackground: rgba(var(--andr-accent-rgb), 0.88);\nbox-shadow: none;\n}\nbody.andr .andr-row--tiles .scroll__body{ padding: 0.6em 0 0.4em; }\nbody.andr .andr-tile{\nflex: 0 0 auto;\nwidth: 15em;\nmargin-right: 1.1em;\ncursor: pointer;\n}\nbody.andr .andr-tile__in{\nposition: relative;\nheight: 7.6em;\nborder-radius: 1.1em;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\noverflow: hidden;\nbackground: linear-gradient(145deg, rgba(255,255,255,0.1), rgba(255,255,255,0.03));\nborder: 1px solid rgba(255,255,255,0.1);\n-webkit-backdrop-filter: blur(1em);\nbackdrop-filter: blur(1em);\nbox-shadow: 0 0.8em 1.8em rgba(0,0,0,0.35);\ntransition: transform calc(0.2s * var(--andr-speed)) ease, background-color calc(0.2s * var(--andr-speed)), box-shadow calc(0.2s * var(--andr-speed));\n}\nbody.andr .andr-tile__in::before{\ncontent: \"\";\nposition: absolute;\nleft: -30%; top: -60%;\nwidth: 80%; height: 120%;\nbackground: radial-gradient(closest-side, rgba(var(--andr-accent-rgb), 0.22), transparent);\npointer-events: none;\n}\nbody.andr .andr-tile__logo{\nposition: relative;\nmax-width: 62%;\nmax-height: 44%;\nobject-fit: contain;\nfilter: drop-shadow(0 0.15em 0.5em rgba(0,0,0,0.45));\n}\nbody.andr .andr-tile--mono .andr-tile__logo{ filter: invert(1) drop-shadow(0 0.15em 0.5em rgba(0,0,0,0.45)); }\nbody.andr .andr-tile--plate .andr-tile__logo{\nmax-width: 52%;\nmax-height: 38%;\npadding: 0.45em 0.7em;\nborder-radius: 0.6em;\nbackground: #fff;\nbox-sizing: content-box;\nfilter: none;\n}\nbody.andr .andr-tile__name{\nposition: relative;\npadding: 0 0.6em;\ncolor: #fff;\nfont-size: 1.3em;\nfont-weight: 800;\ntext-align: center;\nletter-spacing: 0.02em;\n}\nbody.andr .andr-tile--word .andr-tile__name{ color: var(--andr-tile-c); font-size: 1.55em; font-style: italic; }\nbody.andr .andr-tile__label{\nmargin-top: 0.55em;\ncolor: var(--andr-text-2);\nfont-size: 0.95em;\ntext-align: center;\nwhite-space: nowrap;\noverflow: hidden;\ntext-overflow: ellipsis;\n}\nbody.andr .andr-tile.focus .andr-tile__in,\nbody.andr .andr-tile.hover .andr-tile__in{\nbackground: linear-gradient(135deg, rgba(var(--andr-accent-rgb), 0.55), rgba(var(--andr-accent-rgb), 0.2));\nborder-color: rgba(255,255,255,0.85);\ntransform: scale(1.06);\nbox-shadow: 0 0 0 0.12em rgba(255,255,255,0.9), 0 0 calc(2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.75);\n}\nbody.andr .andr-tile.focus .andr-tile__label,\nbody.andr .andr-tile.hover .andr-tile__label{ color: #fff; }\nbody.andr .full-start__background.loaded{\nopacity: 0.92 !important;\n-webkit-mask-image: linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.75) 35%, #000 60%);\nmask-image: linear-gradient(90deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.75) 35%, #000 60%);\n}\nbody.andr .andr-full{ position: relative; }\nbody.andr .andr-full > *{ position: relative; z-index: 1; }\nbody.andr .andr-full > .andr-full__bg{\nposition: absolute;\nz-index: 0;\nleft: -1.5em; right: -1.5em; top: -6em;\nheight: calc(100vh + 2em);\nbackground-size: cover;\nbackground-position: center 20%;\nopacity: 0;\ntransition: opacity calc(0.6s * var(--andr-speed)) ease;\n-webkit-mask-image: linear-gradient(0deg, transparent 0%, #000 45%);\nmask-image: linear-gradient(0deg, transparent 0%, #000 45%);\n}\nbody.andr .andr-full > .andr-full__bg.loaded{ opacity: 0.9; }\nbody.andr .andr-full .full-start-new__left{ display: none; }\nbody.andr .andr-full .full-start-new__body{\nmin-height: calc(100vh - 10em);\nalign-items: flex-end;\npadding-bottom: 1.2em;\n}\nbody.andr .andr-full .full-start-new__right{ max-width: 54em; padding-left: 1.2em; }\nbody.andr .andr-full .full-start-new__head{\nfont-size: 0.95em;\nletter-spacing: 0.12em;\ntext-transform: uppercase;\ncolor: rgba(255,255,255,0.7);\n}\nbody.andr .andr-full .full-start-new__title{ text-shadow: 0 0.2em 1.2em rgba(0,0,0,0.6); }\nbody.andr .andr-full__title--logo{ margin: 0.3em 0 0.5em; }\nbody.andr .andr-full__logo{\ndisplay: block;\nmax-width: 30em;\nmax-height: 8.5em;\nobject-fit: contain;\nobject-position: left bottom;\nfilter: drop-shadow(0 0.3em 1.2em rgba(0,0,0,0.6));\n}\nbody.andr .andr-full .full-start-new__tagline{ color: rgba(255,255,255,0.7); font-style: italic; }\nbody.andr .andr-full .full-start-new__rate-line{ display: flex; flex-wrap: wrap; align-items: center; font-size: 1.25em; margin-bottom: 0.4em; }\nbody.andr .andr-full .full-start-new__rate-line > *{ margin: 0 0.6em 0.5em 0; }\nbody.andr .andr-full .full-start__rate{\ndisplay: inline-flex;\nalign-items: stretch;\npadding: 0;\noverflow: hidden;\nborder-radius: 0.55em;\nbackground: rgba(8,6,14,0.62);\nborder: 1px solid rgba(255,255,255,0.14);\nfont-size: 1.05em;\n}\nbody.andr .andr-full .full-start__rate > div{ display: flex; align-items: center; margin: 0; }\nbody.andr .andr-full .full-start__rate > div:first-child{ padding: 0.28em 0.6em; font-weight: 800; color: #fff; }\nbody.andr .andr-full .full-start__rate > div:last-child{ order: -1; padding: 0.28em 0.5em; font-size: 0.78em; font-weight: 800; }\nbody.andr .andr-full .rate--tmdb > div:last-child{ background: #01b4e4; color: #04121a; }\nbody.andr .andr-full .rate--imdb > div:last-child{ background: #f5c518; color: #000; }\nbody.andr .andr-full .rate--kp > div:last-child{ background: #ff6600; color: #fff; }\nbody.andr .andr-full .andr-v--hi > div:first-child{ color: #4ade80; }\nbody.andr .andr-full .andr-v--mid > div:first-child{ color: #fbbf24; }\nbody.andr .andr-full .andr-v--lo > div:first-child{ color: #f87171; }\nbody.andr .andr-full .full-start__pg,\nbody.andr .andr-full .full-start__status,\nbody.andr .andr-full .andr-full__time,\nbody.andr .andr-full .andr-full__q{\npadding: 0.28em 0.6em;\nborder-radius: 0.55em;\nborder: 1px solid rgba(255,255,255,0.22);\nbackground: rgba(8,6,14,0.45);\ncolor: #fff;\nfont-size: 0.95em;\nfont-weight: 600;\n}\nbody.andr .andr-full .andr-full__q{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\nborder-color: rgba(255,255,255,0.25);\nfont-weight: 800;\n}\nbody.andr .andr-full .full-start-new__details{ color: rgba(255,255,255,0.78); }\nbody.andr .andr-full__descr{\nmax-width: 46em;\nmargin: 0.7em 0 1em;\ncolor: rgba(255,255,255,0.84);\nfont-size: 1.1em;\nline-height: 1.5;\ndisplay: -webkit-box;\n-webkit-line-clamp: 3;\n-webkit-box-orient: vertical;\noverflow: hidden;\ntext-shadow: 0 0.1em 0.6em rgba(0,0,0,0.6);\n}\nbody.andr .andr-full .full-start-new__reactions{ font-size: 0.85em; }\nbody.andr .andr-full .full-start__button{\nborder-radius: 2em;\nbackground: rgba(255,255,255,0.1);\nborder: 1px solid rgba(255,255,255,0.14);\n-webkit-backdrop-filter: blur(1em);\nbackdrop-filter: blur(1em);\n}\nbody.andr .andr-full .full-start__button.button--play{\nbackground: #fff;\ncolor: #0b0b10;\npadding-left: 1.5em;\npadding-right: 1.7em;\nfont-weight: 700;\n}\nbody.andr .andr-full .full-start__button.focus,\nbody.andr .andr-full .full-start__button.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nborder-color: rgba(255,255,255,0.3);\n}\nbody.andr .card--wide .card__quality{\nright: 0.7em; bottom: 0.7em; top: auto; left: auto;\nz-index: 3;\npadding: 0.2em 0.5em;\nfont-size: 0.8em;\n}\nbody.andr .andr-nav--compact .andr-nav__item{ padding: 0.5em 0.6em; font-size: 0.88em; }\nbody.andr .andr-nav--compact{ padding: 0.25em; }\nbody.andr .andr-nav--compact ~ .head__actions .head__action{ margin-left: 0.5em; }\nbody.andr .andr-nav--compact .andr-nav__item svg{ margin-right: 0.35em; }\nbody.andr .andr-logo--small .andr-logo__beta{ display: none; }\nbody.andr .andr-logo--small .andr-logo__text{ font-size: 1.4em; }\nbody.andr .andr-logo--small{ margin-right: 0.8em; }\nbody.andr .andr-nav--icons .andr-nav__item span{ display: none; }\nbody.andr .andr-nav--icons .andr-nav__item svg{ margin-right: 0; }\nbody.andr .andr-nav--icons .andr-nav__item.active span{ display: inline; }\nbody.andr .andr-nav--icons .andr-nav__item.active svg{ margin-right: 0.4em; }\n@media screen and (max-width: 767px){\nbody.andr .head__body{ font-size: 1em; padding-left: 0.6em; padding-right: 0.6em; }\nbody.andr .andr-logo{ margin-right: 0.5em; }\nbody.andr .andr-logo__beta{ display: none; }\nbody.andr .andr-logo__text{ font-size: 1.15em; }\nbody.andr .andr-logo__mark{ width: 1.8em; height: 1.8em; margin-right: 0.3em; }\nbody.andr .andr-nav{\nflex: 1 1 auto;\nmargin-right: 0.3em;\noverflow-x: auto;\noverflow-y: hidden;\n-webkit-overflow-scrolling: touch;\nscrollbar-width: none;\n}\nbody.andr .andr-nav::-webkit-scrollbar{ display: none; }\nbody.andr .andr-nav__item{ padding: 0.5em 0.65em; flex-shrink: 0; }\nbody.andr .andr-nav__item svg{ margin-right: 0; }\nbody.andr .andr-nav__item span{ display: none; }\nbody.andr .andr-nav__item.active span{ display: inline; margin-left: 0.4em; }\nbody.andr .head__action{ margin-left: 0.4em; }\nbody.andr .head__backward,\nbody.andr .head .open--search,\nbody.andr .head .open--settings,\nbody.andr .head .open--broadcast,\nbody.andr .head .head__markers,\nbody.andr .head .full--screen{ display: none !important; }\nbody.andr .andr-avatar{ padding: 0.2em; }\nbody.andr .andr-avatar__chev{ display: none; }\nbody.andr .andr-hero{ height: 30em; margin: 0 0.8em 1.2em; }\nbody.andr .andr-hero__body{ left: 1.4em; right: 1.4em; width: auto; top: auto; bottom: 2.4em; }\nbody.andr .andr-hero::after{ background: linear-gradient(0deg, rgba(10,8,18,0.97) 10%, rgba(10,8,18,0.6) 55%, rgba(10,8,18,0.1) 100%); }\nbody.andr .andr-hero__title{ font-size: 2.2em; }\nbody.andr .andr-hero__descr{ -webkit-line-clamp: 2; font-size: 1em; }\nbody.andr .andr-hero__arrow{ display: none; }\nbody.andr .andr-hero__buttons .andr-btn{ padding: 0.65em 0.9em; margin-right: 0.5em; min-width: 0; }\nbody.andr .andr-chips, body.andr .andr-row__head{ padding-left: 0.8em; padding-right: 0.8em; }\nbody.andr .andr-row .scroll__body{ padding-left: 0.8em; }\nbody.andr .andr-chip{ min-width: 0; padding: 0.75em 1em; }\nbody.andr .andr-page{ padding: 1em 0.8em 6em; }\nbody.andr .andr-page__layout{ display: block; }\nbody.andr .andr-side{ width: auto; margin: 0 0 1em; display: flex; overflow-x: auto; padding: 0.5em; }\nbody.andr .andr-side__item{ flex-shrink: 0; margin: 0 0.3em 0 0; }\nbody.andr .andr-side__count{ display: none; }\nbody.andr .andr-profile-head{ display: block; text-align: center; padding: 1.4em; }\nbody.andr .andr-profile-head__avatar{ margin: 0 auto 1em; width: 7em; height: 7em; }\nbody.andr .andr-profile-head__row{ justify-content: center; }\nbody.andr .andr-opt__name{ width: 100%; margin-bottom: 0.5em; }\nbody.andr .andr-live{ width: 18em; }\nbody.andr .andr-live-grid .andr-live{ width: calc(100% - 1.1em); }\nbody.andr .andr-status-card{ width: 22em; }\nbody.andr .andr-grid .card{ width: calc(33.33% - 1.2em); }\nbody.andr .activity__body{ overflow-x: hidden; }\nbody.andr .andr-hero{ height: 30em; margin: 0 0 1.2em; }\nbody.andr .andr-hero__bg{ left: 0; }\nbody.andr .andr-hero__bg{ -webkit-mask-image: linear-gradient(0deg, transparent 0%, #000 60%); mask-image: linear-gradient(0deg, transparent 0%, #000 60%); }\nbody.andr .andr-hero::after{ background: linear-gradient(0deg, rgba(10,8,18,0.9) 10%, rgba(10,8,18,0.3) 55%, rgba(10,8,18,0) 100%); }\nbody.andr .andr-hero__body{ left: 1.4em; right: 1.4em; width: auto; top: auto; bottom: 2.4em; }\nbody.andr .andr-chips .andr-chip{ flex: 0 0 auto; margin-right: 0.6em; padding: 0.75em 1em; }\nbody.andr .andr-chips .scroll__content, body.andr .andr-chips .scroll__body{ width: auto !important; }\nbody.andr .andr-chips{ padding-left: 0; padding-right: 0; }\nbody.andr .andr-row .scroll__body{ padding-left: 0; }\nbody.andr .andr-wide{ width: 16em; height: 9.3em; min-width: 0; }\nbody.andr .andr-cont{ width: 20em; min-width: 0; }\n}\n@media screen and (min-width: 768px) and (max-width: 1100px){\nbody.andr .andr-live-grid .andr-live{ width: calc(50% - 1.1em); }\n}\n@media screen and (max-width: 767px){\nbody.andr .andr-full .full-start-new__body{ min-height: 0; padding-top: 42vw; padding-bottom: 0.6em; }\nbody.andr .andr-full .full-start-new__right{ margin-top: 0; padding-left: 0; }\nbody.andr .andr-full__logo{ max-width: 80vw; max-height: 6em; }\nbody.andr .andr-full .full-start-new__rate-line{ font-size: 1.05em; }\nbody.andr .full-start__background.loaded{\n-webkit-mask-image: linear-gradient(0deg, rgba(0,0,0,0.35) 40%, #000 75%);\nmask-image: linear-gradient(0deg, rgba(0,0,0,0.35) 40%, #000 75%);\n}\nbody.andr .andr-full > .andr-full__bg{ height: 90vw; top: -4em; left: -1em; right: -1em; }\nbody.andr .andr-tile{ width: 11em; margin-right: 0.8em; }\nbody.andr .andr-tile__in{ height: 5.8em; }\n}\nbody.andr .andr-nav{\nflex: 1 1 auto;\noverflow-x: auto;\noverflow-y: hidden;\n-webkit-overflow-scrolling: touch;\nscrollbar-width: none;\ncursor: grab;\n}\nbody.andr .andr-nav::-webkit-scrollbar{ display: none; }\nbody.andr .andr-nav.andr-nav--over:not(.andr-nav--end){\n-webkit-mask-image: linear-gradient(90deg, #000 85%, transparent);\nmask-image: linear-gradient(90deg, #000 85%, transparent);\n}\nbody.andr .andr-nav.andr-nav--over:not(.andr-nav--start):not(.andr-nav--end){\n-webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 88%, transparent);\nmask-image: linear-gradient(90deg, transparent, #000 8%, #000 88%, transparent);\n}\nbody.andr .andr-nav.andr-nav--over.andr-nav--end:not(.andr-nav--start){\n-webkit-mask-image: linear-gradient(90deg, transparent, #000 12%);\nmask-image: linear-gradient(90deg, transparent, #000 12%);\n}\nbody.andr .andr-nav__item{ flex-shrink: 0; }\nbody.andr .andr-nav__ico{ display: flex; align-items: center; justify-content: center; width: 1.25em; height: 1.25em; margin-right: 0.5em; flex-shrink: 0; }\nbody.andr .andr-nav__ico svg,\nbody.andr .andr-nav__ico img{ width: 1.25em; height: 1.25em; margin: 0; }\nbody.andr .andr-nav__item > svg{ display: none; }\nbody.andr .andr-opt--nav .andr-opt__values{ flex-wrap: wrap; }\nbody.andr .andr-opt--nav .andr-btn{ margin-bottom: 0.6em; }\nbody.andr .andr-btn__check{ display: none; }\nbody.andr .andr-btn.is-active .andr-btn__check{ display: inline-flex; }\nbody.andr .andr-btn__check svg{ margin-right: 0.4em; }\n@media screen and (max-width: 767px){\nbody.andr .andr-nav__item{ padding: 0.5em 0.7em; font-size: 0.92em; }\nbody.andr .andr-nav__item span.andr-nav__ico{ display: flex; margin-right: 0.35em; }\nbody.andr .andr-nav__item span.andr-nav__text{ display: inline; margin-left: 0; }\nbody.andr .andr-nav__item.active span.andr-nav__text{ margin-left: 0; }\n}\n@media screen and (max-width: 767px){\nbody.andr .head__body{ flex-wrap: wrap; }\nbody.andr .andr-logo{ margin-right: auto; }\nbody.andr .andr-nav{\norder: 10;\nflex: 1 0 100%;\nwidth: 100%;\nmargin: 0.45em 0 0;\npadding: 0.25em;\nborder-radius: 1em;\n}\n}\nbody.andr .andr-tile--own .andr-tile__logo{ max-height: 62%; max-width: 72%; }\nbody.andr .andr-pl{ display: flex; flex-direction: column; gap: 0.6em; margin-bottom: 1.5em; }\nbody.andr .andr-pl__row{\ndisplay: flex; align-items: center; gap: 1em;\npadding: 0.9em 1.1em; border-radius: 1em;\nbackground: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.08);\n}\nbody.andr .andr-pl__row.is-off{ opacity: 0.55; }\nbody.andr .andr-pl__icon{ flex: 0 0 auto; width: 2.4em; height: 2.4em; display: flex; align-items: center; justify-content: center; border-radius: 0.7em; background: rgba(var(--andr-accent-rgb), 0.18); color: var(--andr-accent); }\nbody.andr .andr-pl__icon svg{ width: 1.3em; height: 1.3em; }\nbody.andr .andr-pl__info{ flex: 1 1 auto; min-width: 0; }\nbody.andr .andr-pl__name{ font-weight: 700; font-size: 1.05em; color: var(--andr-text, #fff); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-pl__url{ color: var(--andr-text-2); font-size: 0.8em; margin-top: 0.2em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\nbody.andr .andr-pl__tags{ display: flex; flex-wrap: wrap; gap: 0.4em; margin-top: 0.45em; }\nbody.andr .andr-pl__tags:empty{ display: none; }\nbody.andr .andr-pl__actions{ flex: 0 0 auto; display: flex; gap: 0.5em; }\nbody.andr .andr-tag--warn{ border-color: rgba(251,191,36,0.55); color: #fde68a; background: rgba(251,191,36,0.12); }\nbody.andr .andr-pl__notice{ color: #fde68a; }\n@media (max-width: 767px){\nbody.andr .andr-pl__row{ flex-wrap: wrap; }\nbody.andr .andr-pl__actions{ flex: 1 0 100%; }\nbody.andr .andr-pl__actions .andr-btn{ flex: 1 1 0; justify-content: center; }\n}\nbody.andr .andr-cz{ display: flex; align-items: flex-start; }\nbody.andr .andr-cz__menu{\nwidth: 14em;\nflex-shrink: 0;\nmargin-right: 1.4em;\npadding: 0.6em;\nborder-radius: calc(var(--andr-radius) + 0.3em);\nbackground: rgba(var(--andr-surface-rgb), calc(var(--andr-panel) * 0.8));\nborder: 1px solid var(--andr-line);\n}\nbody.andr .andr-cz__tab{\ndisplay: flex;\nalign-items: center;\npadding: 0.7em 0.9em;\nborder-radius: 0.8em;\nmargin-bottom: 0.15em;\ncursor: pointer;\ncolor: var(--andr-text);\n}\nbody.andr .andr-cz__tab svg{ width: 1.2em; height: 1.2em; margin-right: 0.7em; flex-shrink: 0; opacity: 0.9; }\nbody.andr .andr-cz__tab.active{ background: rgba(var(--andr-accent-rgb), 0.2); box-shadow: inset 0.18em 0 0 var(--andr-accent); }\nbody.andr .andr-cz__tab.focus,\nbody.andr .andr-cz__tab.hover{\nbackground: linear-gradient(135deg, var(--andr-accent), var(--andr-accent-2));\ncolor: #fff;\nbox-shadow: 0 0 calc(1em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.55);\n}\nbody.andr .andr-cz__dot{ width: 0.55em; height: 0.55em; border-radius: 100%; background: #ef4444; margin-left: auto; box-shadow: 0 0 0.6em #ef4444; }\nbody.andr .andr-cz__body{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-cz__note{ margin-top: 1em; opacity: 0.75; }\nbody.andr .andr-opt__hint{ font-size: 0.78em; color: var(--andr-text-2); margin-top: 0.35em; padding-right: 1em; line-height: 1.35; }\nbody.andr .andr-opt__name{ align-self: flex-start; padding-top: 0.45em; }\n@media screen and (max-width: 767px){\nbody.andr .andr-cz{ display: block; }\nbody.andr .andr-cz__menu{ width: auto; margin: 0 0 1em 0; display: flex; overflow-x: auto; padding: 0.4em; }\nbody.andr .andr-cz__tab{ flex-shrink: 0; margin: 0 0.2em 0 0; white-space: nowrap; }\nbody.andr .andr-opt__name{ width: 100%; margin-bottom: 0.4em; }\n}\nbody.andr .andr-bg::before{\ncontent: \"\";\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: rgba(0, 0, 0, var(--andr-dim, 0));\n}\nbody.andr--noglass *{\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr--notitles .card .card__title,\nbody.andr--notitles .card .card__age,\nbody.andr--notitles .andr-wide__title{ display: none !important; }\nbody.andr--nobadges .card__vote,\nbody.andr--nobadges .card__quality,\nbody.andr--nobadges .andr-wide__vote,\nbody.andr--nobadges .andr-wide__q,\nbody.andr--nobadges .andr-card-rates{ display: none !important; }\nbody.andr--head-solid .head{\nbackground: rgb(var(--andr-surface-rgb)) !important;\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr--head-clear .head{\nbackground: linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0)) !important;\nborder-bottom-color: transparent !important;\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr--light.andr--head-clear .head{ background: transparent !important; }\nbody.andr.andr--clock .head__time{\ndisplay: flex !important;\nflex-direction: column;\nalign-items: flex-end;\nmargin-left: 0.8em;\nline-height: 1.1;\n}\nbody.andr.andr--clock .head__time-now{ font-size: 1.5em; font-weight: 600; }\nbody.andr.andr--clock .head__time-date,\nbody.andr.andr--clock .head__time-week{ font-size: 0.75em; color: var(--andr-text-2); }\nbody.andr--nodescr .andr-full__descr{ display: none !important; }\nbody.andr .andr-trailer{\nposition: fixed;\nleft: 0; top: 0; right: 0; bottom: 0;\nz-index: 1;\noverflow: hidden;\npointer-events: none;\nopacity: 0;\ntransition: opacity 1.2s ease;\n}\nbody.andr .andr-trailer.playing{ opacity: 1; }\nbody.andr .andr-trailer iframe{\nposition: absolute;\nleft: 50%; top: 50%;\nwidth: 100vw; height: 56.25vw;\nmin-width: 177.78vh; min-height: 100vh;\n-webkit-transform: translate(-50%, -50%) scale(1.15);\ntransform: translate(-50%, -50%) scale(1.15);\nborder: 0;\npointer-events: none;\n}\nbody.andr .andr-trailer__shade{\nposition: absolute;\nleft: 0; top: 0; right: 0; bottom: 0;\nbackground: linear-gradient(90deg, rgba(8,6,14,0.78) 0%, rgba(8,6,14,0.35) 40%, rgba(0,0,0,0) 65%),\nlinear-gradient(0deg, rgba(8,6,14,0.85) 0%, rgba(0,0,0,0) 35%);\n}\nbody.andr--trailer .full-start__background,\nbody.andr--trailer .andr-full__bg,\nbody.andr--trailer .background{ opacity: 0 !important; transition: opacity 1.2s ease; }\nbody.andr .andr-moods{ margin: 0.6em 0 1.2em; }\nbody.andr .andr-pick__loading{ padding: 3em; text-align: center; opacity: 0.6; }\nbody.andr .andr-pick__loading svg{ width: 3em; height: 3em; -webkit-animation: andr-spin 1s linear infinite; animation: andr-spin 1s linear infinite; }\n@-webkit-keyframes andr-spin{ to{ -webkit-transform: rotate(360deg); } }\n@keyframes andr-spin{ to{ transform: rotate(360deg); } }\nbody.andr .andr-pick__card{ display: flex; align-items: flex-start; -webkit-animation: andr-pop 0.45s ease; animation: andr-pop 0.45s ease; }\n@-webkit-keyframes andr-pop{ from{ opacity: 0; -webkit-transform: translateY(1em) scale(0.97); } }\n@keyframes andr-pop{ from{ opacity: 0; transform: translateY(1em) scale(0.97); } }\nbody.andr .andr-pick__poster{\nwidth: 13em;\nflex-shrink: 0;\nmargin-right: 1.6em;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbox-shadow: 0 1em 2.5em rgba(0,0,0,0.5), 0 0 calc(2em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.35);\n}\nbody.andr .andr-pick__poster img{ display: block; width: 100%; }\nbody.andr .andr-pick__info{ flex-grow: 1; min-width: 0; }\nbody.andr .andr-pick__label{ text-transform: uppercase; letter-spacing: 0.12em; font-size: 0.8em; color: var(--andr-accent-2); margin-bottom: 0.4em; }\nbody.andr .andr-pick__title{ font-size: 2em; font-weight: 700; line-height: 1.15; margin-bottom: 0.5em; }\nbody.andr .andr-pick__meta{ display: flex; align-items: center; margin-bottom: 0.8em; }\nbody.andr .andr-pick__meta > *{ margin-right: 0.6em; }\nbody.andr .andr-pick__descr{ color: var(--andr-text-2); line-height: 1.5; margin-bottom: 1.2em; display: -webkit-box; -webkit-line-clamp: 6; -webkit-box-orient: vertical; overflow: hidden; }\n@media screen and (max-width: 767px){\nbody.andr .andr-pick__card{ display: block; }\nbody.andr .andr-pick__poster{ width: 10em; margin: 0 0 1em 0; }\nbody.andr .andr-pick__title{ font-size: 1.5em; }\n}\nbody.andr--safe{ --andr-safe-blur: 1.4em; }\nbody.andr--safe.andr--safe-light{ --andr-safe-blur: 0.6em; }\nbody.andr--safe-posters .card__img,\nbody.andr--safe-posters .card__view img,\nbody.andr--safe-posters .andr-wide__img,\nbody.andr--safe-posters .andr-cont__img,\nbody.andr--safe-posters .andr-pick__poster img,\nbody.andr--safe-posters .full-start__poster img,\nbody.andr--safe-posters .full-start-new__poster img,\nbody.andr--safe-posters .full-episode__img img,\nbody.andr--safe-posters .card-episode__img,\nbody.andr--safe-backdrops .andr-stage__img,\nbody.andr--safe-backdrops .andr-hero__bg,\nbody.andr--safe-backdrops .andr-full__bg,\nbody.andr--safe-backdrops .full-start__background,\nbody.andr--safe-backdrops .background,\nbody.andr--safe-backdrops .andr-live__view,\nbody.andr--safe-people .full-person__photo,\nbody.andr--safe-people .full-person__photo img,\nbody.andr--safe-titles .card__title,\nbody.andr--safe-titles .andr-wide__title,\nbody.andr--safe-titles .andr-wide__logo,\nbody.andr--safe-titles .andr-card-logo,\nbody.andr--safe-titles .andr-hero__title,\nbody.andr--safe-titles .andr-hero__logo,\nbody.andr--safe-titles .andr-cont__title,\nbody.andr--safe-titles .andr-pick__title,\nbody.andr--safe-titles .andr-full__logo,\nbody.andr--safe-titles .full-start-new__title,\nbody.andr--safe-titles .full-start-new__head,\nbody.andr--safe-titles .full-start__title,\nbody.andr--safe-titles .full-start__title-original,\nbody.andr--safe-titles .full-start-new__tagline,\nbody.andr--safe-titles .full-episode__name,\nbody.andr--safe-titles .card-episode__title,\nbody.andr--safe-titles .andr-live__title,\nbody.andr--safe-text .andr-full__descr,\nbody.andr--safe-text .full-descr__text,\nbody.andr--safe-text .andr-hero__descr,\nbody.andr--safe-text .andr-pick__descr,\nbody.andr--safe-text .andr-cont__sub,\nbody.andr--safe-personal .andr-profile-head__name,\nbody.andr--safe-personal .andr-profile-head__nick,\nbody.andr--safe-personal .andr-profile-head__avatar,\nbody.andr--safe-personal .andr-profile-head__row .andr-tag,\nbody.andr--safe-personal .andr-avatar__img,\nbody.andr--safe-personal .andr-pl__url,\nbody.andr--safe-personal .andr-live__channel,\nbody.andr--safe-personal .andr-live__avatar{\n-webkit-filter: blur(var(--andr-safe-blur)) !important;\nfilter: blur(var(--andr-safe-blur)) !important;\n}\nbody.andr--safe-posters .card__view,\nbody.andr--safe-posters .andr-wide,\nbody.andr--safe-posters .andr-pick__poster{ overflow: hidden; }\nbody.andr--safe-focus .card.focus .card__img,\nbody.andr--safe-focus .card.focus .card__view img,\nbody.andr--safe-focus .card.focus .card__title,\nbody.andr--safe-focus .andr-wide.focus .andr-wide__img,\nbody.andr--safe-focus .andr-wide.focus .andr-wide__title,\nbody.andr--safe-focus .andr-wide.focus .andr-wide__logo{\n-webkit-filter: none !important;\nfilter: none !important;\n}\nbody.andr--safe .andr-trailer{ display: none !important; }\nbody.andr--trailer .andr-trailer-hide{ opacity: 0 !important; visibility: hidden !important; -webkit-animation: none !important; animation: none !important; transition: opacity 1.2s ease, visibility 0s linear 1.2s !important; }\nbody.andr--trailer .wrap,\nbody.andr--trailer .head{ transition: opacity 0.8s ease; }\nbody.andr--trailer-full .wrap,\nbody.andr--trailer-full .head,\nbody.andr--trailer-full .navigation-bar{ opacity: 0 !important; }\nbody.andr--trailer-full .andr-trailer__shade{ opacity: 0; transition: opacity 0.8s ease; }\nbody.andr--trailer-full{ cursor: none; }\nbody.andr.andr--stage-page .andr-stage{ opacity: 1; }\nbody.andr .andr-picker__head{ min-height: 9em; display: flex; flex-direction: column; justify-content: flex-end; padding: 1em 0 1.2em; }\nbody.andr .andr-picker__label{ font-size: 2.6em; font-weight: 800; line-height: 1.1; text-shadow: 0 0.1em 0.6em rgba(0,0,0,0.5); }\nbody.andr .andr-picker__film{ margin-top: 0.4em; font-size: 1.05em; color: var(--andr-text-2); min-height: 1.3em; }\nbody.andr .andr-picker__film:not(:empty)::before{ content: \"▶ \"; color: var(--andr-accent-2); }\nbody.andr .andr-picker__tabs{ margin-bottom: 1em; }\nbody.andr .andr-picker__tabs .andr-btn.is-active{ background: rgba(var(--andr-accent-rgb), 0.25); border-color: var(--andr-accent); }\nbody.andr .andr-picker__grid{ display: flex; flex-wrap: wrap; margin-right: -1em; }\nbody.andr .andr-mtile{\nposition: relative;\nwidth: calc(25% - 1em);\nheight: 8.5em;\nmargin: 0 1em 1em 0;\nborder-radius: var(--andr-radius);\noverflow: hidden;\nbackground: rgba(var(--andr-surface-rgb), var(--andr-panel));\nborder: 1px solid var(--andr-line);\ncursor: pointer;\ntransition: transform calc(0.25s * var(--andr-speed)) ease, box-shadow calc(0.25s * var(--andr-speed)) ease;\n}\nbody.andr .andr-mtile__img{\nposition: absolute; left: 0; top: 0; right: 0; bottom: 0;\nbackground-size: cover; background-position: center 25%;\nopacity: 0; transition: opacity 0.5s ease;\n}\nbody.andr .andr-mtile__img.loaded{ opacity: 0.85; }\nbody.andr .andr-mtile__shade{ position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.1) 70%); }\nbody.andr .andr-mtile__name{ position: absolute; left: 0.8em; right: 0.8em; bottom: 0.6em; font-size: 1.25em; font-weight: 700; color: #fff; text-shadow: 0 0.1em 0.4em rgba(0,0,0,0.7); }\nbody.andr .andr-mtile.focus,\nbody.andr .andr-mtile.hover{\ntransform: scale(1.04);\nborder-color: var(--andr-accent);\nbox-shadow: 0 0 0 0.15em var(--andr-accent), 0 0 calc(1.6em * var(--andr-glow)) rgba(var(--andr-accent-rgb), 0.6);\n}\nbody.andr .andr-mtile.focus .andr-mtile__img,\nbody.andr .andr-mtile.hover .andr-mtile__img{ opacity: 1; }\n@media screen and (max-width: 1100px){ body.andr .andr-mtile{ width: calc(33.33% - 1em); } }\n@media screen and (max-width: 767px){\nbody.andr .andr-mtile{ width: calc(50% - 1em); height: 6.5em; }\nbody.andr .andr-picker__label{ font-size: 1.8em; }\nbody.andr .andr-picker__head{ min-height: 5em; }\n}\nbody.andr--safe-titles .andr-picker__film,\nbody.andr--safe-backdrops .andr-mtile__img{ -webkit-filter: blur(var(--andr-safe-blur)) !important; filter: blur(var(--andr-safe-blur)) !important; }\nbody.andr.andr--nav-side .andr-nav{ display: none !important; }\nbody.andr.andr--nav-bottom .head{ -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }\nbody.andr.andr--nav-bottom .andr-nav{\nposition: fixed;\nleft: 50%;\nbottom: 1.1em;\n-webkit-transform: translateX(-50%);\ntransform: translateX(-50%);\nflex: none;\nmax-width: calc(100vw - 3em);\nmargin: 0;\nz-index: 40;\nfont-size: 1.1em;\nbackground: rgba(var(--andr-surface-rgb), 0.94);\nbox-shadow: 0 0.6em 2em rgba(0,0,0,0.55);\n}\nbody.andr.andr--nav-bottom .wrap__content{ padding-bottom: 5em; }\nbody.andr.andr--nav-bottom .andr-logo{ margin-right: auto; }\nbody.andr.andr--navs-line .andr-nav{ background: transparent; border-color: transparent; }\nbody.andr.andr--navs-line.andr--nav-bottom .andr-nav{ background: rgba(var(--andr-surface-rgb), 0.94); }\nbody.andr.andr--navs-line .andr-nav__item{ border-radius: 0; background: transparent !important; box-shadow: inset 0 -0.18em 0 transparent; }\nbody.andr.andr--navs-line .andr-nav__item.active{ box-shadow: inset 0 -0.18em 0 var(--andr-accent) !important; color: var(--andr-text); }\nbody.andr.andr--navs-line .andr-nav__item.focus,\nbody.andr.andr--navs-line .andr-nav__item.hover{ color: var(--andr-accent-2) !important; box-shadow: inset 0 -0.18em 0 var(--andr-accent-2) !important; }\nbody.andr.andr--navs-icons .andr-nav__text{ display: none !important; }\nbody.andr.andr--navs-icons .andr-nav__ico{ margin-right: 0 !important; }\nbody.andr.andr--navs-text .andr-nav__ico{ display: none !important; }\nbody.andr--lite *,\nbody.andr--lite *::before,\nbody.andr--lite *::after{\n-webkit-transition: none !important;\ntransition: none !important;\n-webkit-animation: none !important;\nanimation: none !important;\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\nbox-shadow: none !important;\ntext-shadow: none !important;\n}\nbody.andr--lite .andr-stage__img{ -webkit-mask-image: none !important; mask-image: none !important; }\nbody.andr--lite .andr-stage__img::after{ content: ''; position: absolute; top: 0; right: 0; bottom: 0; left: 0;\nbackground: linear-gradient(90deg, var(--andr-bg) 0%, rgba(10,8,18,0.55) 30%, rgba(10,8,18,0) 62%), linear-gradient(0deg, var(--andr-bg) 0%, rgba(10,8,18,0) 50%); }\nbody.andr--lite .andr-nav{ -webkit-mask-image: none !important; mask-image: none !important; }\nbody.andr--lite .andr-bg::after{ background: none !important; }\nbody.andr--lite .andr-trailer{ display: none !important; }\nbody.andr--lite .card.focus .card__view,\nbody.andr--lite .andr-mtile.focus,\nbody.andr--lite .andr-wide.focus{ outline: 0.2em solid var(--andr-accent); }\nbody.andr.andr--navz-small .andr-nav{ font-size: 0.86em; }\nbody.andr.andr--navz-large .andr-nav{ font-size: 1.16em; }\nbody.andr.andr--nava-center:not(.andr--nav-bottom) .andr-nav{ flex: 0 1 auto; margin-left: auto; margin-right: auto; }\nbody.andr.andr--logo-icon .andr-logo__text,\nbody.andr.andr--logo-icon .andr-logo__beta{ display: none; }\nbody.andr.andr--logo-text .andr-logo__mark{ display: none; }\nbody.andr .card__title{ font-size: calc(1em * var(--andr-title, 1)); }\nbody.andr .andr-wide__title{ font-size: calc(1.05em * var(--andr-title, 1)); }\nbody.andr--nozoom .card.focus .card__view,\nbody.andr--nozoom .card.hover .card__view,\nbody.andr--nozoom .andr-wide.focus,\nbody.andr--nozoom .andr-wide.hover,\nbody.andr--nozoom .andr-mtile.focus,\nbody.andr--nozoom .andr-mtile.hover{ -webkit-transform: none !important; transform: none !important; }\nbody.andr--trailer .andr-trailer-nobg{\nbackground-image: none !important;\nbackground-color: transparent !important;\n}\nbody.andr--trailer .andr-trailer-nopseudo::before,\nbody.andr--trailer .andr-trailer-nopseudo::after{\nbackground-image: none !important;\nbackground-color: transparent !important;\nopacity: 0 !important;\n}\nbody.andr .andr-full__logo{ max-height: min(8.5em, 24vh); }\nbody.andr .andr-full.andr-full--tight .andr-full__logo{ max-height: 17vh; }\nbody.andr .andr-full.andr-full--tight .andr-full__descr{ -webkit-line-clamp: 2; margin: 0.4em 0 0.6em; }\nbody.andr .andr-full.andr-full--tight .full-start-new__body{ padding-bottom: 0.6em; }\nbody.andr .andr-full.andr-full--tighter .andr-full__logo{ max-height: 13vh; }\nbody.andr .andr-full.andr-full--tighter .full-start-new__tagline,\nbody.andr .andr-full.andr-full--tighter .full-start-new__reactions{ display: none; }\nbody.andr .andr-full.andr-full--tighter .andr-full__title--logo{ margin: 0.1em 0 0.3em; }\nbody.andr .andr-full.andr-full--tightest .andr-full__descr{ display: none; }\nbody.andr--btn-small .full-start-new__buttons{ font-size: 0.8em; }\nbody.andr--btn-large .full-start-new__buttons{ font-size: 1.2em; }\nbody.andr .andr-logo__mark svg,\nbody.andr .andr-logo__mark img{ width: 100%; height: 100%; display: block; }\nbody.andr .andr-logo__mark img{ object-fit: contain; border-radius: 22%; }\nbody.andr.andr--navi-none .andr-nav__ico{ display: none !important; }\nbody.andr.andr--navi-app .andr-nav__ico{\nwidth: 1.7em; height: 1.7em;\nborder-radius: 0.5em;\nbackground: linear-gradient(135deg, var(--andr-ia, #7c3aed), var(--andr-ib, #c084fc));\ncolor: #fff;\nbox-shadow: 0 0.2em 0.6em rgba(0,0,0,0.35);\n}\nbody.andr.andr--navi-app .andr-nav__ico svg,\nbody.andr.andr--navi-app .andr-nav__ico img{ width: 1.1em; height: 1.1em; }\nbody.andr.andr--navi-app .andr-nav__item{ padding-left: 0.4em; }\nbody.andr .andr-mtile__ico{\nposition: absolute; left: 0.8em; top: 0.7em;\nwidth: 2.4em; height: 2.4em;\ndisplay: flex; align-items: center; justify-content: center;\nborder-radius: 0.75em;\nbackground: rgba(var(--andr-accent-rgb), 0.85);\ncolor: #fff;\nbox-shadow: 0 0.3em 1em rgba(0,0,0,0.4);\n}\nbody.andr .andr-mtile__ico svg{ width: 1.45em; height: 1.45em; }\nbody.andr .andr-launch .scroll__body{ padding: 0.6em 0 0.5em; }\nbody.andr .andr-app{\nposition: relative;\nflex: 0 0 auto;\nwidth: 16em;\nheight: 9em;\nmargin-right: 1.1em;\nborder-radius: 1em;\noverflow: hidden;\ncolor: #fff;\ncursor: pointer;\ndisplay: flex;\nflex-direction: column;\nalign-items: center;\njustify-content: center;\nbox-shadow: 0 0.4em 1.2em rgba(0,0,0,0.35);\ntransition: transform 0.2s ease, box-shadow 0.2s ease;\n}\nbody.andr .andr-app::before{\ncontent: '';\nposition: absolute; top: 0; right: 0; bottom: 0; left: 0;\nbackground: radial-gradient(120% 90% at 85% 0%, rgba(255,255,255,0.28), transparent 55%), linear-gradient(180deg, transparent 50%, rgba(0,0,0,0.28));\npointer-events: none;\n}\nbody.andr .andr-app__ico{ position: relative; width: 3.3em; height: 3.3em; filter: drop-shadow(0 0.2em 0.4em rgba(0,0,0,0.35)); }\nbody.andr .andr-app__ico svg,\nbody.andr .andr-app__ico img{ width: 100%; height: 100%; }\nbody.andr .andr-app__name{ position: relative; margin-top: 0.55em; font-size: 1.15em; font-weight: 700; text-align: center; padding: 0 0.6em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; text-shadow: 0 0.1em 0.3em rgba(0,0,0,0.4); }\nbody.andr .andr-app.focus,\nbody.andr .andr-app:hover{ transform: scale(1.07); box-shadow: 0 0 0 0.2em #fff, 0 0.6em 1.8em rgba(0,0,0,0.5); }\nbody.andr.andr--nozoom .andr-app.focus{ transform: none; }\nbody.andr .andr-launch--small .andr-app{ width: 11.2em; height: 6.3em; border-radius: 0.8em; margin-right: 0.8em; }\nbody.andr .andr-launch--small .andr-app__ico{ width: 2.3em; height: 2.3em; }\nbody.andr .andr-launch--small .andr-app__name{ font-size: 0.95em; margin-top: 0.4em; }\nbody.andr .andr-appbtn{\ndisplay: flex; flex-direction: column; align-items: center;\nwidth: 6.4em;\npadding: 0.55em 0.3em 0.45em;\nmargin: 0 0.6em 0.6em 0;\nborder-radius: 0.9em;\nbackground: rgba(255,255,255,0.05);\nborder: 2px solid transparent;\ncursor: pointer;\n}\nbody.andr .andr-appbtn__ico{ width: 3.6em; height: 3.6em; display: flex; align-items: center; justify-content: center; }\nbody.andr .andr-appbtn__ico svg,\nbody.andr .andr-appbtn__ico img{ width: 100%; height: 100%; object-fit: contain; border-radius: 22%; }\nbody.andr .andr-appbtn__name{ margin-top: 0.4em; font-size: 0.85em; text-align: center; opacity: 0.85; }\nbody.andr .andr-appbtn.is-active{ border-color: var(--andr-accent); background: rgba(var(--andr-accent-rgb), 0.18); }\nbody.andr .andr-appbtn.focus,\nbody.andr .andr-appbtn:hover{ background: rgba(255,255,255,0.16); border-color: #fff; }\nbody.andr .andr-opt--apps{ flex-wrap: wrap; }\nbody.andr .andr-opt--apps .andr-opt__values{ flex-basis: 100%; margin-top: 0.6em; }\n.andr-boot-hidden{ opacity: 0 !important; transition: opacity 0.5s ease; }\n.andr-boot{\nposition: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 102;\ndisplay: flex; align-items: center; justify-content: center;\nbackground: #07060c;\ncolor: #fff;\nfont-family: inherit;\noverflow: hidden;\ntransition: opacity 0.45s ease;\nanimation: none;\n}\n.andr-boot--preview{ animation: andrBootFadeIn 0.3s ease both; }\n.andr-welcome, .andr-welcome *{ visibility: hidden !important; }\n.andr-boot--out{ opacity: 0; }\n.andr-boot__bg{\nposition: absolute; top: -20%; right: -20%; bottom: -20%; left: -20%;\nbackground: radial-gradient(40% 40% at 50% 50%, rgba(139,92,246,0.35), transparent 70%), radial-gradient(60% 50% at 20% 90%, rgba(236,72,153,0.18), transparent 70%);\nanimation: andrBootGlow 3s ease-in-out infinite alternate;\n}\n.andr-boot__center{ position: relative; display: flex; flex-direction: column; align-items: center; }\n.andr-boot__icon{ width: 7em; height: 7em; animation: andrBootIn 0.9s cubic-bezier(.2,.9,.3,1.3) both, andrBootPulse 1.8s ease-in-out 0.9s infinite; }\n.andr-boot__icon svg,\n.andr-boot__icon img{ width: 100%; height: 100%; object-fit: contain; border-radius: 22%; filter: drop-shadow(0 0 1.4em rgba(139,92,246,0.7)); }\n.andr-boot__name{ margin-top: 1.1em; font-size: 2em; font-weight: 800; letter-spacing: 0.35em; padding-left: 0.35em; background: linear-gradient(90deg, #e9d5ff, #a78bfa, #f0abfc); -webkit-background-clip: text; background-clip: text; color: transparent; animation: andrBootText 1.1s ease 0.3s both; }\n.andr-boot__bar{ margin-top: 1.4em; width: 12em; height: 0.22em; border-radius: 1em; background: rgba(255,255,255,0.1); overflow: hidden; }\n.andr-boot__bar i{ display: block; width: 35%; height: 100%; border-radius: 1em; background: linear-gradient(90deg, #7c3aed, #f0abfc); animation: andrBootBar 1.2s ease-in-out infinite; }\n.andr-boot--neon .andr-boot__bg{ background: radial-gradient(30% 30% at 50% 45%, rgba(168,85,247,0.25), transparent 70%); }\n.andr-boot--neon .andr-boot__icon{ position: relative; animation: andrBootIn 0.9s ease both; }\n.andr-boot--neon .andr-boot__icon::after{\ncontent: ''; position: absolute; top: -1.1em; right: -1.1em; bottom: -1.1em; left: -1.1em; border-radius: 50%;\nborder: 0.22em solid transparent; border-top-color: #c084fc; border-right-color: #7c3aed;\nbox-shadow: 0 0 1.5em rgba(168,85,247,0.6);\nanimation: andrBootSpin 1s linear infinite;\n}\n.andr-boot--neon .andr-boot__bar{ display: none; }\n.andr-boot--neon .andr-boot__name{ margin-top: 1.8em; }\n.andr-boot--minimal .andr-boot__bg{ display: none; }\n.andr-boot--minimal .andr-boot__icon{ width: 4.5em; height: 4.5em; animation: andrBootIn 0.7s ease both; }\n.andr-boot--minimal .andr-boot__icon svg{ filter: none; }\n.andr-boot--minimal .andr-boot__name{ font-size: 1.3em; letter-spacing: 0.5em; color: rgba(255,255,255,0.75); background: none; }\n.andr-boot--minimal .andr-boot__bar{ width: 6em; height: 0.12em; }\n.andr-boot--cinema{ background: #0b0a08; }\n.andr-boot--cinema .andr-boot__bg{ background: radial-gradient(55% 55% at 50% 50%, rgba(255,240,200,0.12), transparent 75%); animation: andrBootFlicker 0.18s steps(2) infinite; }\n.andr-boot__count{ position: absolute; width: 16em; height: 16em; left: 50%; top: 50%; margin: -8em 0 0 -8em; animation: andrBootHide 0.01s linear 2.4s both; }\n.andr-boot__count svg{ position: absolute; top: 0; right: 0; bottom: 0; left: 0; width: 100%; height: 100%; fill: none; stroke: rgba(255,255,255,0.35); stroke-width: 0.6; }\n.andr-boot__count .andr-boot__sweep{ stroke: rgba(255,255,255,0.12); stroke-width: 88; stroke-dasharray: 276.5; stroke-dashoffset: 276.5; transform: rotate(-90deg); transform-origin: 50% 50%; animation: andrBootSweep 0.8s linear 3; }\n.andr-boot__count span{ position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: flex; align-items: center; justify-content: center; font-size: 8em; font-weight: 800; color: #f5f0e6; opacity: 0; animation: andrBootNum 0.8s linear both; }\n.andr-boot__count span:nth-of-type(1){ animation-delay: 0s; }\n.andr-boot__count span:nth-of-type(2){ animation-delay: 0.8s; }\n.andr-boot__count span:nth-of-type(3){ animation-delay: 1.6s; }\n.andr-boot--cinema .andr-boot__center{ opacity: 0; animation: andrBootShow 0.6s ease 2.4s both; }\n.andr-boot--cinema .andr-boot__icon{ animation: andrBootIn 0.9s cubic-bezier(.2,.9,.3,1.3) 2.4s both; }\n.andr-boot--preview{ z-index: 100000; }\n@keyframes andrBootFadeIn{ from{ opacity: 0; } to{ opacity: 1; } }\n@keyframes andrBootIn{ from{ transform: scale(0.4); opacity: 0; } to{ transform: scale(1); opacity: 1; } }\n@keyframes andrBootPulse{ 0%,100%{ transform: scale(1); } 50%{ transform: scale(1.06); } }\n@keyframes andrBootText{ from{ opacity: 0; letter-spacing: 0.9em; } to{ opacity: 1; letter-spacing: 0.35em; } }\n@keyframes andrBootBar{ 0%{ transform: translateX(-110%); } 100%{ transform: translateX(300%); } }\n@keyframes andrBootGlow{ from{ opacity: 0.6; transform: scale(1); } to{ opacity: 1; transform: scale(1.08); } }\n@keyframes andrBootSpin{ to{ transform: rotate(360deg); } }\n@keyframes andrBootFlicker{ 0%{ opacity: 0.85; } 100%{ opacity: 1; } }\n@keyframes andrBootSweep{ to{ stroke-dashoffset: 0; } }\n@keyframes andrBootNum{ 0%{ opacity: 0; } 2%, 98%{ opacity: 1; } 100%{ opacity: 0; } }\n@keyframes andrBootHide{ to{ opacity: 0; visibility: hidden; } }\n@keyframes andrBootShow{ to{ opacity: 1; } }\nbody.andr--lite .andr-boot *, .andr-boot--lite *{ animation-duration: 0.01s !important; animation-iteration-count: 1 !important; }\nbody.andr .andr-row--svc .scroll__body{ padding: 0.6em 0 0.4em; }\nbody.andr .andr-svc{\nflex: 0 0 auto;\nwidth: 16em;\nmargin-right: 1.1em;\ncursor: pointer;\n}\nbody.andr .andr-svc__in{\nposition: relative;\nheight: 9em;\nborder-radius: 1em;\noverflow: hidden;\ndisplay: flex;\nalign-items: center;\njustify-content: center;\nbox-shadow: 0 0.4em 1.2em rgba(0,0,0,0.35);\ntransition: transform 0.2s ease, box-shadow 0.2s ease;\n}\nbody.andr .andr-svc__in::before{\ncontent: '';\nposition: absolute; top: 0; right: 0; bottom: 0; left: 0;\nbackground: radial-gradient(120% 90% at 85% 0%, rgba(255,255,255,0.22), transparent 55%);\npointer-events: none;\n}\nbody.andr .andr-svc__name{ position: relative; color: #fff; font-size: 1.5em; font-weight: 800; text-align: center; padding: 0 0.6em; }\nbody.andr .andr-svc__logo{ position: relative; max-width: 62%; max-height: 42%; object-fit: contain; }\nbody.andr .andr-svc--mono .andr-svc__logo{ filter: brightness(0) invert(1); }\nbody.andr .andr-svc__label{ margin-top: 0.5em; font-size: 0.95em; opacity: 0.75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }\nbody.andr .andr-svc.focus .andr-svc__in,\nbody.andr .andr-svc:hover .andr-svc__in{ transform: scale(1.06); box-shadow: 0 0 0 0.2em #fff, 0 0.6em 1.8em rgba(0,0,0,0.5); }\nbody.andr.andr--nozoom .andr-svc.focus .andr-svc__in{ transform: none; }\nbody.andr .andr-svc-group{ font-size: 1.4em; font-weight: 700; margin: 1.2em 0 0.7em; }\nbody.andr .andr-svc-grid{ display: flex; flex-wrap: wrap; }\nbody.andr .andr-svc-grid .andr-svc{ width: calc(25% - 1.1em); margin-bottom: 1.1em; }\nbody.andr .andr-svc-grid .andr-svc__in{ height: auto; aspect-ratio: 16 / 9; }\n@supports not (aspect-ratio: 1){ body.andr .andr-svc-grid .andr-svc__in{ height: 0; padding-top: 56.25%; } body.andr .andr-svc-grid .andr-svc__in > *{ position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); } }\n@media (max-width: 900px){ body.andr .andr-svc-grid .andr-svc{ width: calc(50% - 1.1em); } }\n@media (max-width: 480px){ body.andr .andr-svc{ width: 12em; } body.andr .andr-svc__in{ height: 6.75em; } }\nbody.andr .andr-mine-ico{ display:inline-flex; width:1.3em; height:1.3em; margin-right:.45em; vertical-align:middle; }\nbody.andr .andr-mine-ico svg{ width:100%; height:100%; }\nbody.andr .andr-mine-glyph{ width:3em; height:3em; padding:.55em; }\nbody.andr .andr-mine-glyph svg{ width:100%; height:100%; }\nbody:not(.andr) .andr-logo, body:not(.andr) .andr-nav, body:not(.andr) .andr-avatar,\nbody:not(.andr) .andr-hero, body:not(.andr) .andr-row, body:not(.andr) .andr-stage,\nbody:not(.andr) .andr-bg, body:not(.andr) .andr-trailer, body:not(.andr) .andr-trailer-tap{ display: none !important; }\nbody.andr .andr-trailer-tap{\nposition: fixed; right: 1.2em; bottom: 1.2em; z-index: 60;\ndisplay: flex; align-items: center; gap: .5em;\npadding: .7em 1.2em; border-radius: 2em;\nbackground: rgba(20,20,26,.82); color: #fff; font-size: 1.1em; font-weight: 600;\nbox-shadow: 0 .4em 1.4em rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.14);\n-webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);\ncursor: pointer;\n}\nbody.andr .andr-trailer-tap svg{ width: 1.2em; height: 1.2em; }\n.andr-support{display:flex;align-items:center;gap:2em;flex-wrap:wrap;margin-top:1em}\n.andr-support__qr{flex:0 0 auto;width:15em;padding:.8em;background:#fff;border-radius:1.2em;box-shadow:0 0 2.4em rgba(var(--andr-accent-rgb,168,85,247),.35)}\n.andr-support__qr img{display:block;width:100%;height:auto}\n.andr-support__info{flex:1 1 14em;min-width:12em}\n.andr-support__hint{opacity:.75;margin-bottom:.4em}\n.andr-support__url{font-size:1.3em;font-weight:700;margin-bottom:1em;word-break:break-all}\nbody.andr-os-tizen *, body.andr-os-webos *, body.andr-os-orsay *, body.andr-os-netcast *{\n-webkit-backdrop-filter: none !important;\nbackdrop-filter: none !important;\n}\nbody.andr-perf-turbo .andr-stage{ display: none !important; }\nbody.andr-perf-turbo *, body.andr-perf-turbo *::before, body.andr-perf-turbo *::after{\n-webkit-filter: none !important;\nfilter: none !important;\n-webkit-mask-image: none !important;\nmask-image: none !important;\nwill-change: auto !important;\n}\nbody.andr-perf-turbo .card__img, body.andr-perf-turbo .andr-hero__bg{ image-rendering: auto; }\nbody.andr.andr-dev-touch .andr-btn{ min-height: 2.6em; }\nbody.andr.andr-dev-touch .andr-side__item{ min-height: 2.6em; }\nbody.andr.andr-dev-touch .andr-hero__arrow{ display: none; }\n@media (hover: none){\nbody.andr.andr-dev-touch .card.focus .card__view{ -webkit-transform: none; transform: none; }\n}\n@media screen and (max-height: 500px) and (orientation: landscape){\nbody.andr.andr-dev-phone .andr-hero{ min-height: 0 !important; height: 88vh !important; }\nbody.andr.andr-dev-phone .andr-hero__descr{ display: none; }\n}\nbody.andr .andr-ctrailer{\nposition: absolute; top: 0; left: 0; right: 0; bottom: 0;\noverflow: hidden; z-index: 4; opacity: 0;\nborder-radius: inherit; background: #000;\npointer-events: none;\ntransition: opacity 0.5s ease;\n}\nbody.andr .andr-ctrailer.playing{ opacity: 1; }\nbody.andr .andr-ctrailer iframe{ position: absolute; top: 50%; left: 50%; width: 100%; height: 100%; border: 0; pointer-events: none; }\nbody.andr .andr-ctrailer-on .card__view{ overflow: hidden; }\nbody.andr.andr--wide-big .items-line .card--wide{ width: calc((100vw - 3em - 3em) / 4); }\nbody.andr.andr--wide-small .items-line .card--wide{ width: calc((100vw - 3em - 5em) / 6); min-width: 12em; }\nbody.andr.andr--wide-mini .items-line .card--wide{ width: calc((100vw - 3em - 6em) / 7); min-width: 10em; }\nbody.andr.andr--wide-big .andr-wide{ width: calc((100vw - 3em - 4em) / 5); height: calc((100vw - 7em) / 5 * 0.58); }\nbody.andr.andr--wide-small .andr-wide{ width: calc((100vw - 3em - 6em) / 7); height: calc((100vw - 9em) / 7 * 0.58); min-width: 11em; min-height: 6.4em; }\nbody.andr.andr--wide-mini .andr-wide{ width: calc((100vw - 3em - 7em) / 8); height: calc((100vw - 10em) / 8 * 0.58); min-width: 9.5em; min-height: 5.5em; }\nbody.andr.andr--wide-small .card--wide .card__promo-title, body.andr.andr--wide-mini .card--wide .card__promo-title{ font-size: 0.9em; }\nbody.andr.andr--hero-medium .andr-hero{ height: 24em; }\nbody.andr.andr--hero-small .andr-hero{ height: 18em; }\nbody.andr.andr--hero-mini .andr-hero{ height: 13em; }\nbody.andr.andr--hero-medium .andr-hero__logo{ max-height: 6em; }\nbody.andr.andr--hero-small .andr-hero__logo{ max-height: 4.6em; }\nbody.andr.andr--hero-mini .andr-hero__logo{ max-height: 3.4em; }\nbody.andr.andr--hero-medium .andr-hero__descr{ -webkit-line-clamp: 2; }\nbody.andr.andr--hero-small .andr-hero__descr,\nbody.andr.andr--hero-mini .andr-hero__descr,\nbody.andr.andr--hero-mini .andr-hero__meta,\nbody.andr.andr--hero-mini .andr-hero__rates{ display: none; }\nbody.andr.andr--hero-small .andr-hero__body,\nbody.andr.andr--hero-mini .andr-hero__body{ top: 1em; bottom: 2.2em; }\nbody.andr.andr--hero-mini .andr-hero__buttons{ font-size: 0.85em; }\nbody.andr.andr--heroshape-card .andr-hero{\nmargin: 0 1.5em calc(1.6em * var(--andr-gap));\nborder-radius: calc(var(--andr-radius) + 0.6em);\nborder: 1px solid var(--andr-line);\nbackground: rgba(var(--andr-surface-rgb), 0.6);\n}\nbody.andr.andr--heroshape-card .andr-hero__bg,\nbody.andr.andr--heroshape-card:not(.andr--light) .andr-hero__bg{\ndisplay: block; left: 0;\n-webkit-mask-image: none; mask-image: none;\n}\nbody.andr.andr--heroshape-card:not(.andr--light) .andr-hero::after{\nbackground: linear-gradient(90deg, rgba(8,6,14,0.85) 0%, rgba(8,6,14,0.55) 36%, rgba(8,6,14,0.05) 70%), linear-gradient(0deg, rgba(8,6,14,0.6) 0%, rgba(8,6,14,0) 40%);\n}\nbody.andr.andr--heroshape-card.andr--stage-hero .andr-stage__img.visible{ opacity: 0.2; }";

    /* =====================================================================
       Small helpers
       ===================================================================== */

    function esc(str) {
        return String(str === undefined || str === null ? '' : str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /** Native 'hover:enter' — reaches both jQuery and Lampa's own element listeners. */
    function fire(el) {
        if (!el) return;
        if (Lampa.Utils && Lampa.Utils.trigger) Lampa.Utils.trigger(el, 'hover:enter');
        else $(el).trigger('hover:enter');
    }

    function tr(key) { return Lampa.Lang.translate(key); }

    function sget(name, def) { return Lampa.Storage.get(name, def); }
    function sset(name, val) { Lampa.Storage.set(name, val); }

    function obj(v) { return v && typeof v === 'object' && !(v instanceof Array) ? v : {}; }

    function dateShift(days) {
        var d = new Date(Date.now() + days * 86400000);
        var m = d.getMonth() + 1, day = d.getDate();
        return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
    }

    function year(card) {
        return ((card.release_date || card.first_air_date || '') + '').slice(0, 4);
    }

    function permit() {
        return (Lampa.Account && Lampa.Account.Permit) || {};
    }

    /** Settings of ANDRPROD are kept per CUB profile (or "default" without an account). */
    function profileKey() {
        var p = permit();
        try {
            if (p.access && p.profile && p.profile.id) return 'p' + p.profile.id;
        } catch (e) { }
        return 'default';
    }

    function onEnter(el, fn) {
        $(el).on('hover:enter', function (e) { fn.call(this, e); });
        return el;
    }

    function genres(card) {
        try {
            var type = card.name || card.original_name ? 'tv' : 'movie';
            return Lampa.Api.sources.tmdb.getGenresNameFromIds(type, card.genre_ids || []).slice(0, 2).join(', ');
        } catch (e) { return ''; }
    }

    function runtime(d) {
        var min = d.runtime || (d.episode_run_time && d.episode_run_time[0]) || 0;
        if (!min && d.number_of_seasons) return tr('andr_seasons') + ': ' + d.number_of_seasons;
        if (!min) return '';
        var h = Math.floor(min / 60), m = min % 60;
        return (h ? h + ' ' + tr('andr_h') + ' ' : '') + (m ? m + ' ' + tr('andr_m') : '');
    }

    /** Official title logo (TMDB images) for a card; calls done(url) only when one exists. */
    function titleLogo(card, size, done) {
        var type = card.media_type === 'tv' || card.name || card.original_name ? 'tv' : 'movie';
        var lang = sget('language', 'ru');
        Lampa.Api.sources.tmdb.get(type + '/' + card.id + '/images?include_image_language=' + lang + ',en,null', {}, function (json) {
            if (!json || !json.logos || !json.logos.length) return;
            var pick = json.logos.filter(function (l) { return l.iso_639_1 === lang; })[0] || json.logos.filter(function (l) { return l.iso_639_1 === 'en'; })[0] || json.logos[0];
            if (!pick || !pick.file_path || /\.svg$/i.test(pick.file_path)) return;
            done(Lampa.TMDB.image('t/p/' + size + pick.file_path));
        }, function () { }, { life: 1000 * 60 * 60 * 24 * 7 });
    }

    function backdrop(card, size) {
        var path = card.backdrop_path || card.poster_path;
        return path ? Lampa.TMDB.image('t/p/' + (size || 'w1280') + path) : '';
    }

    function poster(card) {
        return card.poster_path ? Lampa.TMDB.image('t/p/w300' + card.poster_path) : (card.img || '');
    }

    function openCard(card) {
        Lampa.Router.call('full', card);
    }

    /** Blue Button (the author's source plugin) component id, or '' when it is not installed. */
    var BB_ID = 'blue_button_next_v2_aggregator';
    function blueButton() {
        try { if (window.BB8 && window.BB8.COMPONENT_ID) return String(window.BB8.COMPONENT_ID); } catch (e) { }
        try { if (Lampa.Component && Lampa.Component.get && Lampa.Component.get(BB_ID)) return BB_ID; } catch (e) { }
        return '';
    }

    /**
     * «Watch»: straight to Blue Button's source list when it is installed;
     * otherwise opens the card and presses Lampa's own watch button there.
     */
    function watchCard(card) {
        if (!card) return;
        var id = blueButton();
        if (id) {
            Lampa.Activity.push({ url: '', title: card.title || card.name || 'BLUE-BUTTON', component: id, movie: card, page: 1 });
            return;
        }
        var done = false;
        var stop = function () { done = true; try { Lampa.Listener.remove('full', on); } catch (e) { } };
        var on = function (e) {
            if (done || !e || (e.type !== 'complite' && e.type !== 'complete')) return;
            stop();
            setTimeout(function () {
                try {
                    var r = e.object.activity.render();
                    var b = r.find('.button--play, .view--online, .view--torrent').filter(':visible').first();
                    if (b.length) b.trigger('hover:enter');
                } catch (x) { }
            }, 350);
        };
        Lampa.Listener.follow('full', on);
        setTimeout(function () { if (!done) stop(); }, 15000);
        openCard(card);
    }

    /** Minimal emitter compatible with Lampa's Emit interface (use/emit). */
    function Emitter() { this.components = []; }
    Emitter.prototype.use = function (m) { if (this.components.indexOf(m) < 0) this.components.push(m); };
    Emitter.prototype.emit = function (name) {
        var args = Array.prototype.slice.call(arguments, 1);
        var fn = 'on' + name.charAt(0).toUpperCase() + name.slice(1);
        var self = this;
        this.components.forEach(function (c) { if (typeof c[fn] === 'function') c[fn].apply(self, args); });
    };

    /* =====================================================================
       Icons (stroke icons, currentColor)
       ===================================================================== */

    function ic(path, vb) {
        return '<svg viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">' + path + '</svg>';
    }

    var I = {
        home: ic('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
        film: ic('<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M7 5l2 4M12 5l2 4M17 5l2 4"/>'),
        series: ic('<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 9h10M7 13h6"/>'),
        anime: ic('<path d="M5 4l3 4h8l3-4v9a7 7 0 0 1-14 0z"/><circle cx="9.5" cy="13" r="1"/><circle cx="14.5" cy="13" r="1"/><path d="M11 16.5h2"/>'),
        cartoon: ic('<circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="6.5" r="2.5"/><circle cx="12" cy="13" r="7"/><circle cx="9.5" cy="12" r=".6"/><circle cx="14.5" cy="12" r=".6"/><path d="M10.5 15.5c.8.7 2.2.7 3 0"/>'),
        tv: ic('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 3 4 4 4-4"/>'),
        live: ic('<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>'),
        user: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
        bookmark: ic('<path d="M6 3h12v18l-6-4-6 4z"/>'),
        heart: ic('<path d="M12 20.5s-8-4.7-8-10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.6c0 5.6-8 10.3-8 10.3z"/>'),
        history: ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'),
        list: ic('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
        play: ic('<path d="M7 4v16l13-8z" fill="currentColor"/>'),
        playo: ic('<circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l5.5-3.5z"/>'),
        download: ic('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'),
        sync: ic('<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M4 4v4h4M20 20v-4h-4"/>'),
        bell: ic('<path d="M6 9a6 6 0 1 1 12 0c0 5 2 7 2 7H4s2-2 2-7M10 20a2 2 0 0 0 4 0"/>'),
        crown: ic('<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'),
        palette: ic('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-1.2-1-1.5-1-2.6 0-.9.7-1.7 1.7-1.7H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>'),
        layout: ic('<rect x="3" y="3" width="18" height="6" rx="1.5"/><rect x="3" y="12" width="18" height="4" rx="1.5"/><path d="M3 20h18"/>'),
        info: ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'),
        plus: ic('<path d="M12 5v14M5 12h14"/>'),
        check: ic('<path d="m5 12 5 5 9-10"/>'),
        puzzle: ic('<path d="M9 4h3a2 2 0 1 1 4 0h3v5a2 2 0 1 1 0 4v6h-5a2 2 0 1 0-4 0H5v-5a2 2 0 1 0 0-4V4z"/>'),
        trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
        power: ic('<path d="M12 3v9"/><path d="M6.3 6.3a8 8 0 1 0 11.4 0"/>'),
        dice: ic('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="8" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8" cy="16" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/>'),
        brush: ic('<path d="M14 4l6 6-8.5 8.5a3 3 0 0 1-4.2 0l-1.8-1.8a3 3 0 0 1 0-4.2z"/><path d="M4 20c1.5 0 3-1 3-3"/>'),
        cards: ic('<rect x="3" y="4" width="7" height="10" rx="1.5"/><rect x="14" y="4" width="7" height="10" rx="1.5"/><path d="M3 18h7M14 18h7"/>'),
        motion: ic('<path d="M4 12h9M4 7h5M4 17h5"/><circle cx="17" cy="12" r="3"/>'),
        left: ic('<path d="m15 5-7 7 7 7"/>'),
        right: ic('<path d="m9 5 7 7-7 7"/>'),
        up: ic('<path d="m5 15 7-7 7 7"/>'),
        down: ic('<path d="m5 9 7 7 7-7"/>'),
        chev: ic('<path d="m6 9 6 6 6-6"/>'),
        fire: ic('<path d="M12 3s5 4.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 1.5-4s.5 2.5 2.5 2.5C11 8 12 3 12 3z"/>'),
        trend: ic('<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
        star: ic('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>'),
        layers: ic('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
        smile: ic('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>'),
        grid: ic('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
        calendar: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
        edit: ic('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>'),
        reset: ic('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
        eye: ic('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
        eyeoff: ic('<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>'),
        logo: '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="andrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--andr-accent-2)"/><stop offset="1" stop-color="var(--andr-accent)"/></linearGradient></defs><path d="M10 6.5c0-2.3 2.5-3.7 4.5-2.5l26 16.5c1.8 1.2 1.8 3.8 0 5L14.5 42c-2 1.2-4.5-.2-4.5-2.5z" fill="url(#andrg)"/><path d="M17 15.5v17L31 24z" fill="#0a0812" opacity=".55"/></svg>'
    };

    /* =====================================================================
       Translations (ru / uk / en, other languages fall back to en in Lampa)
       ===================================================================== */

    var LANG = {
        andr_home: ['Главная', 'Головна', 'Home'],
        andr_movies: ['Фильмы', 'Фільми', 'Movies'],
        andr_series: ['Сериалы', 'Серіали', 'Series'],
        andr_anime: ['Аниме', 'Аніме', 'Anime'],
        andr_cartoons: ['Мультфильмы', 'Мультфільми', 'Cartoons'],
        andr_tvonline: ['ТВ онлайн', 'ТБ онлайн', 'Live TV'],
        andr_streams: ['Трансляции', 'Трансляції', 'Streams'],
        andr_watch: ['Смотреть', 'Дивитися', 'Watch'],
        andr_to_list: ['В список', 'У список', 'Add to list'],
        andr_in_list: ['В списке', 'У списку', 'In list'],
        andr_details: ['Подробнее', 'Детальніше', 'Details'],
        andr_see_all: ['Смотреть всё', 'Дивитись усі', 'See all'],
        andr_chip_new: ['Новинки', 'Новинки', 'New'],
        andr_chip_popular: ['Популярное', 'Популярне', 'Popular'],
        andr_chip_top: ['Высокий рейтинг', 'Високий рейтинг', 'Top rated'],
        andr_chip_collections: ['Коллекции', 'Колекції', 'Collections'],
        andr_chip_genres: ['По жанрам', 'За жанрами', 'By genre'],
        andr_chip_picks: ['Подборки', 'Підбірки', 'Picks'],
        andr_chip_soon: ['Скоро', 'Незабаром', 'Coming soon'],
        andr_popular_on: ['Популярное на', 'Популярне на', 'Popular on'],
        andr_pf_ua: ['Украинские платформы', 'Українські платформи', 'Ukrainian platforms'],
        andr_pf_world: ['Международные платформы', 'Міжнародні платформи', 'International platforms'],
        andr_pf_ru: ['Русскоязычные платформы', 'Російськомовні платформи', 'Russian-language platforms'],
        andr_pf_region: ['регион', 'регіон', 'region'],
        andr_layout: ['Форма карточек (везде)', 'Форма карток (всюди)', 'Card shape (everywhere)'],
        andr_layout_wide: ['Горизонтальные (кадр + логотип)', 'Горизонтальні (кадр + логотип)', 'Horizontal (still + logo)'],
        andr_layout_poster: ['Вертикальные (постеры)', 'Вертикальні (постери)', 'Vertical (posters)'],
        andr_hero_size: ['Главный баннер: размер', 'Головний банер: розмір', 'Main banner: size'],
        andr_hero_size_text: ['Большой баннер вверху главной. Чем меньше, тем выше поднимаются ряды с фильмами', 'Великий банер угорі головної. Що менший, то вище піднімаються ряди з фільмами', 'The big banner on top of home. Smaller lifts the rows up'],
        andr_hero_big: ['Большой', 'Великий', 'Big'],
        andr_hero_medium: ['Средний', 'Середній', 'Medium'],
        andr_hero_small: ['Маленький', 'Маленький', 'Small'],
        andr_hero_mini: ['Мини', 'Міні', 'Mini'],
        andr_hero_shape: ['Главный баннер: форма', 'Головний банер: форма', 'Main banner: shape'],
        andr_hero_full: ['На всю ширину', 'На всю ширину', 'Full width'],
        andr_hero_card: ['Карточка с углами', 'Картка з кутами', 'Rounded card'],
        andr_wide_size: ['Размер горизонтальных карточек', 'Розмір горизонтальних карток', 'Wide card size'],
        andr_wide_size_text: ['Чем меньше, тем больше карточек помещается в ряд', 'Що менші, то більше карток вміщується в ряд', 'Smaller cards fit more in a row'],
        andr_wide_big: ['Большие · 4', 'Великі · 4', 'Big · 4'],
        andr_wide_normal: ['Средние · 5', 'Середні · 5', 'Medium · 5'],
        andr_wide_small: ['Маленькие · 6', 'Маленькі · 6', 'Small · 6'],
        andr_wide_mini: ['Мини · 7', 'Міні · 7', 'Mini · 7'],
        andr_s_omdb: ['Ключ OMDb (рейтинг IMDb)', 'Ключ OMDb (рейтинг IMDb)', 'OMDb key (IMDb rating)'],
        andr_s_omdb_d: ['Бесплатно: omdbapi.com/apikey.aspx. Без ключа рейтинг IMDb берётся с imdbapi.dev, если он доступен в вашей сети.', 'Безкоштовно: omdbapi.com/apikey.aspx. Без ключа рейтинг IMDb береться з imdbapi.dev, якщо він доступний у вашій мережі.', 'Free: omdbapi.com/apikey.aspx. Without a key the IMDb rating comes from imdbapi.dev when reachable.'],
        andr_s_kp: ['Ключ Kinopoisk API (рейтинг КП)', 'Ключ Kinopoisk API (рейтинг КП)', 'Kinopoisk API key (KP rating)'],
        andr_s_kp_d: ['Бесплатно: kinopoiskapiunofficial.tech. Даёт рейтинги КиноПоиска и IMDb.', 'Безкоштовно: kinopoiskapiunofficial.tech. Дає рейтинги КіноПошуку та IMDb.', 'Free: kinopoiskapiunofficial.tech. Gives Kinopoisk and IMDb ratings.'],
        andr_popular_now: ['Популярное сейчас', 'Популярне зараз', 'Popular now'],
        andr_pf_site: ['по данным сайта', 'за даними сайту', 'from the website'],
        andr_pf_originals: ['сериалы сервиса', 'серіали сервісу', 'own series'],
        andr_r_ua_movies: ['Новинки украинского кино', 'Новинки українського кіно', 'New Ukrainian movies'],
        andr_r_ua_tv: ['Украинские сериалы', 'Українські серіали', 'Ukrainian series'],
        andr_r_ru_movies: ['Новинки российского кино', 'Новинки російського кіно', 'New Russian movies'],
        andr_r_ru_tv: ['Российские сериалы', 'Російські серіали', 'Russian series'],
        andr_r_us_movies: ['Новинки кино США', 'Новинки кіно США', 'New US movies'],
        andr_r_eu_movies: ['Европейское кино', 'Європейське кіно', 'European cinema'],
        andr_r_kr_tv: ['Корейские дорамы', 'Корейські дорами', 'Korean dramas'],
        andr_r_tr_tv: ['Турецкие сериалы', 'Турецькі серіали', 'Turkish series'],
        andr_r_year_hits: ['Хиты года', 'Хіти року', 'Hits of the year'],
        andr_t_ua: ['Украинские стриминги и каналы', 'Українські стрімінги та канали', 'Ukrainian streaming & channels'],
        andr_t_ru: ['Российские стриминги', 'Російські стрімінги', 'Russian streaming'],
        andr_t_world: ['Мировые стриминги', 'Світові стрімінги', 'Global streaming'],
        andr_t_studios: ['Киностудии', 'Кіностудії', 'Film studios'],
        andr_t_kids: ['Детские каналы', 'Дитячі канали', 'Kids channels'],
        andr_t_mine: ['Мои сервисы', 'Мої сервіси', 'My services'],
        andr_cz_services: ['Стриминги', 'Стрімінги', 'Streaming'],
        andr_cz_menu: ['Меню и логотип', 'Меню і логотип', 'Menu and logo'],
        andr_mine_svc_text: ['Нажмите на сервис: скрыть, переставить, переименовать, свой логотип или цвет плитки. Галочка — показывается.', 'Натисніть на сервіс: сховати, переставити, перейменувати, свій логотип або колір плитки. Галочка — показується.', 'Select a service to hide, move, rename it or set its own logo or tile colour. Checked = shown.'],
        andr_mine_row: ['Ряд на главной', 'Ряд на головній', 'Row on home'],
        andr_mine_show: ['Показывать', 'Показувати', 'Show'],
        andr_mine_hide: ['Скрыть', 'Сховати', 'Hide'],
        andr_mine_left: ['← Раньше', '← Раніше', '← Earlier'],
        andr_mine_right: ['Позже →', 'Пізніше →', 'Later →'],
        andr_mine_rename: ['Переименовать', 'Перейменувати', 'Rename'],
        andr_mine_logo: ['Свой логотип', 'Свій логотип', 'Own logo'],
        andr_mine_color: ['Цвет плитки', 'Колір плитки', 'Tile colour'],
        andr_mine_reset: ['Сбросить', 'Скинути', 'Reset'],
        andr_mine_delete: ['Удалить', 'Видалити', 'Delete'],
        andr_mine_add: ['Добавить свой сервис', 'Додати свій сервіс', 'Add own service'],
        andr_mine_add_name: ['Название сервиса', 'Назва сервісу', 'Service name'],
        andr_mine_add_net: ['ID сети TMDB (необязательно, например 213 = Netflix)', 'ID мережі TMDB (необов\'язково, напр. 213 = Netflix)', 'TMDB network ID (optional, e.g. 213 = Netflix)'],
        andr_mine_reset_all: ['Сбросить всё в этом разделе', 'Скинути все в цьому розділі', 'Reset everything here'],
        andr_mine_logo_row: ['Логотип в шапке', 'Логотип у шапці', 'Header logo'],
        andr_mine_logo_text: ['Текст', 'Текст', 'Text'],
        andr_mine_logo_img: ['Своя картинка', 'Своя картинка', 'Own picture'],
        andr_mine_logo_ver: ['Версия', 'Версія', 'Version'],
        andr_mine_menu_row: ['Пункты меню', 'Пункти меню', 'Menu items'],
        andr_mine_menu_text: ['Нажмите на пункт: переименовать, сменить иконку, переставить', 'Натисніть на пункт: перейменувати, змінити іконку, переставити', 'Select an item to rename it, change its icon or move it'],
        andr_mine_icon: ['Иконка', 'Іконка', 'Icon'],
        andr_mine_quick: ['Быстрый доступ', 'Швидкий доступ', 'Quick access'],
        andr_mine_quick_text: ['Плитки 16:9 на главной: скрыть или переставить', 'Плитки 16:9 на головній: сховати або переставити', '16:9 tiles on home: hide or move'],
        andr_services: ['Стриминги', 'Стрімінги', 'Streaming'],
        andr_t_site: ['Популярное на сайте', 'Популярне на сайті', 'Popular on the website'],
        andr_t_new_tv: ['Новые сериалы', 'Нові серіали', 'New series'],
        andr_t_pop_tv: ['Популярные сериалы', 'Популярні серіали', 'Popular series'],
        andr_t_best_tv: ['Лучшие сериалы', 'Найкращі серіали', 'Best series'],
        andr_t_pop_movies: ['Популярные фильмы', 'Популярні фільми', 'Popular movies'],
        andr_t_new_movies: ['Новинки', 'Новинки', 'New releases'],
        andr_t_best_movies: ['Лучшие фильмы', 'Найкращі фільми', 'Best movies'],
        andr_t_studio_tv: ['Сериалы студии', 'Серіали студії', 'Studio series'],
        andr_t_originals: ['Оригинальные сериалы', 'Оригінальні серіали', 'Original series'],
        andr_r_horror_new: ['Свежие ужасы', 'Свіжі жахи', 'Fresh horror'],
        andr_r_comedy_new: ['Новые комедии', 'Нові комедії', 'New comedies'],
        andr_r_scifi: ['Фантастика последних лет', 'Фантастика останніх років', 'Recent sci-fi'],
        andr_r_crime_tv: ['Криминальные сериалы', 'Кримінальні серіали', 'Crime series'],
        andr_r_mini_tv: ['Мини-сериалы на вечер', 'Мінісеріали на вечір', 'Miniseries for tonight'],
        andr_r_docs: ['Документальное кино', 'Документальне кіно', 'Documentaries'],
        andr_r_90s: ['Классика 90-х', 'Класика 90-х', '90s classics'],
        andr_r_2010s: ['Лучшее 2010-х', 'Найкраще 2010-х', 'Best of the 2010s'],
        andr_r_gb_tv: ['Британские сериалы', 'Британські серіали', 'British series'],
        andr_r_es_tv: ['Испанские сериалы', 'Іспанські серіали', 'Spanish series'],
        andr_r_soon: ['Скоро в кино', 'Скоро в кіно', 'Coming soon'],
        andr_r_anime_new: ['Новое аниме', 'Нове аніме', 'New anime'],
        andr_pf_nodata_title: ['Нет открытых данных', 'Немає відкритих даних', 'No open data'],
        andr_pf_nodata_text: ['TMDB/JustWatch не публикует каталог этого сервиса. Нажмите, чтобы подключить свой источник (URL JSON в формате TMDB).', 'TMDB/JustWatch не публікує каталог цього сервісу. Натисніть, щоб підключити власне джерело (URL JSON у форматі TMDB).', 'TMDB/JustWatch does not publish this service catalog. Press to connect your own source (JSON URL in TMDB format).'],
        andr_pf_error: ['Источник недоступен', 'Джерело недоступне', 'Source unavailable'],
        andr_pf_error_text: ['Не удалось загрузить данные. Проверьте сеть или адрес источника.', 'Не вдалося завантажити дані. Перевірте мережу або адресу джерела.', 'Failed to load data. Check the network or the source URL.'],
        andr_twitch_title: ['Популярные трансляции Twitch', 'Популярні трансляції Twitch', 'Popular Twitch streams'],
        andr_twitch_connect: ['Подключите Twitch', 'Підключіть Twitch', 'Connect Twitch'],
        andr_twitch_connect_text: ['Для официального Twitch API нужен Client ID и токен (или Client Secret). Нажмите, чтобы открыть настройки ANDRPROD.', 'Для офіційного Twitch API потрібні Client ID і токен (або Client Secret). Натисніть, щоб відкрити налаштування ANDRPROD.', 'The official Twitch API needs a Client ID and a token (or Client Secret). Press to open ANDRPROD settings.'],
        andr_viewers: ['зрителей', 'глядачів', 'viewers'],
        andr_load_more: ['Загрузить ещё', 'Завантажити ще', 'Load more'],
        andr_language: ['Язык', 'Мова', 'Language'],
        andr_all: ['Все', 'Усі', 'All'],
        andr_profile: ['Мой профиль', 'Мій профіль', 'My profile'],
        andr_bookmarks: ['Закладки', 'Закладки', 'Bookmarks'],
        andr_history: ['История просмотра', 'Історія перегляду', 'Watch history'],
        andr_lists: ['Мои списки', 'Мої списки', 'My lists'],
        andr_continue: ['Продолжить просмотр', 'Продовжити перегляд', 'Continue watching'],
        andr_downloads: ['Загрузки', 'Завантаження', 'Downloads'],
        andr_sync: ['Синхронизация', 'Синхронізація', 'Sync'],
        andr_notifications: ['Уведомления', 'Сповіщення', 'Notifications'],
        andr_subscription: ['Подписка', 'Підписка', 'Subscription'],
        andr_nav_items: ['Пункты верхнего меню (отметьте нужные)', 'Пункти верхнього меню (позначте потрібні)', 'Top menu items (tick the ones you need)'],
        andr_customize: ['Кастомизация', 'Кастомізація', 'Customization'],
        andr_home_layout: ['Умная главная', 'Розумна головна', 'Smart home'],
        andr_edit_profile: ['Редактировать профиль', 'Редагувати профіль', 'Edit profile'],
        andr_to_lists: ['К спискам', 'До списків', 'Go to lists'],
        andr_online: ['В сети', 'У мережі', 'Online'],
        andr_offline: ['Не в сети', 'Не в мережі', 'Offline'],
        andr_guest: ['Гость', 'Гість', 'Guest'],
        andr_name: ['Имя', "Ім'я", 'Name'],
        andr_nick: ['Никнейм', 'Нікнейм', 'Nickname'],
        andr_avatar_url: ['Фото профиля (URL)', 'Фото профілю (URL)', 'Profile photo (URL)'],
        andr_avatar_file: ['Фото из файлов / галереи', 'Фото з файлів / галереї', 'Photo from files / gallery'],
        andr_avatar_file_text: ['Выбрать изображение на устройстве', 'Вибрати зображення на пристрої', 'Pick an image on this device'],
        andr_avatar_remove: ['Убрать фото', 'Прибрати фото', 'Remove photo'],
        andr_avatar_local: ['Своё фото', 'Власне фото', 'Own photo'],
        andr_avatar_saved: ['Фото профиля обновлено', 'Фото профілю оновлено', 'Profile photo updated'],
        andr_avatar_fail: ['Не удалось открыть изображение', 'Не вдалося відкрити зображення', 'Could not open the image'],
        andr_open_all: ['Открыть полностью', 'Відкрити повністю', 'Open full list'],
        andr_empty: ['Здесь пока пусто', 'Тут поки порожньо', 'Nothing here yet'],
        andr_friends: ['Друзья', 'Друзі', 'Friends'],
        andr_cub_profile: ['Сменить профиль CUB', 'Змінити профіль CUB', 'Switch CUB profile'],
        andr_cub_account: ['Аккаунт CUB', 'Акаунт CUB', 'CUB account'],
        andr_cub_none: ['Вход в CUB не выполнен — закладки и история хранятся только на этом устройстве.', 'Вхід у CUB не виконано — закладки та історія зберігаються лише на цьому пристрої.', 'Not signed in to CUB — bookmarks and history are stored only on this device.'],
        andr_cub_sync_on: ['Синхронизация включена: закладки, история и таймкоды синхронизируются через CUB.', 'Синхронізацію увімкнено: закладки, історія й таймкоди синхронізуються через CUB.', 'Sync is on: bookmarks, history and timecodes sync through CUB.'],
        andr_cub_sync_off: ['Вы вошли в CUB, но синхронизация выключена в настройках аккаунта.', 'Ви увійшли в CUB, але синхронізацію вимкнено в налаштуваннях акаунта.', 'Signed in to CUB, but sync is turned off in account settings.'],
        andr_open_account: ['Настройки аккаунта', 'Налаштування акаунта', 'Account settings'],
        andr_premium_on: ['CUB Premium активен, осталось дней:', 'CUB Premium активний, залишилось днів:', 'CUB Premium is active, days left:'],
        andr_premium_off: ['CUB Premium не активен.', 'CUB Premium не активний.', 'CUB Premium is not active.'],
        andr_premium_more: ['О CUB Premium', 'Про CUB Premium', 'About CUB Premium'],
        andr_torrserver: ['Загрузки работают через TorrServer — список торрентов, добавленных в ваш сервер.', 'Завантаження працюють через TorrServer — список торентів, доданих у ваш сервер.', 'Downloads work through TorrServer — the list of torrents added to your server.'],
        andr_torrserver_open: ['Мои торренты', 'Мої торенти', 'My torrents'],
        andr_torrserver_settings: ['Настроить TorrServer', 'Налаштувати TorrServer', 'Set up TorrServer'],
        andr_torrents_off: ['Торренты отключены в этой сборке Lampa.', 'Торенти вимкнено в цій збірці Lampa.', 'Torrents are disabled in this Lampa build.'],
        andr_notice_text: ['Уведомления Lampa и CUB: новые серии, озвучки и сообщения.', 'Сповіщення Lampa і CUB: нові серії, озвучки та повідомлення.', 'Lampa and CUB notifications: new episodes, voiceovers and messages.'],
        andr_notice_open: ['Открыть уведомления', 'Відкрити сповіщення', 'Open notifications'],
        andr_theme: ['Тема', 'Тема', 'Theme'],
        andr_theme_dark: ['Тёмная', 'Темна', 'Dark'],
        andr_theme_light: ['Светлая', 'Світла', 'Light'],
        andr_theme_system: ['Системная', 'Системна', 'System'],
        andr_palette: ['Цвет акцента', 'Колір акценту', 'Accent color'],
        andr_c_violet: ['Фиолетовый', 'Фіолетовий', 'Violet'],
        andr_c_blue: ['Синий', 'Синій', 'Blue'],
        andr_c_cyan: ['Голубой', 'Блакитний', 'Cyan'],
        andr_c_green: ['Зелёный', 'Зелений', 'Green'],
        andr_c_orange: ['Оранжевый', 'Помаранчевий', 'Orange'],
        andr_c_pink: ['Розовый', 'Рожевий', 'Pink'],
        andr_c_custom: ['Свой цвет', 'Свій колір', 'Custom'],
        andr_background: ['Фон', 'Фон', 'Background'],
        andr_bg_default: ['Стандартный', 'Стандартний', 'Default'],
        andr_bg_space: ['Космос', 'Космос', 'Space'],
        andr_bg_mountains: ['Горы', 'Гори', 'Mountains'],
        andr_bg_cinema: ['Кинематографический', 'Кінематографічний', 'Cinematic'],
        andr_bg_abstract: ['Абстрактный', 'Абстрактний', 'Abstract'],
        andr_bg_custom: ['Своё изображение', 'Власне зображення', 'Custom image'],
        andr_cards: ['Карточки', 'Картки', 'Cards'],
        andr_cards_modern: ['Современные', 'Сучасні', 'Modern'],
        andr_cards_minimal: ['Минималистичные', 'Мінімалістичні', 'Minimal'],
        andr_cards_classic: ['Классические', 'Класичні', 'Classic'],
        andr_radius: ['Скругление карточек', 'Заокруглення карток', 'Card radius'],
        andr_glow: ['Интенсивность свечения', 'Інтенсивність світіння', 'Glow intensity'],
        andr_panel: ['Прозрачность панелей', 'Прозорість панелей', 'Panel opacity'],
        andr_poster: ['Размер постеров', 'Розмір постерів', 'Poster size'],
        andr_density: ['Плотность интерфейса', 'Щільність інтерфейсу', 'Density'],
        andr_density_compact: ['Компактная', 'Компактна', 'Compact'],
        andr_density_normal: ['Обычная', 'Звичайна', 'Normal'],
        andr_density_comfortable: ['Просторная', 'Простора', 'Comfortable'],
        andr_anim: ['Анимации', 'Анімації', 'Animations'],
        andr_anim_speed: ['Скорость анимаций', 'Швидкість анімацій', 'Animation speed'],
        andr_on: ['Вкл', 'Увімк', 'On'],
        andr_off: ['Выкл', 'Вимк', 'Off'],
        andr_reset_style: ['Сбросить оформление', 'Скинути оформлення', 'Reset appearance'],
        andr_reset_done: ['Оформление сброшено', 'Оформлення скинуто', 'Appearance reset'],
        andr_layout_text: ['Скрывайте, показывайте и переставляйте подборки главной. Порядок сохраняется отдельно для каждого профиля.', 'Приховуйте, показуйте й переставляйте підбірки головної. Порядок зберігається окремо для кожного профілю.', 'Hide, show and reorder home rows. The order is saved per profile.'],
        andr_layout_empty: ['Откройте главную один раз, чтобы получить список подборок.', 'Відкрийте головну один раз, щоб отримати список підбірок.', 'Open the home screen once to get the list of rows.'],
        andr_layout_reset: ['Стандартный порядок', 'Стандартний порядок', 'Default order'],
        andr_layout_saved: ['Главная обновится при возврате на неё', 'Головна оновиться при поверненні на неї', 'Home will refresh when you return to it'],
        andr_settings: ['ANDRPROD', 'ANDRPROD', 'ANDRPROD'],
        andr_s_enable: ['Включить интерфейс ANDRPROD', 'Увімкнути інтерфейс ANDRPROD', 'Enable ANDRPROD interface'],
        andr_s_enable_text: ['после переключения Lampa перезапустится', 'після перемикання Lampa перезапуститься', 'Lampa restarts after switching'],
        andr_s_restart: ['Lampa перезапускается…', 'Lampa перезапускається…', 'Restarting Lampa…'],
        andr_trailer_tap: ['Трейлер', 'Трейлер', 'Trailer'],
        andr_s_region: ['Регион стриминговых подборок', 'Регіон стрімінгових підбірок', 'Streaming rows region'],
        andr_s_plugins: ['Другие интерфейсы и плагины', 'Інші інтерфейси та плагіни', 'Other interfaces and plugins'],
        andr_pl_ifaces: ['Другие интерфейсы', 'Інші інтерфейси', 'Other interfaces'],
        andr_pl_ifaces_text: ['Плагины, которые меняют вид Lampa (темы, Netflix/Apple TV-стили и т. п.). Вместе с ANDRPROD они могут спорить за оформление. С автовыключением ANDRPROD выключает все другие интерфейсы и плагины-подборки (ряды на главной) — по коду и по названию. Ваши плагины (fikus-sup4ik, Blue Button) не трогаются никогда. Ничего не удаляет. Включить обратно можно кнопкой у плагина; если плагин попал сюда по ошибке, нажмите «Не интерфейс».', 'Плагіни, що змінюють вигляд Lampa (теми, Netflix/Apple TV-стилі тощо). Разом з ANDRPROD вони можуть конфліктувати за оформлення. З автовимкненням ANDRPROD вимикає всі інші інтерфейси і плагіни-добірки (ряди на головній) — за кодом і за назвою. Ваші плагіни (fikus-sup4ik, Blue Button) не чіпаються ніколи. Нічого не видаляє. Увімкнути назад можна кнопкою біля плагіна; якщо плагін потрапив сюди помилково, натисніть «Не інтерфейс».', 'Plugins that change how Lampa looks (themes, Netflix/Apple TV styles…). They may fight with ANDRPROD over the design. With auto turn-off ANDRPROD switches off all other interfaces and collection plugins (home rows), by code and by name. The author’s own plugins (fikus-sup4ik, Blue Button) are never touched. Nothing is deleted. Turn one back on with its button; if a plugin is here by mistake, press «Not an interface».'],
        andr_pl_others: ['Остальные плагины', 'Інші плагіни', 'Other plugins'],
        andr_pl_is_iface: ['Это интерфейс', 'Це інтерфейс', 'It is an interface'],
        andr_pl_not_iface: ['Не интерфейс', 'Не інтерфейс', 'Not an interface'],
        andr_pl_scanning: ['Проверяю плагины…', 'Перевіряю плагіни…', 'Checking plugins…'],
        andr_pl_no_ifaces: ['Других интерфейсов не найдено. Если какой-то плагин всё же меняет вид, нажмите у него «Это интерфейс».', 'Інших інтерфейсів не знайдено. Якщо якийсь плагін усе ж змінює вигляд, натисніть у нього «Це інтерфейс».', 'No other interfaces found. If a plugin does change the look, press "It is an interface" on it.'],
        andr_pl_open_ext: ['Открыть «Расширения»', 'Відкрити «Розширення»', 'Open Extensions'],
        andr_pl_warn: ['Включён другой интерфейс', 'Увімкнено інший інтерфейс', 'Another interface is on'],
        andr_pl_warn_where: ['Выключить: Профиль → Плагины', 'Вимкнути: Профіль → Плагіни', 'Turn off: Profile → Plugins'],
        andr_plugins: ['Плагины', 'Плагіни', 'Plugins'],
        andr_pl_text: ['Здесь можно выключить или удалить другие плагины — например, другой интерфейс, который спорит с ANDRPROD. Изменения вступают в силу после перезапуска Lampa.', 'Тут можна вимкнути або видалити інші плагіни — наприклад, інший інтерфейс, що конфліктує з ANDRPROD. Зміни діють після перезапуску Lampa.', 'Turn off or remove other plugins here, e.g. another interface that conflicts with ANDRPROD. Changes apply after Lampa restarts.'],
        andr_pl_off_others: ['Выключить все другие', 'Вимкнути всі інші', 'Turn off all others'],
        andr_pl_rm_others: ['Удалить все другие', 'Видалити всі інші', 'Remove all others'],
        andr_pl_auto_on: ['Автовыключение интерфейсов и подборок: вкл', 'Автовимкнення інтерфейсів і добірок: увімк', 'Auto turn-off of interfaces and collections: on'],
        andr_pl_auto_off: ['Автовыключение интерфейсов и подборок: выкл', 'Автовимкнення інтерфейсів і добірок: вимк', 'Auto turn-off of interfaces and collections: off'],
        andr_pl_auto_done: ['ANDRPROD выключил другие интерфейсы и подборки', 'ANDRPROD вимкнув інші інтерфейси і добірки', 'ANDRPROD turned off other interfaces and collections'],
        andr_pl_restored: ['ANDRPROD снова включил ваши плагины', 'ANDRPROD знову увімкнув ваші плагіни', 'ANDRPROD turned your plugins back on'],
        andr_pl_later: ['Позже', 'Пізніше', 'Later'],
        andr_pl_uninstall: ['Удалить ANDRPROD', 'Видалити ANDRPROD', 'Remove ANDRPROD'],
        andr_pl_uninstall_q: ['Удалить ANDRPROD и включить обратно интерфейсы, которые он выключил?', 'Видалити ANDRPROD і ввімкнути назад інтерфейси, які він вимкнув?', 'Remove ANDRPROD and turn back on the interfaces it turned off?'],
        andr_pl_off_iface: ['Выключить все интерфейсы', 'Вимкнути всі інтерфейси', 'Turn off all interfaces'],
        andr_pl_on_all: ['Включить все', 'Увімкнути всі', 'Turn all on'],
        andr_pl_restart: ['Перезапустить Lampa', 'Перезапустити Lampa', 'Restart Lampa'],
        andr_pl_restart_need: ['Изменения сохранены. Перезапустите Lampa, чтобы они вступили в силу.', 'Зміни збережено. Перезапустіть Lampa, щоб вони набули чинності.', 'Saved. Restart Lampa to apply.'],
        andr_pl_off: ['Выключить', 'Вимкнути', 'Turn off'],
        andr_pl_on: ['Включить', 'Увімкнути', 'Turn on'],
        andr_pl_remove: ['Удалить', 'Видалити', 'Remove'],
        andr_pl_self: ['этот плагин', 'цей плагін', 'this plugin'],
        andr_pl_iface: ['интерфейс', 'інтерфейс', 'interface'],
        andr_pl_disabled: ['выключен', 'вимкнено', 'off'],
        andr_pl_failed: ['не загрузился', 'не завантажився', 'failed to load'],
        andr_pl_none: ['Других плагинов нет.', 'Інших плагінів немає.', 'No other plugins.'],
        andr_pl_account: ['Из аккаунта CUB', 'З акаунта CUB', 'From the CUB account'],
        andr_pl_account_text: ['Эти плагины подключены в аккаунте CUB и загружаются с сервера. Выключаются они в Lampa: Настройки → Расширения или на сайте cub.red.', 'Ці плагіни підключені в акаунті CUB і завантажуються з сервера. Вимикаються вони в Lampa: Налаштування → Розширення або на сайті cub.red.', 'These come from the CUB account and are loaded from its server. Turn them off in Lampa: Settings → Extensions, or on cub.red.'],
        andr_pl_confirm_rm: ['Удалить плагин?', 'Видалити плагін?', 'Remove the plugin?'],
        andr_pl_confirm_rm_all: ['Удалить все плагины, кроме ANDRPROD?', 'Видалити всі плагіни, крім ANDRPROD?', 'Remove all plugins except ANDRPROD?'],
        andr_yes: ['Да', 'Так', 'Yes'],
        andr_no: ['Отмена', 'Скасувати', 'Cancel'],
        andr_pl_noself: ['ANDRPROD не нашёл себя в списке, поэтому общие кнопки не трогают плагины с неизвестным адресом. Выключайте их по одному.', 'ANDRPROD не знайшов себе у списку, тому загальні кнопки не чіпають плагіни з невідомою адресою. Вимикайте їх по одному.', 'ANDRPROD could not find itself in the list, so bulk buttons skip unknown plugins. Turn them off one by one.'],
        andr_s_logo: ['Свой логотип (URL картинки)', 'Власний логотип (URL зображення)', 'Custom logo (image URL)'],
        andr_s_twitch_id: ['Twitch Client ID', 'Twitch Client ID', 'Twitch Client ID'],
        andr_s_twitch_token: ['Twitch OAuth токен (необязательно)', 'Twitch OAuth токен (необовʼязково)', 'Twitch OAuth token (optional)'],
        andr_s_twitch_secret: ['Twitch Client Secret (для app-токена)', 'Twitch Client Secret (для app-токена)', 'Twitch Client Secret (app token)'],
        andr_s_twitch_lang: ['Язык трансляций Twitch (ru, uk, en…)', 'Мова трансляцій Twitch (ru, uk, en…)', 'Twitch stream language (ru, uk, en…)'],
        andr_s_source: ['Источник для', 'Джерело для', 'Source for'],
        andr_s_open_settings: ['Открыть настройки ANDRPROD', 'Відкрити налаштування ANDRPROD', 'Open ANDRPROD settings'],
        andr_s_open_profile: ['Открыть профиль', 'Відкрити профіль', 'Open profile'],
        andr_s_open_custom: ['Открыть кастомизацию', 'Відкрити кастомізацію', 'Open customization'],
        andr_iptv_missing: ['IPTV-плагин не установлен. Откройте «Расширения», чтобы добавить его.', 'IPTV-плагін не встановлено. Відкрийте «Розширення», щоб додати його.', 'No IPTV plugin installed. Open Extensions to add one.'],
        andr_extensions: ['Расширения', 'Розширення', 'Extensions'],
        andr_added: ['Добавлено в закладки', 'Додано в закладки', 'Added to bookmarks'],
        andr_removed: ['Удалено из закладок', 'Видалено із закладок', 'Removed from bookmarks'],
        andr_list_like: ['Нравится', 'Подобається', 'Liked'],
        andr_list_wath: ['Позже', 'Пізніше', 'Later'],
        andr_list_look: ['Смотрю', 'Дивлюся', 'Watching'],
        andr_list_viewed: ['Просмотрено', 'Переглянуто', 'Viewed'],
        andr_list_scheduled: ['Запланировано', 'Заплановано', 'Scheduled'],
        andr_list_continued: ['Продолжение', 'Продовження', 'Continued'],
        andr_list_thrown: ['Брошено', 'Кинуто', 'Dropped'],
        andr_r_popular_movies: ['Популярные фильмы', 'Популярні фільми', 'Popular movies'],
        andr_r_new_movies: ['Новинки кино', 'Новинки кіно', 'New in cinemas'],
        andr_r_best_movies: ['Лучшие фильмы всех времён', 'Найкращі фільми всіх часів', 'Best movies of all time'],
        andr_r_most_watched: ['Самые просматриваемые', 'Найпопулярніші за переглядами', 'Most watched'],
        andr_r_week: ['Популярное за неделю', 'Популярне за тиждень', 'Popular this week'],
        andr_r_month: ['Популярное за месяц', 'Популярне за місяць', 'Popular this month'],
        andr_r_upcoming: ['Скоро выйдет', 'Незабаром вийде', 'Coming soon'],
        andr_r_popular_tv: ['Популярные сериалы', 'Популярні серіали', 'Popular series'],
        andr_r_new_tv: ['Новые сериалы', 'Нові серіали', 'New series'],
        andr_r_on_air: ['Продолжения сериалов', 'Продовження серіалів', 'Series returning'],
        andr_r_top_tv: ['Самые рейтинговые', 'Найрейтинговіші', 'Top rated series'],
        andr_r_mini: ['Популярные мини-сериалы', 'Популярні міні-серіали', 'Popular miniseries'],
        andr_r_popular_cartoons: ['Популярные мультфильмы', 'Популярні мультфільми', 'Popular cartoons'],
        andr_r_new_cartoons: ['Новинки мультфильмов', 'Новинки мультфільмів', 'New cartoons'],
        andr_r_best_cartoons: ['Лучшие мультфильмы', 'Найкращі мультфільми', 'Best cartoons'],
        andr_r_family: ['Семейное кино', 'Сімейне кіно', 'Family movies'],
        andr_r_cartoon_series: ['Мультсериалы', 'Мультсеріали', 'Animated series'],
        andr_r_popular_anime: ['Популярное аниме', 'Популярне аніме', 'Popular anime'],
        andr_r_new_anime: ['Новинки аниме', 'Новинки аніме', 'New anime'],
        andr_r_ongoing_anime: ['Продолжающиеся сезоны', 'Поточні сезони', 'Ongoing seasons'],
        andr_r_best_anime: ['Лучшее аниме всех времён', 'Найкраще аніме всіх часів', 'Best anime of all time'],
        andr_r_anime_movies: ['Аниме-фильмы', 'Аніме-фільми', 'Anime movies'],
        andr_r_top_tmdb: ['Топ TMDB', 'Топ TMDB', 'Top TMDB'],
        andr_r_top_tmdb_tv: ['Топ TMDB: сериалы', 'Топ TMDB: серіали', 'Top TMDB: series'],
        andr_r_top_imdb: ['Топ IMDb', 'Топ IMDb', 'Top IMDb'],
        andr_r_high: ['Высокий рейтинг', 'Високий рейтинг', 'Highly rated'],
        andr_r_recommend: ['Рекомендации для вас', 'Рекомендації для вас', 'Recommended for you'],
        andr_r_recommend_by: ['Потому что вы смотрели', 'Бо ви дивилися', 'Because you watched'],
        andr_row_hero: ['ANDRPROD: баннер', 'ANDRPROD: банер', 'ANDRPROD: banner'],
        andr_row_new: ['ANDRPROD: новинки кино', 'ANDRPROD: новинки кіно', 'ANDRPROD: new in cinemas'],
        andr_row_continue: ['ANDRPROD: продолжить просмотр', 'ANDRPROD: продовжити перегляд', 'ANDRPROD: continue watching'],
        andr_h: ['ч', 'год', 'h'],
        andr_m: ['мин', 'хв', 'm'],
        andr_left: ['Осталось', 'Залишилось', 'Left'],
        andr_seasons: ['Сезонов', 'Сезонів', 'Seasons'],
        andr_tv_short: ['Сериал', 'Серіал', 'Series'],
        andr_cz_look: ['Оформление', 'Оформлення', 'Appearance'],
        andr_cz_cards: ['Карточки', 'Картки', 'Cards'],
        andr_cz_head: ['Шапка и меню', 'Шапка і меню', 'Header and menu'],
        andr_cz_speed: ['Анимация и скорость', 'Анімація і швидкодія', 'Animation and speed'],
        andr_cz_motion: ['Анимация', 'Анімація', 'Animation'],
        andr_cz_full: ['Страница фильма', 'Сторінка фільму', 'Title page'],
        andr_cz_creator: ['Режим автора', 'Режим автора', 'Creator mode'],
        andr_cz_reset: ['Сброс', 'Скидання', 'Reset'],
        andr_cz_icons: ['Иконки и запуск', 'Іконки і запуск', 'Icons and startup'],
        andr_s_icons_text: ['Иконки меню, плитки 16:9, анимация запуска', 'Іконки меню, плитки 16:9, анімація запуску', 'Menu icons, 16:9 tiles, boot animation'],
        andr_appicon: ['Иконка приложения', 'Іконка застосунку', 'App icon'],
        andr_appicon_text: ['Для этого устройства', 'Для цього пристрою', 'For this device'],
        andr_appicon_note: ['Меняется в шапке, на экране загрузки и во вкладке браузера. Значок установленного приложения Lampa на ТВ плагин поменять не может — это делает только сама прошивка/APK.', 'Змінюється в шапці, на екрані завантаження і у вкладці браузера. Значок встановленого застосунку Lampa на ТВ плагін змінити не може — це робить лише сама прошивка/APK.', 'Changes the header, the boot screen and the browser tab. A plugin cannot change the installed Lampa app icon on the TV launcher — only the APK itself can.'],
        andr_ai_classic: ['Классика', 'Класика', 'Classic'],
        andr_ai_neon: ['Неон', 'Неон', 'Neon'],
        andr_ai_ukraine: ['Украина', 'Україна', 'Ukraine'],
        andr_ai_winter: ['Зима', 'Зима', 'Winter'],
        andr_ai_newyear: ['Новый год', 'Новий рік', 'New Year'],
        andr_ai_autumn: ['Осень', 'Осінь', 'Autumn'],
        andr_ai_sakura: ['Сакура', 'Сакура', 'Sakura'],
        andr_ai_gold: ['Золото', 'Золото', 'Gold'],
        andr_ai_cinema: ['Кинолента', 'Кіноплівка', 'Film strip'],
        andr_ai_url: ['Своя картинка', 'Своя картинка', 'Own picture'],
        andr_nav_icons: ['Иконки меню', 'Іконки меню', 'Menu icons'],
        andr_nav_icons_text: ['Кино-набор: хлопушка, ТВ, аниме-глаз, мишка, антенна, эфир', 'Кіно-набір: хлопавка, ТВ, аніме-око, ведмедик, антена, ефір', 'Cinema set: clapper, TV, anime eye, bear, antenna, on air'],
        andr_navi_cinema: ['Кино', 'Кіно', 'Cinema'],
        andr_navi_app: ['Цветные плитки', 'Кольорові плитки', 'Colour tiles'],
        andr_navi_classic: ['Классические', 'Класичні', 'Classic'],
        andr_navi_none: ['Без иконок', 'Без іконок', 'No icons'],
        andr_launch: ['Быстрый доступ', 'Швидкий доступ', 'Quick access'],
        andr_launcher: ['Плитки 16:9 на главной', 'Плитки 16:9 на головній', '16:9 tiles on home'],
        andr_launcher_text: ['Как на Smart TV: разделы и плагины крупными плитками', 'Як на Smart TV: розділи і плагіни великими плитками', 'Like a smart TV: sections and plugins as big tiles'],
        andr_launch_wide: ['Большие', 'Великі', 'Large'],
        andr_launch_small: ['Компактные', 'Компактні', 'Compact'],
        andr_boot: ['Анимация запуска', 'Анімація запуску', 'Boot animation'],
        andr_boot_text: ['Заменяет экран загрузки Lampa на этом устройстве', 'Замінює екран завантаження Lampa на цьому пристрої', 'Replaces the Lampa loading screen on this device'],
        andr_boot_pulse: ['Пульс', 'Пульс', 'Pulse'],
        andr_boot_cinema: ['Кино-отсчёт', 'Кіно-відлік', 'Film countdown'],
        andr_boot_neon: ['Неоновое кольцо', 'Неонове кільце', 'Neon ring'],
        andr_boot_minimal: ['Минимал', 'Мінімал', 'Minimal'],
        andr_boot_stock: ['Как в Lampa', 'Як у Lampa', 'Lampa default'],
        andr_boot_preview: ['Показать анимацию', 'Показати анімацію', 'Preview animation'],
        andr_bg_dim: ['Затемнение фона', 'Затемнення фону', 'Background dim'],
        andr_glass: ['Эффект стекла', 'Ефект скла', 'Glass effect'],
        andr_glass_text: ['Выключите на слабых телевизорах — станет плавнее', 'Вимкніть на слабких телевізорах — стане плавніше', 'Turn off on slow TVs for smoother scrolling'],
        andr_card_titles: ['Названия под карточками', 'Назви під картками', 'Titles under cards'],
        andr_badges: ['Рейтинг и качество на постерах', 'Рейтинг і якість на постерах', 'Rating and quality on posters'],
        andr_head_style: ['Стиль шапки', 'Стиль шапки', 'Header style'],
        andr_head_glass: ['Стекло', 'Скло', 'Glass'],
        andr_head_solid: ['Сплошная', 'Суцільна', 'Solid'],
        andr_head_clear: ['Прозрачная', 'Прозора', 'Transparent'],
        andr_clock: ['Часы в шапке', 'Годинник у шапці', 'Clock in header'],
        andr_trailer: ['Трейлер вместо обложки', 'Трейлер замість обкладинки', 'Trailer instead of backdrop'],
        andr_trailer_text: ['При открытии фильма через пару секунд на фоне начинает играть трейлер с YouTube. Если трейлера нет или YouTube недоступен — остаётся обычная обложка.', 'Коли відкриваєте фільм, за кілька секунд на фоні починає грати трейлер з YouTube. Якщо трейлера немає або YouTube недоступний — лишається звичайна обкладинка.', 'A YouTube trailer starts playing in the background a few seconds after you open a title. If there is none or YouTube is unavailable, the backdrop stays.'],
        andr_card_trailer: ['Трейлер на постере', 'Трейлер на постері', 'Trailer on a poster'],
        andr_card_trailer_text: ['Задержитесь на постере 4 секунды — трейлер запустится прямо в карточке (как в YouTube). Перелистнули — остановится. Вертикальные и горизонтальные карточки, кроме режима «Турбо».', 'Затримайтеся на постері 4 секунди — трейлер запуститься прямо в картці (як у YouTube). Перелистнули — зупиниться. Вертикальні й горизонтальні картки, крім режиму «Турбо».', 'Stay on a card for 4 seconds and its trailer plays right inside it (like YouTube). Move on and it stops. Vertical and wide cards, except «Turbo».'],
        andr_card_trailer_sound: ['Звук трейлера на постере', 'Звук трейлера на постері', 'Sound of the card trailer'],
        andr_card_trailer_sound_text: ['Если браузер не разрешит звук, трейлер пойдёт без звука', 'Якщо браузер не дозволить звук, трейлер піде без звуку', 'If the browser blocks sound, the trailer plays muted'],
        andr_trailer_sound: ['Звук трейлера', 'Звук трейлера', 'Trailer sound'],
        andr_trailer_sound_text: ['Некоторые ТВ и браузеры не дают автоматически играть со звуком — тогда трейлер не запустится, оставьте без звука.', 'Деякі ТВ і браузери не дозволяють автоматично грати зі звуком — тоді трейлер не запуститься, залиште без звуку.', 'Some TVs and browsers block autoplay with sound; then the trailer will not start, so keep it muted.'],
        andr_trailer_delay: ['Задержка трейлера', 'Затримка трейлера', 'Trailer delay'],
        andr_full_logo: ['Логотип вместо названия', 'Логотип замість назви', 'Logo instead of title'],
        andr_full_descr: ['Описание под названием', 'Опис під назвою', 'Synopsis under title'],
        andr_safe: ['Режим автора', 'Режим автора', 'Creator mode'],
        andr_safe_text: ['Для записи экрана и стримов: размывает названия, постеры и личные данные, чтобы на видео не было узнаваемых обложек и логотипов. Снижает риск жалоб, но не гарантирует, что YouTube, TikTok или Facebook не найдут совпадений — они в основном ищут по видео и звуку, поэтому сами фильмы и трейлеры в записи не показывайте.', 'Для запису екрана і стримів: розмиває назви, постери та особисті дані, щоб на відео не було впізнаваних обкладинок і логотипів. Знижує ризик скарг, але не гарантує, що YouTube, TikTok чи Facebook не знайдуть збігів — вони здебільшого шукають за відео і звуком, тому самі фільми й трейлери в записі не показуйте.', 'For screen recording and streams: blurs titles, posters and personal data so no recognisable covers or logos appear. It lowers the risk of claims but cannot guarantee YouTube, TikTok or Facebook will not match anything; they mostly match video and audio, so do not show the films or trailers themselves.'],
        andr_safe_on: ['Режим автора включён', 'Режим автора увімкнено', 'Creator mode is on'],
        andr_safe_titles: ['Размыть названия и логотипы', 'Розмити назви й логотипи', 'Blur titles and logos'],
        andr_safe_posters: ['Размыть постеры', 'Розмити постери', 'Blur posters'],
        andr_safe_backdrops: ['Размыть фоны и кадры', 'Розмити фони й кадри', 'Blur backdrops and stills'],
        andr_safe_text_opt: ['Размыть описания', 'Розмити описи', 'Blur synopses'],
        andr_safe_people: ['Размыть фото актёров', 'Розмити фото акторів', 'Blur cast photos'],
        andr_safe_personal: ['Скрыть личные данные', 'Приховати особисті дані', 'Hide personal data'],
        andr_safe_focus: ['Показывать выбранную карточку', 'Показувати вибрану картку', 'Reveal the focused card'],
        andr_safe_strength: ['Сила размытия', 'Сила розмиття', 'Blur strength'],
        andr_safe_light: ['Лёгкая', 'Легка', 'Light'],
        andr_safe_strong: ['Сильная', 'Сильна', 'Strong'],
        andr_safe_note: ['Трейлеры на фоне в этом режиме не играют.', 'Трейлери на фоні в цьому режимі не грають.', 'Background trailers do not play in this mode.'],
        andr_support: ['Поддержать автора', 'Підтримати автора', 'Support the author'],
        andr_support_text: ['ANDRPROD бесплатный. Если он вам нравится, можно поддержать автора через банку monobank — любая сумма помогает делать новые версии.', 'ANDRPROD безкоштовний. Якщо він вам подобається, можна підтримати автора через банку monobank — будь-яка сума допомагає робити нові версії.', 'ANDRPROD is free. If you like it, you can support the author through a monobank jar — any amount helps make new versions.'],
        andr_support_scan: ['Наведите камеру телефона на QR-код или откройте ссылку:', 'Наведіть камеру телефона на QR-код або відкрийте посилання:', 'Point your phone camera at the QR code or open the link:'],
        andr_support_open: ['Открыть ссылку', 'Відкрити посилання', 'Open the link'],
        andr_tonight: ['Что посмотреть?', 'Що подивитись?', 'What to watch?'],
        andr_tonight_text: ['Выберите настроение — ANDRPROD подберёт хороший фильм с высоким рейтингом. Не понравился — жмите «Другой».', 'Оберіть настрій — ANDRPROD підбере гарний фільм з високим рейтингом. Не сподобався — тисніть «Інший».', 'Pick a mood and ANDRPROD finds a well-rated film. Not into it? Press "Another".'],
        andr_mood_laugh: ['Посмеяться', 'Посміятись', 'Laugh'],
        andr_mood_scary: ['Пощекотать нервы', 'Полоскотати нерви', 'Get scared'],
        andr_mood_love: ['Романтика', 'Романтика', 'Romance'],
        andr_mood_adventure: ['Приключения', 'Пригоди', 'Adventure'],
        andr_mood_think: ['Подумать', 'Подумати', 'Something deep'],
        andr_mood_family: ['С семьёй', 'З родиною', 'With family'],
        andr_mood_action: ['Драйв и экшен', 'Драйв і екшн', 'Action'],
        andr_mood_scifi: ['Фантастика', 'Фантастика', 'Sci-fi'],
        andr_mood_crime: ['Детективы', 'Детективи', 'Crime'],
        andr_mood_cozy: ['Уютное', 'Затишне', 'Cozy'],
        andr_chip_mood: ['Под настроение', 'Під настрій', 'By mood'],
        andr_picker_movies: ['Жанры фильмов', 'Жанри фільмів', 'Movie genres'],
        andr_picker_tv: ['Жанры сериалов', 'Жанри серіалів', 'Series genres'],
        andr_nav_pos: ['Где меню разделов', 'Де меню розділів', 'Section menu position'],
        andr_nav_pos_text: ['Сбоку — классическое меню Lampa слева', 'Збоку — класичне меню Lampa ліворуч', 'Side is the classic Lampa menu on the left'],
        andr_nav_top: ['Сверху', 'Зверху', 'Top'],
        andr_nav_bottom: ['Снизу', 'Знизу', 'Bottom'],
        andr_nav_side: ['Сбоку', 'Збоку', 'Side'],
        andr_nav_style: ['Вид меню', 'Вигляд меню', 'Menu look'],
        andr_navs_pill: ['Капсула', 'Капсула', 'Pill'],
        andr_navs_line: ['Подчёркивание', 'Підкреслення', 'Underline'],
        andr_navs_icons: ['Только иконки', 'Лише іконки', 'Icons only'],
        andr_navs_text: ['Только текст', 'Лише текст', 'Text only'],
        andr_perf: ['Оптимизатор', 'Оптимізатор', 'Optimizer'],
        andr_perf_text: ['Ускоряет Lampa на слабых телевизорах и приставках: убирает анимации, размытие, свечение, трейлеры на фоне, лишние картинки и уменьшает постеры. «Авто» сам решает по устройству.', 'Пришвидшує Lampa на слабких телевізорах і приставках: прибирає анімації, розмиття, світіння, трейлери на фоні, зайві картинки і зменшує постери. «Авто» сам вирішує за пристроєм.', 'Speeds Lampa up on weak TVs and boxes: no animations, blur, glow, background trailers or extra images, smaller posters. «Auto» decides by the device.'],
        andr_perf_auto: ['Авто', 'Авто', 'Auto'],
        andr_perf_beauty: ['Красиво', 'Красиво', 'Beautiful'],
        andr_perf_fast: ['Быстро', 'Швидко', 'Fast'],
        andr_perf_turbo: ['Турбо', 'Турбо', 'Turbo'],
        andr_perf_device: ['Устройство', 'Пристрій', 'Device'],
        andr_perf_restart: ['Оптимизатор применён. Перезапустите Lampa, чтобы всё ускорилось полностью.', 'Оптимізатор застосовано. Перезапустіть Lampa, щоб усе пришвидшилось повністю.', 'Optimizer applied. Restart Lampa for the full speed-up.'],
        andr_dev_tv: ['телевизор', 'телевізор', 'TV'],
        andr_dev_phone: ['телефон', 'телефон', 'phone'],
        andr_dev_tablet: ['планшет', 'планшет', 'tablet'],
        andr_dev_desktop: ['компьютер', 'комп’ютер', 'computer'],
        andr_dev_browser: ['Браузер', 'Браузер', 'Browser'],
        andr_dev_weak: ['слабое', 'слабкий', 'low-end'],
        andr_lite: ['Режим для слабых устройств', 'Режим для слабких пристроїв', 'Low-end device mode'],
        andr_lite_text: ['Одной кнопкой: без анимаций, стекла, свечения, теней и трейлеров. Для старых ТВ и приставок. Сохраняется для этого устройства.', 'Однією кнопкою: без анімацій, скла, світіння, тіней і трейлерів. Для старих ТВ і приставок. Зберігається для цього пристрою.', 'One switch: no animations, glass, glow, shadows or trailers. For old TVs and boxes. Saved for this device.'],
        andr_nav_size: ['Размер меню', 'Розмір меню', 'Menu size'],
        andr_size_s: ['Маленький', 'Малий', 'Small'],
        andr_size_m: ['Обычный', 'Звичайний', 'Normal'],
        andr_size_l: ['Большой', 'Великий', 'Large'],
        andr_nav_align: ['Выравнивание меню', 'Вирівнювання меню', 'Menu alignment'],
        andr_align_left: ['Слева', 'Ліворуч', 'Left'],
        andr_align_center: ['По центру', 'По центру', 'Center'],
        andr_logo_style: ['Логотип', 'Логотип', 'Logo'],
        andr_logo_full: ['Значок и текст', 'Значок і текст', 'Icon and text'],
        andr_logo_icon: ['Только значок', 'Лише значок', 'Icon only'],
        andr_logo_text: ['Только текст', 'Лише текст', 'Text only'],
        andr_title_size: ['Размер названий', 'Розмір назв', 'Title size'],
        andr_focus_zoom: ['Увеличение при выборе', 'Збільшення при виборі', 'Zoom on focus'],
        andr_accent_mode: ['Акцент', 'Акцент', 'Accent'],
        andr_accent_grad: ['Градиент', 'Градієнт', 'Gradient'],
        andr_accent_solid: ['Однотонный', 'Однотонний', 'Solid'],
        andr_btn_size: ['Размер кнопок', 'Розмір кнопок', 'Button size'],
        andr_btn_size_text: ['Кнопки «Смотреть», источники и плагины (Lumio и др.) на странице фильма', 'Кнопки «Дивитися», джерела і плагіни (Lumio тощо) на сторінці фільму', 'Watch, sources and plugin buttons (Lumio etc.) on the title page'],
        andr_trailer_idle: ['Трейлер на весь экран через', 'Трейлер на весь екран через', 'Full-screen trailer after'],
        andr_mood_any: ['Удиви меня', 'Здивуй мене', 'Surprise me'],
        andr_tonight_open: ['Открыть', 'Відкрити', 'Open'],
        andr_tonight_more: ['Другой', 'Інший', 'Another'],
        andr_tonight_none: ['Ничего не нашлось, попробуйте другое настроение', 'Нічого не знайшлося, спробуйте інший настрій', 'Nothing found, try another mood'],
        andr_tonight_pick: ['Сегодня смотрим', 'Сьогодні дивимось', 'Tonight we watch'],
        andr_row_chips: ['ANDRPROD: категории', 'ANDRPROD: категорії', 'ANDRPROD: categories'],
        andr_picks_title: ['Подборки', 'Підбірки', 'Picks'],
        andr_collections_title: ['Коллекции', 'Колекції', 'Collections']
    };

    function addLang() {
        var data = {};
        for (var k in LANG) data[k] = { ru: LANG[k][0], uk: LANG[k][1], en: LANG[k][2], be: LANG[k][0] };
        Lampa.Lang.add(data);
    }

    /* =====================================================================
       Appearance config (per profile) + theme engine
       ===================================================================== */

    var ACCENTS = {
        violet: ['#8b5cf6', '#c084fc'],
        blue: ['#3b82f6', '#60a5fa'],
        cyan: ['#06b6d4', '#67e8f9'],
        green: ['#22c55e', '#86efac'],
        orange: ['#f97316', '#fdba74'],
        pink: ['#ec4899', '#f9a8d4']
    };

    var DEF = {
        theme: 'dark',
        accent: 'violet',
        custom_color: '#8b5cf6',
        bg: 'default',
        bg_image: '',
        cards: 'modern',
        layout: 'wide',
        radius: 12,
        glow: 60,
        panel: 70,
        poster: 100,
        density: 'normal',
        anim: true,
        anim_speed: 100,
        bg_dim: 0,
        glass: true,
        card_titles: true,
        badges: true,
        head_style: 'glass',
        clock: false,
        trailer: false,
        trailer_sound: false,
        trailer_delay: 2,
        trailer_idle: 5,
        card_trailer: true,
        card_trailer_sound: true,
        wide_size: 'normal',
        hero_size: 'big',
        hero_shape: 'full',
        nav_pos: 'top',
        nav_style: 'pill',
        nav_size: 'normal',
        nav_align: 'left',
        logo_style: 'full',
        nav_icons: 'cinema',
        launcher: 'wide',
        focus_zoom: true,
        accent_solid: false,
        title_size: 100,
        btn_size: 'normal',
        full_logo: true,
        full_descr: true,
        safe: false,
        safe_titles: true,
        safe_posters: true,
        safe_backdrops: true,
        safe_text: true,
        safe_people: false,
        safe_personal: true,
        safe_focus: false,
        safe_strength: 'strong'
    };

    var Cfg = {
        all: function () { return obj(sget('andrprod_cfg', '{}')); },
        get: function () {
            var mine = obj(Cfg.all()[profileKey()]), r = {};
            for (var k in DEF) r[k] = mine[k] !== undefined ? mine[k] : DEF[k];
            return r;
        },
        set: function (key, value) {
            var all = Cfg.all(), p = profileKey();
            all[p] = obj(all[p]);
            all[p][key] = value;
            sset('andrprod_cfg', all);
            Theme.apply();
        },
        reset: function () {
            var all = Cfg.all();
            delete all[profileKey()];
            sset('andrprod_cfg', all);
            Theme.apply();
        }
    };

    function hexRgb(hex) {
        var h = String(hex || '').replace('#', '');
        if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
        if (!/^[0-9a-f]{6}$/i.test(h)) return null;
        return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)];
    }

    function mix(rgb, to, k) {
        return 'rgb(' + rgb.map(function (c, i) { return Math.round(c + (to[i] - c) * k); }).join(',') + ')';
    }

    /* =====================================================================
       Device + optimizer (1.1.2). Per device, not per profile.
       ===================================================================== */

    var Perf = {
        MODES: ['auto', 'beauty', 'fast', 'turbo'],

        /** Lampa's own options that cost the most on weak TVs. Old values are kept and put back on «beauty». */
        LAMPA: {
            fast: { animation: false, advanced_animation: false, glass_style: false, mask: false, background_type: 'simple', poster_size: 'w300' },
            turbo: { animation: false, advanced_animation: false, glass_style: false, mask: false, background: false, background_type: 'simple', poster_size: 'w200', card_views_type: 'preload' }
        },

        dev: null,

        /** What we run on: os, kind (tv / phone / tablet / desktop), touch, and a weak-device guess. */
        device: function () {
            if (Perf.dev) return Perf.dev;
            var P = Lampa.Platform || {};
            var is = function (n) { try { return !!(P.is && P.is(n)); } catch (e) { return false; } };
            var scr = function (n) { try { return !!(P.screen && P.screen(n)); } catch (e) { return false; } };
            var ua = String(navigator.userAgent || '');
            var os = is('tizen') ? 'tizen' : is('webos') ? 'webos' : is('orsay') ? 'orsay' : is('netcast') ? 'netcast' : is('apple_tv') ? 'apple_tv' : is('android') ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : 'browser';
            var tv = false;
            try { tv = P.tv ? !!P.tv() : false; } catch (e) { }
            if (/SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|AFT[A-Z]|Android TV|GoogleTV|\bTV\b/i.test(ua) || os === 'tizen' || os === 'webos' || os === 'orsay' || os === 'netcast' || os === 'apple_tv') tv = true;
            var touch = scr('touch') || ('ontouchstart' in window && !tv);
            var w = Math.min(window.screen ? screen.width : 0, window.screen ? screen.height : 0) || window.innerWidth;
            var kind = tv ? 'tv' : (scr('mobile') || (touch && w < 600)) ? 'phone' : touch ? 'tablet' : 'desktop';
            var mem = Number(navigator.deviceMemory) || 0;
            var cores = Number(navigator.hardwareConcurrency) || 0;
            var chrome = (ua.match(/Chrome\/(\d+)/) || [])[1];
            var weak = os === 'orsay' || os === 'netcast' ||
                (mem > 0 && mem <= 2) || (cores > 0 && cores <= 2) ||
                ((os === 'tizen' || os === 'webos') && !(mem >= 4)) ||
                (tv && chrome && +chrome < 70);
            Perf.dev = { os: os, kind: kind, touch: !!touch, tv: tv, mem: mem, cores: cores, weak: !!weak };
            return Perf.dev;
        },

        mode: function () { var v = String(sget('andrprod_perf', 'auto')); return Perf.MODES.indexOf(v) >= 0 ? v : 'auto'; },

        /** The level in effect: the user's choice, or for «auto» what the device can carry. */
        level: function () {
            var m = Perf.mode();
            if (m !== 'auto') return m;
            var old = sget('andrprod_lite', false);
            if (old === true || old === 'true') return 'fast';
            return Perf.device().weak ? 'fast' : 'beauty';
        },

        /** Sets Lampa's own heavy options for the level, remembering the user's values to restore them. */
        lampa: function (level) {
            var prev = obj(sget('andrprod_perf_prev', '{}'));
            var want = Perf.LAMPA[level] || {};
            var changed = false;
            Object.keys(prev).forEach(function (k) {
                if (!(k in want)) { try { Lampa.Storage.set(k, prev[k]); } catch (e) { } delete prev[k]; changed = true; }
            });
            Object.keys(want).forEach(function (k) {
                var cur;
                try { cur = Lampa.Storage.field ? Lampa.Storage.field(k) : Lampa.Storage.get(k); } catch (e) { cur = Lampa.Storage.get(k); }
                if (String(cur) === String(want[k])) return;
                if (!(k in prev)) prev[k] = cur === undefined ? '' : cur;
                try { Lampa.Storage.set(k, want[k]); } catch (e) { }
                changed = true;
            });
            sset('andrprod_perf_prev', prev);
            return changed;
        },

        set: function (mode) {
            sset('andrprod_perf', mode);
            if (mode !== 'auto') sset('andrprod_lite', false);
            Perf.apply(true);
        },

        /** Body classes for the device and the level; Lampa's options only when the level changed. */
        apply: function (user) {
            var d = Perf.device();
            var lv = Perf.level();
            var body = $('body');
            body.removeClass(function (i, cls) { return (cls.match(/(^|\s)andr-(dev|os|perf)-[\w-]+/g) || []).join(' '); });
            body.addClass('andr-dev-' + d.kind + ' andr-os-' + d.os + ' andr-perf-' + lv + (d.touch ? ' andr-dev-touch' : ''));
            var last = sget('andrprod_perf_applied', '');
            if (user || last !== lv) {
                sset('andrprod_perf_applied', lv);
                if (Perf.lampa(lv) && user) {
                    try { Lampa.Noty.show(tr('andr_perf_restart')); } catch (e) { }
                }
            }
            return lv;
        },

        label: function () {
            var d = Perf.device();
            var os = { tizen: 'Samsung Tizen', webos: 'LG webOS', orsay: 'Samsung Orsay', netcast: 'LG NetCast', apple_tv: 'Apple TV', android: 'Android', ios: 'iOS', browser: tr('andr_dev_browser') }[d.os];
            var kind = tr('andr_dev_' + d.kind);
            var hw = [];
            if (d.mem) hw.push(d.mem + ' GB RAM');
            if (d.cores) hw.push(d.cores + ' CPU');
            return os + ' · ' + kind + (hw.length ? ' · ' + hw.join(', ') : '') + (d.weak ? ' · ' + tr('andr_dev_weak') : '');
        }
    };

    var Theme = {
        mq: window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null,

        /** Light mode for weak / old devices: now any optimizer level above «beauty». */
        lite: function () { return Perf.level() !== 'beauty'; },

        enabled: function () { return sget('andrprod_enabled', true) !== false && sget('andrprod_enabled', true) !== 'false'; },

        apply: function () {
            var body = $('body');
            var root = document.documentElement.style;
            var c = Cfg.get();

            if (!Theme.enabled()) {
                body.removeClass(function (i, cls) { return (cls.match(/(^|\s)andr(--[\w-]+)?/g) || []).join(' '); });
                return;
            }

            var pair = c.accent === 'custom' ? [c.custom_color, null] : (ACCENTS[c.accent] || ACCENTS.violet);
            var rgb = hexRgb(pair[0]) || hexRgb(ACCENTS.violet[0]);

            root.setProperty('--andr-accent', 'rgb(' + rgb.join(',') + ')');
            root.setProperty('--andr-accent-rgb', rgb.join(', '));
            root.setProperty('--andr-accent-2', pair[1] || mix(rgb, [255, 255, 255], 0.38));
            root.setProperty('--andr-radius', (c.radius / 10) + 'em');
            root.setProperty('--andr-glow', String(c.glow / 100));
            root.setProperty('--andr-panel', String(c.panel / 100));
            root.setProperty('--andr-poster', String(c.poster / 100));
            root.setProperty('--andr-speed', String(100 / Math.max(25, c.anim_speed)));
            root.setProperty('--andr-bg-image', c.bg_image ? 'url("' + String(c.bg_image).replace(/"/g, '%22') + '")' : 'none');

            var light = c.theme === 'light' || (c.theme === 'system' && Theme.mq && Theme.mq.matches);

            body.removeClass(function (i, cls) { return (cls.match(/(^|\s)andr--[\w-]+/g) || []).join(' '); });
            body.addClass('andr');
            body.toggleClass('andr--light', !!light);
            body.addClass('andr--bg-' + (c.bg === 'custom' && !c.bg_image ? 'default' : c.bg));
            body.addClass('andr--cards-' + c.cards);
            body.addClass('andr--density-' + c.density);
            body.addClass('andr--wide-' + (c.wide_size || 'normal'));
            body.addClass('andr--hero-' + (c.hero_size || 'big'));
            body.addClass('andr--heroshape-' + (c.hero_shape || 'full'));
            body.toggleClass('andr--noanim', !c.anim);

            root.setProperty('--andr-dim', String(c.bg_dim / 100));
            body.toggleClass('andr--noglass', !c.glass);
            body.toggleClass('andr--notitles', !c.card_titles);
            body.toggleClass('andr--nobadges', !c.badges);
            body.addClass('andr--head-' + c.head_style);
            body.toggleClass('andr--clock', !!c.clock);
            body.addClass('andr--nav-' + c.nav_pos + ' andr--navs-' + c.nav_style + ' andr--navz-' + c.nav_size + ' andr--nava-' + c.nav_align + ' andr--logo-' + c.logo_style);
            body.toggleClass('andr--nozoom', !c.focus_zoom);
            body.addClass('andr--btn-' + c.btn_size + ' andr--navi-' + c.nav_icons);
            root.setProperty('--andr-title', String(c.title_size / 100));
            if (c.accent_solid) root.setProperty('--andr-accent-2', 'rgb(' + rgb.join(',') + ')');
            Perf.apply();
            var lite = Theme.lite();
            body.toggleClass('andr--lite', lite);
            if (lite) body.addClass('andr--noanim andr--noglass');
            if (lite && Trailer) Trailer.stop();
            if (Head.nav) setTimeout(Head.fit, 50);
            body.toggleClass('andr--nodescr', !c.full_descr);

            // creator mode: blur what could be recognised on a screen recording
            if (c.safe) {
                body.addClass('andr--safe andr--safe-' + c.safe_strength);
                ['titles', 'posters', 'backdrops', 'text', 'people', 'personal', 'focus'].forEach(function (k) {
                    body.toggleClass('andr--safe-' + k, !!c['safe_' + k]);
                });
                if (Trailer) Trailer.stop();
            }

            Head.updateLogo();
        },

        init: function () {
            Boot.css();

            if (!$('.andr-bg').length) $('body').prepend('<div class="andr-bg"></div>');

            if (Theme.mq) {
                var fn = function () { if (Cfg.get().theme === 'system') Theme.apply(); };
                if (Theme.mq.addEventListener) Theme.mq.addEventListener('change', fn);
                else if (Theme.mq.addListener) Theme.mq.addListener(fn);
            }

            Theme.apply();
        }
    };

    /* =====================================================================
       Local profile data (name, nickname, photo, unique id) per profile
       ===================================================================== */

    var Profile = {
        all: function () { return obj(sget('andrprod_profile', '{}')); },

        raw: function () {
            var all = Profile.all(), key = profileKey(), p = obj(all[key]);
            if (!p.uid) {
                var id = '';
                var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
                for (var i = 0; i < 8; i++) id += chars.charAt(Math.floor(Math.random() * chars.length));
                p.uid = 'AP-' + id;
                p.created = Date.now();
                all[key] = p;
                sset('andrprod_profile', all);
            }
            return p;
        },

        save: function (key, value) {
            var all = Profile.all(), k = profileKey();
            var p = Profile.raw();
            p[key] = value;
            all[k] = p;
            sset('andrprod_profile', all);
            Head.updateAvatar();
        },

        data: function () {
            var p = Profile.raw(), perm = permit(), cub = {}, account = {};
            try { cub = perm.profile || {}; account = perm.account || {}; } catch (e) { }

            var cubAvatar = '';
            try {
                if (perm.token) cubAvatar = Lampa.Utils.protocol() + Lampa.Manifest.cub_domain + '/img/profiles/' + (cub.icon || 'l_1') + '.png';
            } catch (e) { }

            var email = account.email || '';
            var name = p.name || cub.name || (email ? email.split('@')[0] : '') || tr('andr_guest');

            return {
                uid: p.uid,
                created: p.created,
                name: name,
                nick: p.nick || (email ? '@' + email.split('@')[0] : '@' + name.toLowerCase().replace(/\s+/g, '')),
                avatar: p.avatar || cubAvatar,
                email: email,
                cub: !!perm.access,
                cub_id: account.id || ''
            };
        },

        initials: function (name) {
            var parts = String(name || '?').trim().split(/\s+/);
            return ((parts[0] || '?').charAt(0) + (parts[1] ? parts[1].charAt(0) : '')).toUpperCase();
        }
    };

    /* =====================================================================
       Header: ANDRPROD wordmark, top navigation, avatar
       ===================================================================== */

    function menuAction(action) {
        var item = $('.menu .menu__item[data-action="' + action + '"]');
        if (item.length) fire(item[0]);
        return item.length > 0;
    }

    function findIptvItem() {
        var found = null;
        $('.menu .menu__item').each(function () {
            var el = $(this), action = String(el.data('action') || ''), text = el.find('.menu__text').text();
            if (action === 'tv') return;
            if (/iptv|tv online|тв онлайн|тб онлайн|телевиден|телебач|канал/i.test(text + ' ' + action)) { found = el; return false; }
        });
        return found;
    }

    /* =====================================================================
       Icons: app icon variants, cinema glyphs, menu icon styles
       ===================================================================== */

    // Cinema glyphs (24x24 line icons, same style as I.*)
    var G = {
        clapper: ic('<path d="M4 10h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="m4 10-.6-2.6a1 1 0 0 1 .7-1.2l13.6-3.4a1 1 0 0 1 1.2.7L19.5 6 4 10z"/><path d="m8.2 5.3 2.6 3M12.9 4.1l2.6 3"/><path d="M10.5 13.2v4.6l3.8-2.3z" fill="currentColor"/>'),
        series: ic('<rect x="3" y="6.5" width="18" height="12" rx="2"/><path d="M6.5 3.5h11M8.5 21h7"/><path d="M10.5 10v5l4-2.5z" fill="currentColor"/>'),
        anime: ic('<path d="M2.8 12.5S6.2 6.8 12 6.8s9.2 5.7 9.2 5.7-3.4 5.7-9.2 5.7-9.2-5.7-9.2-5.7z"/><circle cx="12" cy="12.5" r="3.3"/><circle cx="13.2" cy="11.3" r=".9" fill="currentColor"/><path d="m18.8 2.5.6 1.5 1.6.6-1.6.6-.6 1.5-.6-1.5-1.6-.6 1.6-.6z" fill="currentColor"/>'),
        cartoon: ic('<circle cx="6.3" cy="6.3" r="2.6"/><circle cx="17.7" cy="6.3" r="2.6"/><circle cx="12" cy="13.2" r="7.3"/><ellipse cx="12" cy="15.8" rx="2.8" ry="2.1"/><circle cx="9.2" cy="11.6" r=".8" fill="currentColor"/><circle cx="14.8" cy="11.6" r=".8" fill="currentColor"/><path d="M11.3 15.2h1.4"/>'),
        tvon: ic('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="m8 3 4 4 4-4"/><path d="M6.5 11h3.4M8.2 11v5.5M12 11l1.9 5.5 1.9-5.5"/><circle cx="18.2" cy="10" r=".7" fill="currentColor"/>'),
        live: ic('<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M8.3 8.3a5.2 5.2 0 0 0 0 7.4M15.7 8.3a5.2 5.2 0 0 1 0 7.4M5.4 5.4a9.3 9.3 0 0 0 0 13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2"/>'),
        home: ic('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
        reel: ic('<circle cx="11" cy="11" r="8"/><circle cx="11" cy="11" r="1.4"/><circle cx="11" cy="6.3" r="1.7"/><circle cx="11" cy="15.7" r="1.7"/><circle cx="6.3" cy="11" r="1.7"/><circle cx="15.7" cy="11" r="1.7"/><path d="M17 17.5c1.5 1.5 3 2.5 4.5 2.5"/>'),
        popcorn: ic('<path d="M6 10h12l-1.6 10.2a1 1 0 0 1-1 .8H8.6a1 1 0 0 1-1-.8z"/><path d="M10 10.5 10.6 21M14 10.5 13.4 21"/><path d="M6.2 10a2.4 2.4 0 0 1 1.3-4.3 3 3 0 0 1 5.2-1.6 2.8 2.8 0 0 1 4.6 2 2.3 2.3 0 0 1 .5 3.9"/>'),
        masks: ic('<path d="M3 4.5c3-1.3 6.2-1.3 9.5 0v5.2c0 3.2-2 5.3-4.8 5.3S3 12.9 3 9.7z"/><path d="M5.6 8h.01M9.9 8h.01M5.8 11c1 .9 2.8.9 3.8 0"/><path d="M13.5 9.8c2.8-1 5.4-.9 7.5.3v5c0 3-1.9 5-4.5 5-1.6 0-3-.8-3.7-2.1"/><path d="M15.6 13.2h.01M19 13.2h.01M15.6 17.2c.9-.8 2.6-.8 3.4 0"/>'),
        ghost: ic('<path d="M5 21V11a7 7 0 0 1 14 0v10l-2.4-1.8L14.3 21 12 19.2 9.7 21l-2.3-1.8z"/><path d="M9.5 11h.01M14.5 11h.01"/><path d="M10.5 14.5a2 2 0 0 0 3 0"/>'),
        heart: ic('<path d="M12 20.5s-8-4.7-8-10.3A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 8 2.6c0 5.6-8 10.3-8 10.3z"/>'),
        compass: ic('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/><path d="M12 3v1.6M12 19.4V21M3 12h1.6M19.4 12H21"/>'),
        blast: ic('<path d="m12 2.5 1.9 4.6 4.7-1.8-1.8 4.7 4.6 1.9-4.6 1.9 1.8 4.7-4.7-1.8L12 21.5l-1.9-4.6-4.7 1.8 1.8-4.7-4.6-1.9 4.6-1.9-1.8-4.7 4.7 1.8z"/><circle cx="12" cy="12" r="2.6"/>'),
        bulb: ic('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5v-.5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/><path d="M12 7v4l2 1"/>'),
        ufo: ic('<path d="M8 9.5a4 4 0 0 1 8 0"/><ellipse cx="12" cy="11" rx="9" ry="2.8"/><path d="m8.5 14-2 6.5M15.5 14l2 6.5M12 14v7"/>'),
        detective: ic('<path d="M3 10.5h14M5 10.5c.5-3.5 1.6-6 5-6s4.5 2.5 5 6"/><path d="M6.5 7.8c2.2.9 4.8.9 7 0"/><circle cx="15.5" cy="16" r="3.3"/><path d="m18 18.5 3 3"/><path d="M5 14h5"/>'),
        cup: ic('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3"/><path d="M3 21h15"/>'),
        castle: ic('<path d="M4 21V9h3V6h2v3h6V6h2v3h3v12z"/><path d="M4 9V6.5M20 9V6.5M10 21v-4a2 2 0 0 1 4 0v4"/><path d="M12 6V2.5l3 1.2-3 1.2"/>'),
        globe: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9S14.5 18.4 12 21c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>'),
        column: ic('<path d="M4 20h16M5 17h14M6 8h12M5 6l7-3 7 3"/><path d="M8 8v9M12 8v9M16 8v9"/>'),
        note: ic('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/><path d="M9 9l11-2"/>'),
        question: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8"/><path d="M12 17h.01"/>'),
        target: ic('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
        sword: ic('<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6z"/><path d="m9 15 6-6M13 9h2v2"/>'),
        hat: ic('<path d="M2.5 15.5c3 2 16 2 19 0"/><path d="M6 15.2c-.4-3.2.3-7.4 2.4-8.7 1.1-.7 2.3.6 3.6.6s2.5-1.3 3.6-.6c2.1 1.3 2.8 5.5 2.4 8.7"/><path d="M6.4 12.5c3.5 1 7.7 1 11.2 0"/>'),
        balloon: ic('<path d="M12 15c-3.3 0-6-3-6-6.5S8.7 2.5 12 2.5s6 2.6 6 6-2.7 6.5-6 6.5z"/><path d="m11 15 1 1.5 1-1.5M12 16.5c0 2-2 2.3-2 4.5"/>'),
        news: ic('<path d="M4 5h13v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v10a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12.5h7M7 16h4"/>'),
        camera: ic('<rect x="2.5" y="7" width="13" height="10" rx="2"/><path d="m15.5 10.5 6-3v9l-6-3"/><circle cx="6" cy="4.5" r="1.8"/><circle cx="11" cy="4.5" r="1.8"/>'),
        mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
        bubbles: ic('<path d="M4 16.5V6a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7.5z"/><path d="M17 9h1.5a2 2 0 0 1 2 2v9l-3.2-2.7H11a2 2 0 0 1-2-2V14"/>'),
        trophy: ic('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5a3 3 0 0 0 3 4M17 5.5h2.5a3 3 0 0 1-3 4M12 14v3.5M8 21h8M9 17.5h6V21H9z"/>'),
        search: ic('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
        magnet: ic('<path d="M5 3h4v8a3 3 0 0 0 6 0V3h4v8a7 7 0 0 1-14 0z"/><path d="M5 7h4M15 7h4"/>'),
        star: ic('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>'),
        dice: ic('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="16" cy="8" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="8" cy="16" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/>'),
        smile: ic('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>')
    };

    // TMDB genre id -> glyph; mood id -> glyph
    var GENRE_ICON = {
        28: 'blast', 12: 'compass', 16: 'cartoon', 35: 'masks', 80: 'detective', 99: 'globe', 18: 'masks', 10751: 'cartoon',
        14: 'castle', 36: 'column', 27: 'ghost', 10402: 'note', 9648: 'question', 10749: 'heart', 878: 'ufo', 10770: 'tvon',
        53: 'target', 10752: 'sword', 37: 'hat', 10759: 'compass', 10762: 'balloon', 10763: 'news', 10764: 'camera',
        10765: 'ufo', 10766: 'bubbles', 10767: 'mic', 10768: 'sword'
    };
    var MOOD_ICON = { laugh: 'smile', scary: 'ghost', love: 'heart', adventure: 'compass', action: 'blast', think: 'bulb', family: 'cartoon', scifi: 'ufo', crime: 'detective', cozy: 'cup' };

    // Colours for "app" style icons and the 16:9 launcher tiles
    var TILE_COLORS = {
        main: ['#7c3aed', '#c084fc'], movie: ['#dc2626', '#f97316'], tv: ['#2563eb', '#38bdf8'], anime: ['#db2777', '#f472b6'],
        cartoon: ['#d97706', '#fbbf24'], iptv: ['#0d9488', '#2dd4bf'], live: ['#b91c1c', '#ef4444'], mood: ['#9333ea', '#f472b6'],
        tonight: ['#4f46e5', '#22d3ee'], services: ['#e11d48', '#7c3aed'], search: ['#334155', '#64748b']
    };
    var TILE_PALETTE = [['#7c3aed', '#a78bfa'], ['#0891b2', '#22d3ee'], ['#16a34a', '#4ade80'], ['#ea580c', '#fb923c'], ['#be123c', '#fb7185'], ['#4338ca', '#818cf8'], ['#0f766e', '#5eead4'], ['#a16207', '#facc15']];

    function tileColor(id) {
        if (TILE_COLORS[id]) return TILE_COLORS[id];
        var h = 0;
        for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
        return TILE_PALETTE[h % TILE_PALETTE.length];
    }

    /**
     * App icon: the Lampa logo mark in 50 looks. All drawn here (no pictures to download), 64x64.
     * uid keeps gradient ids unique when several icons are on one page.
     */
    var LAMPA_MARK = '<path d="M81.67 103.11C98.57 93.72 110 75.7 110 55 110 24.62 85.38 0 55 0S0 24.62 0 55c0 20.7 11.43 38.72 28.33 48.11C14.89 94.37 6 79.22 6 62c0-27.06 21.94-49 49-49s49 21.94 49 49c0 17.22-8.89 32.37-22.33 41.11z"/>' +
        '<path d="M92.95 80.01A41.8 41.8 0 0 0 97 62c0-23.2-18.8-42-42-42S13 38.8 13 62c0 6.44 1.45 12.55 4.05 18.01A39.2 39.2 0 0 1 16 71c0-21.54 17.46-39 39-39s39 17.46 39 39c0 3.1-.36 6.12-1.05 9.01z"/>' +
        '<path d="M55 89c14.36 0 26-11.64 26-26 0-5.07-1.45-9.8-3.96-13.8A30.9 30.9 0 0 1 86 71c0 17.12-13.88 31-31 31S24 88.12 24 71c0-8.5 3.42-16.2 8.96-21.8A25.9 25.9 0 0 0 29 63c0 14.36 11.64 26 26 26z"/>' +
        '<circle cx="55" cy="63" r="18"/>';

    var AppIcon = {
        seq: 0,

        // id, names [ru, uk, en], background [from, to] or colour, mark colour or [from, to], decoration
        V: [
            ['classic', ['Lampa', 'Lampa', 'Lampa'], ['#2a2d31', '#1d1f20'], '#fff'],
            ['violet', ['Фиолетовый', 'Фіолетовий', 'Violet'], ['#8b5cf6', '#4c1d95'], '#fff'],
            ['neon', ['Неон', 'Неон', 'Neon'], '#0d0a17', ['#f0abfc', '#8b5cf6'], 'glow'],
            ['white', ['Белый', 'Білий', 'White'], ['#ffffff', '#e5e7eb'], '#1d1f20'],
            ['black', ['Чёрный', 'Чорний', 'Black'], '#000', '#fff'],
            ['blue', ['Синий', 'Синій', 'Blue'], ['#3b82f6', '#1e3a8a'], '#fff'],
            ['cyan', ['Бирюза', 'Бірюза', 'Teal'], ['#22d3ee', '#0e7490'], '#fff'],
            ['green', ['Зелёный', 'Зелений', 'Green'], ['#4ade80', '#166534'], '#fff'],
            ['red', ['Красный', 'Червоний', 'Red'], ['#ef4444', '#7f1d1d'], '#fff'],
            ['orange', ['Оранжевый', 'Помаранчевий', 'Orange'], ['#fb923c', '#c2410c'], '#fff'],
            ['pink', ['Розовый', 'Рожевий', 'Pink'], ['#f9a8d4', '#be185d'], '#fff'],
            ['gold', ['Золото', 'Золото', 'Gold'], '#0c0a09', ['#fde68a', '#b45309'], 'frame'],
            ['silver', ['Серебро', 'Срібло', 'Silver'], ['#475569', '#0f172a'], ['#f8fafc', '#94a3b8']],
            ['sunset', ['Закат', 'Захід сонця', 'Sunset'], ['#f97316', '#7c3aed'], '#fff'],
            ['ocean', ['Океан', 'Океан', 'Ocean'], ['#06b6d4', '#1e1b4b'], '#fff', 'waves'],
            ['forest', ['Лес', 'Ліс', 'Forest'], ['#14532d', '#052e16'], '#bbf7d0', 'pines'],
            ['lava', ['Лава', 'Лава', 'Lava'], ['#7f1d1d', '#1c0a0a'], ['#fde047', '#ef4444'], 'glow'],
            ['ice', ['Лёд', 'Лід', 'Ice'], ['#e0f2fe', '#7dd3fc'], '#0c4a6e', 'frost'],
            ['rainbow', ['Радуга', 'Веселка', 'Rainbow'], 'rainbow', '#fff'],
            ['mint', ['Мята', "М'ята", 'Mint'], ['#99f6e4', '#14b8a6'], '#134e4a'],
            ['ukraine', ['Украина', 'Україна', 'Ukraine'], 'ua', '#fff'],
            ['ukraine2', ['Украина: знак', 'Україна: знак', 'Ukraine: mark'], '#111827', ['#0057b7', '#ffd700'], 'uamark'],
            ['winter', ['Зима', 'Зима', 'Winter'], ['#1e3a8a', '#0b1230'], '#fff', 'snow'],
            ['newyear', ['Новый год', 'Новий рік', 'New Year'], ['#2a2d31', '#1d1f20'], '#fff', 'hat'],
            ['xmas', ['Гирлянда', 'Гірлянда', 'Garland'], ['#14532d', '#022c22'], '#fff', 'garland'],
            ['autumn', ['Осень', 'Осінь', 'Autumn'], ['#f97316', '#7c2d12'], '#fff7ed', 'leaves'],
            ['spring', ['Весна', 'Весна', 'Spring'], ['#bef264', '#16a34a'], '#fff', 'flowers'],
            ['summer', ['Лето', 'Літо', 'Summer'], ['#fde047', '#f97316'], '#fff', 'sun'],
            ['sakura', ['Сакура', 'Сакура', 'Sakura'], ['#f9a8d4', '#be185d'], '#fff', 'sakura'],
            ['halloween', ['Хэллоуин', 'Хелловін', 'Halloween'], ['#1c1917', '#0c0a09'], ['#fb923c', '#ea580c'], 'bats'],
            ['valentine', ['Валентинка', 'Валентинка', 'Valentine'], ['#fb7185', '#9f1239'], '#fff', 'hearts'],
            ['night', ['Ночь', 'Ніч', 'Night'], ['#1e1b4b', '#020617'], '#fef9c3', 'stars'],
            ['space', ['Космос', 'Космос', 'Space'], ['#312e81', '#000'], '#fff', 'planet'],
            ['cinema', ['Кинолента', 'Кіноплівка', 'Film strip'], 'film', '#fff'],
            ['clapper', ['Хлопушка', 'Хлопавка', 'Clapper'], '#111827', '#fff', 'clap'],
            ['popcorn', ['Попкорн', 'Попкорн', 'Popcorn'], 'popcorn', '#fff', 'kernels'],
            ['3d', ['3D-очки', '3D-окуляри', '3D glasses'], ['#1d1f20', '#0b0b0b'], '#fff', 'anaglyph'],
            ['imax', ['Большой экран', 'Великий екран', 'Big screen'], ['#0ea5e9', '#0c4a6e'], '#fff', 'screen'],
            ['oscar', ['Премия', 'Премія', 'Award'], ['#1c1917', '#000'], ['#fde68a', '#d97706'], 'laurel'],
            ['noir', ['Нуар', 'Нуар', 'Noir'], ['#d4d4d4', '#262626'], '#000', 'blinds'],
            ['vhs', ['VHS', 'VHS', 'VHS'], ['#1e1b4b', '#0f0a1e'], '#fff', 'vhs'],
            ['retro', ['Ретро ТВ', 'Ретро ТБ', 'Retro TV'], ['#a16207', '#422006'], '#fef3c7', 'scan'],
            ['matrix', ['Матрица', 'Матриця', 'Matrix'], '#000', '#22c55e', 'code'],
            ['cyber', ['Киберпанк', 'Кіберпанк', 'Cyberpunk'], ['#f0abfc', '#0e7490'], '#fef08a', 'grid'],
            ['glitch', ['Глитч', 'Гліч', 'Glitch'], '#0b0b10', '#fff', 'glitch'],
            ['popart', ['Поп-арт', 'Поп-арт', 'Pop art'], ['#facc15', '#f43f5e'], '#111', 'dots'],
            ['pixel', ['8-бит', '8-біт', '8-bit'], ['#4338ca', '#1e1b4b'], '#fff', 'pixel'],
            ['carbon', ['Карбон', 'Карбон', 'Carbon'], 'carbon', ['#e5e7eb', '#9ca3af']],
            ['outline', ['Контур', 'Контур', 'Outline'], ['#2a2d31', '#1d1f20'], 'line'],
            ['glass', ['Стекло', 'Скло', 'Glass'], ['#a78bfa', '#38bdf8'], 'rgba(255,255,255,0.85)', 'shine']
        ],

        // the installed app's icon lives in the APK: no plugin can change it, so the logo stays the stock Lampa mark
        current: function () { return 'classic'; },
        url: function () { return ''; },
        find: function (id) { return AppIcon.V.filter(function (v) { return v[0] === id; })[0] || AppIcon.V[0]; },

        name: function (id) {
            var lang = String(sget('language', 'ru'));
            var n = AppIcon.find(id)[1];
            return lang === 'uk' ? n[1] : lang === 'en' ? n[2] : n[0];
        },

        svg: function (id) {
            var v = AppIcon.find(id);
            var u = 'andri' + (++AppIcon.seq);
            var defs = '', back = '', front = '', paint;
            var grad = function (gid, c, vertical) { return '<linearGradient id="' + u + gid + '" x1="0" y1="0" x2="' + (vertical ? 0 : 1) + '" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>'; };
            var rect = function (fill) { return '<rect x="2" y="2" width="60" height="60" rx="14" fill="' + fill + '"/>'; };
            var rnd = (function (seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; })(id.length * 97 + id.charCodeAt(0));

            // background
            var bg = v[2];
            defs += '<clipPath id="' + u + 'c"><rect x="2" y="2" width="60" height="60" rx="14"/></clipPath>';
            if (bg instanceof Array) { defs += grad('b', bg, true); back = rect('url(#' + u + 'b)'); }
            else if (bg === 'rainbow') { defs += '<linearGradient id="' + u + 'b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef4444"/><stop offset=".25" stop-color="#f59e0b"/><stop offset=".5" stop-color="#22c55e"/><stop offset=".75" stop-color="#3b82f6"/><stop offset="1" stop-color="#a855f7"/></linearGradient>'; back = rect('url(#' + u + 'b)'); }
            else if (bg === 'ua') back = '<g clip-path="url(#' + u + 'c)"><rect x="2" y="2" width="60" height="30" fill="#0057b7"/><rect x="2" y="32" width="60" height="30" fill="#ffd700"/></g>';
            else if (bg === 'film') {
                back = rect('#111827') + '<g fill="#e5e7eb">';
                for (var i = 0; i < 6; i++) back += '<rect x="' + (6 + i * 9.5) + '" y="5" width="5" height="4" rx="1"/><rect x="' + (6 + i * 9.5) + '" y="55" width="5" height="4" rx="1"/>';
                back += '</g>';
            }
            else if (bg === 'popcorn') {
                back = '<g clip-path="url(#' + u + 'c)">';
                for (var s = 0; s < 6; s++) back += '<rect x="' + (2 + s * 10) + '" y="2" width="10" height="60" fill="' + (s % 2 ? '#fff' : '#dc2626') + '"/>';
                back += '</g>';
            }
            else if (bg === 'carbon') {
                defs += '<pattern id="' + u + 'p" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#18181b"/><rect width="3" height="3" fill="#27272a"/><rect x="3" y="3" width="3" height="3" fill="#27272a"/></pattern>';
                back = rect('url(#' + u + 'p)');
            }
            else back = rect(bg);

            // mark colour
            var m = v[3];
            if (m instanceof Array) { defs += grad('m', m, true); paint = 'fill="url(#' + u + 'm)"'; }
            else if (m === 'line') paint = 'fill="none" stroke="#fff" stroke-width="5"';
            else paint = 'fill="' + m + '"';

            var my = 12, ms = 0.4;
            var deco = v[4] || '';
            var star = function (x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; };

            switch (deco) {
                case 'glow':
                    defs += '<filter id="' + u + 'f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter>';
                    break;
                case 'frame':
                    front += '<rect x="3.5" y="3.5" width="57" height="57" rx="12.5" fill="none" stroke="url(#' + u + 'm)" stroke-width="1.6"/>';
                    break;
                case 'waves':
                    back += '<g clip-path="url(#' + u + 'c)" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"><path d="M2 52c6-4 12-4 18 0s12 4 18 0 12-4 18 0 6 4 6 4"/><path d="M2 58c6-4 12-4 18 0s12 4 18 0 12-4 18 0"/></g>';
                    break;
                case 'pines':
                    back += '<g fill="#166534" opacity=".8"><path d="M6 58 12 44l6 14z"/><path d="M46 58l6-16 6 16z"/><path d="M38 58l4-9 4 9z"/></g>';
                    break;
                case 'frost':
                    back += '<g stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".8"><path d="M10 8v8M6 10l8 4M6 14l8-4"/><path d="M54 48v8M50 50l8 4M50 54l8-4"/></g>';
                    break;
                case 'uamark':
                    break;
                case 'snow':
                    for (var k = 0; k < 14; k++) back += star(4 + rnd() * 56, 4 + rnd() * 40, .6 + rnd() * 1.1, '#e0f2fe');
                    back += '<path d="M2 52c8-4 14-2 20 0s12 3 18 0 14-3 22 0v-2 4c0 4.4-3.6 8-8 8H10c-4.4 0-8-3.6-8-8z" fill="#f0f9ff"/>';
                    my = 9;
                    break;
                case 'hat':
                    front += '<path d="M14 26c3-11 14-17 26-13l5 13z" fill="#dc2626"/><path d="M11 27c9-3 25-3 36 0" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M39 13c4-2 9-1 11 3" stroke="#dc2626" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="51" cy="18" r="3.6" fill="#fff"/>';
                    my = 16;
                    break;
                case 'garland':
                    back += '<path d="M2 10q15 10 30 0t30 0" fill="none" stroke="#a3e635" stroke-width="1"/>';
                    ['#ef4444', '#facc15', '#3b82f6', '#ec4899', '#22c55e'].forEach(function (c, i) { back += star(7 + i * 12.5, 13.5 - (i % 2) * 2, 2.1, c); });
                    my = 15;
                    break;
                case 'leaves':
                    [[10, 10, -30, '#fbbf24'], [54, 12, 40, '#dc2626'], [9, 52, 20, '#ea580c'], [55, 53, -50, '#facc15']].forEach(function (l) {
                        back += '<path transform="translate(' + l[0] + ' ' + l[1] + ') rotate(' + l[2] + ')" d="M0-6c4 2 5 6 0 12-5-6-4-10 0-12z" fill="' + l[3] + '"/>';
                    });
                    break;
                case 'flowers':
                case 'sakura':
                    var pc = deco === 'sakura' ? '#fff1f7' : '#fef9c3';
                    [[10, 10, 1], [53, 12, .8], [10, 53, .7], [54, 52, 1]].forEach(function (f) {
                        back += '<g transform="translate(' + f[0] + ' ' + f[1] + ') scale(' + f[2] + ')" fill="' + pc + '"><circle cy="-3" r="2.4"/><circle cx="2.9" cy="-.9" r="2.4"/><circle cx="1.8" cy="2.5" r="2.4"/><circle cx="-1.8" cy="2.5" r="2.4"/><circle cx="-2.9" cy="-.9" r="2.4"/><circle r="1.3" fill="' + (deco === 'sakura' ? '#f472b6' : '#f59e0b') + '"/></g>';
                    });
                    break;
                case 'sun':
                    back += '<g clip-path="url(#' + u + 'c)" stroke="#fff" stroke-opacity=".35" stroke-width="3">';
                    for (var r = 0; r < 12; r++) { var a = r * Math.PI / 6; back += '<path d="M32 34L' + (32 + Math.cos(a) * 46).toFixed(1) + ' ' + (34 + Math.sin(a) * 46).toFixed(1) + '"/>'; }
                    back += '</g>';
                    break;
                case 'bats':
                    back += '<g fill="#a8a29e"><path d="M10 12c2-2 4-2 5 0 1-2 3-2 5 0-2 0-3 1-5 3-2-2-3-3-5-3z"/><path d="M44 8c2-2 4-2 5 0 1-2 3-2 5 0-2 0-3 1-5 3-2-2-3-3-5-3z"/></g>';
                    break;
                case 'hearts':
                    [[10, 10, .7], [54, 14, .5], [12, 52, .5], [52, 52, .8]].forEach(function (h) {
                        back += '<path transform="translate(' + h[0] + ' ' + h[1] + ') scale(' + h[2] + ')" d="M0 6S-8 1-8-3a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 4-8 9-8 9z" fill="#ffe4e6" opacity=".85"/>';
                    });
                    break;
                case 'stars':
                    for (var t = 0; t < 16; t++) back += star(4 + rnd() * 56, 4 + rnd() * 56, .4 + rnd() * .9, '#fff');
                    back += '<path d="M52 8a7 7 0 1 0 4 12 6 6 0 0 1-4-12z" fill="#fef9c3"/>';
                    break;
                case 'planet':
                    for (var q = 0; q < 12; q++) back += star(4 + rnd() * 56, 4 + rnd() * 56, .4 + rnd() * .8, '#fff');
                    back += '<circle cx="51" cy="13" r="5" fill="#f97316"/><ellipse cx="51" cy="13" rx="9" ry="2.2" fill="none" stroke="#fde68a" stroke-width="1"/>';
                    break;
                case 'clap':
                    back += '<g clip-path="url(#' + u + 'c)"><rect x="2" y="2" width="60" height="11" fill="#f8fafc"/>';
                    for (var c2 = 0; c2 < 6; c2++) back += '<path d="M' + (4 + c2 * 11) + ' 2h5l-6 11h-5z" fill="#111827"/>';
                    back += '</g>';
                    my = 15;
                    break;
                case 'kernels':
                    front = '';
                    defs += '<filter id="' + u + 's"><feDropShadow dx="0" dy="1" stdDeviation="1.2" flood-opacity=".5"/></filter>';
                    break;
                case 'anaglyph':
                    break;
                case 'screen':
                    back += '<path d="M6 12q26-6 52 0" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none"/>';
                    my = 14;
                    break;
                case 'laurel':
                    front += '<g fill="url(#' + u + 'm)" opacity=".9">';
                    for (var l2 = 0; l2 < 5; l2++) {
                        front += '<ellipse cx="' + (9 + l2 * 1.2) + '" cy="' + (48 - l2 * 7) + '" rx="1.6" ry="3.4" transform="rotate(' + (-30 + l2 * 8) + ' ' + (9 + l2 * 1.2) + ' ' + (48 - l2 * 7) + ')"/>';
                        front += '<ellipse cx="' + (55 - l2 * 1.2) + '" cy="' + (48 - l2 * 7) + '" rx="1.6" ry="3.4" transform="rotate(' + (30 - l2 * 8) + ' ' + (55 - l2 * 1.2) + ' ' + (48 - l2 * 7) + ')"/>';
                    }
                    front += '</g>';
                    ms = 0.34; my = 15;
                    break;
                case 'blinds':
                    back += '<g clip-path="url(#' + u + 'c)" fill="#000" opacity=".22">';
                    for (var b2 = 0; b2 < 7; b2++) back += '<rect x="2" y="' + (4 + b2 * 9) + '" width="60" height="4"/>';
                    back += '</g>';
                    break;
                case 'vhs':
                    back += '<g clip-path="url(#' + u + 'c)"><rect x="2" y="44" width="60" height="3" fill="#f43f5e"/><rect x="2" y="48" width="60" height="3" fill="#f59e0b"/><rect x="2" y="52" width="60" height="3" fill="#22d3ee"/></g>';
                    my = 8; ms = 0.36;
                    break;
                case 'scan':
                case 'code':
                    back += '<g clip-path="url(#' + u + 'c)" fill="' + (deco === 'code' ? '#16a34a' : '#000') + '" opacity="' + (deco === 'code' ? '.5' : '.18') + '">';
                    if (deco === 'scan') for (var sl = 0; sl < 20; sl++) back += '<rect x="2" y="' + (2 + sl * 3) + '" width="60" height="1"/>';
                    else for (var cl = 0; cl < 9; cl++) back += '<rect x="' + (5 + cl * 6.5) + '" y="' + (2 + rnd() * 20) + '" width="2" height="' + (14 + rnd() * 30) + '" rx="1"/>';
                    back += '</g>';
                    break;
                case 'grid':
                    back += '<g clip-path="url(#' + u + 'c)" stroke="#fff" stroke-opacity=".3" stroke-width=".8">';
                    for (var g2 = 0; g2 < 8; g2++) back += '<path d="M' + (2 + g2 * 8) + ' 2v60M2 ' + (2 + g2 * 8) + 'h60"/>';
                    back += '</g>';
                    break;
                case 'glitch':
                    break;
                case 'dots':
                    defs += '<pattern id="' + u + 'd" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.1" fill="#000" opacity=".25"/></pattern>';
                    back += rect('url(#' + u + 'd)');
                    break;
                case 'pixel':
                    break;
                case 'shine':
                    back += '<path d="M2 16C2 8.3 8.3 2 16 2h32c7.7 0 14 6.3 14 14v8C44 30 22 30 2 22z" fill="#fff" opacity=".22"/>';
                    break;
            }

            var tx = 32 - 55 * ms, ty = my;
            var mark = function (extra, dx, dy) { return '<g transform="translate(' + (tx + (dx || 0)).toFixed(2) + ' ' + (ty + (dy || 0)).toFixed(2) + ') scale(' + ms + ')" ' + extra + '>' + LAMPA_MARK + '</g>'; };
            var body;
            if (deco === 'glow') body = mark(paint + ' filter="url(#' + u + 'f)" opacity=".9"') + mark(paint);
            else if (deco === 'anaglyph' || deco === 'glitch') body = mark('fill="#22d3ee" opacity=".85"', -1.6, 0) + mark('fill="#f43f5e" opacity=".85"', 1.6, 0) + mark(paint);
            else if (deco === 'uamark') { defs += '<linearGradient id="' + u + 'u" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#0057b7"/><stop offset=".5" stop-color="#ffd700"/></linearGradient>'; body = mark('fill="url(#' + u + 'u)"'); }
            else if (deco === 'kernels') body = mark('fill="#fff" filter="url(#' + u + 's)"');
            else if (deco === 'pixel') {
                body = '<g fill="#fff">';
                // a stepped version of the mark: rings drawn as square blocks
                for (var py = 0; py < 11; py++) for (var px = 0; px < 12; px++) {
                    var dx = px - 5.5, dy = py - 6, d = Math.sqrt(dx * dx + dy * dy);
                    if (py > 9 && (d > 3.2)) continue;
                    if (d < 2.2 || (d > 3.2 && d < 4.2 && py > 3) || (d > 5 && d < 6 && py < 10)) body += '<rect x="' + (14 + px * 3) + '" y="' + (13 + py * 3) + '" width="2.8" height="2.8"/>';
                }
                body += '</g>';
            }
            else body = mark(paint);

            return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs>' + defs + '</defs>' + back + body + front + '</svg>';
        },

        /** Icon markup for the header / boot screen: a custom picture if set, else the chosen look. */
        html: function () {
            var url = AppIcon.url();
            if (url) return '<img class="andr-appicon__img" alt="" src="' + esc(url) + '">';
            return AppIcon.svg(AppIcon.current());
        },

        /**
         * Browser tab icon and the icon used when Lampa (web version) is added to a phone home screen.
         * The icon of an installed APK is inside the APK: a plugin cannot change it.
         */
        favicon: function () {
            try {
                var href = AppIcon.url() || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(AppIcon.svg(AppIcon.current()));
                ['icon', 'apple-touch-icon'].forEach(function (rel) {
                    var link = document.querySelector('link[rel="' + rel + '"]') || document.querySelector('link[rel~="' + rel + '"]');
                    if (!link) { link = document.createElement('link'); link.rel = rel; document.head.appendChild(link); }
                    link.href = href;
                });
            } catch (e) { }
        },

        apply: function () {
            if (Head.html) Head.html.find('.andr-logo__mark').html(AppIcon.html());
            AppIcon.favicon();
        }
    };

    /* =====================================================================
       Boot screen: replaces Lampa's loading screen (not drawn over it).
       Runs as soon as the file is loaded, while Lampa is still starting.
       ===================================================================== */

    var Boot = {
        STYLES: ['pulse', 'cinema', 'neon', 'minimal', 'stock'],

        style: function () { return String(sget('andrprod_boot', 'pulse') || 'pulse'); },

        markup: function (style) {
            var count = '';
            if (style === 'cinema') {
                count = '<div class="andr-boot__count"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="andr-boot__sweep" cx="50" cy="50" r="44"/><path d="M50 2v96M2 50h96"/></svg>' +
                    '<span>3</span><span>2</span><span>1</span></div>';
            }
            return '<div class="andr-boot andr-boot--' + style + (Theme.lite() ? ' andr-boot--lite' : '') + '">' +
                '<div class="andr-boot__bg"></div>' + count +
                '<div class="andr-boot__center">' +
                '<div class="andr-boot__icon">' + AppIcon.html() + '</div>' +
                '<div class="andr-boot__name">ANDRPROD</div>' +
                '<div class="andr-boot__bar"><i></i></div>' +
                '</div></div>';
        },

        css: function () {
            if (document.getElementById('andrprod-style')) return;
            var style = document.createElement('style');
            style.id = 'andrprod-style';
            style.textContent = CSS;
            document.head.appendChild(style);
        },

        /** Swaps Lampa's welcome picture and progress text for the chosen animation. Lampa removes it when ready. */
        run: function () {
            try {
                if (window.appready || !Theme.enabled()) return;
                var style = Boot.style();
                if (style === 'stock') return;
                var welcome = $('.welcome');
                if (!welcome.length) return;
                Boot.css();
                welcome.addClass('andr-welcome');
                $('.lp-step').parent().addClass('andr-boot-hidden');
                // on body, above Lampa's screen: it stays until its animation has played, even if Lampa is ready sooner
                Boot.el = $(Boot.markup(style)).appendTo('body');
                Boot.started = Date.now();
                Boot.min = style === 'cinema' ? 3300 : 1700;
                setTimeout(Boot.finish, 20000);
            } catch (e) { }
        },

        /** Called when Lampa is ready: fades out once the animation has had its time. */
        finish: function () {
            var el = Boot.el;
            if (!el) return;
            Boot.el = null;
            setTimeout(function () {
                el.addClass('andr-boot--out');
                setTimeout(function () { el.remove(); }, 500);
            }, Math.max(0, Boot.min - (Date.now() - Boot.started)) + 1200);
        },

        /** Plays the chosen animation once, full screen, so it can be seen without restarting. */
        preview: function (style) {
            var el = $(Boot.markup(style || Boot.style())).addClass('andr-boot--preview');
            $('body').append(el);
            var done = function () {
                window.removeEventListener('keydown', key, true);
                el.addClass('andr-boot--out');
                setTimeout(function () { el.remove(); }, 500);
            };
            var key = function (e) { e.preventDefault(); e.stopImmediatePropagation(); clearTimeout(t); done(); };
            window.addEventListener('keydown', key, true);
            el.on('click', function () { clearTimeout(t); done(); });
            var t = setTimeout(done, 3400);
        }
    };

    /* =====================================================================
       16:9 launcher tiles on the home screen, like a smart TV app row
       ===================================================================== */

    var Launcher = {
        items: function (all) {
            var list = Head.items().filter(function (n) { return n.id !== 'main'; }).map(function (n) {
                return { id: n.id, title: n.title, icon: n.mine_icon ? n.icon : G[{ movie: 'clapper', tv: 'series', anime: 'anime', cartoon: 'cartoon', iptv: 'tvon', services: 'reel', live: 'live' }[n.id]] || n.icon, run: n.run };
            });
            // streaming first: it is what people look for on a TV
            for (var si = 0; si < list.length; si++) if (list[si].id === 'services') { list.unshift(list.splice(si, 1)[0]); break; }
            var md = Mine.get();
            list = Mine.sort(list, md.launchOrder, function (n) { return n.id; });
            if (!all) list = list.filter(function (n) { return md.launchHidden.indexOf(n.id) < 0; });
            list.splice(Math.min(5, list.length), 0,
                { id: 'mood', title: tr('andr_chip_mood'), icon: G.smile, run: function () { Picker.open('mood'); } },
                { id: 'tonight', title: tr('andr_tonight'), icon: G.dice, run: function () { ProfilePage.open('tonight'); } }
            );
            return list;
        },

        row: function () {
            return function (call) {
                var shape = Cfg.get().launcher;
                call(customRowData({
                    title: tr('andr_launch'),
                    className: 'andr-launch andr-launch--' + shape,
                    build: function (row) {
                        Launcher.items().forEach(function (n) {
                            var c = tileColor(n.id);
                            var el = $('<div class="andr-app selector"><div class="andr-app__ico"></div><div class="andr-app__name"></div></div>');
                            el.css('background-image', 'linear-gradient(135deg, ' + c[0] + ', ' + c[1] + ')');
                            el.find('.andr-app__ico').html(n.icon);
                            el.find('.andr-app__name').text(n.title);
                            row.add(el, n.run);
                        });
                    }
                }));
            };
        }
    };

    var NAV_G = { main: 'home', movie: 'clapper', tv: 'series', anime: 'anime', cartoon: 'cartoon', iptv: 'tvon', services: 'reel', live: 'live' };

    /** Menu icon for the chosen icon set: classic line icons or the cinema set. */
    function navIcon(id, base) {
        if (Cfg.get().nav_icons === 'classic') return I[base];
        return G[NAV_G[id]] || I[base];
    }

    /* =====================================================================
       Personal overrides: menu items, logo, quick access, streaming tiles
       (saved per device, edited in Customize)
       ===================================================================== */

    var Mine = {
        get: function () {
            var d = sget('andrprod_mine', '{}');
            if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = {}; } }
            if (!d || typeof d !== 'object') d = {};
            ['nav', 'svc', 'groups', 'order', 'logo'].forEach(function (k) { if (!d[k] || typeof d[k] !== 'object' || d[k] instanceof Array) d[k] = {}; });
            ['custom', 'navOrder', 'launchHidden', 'launchOrder'].forEach(function (k) { if (!(d[k] instanceof Array)) d[k] = []; });
            return d;
        },
        edit: function (fn) { var d = Mine.get(); fn(d); sset('andrprod_mine', d); },

        /** Stable order by a saved id list; unknown ids keep their place after the listed ones. */
        sort: function (list, order, key) {
            if (!order || !order.length) return list;
            return list.map(function (x, i) {
                var p = order.indexOf(key(x));
                return { x: x, k: p < 0 ? 1000 + i : p, i: i };
            }).sort(function (a, b) { return a.k - b.k || a.i - b.i; }).map(function (o) { return o.x; });
        },

        /** Moves one id left (-1) or right (+1) in the current order and saves it. */
        move: function (ids, id, dir) {
            var i = ids.indexOf(id), j = i + dir;
            if (i < 0 || j < 0 || j >= ids.length) return ids;
            ids = ids.slice();
            ids[i] = ids[j]; ids[j] = id;
            return ids;
        },

        /** Menu items with personal names, icons and order. */
        nav: function (list) {
            var d = Mine.get();
            list.forEach(function (n) {
                var o = d.nav[n.id];
                if (!o) return;
                if (o.title) n.title = o.title;
                if (o.icon && G[o.icon]) { n.icon = G[o.icon]; n.mine_icon = true; }
            });
            var main = list.filter(function (n) { return n.id === 'main'; });
            var rest = list.filter(function (n) { return n.id !== 'main'; });
            return main.concat(Mine.sort(rest, d.navOrder, function (n) { return n.id; }));
        },

        /** Tiles of a streaming group: own services added, hidden ones dropped, own logo and colour applied. */
        items: function (g, withHidden) {
            var d = Mine.get();
            var list = g.items.concat(d.custom.filter(function (c) { return (c.group || 'mine') === g.key; }));
            list = Mine.sort(list, d.order[g.key], function (t) { return t.name; });
            return list.filter(function (t) { return withHidden || !(d.svc[t.name] && d.svc[t.name].hide); }).map(function (t) {
                var o = d.svc[t.name] || {};
                var c = {};
                for (var k in t) c[k] = t[k];
                if (o.logo) { c.img = o.logo; c.mine_logo = true; }
                if (o.color) c.color = o.color;
                if (o.title) c.label = o.title;
                c.hidden = !!o.hide;
                return c;
            });
        },

        groupOn: function (key) { return !Mine.get().groups[key]; }
    };

    var NAV = [
        { id: 'main', icon: 'home', title: 'andr_home', run: function () { if (!menuAction('main')) Lampa.Router.call('main', { title: tr('andr_home') }); } },
        { id: 'movie', icon: 'film', title: 'andr_movies', run: function () { Showcase.open('movie'); } },
        { id: 'tv', icon: 'series', title: 'andr_series', run: function () { Showcase.open('tv'); } },
        { id: 'anime', icon: 'anime', title: 'andr_anime', run: function () { Showcase.open('anime'); } },
        { id: 'cartoon', icon: 'cartoon', title: 'andr_cartoons', run: function () { Showcase.open('cartoon'); } },
        {
            id: 'iptv', icon: 'tv', title: 'andr_tvonline', run: function () {
                var item = findIptvItem();
                if (item) return fire(item[0]);
                Lampa.Select.show({
                    title: tr('andr_tvonline'),
                    items: [{ title: tr('andr_extensions'), subtitle: tr('andr_iptv_missing'), ext: true }],
                    onSelect: function () { Lampa.Extensions.show(); },
                    onBack: function () { Lampa.Controller.toggle('head'); }
                });
            }
        },
        { id: 'services', icon: 'tv', title: 'andr_services', run: function () { Tiles.page(); } },
        { id: 'live', icon: 'live', title: 'andr_streams', run: function () { Twitch.openPage(); } }
    ];

    var Head = {
        html: null,

        build: function () {
            var head = Lampa.Head.render();
            if (head.find('.andr-logo').length) return;

            var logo = $('<div class="andr-logo"><div class="andr-logo__mark">' + AppIcon.html() + '</div><div class="andr-logo__text">ANDRPROD</div><div class="andr-logo__beta">v' + VERSION + '</div></div>');
            logo.on('click', function () { NAV[0].run(); });

            var nav = $('<div class="andr-nav"></div>');
            Head.nav = nav;
            Head.renderNav();
            Head.scrollable(nav);

            var anchor = head.find('.head__menu-icon');
            if (anchor.length) anchor.after(logo); else head.find('.head__body').prepend(logo);
            logo.after(nav);

            var avatar = $('<div class="head__action selector andr-avatar"><div class="andr-avatar__img"></div><div class="andr-avatar__chev">' + I.chev + '</div></div>');
            onEnter(avatar, function () { ProfilePage.open('profile'); });
            var cubIcon = head.find('.open--profile');
            if (cubIcon.length) cubIcon.after(avatar); else head.find('.head__actions').append(avatar);

            Head.html = head;
            AppIcon.favicon();
            Head.updateAvatar();
            Head.updateLogo();

            var fitTimer;
            $(window).on('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(Head.fit, 150); });
            setTimeout(Head.fit, 50);
            setTimeout(Head.fit, 1500);
        },

        /** The navigation scrolls sideways instead of hiding labels; only the edge fades follow the width. */
        fit: function () {
            if (!Head.nav) return;
            // the phone header has two rows: keep the page content below it
            var wrap = document.querySelector('.wrap__content');
            if (wrap) wrap.style.paddingTop = window.innerWidth < 768 && Head.html ? Head.html[0].offsetHeight + 'px' : '';
            var n = Head.nav[0];
            var over = n.scrollWidth > n.clientWidth + 1;
            Head.nav.toggleClass('andr-nav--over', over);
            Head.nav.toggleClass('andr-nav--start', n.scrollLeft <= 2);
            Head.nav.toggleClass('andr-nav--end', n.scrollLeft + n.clientWidth >= n.scrollWidth - 2);
        },

        /** Every item: ANDRPROD sections plus the stock Lampa menu (and plugin items), minus hidden ones. */
        items: function () {
            var list = NAV.filter(function (n) { return n.id !== 'live' || Twitch.configured(); }).map(function (n) {
                return { id: n.id, title: tr(n.title), icon: navIcon(n.id, n.icon), run: n.run };
            });
            var iptv = findIptvItem();
            $('.menu .menu__item').each(function () {
                var el = $(this);
                var action = String(el.data('action') || '');
                var text = $.trim(el.find('.menu__text').text() || el.text());
                if (!text || el.closest('.andr-nav').length) return;
                if (/^(main|movie|tv|anime|cartoon|feed|console|edit)$/.test(action)) return;
                if (/shots|шотс|лента|стрічка|консоль|console/i.test(text + ' ' + action)) return;
                if (iptv && iptv[0] === this) return;
                var id = 'm_' + (action || text.toLowerCase().replace(/[^a-zа-яіїєё0-9]+/gi, '_'));
                if (list.some(function (x) { return x.id === id; })) return;
                list.push({
                    id: id,
                    title: text,
                    icon: el.find('.menu__ico').html() || I.list,
                    run: function () {
                        // look the item up again: Lampa may re-render its menu
                        var live = $('.menu .menu__item').filter(function () {
                            var a = String($(this).data('action') || '');
                            return action ? a === action : $.trim($(this).find('.menu__text').text()) === text;
                        })[0];
                        if (live) fire(live);
                    }
                });
            });
            return Mine.nav(list);
        },

        hidden: function () {
            var h = sget('andrprod_nav_hidden', '[]');
            if (typeof h === 'string') { try { h = JSON.parse(h); } catch (e) { h = []; } }
            return h instanceof Array ? h : [];
        },

        setHidden: function (id, hide) {
            var h = Head.hidden().filter(function (x) { return x !== id; });
            if (hide) h.push(id);
            sset('andrprod_nav_hidden', h);
            Head.renderNav();
        },

        renderNav: function () {
            var nav = Head.nav;
            if (!nav) return;
            var hidden = Head.hidden();
            var active = nav.find('.andr-nav__item.active').data('nav');
            nav.empty();
            Head.items().forEach(function (n) {
                if (n.id !== 'main' && hidden.indexOf(n.id) >= 0) return;
                var tc = tileColor(n.id);
                var el = $('<div class="andr-nav__item selector" data-nav="' + esc(n.id) + '"><span class="andr-nav__ico" style="--andr-ia:' + tc[0] + ';--andr-ib:' + tc[1] + '">' + n.icon + '</span><span class="andr-nav__text">' + esc(n.title) + '</span></div>');
                if (n.id === active) el.addClass('active');
                onEnter(el, n.run);
                // native listener: Lampa's head controller rebinds jQuery hover:focus handlers on its buttons
                el[0].addEventListener('hover:focus', function () { Head.reveal(el); });
                nav.append(el);
            });
            setTimeout(Head.fit, 30);
        },

        /** Keeps the focused item in view when moving with the remote / keyboard. */
        reveal: function (el) {
            var n = Head.nav[0], item = el[0];
            var left = item.offsetLeft - n.offsetLeft, pad = 24;
            if (left < n.scrollLeft + pad) Head.scrollTo(left - pad);
            else if (left + item.offsetWidth > n.scrollLeft + n.clientWidth - pad) Head.scrollTo(left + item.offsetWidth - n.clientWidth + pad);
        },

        scrollTo: function (x) {
            var n = Head.nav[0];
            x = Math.max(0, Math.min(x, n.scrollWidth - n.clientWidth));
            if (n.scrollTo) { try { n.scrollTo({ left: x, behavior: 'smooth' }); } catch (e) { n.scrollLeft = x; } }
            else n.scrollLeft = x;
        },

        /** Mouse wheel and drag scroll the bar on laptops; touch scrolls natively on phones and tablets. */
        scrollable: function (nav) {
            var n = nav[0];
            nav.on('scroll', function () { Head.fit(); });
            n.addEventListener('wheel', function (e) {
                if (n.scrollWidth <= n.clientWidth) return;
                var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
                n.scrollLeft += d;
                e.preventDefault();
            }, { passive: false });
            var down = false, sx = 0, sl = 0, moved = false;
            nav.on('mousedown', function (e) { down = true; moved = false; sx = e.pageX; sl = n.scrollLeft; });
            $(window).on('mousemove', function (e) {
                if (!down) return;
                if (Math.abs(e.pageX - sx) > 5) moved = true;
                if (moved) n.scrollLeft = sl - (e.pageX - sx);
            }).on('mouseup', function () { setTimeout(function () { down = false; }, 0); });
            // a drag must not count as a click on the item under the cursor
            n.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
            // plugin items appear in the Lampa menu later: rebuild when it changes
            var menu = $('.menu')[0];
            if (menu && window.MutationObserver) {
                var t;
                new MutationObserver(function () { clearTimeout(t); t = setTimeout(Head.renderNav, 300); }).observe(menu, { childList: true, subtree: true });
            }
        },

        updateAvatar: function () {
            if (!Head.html) return;
            var d = Profile.data();
            var box = Head.html.find('.andr-avatar__img');
            box.empty();
            if (d.avatar) {
                var img = $('<img alt="">');
                img.on('error', function () { box.text(Profile.initials(d.name)); });
                img.attr('src', d.avatar);
                box.append(img);
            } else box.text(Profile.initials(d.name));
        },

        updateLogo: function () {
            if (!Head.html) return;
            var ml = Mine.get().logo;
            var url = ml.img || '';
            var logo = Head.html.find('.andr-logo');
            logo.find('.andr-logo__text').text(ml.text || 'ANDRPROD');
            logo.find('.andr-logo__beta').toggle(!ml.nover);
            logo.find('.andr-logo__img').remove();
            if (url) {
                logo.prepend($('<img class="andr-logo__img" alt="ANDRPROD">').attr('src', url));
            }
            logo.toggleClass('andr-logo--custom', !!url);
        },

        active: function (object) {
            if (!Head.html || !object) return;
            var id = '';
            if (object.component === 'main') id = 'main';
            else if (object.component === 'andr_showcase') id = object.section;
            else if (object.component === 'andr_twitch') id = 'live';
            else if (object.component === 'category' && /^(movie|tv|anime)$/.test(object.url) && !object.genres) id = object.url;
            else id = 'm_' + ({ bookmarks: 'favorite', favorite: 'history' }[object.component] || object.component);
            $('body').toggleClass('andr--home', object.component === 'main');
            $('body').toggleClass('andr--stage-page', object.component === 'andr_picker');
            Head.html.find('.andr-nav__item').removeClass('active');
            var on = id ? Head.html.find('.andr-nav__item[data-nav="' + id + '"]') : $();
            on.addClass('active');
            if (on.length && Head.nav) setTimeout(function () { Head.reveal(on); }, 50);
        }
    };

    /* =====================================================================
       Custom line (implements the interface Lampa's Main expects from a row)
       ===================================================================== */

    function CustomRow(opt) {
        Emitter.call(this);
        this.opt = opt;
        this.data = opt.data || {};
        this.last = null;
    }
    CustomRow.prototype = Object.create(Emitter.prototype);

    CustomRow.prototype.create = function () {
        var self = this, opt = this.opt;

        this.html = $('<div class="andr-row layer--visible layer--render ' + (opt.className || '') + '"></div>');

        if (opt.title) {
            var head = $('<div class="andr-row__head"><div class="andr-row__title">' + (opt.brand || '') + '<span>' + esc(opt.title) + '</span>' + (opt.badge ? '<span class="andr-row__badge">' + esc(opt.badge) + '</span>' : '') + '</div></div>');
            if (opt.onMore) {
                var more = $('<div class="items-line__more selector">' + esc(tr('andr_see_all')) + '</div>');
                onEnter(more, opt.onMore);
                more.on('hover:focus', function () { self.last = more[0]; });
                head.append(more);
            }
            this.html.append(head);
        }

        this.scroll = new Lampa.Scroll({ horizontal: true, step: 300 });
        this.html.append(this.scroll.render(true));

        if (opt.build) opt.build.call(this, this);

        this.emit('create');
    };

    /** Adds a focusable element to the horizontal scroll. */
    CustomRow.prototype.add = function (el, enter) {
        var self = this;
        el = $(el);
        el.on('hover:focus', function () {
            self.last = el[0];
            self.scroll.update(el[0], true);
            self.emit('active');
        });
        el.on('hover:hover hover:touch', function () { self.last = el[0]; self.emit('active'); });
        if (enter) onEnter(el, enter);
        this.scroll.append(el[0]);
        return el;
    };

    CustomRow.prototype.toggle = function () {
        var self = this;
        Lampa.Controller.add('items_line', {
            link: this,
            toggle: function () {
                Lampa.Controller.collectionSet(self.html[0]);
                var first = self.scroll ? self.scroll.render(true).querySelector('.selector') : null;
                Lampa.Controller.collectionFocus(self.last || first || false, self.html[0]);
                self.emit('toggle');
            },
            right: function () { Navigator.move('right'); },
            left: function () {
                if (Navigator.canmove('left')) Navigator.move('left');
                else self.emit('left');
            },
            down: function () {
                if (self.opt.vertical && Navigator.canmove('down')) Navigator.move('down');
                else self.emit('down');
            },
            up: function () {
                if (self.opt.vertical && Navigator.canmove('up')) Navigator.move('up');
                else self.emit('up');
            },
            back: function () { self.emit('back'); }
        });
        Lampa.Controller.toggle('items_line');
    };

    CustomRow.prototype.render = function (js) { return js ? this.html[0] : this.html; };

    CustomRow.prototype.destroy = function () {
        if (this.opt.onDestroy) this.opt.onDestroy.call(this);
        if (this.scroll) this.scroll.destroy();
        if (this.html) this.html.remove();
        this.emit('destroy');
    };

    /** Wraps a CustomRow so Lampa's Main/partNext accepts it as a row. */
    function customRowData(opt) {
        return {
            title: opt.title || '',
            results: [{ andr_placeholder: true }],
            params: { createInstance: function () { return new CustomRow(opt); } }
        };
    }

    /* =====================================================================
       Ratings: TMDB (always), IMDb (imdbapi.dev or OMDb key), Kinopoisk (key)
       ===================================================================== */

    function xhr(url, headers, done) {
        try {
            var r = new XMLHttpRequest();
            r.open('GET', url, true);
            r.timeout = 12000;
            for (var h in headers || {}) r.setRequestHeader(h, headers[h]);
            r.onload = function () {
                var json = null;
                try { json = JSON.parse(r.responseText); } catch (e) { }
                done(r.status >= 200 && r.status < 300 ? json : null);
            };
            r.onerror = r.ontimeout = function () { done(null); };
            r.send();
        } catch (e) { done(null); }
    }

    var Ratings = {
        mem: {},
        waiting: {},

        key: function (card) { return (card.name || card.original_name || card.first_air_date ? 'tv' : 'movie') + '_' + card.id; },

        cached: function (card) {
            var k = Ratings.key(card);
            if (Ratings.mem[k]) return Ratings.mem[k];
            var store = obj(sget('andrprod_ratings', '{}'));
            var hit = store[k];
            if (hit && hit.t > Date.now() - 3 * 86400000) return (Ratings.mem[k] = hit);
            return null;
        },

        save: function (card, res) {
            var k = Ratings.key(card);
            res.t = Date.now();
            Ratings.mem[k] = res;
            var store = obj(sget('andrprod_ratings', '{}'));
            var keys = Object.keys(store);
            if (keys.length > 400) keys.sort(function (a, b) { return store[a].t - store[b].t; }).slice(0, 100).forEach(function (x) { delete store[x]; });
            store[k] = res;
            sset('andrprod_ratings', store);
        },

        /** done({imdb, kp}) — values are strings like "7.6" or empty. */
        get: function (card, done) {
            if (!card || !card.id) return done({});
            var hit = Ratings.cached(card);
            if (hit) return done(hit);
            var k = Ratings.key(card);
            if (Ratings.waiting[k]) return Ratings.waiting[k].push(done);
            Ratings.waiting[k] = [done];
            var finish = function (res) {
                Ratings.save(card, res);
                var list = Ratings.waiting[k] || [];
                delete Ratings.waiting[k];
                list.forEach(function (fn) { fn(res); });
            };
            var type = k.split('_')[0];
            Lampa.Api.sources.tmdb.get(type + '/' + card.id + '/external_ids', {}, function (ids) {
                var imdb = ids && ids.imdb_id;
                Ratings.fetch(imdb, card, finish);
            }, function () { finish({}); }, { life: 1000 * 60 * 60 * 24 * 30 });
        },

        fetch: function (imdb, card, done) {
            var res = { imdb: '', kp: '' };
            var kpKey = String(BUILTIN.kp || '').trim();
            var omdbKey = String(BUILTIN.omdb || '').trim();
            var num = function (v) { v = parseFloat(v); return v > 0 ? v.toFixed(1) : ''; };

            var stepImdb = function () {
                if (res.imdb || !imdb) return done(res);
                if (omdbKey) {
                    return xhr('https://www.omdbapi.com/?i=' + encodeURIComponent(imdb) + '&apikey=' + encodeURIComponent(omdbKey), {}, function (j) {
                        if (j && j.imdbRating && j.imdbRating !== 'N/A') res.imdb = num(j.imdbRating);
                        done(res);
                    });
                }
                xhr('https://api.imdbapi.dev/titles/' + encodeURIComponent(imdb), {}, function (j) {
                    if (j && j.rating && j.rating.aggregateRating) res.imdb = num(j.rating.aggregateRating);
                    done(res);
                });
            };

            if (kpKey && imdb) {
                xhr('https://kinopoiskapiunofficial.tech/api/v2.2/films?imdbId=' + encodeURIComponent(imdb), { 'X-API-KEY': kpKey }, function (j) {
                    var f = j && j.items && j.items[0];
                    if (f) {
                        res.kp = num(f.ratingKinopoisk);
                        res.imdb = num(f.ratingImdb);
                    }
                    stepImdb();
                });
            } else stepImdb();
        },

        /** Small rating badges: TMDB always, IMDb / KP when known. */
        badges: function (card, r) {
            var out = '';
            if (card.vote_average) out += '<span class="andr-rate andr-rate--tmdb"><b>TMDB</b>' + parseFloat(card.vote_average).toFixed(1) + '</span>';
            if (r && r.imdb) out += '<span class="andr-rate andr-rate--imdb"><b>IMDb</b>' + r.imdb + '</span>';
            if (r && r.kp) out += '<span class="andr-rate andr-rate--kp"><b>КП</b>' + r.kp + '</span>';
            return out;
        }
    };

    /* =====================================================================
       Stage: the big backdrop behind the home screen follows the focused title
       ===================================================================== */

    var Stage = {
        el: null,
        flip: false,
        timer: null,
        url: '',
        owner: 'hero',

        /** Who drives the backdrop: the hero banner or the focused card. The banner never overrides a card. */
        claim: function (who, card) {
            Stage.owner = who;
            $('body').toggleClass('andr--stage-hero', who === 'hero');
            if (card) Stage.set(card, who);
            // a card focus arms its own in-card trailer (focusCard); anything else stops it
            if (who !== 'card') Preview.stop();
        },

        init: function () {
            if ($('.andr-stage').length) return;
            Stage.el = $('<div class="andr-stage"><div class="andr-stage__img"></div><div class="andr-stage__img"></div><div class="andr-stage__shade"></div></div>');
            $('body').prepend(Stage.el);
        },

        set: function (card, who) {
            if (!Stage.el || !card) return;
            if ((who || 'card') !== Stage.owner) return;
            clearTimeout(Stage.timer);
            Stage.timer = setTimeout(function () {
                var url = backdrop(card, 'w1280');
                if (!url || url === Stage.url) return;
                Stage.url = url;
                var img = new Image();
                img.onload = function () {
                    if (Stage.url !== url) return;
                    var layers = Stage.el.find('.andr-stage__img');
                    Stage.flip = !Stage.flip;
                    var show = layers.eq(Stage.flip ? 1 : 0), hide = layers.eq(Stage.flip ? 0 : 1);
                    show.css('background-image', 'url("' + url + '")').addClass('visible');
                    hide.removeClass('visible');
                };
                img.src = url;
            }, 280);
        }
    };

    /* =====================================================================
       Poster preview (1.1.5): hold a poster in focus for 4 s and its trailer plays,
       muted, in place of the backdrop. Any move, opening the title or the player stops it.
       ===================================================================== */

    var Preview = {
        DELAY: 4000,
        timer: 0,
        seq: 0,
        el: null,
        card: null,

        on: function () {
            var c = Cfg.get();
            return c.card_trailer !== false && !c.safe && Theme.enabled() && Perf.level() !== 'turbo' && !Trailer.touch();
        },

        /** The card still holds the focus (remote) or the pointer (mouse). */
        held: function (el) {
            if (!el || !el[0] || !document.body.contains(el[0])) return false;
            return el.hasClass('focus') || el.hasClass('hover') || el.is(':hover');
        },

        /** Nothing on top of the page and no video playing. */
        ok: function (el) {
            if (!Preview.held(el) || Trailer.el) return false;
            try { if (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()) return false; } catch (e) { }
            // Rows use 'items_line' / 'content' / 'head' depending on the Lampa build; refuse only overlays.
            try { var n = String(Lampa.Controller.enabled().name || ''); if (/select|modal|keyboard|settings|player|menu|search|notice|android|torrent/i.test(n)) return false; } catch (e) { }
            return true;
        },

        /** Called on every card focus: after 4 s on the same card its trailer plays inside the card. */
        arm: function (card, el) {
            if (el && Preview.card && Preview.card[0] === el[0]) return;
            Preview.stop();
            if (!card || !el || !Preview.on()) return;
            var seq = Preview.seq;
            Preview.timer = setTimeout(function () {
                if (seq !== Preview.seq || !Preview.ok(el)) return;
                Trailer.videos(card, null, function (key) {
                    if (!key || seq !== Preview.seq || !Preview.ok(el)) return;
                    Preview.play(key, seq, el);
                });
            }, Preview.DELAY);
        },

        /** Sizes the player so a 16:9 video covers the card without black bars. */
        fit: function () {
            if (!Preview.el) return;
            var w = Preview.el.width(), h = Preview.el.height();
            if (!w || !h) return;
            var vw = Math.max(w, h * 16 / 9), vh = vw * 9 / 16;
            Preview.el.find('iframe').css({ width: Math.ceil(vw) + 'px', height: Math.ceil(vh) + 'px', marginLeft: -Math.ceil(vw / 2) + 'px', marginTop: -Math.ceil(vh / 2) + 'px' });
        },

        cmd: function (frame, func, args) {
            try { frame[0].contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (e) { }
        },

        play: function (key, seq, el) {
            var host = el.find('.card__view').first();
            if (!host.length) host = el;
            var sound = Cfg.get().card_trailer_sound !== false;
            var box = $('<div class="andr-ctrailer"><iframe frameborder="0" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe></div>');
            var frame = box.find('iframe');
            host.append(box);
            el.addClass('andr-ctrailer-on');
            Preview.el = box;
            Preview.card = el;
            Preview.fit();
            var listen = function () {
                try { frame[0].contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'andr-preview', channel: 'widget' }), '*'); } catch (err) { }
            };
            frame.on('load', function () { listen(); setTimeout(listen, 800); });
            Preview.onMessage = function (ev) {
                if (seq !== Preview.seq || !Preview.el || ev.source !== frame[0].contentWindow) return;
                var d;
                try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (err) { return; }
                if (!d) return;
                if (d.event === 'onError' || (d.info && d.info.videoData && d.info.videoData.errorCode)) return Preview.stop();
                // shown a moment later: YouTube flashes its title bar when a video starts
                if (d.info && d.info.playerState === 1 && !box.data('shown')) { box.data('shown', 1); setTimeout(function () { if (seq === Preview.seq) box.addClass('playing'); }, 1200); }
            };
            window.addEventListener('message', Preview.onMessage);
            frame.attr('src', Trailer.src(key, sound));
            // the browser refused sound without a tap: play it muted instead of not at all
            if (sound) Preview.retry = setTimeout(function () {
                if (seq === Preview.seq && !box.data('shown')) { Preview.cmd(frame, 'mute'); Preview.cmd(frame, 'playVideo'); }
            }, 3500);
            // YouTube blocked or slow: give up quietly, the poster stays
            Preview.watch = setTimeout(function () { if (seq === Preview.seq && !box.data('shown')) Preview.stop(); }, 12000);
            // focus or pointer left the card: stop at once
            Preview.poll = setInterval(function () { if (seq !== Preview.seq || !Preview.held(el)) Preview.stop(); }, 300);
        },

        stop: function () {
            Preview.seq++;
            clearTimeout(Preview.timer);
            clearTimeout(Preview.watch);
            clearTimeout(Preview.retry);
            clearInterval(Preview.poll);
            if (Preview.onMessage) { window.removeEventListener('message', Preview.onMessage); Preview.onMessage = null; }
            if (Preview.card) { Preview.card.removeClass('andr-ctrailer-on'); Preview.card = null; }
            if (Preview.el) {
                var el = Preview.el;
                Preview.el = null;
                el.find('iframe').attr('src', 'about:blank');
                el.remove();
            }
        }
    };

    /* =====================================================================
       Home rows as wide backdrop cards with the official title logo
       ===================================================================== */

    /** Turns a row of TMDB cards into wide backdrop cards (stock Lampa card style 'wide'). */
    function widenRow(json) {
        if (Cfg.get().layout !== 'wide') return;
        if (!json || !json.results || !json.results.length) return;
        if (json.params && json.params.createInstance) return;
        var list = json.results;
        var withBack = list.filter(function (c) { return c && c.backdrop_path && !c.profile_path && !(c.params && (c.params.createInstance || c.params.style)); });
        if (withBack.length < list.length * 0.7) return;
        // one shape per row: titles without a still are dropped instead of showing as a lone poster
        list = json.results = list.filter(function (c) { return c && c.backdrop_path; });
        list.forEach(function (c) {
            c.params = c.params || {};
            c.params.style = { name: 'wide' };
        });
        json.andr_wide = true;
    }

    function decorateWideCard(el, cd) {
        if (el.hasClass('andr-wide-done')) return;
        el.addClass('andr-wide-done');
        var view = el.find('.card__view');
        view.append('<div class="andr-card-rates">' + Ratings.badges(cd, Ratings.cached(cd)) + '</div>');
        titleLogo(cd, 'w300', function (url) {
            var logo = $('<img class="andr-card-logo" alt="">');
            logo.on('load', function () { view.append(logo); el.addClass('andr-has-logo'); });
            logo.attr('src', url);
        });
    }

    /** Poster cards: year in the corner, rating coloured by value (green / yellow / red). */
    function voteClass(v) {
        v = parseFloat(v) || 0;
        return v >= 7 ? 'andr-v--hi' : v >= 5.5 ? 'andr-v--mid' : 'andr-v--lo';
    }

    function decoratePosterCard(el, cd) {
        if (el.hasClass('andr-poster-done')) return;
        el.addClass('andr-poster-done');
        var view = el.find('.card__view');
        var y = year(cd);
        if (y && !view.find('.andr-pyear').length) view.append('<div class="andr-pyear">' + esc(y) + '</div>');
        var vote = view.find('.card__vote');
        if (vote.length) vote.addClass(voteClass(cd.vote_average || vote.text()));
    }

    function focusCard(el, cd) {
        Stage.claim('card', cd);
        Preview.arm(cd, el);
        if (el.data('andr-rated')) return;
        el.data('andr-rated', 1);
        Ratings.get(cd, function (r) {
            el.find('.andr-card-rates').html(Ratings.badges(cd, r));
        });
    }

    /* =====================================================================
       Hero banner (big cinematic carousel)
       ===================================================================== */

    function HeroRow(items) {
        CustomRow.call(this, { vertical: true });
        this.items = items;
        this.index = 0;
        this.timer = null;
    }
    HeroRow.prototype = Object.create(CustomRow.prototype);

    HeroRow.prototype.create = function () {
        var self = this;
        this.html = $('<div class="andr-hero andr-hero--loading layer--visible layer--render">' +
            '<div class="andr-hero__bg"></div>' +
            '<div class="andr-hero__body">' +
            '<div class="andr-hero__head"></div>' +
            '<div class="andr-hero__meta"></div>' +
            '<div class="andr-hero__descr"></div>' +
            '<div class="andr-hero__buttons"></div>' +
            '</div>' +
            '<div class="andr-hero__arrow andr-hero__arrow--prev selector">' + I.left + '</div>' +
            '<div class="andr-hero__arrow andr-hero__arrow--next selector">' + I.right + '</div>' +
            '<div class="andr-hero__dots"></div>' +
            '</div>');

        var buttons = this.html.find('.andr-hero__buttons');
        var watch = $('<div class="andr-btn andr-btn--primary selector">' + I.play + '<span>' + esc(tr('andr_watch')) + '</span></div>');
        var book = $('<div class="andr-btn selector andr-hero__book">' + I.bookmark + '<span>' + esc(tr('andr_to_list')) + '</span></div>');
        var info = $('<div class="andr-btn selector">' + I.info + '<span>' + esc(tr('andr_details')) + '</span></div>');
        buttons.append(watch, book, info);

        onEnter(watch, function () { watchCard(self.items[self.index]); });
        onEnter(info, function () { openCard(self.items[self.index]); });
        onEnter(book, function () {
            var card = self.items[self.index];
            Lampa.Favorite.toggle('book', card);
            Lampa.Noty.show(tr(Lampa.Favorite.check(card).book ? 'andr_added' : 'andr_removed'));
            self.paintBook();
        });

        onEnter(this.html.find('.andr-hero__arrow--prev'), function () { self.go(-1); });
        onEnter(this.html.find('.andr-hero__arrow--next'), function () { self.go(1); });

        var dots = this.html.find('.andr-hero__dots');
        this.items.forEach(function (c, i) {
            var dot = $('<div class="andr-hero__dot"></div>');
            dot.on('click', function () { self.show(i); });
            dots.append(dot);
        });

        this.html.find('.selector').on('hover:focus hover:hover', function () {
            self.last = this;
            self.emit('active');
            self.stop();
            Stage.claim('hero', self.items[self.index]);
        });

        Stage.claim('hero');
        this.show(0);
        this.play();
        this.emit('create');
    };

    HeroRow.prototype.paintBook = function () {
        var card = this.items[this.index];
        var inList = false;
        try { inList = Lampa.Favorite.check(card).book; } catch (e) { }
        var b = this.html.find('.andr-hero__book');
        b.toggleClass('is-active', !!inList);
        b.find('span').text(tr(inList ? 'andr_in_list' : 'andr_to_list'));
        b.find('svg').replaceWith($(inList ? I.check : I.bookmark));
    };

    HeroRow.prototype.show = function (i) {
        var self = this;
        var len = this.items.length;
        this.index = (i + len) % len;
        var card = this.items[this.index];
        var bg = this.html.find('.andr-hero__bg');
        var url = backdrop(card, 'original');

        bg.removeClass('loaded');
        Stage.set(card, 'hero');
        var img = new Image();
        img.onload = function () {
            if (self.items[self.index] !== card) return;
            bg.css('background-image', 'url("' + url + '")').addClass('loaded');
            self.html.removeClass('andr-hero--loading');
        };
        img.onerror = function () { self.html.removeClass('andr-hero--loading'); };
        img.src = url;

        var title = card.title || card.name || '';
        var head = this.html.find('.andr-hero__head');
        head.html('<div class="andr-hero__title">' + esc(title) + '</div>');
        this.loadLogo(card, head);

        this.paintMeta(card, null);
        this.loadDetails(card);
        Ratings.get(card, function (r) {
            if (self.items[self.index] === card) self.html.find('.andr-hero__rates').html(Ratings.badges(card, r));
        });
        this.html.find('.andr-hero__descr').text(card.overview || '');
        this.html.find('.andr-hero__dot').removeClass('active').eq(this.index).addClass('active');
        this.paintBook();
    };

    HeroRow.prototype.paintMeta = function (card, details) {
        var meta = [];
        var quality = card.release_quality || card.quality;
        if (quality) meta.push('<span class="andr-tag andr-tag--accent">' + esc(quality) + '</span>');
        if (year(card)) meta.push('<span class="andr-tag">' + esc(year(card)) + '</span>');
        var time = details ? runtime(details) : '';
        if (time) meta.push('<span class="andr-tag">' + esc(time) + '</span>');
        var g = genres(card);
        if (g) meta.push('<span class="andr-tag">' + esc(g) + '</span>');
        meta.push('<span class="andr-hero__rates">' + Ratings.badges(card, Ratings.cached(card)) + '</span>');
        this.html.find('.andr-hero__meta').html(meta.join(''));
    };

    /** Runtime (movie) or episode length / seasons (tv) from TMDB details. */
    HeroRow.prototype.loadDetails = function (card) {
        var self = this;
        var type = card.media_type === 'tv' || card.name ? 'tv' : 'movie';
        Lampa.Api.sources.tmdb.get(type + '/' + card.id, {}, function (json) {
            if (self.items[self.index] !== card || !json) return;
            self.paintMeta(card, json);
        }, function () { }, { life: 1000 * 60 * 60 * 24 * 7 });
    };

    /** Official title logo from TMDB images (falls back to text title). */
    HeroRow.prototype.loadLogo = function (card, head) {
        var self = this;
        titleLogo(card, 'w500', function (url) {
            if (self.items[self.index] !== card) return;
            var img = $('<img class="andr-hero__logo" alt="">');
            img.on('load', function () { head.find('.andr-hero__title').remove(); head.prepend(img); });
            img.attr('src', url);
        });
    };

    HeroRow.prototype.go = function (step) { this.show(this.index + step); };

    HeroRow.prototype.play = function () {
        var self = this;
        this.stop();
        this.timer = setInterval(function () {
            if (!self.html || !document.body.contains(self.html[0])) return;
            if (self.html.find('.focus').length) return;
            if (Stage.owner !== 'hero') return;
            self.go(1);
        }, 9000);
    };

    HeroRow.prototype.stop = function () { clearInterval(this.timer); };

    HeroRow.prototype.toggle = function () {
        var self = this;
        Lampa.Controller.add('items_line', {
            link: this,
            toggle: function () {
                Lampa.Controller.collectionSet(self.html[0]);
                Lampa.Controller.collectionFocus(self.last || self.html.find('.andr-btn--primary')[0], self.html[0]);
                self.emit('toggle');
            },
            right: function () {
                if (Navigator.canmove('right')) Navigator.move('right');
                else self.go(1);
            },
            left: function () {
                if (Navigator.canmove('left')) Navigator.move('left');
                else self.emit('left');
            },
            down: function () { self.emit('down'); },
            up: function () { self.emit('up'); },
            back: function () { self.emit('back'); }
        });
        Lampa.Controller.toggle('items_line');
    };

    HeroRow.prototype.destroy = function () {
        this.stop();
        if (this.html) this.html.remove();
        this.emit('destroy');
    };

    var Hero = {
        row: function () {
            return function (call) {
                Lampa.Api.sources.tmdb.get('trending/all/week', {}, function (json) {
                    var items = (json.results || []).filter(function (c) {
                        return c.backdrop_path && (c.media_type === 'movie' || c.media_type === 'tv') && c.overview;
                    }).slice(0, 6);
                    items.forEach(function (c) { c.source = 'tmdb'; });
                    if (!items.length) return call();
                    call({
                        title: '',
                        results: [{ andr_placeholder: true }],
                        params: { createInstance: function () { return new HeroRow(items); } }
                    });
                }, function () { call(); }, { life: 1000 * 60 * 60 * 6 });
            };
        }
    };

    /* =====================================================================
       "New in cinemas" — wide backdrop cards with title logos
       ===================================================================== */

    function wideCard(card) {
        var el = $('<div class="andr-wide selector"><div class="andr-wide__img"></div><div class="andr-wide__shade"></div><div class="andr-wide__title"></div></div>');
        var title = card.title || card.name || '';
        el.find('.andr-wide__title').text(title);
        var img = el.find('.andr-wide__img');
        var src = backdrop(card, 'w780');
        if (src) img.css('background-image', 'url("' + src + '")');
        var quality = card.release_quality || card.quality;
        if (quality) el.append('<div class="andr-wide__q">' + esc(quality) + '</div>');
        el.append('<div class="andr-card-rates">' + Ratings.badges(card, Ratings.cached(card)) + '</div>');
        el.on('hover:focus hover:hover', function () { focusCard(el, card); });
        titleLogo(card, 'w300', function (url) {
            var logo = $('<img class="andr-wide__logo" alt="">');
            logo.on('load', function () { el.find('.andr-wide__title').replaceWith(logo); });
            logo.attr('src', url);
        });
        return el;
    }

    var NewRow = {
        row: function () {
            return function (call) {
                // fresh releases of the last 60 days (the stock "Now playing" row is shown separately)
                var url = 'discover/movie?sort_by=popularity.desc&with_release_type=2|3|4|5&primary_release_date.gte=' + dateShift(-60) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=5';
                Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                    var items = (json.results || []).filter(function (c) { return c.backdrop_path; }).slice(0, 18);
                    if (!items.length) return call();
                    items.forEach(function (c) { c.source = 'tmdb'; });
                    // vertical cards chosen: a plain poster row like every other one
                    if (Cfg.get().layout !== 'wide') return call({ title: tr('andr_r_new_movies'), results: items, url: url, source: 'tmdb', page: 1, total_pages: 2 });
                    call(customRowData({
                        title: tr('andr_r_new_movies'),
                        className: 'andr-row--wide',
                        onMore: function () { Lampa.Router.call('category_full', { url: url, title: tr('andr_r_new_movies'), source: 'tmdb' }); },
                        build: function (row) {
                            items.forEach(function (c) { row.add(wideCard(c), function () { openCard(c); }); });
                        }
                    }));
                }, function () { call(); }, { life: 1000 * 60 * 60 * 6 });
            };
        }
    };

    /* =====================================================================
       "Continue watching" — wide progress cards from Lampa history + timeline
       ===================================================================== */

    function clock(sec) {
        sec = Math.max(0, Math.round(sec || 0));
        var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60;
        var pad = function (n) { return (n < 10 ? '0' : '') + n; };
        return (h ? h + ':' + pad(m) : m) + ':' + pad(s2);
    }

    /** Latest watched episode of a series: {season, episode, view} or null. */
    function lastEpisode(card) {
        var best = null;
        var seasons = Math.min(card.number_of_seasons || 3, 8);
        try {
            for (var s = 1; s <= seasons; s++) {
                for (var e = 1; e <= 30; e++) {
                    var v = Lampa.Timeline.watchedEpisode(card, s, e, true);
                    if (v && v.percent && (!best || (v.updated || 0) >= (best.view.updated || 0))) best = { season: s, episode: e, view: v };
                }
            }
        } catch (err) { }
        return best;
    }

    function continueInfo(card) {
        var tv = !!(card.original_name || card.name || card.first_air_date);
        var info = { percent: 0, sub: '', time: '' };
        try {
            if (tv) {
                var ep = lastEpisode(card);
                if (ep) {
                    info.percent = ep.view.percent;
                    info.sub = 'S' + ep.season + ' · E' + ep.episode;
                    if (ep.view.duration) info.time = clock(ep.view.time) + ' / ' + clock(ep.view.duration);
                } else info.sub = tr('andr_tv_short') + (year(card) ? ' · ' + year(card) : '');
            } else {
                var v = Lampa.Timeline.watched(card, true);
                info.percent = v && v.percent || 0;
                if (v && v.duration) {
                    var left = Math.max(0, Math.round((v.duration - v.time) / 60));
                    info.sub = tr('andr_left') + ' ' + left + ' ' + tr('andr_m');
                    info.time = clock(v.time) + ' / ' + clock(v.duration);
                } else info.sub = year(card) || '';
            }
        } catch (err) { }
        return info;
    }

    function continueCard(card) {
        var info = continueInfo(card);
        var el = $('<div class="andr-cont selector">' +
            '<div class="andr-cont__img"></div>' +
            '<div class="andr-cont__body">' +
            '<div class="andr-cont__play">' + I.play + '</div>' +
            '<div class="andr-cont__text"><div class="andr-cont__title"></div><div class="andr-cont__sub"></div></div>' +
            '</div>' +
            '<div class="andr-cont__time"></div>' +
            '<div class="andr-cont__bar"><div></div></div>' +
            '</div>');
        el.find('.andr-cont__title').text(card.title || card.name || '');
        el.find('.andr-cont__sub').text(info.sub);
        el.find('.andr-cont__time').text(info.time);
        el.find('.andr-cont__bar div').css('width', Math.min(100, info.percent || 0) + '%');
        if (!info.percent) el.find('.andr-cont__bar').addClass('hide');
        var src = backdrop(card, 'w780') || poster(card);
        if (src) el.find('.andr-cont__img').css('background-image', 'url("' + src + '")');
        return el;
    }

    var ContinueRow = {
        row: function () {
            return function (call) {
                var list = [];
                try {
                    list = Lampa.Favorite.continues('movie').concat(Lampa.Favorite.continues('tv'), Lampa.Favorite.continues('anime'));
                } catch (e) { }
                if (!list.length) return call();
                call(customRowData({
                    title: tr('andr_continue'),
                    className: 'andr-row--continue',
                    onMore: function () { ProfilePage.open('continue'); },
                    build: function (row) {
                        list.slice(0, 12).forEach(function (c) {
                            var el = continueCard(c);
                            el.on('hover:focus hover:hover', function () { Stage.claim('card', c); });
                            row.add(el, function () { openCard(c); });
                        });
                    }
                }));
            };
        }
    };

    /* =====================================================================
       Category chips under the banner
       ===================================================================== */

    var CHIPS = [
        { id: 'new', icon: 'fire', title: 'andr_chip_new', run: function () { Lampa.Router.call('category_full', { url: 'movie/now_playing', title: tr('andr_r_new_movies'), source: 'tmdb' }); } },
        { id: 'popular', icon: 'trend', title: 'andr_chip_popular', run: function () { Lampa.Router.call('category_full', { url: 'movie/popular', title: tr('andr_r_popular_movies'), source: 'tmdb' }); } },
        { id: 'top', icon: 'star', title: 'andr_chip_top', run: function () { Lampa.Router.call('category_full', { url: 'movie/top_rated', title: tr('andr_r_best_movies'), source: 'tmdb' }); } },
        { id: 'collections', icon: 'layers', title: 'andr_chip_collections', run: function () { Showcase.open('collections'); } },
        {
            id: 'genres', icon: 'grid', title: 'andr_chip_genres', run: function () { Picker.open('genres'); }
        },
        { id: 'mood', icon: 'smile', title: 'andr_chip_mood', run: function () { Picker.open('mood'); } },
        { id: 'picks', icon: 'bookmark', title: 'andr_chip_picks', run: function () { Showcase.open('picks'); } },
        { id: 'soon', icon: 'calendar', title: 'andr_chip_soon', run: function () { Lampa.Router.call('category_full', { url: 'movie/upcoming', title: tr('andr_r_upcoming'), source: 'tmdb' }); } }
    ];

    var Chips = {
        row: function () {
            return function (call) {
                call(customRowData({
                    className: 'andr-chips',
                    build: function (row) {
                        CHIPS.forEach(function (c, i) {
                            var el = $('<div class="andr-chip selector' + (i === 0 ? ' active' : '') + '">' + I[c.icon] + '<span>' + esc(tr(c.title)) + '</span></div>');
                            row.add(el, c.run);
                        });
                    }
                }));
            };
        }
    };

    /* =====================================================================
       Streaming platforms — real data from TMDB watch providers (JustWatch)
       ===================================================================== */

    /*
     * Where each row gets its data:
     *  - site:     popular titles taken from the service's own website (its "most popular" shelves),
     *              matched to TMDB cards by hand; the date says when the list was taken.
     *  - provider: TMDB watch providers (JustWatch data) for the region.
     *  - network:  the service's own series in TMDB (network id), newest popularity first.
     */
    var SITE_DATE = '03.12.2026';
    var PLATFORMS = [
        {
            key: 'kyivstar', group: 'ua', title: 'Київстар ТБ', color: '#00a3e0', site: 'tv.kyivstar.ua',
            movie: [1101412, 1493123, 1600580, 1340206, 1368337, 1122573, 1554125, 1261825, 1686683, 1658840, 1479369, 1341138, 1459612, 1325734, 1265063, 977942, 1400201, 24438, 1491911],
            tv: [286700, 342527, 340209, 305795, 247718, 153312, 338070, 310537, 1981, 65555, 104877, 71712, 245914, 279427, 282627, 335271, 52645, 334560, 338013]
        },
        {
            key: 'sweettv', group: 'ua', title: 'SWEET.TV', color: '#ff2d55', site: 'sweet.tv',
            movie: [1306884, 1483101, 1368337, 1153576, 1087328, 1518752, 872585, 361743, 70160, 675353, 752623, 1234821, 1071585, 392044, 402431],
            tv: [246386, 241549, 306813, 316068, 251597, 272418, 110173, 118189, 228079, 91520, 246864, 1408, 39351, 62560, 277044, 5920, 33907, 74447, 87108]
        },
        {
            key: 'megogo', group: 'ua', title: 'MEGOGO', color: '#0b72ff', site: 'megogo.net',
            movie: [1087328, 1329016, 1273221, 1325734, 1101383, 1083381, 1263337, 1377237, 438631, 1302904, 87513, 1081003, 601666, 274855],
            tv: [288130, 272418, 280880, 91520, 259909, 223397, 247718, 314360, 95350, 5920, 153312, 81723, 290856, 1668, 200875]
        },
        { key: 'netflix', group: 'world', title: 'Netflix', color: '#e50914', match: /^netflix$/i, regions: ['UA', 'US'] },
        { key: 'disney', group: 'world', title: 'Disney+', color: '#113ccf', match: /^disney plus$|^disney\+$/i, regions: ['US'] },
        { key: 'prime', group: 'world', title: 'Prime Video', color: '#00a8e1', match: /^amazon prime video$/i, regions: ['US'] },
        { key: 'max', group: 'world', title: 'Max', color: '#002be7', match: /^(hbo )?max$/i, regions: ['UA', 'US'] },
        { key: 'kinopoisk', group: 'ru', title: 'Кинопоиск', color: '#ff5500', network: 3827 },
        { key: 'ivi', group: 'ru', title: 'Иви', color: '#ea003d', network: 3923 },
        { key: 'okko', group: 'ru', title: 'Okko', color: '#5a2bd9', network: 3871 },
        { key: 'wink', group: 'ru', title: 'Wink', color: '#ff4f12', network: 5806 }
    ];

    /**
     * Fresh "popular" lists of Київстар ТБ / MEGOGO / SWEET.TV, published daily by tools/update-lists.js.
     * The file holds titles; each one is found in TMDB through Lampa and the match is cached for a week.
     * Any failure (no URL, network, bad file, too few matches) falls back to the lists built into the plugin.
     */
    var SiteLists = {
        json: null,
        waiting: null,
        TTL: 6 * 3600000,

        load: function (done) {
            var url = String(BUILTIN.lists_url || '').trim();
            if (!url) return done();
            if (SiteLists.json) return done();
            var cache = obj(sget('andrprod_sitelists', '{}'));
            if (cache.time && cache.time > Date.now() - SiteLists.TTL && SiteLists.valid(cache.json)) {
                SiteLists.json = cache.json;
                return done();
            }
            if (SiteLists.waiting) return SiteLists.waiting.push(done);
            SiteLists.waiting = [done];
            var finish = function (json) {
                if (SiteLists.valid(json)) {
                    SiteLists.json = json;
                    sset('andrprod_sitelists', { time: Date.now(), json: json });
                } else if (SiteLists.valid(cache.json)) {
                    SiteLists.json = cache.json; // stale but better than nothing
                }
                var list = SiteLists.waiting;
                SiteLists.waiting = null;
                list.forEach(function (fn) { fn(); });
            };
            var network = new Lampa.Reguest();
            network.timeout(10000);
            network.silent(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Math.floor(Date.now() / SiteLists.TTL), finish, function () { finish(null); });
        },

        valid: function (json) {
            return !!(json && json.platforms && typeof json.platforms === 'object' && /^\d{4}-\d\d-\d\d$/.test(json.updated || ''));
        },

        /** { date, items: [{type,title,year,original}] } with movies and series interleaved, or null. */
        get: function (key) {
            var p = SiteLists.json && SiteLists.json.platforms[key];
            if (!p) return null;
            var m = p.movie instanceof Array ? p.movie : [], t = p.tv instanceof Array ? p.tv : [];
            var items = [];
            var add = function (x, type) {
                if (!x || !x.title) return;
                // The site's own page may have shown it is really a series (or a film).
                items.push({ type: x.type === 'tv' || x.type === 'movie' ? x.type : type, title: String(x.title), year: +x.year || 0, original: x.original ? String(x.original) : '' });
            };
            for (var i = 0; i < Math.max(m.length, t.length); i++) {
                add(m[i], 'movie');
                add(t[i], 'tv');
            }
            if (items.length < 4) return null;
            var d = SiteLists.json.updated.split('-');
            return { key: key, date: d[2] + '.' + d[1] + '.' + d[0], items: items.slice(0, 40) };
        },

        /**
         * A spelling skeleton shared by Ukrainian and Russian titles (Lampa searches TMDB in the interface
         * language, so "Одіссея" comes back as "Одиссея"): і/ї/и/ы/й → и, є/э/ё → е, ґ → г, roman II → 2.
         */
        norm: function (s) {
            return String(s || '').toLowerCase()
                .replace(/\biii\b|ііі/g, '3').replace(/\bii\b|іі/g, '2')
                .replace(/[іїыйi]/g, 'и').replace(/[єэё]/g, 'е').replace(/ґ/g, 'г').replace(/ъ/g, 'ь')
                .replace(/[’'ʼ`«»"“”.,;!?\-–—()&]/g, ' ')
                .replace(/\s+/g, ' ').trim();
        },

        /** The full title and, for "Name: Subtitle", each part. */
        variants: function (s) {
            var n = SiteLists.norm(s);
            var parts = n.split(':').map(function (p) { return p.trim(); }).filter(function (p) { return p.length >= 4; });
            var full = n.replace(/:/g, ' ').replace(/\s+/g, ' ').trim();
            return [full].concat(parts.length > 1 ? parts : []);
        },

        distance: function (a, b) {
            if (Math.abs(a.length - b.length) > 2) return 99;
            var prev = [], cur, i, j;
            for (j = 0; j <= b.length; j++) prev[j] = j;
            for (i = 1; i <= a.length; i++) {
                cur = [i];
                for (j = 1; j <= b.length; j++) {
                    cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                }
                prev = cur;
            }
            return prev[b.length];
        },

        /** 0 = same title, 1 = same up to a letter or two, 2 = no match. */
        score: function (want, card) {
            var best = 2;
            [card.title, card.name, card.original_title, card.original_name].forEach(function (n) {
                if (!n) return;
                SiteLists.variants(n).forEach(function (have) {
                    want.forEach(function (w) {
                        if (w === have) best = 0;
                        else if (best > 1 && w.length >= 6 && SiteLists.distance(w, have) <= (w.length >= 10 ? 2 : 1)) best = 1;
                    });
                });
            });
            return best;
        },

        /** Best TMDB match by title (and year when known); null when nothing really matches. */
        pick: function (item, results, byYear) {
            var want = SiteLists.variants(item.title).concat(item.original ? SiteLists.variants(item.original) : []);
            var withArt = (results || []).filter(function (c) { return c && c.id && (c.poster_path || c.backdrop_path); });
            var year = function (c) { return +String(c.release_date || c.first_air_date || '').slice(0, 4); };
            var near = function (c) { return !item.year || Math.abs(year(c) - item.year) <= 1; };
            for (var level = 0; level <= 1; level++) {
                for (var i = 0; i < withArt.length; i++) {
                    if (SiteLists.score(want, withArt[i]) <= level && near(withArt[i])) return withArt[i];
                }
            }
            // Titles that differ completely between languages ("Над безоднею 2" / "Fall 2"): a search already
            // narrowed by the site's year is trusted when its top hit is from that year.
            if (byYear && withArt[0] && year(withArt[0]) === item.year) return withArt[0];
            return null;
        },

        /** Searches the declared type (with year, then without), then the other type: shelves mix films and series. */
        find: function (item, done) {
            var life = { life: 1000 * 60 * 60 * 24 * 7 };
            var other = item.type === 'tv' ? 'movie' : 'tv';
            var steps = [];
            // The original (English) title is the surest query when the site gave one.
            if (item.original) steps.push({ type: item.type, q: item.original, year: item.year, top: !!item.year }, { type: other, q: item.original, year: item.year });
            if (item.year) steps.push({ type: item.type, year: item.year, top: true }, { type: other, year: item.year });
            steps.push({ type: item.type }, { type: other });
            var next = function () {
                var s = steps.shift();
                if (!s) return done(null);
                var url = 'search/' + s.type + '?query=' + encodeURIComponent(s.q || item.title) +
                    (s.year ? (s.type === 'tv' ? '&first_air_date_year=' : '&year=') + s.year : '');
                Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                    var card = SiteLists.pick(item, json && json.results, !!s.top);
                    if (!card) return next();
                    if (s.type === 'tv' && !card.name) card.name = card.title;
                    done(card);
                }, next, life);
            };
            next();
        },

        /** Fields a card needs; matched cards are kept until the next published list, so later visits are instant. */
        FIELDS: ['id', 'title', 'name', 'original_title', 'original_name', 'poster_path', 'backdrop_path', 'vote_average',
            'release_date', 'first_air_date', 'overview', 'genre_ids', 'original_language', 'popularity', 'adult'],

        resolve: function (remote, done) {
            var lang = String(sget('tmdb_lang', '') || sget('language', '') || '');
            var stamp = remote.key + '|' + remote.date + '|' + lang;
            var store = obj(sget('andrprod_siteres', '{}'));
            if (store[remote.key] && store[remote.key].stamp === stamp && store[remote.key].list && store[remote.key].list.length >= 4) {
                return done({ results: store[remote.key].list.map(function (c) { return $.extend({}, c); }), region: 'site', date: remote.date });
            }

            var found = [], left = remote.items.length;
            remote.items.forEach(function (item, i) {
                SiteLists.find(item, function (card) {
                    if (card) found[i] = card;
                    if (--left) return;
                    var seen = {};
                    var list = found.filter(function (c) {
                        if (!c || seen[c.id]) return false;
                        seen[c.id] = 1;
                        return true;
                    }).slice(0, 30).map(function (c) {
                        var o = {};
                        SiteLists.FIELDS.forEach(function (f) { if (c[f] !== undefined) o[f] = c[f]; });
                        return o;
                    });
                    if (list.length < 4) return done(null);
                    store[remote.key] = { stamp: stamp, list: list };
                    sset('andrprod_siteres', store);
                    done({ results: list.map(function (c) { return $.extend({}, c); }), region: 'site', date: remote.date });
                });
            });
        }
    };

    var Platforms = {
        providers: null,

        /** TMDB list of every watch provider (cached for 3 days). */
        list: function (done) {
            if (Platforms.providers) return done(Platforms.providers);
            var cache = obj(sget('andrprod_providers', '{}'));
            if (cache.time && cache.time > Date.now() - 3 * 86400000 && cache.list) {
                Platforms.providers = cache.list;
                return done(cache.list);
            }
            var result = {}, left = 2;
            var finish = function () {
                if (--left) return;
                var list = [];
                for (var id in result) list.push(result[id]);
                if (list.length) {
                    Platforms.providers = list;
                    sset('andrprod_providers', { time: Date.now(), list: list });
                }
                done(list);
            };
            ['movie', 'tv'].forEach(function (type) {
                Lampa.Api.sources.tmdb.get('watch/providers/' + type, {}, function (json) {
                    (json.results || []).forEach(function (p) {
                        result[p.provider_id] = { id: p.provider_id, name: p.provider_name, logo: p.logo_path, regions: Object.keys(p.display_priorities || {}) };
                    });
                    finish();
                }, finish);
            });
        },

        regionOrder: function (pf, provider) {
            var user = String(sget('andrprod_region', 'UA') || 'UA').toUpperCase();
            var order = [user].concat(pf.regions, provider ? provider.regions.slice(0, 3) : []);
            return order.filter(function (r, i) { return r && order.indexOf(r) === i; });
        },

        brand: function (pf) {
            return '<span class="andr-brand" style="background:' + pf.color + ';color:' + (pf.text || '#fff') + '">' + esc(pf.title) + '</span>';
        },

        /** Tries regions in order until TMDB returns titles for the provider. */
        discover: function (pf, provider, regions, done) {
            var region = regions.shift();
            if (!region) return done(null);
            var resolved = obj(sget('andrprod_provider_region', '{}'));
            var url = 'discover/movie?sort_by=popularity.desc&with_watch_providers=' + provider.id + '&watch_region=' + region + '&with_watch_monetization_types=flatrate|free|ads';
            var tvUrl = url.replace('discover/movie', 'discover/tv');
            Lampa.Api.sources.tmdb.get(url, {}, function (movies) {
                Lampa.Api.sources.tmdb.get(tvUrl, {}, function (tv) {
                    var list = [];
                    var a = movies.results || [], b = tv.results || [];
                    for (var i = 0; i < Math.max(a.length, b.length); i++) {
                        if (a[i]) list.push(a[i]);
                        if (b[i]) list.push(b[i]);
                    }
                    if (!list.length) return Platforms.discover(pf, provider, regions, done);
                    resolved[pf.key] = region;
                    sset('andrprod_provider_region', resolved);
                    done({ region: region, results: list.slice(0, 20), url: (movies.total_results || 0) >= (tv.total_results || 0) ? url : tvUrl, total_pages: Math.max(movies.total_pages || 1, tv.total_pages || 1) });
                }, function () { Platforms.discover(pf, provider, regions, done); }, { life: 1000 * 60 * 60 * 24 });
            }, function () { Platforms.discover(pf, provider, regions, done); }, { life: 1000 * 60 * 60 * 24 });
        },

        /** User connected source: any URL that returns TMDB-like {results:[...]}. */
        custom: function (pf, url, done) {
            var network = new Lampa.Reguest();
            network.timeout(15000);
            network.silent(url, function (json) {
                var results = (json && (json.results || json.items || json)) || [];
                if (!(results instanceof Array)) results = [];
                results = results.filter(function (c) { return c && (c.title || c.name); });
                results.forEach(function (c) { c.source = c.source || 'tmdb'; });
                done(results.length ? { results: results, region: 'custom' } : null, !results.length);
            }, function () { done(null, true); });
        },

        /** Services without data are simply not shown (no dead rows asking the user for sources). */
        statusRow: function () { return undefined; },

        statusRowOld: function (pf, title, text) {
            return customRowData({
                title: tr('andr_popular_on') + ' ' + pf.title,
                brand: Platforms.brand(pf),
                build: function (row) {
                    var card = $('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(title) + '</div><div class="andr-status-card__text">' + esc(text) + '</div></div>');
                    row.add(card, function () { Settings.open(); });
                }
            });
        },

        /** The service's "popular" shelves: the fresh published list when there is one, else the built-in list. */
        site: function (pf, done) {
            SiteLists.load(function () {
                var remote = SiteLists.get(pf.key);
                if (!remote) return Platforms.siteLocal(pf, done);
                SiteLists.resolve(remote, function (res) {
                    if (res) done(res);
                    else Platforms.siteLocal(pf, done);
                });
            });
        },

        /** Loads the hand-matched TMDB cards built into the file, movies and series interleaved. */
        siteLocal: function (pf, done) {
            var order = [];
            var m = pf.movie || [], t = pf.tv || [];
            for (var i = 0; i < Math.max(m.length, t.length); i++) {
                if (m[i]) order.push('movie/' + m[i]);
                if (t[i]) order.push('tv/' + t[i]);
            }
            var cards = {}, left = order.length;
            if (!left) return done(null);
            order.forEach(function (url) {
                Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                    if (json && json.id && (json.poster_path || json.backdrop_path)) cards[url] = json;
                    if (!--left) finish();
                }, function () { if (!--left) finish(); }, { life: 1000 * 60 * 60 * 24 * 7 });
            });
            function finish() {
                var list = order.map(function (u) { return cards[u]; }).filter(Boolean);
                done(list.length ? { results: list, region: 'site', date: SITE_DATE } : null);
            }
        },

        /** The service's own series (TMDB network), without kids' animation. */
        network: function (pf, done) {
            var url = 'discover/tv?with_networks=' + pf.network + '&without_genres=16,10762&sort_by=popularity.desc';
            Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                var list = (json.results || []).filter(function (c) { return c.poster_path || c.backdrop_path; });
                done(list.length ? { results: list, region: 'network', url: url, total_pages: json.total_pages || 1 } : null);
            }, function () { done(null); }, { life: 1000 * 60 * 60 * 24 });
        },

        badge: function (res) {
            if (res.region === 'custom') return 'API';
            if (res.region === 'site') return tr('andr_pf_site') + ' · ' + (res.date || SITE_DATE);
            if (res.region === 'network') return tr('andr_pf_originals');
            return tr('andr_pf_region') + ' ' + res.region;
        },

        row: function (pf) {
            return function (call) {
                var custom = '';

                var deliver = function (res) {
                    res.results.forEach(function (c) { c.source = 'tmdb'; });
                    call({
                        title: tr('andr_popular_on') + ' ' + pf.title,
                        results: res.results,
                        url: res.url,
                        source: 'tmdb',
                        total_pages: res.url ? res.total_pages : 1,
                        andr_brand: pf.key,
                        andr_badge: Platforms.badge(res)
                    });
                };
                var fail = function () { call(Platforms.statusRow(pf, tr('andr_pf_error'), tr('andr_pf_error_text'))); };

                if (custom) {
                    return Platforms.custom(pf, custom, function (res) {
                        if (res) deliver(res);
                        else call(Platforms.statusRow(pf, tr('andr_pf_error'), tr('andr_pf_error_text')));
                    });
                }

                if (pf.movie || pf.tv) return Platforms.site(pf, function (res) { if (res) deliver(res); else fail(); });
                if (pf.network) return Platforms.network(pf, function (res) { if (res) deliver(res); else fail(); });

                Platforms.list(function (list) {
                    var provider = list.filter(function (p) { return pf.match.test(p.name); })[0];
                    if (!provider) return call(Platforms.statusRow(pf, tr('andr_pf_nodata_title'), tr('andr_pf_nodata_text')));
                    var known = obj(sget('andrprod_provider_region', '{}'))[pf.key];
                    var regions = Platforms.regionOrder(pf, provider);
                    if (known) regions = [known].concat(regions.filter(function (r) { return r !== known; }));
                    Platforms.discover(pf, provider, regions, function (res) {
                        if (res) deliver(res);
                        else call(Platforms.statusRow(pf, tr('andr_pf_nodata_title'), tr('andr_pf_nodata_text')));
                    });
                });
            };
        }
    };

    /* =====================================================================
       Twitch — official Helix API (requires the user's own Client ID)
       ===================================================================== */

    var Twitch = {
        clientId: function () { return String(BUILTIN.twitch_client_id || '').trim(); },

        configured: function () {
            return !!(Twitch.clientId() && BUILTIN.twitch_token);
        },

        token: function (ok, fail) {
            var id = Twitch.clientId();
            var user = String(BUILTIN.twitch_token || '').trim().replace(/^oauth:/, '').replace(/^Bearer\s+/i, '');
            if (!id) return fail('noid');
            if (user) return ok(user);

            var secret = ''.trim();
            if (!secret) return fail('notoken');

            var cached = obj(sget('andrprod_twitch_app', '{}'));
            if (cached.token && cached.id === id && cached.exp > Date.now() + 60000) return ok(cached.token);

            $.ajax({
                url: 'https://id.twitch.tv/oauth2/token',
                type: 'POST',
                data: { client_id: id, client_secret: secret, grant_type: 'client_credentials' },
                dataType: 'json',
                timeout: 15000,
                success: function (j) {
                    if (!j || !j.access_token) return fail('auth');
                    sset('andrprod_twitch_app', { token: j.access_token, id: id, exp: Date.now() + (j.expires_in || 3600) * 1000 });
                    ok(j.access_token);
                },
                error: function () { fail('auth'); }
            });
        },

        api: function (path, ok, fail, retry) {
            Twitch.token(function (token) {
                $.ajax({
                    url: 'https://api.twitch.tv/helix/' + path,
                    dataType: 'json',
                    timeout: 15000,
                    headers: { 'Client-ID': Twitch.clientId(), 'Authorization': 'Bearer ' + token },
                    success: ok,
                    error: function (xhr) {
                        if (xhr && xhr.status === 401 && !retry) {
                            sset('andrprod_twitch_app', {});
                            return Twitch.api(path, ok, fail, true);
                        }
                        fail(xhr && xhr.status === 401 ? 'auth' : 'network');
                    }
                });
            }, fail);
        },

        streams: function (params, ok, fail) {
            var q = 'streams?first=' + (params.first || 20);
            var lang = params.language !== undefined ? params.language : '';
            if (lang) q += '&language=' + encodeURIComponent(lang);
            if (params.after) q += '&after=' + encodeURIComponent(params.after);

            Twitch.api(q, function (json) {
                var list = (json && json.data) || [];
                var cursor = json && json.pagination && json.pagination.cursor;
                if (!list.length) return ok(list, cursor);
                var ids = list.map(function (s) { return 'id=' + encodeURIComponent(s.user_id); }).join('&');
                Twitch.api('users?' + ids, function (users) {
                    var map = {};
                    ((users && users.data) || []).forEach(function (u) { map[u.id] = u.profile_image_url; });
                    list.forEach(function (s) { s.avatar = map[s.user_id] || ''; });
                    ok(list, cursor);
                }, function () { ok(list, cursor); });
            }, fail);
        },

        thumb: function (s, w, h) {
            return String(s.thumbnail_url || '').replace('{width}', w).replace('{height}', h) + '?t=' + Math.floor(Date.now() / 300000);
        },

        viewers: function (n) {
            n = n || 0;
            return (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K' : n) + ' ' + tr('andr_viewers');
        },

        card: function (s) {
            var el = $('<div class="andr-live selector">' +
                '<div class="andr-live__view"><img alt=""><div class="andr-live__badge">LIVE</div><div class="andr-live__viewers"></div></div>' +
                '<div class="andr-live__info"><img class="andr-live__avatar" alt=""><div class="andr-live__text"><div class="andr-live__title"></div><div class="andr-live__channel"></div><div class="andr-live__game"></div></div></div>' +
                '</div>');
            el.find('.andr-live__view img').attr('src', Twitch.thumb(s, 640, 360));
            if (s.avatar) el.find('.andr-live__avatar').attr('src', s.avatar); else el.find('.andr-live__avatar').remove();
            el.find('.andr-live__viewers').text(Twitch.viewers(s.viewer_count));
            el.find('.andr-live__title').text(s.title || '');
            el.find('.andr-live__channel').text(s.user_name || s.user_login);
            el.find('.andr-live__game').text(s.game_name || '');
            return el;
        },

        /** Official embed player. Twitch requires the page hostname as "parent". */
        play: function (s) {
            var back = Lampa.Controller.enabled().name;
            var host = window.location.hostname || 'localhost';
            Lampa.Iframe.show({
                url: 'https://player.twitch.tv/?channel=' + encodeURIComponent(s.user_login) + '&parent=' + encodeURIComponent(host) + '&autoplay=true&muted=false',
                onBack: function () { Lampa.Controller.toggle(back || 'content'); }
            });
        },

        connectRow: function () {
            return customRowData({
                title: tr('andr_twitch_title'),
                brand: '<span class="andr-brand" style="background:#9146ff">Twitch</span>',
                build: function (row) {
                    var card = $('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(tr('andr_twitch_connect')) + '</div><div class="andr-status-card__text">' + esc(tr('andr_twitch_connect_text')) + '</div></div>');
                    row.add(card, function () { Settings.open(); });
                }
            });
        },

        row: function () {
            return function (call) {
                if (!Twitch.configured()) return call(Twitch.connectRow());
                Twitch.streams({ first: 20 }, function (list) {
                    if (!list.length) return call();
                    call(customRowData({
                        title: tr('andr_twitch_title'),
                        brand: '<span class="andr-brand" style="background:#9146ff">Twitch</span>',
                        onMore: function () { Twitch.openPage(); },
                        build: function (row) {
                            list.forEach(function (s) { row.add(Twitch.card(s), function () { Twitch.play(s); }); });
                        }
                    }));
                }, function (err) {
                    call(customRowData({
                        title: tr('andr_twitch_title'),
                        brand: '<span class="andr-brand" style="background:#9146ff">Twitch</span>',
                        build: function (row) {
                            var card = $('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(tr('andr_pf_error')) + ' (' + esc(err) + ')</div><div class="andr-status-card__text">' + esc(tr('andr_twitch_connect_text')) + '</div></div>');
                            row.add(card, function () { Settings.open(); });
                        }
                    }));
                });
            };
        },

        openPage: function () {
            Lampa.Activity.push({ url: '', title: tr('andr_twitch_title'), component: 'andr_twitch', page: 1 });
        }
    };

    /* =====================================================================
       Showcases: Movies / Series / Cartoons / Anime / Picks / Collections
       Uses Lampa.Maker('Main') so lines, cards, "more" and remote control
       behave exactly like the stock main screen.
       ===================================================================== */

    function tmdbRow(title, url, params) {
        return function (call) {
            Lampa.Api.sources.tmdb.get(url, params || {}, function (json) {
                json.title = title;
                if (!json.url) json.url = url;
                json.source = 'tmdb';
                call(json);
            }, call, { life: 1000 * 60 * 60 * 24 });
        };
    }

    function genreRows(type, extra) {
        var list = [];
        try { list = Lampa.Api.sources.tmdb.genres[type] || []; } catch (e) { }
        return list.map(function (g) {
            return tmdbRow(Lampa.Utils.capitalizeFirstLetter(tr(g.title.replace(/[^a-z_]/g, ''))), 'discover/' + type + '?sort_by=popularity.desc&with_genres=' + g.id + (extra || ''));
        });
    }

    function recommendRow() {
        return function (call) {
            var history = [];
            try { history = Lampa.Favorite.get({ type: 'history' }) || []; } catch (e) { }
            var base = history.filter(function (c) { return c && c.id && (c.source === 'tmdb' || c.source === 'cub' || !c.source); })[0];
            if (!base) return tmdbRow(tr('andr_chip_popular'), 'trending/all/day')(call);
            var type = base.name || base.original_name ? 'tv' : 'movie';
            Lampa.Api.sources.tmdb.get(type + '/' + base.id + '/recommendations', {}, function (json) {
                json.title = tr('andr_r_recommend_by') + ': ' + (base.title || base.name);
                call(json);
            }, call, { life: 1000 * 60 * 60 * 12 });
        };
    }

    function imdbRow() {
        return function (call) {
            var url = '';
            var pf = { key: 'imdb', title: 'IMDb', color: '#f5c518', text: '#000' };
            var status = function (t, x) {
                call(customRowData({
                    title: tr('andr_r_top_imdb'),
                    brand: Platforms.brand(pf),
                    build: function (row) {
                        row.add($('<div class="andr-status-card selector"><div class="andr-status-card__title">' + esc(t) + '</div><div class="andr-status-card__text">' + esc(x) + '</div></div>'), function () { Settings.open(); });
                    }
                }));
            };
            if (!url) return call();
            Platforms.custom(pf, url, function (res) {
                if (!res) return call();
                call({ title: tr('andr_r_top_imdb'), results: res.results, andr_brand: 'imdb' });
            });
        };
    }

    var Showcase = {
        titles: { movie: 'andr_movies', tv: 'andr_series', anime: 'andr_anime', cartoon: 'andr_cartoons', picks: 'andr_picks_title', collections: 'andr_collections_title' },

        open: function (section, extra) {
            var o = { url: '', title: tr(Showcase.titles[section] || 'andr_home'), component: 'andr_showcase', section: section, source: 'tmdb', page: 1 };
            for (var k in extra || {}) o[k] = extra[k];
            Lampa.Activity.push(o);
        },

        parts: function (section, done, object) {
            var ja = '&with_genres=16&with_original_language=ja';
            var rows;
            if (section === 'movie') {
                rows = [
                    tmdbRow(tr('andr_r_popular_movies'), 'movie/popular'),
                    tmdbRow(tr('andr_r_new_movies'), 'movie/now_playing'),
                    tmdbRow(tr('andr_r_week'), 'trending/movie/week'),
                    tmdbRow(tr('andr_r_month'), 'discover/movie?sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-30) + '&primary_release_date.lte=' + dateShift(0)),
                    tmdbRow(tr('andr_r_most_watched'), 'discover/movie?sort_by=vote_count.desc'),
                    tmdbRow(tr('andr_r_best_movies'), 'movie/top_rated'),
                    tmdbRow(tr('andr_r_upcoming'), 'movie/upcoming')
                ].concat(genreRows('movie'));
            } else if (section === 'tv') {
                rows = [
                    tmdbRow(tr('andr_r_popular_tv'), 'tv/popular'),
                    tmdbRow(tr('andr_r_new_tv'), 'discover/tv?sort_by=popularity.desc&first_air_date.gte=' + dateShift(-90) + '&vote_count.gte=10'),
                    tmdbRow(tr('andr_r_on_air'), 'tv/on_the_air'),
                    tmdbRow(tr('andr_r_top_tv'), 'tv/top_rated'),
                    tmdbRow(tr('andr_r_mini'), 'discover/tv?sort_by=popularity.desc&with_type=2')
                ].concat(genreRows('tv'));
            } else if (section === 'cartoon') {
                rows = [
                    tmdbRow(tr('andr_r_popular_cartoons'), 'discover/movie?sort_by=popularity.desc&with_genres=16'),
                    tmdbRow(tr('andr_r_new_cartoons'), 'discover/movie?sort_by=popularity.desc&with_genres=16&primary_release_date.gte=' + dateShift(-180) + '&primary_release_date.lte=' + dateShift(0)),
                    tmdbRow(tr('andr_r_best_cartoons'), 'discover/movie?sort_by=vote_average.desc&with_genres=16&vote_count.gte=1500'),
                    tmdbRow(tr('andr_r_family'), 'discover/movie?sort_by=popularity.desc&with_genres=10751'),
                    tmdbRow(tr('andr_r_cartoon_series'), 'discover/tv?sort_by=popularity.desc&with_genres=16&without_original_language=ja')
                ];
            } else if (section === 'anime') {
                rows = [
                    tmdbRow(tr('andr_r_popular_anime'), 'discover/tv?sort_by=popularity.desc' + ja),
                    tmdbRow(tr('andr_r_new_anime'), 'discover/tv?sort_by=popularity.desc' + ja + '&first_air_date.gte=' + dateShift(-120)),
                    tmdbRow(tr('andr_r_ongoing_anime'), 'discover/tv?sort_by=popularity.desc' + ja + '&with_status=0'),
                    tmdbRow(tr('andr_r_best_anime'), 'discover/tv?sort_by=vote_average.desc' + ja + '&vote_count.gte=300'),
                    tmdbRow(tr('andr_r_anime_movies'), 'discover/movie?sort_by=popularity.desc' + ja)
                ];
            } else if (section === 'picks') {
                rows = [
                    recommendRow(),
                    tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated'),
                    tmdbRow(tr('andr_r_top_tmdb_tv'), 'tv/top_rated'),
                    tmdbRow(tr('andr_r_high'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=2000&primary_release_date.gte=' + dateShift(-365 * 5))
                ].concat(genreRows('movie'));
            } else if (section === 'collections') {
                return Showcase.collections(done);
            } else if (section === 'mood') {
                var m = MOODS.filter(function (x) { return x.id === (object && object.mood); })[0] || MOODS[0];
                var mg = '&without_genres=99,10770&with_genres=' + encodeURIComponent(m.movie);
                rows = [
                    tmdbRow(tr('andr_r_popular_movies'), 'discover/movie?sort_by=popularity.desc&vote_count.gte=150' + mg),
                    tmdbRow(tr('andr_r_new_movies'), 'discover/movie?sort_by=popularity.desc&vote_count.gte=20' + mg + '&primary_release_date.gte=' + dateShift(-365) + '&primary_release_date.lte=' + dateShift(0)),
                    tmdbRow(tr('andr_r_best_movies'), 'discover/movie?sort_by=vote_average.desc&vote_count.gte=1500' + mg),
                    tmdbRow(tr('andr_r_popular_tv'), 'discover/tv?sort_by=popularity.desc&vote_count.gte=50&without_genres=10763,10764,10767&with_genres=' + encodeURIComponent(m.tv)),
                    tmdbRow(tr('andr_r_top_tv'), 'discover/tv?sort_by=vote_average.desc&vote_count.gte=500&with_genres=' + encodeURIComponent(m.tv))
                ];
            }
            done(rows || []);
        },

        /** CUB collections — the same list the stock CUB source uses. */
        collections: function (done) {
            var network = new Lampa.Reguest();
            network.silent(Lampa.Utils.protocol() + Lampa.Manifest.cub_domain + '/api/collections/list?category=new', function (data) {
                var rows = ((data && data.results) || []).map(function (c) {
                    return function (call) {
                        Lampa.Api.sources.cub.list({ url: 'collections/' + c.id }, function (json) {
                            json.title = Lampa.Utils.capitalizeFirstLetter(c.title || '');
                            json.url = 'collections/' + c.id;
                            json.source = 'cub';
                            call(json);
                        }, function () { call(); });
                    };
                });
                done(rows.length ? rows : [tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated')]);
            }, function () {
                done([tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated')]);
            });
        },

        component: function (object) {
            var comp = Lampa.Maker.make('Main', object);
            var parts = null;

            comp.use({
                onCreate: function () {
                    var self = this;
                    (object.section === 'tile' ? function (sec, cb) { cb(Tiles.parts(object.tile || {})); } : Showcase.parts)(object.section, function (list) {
                        // same card shape as on the home screen
                        parts = (list || []).map(function (p) { return typeof p === 'function' && !p.andr_wrapped ? wrapCall(p) : p; });
                        Lampa.Api.partNext(parts, 6, self.build.bind(self), self.empty.bind(self));
                    }, object);
                },
                onNext: function (resolve, reject) {
                    if (parts) Lampa.Api.partNext(parts, 6, resolve.bind(this), reject.bind(this));
                    else reject.call(this);
                },
                onInstance: function (item, data) {
                    item.use({
                        onMore: function () { Lampa.Router.call('category_full', { url: data.url, title: data.title, source: data.source || 'tmdb' }); },
                        onInstance: function (card, cdata) {
                            card.use({
                                onEnter: function () { openCard(cdata); },
                                onFocus: function () { Lampa.Background.change(Lampa.Utils.cardImgBackground(cdata)); }
                            });
                        }
                    });
                }
            });

            return comp;
        }
    };

    /* =====================================================================
       Picker: "By mood" and "By genre" as picture tiles. Focusing a tile
       puts a popular film of that mood/genre behind the page.
       ===================================================================== */

    var MOODS = [
        { id: 'laugh', movie: '35', tv: '35' },
        { id: 'scary', movie: '27|53', tv: '9648|80' },
        { id: 'love', movie: '10749', tv: '10766|18' },
        { id: 'adventure', movie: '12|14', tv: '10759|10765' },
        { id: 'action', movie: '28', tv: '10759' },
        { id: 'think', movie: '18|9648|36', tv: '18|9648' },
        { id: 'family', movie: '10751|16', tv: '10751|16' },
        { id: 'scifi', movie: '878', tv: '10765' },
        { id: 'crime', movie: '80', tv: '80' },
        { id: 'cozy', movie: '10751,35', tv: '35,10751' }
    ];

    var Picker = {
        open: function (mode) {
            Lampa.Activity.push({ url: '', title: tr(mode === 'mood' ? 'andr_chip_mood' : 'andr_chip_genres'), component: 'andr_picker', mode: mode || 'mood', page: 1 });
        },

        tiles: function (mode) {
            if (mode === 'mood') {
                return MOODS.map(function (m) {
                    return { id: m.id, title: tr('andr_mood_' + m.id), url: 'discover/movie?sort_by=popularity.desc&vote_count.gte=150&without_genres=99,10770&with_genres=' + encodeURIComponent(m.movie), mood: m };
                });
            }
            var type = mode === 'genres_tv' ? 'tv' : 'movie';
            var list = [];
            try { list = Lampa.Api.sources.tmdb.genres[type] || []; } catch (e) { }
            return list.map(function (g) {
                return {
                    id: g.id, type: type,
                    title: Lampa.Utils.capitalizeFirstLetter(tr(String(g.title).replace(/[^a-z_]/g, ''))),
                    url: 'discover/' + type + '?sort_by=popularity.desc&vote_count.gte=50&with_genres=' + g.id
                };
            });
        },

        /** Most popular title of a tile that has a still; falls back to what is popular now. */
        top: function (t, done, used) {
            if (t.film !== undefined) return done(t.film);
            used = used || {};
            var pick = function (json) {
                var list = (json && json.results || []).filter(function (c) { return c.backdrop_path; });
                // every tile gets its own film: skip the ones other tiles already show
                var f = list.filter(function (c) { return !used[c.id]; })[0] || list[0] || null;
                if (f) used[f.id] = true;
                return f;
            };
            Lampa.Api.sources.tmdb.get(t.url, {}, function (json) {
                var f = pick(json);
                if (f) { t.film = f; return done(f); }
                Lampa.Api.sources.tmdb.get((t.type || 'movie') + '/popular', {}, function (j2) { t.film = pick(j2); done(t.film); }, function () { t.film = null; done(null); });
            }, function () { t.film = null; done(null); }, { life: 60 * 12 });
        },

        enter: function (t) {
            if (t.mood) return Showcase.open('mood', { mood: t.mood.id, title: t.title });
            Lampa.Router.call('category', { url: t.type, title: t.title, genres: t.id, id: t.id, source: 'tmdb' });
        },

        component: function (object) {
            var page = new Page(object, {
                create: function (ready) {
                    var self = this;
                    var mode = object.mode || 'mood';
                    var tabs = $('<div class="andr-buttons andr-picker__tabs"></div>');
                    [['mood', 'andr_chip_mood'], ['genres', 'andr_picker_movies'], ['genres_tv', 'andr_picker_tv']].forEach(function (x) {
                        var b = btn(tr(x[1]), x[0] === 'mood' ? 'smile' : 'grid', function () {
                            if (object.mode === x[0]) return;
                            object.mode = x[0];
                            draw(true);
                        });
                        b.attr('data-mode', x[0]);
                        tabs.append(b);
                    });
                    var head = $('<div class="andr-picker__head"><div class="andr-picker__label"></div><div class="andr-picker__film"></div></div>');
                    var grid = $('<div class="andr-picker__grid"></div>');
                    this.body.append(head, tabs, grid);

                    var draw = function (focusFirst) {
                        mode = object.mode;
                        tabs.find('.andr-btn').removeClass('is-active').filter('[data-mode="' + mode + '"]').addClass('is-active');
                        grid.empty();
                        var used = {};
                        Picker.tiles(mode).forEach(function (t) {
                            var el = $('<div class="andr-mtile selector"><div class="andr-mtile__img"></div><div class="andr-mtile__shade"></div><div class="andr-mtile__ico"></div><div class="andr-mtile__name"></div></div>');
                            el.find('.andr-mtile__ico').html(G[t.mood ? MOOD_ICON[t.id] : GENRE_ICON[t.id]] || G.reel);
                            el.find('.andr-mtile__name').text(t.title);
                            Picker.top(t, function (f) {
                                if (f) el.find('.andr-mtile__img').css('background-image', 'url("' + backdrop(f, 'w780') + '")').addClass('loaded');
                            }, used);
                            var show = function () {
                                head.find('.andr-picker__label').text(t.title);
                                Picker.top(t, function (f) {
                                    head.find('.andr-picker__film').text(f ? (f.title || f.name || '') : '');
                                    if (f) Stage.claim('card', f);
                                });
                            };
                            el.on('hover:focus hover:hover', show);
                            onEnter(el, function () { Picker.enter(t); });
                            grid.append(el);
                        });
                        var first = grid.find('.selector')[0];
                        if (first) $(first).trigger('hover:hover');
                        self.refresh(focusFirst ? first : tabs.find('.is-active')[0]);
                    };

                    draw(false);
                    ready();
                }
            });
            return page;
        }
    };

    /* =====================================================================
       Generic page component (profile / twitch) with remote-control support
       ===================================================================== */

    function Page(object, builder) {
        var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
        var html = $('<div class="andr-page-wrap"></div>');
        var body = $('<div class="andr-page"></div>');
        var last = null;
        var self = this;

        this.object = object;
        this.body = body;
        this.scroll = scroll;

        /** Re-scan selectors after the content changed. */
        this.refresh = function (focus) {
            body.find('.selector').each(function () {
                var el = $(this);
                if (el.data('andr-bound')) return;
                el.data('andr-bound', true);
                el.on('hover:focus', function () { last = this; scroll.update(this, true); });
                el.on('hover:hover hover:touch', function () { last = this; });
            });
            Lampa.Layer.visible(scroll.render(true));
            if (focus) last = focus;
            if (Lampa.Activity.active() && Lampa.Activity.active().activity === self.activity && Lampa.Controller.enabled().name === 'content') {
                Lampa.Controller.collectionSet(scroll.render(true));
                Lampa.Controller.collectionFocus(last || false, scroll.render(true));
            }
        };

        this.create = function () {
            this.activity.loader(true);
            scroll.minus();
            scroll.append(body[0]);
            html.append(scroll.render(true));
            builder.create.call(this, function () {
                self.refresh();
                self.activity.loader(false);
                self.activity.toggle();
            });
            return this.render();
        };

        this.start = function () {
            if (Lampa.Activity.active() && Lampa.Activity.active().activity !== this.activity) return;
            Lampa.Controller.add('content', {
                link: this,
                toggle: function () {
                    Lampa.Controller.collectionSet(scroll.render(true));
                    Lampa.Controller.collectionFocus(last || false, scroll.render(true));
                },
                left: function () {
                    if (Navigator.canmove('left')) Navigator.move('left');
                    else Lampa.Controller.toggle('menu');
                },
                right: function () { Navigator.move('right'); },
                up: function () {
                    if (Navigator.canmove('up')) Navigator.move('up');
                    else Lampa.Controller.toggle('head');
                },
                down: function () { if (Navigator.canmove('down')) Navigator.move('down'); },
                back: function () { Lampa.Activity.backward(); }
            });
            Lampa.Controller.toggle('content');
        };

        this.pause = function () { };
        this.stop = function () { };
        this.render = function () { return html; };
        this.destroy = function () {
            if (builder.destroy) builder.destroy.call(this);
            scroll.destroy();
            html.remove();
        };
    }

    /** Native Lampa card for grids (keeps long-press menu, marks, timeline). */
    function makeCard(data, progress) {
        var card = new Lampa.Card(data, { card_category: true });
        card.create();
        card.onEnter = function () { openCard(data); };
        card.onFocus = function () { Lampa.Background.change(Lampa.Utils.cardImgBackground(data)); };
        var el = card.render(true);
        if (progress) {
            var bar = document.createElement('div');
            bar.className = 'andr-progress';
            bar.innerHTML = '<div style="width:' + Math.min(100, Math.max(2, progress)) + '%"></div>';
            var view = el.querySelector('.card__view');
            if (view) view.appendChild(bar);
        }
        return el;
    }

    /* =====================================================================
       Twitch page
       ===================================================================== */

    var TwitchPage = {
        component: function (object) {
            var cursor = null, lang = '';
            return new Page(object, {
                create: function (ready) {
                    var page = this, body = this.body;

                    var draw = function (reset, done) {
                        if (reset) { body.empty(); cursor = null; }
                        if (!Twitch.configured()) {
                            body.html('<div class="andr-panel"><div class="andr-panel__title">' + esc(tr('andr_twitch_connect')) + '</div><div class="andr-panel__text">' + esc(tr('andr_twitch_connect_text')) + '</div><div class="andr-buttons"></div></div>');
                            body.find('.andr-buttons').append(onEnter($('<div class="andr-btn andr-btn--primary selector">' + esc(tr('andr_s_open_settings')) + '</div>'), function () { Settings.open(); }));
                            return done();
                        }

                        if (!body.find('.andr-live-grid').length) {
                            var bar = $('<div class="andr-panel"><div class="andr-panel__title">' + esc(tr('andr_twitch_title')) + '</div><div class="andr-buttons"></div></div>');
                            var langBtn = $('<div class="andr-btn selector">' + I.list + '<span>' + esc(tr('andr_language')) + ': ' + esc(lang || tr('andr_all')) + '</span></div>');
                            onEnter(langBtn, function () {
                                var codes = ['', 'ru', 'uk', 'en', 'de', 'es', 'fr', 'pl', 'ja', 'ko', 'pt'];
                                Lampa.Select.show({
                                    title: tr('andr_language'),
                                    items: codes.map(function (c) { return { title: c ? c.toUpperCase() : tr('andr_all'), code: c, selected: c === lang }; }),
                                    onSelect: function (a) { lang = a.code; Lampa.Controller.toggle('content'); draw(true, function () { page.refresh(); }); },
                                    onBack: function () { Lampa.Controller.toggle('content'); }
                                });
                            });
                            bar.find('.andr-buttons').append(langBtn);
                            body.append(bar, '<div class="andr-live-grid"></div>');
                        }

                        Twitch.streams({ first: 24, after: cursor, language: lang }, function (list, next) {
                            cursor = next;
                            body.find('.andr-load-more').remove();
                            var grid = body.find('.andr-live-grid');
                            list.forEach(function (s) { grid.append(onEnter(Twitch.card(s).addClass('selector'), function () { Twitch.play(s); })); });
                            if (!list.length && !grid.children().length) grid.append('<div class="andr-empty">' + esc(tr('andr_empty')) + '</div>');
                            if (cursor && list.length) {
                                var more = $('<div class="andr-buttons andr-load-more"><div class="andr-btn selector">' + I.down + '<span>' + esc(tr('andr_load_more')) + '</span></div></div>');
                                onEnter(more.find('.andr-btn'), function () { draw(false, function () { page.refresh(grid.children().last()[0]); }); });
                                body.append(more);
                            }
                            done();
                        }, function (err) {
                            body.append('<div class="andr-empty">' + esc(tr('andr_pf_error')) + ' (' + esc(err) + ')</div>');
                            done();
                        });
                    };

                    draw(true, ready);
                }
            });
        }
    };

    /* =====================================================================
       Profile page with left panel
       ===================================================================== */

    var LISTS = ['like', 'wath', 'look', 'viewed', 'scheduled', 'continued', 'thrown'];

    function favCount(type) {
        try { return (Lampa.Favorite.get({ type: type }) || []).length; } catch (e) { return 0; }
    }

    function cardProgress(card) {
        try {
            if (card.original_name || card.name) return 0;
            return Lampa.Timeline.watched(card) || 0;
        } catch (e) { return 0; }
    }

    var SECTIONS = [
        { id: 'profile', icon: 'user', title: 'andr_profile' },
        { id: 'customize', icon: 'palette', title: 'andr_customize' },
        { id: 'tonight', icon: 'dice', title: 'andr_tonight' },
        { id: 'layout', icon: 'layout', title: 'andr_home_layout' },
        { id: 'bookmarks', icon: 'bookmark', title: 'andr_bookmarks', count: function () { return favCount('book'); } },
        { id: 'history', icon: 'history', title: 'andr_history', count: function () { return favCount('history'); } },
        { id: 'lists', icon: 'list', title: 'andr_lists' },
        { id: 'continue', icon: 'playo', title: 'andr_continue' },
        { id: 'downloads', icon: 'download', title: 'andr_downloads' },
        { id: 'sync', icon: 'sync', title: 'andr_sync' },
        { id: 'notifications', icon: 'bell', title: 'andr_notifications' },
        { id: 'subscription', icon: 'crown', title: 'andr_subscription' },
        { id: 'plugins', icon: 'puzzle', title: 'andr_plugins' },
        { id: 'support', icon: 'heart', title: 'andr_support' }
    ];

    function btn(text, icon, fn, primary) {
        return onEnter($('<div class="andr-btn selector' + (primary ? ' andr-btn--primary' : '') + '">' + (icon ? I[icon] : '') + '<span>' + esc(text) + '</span></div>'), fn);
    }

    function panel(title, text) {
        var p = $('<div class="andr-panel"><div class="andr-panel__title">' + esc(title) + '</div></div>');
        if (text) p.append('<div class="andr-panel__text">' + esc(text) + '</div>');
        return p;
    }

    function openSettings(name) {
        Lampa.Controller.toggle('settings');
        if (name) setTimeout(function () { Lampa.Settings.create(name); }, 10);
    }

    /* =====================================================================
       Support the author (monobank jar, the author's own QR picture)
       ===================================================================== */

    var Support = {
        URL: 'https://send.monobank.ua/7svuxTzQsS',
        QR: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAXwAAAGMAQAAAADxDiR+AAAIo0lEQVR42u1cza7jthX+DmWMWCCotOtdVXqDpLvZtNa8yTzCLLtILNp5gb5B5kWKkdEuupy+AQ3M4i7lYALQgcTThSRbkmWJnKTJjO/l4gLX8udDnn8e8ogYXuMo4DnuE/BhHkC8/Mk8WxmZ35QstB+gQukHMDB+gBKVrxysH0CD/QAFoH5V1QCPBgqs+fYoJyhk2mdKTEXqtWgLzItaXH8QGx9ABcjKi8IKK681GEANdYPFPAU5/uhHVrOAeGyj/0AxByiBoTLVamHR6Uj5PmBos+JKu4GsP4e3Ltra+0lWI8mPAUUG9JXpRxd7iHs/+X4sxyvAiCkZXs4bEBhswvO/FcggmjMgajXwzNQX82tggPqzfosHI+d8NQdWWA7sRfH4+BCWM957+P/PCMb2Jya83oXqI74C4gkAkzrbDwZ68WYox46tumOdCZmYVd78Z0HMxcsJtqYjFSi6JbyYNtFTo2SNwQHnoPWIh0a7xoDH848aMIBUd0t4Pe1bCwBJM8XEErNOWj0hZoa5XkPWd3firK71xBIgGn3gNrINpPQRDwDTNeBnRGcjSwFAmtYWXk9TMHiDh2psnEBG6loXBICS1FDCq+qyBDsOw8xchMx2IVDlHZfAzCpiXkr9qA/AehnQyolLsZy/DNMoYtQr7ox5NtyeLa4iuIzszFbjFtzfnwHlCqhT8OxQ+HiWQxExm4DmAbZlbCkAxICpl+RQtCYmgIXQ346XrYkJQLmIAS86xWQGM5cIeGGoqF0DU2f7C3Iw7ZQsAIRqEfBN1apGHVYAjn8yC4DTH2yjGtUKTnNasWfOFzTRTKAJGKtlhCoGFKplNukGUMaOc0oHa3BZS9l8UaeOFJpc0CMzlt1UMkdA495Eq7V2GSBsp94AhIsg+tzhb5e/2kTjNuwOE8F5GDHAIuZy8btbVjiK1uWV8FoDjROE275PTOZhN0ZxAfwdqaP2iSYXXznLGzZocjteHjq55HwicFHXz7CIUHoC5IDCkYiI1K6W7SMiSkESh+bBaEq2VaYCVRsw+RI5p9ZQ+S7arDwBpTsFsgDwVvpRqFXsDmAA/0bqRaHOkCFhZo1NeEyBE9HWAth1uZXqAZTCR1eT6yi8R+Ahh6xA4ej3TENBA3jwoJACirQHIC6BPwPAliTAJIHvmTXIRPt39pSCidLBog1uFK3iKVciIKtbCWI5PaWVBXvZtGBPJ0DuTq+TtO6tYQdgn5OMd1gd0wkfIQD1OHbSGyDKEegkR6ivAa8rzynFtSdA+rrKlS9AePlL4bBzuLa4VX9zZA7vAjYHRfT1fmtP6RRATm4tblOg8m7q3jkbgCnSYHlaWwT/TXftJlE7UVjNRaBb2dQXxqUDEaXYGQA4RnuF49f6r4EBtv0wjckK1vlP9sWfocQ35N9/mrEM4y1ypCAc0ilRM3N/K21DZoXQJIoNEkUmuTwz4XRl/SkeTbkDdkykdsDhnTpFe0sy2luWhxS1xFbdoFBMeb7qbrl0oDpgfmVxWpPi41qBy0QBkd4tU6CeE4vvUJfOJloiBwCEJimoQmIRMisg0UBYIr8y0YiVBdYKwFpVbRJD9iqZe7bpGxXQW9qqyCSvLHCgWp5oa3FIEZjDWrHxmxJ9cVyqXLVVJ5ZYr5n7pwfKhhpUoTm9vRVQ4jGDqru1ada5RcTqXNZnZlZkooJMu+Wd4NJE7I/T57C7DChvpz8Koc5HhwhkkGzZ3JSDQ8nyvuJ0mtvT+pVCf+e2A6J9LUPtQSG+52wG2JE5KAzLBhaHlH6STTi+w22ZbxT9dSgQZrc0ts2Q+lbdmLO+adNPw1X2ItCGDPL+dRBmS6yB4Ml7vks2A5CJWKHPJcUm0n9D2Fz5cIjTdF10vQebXl2uJgDY09pE6Be1JNIhbEwhu4fM+PcHrC5xerMLDQPHVPduWDEOPzxzqef5iA0wMGlWbJBY3M69x9sRcrqI+Xtvy+anxLNcAjGzHbKpC6DPhcHfTFuby2fjLUqoExvwzQj0BOutQMJEEtucJIATUXt6LQ/q/5W30pe2j/suMAdiA+QBG2xFqMGBSfZbg0Q9m+hvBEj2Wxsyi/CYbnN5SsEy0WAJsHz2fJdKIttQ51tmnduQNcggaUqtQXs+5bBDoXvXJQ0ySbfoUwob6oMFIrYI96R8ajPPJiomr+1VbjtFAGtm0z0wkSaLRG/m9tN3x9Z4yaaZ9VqFBjhn4Vs2CdtgNqv8ZYnu53mGUt4GbEkC9JPEupZImI+UAjiSqOVh3qazp2aim9BECgj3AmFjhIkKjukshfjm9uf5mPNTE93dqb3YsBFI9AYANghZPWczfc9nEbKi9twp2VpEOmfWa8f9NPvG6YHgaum5hgrSD/DYXYj99HorgDUbJGoTtlne1iJhGzalhwKBYxStuvBtfaa0b83DGZCl6lsod0CNR3yPwh1Q4URQ2h1gAEZWXgGyueNRlU5cC7s1CgB5GXpkM38EvHSp+ItqWlcE0N5/WZLD6+ZOuOttWMUcQFgfbaXKywmcbyg5Anho08rZeBpA5uy/1Kd6vmL5e7YPSL0paI+7MwKefBVw6uy5sF449leoopd1SuMASHwDyoceYFU5rLnrmBeObV9n6Qq3admzsIix9A4OAKhXSDRAfBSOTVNhJ3AxYPKMpxwILltWJrxJ++5+WdQyKro79ABS46nesWP3wDlkSevUggKsunv3rJyOi6qOgkDhFkllC6Cui9etNQaA+rjEmxoAyrgDZMs9E+rQ78UvZ98Lwk17dc7FugtZEv9x8QGXlr0XOLk4WJWd37rgwqPcou0Bb6Pqol1XPUDp0jNp6JIvfeUSqE3PAQTKof3u/ar3qgmz6L6ZETGXXZwOF3plN4Qa8aDktdQ0rj4g9UpD/5k20ZMdR9E08JfCN7w5A9JWWM6AGPgGTn64KxVKsl4vnXrRNKC5T4n+peE1JXy+78H6H6gyhC7itbMKAAAAAElFTkSuQmCC',

        open: function () {
            var url = Support.URL;
            try { if (window.AndroidJS && AndroidJS.openBrowser) return AndroidJS.openBrowser(url); } catch (e) { }
            try { if (Lampa.Android && Lampa.Android.openBrowser) return Lampa.Android.openBrowser(url); } catch (e) { }
            try { window.open(url, '_blank'); } catch (e) { }
        },

        draw: function (main) {
            var p = panel(tr('andr_support'), tr('andr_support_text'));
            var box = $('<div class="andr-support"><div class="andr-support__qr"><img alt="QR"></div><div class="andr-support__info"><div class="andr-support__hint"></div><div class="andr-support__url"></div><div class="andr-buttons"></div></div></div>');
            box.find('img').attr('src', Support.QR);
            box.find('.andr-support__hint').text(tr('andr_support_scan'));
            box.find('.andr-support__url').text(Support.URL.replace(/^https?:\/\//, ''));
            box.find('.andr-buttons').append(btn(tr('andr_support_open'), 'heart', Support.open, true));
            p.append(box);
            main.append(p);
        }
    };

    var ProfilePage = {
        open: function (section) {
            var active = Lampa.Activity.active();
            if (active && active.component === 'andr_profile' && active.activity && active.activity.component && active.activity.component.andrShow) {
                return active.activity.component.andrShow(section || 'profile');
            }
            Lampa.Activity.push({ url: '', title: tr('andr_profile'), component: 'andr_profile', section: section || 'profile', page: 1 });
        },

        component: function (object) {
            var page = new Page(object, {
                create: function (ready) {
                    var self = this;
                    var layout = $('<div class="andr-page__layout"><div class="andr-side"></div><div class="andr-main"></div></div>');
                    this.body.append(layout);
                    this.side = layout.find('.andr-side');
                    this.main = layout.find('.andr-main');

                    SECTIONS.forEach(function (s) {
                        var count = s.count ? s.count() : null;
                        var el = $('<div class="andr-side__item selector" data-section="' + s.id + '">' + I[s.icon] + '<span>' + esc(tr(s.title)) + '</span>' + (count !== null ? '<span class="andr-side__count">' + count + '</span>' : '') + '</div>');
                        onEnter(el, function () { self.andrShow(s.id, true); });
                        self.side.append(el);
                    });

                    this.andrShow(object.section || 'profile');
                    ready();
                }
            });

            page.andrShow = function (id, fromSide) {
                object.section = id;
                page.side.find('.andr-side__item').removeClass('active').filter('[data-section="' + id + '"]').addClass('active');
                page.main.empty();
                ProfilePage.sections[id] ? ProfilePage.sections[id](page.main, page) : ProfilePage.sections.profile(page.main, page);
                var focus = fromSide ? page.main.find('.selector')[0] : null;
                page.refresh(focus || page.side.find('.active')[0]);
            };

            return page;
        },

        grid: function (main, items, progress) {
            if (!items.length) return main.append('<div class="andr-empty">' + esc(tr('andr_empty')) + '</div>');
            var grid = $('<div class="andr-grid"></div>');
            items.slice(0, 60).forEach(function (c) { grid.append(makeCard(c, progress ? cardProgress(c) : 0)); });
            main.append(grid);
        },

        sections: {
            profile: function (main, page) {
                var d = Profile.data();
                var online = navigator.onLine !== false;
                var head = $('<div class="andr-profile-head">' +
                    '<div class="andr-profile-head__avatar"></div>' +
                    '<div class="andr-profile-head__info">' +
                    '<div class="andr-profile-head__name"></div>' +
                    '<div class="andr-profile-head__nick"></div>' +
                    '<div class="andr-profile-head__row"><span class="andr-status ' + (online ? 'andr-status--online' : '') + '">' + esc(tr(online ? 'andr_online' : 'andr_offline')) + '</span><span class="andr-tag">ID: ' + esc(d.uid) + '</span>' + (d.cub_id ? '<span class="andr-tag">CUB #' + esc(d.cub_id) + '</span>' : '') + '</div>' +
                    '<div class="andr-buttons"></div>' +
                    '</div></div>');
                head.find('.andr-profile-head__name').text(d.name);
                head.find('.andr-profile-head__nick').text(d.nick);
                var av = head.find('.andr-profile-head__avatar');
                if (d.avatar) {
                    var img = $('<img alt="">').on('error', function () { av.html('<span>' + esc(Profile.initials(d.name)) + '</span>'); });
                    av.append(img.attr('src', d.avatar));
                } else av.html('<span>' + esc(Profile.initials(d.name)) + '</span>');

                var buttons = head.find('.andr-buttons');
                buttons.append(btn(tr('andr_edit_profile'), 'edit', function () { ProfilePage.edit(page); }, true));
                buttons.append(btn(tr('andr_to_lists'), 'list', function () { page.andrShow('lists', true); }));
                if (permit().access) buttons.append(btn(tr('andr_cub_profile'), 'user', function () { fire($('.head .open--profile')[0]); }));
                // Lampa's friends button lives here instead of a second person icon in the header
                if ($('.head .open--friends').length) buttons.append(btn(tr('andr_friends'), 'user', function () { fire($('.head .open--friends')[0]); }));
                main.append(head);

                var stats = $('<div class="andr-stats"></div>');
                [['bookmarks', 'book', 'andr_bookmarks'], ['history', 'history', 'andr_history'], ['lists', 'like', 'andr_list_like'], ['lists', 'look', 'andr_list_look']].forEach(function (s) {
                    var el = $('<div class="andr-stat selector"><div class="andr-stat__value">' + favCount(s[1]) + '</div><div class="andr-stat__label">' + esc(tr(s[2])) + '</div></div>');
                    onEnter(el, function () { page.andrShow(s[0], true); });
                    stats.append(el);
                });
                main.append(stats);

                var cont = Lampa.Favorite.continues ? Lampa.Favorite.continues('movie').concat(Lampa.Favorite.continues('tv')) : [];
                if (cont.length) {
                    main.append(panel(tr('andr_continue')));
                    ProfilePage.grid(main, cont.slice(0, 12), true);
                }
            },

            bookmarks: function (main) {
                var p = panel(tr('andr_bookmarks'));
                p.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_open_all'), 'bookmark', function () { menuAction('favorite') || Lampa.Router.call('bookmarks', { title: tr('andr_bookmarks') }); })));
                main.append(p);
                ProfilePage.grid(main, Lampa.Favorite.get({ type: 'book' }) || []);
            },

            history: function (main) {
                var p = panel(tr('andr_history'));
                p.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_open_all'), 'history', function () { menuAction('history') || Lampa.Router.call('favorite', Lampa.Favorite.historyActivity()); })));
                main.append(p);
                ProfilePage.grid(main, Lampa.Favorite.get({ type: 'history' }) || [], true);
            },

            lists: function (main) {
                var p = panel(tr('andr_lists'));
                var stats = $('<div class="andr-stats"></div>');
                LISTS.forEach(function (type) {
                    var el = $('<div class="andr-stat selector"><div class="andr-stat__value">' + favCount(type) + '</div><div class="andr-stat__label">' + esc(tr('andr_list_' + type)) + '</div></div>');
                    onEnter(el, function () { Lampa.Router.call('favorite', { type: type, title: tr('andr_list_' + type) }); });
                    stats.append(el);
                });
                p.append(stats);
                main.append(p);
            },

            'continue': function (main) {
                main.append(panel(tr('andr_continue')));
                var list = [];
                try { list = Lampa.Favorite.continues('movie').concat(Lampa.Favorite.continues('tv')); } catch (e) { }
                ProfilePage.grid(main, list, true);
            },

            downloads: function (main) {
                var p = panel(tr('andr_downloads'), window.lampa_settings && window.lampa_settings.torrents_use === false ? tr('andr_torrents_off') : tr('andr_torrserver'));
                var b = $('<div class="andr-buttons"></div>');
                if (!(window.lampa_settings && window.lampa_settings.torrents_use === false)) {
                    var url = Lampa.Storage.field('torrserver_url') || Lampa.Storage.get('torrserver_url', '');
                    p.append('<div class="andr-panel__text">TorrServer: <b>' + esc(url || '—') + '</b></div>');
                    b.append(btn(tr('andr_torrserver_open'), 'download', function () { Lampa.Router.call('mytorrents', { title: tr('andr_torrserver_open') }); }, true));
                    b.append(btn(tr('andr_torrserver_settings'), 'edit', function () { openSettings('server'); }));
                }
                p.append(b);
                main.append(p);
            },

            sync: function (main) {
                var perm = permit();
                var text = !perm.access ? tr('andr_cub_none') : (perm.sync ? tr('andr_cub_sync_on') : tr('andr_cub_sync_off'));
                var p = panel(tr('andr_sync'), text);
                var d = Profile.data();
                if (d.email) p.append('<div class="andr-panel__text">' + esc(tr('andr_cub_account')) + ': <b>' + esc(d.email) + '</b></div>');
                var b = $('<div class="andr-buttons"></div>');
                b.append(btn(tr('andr_open_account'), 'sync', function () { openSettings('account'); }, true));
                if (perm.access) b.append(btn(tr('andr_cub_profile'), 'user', function () { fire($('.head .open--profile')[0]); }));
                p.append(b);
                main.append(p);
            },

            notifications: function (main) {
                var p = panel(tr('andr_notifications'), tr('andr_notice_text'));
                p.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_notice_open'), 'bell', function () { Lampa.Notice.open(); }, true)));
                main.append(p);
            },

            subscription: function (main) {
                var days = 0;
                try { days = Lampa.Account.hasPremium(); } catch (e) { }
                var p = panel(tr('andr_subscription'), days > 0 ? tr('andr_premium_on') + ' ' + days : tr('andr_premium_off'));
                var b = $('<div class="andr-buttons"></div>');
                b.append(btn(tr('andr_premium_more'), 'crown', function () {
                    if (Lampa.Account.Modal && Lampa.Account.Modal.premium) Lampa.Account.Modal.premium();
                    else if (Lampa.Account.showCubPremium) Lampa.Account.showCubPremium();
                }, true));
                if (!permit().access) b.append(btn(tr('andr_open_account'), 'user', function () { openSettings('account'); }));
                p.append(b);
                main.append(p);
            },

            customize: function (main, page) { Customize.draw(main, page); },

            layout: function (main, page) { Layout.draw(main, page); },

            plugins: function (main, page) { PluginManager.draw(main, page); },
            tonight: function (main, page) { Tonight.draw(main, page); },
            support: function (main) { Support.draw(main); }
        },

        edit: function (page) {
            var d = Profile.data();
            var raw = Profile.raw();
            var items = [
                    { title: tr('andr_name'), subtitle: d.name, field: 'name' },
                    { title: tr('andr_nick'), subtitle: d.nick, field: 'nick' },
                    { title: tr('andr_avatar_url'), subtitle: Photo.local(raw.avatar) ? tr('andr_avatar_local') : (raw.avatar || '—'), field: 'avatar' }
                ];
            if (Photo.can()) items.push({ title: tr('andr_avatar_file'), subtitle: tr('andr_avatar_file_text'), field: 'photo' });
            if (raw.avatar) items.push({ title: tr('andr_avatar_remove'), field: 'remove' });
            Lampa.Select.show({
                title: tr('andr_edit_profile'),
                items: items,
                onSelect: function (a) {
                    var back = function () { Lampa.Controller.toggle('content'); page.andrShow('profile'); };
                    if (a.field === 'remove') { Profile.save('avatar', ''); return back(); }
                    if (a.field === 'photo') {
                        back();
                        Photo.pick(function (url) {
                            Profile.save('avatar', url);
                            page.andrShow('profile');
                            try { Lampa.Noty.show(tr('andr_avatar_saved')); } catch (e) { }
                        });
                        return;
                    }
                    var start = a.field === 'avatar' ? (Photo.local(raw.avatar) ? '' : raw.avatar || '') : (raw[a.field] || d[a.field]);
                    Lampa.Input.edit({ title: a.title, value: start, free: true, nosave: true }, function (value) {
                        value = String(value || '').trim();
                        if (a.field === 'avatar' && !value && Photo.local(raw.avatar)) value = raw.avatar;
                        Profile.save(a.field, value);
                        Lampa.Controller.toggle('content');
                        page.andrShow('profile');
                    });
                },
                onBack: function () { Lampa.Controller.toggle('content'); }
            });
        }
    };

    /* =====================================================================
       Photo — own profile picture from files / gallery (phones, tablets, laptops).
       The image is cut to a square, scaled to 256 px and kept as a small JPEG data URL.
       ===================================================================== */

    var Photo = {
        SIZE: 256,

        /** TVs have no file picker; everything with touch or a mouse does. */
        can: function () {
            var d = Perf.device();
            if (d.tv) return false;
            var i = document.createElement('input');
            i.type = 'file';
            return i.type === 'file' && !!window.FileReader && !!document.createElement('canvas').getContext;
        },

        local: function (url) { return /^data:image\//.test(String(url || '')); },

        pick: function (done) {
            $('.andr-photo-input').remove();
            var input = $('<input type="file" accept="image/*" class="andr-photo-input" style="position:fixed;left:-1000px;top:0;width:1px;height:1px;opacity:0">');
            $('body').append(input);
            input.on('change', function () {
                var file = this.files && this.files[0];
                input.remove();
                if (!file) return;
                Photo.read(file, function (url) {
                    if (url) done(url);
                    else { try { Lampa.Noty.show(tr('andr_avatar_fail')); } catch (e) { } }
                });
            });
            input[0].click();
        },

        read: function (file, done) {
            if (file.type && !/^image\//.test(file.type)) return done('');
            var reader = new FileReader();
            reader.onerror = function () { done(''); };
            reader.onload = function () {
                var img = new Image();
                img.onerror = function () { done(''); };
                img.onload = function () {
                    try {
                        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
                        if (!w || !h) return done('');
                        var side = Math.min(w, h), n = Photo.SIZE;
                        var c = document.createElement('canvas');
                        c.width = n; c.height = n;
                        var ctx = c.getContext('2d');
                        ctx.fillStyle = '#16131f';
                        ctx.fillRect(0, 0, n, n);
                        ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, n, n);
                        done(c.toDataURL('image/jpeg', 0.86));
                    } catch (e) { done(''); }
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        }
    };

    /* =====================================================================
       Plugin manager — turn off / remove other plugins (e.g. a second interface)
       Uses Lampa.Plugins (the same list as Settings → Extensions); a script that is
       already running can't be unloaded, so changes apply after a restart.
       ===================================================================== */

    var PluginManager = {
        dirty: false,
        scanning: false,

        /** Names that usually mean "a whole other interface / theme". A hint, combined with the code check below. */
        IFACE: /interface|theme|themes|style|styles|design|skin|appearance|newui|new_ui|redesign|netflix|apple ?tv|appletv|flixio|likhtar|drxaos|cardify|prisma|vitrina|oblik|tema|\bui\b|_ui\b|-ui\b/i,

        /** Lampa parts a full interface restyles; a plugin that styles many of them is an interface. */
        CORE: ['card', 'full-start', 'full-start-new', 'head', 'menu', 'items-line', 'background', 'settings', 'selectbox',
            'navigation-bar', 'wrap', 'scroll', 'activity', 'full-descr', 'card__view', 'card__title', 'head__actions', 'menu__item',
            'items-cards', 'full-start__poster', 'full-start__background', 'card--wide', 'simple-button', 'full-person', 'player'],

        bare: function (url) { return String(url || '').replace(/^https?:/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase(); },

        list: function () {
            try { if (Lampa.Plugins && Lampa.Plugins.get) return Lampa.Plugins.get(); } catch (e) { }
            var raw = sget('plugins', '[]');
            return raw instanceof Array ? raw.map(function (p) { return typeof p === 'string' ? { url: p, status: 1 } : p; }) : [];
        },

        save: function (all) {
            PluginManager.dirty = true;
            try { if (Lampa.Plugins && Lampa.Plugins.save) return Lampa.Plugins.save(); } catch (e) { }
            sset('plugins', all);
        },

        remove: function (plug, all) {
            PluginManager.dirty = true;
            try { if (Lampa.Plugins && Lampa.Plugins.remove) return Lampa.Plugins.remove(plug); } catch (e) { }
            sset('plugins', all.filter(function (p) { return p !== plug; }));
        },

        isSelf: function (p) {
            var url = PluginManager.bare(p.url);
            if (SELF_SRC && url === PluginManager.bare(SELF_SRC)) return true;
            // Fallback when the script came from Lampa's cache (no src): the file or the plugin's own name.
            return /(^|\/)andrprod(\.min)?\.js$/.test(url) || /^andrprod$/i.test(String(p.name || ''));
        },

        name: function (p) {
            if (p.name) return String(p.name);
            var u = PluginManager.bare(p.url).replace(/^\/\//, '');
            var file = u.split('/').pop() || u;
            var host = u.split('/')[0];
            return file === host ? host : file + ' · ' + host;
        },

        failed: function (p) {
            try { return (Lampa.Plugins.errors() || []).indexOf(p.url) >= 0; } catch (e) { return false; }
        },

        /** Interface score of a plugin's source text: true when it restyles a large part of Lampa. */
        score: function (src) {
            src = String(src || '');
            var core = 0;
            PluginManager.CORE.forEach(function (c) {
                // the exact Lampa class, not .card-xxx of a plugin's own UI
                var re = new RegExp('(^|[\\s,>}"\'(])\\.' + c + '(?![a-z0-9_\\-])[^{};]{0,80}\\{[^}]{0,400}(background|color|border|display|font|padding|margin|width|height|transform|opacity|radius)', 'i');
                if (re.test(src)) core++;
            });
            var tpl = (src.match(/Template\.add\(\s*['"](full_start_new|full_start|card|card_episode|head|menu|items_line|settings|selectbox|player|card_collection)['"]/g) || []).length;
            // 1.1.4: replacing one of Lampa's own screen templates is enough to be an interface
            return core >= 9 || tpl >= 1;
        },

        /** 1.1.4: plugins that add their own rows / collections to the home screen. */
        rows: function (src) { return /ContentRows\.add\s*\(/.test(String(src || '')); },

        /** Names of collection / home-row plugins. */
        ROWS: /collection|podbor|подбор|добірк|selection|new_?released|novink|новинк|studio|streaming|стрімінг|стриминг|top_?bar|home_?rows|main_?rows|categor/i,

        /** The author's own plugins (Blue Button and the rest): never switched off. */
        own: function (p) { return /fikus-sup4ik/i.test(String(p.url || '')) || /blue.?button|синя кнопка|синяя кнопка/i.test(String(p.name || '')); },

        /** What the user said (marks), else the code check (cached a week), else the name. */
        marks: function () { return obj(sget('andrprod_pl_marks', '{}')); },
        mark: function (p, kind) {
            var m = PluginManager.marks();
            m[PluginManager.bare(p.url)] = kind;
            sset('andrprod_pl_marks', m);
        },
        kinds: function () { return obj(sget('andrprod_pl_kinds3', '{}')); },

        isIface: function (p) { return PluginManager.sure(p); },

        /** Downloads each plugin once a week and checks its code. done() when every one is checked. */
        scan: function (plugins, done) {
            var kinds = PluginManager.kinds();
            var week = 7 * 86400000;
            var todo = plugins.filter(function (p) {
                var k = kinds[PluginManager.bare(p.url)];
                return !PluginManager.isSelf(p) && !(k && k.t > Date.now() - week);
            });
            if (!todo.length) return done(false);
            var left = todo.length;
            todo.forEach(function (p) {
                var finish = function (src) {
                    if (src !== null) {
                        kinds = PluginManager.kinds();
                        kinds[PluginManager.bare(p.url)] = { ui: PluginManager.score(src), rows: PluginManager.rows(src), t: Date.now() };
                        sset('andrprod_pl_kinds3', kinds);
                    }
                    if (!--left) done(true);
                };
                $.ajax({ url: String(p.url), dataType: 'text', timeout: 10000, cache: true })
                    .done(function (src) { finish(src); })
                    .fail(function () { finish(null); });
            });
        },

        confirm: function (title, yes) {
            Lampa.Select.show({
                title: title,
                items: [{ title: tr('andr_yes'), yes: true }, { title: tr('andr_no') }],
                onSelect: function (a) { Lampa.Controller.toggle('content'); if (a.yes) yes(); },
                onBack: function () { Lampa.Controller.toggle('content'); }
            });
        },

        row: function (x, all, redraw, iface) {
            var self = PluginManager.isSelf(x);
            var tags = [];
            if (self) tags.push('<span class="andr-tag andr-tag--accent">' + esc(tr('andr_pl_self')) + '</span>');
            else if (iface) tags.push('<span class="andr-tag andr-tag--warn">' + esc(tr('andr_pl_iface')) + '</span>');
            if (!x.status) tags.push('<span class="andr-tag">' + esc(tr('andr_pl_disabled')) + '</span>');
            if (PluginManager.failed(x)) tags.push('<span class="andr-tag andr-tag--warn">' + esc(tr('andr_pl_failed')) + '</span>');

            var row = $('<div class="andr-pl__row' + (x.status ? '' : ' is-off') + '">' +
                '<div class="andr-pl__icon">' + I[iface || self ? 'layers' : 'puzzle'] + '</div>' +
                '<div class="andr-pl__info"><div class="andr-pl__name"></div><div class="andr-pl__url"></div><div class="andr-pl__tags">' + tags.join('') + '</div></div>' +
                '<div class="andr-pl__actions"></div></div>');
            row.find('.andr-pl__name').text(PluginManager.name(x));
            row.find('.andr-pl__url').text(String(x.url || ''));
            if (self) {
                row.find('.andr-pl__actions').append(btn(tr('andr_pl_uninstall'), 'trash', function () {
                    PluginManager.confirm(tr('andr_pl_uninstall_q'), function () { PluginManager.uninstall(x, all); });
                }));
                return row;
            }

            var actions = row.find('.andr-pl__actions');
            actions.append(btn(tr(x.status ? 'andr_pl_off' : 'andr_pl_on'), x.status ? 'power' : 'check', function () {
                x.status = x.status ? 0 : 1;
                // the user turned it back on: auto mode leaves it alone from now on
                PluginManager.keep(x, !!x.status);
                PluginManager.save(all);
                redraw();
            }, iface && x.status));
            actions.append(btn(tr(iface ? 'andr_pl_not_iface' : 'andr_pl_is_iface'), iface ? 'puzzle' : 'layers', function () {
                PluginManager.mark(x, iface ? 'other' : 'ui');
                redraw();
            }));
            actions.append(btn(tr('andr_pl_remove'), 'trash', function () {
                PluginManager.confirm(tr('andr_pl_confirm_rm') + ' ' + PluginManager.name(x), function () {
                    PluginManager.remove(x, all);
                    redraw();
                });
            }));
            return row;
        },

        draw: function (main, page) {
            var redraw = function () {
                if (!main.closest('body').length) return;
                main.empty();
                PluginManager.draw(main, page);
                page.refresh(main.find('.selector')[0]);
            };
            var all = PluginManager.list();
            var selfFound = all.some(PluginManager.isSelf);
            var others = all.filter(function (p) { return !PluginManager.isSelf(p); });
            var ifaces = others.filter(PluginManager.isIface);
            var rest = others.filter(function (p) { return !PluginManager.isIface(p); });

            if (!PluginManager.scanning && !PluginManager.scanned) {
                PluginManager.scanning = true;
                PluginManager.scan(others, function (changed) {
                    PluginManager.scanning = false;
                    PluginManager.scanned = true;
                    if (changed) redraw();
                });
            }

            /* --- Interfaces --- */
            var p = panel(tr('andr_pl_ifaces'), tr('andr_pl_ifaces_text'));
            if (PluginManager.dirty) p.append('<div class="andr-panel__text andr-pl__notice">' + esc(tr('andr_pl_restart_need')) + '</div>');
            var on = ifaces.filter(function (x) { return x.status; });
            var b = $('<div class="andr-buttons"></div>');
            // 1.1.2: only the interfaces listed above, only after a yes, nothing automatic
            if (on.length) b.append(btn(tr('andr_pl_off_iface') + ' (' + on.length + ')', 'power', function () {
                PluginManager.confirm(tr('andr_pl_off_iface') + ': ' + on.map(PluginManager.name).slice(0, 4).join(', ') + '?', function () {
                    on.forEach(function (x) { x.status = 0; });
                    PluginManager.save(all);
                    redraw();
                });
            }, true));
            if (PluginManager.dirty) b.append(btn(tr('andr_pl_restart'), 'reset', function () { window.location.reload(); }, !on.length));
            b.append(btn(tr(PluginManager.auto() ? 'andr_pl_auto_on' : 'andr_pl_auto_off'), PluginManager.auto() ? 'check' : 'power', function () {
                sset('andrprod_pl_auto', !PluginManager.auto());
                redraw();
            }));
            if (b.children().length) p.append(b);
            main.append(p);

            var box = $('<div class="andr-pl"></div>');
            all.filter(PluginManager.isSelf).forEach(function (x) { box.append(PluginManager.row(x, all, redraw, true)); });
            ifaces.forEach(function (x) { box.append(PluginManager.row(x, all, redraw, true)); });
            if (!ifaces.length) box.append('<div class="andr-empty">' + esc(tr(PluginManager.scanning ? 'andr_pl_scanning' : 'andr_pl_no_ifaces')) + '</div>');
            main.append(box);

            /* --- Everything else --- */
            var p2 = panel(tr('andr_pl_others'), selfFound || !others.length ? '' : tr('andr_pl_noself'));
            var b2 = $('<div class="andr-buttons"></div>');
            // 1.1.2: no bulk "turn off / delete the others" any more: those are the user's own feature plugins
            if (rest.some(function (x) { return !x.status; })) b2.append(btn(tr('andr_pl_on_all'), 'check', function () {
                rest.forEach(function (x) { x.status = 1; });
                PluginManager.save(all);
                redraw();
            }));
            if (b2.children().length) p2.append(b2);
            main.append(p2);

            var box2 = $('<div class="andr-pl"></div>');
            rest.forEach(function (x) { box2.append(PluginManager.row(x, all, redraw, false)); });
            if (!rest.length) box2.append('<div class="andr-empty">' + esc(tr('andr_pl_none')) + '</div>');
            main.append(box2);

            var acc = sget('account_plugins', '[]');
            acc = acc instanceof Array ? acc.filter(function (x) { return x && x.url; }) : [];
            if (acc.length) {
                var ap = panel(tr('andr_pl_account'), tr('andr_pl_account_text'));
                var ab = $('<div class="andr-pl"></div>');
                acc.forEach(function (x) {
                    var iface = PluginManager.isIface(x);
                    var row = $('<div class="andr-pl__row' + (x.status ? '' : ' is-off') + '"><div class="andr-pl__icon">' + I[iface ? 'layers' : 'puzzle'] + '</div><div class="andr-pl__info"><div class="andr-pl__name"></div><div class="andr-pl__url"></div>' + (iface ? '<div class="andr-pl__tags"><span class="andr-tag andr-tag--warn">' + esc(tr('andr_pl_iface')) + '</span></div>' : '') + '</div></div>');
                    row.find('.andr-pl__name').text(x.name || PluginManager.name(x));
                    row.find('.andr-pl__url').text(String(x.url));
                    ab.append(row);
                });
                ap.append(ab);
                ap.append($('<div class="andr-buttons"></div>').append(btn(tr('andr_pl_open_ext'), 'puzzle', function () { openSettings('plugins'); })));
                main.append(ap);
            }
        },

        /** Auto switch-off of OTHER INTERFACES (1.1.3): on by default; feature plugins are never touched. */
        auto: function () { var v = sget('andrprod_pl_auto', true); return v !== false && v !== 'false'; },

        /**
         * To be switched off (1.1.4): the user's mark wins; the author's own plugins never;
         * otherwise any interface or collection plugin, by its code or by its name.
         */
        sure: function (p) {
            if (PluginManager.isSelf(p)) return false;
            var key = PluginManager.bare(p.url), m = PluginManager.marks()[key], k = PluginManager.kinds()[key];
            if (m) return m === 'ui';
            if (PluginManager.own(p)) return false;
            if (k && (k.ui || k.rows)) return true;
            var id = String(p.url || '') + ' ' + String(p.name || '');
            return PluginManager.IFACE.test(id) || PluginManager.ROWS.test(id);
        },

        autoList: function () { var l = sget('andrprod_pl_autooff', '[]'); return l instanceof Array ? l : []; },
        keepList: function () { var l = sget('andrprod_pl_keep', '[]'); return l instanceof Array ? l : []; },

        keep: function (p, on) {
            var key = PluginManager.bare(p.url);
            var keepL = PluginManager.keepList().filter(function (k) { return k !== key; });
            if (on && PluginManager.isIface(p)) keepL.push(key);
            sset('andrprod_pl_keep', keepL);
            sset('andrprod_pl_autooff', PluginManager.autoList().filter(function (k) { return k !== key; }));
        },

        /** Removes ANDRPROD and turns back on the interfaces it switched off, then restarts Lampa. */
        uninstall: function (self, all) {
            var off = PluginManager.autoList();
            all.forEach(function (p) { if (off.indexOf(PluginManager.bare(p.url)) >= 0) p.status = 1; });
            sset('andrprod_pl_autooff', []);
            PluginManager.save(all);
            PluginManager.remove(self, all);
            setTimeout(function () { window.location.reload(); }, 600);
        },

        /**
         * On start (1.1.3): turns back on what older versions wrongly switched off (feature plugins),
         * then switches off other interfaces that are on (only «sure» ones, remembered, reversible).
         */
        /** The pre-1.1 address ".../AURORA-CINEMA.io/interfays" (no .js, v1.0.5) is removed from the list. */
        legacy: function () {
            var all = PluginManager.list(), gone = 0;
            all.slice().forEach(function (p) {
                var url = PluginManager.bare(p && p.url);
                if (!/aurora-cinema\.io/.test(url) || !/\/interfays$/.test(url)) return;
                if (SELF_SRC && url === PluginManager.bare(SELF_SRC)) return;
                PluginManager.remove(p, PluginManager.list());
                gone++;
            });
            if (gone) PluginManager.save(PluginManager.list());
            return gone;
        },

        warn: function () {
            try { PluginManager.legacy(); } catch (e) { }
            setTimeout(function () {
                var all = PluginManager.list();
                var others = all.filter(function (p) { return !PluginManager.isSelf(p); });
                if (!others.length) return;
                PluginManager.scan(others, function () {
                    var keepL = PluginManager.keepList();
                    var off = PluginManager.autoList();
                    var back = [], down = [];
                    others.forEach(function (p) {
                        var key = PluginManager.bare(p.url);
                        var i = off.indexOf(key);
                        if (i >= 0 && !PluginManager.sure(p)) {
                            off.splice(i, 1);
                            if (!p.status) { p.status = 1; back.push(p); }
                        }
                        else if (p.status && PluginManager.auto() && keepL.indexOf(key) < 0 && PluginManager.sure(p)) {
                            p.status = 0;
                            if (off.indexOf(key) < 0) off.push(key);
                            down.push(p);
                        }
                    });
                    sset('andrprod_pl_autooff', off);
                    if (back.length || down.length) {
                        PluginManager.save(all);
                        var t = [];
                        if (down.length) t.push(tr('andr_pl_auto_done') + ': ' + down.map(PluginManager.name).slice(0, 3).join(', '));
                        if (back.length) t.push(tr('andr_pl_restored') + ': ' + back.map(PluginManager.name).slice(0, 3).join(', '));
                        try {
                            Lampa.Select.show({
                                title: t.join('. '),
                                items: [{ title: tr('andr_pl_restart'), yes: true }, { title: tr('andr_pl_later') }],
                                onSelect: function (a) { if (a.yes) window.location.reload(); else Lampa.Controller.toggle('content'); },
                                onBack: function () { Lampa.Controller.toggle('content'); }
                            });
                        } catch (e) { }
                        return;
                    }
                    if (PluginManager.auto()) return;
                    var ui = others.filter(function (p) { return p.status && keepL.indexOf(PluginManager.bare(p.url)) < 0 && PluginManager.sure(p); });
                    var day = new Date().toISOString().slice(0, 10);
                    if (!ui.length || sget('andrprod_pl_warned', '') === day) return;
                    sset('andrprod_pl_warned', day);
                    try {
                        Lampa.Noty.show(tr('andr_pl_warn') + ': ' + ui.map(PluginManager.name).slice(0, 3).join(', ') + '. ' + tr('andr_pl_warn_where'), { time: 9000 });
                    } catch (e) { }
                });
            }, 8000);
        }
    };

    /* =====================================================================
       Customization (applied instantly, saved per profile)
       ===================================================================== */

    var Customize = {
        tab: 'look',

        TABS: [
            { id: 'look', icon: 'brush', title: 'andr_cz_look' },
            { id: 'cards', icon: 'cards', title: 'andr_cz_cards' },
            { id: 'head', icon: 'layout', title: 'andr_cz_head' },
            { id: 'motion', icon: 'motion', title: 'andr_cz_speed' },
            { id: 'icons', icon: 'clapper', title: 'andr_cz_icons' },
            { id: 'services', icon: 'tvon', title: 'andr_cz_services' },
            { id: 'menu', icon: 'list', title: 'andr_cz_menu' },
            { id: 'full', icon: 'film', title: 'andr_cz_full' },
            { id: 'creator', icon: 'eyeoff', title: 'andr_cz_creator' },
            { id: 'reset', icon: 'reset', title: 'andr_cz_reset' }
        ],

        draw: function (main, page) {
            var c = Cfg.get();
            var tab = Customize.tab;
            var wrap = $('<div class="andr-cz"><div class="andr-cz__menu"></div><div class="andr-cz__body"></div></div>');
            var menu = wrap.find('.andr-cz__menu');
            var body = wrap.find('.andr-cz__body');
            main.append(wrap);

            var redraw = function (focusBody) {
                main.empty();
                Customize.draw(main, page);
                var f = focusBody ? main.find('.andr-cz__body .selector')[0] : main.find('.andr-cz__tab.active')[0];
                page.refresh(f);
            };

            Customize.TABS.forEach(function (t) {
                var el = $('<div class="andr-cz__tab selector' + (t.id === tab ? ' active' : '') + '">' + (I[t.icon] || G[t.icon]) + '<span>' + esc(tr(t.title)) + '</span>' + (t.id === 'creator' && c.safe ? '<span class="andr-cz__dot"></span>' : '') + '</div>');
                onEnter(el, function () {
                    if (Customize.tab === t.id) return;
                    Customize.tab = t.id;
                    redraw(false);
                });
                menu.append(el);
            });

            var p = panel(tr(Customize.TABS.filter(function (t) { return t.id === tab; })[0].title));
            body.append(p);

            var row = function (name, hint) {
                var r = $('<div class="andr-opt"><div class="andr-opt__name"></div><div class="andr-opt__values"></div></div>');
                r.find('.andr-opt__name').text(tr(name));
                if (hint) r.find('.andr-opt__name').append($('<div class="andr-opt__hint"></div>').text(tr(hint)));
                p.append(r);
                return r;
            };

            var choice = function (name, key, options, hint, after) {
                var r = row(name, hint);
                options.forEach(function (o) {
                    var b = $('<div class="andr-btn selector' + (c[key] === o.value ? ' is-active' : '') + '">' + (o.swatch ? '<span class="andr-swatch" style="background:' + o.swatch + '"></span>' : '') + '<span>' + esc(tr(o.title)) + '</span></div>');
                    onEnter(b, function () {
                        if (o.before) return o.before(function () { Cfg.set(key, o.value); redraw(true); });
                        Cfg.set(key, o.value);
                        c[key] = o.value;
                        if (key === 'layout') Layout.changed = true;
                        r.find('.andr-btn').removeClass('is-active');
                        b.addClass('is-active');
                        if (after) after(o.value);
                    });
                    r.find('.andr-opt__values').append(b);
                });
            };

            var toggle = function (name, key, hint, after) {
                choice(name, key, [
                    { value: true, title: 'andr_on' },
                    { value: false, title: 'andr_off' }
                ], hint, after);
            };

            var range = function (name, key, min, max, step, unit) {
                var r = row(name);
                var val = $('<div class="andr-opt__value"></div>');
                var paint = function () { val.text(Cfg.get()[key] + (unit || '')); };
                var change = function (d) {
                    var v = Math.min(max, Math.max(min, Cfg.get()[key] + d));
                    Cfg.set(key, v);
                    paint();
                };
                r.find('.andr-opt__values').append(
                    onEnter($('<div class="andr-btn andr-btn--icon selector">' + I.left + '</div>'), function () { change(-step); }),
                    val,
                    onEnter($('<div class="andr-btn andr-btn--icon selector">' + I.right + '</div>'), function () { change(step); })
                );
                paint();
            };

            if (tab === 'look') {
                choice('andr_theme', 'theme', [
                    { value: 'dark', title: 'andr_theme_dark' },
                    { value: 'light', title: 'andr_theme_light' },
                    { value: 'system', title: 'andr_theme_system' }
                ]);

                var colors = ['violet', 'blue', 'cyan', 'green', 'orange', 'pink'].map(function (k) {
                    return { value: k, title: 'andr_c_' + k, swatch: ACCENTS[k][0] };
                });
                colors.push({
                    value: 'custom', title: 'andr_c_custom', swatch: c.custom_color,
                    before: function (apply) {
                        Lampa.Input.edit({ title: tr('andr_c_custom') + ' (#RRGGBB)', value: c.custom_color, free: true, nosave: true }, function (v) {
                            v = String(v || '').trim();
                            if (v && v.charAt(0) !== '#') v = '#' + v;
                            if (hexRgb(v)) Cfg.set('custom_color', v);
                            Lampa.Controller.toggle('content');
                            apply();
                        });
                    }
                });
                choice('andr_palette', 'accent', colors);

                choice('andr_background', 'bg', [
                    { value: 'default', title: 'andr_bg_default' },
                    { value: 'space', title: 'andr_bg_space' },
                    { value: 'mountains', title: 'andr_bg_mountains' },
                    { value: 'cinema', title: 'andr_bg_cinema' },
                    { value: 'abstract', title: 'andr_bg_abstract' },
                    {
                        value: 'custom', title: 'andr_bg_custom',
                        before: function (apply) {
                            Lampa.Input.edit({ title: tr('andr_bg_custom') + ' (URL)', value: c.bg_image, free: true, nosave: true }, function (v) {
                                Cfg.set('bg_image', String(v || '').trim());
                                Lampa.Controller.toggle('content');
                                apply();
                            });
                        }
                    }
                ]);

                choice('andr_accent_mode', 'accent_solid', [
                    { value: false, title: 'andr_accent_grad' },
                    { value: true, title: 'andr_accent_solid' }
                ]);
                range('andr_bg_dim', 'bg_dim', 0, 80, 10, '%');
                range('andr_radius', 'radius', 0, 30, 2, '');
                range('andr_glow', 'glow', 0, 100, 10, '%');
                range('andr_panel', 'panel', 20, 100, 10, '%');
                toggle('andr_glass', 'glass', 'andr_glass_text');
            }
            else if (tab === 'cards') {
                choice('andr_hero_size', 'hero_size', [
                    { value: 'big', title: 'andr_hero_big' },
                    { value: 'medium', title: 'andr_hero_medium' },
                    { value: 'small', title: 'andr_hero_small' },
                    { value: 'mini', title: 'andr_hero_mini' }
                ], 'andr_hero_size_text', function () { Theme.apply(); });
                choice('andr_hero_shape', 'hero_shape', [
                    { value: 'full', title: 'andr_hero_full' },
                    { value: 'card', title: 'andr_hero_card' }
                ], null, function () { Theme.apply(); });
                choice('andr_layout', 'layout', [
                    { value: 'wide', title: 'andr_layout_wide' },
                    { value: 'poster', title: 'andr_layout_poster' }
                ]);
                choice('andr_wide_size', 'wide_size', [
                    { value: 'big', title: 'andr_wide_big' },
                    { value: 'normal', title: 'andr_wide_normal' },
                    { value: 'small', title: 'andr_wide_small' },
                    { value: 'mini', title: 'andr_wide_mini' }
                ], 'andr_wide_size_text', function () { Theme.apply(); });
                choice('andr_cards', 'cards', [
                    { value: 'modern', title: 'andr_cards_modern' },
                    { value: 'minimal', title: 'andr_cards_minimal' },
                    { value: 'classic', title: 'andr_cards_classic' }
                ]);
                range('andr_poster', 'poster', 70, 140, 10, '%');
                choice('andr_density', 'density', [
                    { value: 'compact', title: 'andr_density_compact' },
                    { value: 'normal', title: 'andr_density_normal' },
                    { value: 'comfortable', title: 'andr_density_comfortable' }
                ]);
                range('andr_title_size', 'title_size', 70, 150, 10, '%');
                toggle('andr_focus_zoom', 'focus_zoom');
                toggle('andr_card_titles', 'card_titles');
                toggle('andr_badges', 'badges');
            }
            else if (tab === 'head') {
                choice('andr_head_style', 'head_style', [
                    { value: 'glass', title: 'andr_head_glass' },
                    { value: 'solid', title: 'andr_head_solid' },
                    { value: 'clear', title: 'andr_head_clear' }
                ]);
                choice('andr_nav_pos', 'nav_pos', [
                    { value: 'top', title: 'andr_nav_top' },
                    { value: 'bottom', title: 'andr_nav_bottom' },
                    { value: 'side', title: 'andr_nav_side' }
                ], 'andr_nav_pos_text');
                choice('andr_nav_style', 'nav_style', [
                    { value: 'pill', title: 'andr_navs_pill' },
                    { value: 'line', title: 'andr_navs_line' },
                    { value: 'icons', title: 'andr_navs_icons' },
                    { value: 'text', title: 'andr_navs_text' }
                ]);
                choice('andr_nav_size', 'nav_size', [
                    { value: 'small', title: 'andr_size_s' },
                    { value: 'normal', title: 'andr_size_m' },
                    { value: 'large', title: 'andr_size_l' }
                ]);
                choice('andr_nav_align', 'nav_align', [
                    { value: 'left', title: 'andr_align_left' },
                    { value: 'center', title: 'andr_align_center' }
                ]);
                choice('andr_logo_style', 'logo_style', [
                    { value: 'full', title: 'andr_logo_full' },
                    { value: 'icon', title: 'andr_logo_icon' },
                    { value: 'text', title: 'andr_logo_text' }
                ]);
                toggle('andr_clock', 'clock');

                // top menu items: on = shown
                var nav = row('andr_nav_items');
                nav.addClass('andr-opt--nav');
                var hidden = Head.hidden();
                Head.items().forEach(function (n) {
                    if (n.id === 'main') return;
                    var b = $('<div class="andr-btn selector' + (hidden.indexOf(n.id) < 0 ? ' is-active' : '') + '"><span class="andr-btn__check">' + I.check + '</span><span>' + esc(n.title) + '</span></div>');
                    onEnter(b, function () {
                        var hide = b.hasClass('is-active');
                        b.toggleClass('is-active', !hide);
                        Head.setHidden(n.id, hide);
                    });
                    nav.find('.andr-opt__values').append(b);
                });
            }
            else if (tab === 'motion') {
                var lr = row('andr_perf', 'andr_perf_text');
                lr.find('.andr-opt__name').append($('<div class="andr-opt__hint andr-opt__device"></div>').text(tr('andr_perf_device') + ': ' + Perf.label() + ' → ' + tr('andr_perf_' + Perf.level())));
                Perf.MODES.forEach(function (v) {
                    var lb = $('<div class="andr-btn selector' + (Perf.mode() === v ? ' is-active' : '') + '"><span>' + esc(tr('andr_perf_' + v)) + '</span></div>');
                    onEnter(lb, function () { Perf.set(v); Theme.apply(); redraw(true); });
                    lr.find('.andr-opt__values').append(lb);
                });
                toggle('andr_anim', 'anim');
                range('andr_anim_speed', 'anim_speed', 50, 200, 25, '%');
            }
            else if (tab === 'icons') {
                choice('andr_nav_icons', 'nav_icons', [
                    { value: 'cinema', title: 'andr_navi_cinema' },
                    { value: 'app', title: 'andr_navi_app' },
                    { value: 'classic', title: 'andr_navi_classic' },
                    { value: 'none', title: 'andr_navi_none' }
                ], 'andr_nav_icons_text', function () { Head.renderNav(); });

                choice('andr_launcher', 'launcher', [
                    { value: 'wide', title: 'andr_launch_wide' },
                    { value: 'small', title: 'andr_launch_small' },
                    { value: 'off', title: 'andr_off' }
                ], 'andr_launcher_text', function () { Layout.changed = true; });

                // boot animation: saved per device, replaces Lampa's loading screen
                var br = row('andr_boot', 'andr_boot_text');
                Boot.STYLES.forEach(function (st) {
                    var bb = $('<div class="andr-btn selector' + (Boot.style() === st ? ' is-active' : '') + '"><span></span></div>');
                    bb.find('span').text(tr('andr_boot_' + st));
                    onEnter(bb, function () {
                        sset('andrprod_boot', st);
                        br.find('.andr-btn').removeClass('is-active');
                        bb.addClass('is-active');
                        if (st !== 'stock') Boot.preview(st);
                    });
                    br.find('.andr-opt__values').append(bb);
                });
                var pb = $('<div class="andr-buttons"></div>');
                pb.append(btn(tr('andr_boot_preview'), 'play', function () { Boot.preview(Boot.style() === 'stock' ? 'pulse' : Boot.style()); }));
                p.append(pb);
            }
            else if (tab === 'services') {
                var back = function () { Lampa.Controller.toggle('content'); };
                var ask = function (title, value, done) {
                    Lampa.Input.edit({ title: title, value: value || '', free: true, nosave: true }, function (v) {
                        back();
                        done(String(v == null ? '' : v).trim());
                    });
                };
                p.append($('<div class="andr-panel__text"></div>').text(tr('andr_mine_svc_text')));
                TILE_ROWS.forEach(function (g) {
                    var all = Mine.items(g, true);
                    if (!all.length && g.key === 'mine') return;
                    var gr = row(g.title);
                    gr.addClass('andr-opt--nav');
                    var on = Mine.groupOn(g.key);
                    var gb = $('<div class="andr-btn selector' + (on ? ' is-active' : '') + '"><span class="andr-btn__check">' + I.check + '</span><span></span></div>');
                    gb.find('span').last().text(tr('andr_mine_row'));
                    onEnter(gb, function () {
                        Mine.edit(function (d) { if (on) d.groups[g.key] = true; else delete d.groups[g.key]; });
                        Layout.changed = true;
                        redraw(true);
                    });
                    gr.find('.andr-opt__values').append(gb);
                    all.forEach(function (t) {
                        var sb = $('<div class="andr-btn selector' + (t.hidden ? '' : ' is-active') + '"><span class="andr-btn__check">' + I.check + '</span><span></span></div>');
                        sb.find('span').last().text(t.label || t.name);
                        onEnter(sb, function () {
                            var names = all.map(function (x) { return x.name; });
                            var own = Mine.get().custom.some(function (c) { return c.name === t.name; });
                            var items = [
                                { title: tr(t.hidden ? 'andr_mine_show' : 'andr_mine_hide'), a: 'hide' },
                                { title: tr('andr_mine_left'), a: 'left' },
                                { title: tr('andr_mine_right'), a: 'right' },
                                { title: tr('andr_mine_rename'), a: 'title' },
                                { title: tr('andr_mine_logo'), a: 'logo' },
                                { title: tr('andr_mine_color'), a: 'color' },
                                { title: tr('andr_mine_reset'), a: 'reset' }
                            ];
                            if (own) items.push({ title: tr('andr_mine_delete'), a: 'delete' });
                            Lampa.Select.show({
                                title: t.label || t.name,
                                items: items,
                                onBack: back,
                                onSelect: function (it) {
                                    var set = function (k, v) {
                                        Mine.edit(function (d) {
                                            var o = d.svc[t.name] || {};
                                            if (v === '' || v === false) delete o[k]; else o[k] = v;
                                            d.svc[t.name] = o;
                                        });
                                        Layout.changed = true;
                                        redraw(true);
                                    };
                                    if (it.a === 'hide') { back(); set('hide', !t.hidden); }
                                    else if (it.a === 'left' || it.a === 'right') {
                                        back();
                                        Mine.edit(function (d) { d.order[g.key] = Mine.move(names, t.name, it.a === 'left' ? -1 : 1); });
                                        Layout.changed = true;
                                        redraw(true);
                                    }
                                    else if (it.a === 'title') ask(tr('andr_mine_rename'), t.label || t.name, function (v) { set('title', v === t.name ? '' : v); });
                                    else if (it.a === 'logo') ask(tr('andr_mine_logo') + ' (URL PNG / SVG)', (Mine.get().svc[t.name] || {}).logo, function (v) { set('logo', v); });
                                    else if (it.a === 'color') ask(tr('andr_mine_color') + ' (#RRGGBB)', t.color, function (v) {
                                        if (v && v.charAt(0) !== '#') v = '#' + v;
                                        set('color', hexRgb(v) ? v : '');
                                    });
                                    else if (it.a === 'reset') { back(); Mine.edit(function (d) { delete d.svc[t.name]; }); Layout.changed = true; redraw(true); }
                                    else if (it.a === 'delete') {
                                        back();
                                        Mine.edit(function (d) {
                                            d.custom = d.custom.filter(function (c) { return c.name !== t.name; });
                                            delete d.svc[t.name];
                                        });
                                        Layout.changed = true;
                                        redraw(true);
                                    }
                                }
                            });
                        });
                        gr.find('.andr-opt__values').append(sb);
                    });
                });
                var sbtn = $('<div class="andr-buttons"></div>');
                sbtn.append(btn(tr('andr_mine_add'), 'plus', function () {
                    ask(tr('andr_mine_add_name'), '', function (name) {
                        if (!name) return;
                        ask(tr('andr_mine_add_net'), '', function (net) {
                            ask(tr('andr_mine_logo') + ' (URL PNG / SVG)', '', function (logo) {
                                net = String(net).replace(/[^0-9|]/g, '');
                                Mine.edit(function (d) {
                                    d.custom = d.custom.filter(function (c) { return c.name !== name; });
                                    d.custom.push({ name: name, net: net, img: logo || '', group: 'mine' });
                                });
                                Layout.changed = true;
                                redraw(true);
                            });
                        });
                    });
                }));
                sbtn.append(btn(tr('andr_mine_reset_all'), 'reset', function () {
                    Mine.edit(function (d) { d.svc = {}; d.groups = {}; d.order = {}; d.custom = []; });
                    Layout.changed = true;
                    redraw(true);
                }));
                p.append(sbtn);
            }
            else if (tab === 'menu') {
                var mback = function () { Lampa.Controller.toggle('content'); };
                var mask = function (title, value, done) {
                    Lampa.Input.edit({ title: title, value: value || '', free: true, nosave: true }, function (v) {
                        mback();
                        done(String(v == null ? '' : v).trim());
                    });
                };
                var md = Mine.get();

                // the logo in the header
                var lr2 = row('andr_mine_logo_row');
                var logoBtn = function (title, fn) {
                    var b = $('<div class="andr-btn selector"><span></span></div>');
                    b.find('span').text(title);
                    onEnter(b, fn);
                    lr2.find('.andr-opt__values').append(b);
                    return b;
                };
                logoBtn(tr('andr_mine_logo_text') + ': ' + (md.logo.text || 'ANDRPROD'), function () {
                    mask(tr('andr_mine_logo_text'), md.logo.text || 'ANDRPROD', function (v) {
                        Mine.edit(function (d) { if (v && v !== 'ANDRPROD') d.logo.text = v.slice(0, 24); else delete d.logo.text; });
                        Head.updateLogo();
                        redraw(true);
                    });
                });
                logoBtn(tr('andr_mine_logo_img') + (md.logo.img ? ' ✓' : ''), function () {
                    mask(tr('andr_mine_logo_img') + ' (URL PNG / SVG)', md.logo.img, function (v) {
                        Mine.edit(function (d) { if (v) d.logo.img = v; else delete d.logo.img; });
                        Head.updateLogo();
                        redraw(true);
                    });
                });
                var vb = logoBtn(tr('andr_mine_logo_ver'), function () {
                    Mine.edit(function (d) { if (d.logo.nover) delete d.logo.nover; else d.logo.nover = true; });
                    Head.updateLogo();
                    redraw(true);
                });
                if (!md.logo.nover) vb.addClass('is-active');

                // menu items: rename, icon, order
                var items = Head.items().filter(function (n) { return n.id !== 'main'; });
                var ids = items.map(function (n) { return n.id; });
                var mr = row('andr_mine_menu_row', 'andr_mine_menu_text');
                mr.addClass('andr-opt--nav');
                items.forEach(function (n) {
                    var b = $('<div class="andr-btn selector' + (Customize.pick === n.id ? ' is-active' : '') + '"><span class="andr-mine-ico">' + n.icon + '</span><span></span></div>');
                    b.find('span').last().text(n.title);
                    onEnter(b, function () {
                        Lampa.Select.show({
                            title: n.title,
                            items: [
                                { title: tr('andr_mine_rename'), a: 'title' },
                                { title: tr('andr_mine_icon'), a: 'icon' },
                                { title: tr('andr_mine_left'), a: 'left' },
                                { title: tr('andr_mine_right'), a: 'right' },
                                { title: tr('andr_mine_reset'), a: 'reset' }
                            ],
                            onBack: mback,
                            onSelect: function (it) {
                                var done = function () { Head.renderNav(); Layout.changed = true; redraw(true); };
                                if (it.a === 'title') mask(tr('andr_mine_rename'), n.title, function (v) {
                                    Mine.edit(function (d) { var o = d.nav[n.id] || {}; if (v) o.title = v; else delete o.title; d.nav[n.id] = o; });
                                    done();
                                });
                                else if (it.a === 'icon') { mback(); Customize.pick = n.id; redraw(true); }
                                else if (it.a === 'left' || it.a === 'right') {
                                    mback();
                                    Mine.edit(function (d) { d.navOrder = Mine.move(ids, n.id, it.a === 'left' ? -1 : 1); });
                                    done();
                                }
                                else if (it.a === 'reset') { mback(); Mine.edit(function (d) { delete d.nav[n.id]; }); done(); }
                            }
                        });
                    });
                    mr.find('.andr-opt__values').append(b);
                });

                // icon picker for the chosen item
                var picked = items.filter(function (n) { return n.id === Customize.pick; })[0];
                if (picked) {
                    var ir = row(tr('andr_mine_icon') + ': ' + picked.title);
                    ir.addClass('andr-opt--nav');
                    Object.keys(G).forEach(function (gk) {
                        var gb2 = $('<div class="andr-btn andr-btn--icon selector andr-mine-glyph">' + G[gk] + '</div>');
                        onEnter(gb2, function () {
                            Mine.edit(function (d) { var o = d.nav[picked.id] || {}; o.icon = gk; d.nav[picked.id] = o; });
                            Customize.pick = '';
                            Head.renderNav();
                            Layout.changed = true;
                            redraw(true);
                        });
                        ir.find('.andr-opt__values').append(gb2);
                    });
                }

                // quick access tiles on the home screen: on = shown
                var all2 = Launcher.items(true);
                var lids = all2.map(function (n) { return n.id; });
                var qr = row('andr_mine_quick', 'andr_mine_quick_text');
                qr.addClass('andr-opt--nav');
                all2.forEach(function (n) {
                    var shown = md.launchHidden.indexOf(n.id) < 0;
                    var b = $('<div class="andr-btn selector' + (shown ? ' is-active' : '') + '"><span class="andr-btn__check">' + I.check + '</span><span></span></div>');
                    b.find('span').last().text(n.title);
                    onEnter(b, function () {
                        Lampa.Select.show({
                            title: n.title,
                            items: [
                                { title: tr(shown ? 'andr_mine_hide' : 'andr_mine_show'), a: 'hide' },
                                { title: tr('andr_mine_left'), a: 'left' },
                                { title: tr('andr_mine_right'), a: 'right' }
                            ],
                            onBack: mback,
                            onSelect: function (it) {
                                mback();
                                Mine.edit(function (d) {
                                    if (it.a === 'hide') {
                                        d.launchHidden = d.launchHidden.filter(function (x) { return x !== n.id; });
                                        if (shown) d.launchHidden.push(n.id);
                                    } else d.launchOrder = Mine.move(lids, n.id, it.a === 'left' ? -1 : 1);
                                });
                                Layout.changed = true;
                                redraw(true);
                            }
                        });
                    });
                    qr.find('.andr-opt__values').append(b);
                });

                var mb = $('<div class="andr-buttons"></div>');
                mb.append(btn(tr('andr_mine_reset_all'), 'reset', function () {
                    Mine.edit(function (d) { d.nav = {}; d.navOrder = []; d.logo = {}; d.launchHidden = []; d.launchOrder = []; });
                    Customize.pick = '';
                    Head.renderNav();
                    Head.updateLogo();
                    Layout.changed = true;
                    redraw(true);
                }));
                p.append(mb);
            }
            else if (tab === 'full') {
                toggle('andr_trailer', 'trailer', 'andr_trailer_text', function (on) { if (!on) Trailer.stop(); });
                toggle('andr_trailer_sound', 'trailer_sound', 'andr_trailer_sound_text');
                toggle('andr_card_trailer', 'card_trailer', 'andr_card_trailer_text', function (on) { if (!on) Preview.stop(); });
                toggle('andr_card_trailer_sound', 'card_trailer_sound', 'andr_card_trailer_sound_text', function () { Preview.stop(); });
                range('andr_trailer_delay', 'trailer_delay', 0, 10, 1, ' s');
                range('andr_trailer_idle', 'trailer_idle', 0, 30, 2, ' s');
                choice('andr_btn_size', 'btn_size', [
                    { value: 'small', title: 'andr_size_s' },
                    { value: 'normal', title: 'andr_size_m' },
                    { value: 'large', title: 'andr_size_l' }
                ], 'andr_btn_size_text');
                toggle('andr_full_logo', 'full_logo');
                toggle('andr_full_descr', 'full_descr');
            }
            else if (tab === 'creator') {
                p.append($('<div class="andr-panel__text"></div>').text(tr('andr_safe_text')));
                toggle('andr_safe', 'safe', null, function () { redraw(true); });
                if (c.safe) {
                    toggle('andr_safe_titles', 'safe_titles');
                    toggle('andr_safe_posters', 'safe_posters');
                    toggle('andr_safe_backdrops', 'safe_backdrops');
                    toggle('andr_safe_text_opt', 'safe_text');
                    toggle('andr_safe_people', 'safe_people');
                    toggle('andr_safe_personal', 'safe_personal');
                    toggle('andr_safe_focus', 'safe_focus');
                    choice('andr_safe_strength', 'safe_strength', [
                        { value: 'light', title: 'andr_safe_light' },
                        { value: 'strong', title: 'andr_safe_strong' }
                    ]);
                    p.append($('<div class="andr-panel__text andr-cz__note"></div>').text(tr('andr_safe_note')));
                }
            }
            else if (tab === 'reset') {
                var b = $('<div class="andr-buttons"></div>');
                b.append(btn(tr('andr_reset_style'), 'reset', function () {
                    Cfg.reset();
                    Lampa.Noty.show(tr('andr_reset_done'));
                    Customize.tab = 'look';
                    redraw(false);
                }));
                p.append(b);
            }
        },

        open: function () { ProfilePage.open('customize'); }
    };

    /* =====================================================================
       Smart home: order / visibility of home rows.
       Uses the stock Lampa storage (content_rows_main_order), so the native
       editor in Settings → Channels and this editor stay in sync.
       ===================================================================== */

    var Layout = {
        orderKey: 'content_rows_main_order',
        knownKey: 'content_rows_main_known',

        profile: function () {
            var p = permit();
            var id = p.access && p.profile && p.profile.id;
            return id ? 'profile_' + id : 'default';
        },

        state: function () {
            var all = obj(sget(Layout.orderKey, '{}'));
            var cur = obj(all[Layout.profile()]);
            var known = sget(Layout.knownKey, '[]');
            known = known instanceof Array ? known : [];
            var names = known.map(function (r) { return r.name; });
            var order = (cur.order || []).filter(function (n, i, a) { return names.indexOf(n) >= 0 && a.indexOf(n) === i; });
            names.forEach(function (n, i) {
                if (order.indexOf(n) >= 0) return;
                var pos = 0;
                for (var j = i - 1; j >= 0; j--) {
                    var k = order.indexOf(names[j]);
                    if (k >= 0) { pos = k + 1; break; }
                }
                order.splice(pos, 0, n);
            });
            return { all: all, order: order, hidden: (cur.hidden || []).slice(), known: known };
        },

        save: function (order, hidden) {
            var all = obj(sget(Layout.orderKey, '{}'));
            all[Layout.profile()] = { order: order, hidden: hidden };
            sset(Layout.orderKey, all);
            Layout.changed = true;
        },

        reset: function () {
            var all = obj(sget(Layout.orderKey, '{}'));
            delete all[Layout.profile()];
            sset(Layout.orderKey, all);
            Layout.changed = true;
        },

        draw: function (main, page) {
            var st = Layout.state();
            var titles = {};
            st.known.forEach(function (r) { titles[r.name] = r.title; });

            var p = panel(tr('andr_home_layout'), tr('andr_layout_text'));
            main.append(p);

            if (!st.known.length) {
                p.append('<div class="andr-empty">' + esc(tr('andr_layout_empty')) + '</div>');
                return;
            }

            var redraw = function (focusName, cls) {
                main.empty();
                Layout.draw(main, page);
                var f = focusName ? main.find('.andr-layout-item[data-name="' + focusName + '"] .' + cls)[0] : null;
                page.refresh(f);
            };

            st.order.forEach(function (name, i) {
                var off = st.hidden.indexOf(name) >= 0;
                var item = $('<div class="andr-layout-item' + (off ? ' andr-layout-item--off' : '') + '"><div class="andr-layout-item__name"></div></div>');
                item.attr('data-name', name);
                item.find('.andr-layout-item__name').text((i + 1) + '. ' + (titles[name] || name));

                var move = function (d) {
                    var j = i + d;
                    if (j < 0 || j >= st.order.length) return;
                    var o = st.order.slice();
                    o.splice(i, 1);
                    o.splice(j, 0, name);
                    Layout.save(o, st.hidden);
                    redraw(name, d < 0 ? 'andr-up' : 'andr-down');
                };

                item.append(
                    onEnter($('<div class="andr-btn andr-btn--icon selector andr-up">' + I.up + '</div>'), function () { move(-1); }),
                    onEnter($('<div class="andr-btn andr-btn--icon selector andr-down">' + I.down + '</div>'), function () { move(1); }),
                    onEnter($('<div class="andr-btn andr-btn--icon selector andr-vis">' + (off ? I.eyeoff : I.eye) + '</div>'), function () {
                        var h = st.hidden.slice();
                        var k = h.indexOf(name);
                        if (k >= 0) h.splice(k, 1); else h.push(name);
                        Layout.save(st.order, h);
                        redraw(name, 'andr-vis');
                    })
                );
                p.append(item);
            });

            var b = $('<div class="andr-buttons" style="margin-top:1em"></div>');
            b.append(btn(tr('andr_layout_reset'), 'reset', function () { Layout.reset(); redraw(); }));
            p.append(b);
        }
    };

    /* =====================================================================
       Home rows registration (Lampa.ContentRows — native, reorderable)
       ===================================================================== */

    function registerRows() {
        if (!Lampa.ContentRows) return;

        Lampa.ContentRows.add({
            name: 'andr_hero', title: tr('andr_row_hero'), index: 0, screen: ['main'],
            call: function () { return Theme.enabled() ? Hero.row() : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_chips', title: tr('andr_row_chips'), index: 1, screen: ['main'],
            call: function () { return Theme.enabled() ? Chips.row() : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_new', title: tr('andr_row_new'), index: 2, screen: ['main'],
            call: function () { return Theme.enabled() ? NewRow.row() : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_continue', title: tr('andr_row_continue'), index: 3, screen: ['main'],
            call: function () { return Theme.enabled() ? ContinueRow.row() : null; }
        });

        PLATFORMS.forEach(function (pf, i) {
            Lampa.ContentRows.add({
                name: 'andr_pf_' + pf.key,
                title: tr('andr_popular_on') + ' ' + pf.title,
                index: 6 + i,
                screen: ['main'],
                call: function () { return Theme.enabled() ? Platforms.row(pf) : null; }
            });
        });

        Lampa.ContentRows.add({
            name: 'andr_top_tmdb', title: tr('andr_r_top_tmdb'), index: 19, screen: ['main'],
            call: function () { return Theme.enabled() ? tmdbRow(tr('andr_r_top_tmdb'), 'movie/top_rated') : null; }
        });

        Lampa.ContentRows.add({
            name: 'andr_recommend', title: tr('andr_r_recommend'), index: 20, screen: ['main'],
            call: function () { return Theme.enabled() ? recommendRow() : null; }
        });

        TILE_ROWS.forEach(function (g) {
            Lampa.ContentRows.add({
                name: 'andr_tiles_' + g.key, title: tr(g.title), index: g.index, screen: ['main'],
                call: function () { return Theme.enabled() ? Tiles.row(g) : null; }
            });
        });

        COLLECTIONS.forEach(function (c, i) {
            Lampa.ContentRows.add({
                name: 'andr_col_' + c.key, title: tr(c.title), index: 21 + i, screen: ['main'],
                call: function () { return Theme.enabled() ? tmdbRow(tr(c.title), c.url()) : null; }
            });
        });

        // registered last: rows added later at a lower index would push it down
        Lampa.ContentRows.add({
            name: 'andr_launch', title: tr('andr_launch'), index: 2, screen: ['main'],
            call: function () { return Theme.enabled() && Cfg.get().launcher !== 'off' ? Launcher.row() : null; }
        });
    }

    /** Extra shelves on the home screen: by country of production and "hits of the year". */
    var COLLECTIONS = [
        { key: 'ua_movies', title: 'andr_r_ua_movies', url: function () { return 'discover/movie?with_origin_country=UA&sort_by=popularity.desc&primary_release_date.lte=' + dateShift(0) + '&primary_release_date.gte=' + dateShift(-730) + '&with_runtime.gte=60'; } },
        { key: 'ua_tv', title: 'andr_r_ua_tv', url: function () { return 'discover/tv?with_origin_country=UA&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-1460); } },
        { key: 'us_movies', title: 'andr_r_us_movies', url: function () { return 'discover/movie?with_origin_country=US&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-120) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=10'; } },
        { key: 'year_hits', title: 'andr_r_year_hits', url: function () { return 'discover/movie?sort_by=vote_count.desc&primary_release_year=' + new Date().getFullYear(); } },
        { key: 'eu_movies', title: 'andr_r_eu_movies', url: function () { return 'discover/movie?with_origin_country=FR|DE|ES|IT|GB|PL|SE|DK|NO&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365) + '&vote_count.gte=20'; } },
        { key: 'kr_tv', title: 'andr_r_kr_tv', url: function () { return 'discover/tv?with_origin_country=KR&without_genres=16&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-730); } },
        { key: 'tr_tv', title: 'andr_r_tr_tv', url: function () { return 'discover/tv?with_origin_country=TR&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-1095); } },
        { key: 'ru_movies', title: 'andr_r_ru_movies', url: function () { return 'discover/movie?with_origin_country=RU&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-730) + '&primary_release_date.lte=' + dateShift(0) + '&with_runtime.gte=60'; } },
        { key: 'ru_tv', title: 'andr_r_ru_tv', url: function () { return 'discover/tv?with_origin_country=RU&without_genres=16,10762&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-1095); } },
        { key: 'horror_new', title: 'andr_r_horror_new', url: function () { return 'discover/movie?with_genres=27&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=20'; } },
        { key: 'comedy_new', title: 'andr_r_comedy_new', url: function () { return 'discover/movie?with_genres=35&without_genres=16&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365) + '&primary_release_date.lte=' + dateShift(0) + '&vote_count.gte=20'; } },
        { key: 'scifi', title: 'andr_r_scifi', url: function () { return 'discover/movie?with_genres=878&sort_by=vote_count.desc&primary_release_date.gte=' + dateShift(-365 * 3) + '&primary_release_date.lte=' + dateShift(0); } },
        { key: 'crime_tv', title: 'andr_r_crime_tv', url: function () { return 'discover/tv?with_genres=80&without_genres=16&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 3) + '&vote_count.gte=30'; } },
        { key: 'mini_tv', title: 'andr_r_mini_tv', url: function () { return 'discover/tv?with_type=2&without_genres=16,10762,10764&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 2) + '&vote_count.gte=20'; } },
        { key: 'docs', title: 'andr_r_docs', url: function () { return 'discover/movie?with_genres=99&sort_by=popularity.desc&primary_release_date.gte=' + dateShift(-365 * 2) + '&vote_count.gte=10'; } },
        { key: 'gb_tv', title: 'andr_r_gb_tv', url: function () { return 'discover/tv?with_origin_country=GB&without_genres=16,10762,10764,10767&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 3) + '&vote_count.gte=20'; } },
        { key: 'es_tv', title: 'andr_r_es_tv', url: function () { return 'discover/tv?with_origin_country=ES&without_genres=16,10764,10767&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-365 * 4) + '&vote_count.gte=10'; } },
        { key: 'anime_new', title: 'andr_r_anime_new', url: function () { return 'discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&first_air_date.gte=' + dateShift(-180); } },
        { key: 'soon', title: 'andr_r_soon', url: function () { return 'discover/movie?sort_by=popularity.desc&with_release_type=2|3&primary_release_date.gte=' + dateShift(1) + '&primary_release_date.lte=' + dateShift(90); } },
        { key: '2010s', title: 'andr_r_2010s', url: function () { return 'discover/movie?sort_by=vote_average.desc&vote_count.gte=8000&primary_release_date.gte=2010-01-01&primary_release_date.lte=2019-12-31'; } },
        { key: '90s', title: 'andr_r_90s', url: function () { return 'discover/movie?sort_by=vote_count.desc&primary_release_date.gte=1990-01-01&primary_release_date.lte=1999-12-31'; } }
    ];

    /* =====================================================================
       Logo tiles: streaming services, TV channels and film studios
       ===================================================================== */

    /** Service logos that TMDB doesn't have (inline, no extra requests). */
    var LOGO_MEGOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALQAAACECAMAAAAOafGtAAABIFBMVEUhw7EAAAD///////8A//////8hxLD///////////////8hxrMAf38ktrT///8jxK8hxrMhxbIhxbICqqojtpEjxbAauq4exLEA/38A/wAAv38ZxbAexLEZtJoo1bIzzJkmqqoAmZk/f38AqlUa2b8arJkAzJkAVVUgva0zmZkAVaofxbIcv60AAP8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADrr1UMAAAAYHRSTlP+APwEATHKcU7Sj60CDq0nj05wAwcWES4CAQQQTgoHBwoFBAMKDgUDLwUDYSwBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADkRKoxAAAGZElEQVR42u2cCZPiKhCAQUJuczlG5+nM3rvv/P9/7wEJBhIIEHU0W3RtWasdmi9NdwNOEECTBAF5ed9u39i7PIA3lyCnr7sfL+2O9zcvwKCn9rZ1lRGpmnoP7ay6EFNrfx3OFeujqVuLDgzQRwgPVQi4hBnjDm6LfGgyMHTR7Fm3i6FfA1hWQJawKr+Szl5vFRf7WnBKj30yuGUOmoDVI4NMsvrTLYIkZ8iZqoOSheUyT//dALV02Ncxk6TbN6HafljPUs9AB20FtJLV+TXYdJxOOmQqs9R66AA2YE6yM7nmuNjLpzqcNX+YcQnQ17oDMEhVGvNc4w5SRTOD8ayFr87Qwc5ktsd2nW5oySgtbDd6VwPtANbAQmh5ooNtj0wuLisr0612GLWe/s/KMk30rUP5y2dKxjQXv7lBB3BvaZpVVVZzzUI89722t7vTBYgWugb2Uh1syh8N5jqztxrunaErB+huwTDv7NejbTAL8eEGDfPMyT4J7Xe6VJlZxdgH81A/chfoALaOHXShrcvI3DyZqKLOzdM5LIG76Ko2vZU6c7eXfXGqHjunPJSrdpBPkR2D2ZSJN4Wm2GTncRS6yhcjE9GtUHXQzcJ+QPjPiSVeTqTfl4RLbR00c6Iuppc6h3n735Ybei+rcLmls2aFADQF6gpomkJVc67rurmG2BU6gN8y8ATSuEG/rBH6tEbo/VNAVy4lL4Db8DmgHSaXfMHS407Qrw7Q+yeBVrv6d4Ju1wj9HImY/bHC8HCEXqWnSw/toZ8e+vMaoV88tIf20B7aQ3toD+2hPbSH9tAe2kN7aA/toT20/1rMfz/toe8kVf77/3VrlX+x/bG+v42v9CmEtzU+7/F1jdBXPnh1I3F68Mp4iOGDpHaC3j0HdOn0MOHixzZvKuRUQO70BOThCaCzALo9P70Ln3duudHj9ffKw3seZLhTSJ+cob9nTxsd+oMMj3f1wRk6CNrs0XN4sOSU3EMLSNYGwZLziI8MkLBcch7xwQuQM/y17Ljq46jDevYsGJg/onl+SFxnf86fXwOG44OHB9SQanvFuXFG/bP+WOyQHaaC1/4WwnvZZOFHEdfl9b+FwC3sy7pput9YyLLwptLZrMjPQ9SHFlr90oIRmmIPZnY/d+3+8/aW8vb29uXXcDrU5riuBTQzdtzt7vHTHst6AG4/BnA/ceEAcIXioT20h/bQHtpdEJHlamhWC3qA0Nie+gNJNDZ1PRvU0FaNZE+j65w8flWqkVmt4lBYBygmgi9Xk8aYfoCE9vQDSbA8EORfHKVFUaQxmvZrocadOsKKu2LNqVpoDuINkeRCjWAkf8A/EaUQb4n8P0q4JonQCMuohnFxMZxiaNO8gyYYfHjwxg2atCgkHZa6HauTWHImMZRKpuW7IpfiZNq8h96k7FrSInGDRjBOZCW1KzKP1BtZjYqROpVHMd4omnNo9oa4u79vW2gF1CaShmGiFqiH/oR7RobmhOwCTTGHG1NAp4PEQq+9p5I0irvgS4fhV6lFrKG/gqiLUcdS8zhOE+6xAZq+GW5MAY0V9ejSa9plRNRlB5qoMVeLQ3EJjoR5AdHox1DVvLOe8pEaoKmtS4ApoVUluugzok8vnEpp1PeTon5qiKTo4lDdILO7iuU5pZCa99YKwdPkFobgVUBHXERVl7dswBEeBElpzY2RjhNx0BBMubfIIMej1peITi7vubkeWoj3xJSIkaDCvPTw/4q3LKlFUzwVUR/GVJ1OOuADkQ7TYXdR3EMPBT6NXKDjvrjOQkc8ShGKBQs8pDtP6qGF5pEEjfGl4iyBHnsaydDwOmiog+ZkGEZLwyPRQbuGRzwJD96dHB64T/QYaj1NKimVOMJokoisULEkSnj1HKvFEqdMRCqprB4SEbGQHiUiXagk3cQQGUsempY81DtTGlD3kjeuFnLJg6OSh9lYsmWTHnq6A1BMLuI8ZJ5ckvHkIofD/OTSzeHsVQddDNP4ZSkmzdNRVPA+hmleUKez0/igFydyRfMCCdBsue26nlYtaaS26hXPzIKpq5/z1gXoLtwdNwHTpenGvDRF2uX0ZIMxtzRdvnNRrfINmwA4swlI0XxzxrVou5Xqt1spvma7VcRWuzWA+jXKcJH8wWgphEdacedKFtp4ZmNLltSqjS0SNrbIrjm4yfc01t8RqL7acP8K4X8iWH4JJYQ5JAAAAABJRU5ErkJggg==';
    var LOGO_SWEETTV = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAASwAAAA6CAMAAAA9W5R1AAABIFBMVEVUXmaq5+rn7+Seo6ie3+LckHYdWWbl+Prv2KJijpUXKjTia2fc9PYVNkSt6Ou5VlJre4R8//8A//+m3+O3QjvU5ujaMB/cqaIHcXGUHhpkrKx/f383jZitra0teIS2usFZoKrpxHEAAP87iJSQvcIAqqpUp6s/Pz8AVarEPkBnx9J/f//cf4AAf/9Vf6oAAFV72eORucD9/v3VJhsAAADUKCHY/v7R/v756eYuOUX619Pwt7L///94zNK4KiTMVlB20NK4ODHJHRa5IxrhJxvIODHNYlvomJP2yMTUdW/LSkUoMzziKiL749rrqqbSaWW4HBXQ1dfHQzs2RE30w7zqpJz6/PzalpG6WlfFyczkiYXYioUkLTePlZmlqKv3/f0EPXRYAAAAYHRSTlP+6fT+mv/7Wv/y/v+g/hj//AIBZv8j//8C/wQCjAPo/5L/AdueA18EA/9KAv8CBgOCZv7/AP/9lf7+//8FhP//g//////////////+///////+//7//y3///7///7//2vb19RGAAAPk0lEQVR42uVcaUOjyBYlm5poq622vU3PPvP2LVA2ARoGCFsWQnZNtP3//+Ld2qAgJPbzzYd+LzW2o1CBqsO9p869t1BSSprxUtnz9reXRslRaQOod/j74rD+8eTjx3qdfKt/3KNWr18eLjAGF8YTYGGbend6Wblp51q1Wjjwf94qlcvFH5Qfi+aVBwtOvrqsVzaRUcd3d+o+wXVTqR8aBJAtYOGTlyfbbGj8udLeM7guDSVnXFLerHJGVR1Wc9b1+fO4vV/e+PFVzrgkASsjZ1VHRz80jvIfvnuotffMuhaGgJYkYFXPdTxq/HB0VKSuWk3dM7geBbQkAas8W1WPqqkX6ks1Za59Q+sk80QGlvGmiFWunb0N218xWqqqDrWhpu7qMYSmPWvoJ6cvc2BldqVGr0v6B+5KWBW/Nqz0kYXb2Xp7D8vq7e6xi+YPjQ9GBpbx7u/croK3UUl/zbazh1L7ylheO0scGVribzMczXJID/f2eZ64UASwPiiXDCttchWK3aqPRKKqkTiQ2t1XBdbMRANAAsmjbWDpJsJYIXT7TAlxqrznYBnKgvPV8m2Q7/b42MRaVB2K1P/wVdEWg0KWR+2nwDp7LskvSKCIwbpQUm2urbVCv5uS4OfrcsQvAYucR87tc5fEQ+UlBev04rKAR006L/O0Kjcv9aFEymuzeLlcxrqWLkDtLzRANe2nanrQiPzjRjAblnQchvo6ikbRKtCHRbC6g8T/crDULxmN6GHGBQELEg31AijTVqvT3ICrevSaD7FWXBHVOOqZrpskrjcZzYeY5SyftHmGRDwajSw/0rPRxNAB92MrsO5P3MQFInZdzwq04tMILNtMCFHD6aVWtCz3KcvKbO/1se+PRr4fiQTdjkdkxNZ6E66bS2xaElDXKyw+h0dHXIOOO51pv9U5L5hP9Ye0R9G0Zr6dyGgwQJgYZNMK1LYP04I1yPH0dMh24iAHJZP0SDhJcB85IUSpHXswn0EXczVe3HpxbtAzC+GLgw0RNnetuOiGvSCI5/MNkIUekyAI5vNYm5kOaYkldA49PF442CgzrVcQUmOwDm9IdNM4YoYznnb6nel9f5qPbY6EUPFzjrXmNhsMzIZAZkdagMicruUgE2uDLqxbgyRVO3P3WkbdrjzRCBguBYI3x1zl74HkAb8N/OTaqwIUDoKfkKtvBwuPDyEzbvsyjAx+M3VRTOLxdWVvVsZaf1ZOFcmAVAN1shSM8bTVAeOadlqSCFdmegUdr08cYSx4xihZaiaZlOxw01d92qcrpzIkcqCr3CVdwp5LDcfz6P+ho4BWYNOD7Bakmeuck+FrwakkLgcLPkZ6dLtO3A7oZwaCFakWfVROuVw7MQwDwDq84elQBkb14OBFh7T7exEuMWEjZGsABW4QbkJc6Fq2NLg3GaBssQtoVxxRW0uHR353l1g3yszLXBO5CaJ2mT543UMEV3LNhF+IujiA1ZVRZpBxKWchdkn8LYZHIw8ItFY6vdCmj8IMtmktAMs42TC55vfNgxcUr35fyjvjkM70LvPD2MWTgK/eqNEYeQjMzIZZrFw6No+RaGwyLxpwR9FsOj0b7L6RsOl6o+U8GHnOACbn8bkMew7+LMxvEi2DZUTmBf/5Gres1NzkRN8BFh7RNdKpUZN7pxQfsM9Pwi1BD4ClGBsJ0MpCWdQBrnsKFzijsOxFZ8NChBi5dLBWSBb/2LLtNbN9PECXLXURGytAdszm4NJfffxYEYDclV1/xjybeRo1kzXR6GCDVnqa2wh3MiweyP2SLZxFPgAMTh1VZw8qSe3Id+j4oi1Lal15LymnN5vMj+s7J+cHLYLWFJwx1RH621vysMc1wdfJTdCcHwhDfpyAtRa6kUEjZi8rlxAQtvsGMZSu3NPSpZMqI0Ig4MEDQkpWmLoldblIFaBAHm72LoInPYj33jKn5QylTejD9PRtMQ9eDT/dFJNWoFexuF/83OTc1eow61JvGY2oacijnjEGKXJFJIvyJ/QosyAgH0ZaFvUN8ELVZkCmjK6OZFgm4TzuGlPCF+lkxDxYE6Cw9FkITd0qSmVrNpuxHgEinJUS6GtGvNZwF1j1LGl1rGZgXXwAuP7F4Jp27vvnVRLhR1w7cIYfniG6GFqFJTc26QOn1rJ0yZMl8FAjVNmyB3Y2R2JXOvhkQIgmTmEfiKcDN3XTFCz/SVHqi4kU8nwGbsDRJ1dxt2ZxbjBYJ1nSJ7nVBMvC5dbFSZM7Y+uB3IMC/1lKZal6izj5rnNPVesxYgkzOzum7kMQn11TsBrYC2k7DodDSNNBqk4NMKXD6WXm0HBaVatVOF9VAwovCv4jsITYUB0xaROlXohyhL/RMFgfs9n5V7oAFk7dKITqW2BarakQ/9SmnYf015FD2RfUOQQpAl4RZRKylgNymBDmVJIR0loypiFrE6I/Q5KONY+5RYN9liys6Vlrwohy9VywmG/LVBG39aeu0a7mwYKljCXp06yzccrhkkSsOiAo7jJ3Q2ReoN1BRHt+zL1+zhZr/OxmmCKc3pAqUyInRhQB7Fu+k2lNJIh4ACyiCgjlDlMJileE9bPBwo8gE/HswZrz9hdaVlbREMo/+KfD5nktF2j3+9PMssBLBkyVdsEZXdNiQZ3G1n+8fgbYdsDkAzqxAGsnOj4MpeVwHYRpPW34UCMDiweGqV6XiZc+E6z2in2skRq+LF9p28FaiAQvZm/yYF3mtzqMWx0RrLbeo3LzmvFwGtT51FDwguMzhtFwGIlRa888ClZA1kVBNIpQkZAmtJnJIR7upGrc/C/AmtkU8Z6a+qQbtXdb1mNFLCpW82BBGsd43NgVIvU7kph30M9MhDKLGCA8B7ICIqbAqFj3NB4hgu/NiZCkMsJyWODn2bl2Zd+GXOnjC02yE7Rh4fVcsNoWAavrhnz5ycXVpZx12GyO03I1ySGnYOE9NafVzc+dY84Sj2trHAbLgwGnHRrjzDxqDQ0mI/Bs1sQszBkhdTjo0zWCmtVxqBWamrILVv5a2elngxW4lPcCqpjhaVvaE2AZBy2Jckzl5LFSETgLkoNQISspJ0qdYsSIM3MeSr0I0WhetQgyjk+eHHICsuwQWR9oNIqmOnPNPtgrDfhZwD1IyisSzwZLY0HTLY8X3GBX1UI5lX5Rvp32qWlVWb6dgGXA1yK/+whnOrF/jfudjrRRPVTD+QgIqUtzczSiWTNprfWIYphlrO/PPCEDEbPZeOUqh6ZyiBv/nmBBVIvoGJbkh10iC4P1TjpVTqat8cZqCKa1sactemu+xfWRcwDr/LuyC4YRl0cULBbCTVYeBpDaDaWHSUMWQGUULjvlj3aOtkRUO8BShfLzNrB0lr0IWGQ2UndtelBIPuugAFb78Ucwq8ONso72mpQj7sALp1tqh8OIDfyM3FelOSyPks5xyvpw6Ji6ayA6Wi7ewfertnMaBOVPs2R+GVjDJRSg0wz7NrBYDgAdW3T9iHfveTCkC+X021a1mBVUXgnbj3KgSZLU2aSszAg8unCxxELDSVUAcudCko39s2dCtgbnV9K8Aljplc1/a7DcGBqlaIUjz6Z8zKuC+J6sNBNaHuTHXC8oBtKFUQeCSCk8qQ1+X+B8lmL8fJBZ1gynHqofLyu5PV2CeJBa4IR5ytIjf8Xvw1LvLOLiUQQZDcuq4fRtqpOsNGma8Fg60CA21PQGRt1h58MJK1MgK4bTmqZHtsP9JuSW5QWxf4YXf/WYyjanF2bJP3w5L5iPzkKxRoEyrHaKLDCsC7waYoGObzrG30ZvN6XGyYkA3ZgaluC4M6jRuD0Clxr3iAjwmBVhmc40UjdNxq/kQRq8NDL6YPk9HAFChIhrXpjVmSkFJBtLDBSfnkAcihd9t6G2qc7lJYvEH5JUIqVOltPhKdku7uEcCwYUIZSChfRdhnVqvMdgXRjNF1KtJk0l8MYgyxnxAkWlkpMPUmEtVCFTivPZXg9Pgj5CNxUsEGU7bKDrIoPQ9DM3SdO5zvQ7H79svmY5ApeLOCGC7CJ8AdVy0uw6hHqAf5xcswJFxBIjLKNNxD8KxDRSWvdxtmayaJ70F6yzlHfKrxAo9/v3nQqeiV8sfd3kGG2M5btI77EtYzwQTtjyKo8ZF2N7OUtBMo0pyzkRqEamECzzqbu+xjfCoNw5VuqIhgRn8TCUJeOEujkHqx0kmbsNHGHvy7CXFcmCnRtp8GYHvNfhjfHtAcnwfYcfQlRWJxTU+z02LIEoz9xBNjkWsf01W7I8fvwsTa1GJMzDcxFryOraTKmMM50ZpU9bG5l5q8KGSWvHGP0uO9Pturdq+CfWxVvz5+Mi5saD7rUpSIRVwoe+S2Td1A2+MeS9ckkTone5Uv+wDKyHPjDWg6gbQt8l5bisqmevBCxHDn3GQiFgyWx/4ObX6tiipQ+ma2XzTEyYqMHEzWVqPCstlE2SLL8DGUyVqE0kpFb1KzezR/NME6QWempbCa1KcLCMl0YdozUtaCdh/+0dY/QaENb0PK/e1bllu6mVu66viws0y8nIdgYMl6Aba7UW+LaL55m4rumN5oXT4apnmy69iTkR90zoI76pyCR7JELfhBVA2CgAaWCGlmv3VlUxYcpx1p/cREM3s71UTn8CR7xnSas7qbjNQQXB0BxXa1IfG9bGrlJVX416HniRaVsNPX92ZtEtig2BPlc2rcNEaknMtIqgrYK4pPDQrobLxjG0xlLPAzmMI8uDJeaYba/RgtGZtRIdS4uPIf0KPQqPYH7lTSaeN9khssAJ3xjintJF80XnXuLItKT8zpwqrh92JKjyQKda6asDqgaFk7IdrpBPx624HRZvmv1d98SRa4r4qaUjKf+cqqo7N/4Z4m7lNyC2AC2itx5wcZUAUpVYPuKOVaexxHqo7NuLA69w/iW/D/7x/EUH9NbnZgdLdBIn1+6ZZz7cT3kx/+G79p69k7IAUyq8YfFOeWweYDiw/XTuH6j+xNuO1DHFj3jiw93+2dWHzXd3/gG8xSvQ4G13ahWWvil8Tfv3DKup9DDeN7t6pfyl7EUnQzmtfPuCbzaaSlK/k2/S+b69iwLvC8AettL3Df8Irxv+RI0LFMJ9Hqs9NCvY0Z1/PTP3JisoLyPdmjWdpjgBkwFUe/Yqa7taL7ybufGONBSgf60cQHvxguxx6N+3gPGlZm28Z7x+uPnW78bb98YbXLN//ObgQDogTWqeN3GSZl8avCZxU3k8PCUJhqf+VIHygagKY3H4zfffQKs/Hh7+E/5awSfcfit8/Vby9em3/8V+nz7VcftUf1xAw3XAU+Piyb/rQBfGN/v9NzAMo+xvYCj/BgbvwrR/kphNAAAAAElFTkSuQmCC';

    var TILE_ROWS = [
        {
            key: 'ua', title: 'andr_t_ua', index: 2, items: [
                { name: 'Київстар ТБ', pf: 'kyivstar', net: '8582' },
                { name: 'MEGOGO', pf: 'megogo', img: LOGO_MEGOGO },
                { name: 'SWEET.TV', pf: 'sweettv', img: LOGO_SWEETTV },
                { name: '1+1', net: '1254|7496' },
                { name: 'СТБ', net: '1206' },
                { name: 'ICTV', net: '1166' },
                { name: 'Новий канал', net: '3510' },
                { name: 'ТЕТ', net: '1326' },
                { name: 'Суспільне', net: '4222' },
                { name: 'Інтер', net: '1635' }
            ]
        },
        {
            key: 'world', title: 'andr_t_world', index: 3, items: [
                { name: 'Netflix', net: '213' },
                { name: 'Disney+', net: '2739' },
                { name: 'HBO', net: '49' },
                { name: 'Max', net: '3186' },
                { name: 'Prime Video', net: '1024' },
                { name: 'Apple TV+', net: '2552' },
                { name: 'Paramount+', net: '4330' },
                { name: 'Hulu', net: '453' },
                { name: 'Peacock', net: '3353' },
                { name: 'Crunchyroll', net: '1112' },
                { name: 'YouTube', net: '247' },
                { name: 'Showtime', net: '67' },
                { name: 'STARZ', net: '318' },
                { name: 'AMC', net: '174' },
                { name: 'FX', net: '88' },
                { name: 'MGM+', net: '6219' },
                { name: 'discovery+', net: '4353' },
                { name: 'Viaplay', net: '2869' },
                { name: 'BBC One', net: '4' },
                { name: 'National Geographic', net: '43' }
            ]
        },
        {
            key: 'kids', title: 'andr_t_kids', index: 4, items: [
                { name: 'Cartoon Network', net: '56' },
                { name: 'Nickelodeon', net: '13' },
                { name: 'Disney Channel', net: '54' }
            ]
        },
        { key: 'mine', title: 'andr_t_mine', index: 5, items: [] },
        {
            key: 'ru', title: 'andr_t_ru', index: 17, items: [
                { name: 'Кинопоиск', net: '3827' },
                { name: 'START', net: '2493' },
                { name: 'Иви', net: '3923' },
                { name: 'Okko', net: '3871' },
                { name: 'Wink', net: '5806' },
                { name: 'Premier', net: '2859' },
                { name: 'more.tv', net: '3882' },
                { name: 'ТНТ', net: '1191' },
                { name: 'СТС', net: '806' }
            ]
        },
        {
            key: 'studios', title: 'andr_t_studios', index: 18, items: [
                { name: 'Marvel Studios', co: '420' },
                { name: 'DC', co: '429|9993|128064' },
                { name: 'Pixar', co: '3' },
                { name: 'Walt Disney Pictures', co: '2' },
                { name: 'DreamWorks Animation', co: '521' },
                { name: 'Illumination', co: '6704' },
                { name: 'Sony Pictures Animation', co: '2251' },
                { name: 'Warner Bros. Pictures', co: '174' },
                { name: 'Universal Pictures', co: '33' },
                { name: 'Lucasfilm', co: '1' },
                { name: 'A24', co: '41077' }
            ]
        }
    ];

    /** Brand background for 16:9 service tiles: [from, to, logo look]. mono = logo drawn white. */
    var BRAND = {
        'Netflix': ['#1f1f1f', '#000', 'own'], 'Disney+': ['#1450c8', '#061848', 'mono'], 'HBO': ['#2a2a2a', '#000', 'mono'], 'Max': ['#0030ff', '#06124a', 'mono'],
        'Prime Video': ['#00a8e1', '#0a3a5e', 'mono'], 'Apple TV+': ['#3a3a3c', '#000', 'mono'], 'Paramount+': ['#0064ff', '#001e5a', 'mono'], 'Hulu': ['#1ce783', '#0a6b3c', 'mono'],
        'Peacock': ['#ffffff', '#dcdce0', 'own'], 'Crunchyroll': ['#f47521', '#a8460c', 'mono'], 'YouTube': ['#ff1a1a', '#8f0000', 'mono'], 'Showtime': ['#c40000', '#4a0000', 'mono'],
        'STARZ': ['#2b2b2b', '#000', 'mono'], 'AMC': ['#333', '#0a0a0a', 'mono'], 'FX': ['#2b2b2b', '#000', 'mono'], 'MGM+': ['#c9a54e', '#5a4518', 'mono'],
        'discovery+': ['#2175d9', '#0a2c63', 'mono'], 'Viaplay': ['#2a1660', '#0b0520', 'mono'], 'BBC One': ['#d40000', '#5c0000', 'mono'], 'National Geographic': ['#ffffff', '#dcdce0', 'own'],
        'Cartoon Network': ['#2b2b2b', '#000', 'mono'], 'Nickelodeon': ['#ff7a00', '#a34700', 'mono'], 'Disney Channel': ['#1a73e8', '#0b2e66', 'mono'],
        'Київстар ТБ': ['#00a3e0', '#0047a0', 'mono'], 'MEGOGO': ['#1c1c1f', '#000', 'own'], 'SWEET.TV': ['#6d28d9', '#2a0d63', 'own'], '1+1': ['#2b2b2b', '#000', 'own'],
        'СТБ': ['#ffffff', '#dcdce0', 'own'], 'ICTV': ['#f59e0b', '#8a4f05', 'mono'], 'Новий канал': ['#ffffff', '#dcdce0', 'own'], 'ТЕТ': ['#f97316', '#8a3a0a', 'mono'],
        'Суспільне': ['#1f1f1f', '#000', 'mono'], 'Інтер': ['#1d4ed8', '#132f7a', 'mono'],
        'Кинопоиск': ['#ff6600', '#8f3900', 'mono'], 'START': ['#2b2b2b', '#000', 'mono'], 'Иви': ['#ea003d', '#6e001d', 'mono'], 'Okko': ['#5b21b6', '#1e0a4a', 'mono'],
        'Wink': ['#ff4f12', '#7a2508', 'mono'], 'Premier': ['#2b2b2b', '#000', 'mono'], 'more.tv': ['#2b2b2b', '#000', 'mono'], 'ТНТ': ['#2b2b2b', '#000', 'mono'], 'СТС': ['#f43f5e', '#7a1027', 'mono']
    };

    var Tiles = {
        /** A 16:9 tile in the service's colours, like an app on a smart TV home screen. */
        app: function (t) {
            var b = BRAND[t.name] || ['#2b2b2b', '#000', 'mono'];
            var rgb = t.color && hexRgb(t.color);
            if (rgb) b = ['rgb(' + rgb.join(',') + ')', mix(rgb, [0, 0, 0], 0.65), b[2]];
            if (t.mine_logo) b = [b[0], b[1], 'own'];
            var el = $('<div class="andr-svc selector"><div class="andr-svc__in"><div class="andr-svc__name"></div></div><div class="andr-svc__label"></div></div>');
            el.find('.andr-svc__in').css('background-image', 'linear-gradient(135deg, ' + b[0] + ', ' + b[1] + ')');
            el.find('.andr-svc__label').text(t.label || t.name);
            var name = el.find('.andr-svc__name').text(t.name);
            var put = function (url) {
                var img = $('<img class="andr-svc__logo" alt="">').attr('src', url);
                img.on('load', function () { name.replaceWith(img); el.addClass('andr-svc--' + b[2]); });
            };
            if (t.img) put(t.img); else Tiles.logo(t, put);
            return el;
        },

        /** Page with every service as 16:9 tiles, grouped. */
        page: function () {
            Lampa.Activity.push({ url: '', title: tr('andr_services'), component: 'andr_services', page: 1 });
        },

        component: function (object) {
            return new Page(object, {
                create: function (ready) {
                    var self = this;
                    self.body.append($('<div class="andr-picker__head"><div class="andr-picker__label"></div></div>').find('.andr-picker__label').text(tr('andr_services')).end());
                    TILE_ROWS.forEach(function (g) {
                        if (g.key === 'studios' || !Mine.groupOn(g.key)) return;
                        var items = Mine.items(g);
                        if (!items.length) return;
                        self.body.append($('<div class="andr-svc-group"></div>').text(tr(g.title)));
                        var grid = $('<div class="andr-svc-grid"></div>');
                        items.forEach(function (t) { grid.append(onEnter(Tiles.app(t), function () { Tiles.open(t); })); });
                        self.body.append(grid);
                    });
                    self.refresh(self.body.find('.selector')[0]);
                    ready();
                }
            });
        },

        /** TMDB logo of a network / company (cached for a month); done(url) only when it exists. */
        logo: function (t, done) {
            var id = String(t.net || t.co || '').split('|')[0];
            if (!id) return;
            Lampa.Api.sources.tmdb.get((t.net ? 'network/' : 'company/') + id, {}, function (json) {
                if (json && json.logo_path && !/\.svg$/i.test(json.logo_path)) done(Lampa.TMDB.image('t/p/w300' + json.logo_path));
            }, function () { }, { life: 1000 * 60 * 60 * 24 * 30 });
        },

        tile: function (t) {
            var el = $('<div class="andr-tile selector"><div class="andr-tile__in"><div class="andr-tile__name"></div></div><div class="andr-tile__label"></div></div>');
            el.find('.andr-tile__label').text(t.label || t.name);
            var name = el.find('.andr-tile__name').text(t.word || t.name);
            if (t.word) el.addClass('andr-tile--word').find('.andr-tile__in').css('--andr-tile-c', t.color || '#fff');
            if (t.img) {
                name.replaceWith($('<img class="andr-tile__logo" alt="">').attr('src', t.img));
                el.addClass('andr-tile--logo andr-tile--plain andr-tile--own');
            } else if (!t.word) Tiles.logo(t, function (url) {
                Tiles.inspect(url, function (look, img) {
                    $(img).addClass('andr-tile__logo');
                    name.replaceWith(img);
                    el.addClass('andr-tile--logo andr-tile--' + look);
                });
            });
            return el;
        },

        /**
         * Picks how a logo is shown on the dark tile by reading its pixels:
         * grey/black logos are inverted to light, colourful dark ones get a white plate,
         * the rest keep their own colours. Falls back to a plate when pixels can't be read.
         */
        inspect: function (url, done) {
            var img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = function () {
                var look = 'plate';
                try {
                    var w = 48, h = Math.max(8, Math.round(48 * img.naturalHeight / img.naturalWidth));
                    var c = document.createElement('canvas');
                    c.width = w; c.height = h;
                    var x = c.getContext('2d');
                    x.drawImage(img, 0, 0, w, h);
                    var d = x.getImageData(0, 0, w, h).data, n = 0, lum = 0, sat = 0;
                    for (var k = 0; k < d.length; k += 4) {
                        if (d[k + 3] < 40) continue;
                        n++;
                        lum += (0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]) / 255;
                        sat += (Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2])) / 255;
                    }
                    if (n) {
                        lum /= n; sat /= n;
                        if (sat < 0.3) look = lum < 0.6 ? 'mono' : 'plain';
                        else look = lum < 0.36 ? 'plate' : 'plain';
                    }
                } catch (e) { look = 'plate'; }
                done(look, img);
            };
            img.onerror = function () {
                // the image may sit in the cache without CORS headers: show it as is, on a plate
                var plain = new Image();
                plain.onload = function () { done('plate', plain); };
                plain.src = url;
            };
            // own URL variant so a cached copy without CORS headers can't block reading the pixels
            img.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'andr=1';
        },

        open: function (t) {
            Lampa.Activity.push({ url: '', title: t.name, component: 'andr_showcase', section: 'tile', tile: t, source: 'tmdb', page: 1 });
        },

        /** Rows of the service / studio page. */
        parts: function (t) {
            var today = dateShift(0);
            var rows = [];
            if (t.pf) {
                var pf = PLATFORMS.filter(function (p) { return p.key === t.pf; })[0];
                if (pf) rows.push(function (call) {
                    Platforms.site(pf, function (res) {
                        if (!res) return call();
                        res.results.forEach(function (c) { c.source = 'tmdb'; });
                        call({ title: tr('andr_t_site') + ' ' + pf.site + ' · ' + (res.date || SITE_DATE), results: res.results });
                    });
                });
            }
            if (t.net) {
                var n = 'discover/tv?with_networks=' + t.net + '&without_genres=10762';
                rows.push(tmdbRow(tr(t.pf ? 'andr_t_originals' : 'andr_t_pop_tv'), n + '&sort_by=popularity.desc'));
                rows.push(tmdbRow(tr('andr_t_new_tv'), n + '&sort_by=first_air_date.desc&first_air_date.lte=' + today + '&vote_count.gte=2'));
                rows.push(tmdbRow(tr('andr_t_best_tv'), n + '&sort_by=vote_average.desc&vote_count.gte=30'));
            }
            if (t.co) {
                var m = 'discover/movie?with_companies=' + t.co;
                rows.push(tmdbRow(tr('andr_t_pop_movies'), m + '&sort_by=popularity.desc'));
                rows.push(tmdbRow(tr('andr_t_new_movies'), m + '&sort_by=primary_release_date.desc&primary_release_date.lte=' + today + '&vote_count.gte=5'));
                rows.push(tmdbRow(tr('andr_t_best_movies'), m + '&sort_by=vote_average.desc&vote_count.gte=300'));
                rows.push(tmdbRow(tr('andr_t_studio_tv'), 'discover/tv?with_companies=' + t.co + '&sort_by=popularity.desc'));
            }
            if (t.pf && !t.net) {
                rows.push(tmdbRow(tr('andr_r_ua_movies'), COLLECTIONS[0].url()));
                rows.push(tmdbRow(tr('andr_r_ua_tv'), COLLECTIONS[1].url()));
            }
            return rows;
        },

        row: function (group) {
            return function (call) {
                var items = Mine.groupOn(group.key) ? Mine.items(group) : [];
                if (!items.length) return call();
                call(customRowData({
                    title: tr(group.title),
                    className: group.key === 'studios' ? 'andr-row--tiles' : 'andr-row--tiles andr-row--svc',
                    onMore: group.key === 'studios' ? null : Tiles.page,
                    build: function (row) {
                        items.forEach(function (t) { row.add(group.key === 'studios' ? Tiles.tile(t) : Tiles.app(t), function () { Tiles.open(t); }); });
                    }
                }));
            };
        }
    };

    /* =====================================================================
       Home screen clean-up and the side menu lock
       ===================================================================== */

    /** Rows of other modules that ANDRPROD keeps off the home screen. */
    var HIDDEN_ROWS = ['shots_main'];

    function hideForeignRows() {
        var original = Lampa.ContentRows && Lampa.ContentRows.call;
        if (!original) return;
        Lampa.ContentRows.call = function (screen, params, calls) {
            var result = original.apply(this, arguments);
            if (Theme.enabled() && screen === 'main' && calls && calls.length) {
                for (var i = calls.length - 1; i >= 0; i--) {
                    if (calls[i] && HIDDEN_ROWS.indexOf(calls[i].row_name) >= 0) calls.splice(i, 1);
                }
                for (var j = 0; j < calls.length; j++) {
                    if (typeof calls[j] === 'function' && !calls[j].andr_wrapped) calls[j] = wrapCall(calls[j]);
                    else if (calls[j] && typeof calls[j] === 'object') widenRow(calls[j]);
                }
            }
            return result;
        };
    }

    function wrapCall(fn) {
        var wrapped = function (call) {
            return fn(function (json) {
                try { widenRow(json); } catch (e) { }
                call(json);
            });
        };
        wrapped.andr_wrapped = true;
        for (var k in fn) if (fn.hasOwnProperty(k)) wrapped[k] = fn[k];
        return wrapped;
    }

    /** The Lampa side menu is not used: every way into it leads to the top navigation instead. */
    function lockMenu() {
        var ctrl = Lampa.Controller;
        var toggle = ctrl.toggle;
        ctrl.toggle = function (name) {
            if (name === 'menu' && Theme.enabled() && Cfg.get().nav_pos !== 'side') {
                if (Lampa.Menu && Lampa.Menu.close) try { Lampa.Menu.close(); } catch (e) { }
                return toggle.call(ctrl, 'head');
            }
            return toggle.apply(ctrl, arguments);
        };
        if (Lampa.Menu && Lampa.Menu.toggle) {
            var menuToggle = Lampa.Menu.toggle;
            Lampa.Menu.toggle = function () { if (!Theme.enabled() || Cfg.get().nav_pos === 'side') return menuToggle.apply(this, arguments); };
        }
    }

    /* =====================================================================
       Line decorations: brand badges, "see all", hover info on cards
       ===================================================================== */

    function decorateLines() {
        Lampa.Listener.follow('line', function (e) {
            if (!Theme.enabled() || !e || !e.line) return;
            var html = $(e.line.render ? e.line.render(true) : []);
            var data = e.data || {};

            if (e.type === 'create') {
                if (data.andr_brand) {
                    var pf = PLATFORMS.filter(function (p) { return p.key === data.andr_brand; })[0] || (data.andr_brand === 'imdb' ? { title: 'IMDb', color: '#f5c518', text: '#000' } : null);
                    var title = html.find('.items-line__title');
                    if (pf && title.length && !title.find('.andr-brand').length) {
                        // brand pill + short caption instead of repeating the service name
                        if (pf.group) title.text(tr('andr_popular_now'));
                        title.prepend(Platforms.brand(pf));
                        html.addClass('andr-line--brand');
                    }
                    if (data.andr_badge) title.append('<span class="andr-row__badge">' + esc(data.andr_badge) + '</span>');
                    // section header above the first service of each group
                    var first = pf && pf.group && PLATFORMS.filter(function (p) { return p.group === pf.group; })[0];
                    if (first && first.key === pf.key && !html.find('.andr-group').length) {
                        html.prepend('<div class="andr-group"><span>' + esc(tr('andr_pf_' + pf.group)) + '</span></div>');
                    }
                }
            }

            if (e.type === 'visible') {
                html.find('.items-line__more').text(tr('andr_see_all'));
            }

            if (e.type === 'append' && e.items && e.items.length) {
                var item = e.items[e.items.length - 1];
                var cd = item && item.data;
                var el = item && item.render ? $(item.render(true)) : null;
                if (!cd || !el || !el.hasClass('card')) return;
                if (!el.data('andr-focus')) {
                    el.data('andr-focus', 1);
                    el.on('hover:focus hover:hover', function () { focusCard(el, cd); });
                }
                if (el.hasClass('card--wide')) return decorateWideCard(el, cd);
                decoratePosterCard(el, cd);
                if (el.find('.andr-card-info').length) return;
                var g = genres(cd);
                if (!g) return;
                el.find('.card__view').append('<div class="andr-card-info"><div class="andr-card-info__genre">' + esc(g) + '</div></div>');
            }
        });
    }

    /* =====================================================================
       "What to watch?" — a mood picker that finds a well-rated film
       ===================================================================== */

    var Tonight = {
        MOODS: [
            { id: 'laugh', genres: '35' },
            { id: 'scary', genres: '27|53' },
            { id: 'love', genres: '10749' },
            { id: 'adventure', genres: '12|14|878' },
            { id: 'action', genres: '28' },
            { id: 'think', genres: '18|9648|36' },
            { id: 'family', genres: '10751|16' },
            { id: 'any', genres: '' }
        ],
        mood: 'any',
        seen: [],

        find: function (mood, done) {
            var page = 1 + Math.floor(Math.random() * 8);
            var url = 'discover/movie?sort_by=popularity.desc&vote_average.gte=7&vote_count.gte=400&without_genres=99,10770&page=' + page +
                (mood.genres ? '&with_genres=' + encodeURIComponent(mood.genres) : '');
            Lampa.Api.sources.tmdb.get(url, {}, function (json) {
                var list = (json && json.results || []).filter(function (m) { return m.poster_path && m.overview && Tonight.seen.indexOf(m.id) < 0; });
                if (!list.length && page > 1) {
                    return Lampa.Api.sources.tmdb.get(url.replace(/page=\d+/, 'page=1'), {}, function (j2) {
                        var l2 = (j2 && j2.results || []).filter(function (m) { return m.poster_path && Tonight.seen.indexOf(m.id) < 0; });
                        done(l2[Math.floor(Math.random() * l2.length)] || null);
                    }, function () { done(null); });
                }
                done(list[Math.floor(Math.random() * list.length)] || null);
            }, function () { done(null); }, { life: 60 * 6 });
        },

        draw: function (main, page) {
            var p = panel(tr('andr_tonight'), tr('andr_tonight_text'));
            var chips = $('<div class="andr-buttons andr-moods"></div>');
            var result = $('<div class="andr-pick"></div>');
            p.append(chips, result);
            main.append(p);

            var roll = function (focusResult) {
                var mood = Tonight.MOODS.filter(function (m) { return m.id === Tonight.mood; })[0] || Tonight.MOODS[7];
                result.html('<div class="andr-pick__loading">' + I.dice + '</div>');
                Tonight.find(mood, function (m) {
                    result.empty();
                    if (!m) {
                        result.append($('<div class="andr-empty"></div>').text(tr('andr_tonight_none')));
                        return page.refresh();
                    }
                    Tonight.seen.push(m.id);
                    if (Tonight.seen.length > 60) Tonight.seen.shift();
                    m.source = 'tmdb';

                    var year = String(m.release_date || '').slice(0, 4);
                    var vote = Math.round((m.vote_average || 0) * 10) / 10;
                    var card = $('<div class="andr-pick__card">' +
                        '<div class="andr-pick__poster"><img alt=""></div>' +
                        '<div class="andr-pick__info">' +
                        '<div class="andr-pick__label"></div>' +
                        '<div class="andr-pick__title"></div>' +
                        '<div class="andr-pick__meta"><span class="andr-rate andr-rate--tmdb ' + voteClass(vote) + '">TMDB ' + vote + '</span>' + (year ? '<span class="andr-tag">' + esc(year) + '</span>' : '') + '</div>' +
                        '<div class="andr-pick__descr"></div>' +
                        '<div class="andr-buttons"></div>' +
                        '</div></div>');
                    card.find('img').attr('src', poster(m));
                    card.find('.andr-pick__label').text(tr('andr_tonight_pick'));
                    card.find('.andr-pick__title').text(m.title || m.name || '');
                    card.find('.andr-pick__descr').text(m.overview || '');
                    card.find('.andr-buttons').append(
                        btn(tr('andr_tonight_open'), 'play', function () { openCard(m); }, true),
                        btn(tr('andr_tonight_more'), 'dice', function () { roll(true); })
                    );
                    result.append(card);
                    page.refresh(focusResult ? card.find('.selector')[0] : null);
                });
            };

            Tonight.MOODS.forEach(function (m) {
                var b = btn(tr('andr_mood_' + m.id), m.id === 'any' ? 'dice' : '', function () {
                    Tonight.mood = m.id;
                    chips.find('.andr-btn').removeClass('is-active');
                    b.addClass('is-active');
                    roll(true);
                });
                if (m.id === Tonight.mood) b.addClass('is-active');
                chips.append(b);
            });

            roll(false);
        }
    };

    /* =====================================================================
       Trailer behind the film page (optional, off by default).
       A muted YouTube embed fades in over the backdrop only once it really
       plays; if YouTube is blocked or there is no trailer the backdrop stays.
       ===================================================================== */

    var Trailer = {
        el: null,
        timer: 0,
        watch: 0,
        activity: null,
        seq: 0,

        pick: function (list) {
            list = (list || []).filter(function (v) { return v && v.site === 'YouTube' && v.key; });
            var lang = String(Lampa.Storage.get('language', 'ru'));
            var rank = function (v) {
                var r = 0;
                if (v.type === 'Trailer') r += 4; else if (v.type === 'Teaser') r += 2;
                if (v.iso_639_1 === lang) r += 3; else if (v.iso_639_1 === 'en') r += 1;
                if (v.official) r += 1;
                return r;
            };
            list.sort(function (a, b) { return rank(b) - rank(a); });
            return list[0] && (list[0].type === 'Trailer' || list[0].type === 'Teaser') ? list[0].key : '';
        },

        videos: function (movie, data, done) {
            var have = data && data.videos && data.videos.results;
            var key = Trailer.pick(have);
            if (key) return done(key);
            var type = movie.name || movie.original_name ? 'tv' : 'movie';
            if (!movie.id || (movie.source && movie.source !== 'tmdb')) return done('');
            Lampa.Api.sources.tmdb.get(type + '/' + movie.id + '/videos?include_video_language=' + Lampa.Storage.get('language', 'ru') + ',en,null', {}, function (json) {
                done(Trailer.pick(json && json.results));
            }, function () { done(''); });
        },

        start: function (e) {
            var c = Cfg.get();
            if (!c.trailer || c.safe || Theme.lite() || e.type !== 'complite' || !Theme.enabled()) return;
            var movie = e.data && e.data.movie;
            var activity = e.object && e.object.activity;
            if (!movie || !activity) return;

            Trailer.stop();
            var seq = ++Trailer.seq;
            Trailer.activity = activity;

            Trailer.videos(movie, e.data, function (key) {
                if (!key || seq !== Trailer.seq || !Trailer.here()) return;
                Trailer.timer = setTimeout(function () {
                    if (seq !== Trailer.seq || !Trailer.here()) return;
                    Trailer.play(key, c.trailer_sound);
                }, Math.max(0, c.trailer_delay) * 1000);
            });
        },

        here: function () {
            var a = Lampa.Activity.active();
            if (!a || a.activity !== Trailer.activity) return false;
            if (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()) return false;
            return true;
        },

        touch: function () {
            try { if (Lampa.Platform.screen('mobile') || Lampa.Platform.screen('touch')) return true; } catch (e) { }
            return 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
        },

        /** Trailer in YouTube itself: the Lampa app hands it to the YouTube app, a browser opens a tab. */
        external: function (key) {
            try { if (Lampa.Platform.is('android') && Lampa.Android && Lampa.Android.openYoutube) return Lampa.Android.openYoutube(key); } catch (e) { }
            window.open('https://www.youtube.com/watch?v=' + key, '_blank');
        },

        /**
         * Phones and tablets refuse to start a video by themselves: a button over the page starts it with a
         * tap (a tap lets the page play video). If YouTube refuses to play inside the app, it opens YouTube.
         */
        offer: function (key, sound, external) {
            if (!Trailer.here()) return;
            if (Trailer.tap) Trailer.tap.remove();
            var b = $('<div class="andr-trailer-tap">' + I.play + '<span></span></div>');
            b.find('span').text(tr('andr_trailer_tap'));
            b.on('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                b.remove();
                Trailer.tap = null;
                var f = Trailer.el && Trailer.el.find('iframe');
                if (external || !f || !f.length) return Trailer.external(key);
                Trailer.tapped = Date.now();
                f.attr('src', Trailer.src(key, sound));
            });
            $('body').append(b);
            Trailer.tap = b;
        },

        src: function (key, sound) {
            var origin = location.protocol.indexOf('http') === 0 ? '&origin=' + encodeURIComponent(location.protocol + '//' + location.host) : '';
            return 'https://www.youtube.com/embed/' + key + '?autoplay=1&mute=' + (sound ? 0 : 1) +
                '&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&loop=1&playlist=' + key +
                '&enablejsapi=1' + origin;
        },

        play: function (key, sound) {
            var src = Trailer.src(key, sound);
            var touch = Trailer.touch();
            Trailer.tapped = 0;
            var box = $('<div class="andr-trailer"><iframe frameborder="0" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" tabindex="-1"></iframe><div class="andr-trailer__shade"></div></div>');
            var frame = box.find('iframe');
            $('body').append(box);
            Trailer.el = box;

            var listen = function () {
                try { frame[0].contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'andr', channel: 'widget' }), '*'); } catch (err) { }
            };
            frame.on('load', function () { listen(); setTimeout(listen, 800); });
            frame.attr('src', src);

            Trailer.onMessage = function (ev) {
                if (!Trailer.el || !/youtube/.test(String(ev.origin || ''))) return;
                var d;
                try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (err) { return; }
                if (!d) return;
                var state = d.info && d.info.playerState;
                if (d.event === 'onError' || (d.event === 'infoDelivery' && d.info && d.info.videoData && d.info.videoData.errorCode)) {
                    if (!touch) return Trailer.stop();
                    return Trailer.offer(key, sound, true);
                }
                if (state === 1 && !box.hasClass('playing')) {
                    box.addClass('playing');
                    if (Trailer.tap) { Trailer.tap.remove(); Trailer.tap = null; }
                    $('body').addClass('andr--trailer');
                    Trailer.cover();
                    // other plugins may draw their cover later: look again
                    setTimeout(function () { if (Trailer.el) Trailer.cover(); }, 1500);
                    setTimeout(function () { if (Trailer.el) Trailer.cover(); }, 4000);
                    Trailer.idle();
                }
            };
            window.addEventListener('message', Trailer.onMessage);

            // nothing played in time (blocked YouTube, autoplay refused): keep the backdrop
            var started = Date.now(), tick = 0;
            Trailer.watch = setInterval(function () {
                if (!Trailer.here()) return Trailer.stop();
                var idleFor = Date.now() - started;
                if (touch && !box.hasClass('playing')) {
                    // autoplay refused: let a tap start it; if even the tap doesn't help, offer YouTube
                    if (!Trailer.tap && !Trailer.tapped && idleFor > 3500) Trailer.offer(key, sound, false);
                    if (Trailer.tapped && Date.now() - Trailer.tapped > 12000 && !Trailer.tap) Trailer.offer(key, sound, true);
                    return;
                }
                if (!box.hasClass('playing') && idleFor > 15000) return Trailer.stop();
                // keep catching covers that other plugins add later
                if (box.hasClass('playing') && ++tick % 4 === 0) Trailer.cover();
            }, 700);
        },

        /**
         * Clears everything that would cover the trailer: pictures (Lampa's backdrop, posters added by
         * other interface plugins, even fixed layers outside the page), picture backgrounds incl. ::before /
         * ::after, and page-sized dark layers. Buttons and text stay; only their backgrounds go.
         */
        cover: function () {
            var W = window.innerWidth, H = window.innerHeight;
            var box = Trailer.el && Trailer.el[0];
            var keep = '.head, .andr-bg, .andr-stage, .andr-trailer, .selectbox, .settings, .modal, .noty, .player, .notice';
            var solid = function (c) {
                var m = String(c || '').match(/rgba?\(([^)]+)\)/);
                if (!m) return false;
                var p = m[1].split(',');
                return p.length < 4 || parseFloat(p[3]) > 0.3;
            };
            $('body *').each(function () {
                var el = this;
                if (/^(SCRIPT|STYLE|IFRAME|svg|path)$/i.test(el.tagName) || el === box) return;
                var w = el.offsetWidth, h = el.offsetHeight;
                if (w < W * 0.45 || h < H * 0.35) return;
                if ($(el).closest(keep).length) return;
                var tag = el.tagName;
                if (tag === 'IMG' || tag === 'VIDEO' || tag === 'CANVAS' || tag === 'PICTURE') return $(el).addClass('andr-trailer-hide');
                var cs = window.getComputedStyle(el);
                var bgi = String(cs.backgroundImage || '');
                var huge = w >= W * 0.8 && h >= H * 0.5;
                if (bgi.indexOf('url(') >= 0 || (huge && (bgi.indexOf('gradient') >= 0 || solid(cs.backgroundColor)))) $(el).addClass('andr-trailer-nobg');
                ['::before', '::after'].forEach(function (p) {
                    var ps = window.getComputedStyle(el, p);
                    var pi = String(ps && ps.backgroundImage || '');
                    if (pi.indexOf('url(') >= 0 || (huge && (pi.indexOf('gradient') >= 0 || solid(ps.backgroundColor)))) $(el).addClass('andr-trailer-nopseudo');
                });
            });
        },

        /** No key or touch for a while: hide the page and show the trailer full screen; any input brings it back. */
        idle: function () {
            var wait = Math.max(0, Cfg.get().trailer_idle) * 1000;
            if (!wait) return;
            var arm = function () {
                clearTimeout(Trailer.idleTimer);
                Trailer.idleTimer = setTimeout(function () { if (Trailer.el && Trailer.here()) $('body').addClass('andr--trailer-full'); }, wait);
            };
            Trailer.wake = function (e) {
                if ($('body').hasClass('andr--trailer-full')) {
                    $('body').removeClass('andr--trailer-full');
                    // the first key only brings the page back
                    if (e && e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); }
                }
                arm();
            };
            window.addEventListener('keydown', Trailer.wake, true);
            window.addEventListener('mousemove', Trailer.wake, true);
            window.addEventListener('touchstart', Trailer.wake, true);
            window.addEventListener('wheel', Trailer.wake, true);
            arm();
        },

        stop: function () {
            Trailer.seq++;
            clearTimeout(Trailer.idleTimer);
            if (Trailer.wake) {
                window.removeEventListener('keydown', Trailer.wake, true);
                window.removeEventListener('mousemove', Trailer.wake, true);
                window.removeEventListener('touchstart', Trailer.wake, true);
                window.removeEventListener('wheel', Trailer.wake, true);
                Trailer.wake = null;
            }
            $('.andr-trailer-hide, .andr-trailer-nobg, .andr-trailer-nopseudo').removeClass('andr-trailer-hide andr-trailer-nobg andr-trailer-nopseudo');
            $('body').removeClass('andr--trailer-full');
            clearTimeout(Trailer.timer);
            clearInterval(Trailer.watch);
            if (Trailer.onMessage) window.removeEventListener('message', Trailer.onMessage);
            Trailer.onMessage = null;
            $('body').removeClass('andr--trailer');
            if (Trailer.tap) { Trailer.tap.remove(); Trailer.tap = null; }
            Trailer.tapped = 0;
            if (Trailer.el) {
                var el = Trailer.el;
                Trailer.el = null;
                el.find('iframe').attr('src', 'about:blank');
                el.remove();
            }
        }
    };

    /* =====================================================================
       Film / series page: cinematic layout with the title logo and ratings
       ===================================================================== */

    var FullPage = {
        /** The buttons (Watch, sources, plugins) must always be on screen: shrink the top part step by step until they fit. */
        fit: function (root, tries) {
            var btns = root.find('.full-start-new__buttons')[0];
            if (!btns || !root.closest('body').length) return;
            // while the page is still sliding / fading in, positions are wrong: wait for it to settle
            var moving = false;
            for (var el = root[0]; el && el !== document.body; el = el.parentNode) {
                var cs = window.getComputedStyle(el);
                if ((cs.transform && cs.transform !== 'none') || parseFloat(cs.opacity) < 1) { moving = true; break; }
            }
            if (moving || !btns.getBoundingClientRect().height) {
                tries = (tries || 0) + 1;
                if (tries < 40) setTimeout(function () { FullPage.fit(root, tries); }, 250);
                return;
            }
            // measured again a few times while the page settles; the last measure wins
            var room = function () {
                var r = btns.getBoundingClientRect();
                return !r.height || r.bottom <= window.innerHeight - 16;
            };
            root.removeClass('andr-full--tight andr-full--tighter andr-full--tightest');
            if (room()) return;
            root.addClass('andr-full--tight');
            if (room()) return;
            root.addClass('andr-full--tighter');
            if (room()) return;
            root.addClass('andr-full--tightest');
        },

        init: function () {
            Lampa.Listener.follow('full', function (e) {
                if (e.type !== 'complite' || !Theme.enabled()) return;
                try { FullPage.decorate(e); } catch (err) { console.log('ANDRPROD', 'full', err); }
                try { Trailer.start(e); } catch (err) { console.log('ANDRPROD', 'trailer', err); }
            });
        },

        decorate: function (e) {
            var render = $(e.object && e.object.activity ? e.object.activity.render() : []);
            var movie = e.data && e.data.movie;
            var root = render.find('.full-start-new');
            if (!movie || !root.length || root.hasClass('andr-full')) return;
            root.addClass('andr-full');

            // some layouts (mobile) render no backdrop of their own: add the film still behind the page
            if (!render.find('.full-start__background').length) {
                var still = backdrop(movie, 'w1280');
                if (still) {
                    var bg = $('<div class="andr-full__bg"></div>');
                    root.prepend(bg);
                    var pic = new Image();
                    pic.onload = function () { bg.css('background-image', 'url("' + still + '")').addClass('loaded'); };
                    pic.src = still;
                }
            }

            // the official logo instead of the text title
            var title = root.find('.full-start-new__title');
            if (Cfg.get().full_logo) titleLogo(movie, 'w500', function (url) {
                var img = $('<img class="andr-full__logo" alt="">');
                img.on('load', function () { title.addClass('andr-full__title--logo').empty().append(img); FullPage.fit(root); });
                img.attr('src', url);
            });

            // ratings: colour the stock TMDB badge, fill IMDb / KP when known
            var line = root.find('.full-start-new__rate-line');
            line.find('.rate--tmdb').addClass(voteClass(movie.vote_average));
            var quality = movie.release_quality || movie.quality;
            if (quality && !line.find('.andr-full__q').length) line.prepend('<div class="andr-full__q">' + esc(quality) + '</div>');
            Ratings.get(movie, function (r) {
                if (r.imdb) line.find('.rate--imdb').removeClass('hide').addClass(voteClass(r.imdb)).children().first().text(r.imdb);
                if (r.kp) line.find('.rate--kp').removeClass('hide').addClass(voteClass(r.kp)).children().first().text(r.kp);
            });

            // a short synopsis right under the title, like a streaming service
            var already = movie.overview && root.text().indexOf(String(movie.overview).slice(0, 60)) >= 0;
            if (movie.overview && !already && !root.find('.andr-full__descr').length) {
                $('<div class="andr-full__descr"></div>').text(movie.overview).insertAfter(root.find('.full-start-new__details'));
            }

            // ratings, reactions and plugin buttons arrive later: check again
            [300, 2000, 5000].forEach(function (t) { setTimeout(function () { FullPage.fit(root); }, t); });
            root.on('hover:focus', '.full-start__button', function () {
                var b = root.find('.full-start-new__buttons')[0];
                if (b && b.getBoundingClientRect().bottom > window.innerHeight - 16) FullPage.fit(root);
            });
        }
    };

    /* =====================================================================
       Lampa settings section
       ===================================================================== */

    var Settings = {
        open: function () { openSettings('andrprod'); },

        restart: function () {
            try { Lampa.Noty.show(tr('andr_s_restart')); } catch (e) { }
            setTimeout(function () { window.location.reload(); }, 700);
        },

        init: function (off) {
            var api = Lampa.SettingsApi;
            if (!api) return;

            api.addComponent({ component: 'andrprod', name: 'ANDRPROD', icon: I.logo });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_enabled', type: 'trigger', 'default': true },
                field: { name: tr('andr_s_enable'), description: 'ANDRPROD v' + VERSION + ' · ' + tr('andr_s_enable_text') },
                // restart instead of tearing the interface down live: nothing half-built can stay on screen
                onChange: function () { Settings.restart(); }
            });
            if (off) return;

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_perf', type: 'select', values: { auto: tr('andr_perf_auto'), beauty: tr('andr_perf_beauty'), fast: tr('andr_perf_fast'), turbo: tr('andr_perf_turbo') }, 'default': 'auto' },
                field: { name: tr('andr_perf'), description: tr('andr_perf_text') },
                onChange: function (v) { Perf.set(typeof v === 'string' ? v : Perf.mode()); Theme.apply(); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_profile', type: 'button' },
                field: { name: tr('andr_s_open_profile') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('profile'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_custom', type: 'button' },
                field: { name: tr('andr_s_open_custom') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('customize'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_icons', type: 'button' },
                field: { name: tr('andr_cz_icons'), description: tr('andr_s_icons_text') },
                onChange: function () { Lampa.Controller.toggle('content'); Customize.tab = 'icons'; ProfilePage.open('customize'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_tonight', type: 'button' },
                field: { name: tr('andr_tonight') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('tonight'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_open_plugins', type: 'button' },
                field: { name: tr('andr_s_plugins') },
                onChange: function () { Lampa.Controller.toggle('content'); ProfilePage.open('plugins'); }
            });

            api.addParam({
                component: 'andrprod',
                param: { name: 'andrprod_region', type: 'select', values: { UA: 'Україна (UA)', US: 'USA (US)', PL: 'Polska (PL)', DE: 'Deutschland (DE)', KZ: 'Қазақстан (KZ)', RU: 'Россия (RU)', GB: 'United Kingdom (GB)' }, 'default': 'UA' },
                field: { name: tr('andr_s_region') },
                onChange: function () { sset('andrprod_provider_region', {}); }
            });

        }
    };

    /* =====================================================================
       Boot
       ===================================================================== */

    function start() {
        Boot.finish();
        addLang();
        // interface off: stock Lampa only, plus the switch to turn it back on
        if (!Theme.enabled()) {
            Settings.init(true);
            return;
        }
        Theme.init();
        Stage.init();
        Head.build();
        registerRows();
        hideForeignRows();
        lockMenu();
        decorateLines();
        FullPage.init();
        Settings.init();
        PluginManager.warn();

        Lampa.Component.add('andr_showcase', Showcase.component);
        Lampa.Component.add('andr_picker', Picker.component);
        Lampa.Component.add('andr_services', Tiles.component);
        Lampa.Component.add('andr_profile', ProfilePage.component);
        Lampa.Component.add('andr_twitch', TwitchPage.component);

        Lampa.Listener.follow('activity', function (e) {
            if (e.type === 'start') {
                Preview.stop();
                Head.active(e.object);
                if (Layout.changed && e.component === 'main') {
                    Layout.changed = false;
                    setTimeout(function () { Lampa.Activity.refresh && Lampa.Activity.refresh(); }, 50);
                }
            }
        });

        try { if (Lampa.Player && Lampa.Player.listener) Lampa.Player.listener.follow('start', function () { Preview.stop(); }); } catch (e) { }
        var active = Lampa.Activity.active();
        if (active) Head.active(active);

        // Per-profile appearance: re-apply when the CUB profile changes.
        Lampa.Listener.follow('profile', function () { Theme.apply(); Head.updateAvatar(); });
        if (Lampa.Storage.listener) Lampa.Storage.listener.follow('change', function (e) {
            if (e.name === 'account') { Theme.apply(); Head.updateAvatar(); }
            if (e.name === 'andrprod_enabled' && !Theme.enabled()) Settings.restart();
        });

        window.ANDRPROD = {
            version: VERSION,
            config: Cfg,
            profile: Profile,
            platforms: PLATFORMS,
            openProfile: ProfilePage.open,
            openCustomize: Customize.open,
            openTwitch: Twitch.openPage,
            openShowcase: Showcase.open,
            /** Lets other plugins register their own platform source: fn(done) → done({results}) */
            registerPlatform: function (pf, loader) {
                PLATFORMS.push(pf);
                Lampa.ContentRows.add({
                    name: 'andr_pf_' + pf.key, title: tr('andr_popular_on') + ' ' + pf.title, index: 6 + PLATFORMS.length, screen: ['main'],
                    call: function () {
                        return function (call) {
                            loader(function (res) {
                                if (res && res.results && res.results.length) call({ title: tr('andr_popular_on') + ' ' + pf.title, results: res.results, andr_brand: pf.key });
                                else call(Platforms.statusRow(pf, tr('andr_pf_nodata_title'), tr('andr_pf_nodata_text')));
                            });
                        };
                    }
                });
            }
        };
    }

    Boot.run();

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
