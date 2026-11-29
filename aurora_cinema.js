/*!
 * AURORA CINEMA — premium interface for Lampa
 * Version: 3.0.0
 *
 * Интерфейс, встроенный в саму Lampa (без отдельного меню):
 *  - оформление AURORA для штатного главного меню, шапки, карточек, рядов,
 *    страницы фильма (кинофон, логотип вместо названия, студии), селектов и настроек;
 *  - «Главная» Lampa заменяется главной AURORA (динамический баннер, ряды);
 *  - пункты главного меню «Фильмы», «Сериалы», «Аниме», «Мультфильмы», «Поиск»
 *    открывают экраны AURORA (фильтры, сортировка, подгрузка, экранная клавиатура);
 *  - в главное меню Lampa добавлен пункт «Коллекции».
 *
 * Данные: TMDB через встроенные в Lampa Lampa.TMDB / Lampa.Reguest
 * (учитываются прокси TMDB из настроек Lampa). Избранное, история и
 * «Продолжить просмотр» берутся из Lampa.Favorite / Lampa.Timeline.
 * Коллекции и история поиска хранятся через Lampa.Storage.
 *
 * Код намеренно написан на ES5 (var, function) для старых ТВ-браузеров
 * (webOS 3+, Tizen 2.4+, Android TV WebView).
 */
(function () {
    'use strict';

    if (window.aurora_cinema_ready) return;
    window.aurora_cinema_ready = true;

    var VERSION   = '3.0.0';
    var COMPONENT = 'aurora_cinema';
    var NS        = 'aurora_';

    /* ==================================================================
     *  Утилиты
     * ================================================================== */

    function log() {
        try {
            var args = Array.prototype.slice.call(arguments);
            args.unshift('[AURORA]');
            console.log.apply(console, args);
        } catch (e) {}
    }

    function esc(str) {
        return String(str === null || str === undefined ? '' : str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function extend(target) {
        for (var i = 1; i < arguments.length; i++) {
            var src = arguments[i];
            if (!src) continue;
            for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
        }
        return target;
    }

    function isArray(a) { return Object.prototype.toString.call(a) === '[object Array]'; }

    function clone(obj) {
        try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return obj; }
    }

    function dom(html) {
        var d = document.createElement('div');
        d.innerHTML = String(html).replace(/^\s+|\s+$/g, '');
        return d.firstChild;
    }

    function qs(root, sel) { return root ? root.querySelector(sel) : null; }

    function toArray(list) {
        var r = [];
        if (!list) return r;
        for (var i = 0; i < list.length; i++) r.push(list[i]);
        return r;
    }

    function addClass(el, c) { if (el && el.classList) el.classList.add(c); }
    function removeClass(el, c) { if (el && el.classList) el.classList.remove(c); }
    function toggleClass(el, c, s) { if (el && el.classList) { if (s) el.classList.add(c); else el.classList.remove(c); } }

    function empty(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }

    /* Удаление DOM вместе с jQuery-обработчиками (hover:*), чтобы не было утечек */
    function removeNode(el) {
        if (!el) return;
        try {
            if (window.$) window.$(el).remove();
            else if (el.parentNode) el.parentNode.removeChild(el);
        } catch (e) {
            if (el.parentNode) el.parentNode.removeChild(el);
        }
    }

    function cleanNode(el) {
        if (!el) return;
        try {
            if (window.$) window.$(el).empty();
            else empty(el);
        } catch (e) { empty(el); }
    }

    function on(el, name, fn) {
        if (window.$) window.$(el).on(name, fn);
        else el.addEventListener(name, fn);
    }

    function debounce(fn, ms) {
        var timer = null;
        var f = function () {
            var args = arguments, self = this;
            clearTimeout(timer);
            timer = setTimeout(function () { timer = null; fn.apply(self, args); }, ms);
        };
        f.cancel = function () { clearTimeout(timer); timer = null; };
        return f;
    }

    function yearOf(item) {
        var d = item.release_date || item.first_air_date || '';
        return d ? String(d).slice(0, 4) : '';
    }

    function titleOf(item) {
        return item.title || item.name || item.original_title || item.original_name || '';
    }

    function typeOf(item) {
        if (item.media_type === 'tv' || item.media_type === 'movie' || item.media_type === 'person') return item.media_type;
        if (item.method === 'tv' || item.method === 'movie') return item.method;
        if (item.original_name || item.first_air_date || item.number_of_seasons || (item.name && !item.title)) return 'tv';
        return 'movie';
    }

    function keyOf(item) { return typeOf(item) + ':' + item.id; }

    function initials(text) {
        var parts = String(text || '?').replace(/[^\wА-Яа-яЁё\s]/g, ' ').split(/\s+/).filter(function (a) { return a; });
        var r = (parts[0] || '?').charAt(0) + (parts[1] ? parts[1].charAt(0) : '');
        return r.toUpperCase();
    }

    function hue(str) {
        var h = 0;
        str = String(str);
        for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
        return h;
    }

    function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    function lampaReady() {
        return !!(window.Lampa && Lampa.Storage && Lampa.Controller && Lampa.Activity && Lampa.Component);
    }

    function storageField(name, def) {
        try {
            var v = Lampa.Storage.field(name);
            return v === undefined || v === null || v === '' || v === 'undefined' || v === 'null' ? def : v;
        } catch (e) { return def; }
    }

    /* ==================================================================
     *  Локализация
     * ================================================================== */

    var DICT = {
        ru: {
            home: 'Главная', search: 'Поиск', movies: 'Фильмы', tv: 'Сериалы', cartoons: 'Мультфильмы',
            anime: 'Аниме', popular: 'Популярное', fresh: 'Новинки', top: 'Лучшие рейтинги', genres: 'Жанры',
            collections: 'Коллекции', favorites: 'Избранное', history: 'История', settings: 'Настройки',
            lampa_menu: 'Меню Lampa', recommended: 'Рекомендуем', recommended_for: 'Похоже на «{t}»',
            popular_movies: 'Популярные фильмы', popular_tv: 'Популярные сериалы', continue_watch: 'Продолжить просмотр',
            details: 'Подробнее', to_collection: 'В коллекцию', bookmark: 'В закладки', unbookmark: 'В закладках',
            next: 'Дальше', retry: 'Повторить', load_error: 'Не удалось загрузить данные', nothing: 'Ничего не найдено',
            reset: 'Сбросить', type: 'Тип', genre: 'Жанр', year: 'Год', sort: 'Сортировка', rating: 'Рейтинг',
            any: 'Любой', all: 'Все', sort_popular: 'Популярные', sort_rating: 'По рейтингу', sort_date: 'Сначала новые',
            sort_revenue: 'По сборам', sort_votes: 'По числу оценок', rating_from: 'от {n}', decade: '{n}-е',
            movie: 'Фильм', series: 'Сериал', results: 'Результатов: {n}', loading: 'Загрузка…',
            search_hint: 'Наберите название на экранной клавиатуре', search_history: 'История запросов',
            search_popular: 'Популярно сегодня', suggestions: 'Подсказки', persons: 'Персоны', in_library: 'В вашей библиотеке',
            clear_history: 'Очистить историю', system_keyboard: 'Системная клавиатура', search_everywhere: 'Искать в источниках Lampa',
            space: 'Пробел', clear: 'Очистить', find: 'Найти', create_collection: 'Создать коллекцию',
            collection_name: 'Название коллекции', rename: 'Переименовать', delete_collection: 'Удалить коллекцию',
            delete: 'Удалить', open: 'Открыть', move: 'Переместить', move_start: 'В начало', move_end: 'В конец',
            move_left: 'Сдвинуть влево', move_right: 'Сдвинуть вправо', move_to: 'Перенести в коллекцию…',
            remove_from_collection: 'Убрать из коллекции', remove_from_history: 'Удалить из истории',
            add_to_collection: 'Добавить в коллекцию', new_collection: 'Новая коллекция', items_count: '{n} шт.',
            collection_empty: 'Коллекция пуста. Добавляйте фильмы долгим нажатием OK на любой карточке.',
            collections_empty: 'Создайте первую коллекцию — например, «На выходные».',
            move_mode: 'Режим перемещения: стрелки — двигать, OK или Назад — готово',
            added_to: 'Добавлено в «{t}»', removed_from: 'Убрано из «{t}»', saved: 'Сохранено',
            confirm_delete: 'Удалить коллекцию «{t}»?', yes_delete: 'Да, удалить', cancel: 'Отмена',
            bookmarks_book: 'Закладки', bookmarks_like: 'Нравится', bookmarks_wath: 'Позже', favorites_empty: 'Здесь пока пусто',
            history_empty: 'История просмотров пуста', watched_eps: 'Серий: {n}', storage_error: 'Не удалось сохранить данные',
            settings_title: 'AURORA CINEMA', set_autostart: 'Открывать AURORA при запуске',
            set_autostart_descr: 'Заменяет стандартную главную страницу Lampa', set_fx: 'Качество эффектов',
            set_fx_descr: 'Для слабых телевизоров выберите «Облегчённое»', fx_auto: 'Автоматически', fx_high: 'Максимальное',
            fx_balanced: 'Сбалансированное', fx_lite: 'Облегчённое', set_bg: 'Кинематографический фон',
            set_bg_descr: 'Фон из кадра фильма в фокусе', set_autoplay: 'Автосмена баннера',
            set_autoplay_descr: 'Перелистывать главный баннер каждые 10 секунд', genres_movie: 'Жанры фильмов',
            genres_tv: 'Жанры сериалов', no_source: 'Раздел недоступен: нет ответа от TMDB. Проверьте сеть или прокси TMDB в настройках Lampa.',
            page_of: 'Стр. {a} из {b}', now: 'Сейчас', sort_title: 'По названию', sort_manual: 'Вручную', sort_added: 'По дате добавления',
            exit_hint: 'Назад ещё раз — меню', person: 'Персона', recent: 'Недавние', trending: 'В тренде',
            set_theme: 'Оформление AURORA', set_theme_descr: 'Стиль AURORA для всей Lampa: меню, шапка, карточки, страница фильма',
            set_main: 'Главная AURORA', set_main_descr: 'Пункт «Главная» и стартовый экран Lampa открывают главную AURORA',
            set_menu: 'Разделы меню в стиле AURORA', set_menu_descr: '«Фильмы», «Сериалы», «Аниме», «Мультфильмы» и «Поиск» из главного меню открывают экраны AURORA'
        },
        en: {
            home: 'Home', search: 'Search', movies: 'Movies', tv: 'TV Shows', cartoons: 'Animation',
            anime: 'Anime', popular: 'Popular', fresh: 'New', top: 'Top rated', genres: 'Genres',
            collections: 'Collections', favorites: 'Favorites', history: 'History', settings: 'Settings',
            lampa_menu: 'Lampa menu', recommended: 'Recommended', recommended_for: 'Because you watched “{t}”',
            popular_movies: 'Popular movies', popular_tv: 'Popular TV shows', continue_watch: 'Continue watching',
            details: 'Details', to_collection: 'Add to collection', bookmark: 'Bookmark', unbookmark: 'Bookmarked',
            next: 'Next', retry: 'Retry', load_error: 'Failed to load data', nothing: 'Nothing found',
            reset: 'Reset', type: 'Type', genre: 'Genre', year: 'Year', sort: 'Sort', rating: 'Rating',
            any: 'Any', all: 'All', sort_popular: 'Popular', sort_rating: 'Top rated', sort_date: 'Newest',
            sort_revenue: 'Box office', sort_votes: 'Most voted', rating_from: '{n}+', decade: '{n}s',
            movie: 'Movie', series: 'Series', results: 'Results: {n}', loading: 'Loading…',
            search_hint: 'Type a title using the on-screen keyboard', search_history: 'Recent searches',
            search_popular: 'Trending today', suggestions: 'Suggestions', persons: 'People', in_library: 'In your library',
            clear_history: 'Clear history', system_keyboard: 'System keyboard', search_everywhere: 'Search in Lampa sources',
            space: 'Space', clear: 'Clear', find: 'Search', create_collection: 'Create collection',
            collection_name: 'Collection name', rename: 'Rename', delete_collection: 'Delete collection',
            delete: 'Delete', open: 'Open', move: 'Move', move_start: 'Move to start', move_end: 'Move to end',
            move_left: 'Move left', move_right: 'Move right', move_to: 'Move to collection…',
            remove_from_collection: 'Remove from collection', remove_from_history: 'Remove from history',
            add_to_collection: 'Add to collection', new_collection: 'New collection', items_count: '{n} items',
            collection_empty: 'This collection is empty. Long-press OK on any card to add titles.',
            collections_empty: 'Create your first collection — e.g. “Weekend”.',
            move_mode: 'Move mode: arrows to move, OK or Back when done',
            added_to: 'Added to “{t}”', removed_from: 'Removed from “{t}”', saved: 'Saved',
            confirm_delete: 'Delete collection “{t}”?', yes_delete: 'Yes, delete', cancel: 'Cancel',
            bookmarks_book: 'Bookmarks', bookmarks_like: 'Liked', bookmarks_wath: 'Later', favorites_empty: 'Nothing here yet',
            history_empty: 'Watch history is empty', watched_eps: 'Episodes: {n}', storage_error: 'Failed to save data',
            settings_title: 'AURORA CINEMA', set_autostart: 'Open AURORA on startup',
            set_autostart_descr: 'Replaces the default Lampa home screen', set_fx: 'Effects quality',
            set_fx_descr: 'Choose “Lite” for low-end TVs', fx_auto: 'Automatic', fx_high: 'Maximum',
            fx_balanced: 'Balanced', fx_lite: 'Lite', set_bg: 'Cinematic background',
            set_bg_descr: 'Backdrop of the focused title', set_autoplay: 'Banner autoplay',
            set_autoplay_descr: 'Rotate the hero banner every 10 seconds', genres_movie: 'Movie genres',
            genres_tv: 'TV genres', no_source: 'Section unavailable: TMDB did not respond. Check your network or the TMDB proxy in Lampa settings.',
            page_of: 'Page {a} of {b}', now: 'Now', sort_title: 'By title', sort_manual: 'Manual', sort_added: 'Recently added',
            exit_hint: 'Press Back again for menu', person: 'Person', recent: 'Recent', trending: 'Trending',
            set_theme: 'AURORA look', set_theme_descr: 'AURORA style for all of Lampa: menu, header, cards, title page',
            set_main: 'AURORA home', set_main_descr: 'The “Home” item and the start screen open the AURORA home',
            set_menu: 'AURORA menu sections', set_menu_descr: 'Movies, TV, Anime, Animation and Search from the main menu open AURORA screens'
        }
    };

    function langCode() {
        var l = storageField('language', 'ru');
        return (l === 'ru' || l === 'uk' || l === 'be' || l === 'bg') ? 'ru' : 'en';
    }

    function T(key, vars) {
        var d = DICT[langCode()] || DICT.ru;
        var s = d[key] || DICT.ru[key] || key;
        if (vars) for (var k in vars) s = s.split('{' + k + '}').join(vars[k]);
        return s;
    }

    /* ==================================================================
     *  Иконки (inline SVG, без внешних файлов)
     * ================================================================== */

    var ICON_PATHS = {
        home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
        movies: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
        tv: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m8 2 4 4 4-4"/>',
        cartoons: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/>',
        anime: '<path d="M12 2l2.6 6.4L21 9l-5 4.4L17.5 20 12 16.6 6.5 20 8 13.4 3 9l6.4-.6z"/>',
        popular: '<path d="M12 2c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3-1-3 0-6 1-8.5z"/>',
        fresh: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
        top: '<path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
        genres: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        collections: '<path d="M4 6h16M6 3h12M3 9h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
        favorites: '<path d="M6 3h12v18l-6-4-6 4z"/>',
        history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        play: '<path d="M7 4.5v15l12-7.5z"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
        next: '<path d="m9 5 7 7-7 7"/>',
        prev: '<path d="m15 5-7 7 7 7"/>',
        filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
        sort: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
        calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
        star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
        reset: '<path d="M4 4v6h6"/><path d="M4.5 15a8 8 0 1 0 1.9-8.3L4 10"/>',
        trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
        edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
        keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
        backspace: '<path d="M21 5H8l-6 7 6 7h13z"/><path d="m11 9 6 6M17 9l-6 6"/>',
        space: '<path d="M4 10v4h16v-4"/>',
        user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
        lang: '<path d="M4 5h9M8.5 3v2M6 5c0 4 3 7 6 8M11 5c0 4-3 8-7 9"/><path d="m13 21 4-9 4 9M14.5 18h5"/>'
    };

    function icon(name, cls) {
        return '<svg class="aur-ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || '') + '</svg>';
    }


    /* ==================================================================
     *  Дизайн-система AURORA
     *  Палитра: глубокий чёрный + midnight blue, неоновые фиолетовый,
     *  голубой и бирюзовый. Размеры в em — масштабируются вместе с
     *  настройкой «Размер интерфейса» Lampa и подходят для ТВ 1080p/4K.
     * ================================================================== */

    var CSS = [
        /* ---- Сцена (кинофон за интерфейсом Lampa) ---- */
        '.aurora-stage{position:fixed;left:0;top:0;right:0;bottom:0;z-index:1;pointer-events:none;opacity:0;transition:opacity .6s ease;overflow:hidden}',
        'body.aurora-theme .aurora-stage{opacity:1}',
        '.aurora-stage__img{position:absolute;left:0;top:0;width:100%;height:100%;background-size:cover;background-position:50% 20%;opacity:0;transition:opacity .9s ease}',
        '.aurora-stage__img.is-on{opacity:1}',
        '.aurora-stage__shade{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;transition:opacity .6s;background:linear-gradient(90deg,rgba(4,5,13,.96) 0%,rgba(4,5,13,.78) 30%,rgba(4,5,13,.25) 62%,rgba(4,5,13,.45) 100%),linear-gradient(0deg,rgba(4,5,13,1) 0%,rgba(4,5,13,.55) 32%,rgba(4,5,13,0) 62%)}',
        '.aurora-stage.is-active .aurora-stage__shade{opacity:1}',
        '.aurora-glow{position:absolute;border-radius:50%;opacity:.34}',
        '.aurora-glow--a{width:60em;height:40em;left:-14em;top:-22em;background:radial-gradient(closest-side,rgba(46,242,196,.55),rgba(46,242,196,0))}',
        '.aurora-glow--b{width:70em;height:44em;right:-20em;top:-18em;background:radial-gradient(closest-side,rgba(155,107,255,.6),rgba(155,107,255,0))}',
        '.aurora-glow--c{width:56em;height:36em;left:30%;bottom:-26em;background:radial-gradient(closest-side,rgba(79,141,255,.45),rgba(79,141,255,0))}',
        'body.aurora-fx-high .aurora-glow--a{animation:aurDriftA 26s ease-in-out infinite alternate}',
        'body.aurora-fx-high .aurora-glow--b{animation:aurDriftB 32s ease-in-out infinite alternate}',
        'body.aurora-fx-high .aurora-glow--c{animation:aurDriftC 38s ease-in-out infinite alternate}',
        '@keyframes aurDriftA{0%{transform:translate3d(0,0,0) scale(1)}100%{transform:translate3d(12em,6em,0) scale(1.15)}}',
        '@keyframes aurDriftB{0%{transform:translate3d(0,0,0) scale(1.1)}100%{transform:translate3d(-14em,8em,0) scale(.95)}}',
        '@keyframes aurDriftC{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(-10em,-6em,0)}}',
        'body.aurora-fx-lite .aurora-glow{display:none}',
        'body.aurora-theme.aurora-stage-on .background{opacity:.25}',

        /* ---- Экран AURORA внутри активности Lampa ---- */
        '.aur-root{position:relative;width:100%;overflow:hidden;color:var(--aur-text);',
        'font-family:"Manrope","Segoe UI","Roboto","Helvetica Neue",Arial,sans-serif;font-size:.74em;line-height:1.35;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}',
        '.aur-root *{box-sizing:border-box}',
        '.aur-ico{width:1.5em;height:1.5em;flex-shrink:0;display:block}',
        '.aur-bar{position:absolute;left:0;top:0;right:0;height:4.6em;padding:.6em 3em 0 2.6em;display:none;align-items:center;z-index:4}',
        '.aur-root.has-bar .aur-bar{display:flex}',
        '.aur-bar__sub{flex-grow:1;min-width:0;color:var(--aur-dim);font-size:1.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.aur-bar__actions{display:flex;align-items:center;flex-shrink:0;margin-left:1.5em}',
        '.aur-act{display:flex;align-items:center;height:2.9em;padding:0 1.15em;margin-left:.6em;border-radius:1.45em;background:var(--aur-glass);border:1px solid var(--aur-line);color:var(--aur-text);white-space:nowrap;cursor:pointer;max-width:20em}',
        '.aur-act .aur-ico{width:1.25em;height:1.25em}',
        '.aur-act__label{margin-left:.55em;font-weight:600;overflow:hidden;text-overflow:ellipsis}',
        '.aur-act__value{margin-left:.45em;color:var(--aur-teal);font-weight:700;overflow:hidden;text-overflow:ellipsis}',
        '.aur-act.is-on{border-color:rgba(46,242,196,.55)}',
        '.aur-act.aur-focus{background:#fff;color:#050714;border-color:#fff;box-shadow:0 0 0 .2em rgba(46,230,255,.5),0 .5em 2em rgba(79,141,255,.5)}',
        '.aur-act.aur-focus .aur-act__value{color:#4b2bd6}',
        '.aur-main{position:absolute;left:0;top:0;right:0;bottom:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
        '.aur-root.has-bar .aur-main{top:4.6em}',
        '.aur-main::-webkit-scrollbar,.aur-track::-webkit-scrollbar,.aur-pane::-webkit-scrollbar{display:none}',
        '.aur-nav-row{margin-top:0}',
        '.aur-chip--nav{height:3em;padding:0 1.4em;font-weight:700}',
        '.aur-chip--nav .aur-ico{width:1.3em;height:1.3em;opacity:1;color:var(--aur-teal)}',
        '.aur-chip--nav.aur-focus .aur-ico{color:#4b2bd6}',
        '.aur-page{padding:0 0 6em 0;opacity:1}',
        '.aur-root.is-home .aur-page{padding-top:0}',
        '.aur-page--fill{height:100%;padding-bottom:0}',
        '.aur-fx-high .aur-page.is-enter,.aur-fx-balanced .aur-page.is-enter{animation:aurPageIn .45s cubic-bezier(.2,.8,.2,1) both}',
        '@keyframes aurPageIn{0%{opacity:0;transform:translate3d(0,1.5em,0)}100%{opacity:1;transform:none}}',

        /* ---- Hero ---- */
        '.aur-hero{position:relative;min-height:27em;padding:3.2em 3em 1.2em 2.6em;max-width:62em}',
        '.aur-hero__kicker{display:inline-flex;align-items:center;font-size:.85em;font-weight:800;letter-spacing:.28em;text-transform:uppercase;color:var(--aur-teal)}',
        '.aur-hero__kicker:before{content:"";width:2.2em;height:.18em;margin-right:.8em;border-radius:.1em;background:var(--aur-grad)}',
        '.aur-hero__title{font-family:"Unbounded","Manrope",sans-serif;font-size:3.4em;font-weight:800;line-height:1.08;margin:.32em 0 .3em;letter-spacing:-.01em;',
        'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 .1em 1.2em rgba(0,0,0,.55)}',
        '.aur-hero__meta{display:flex;flex-wrap:wrap;align-items:center;color:var(--aur-dim);font-size:1.02em;margin-bottom:1em}',
        '.aur-hero__meta > span{margin-right:1.1em;display:inline-flex;align-items:center}',
        '.aur-hero__rate{color:#fff;font-weight:800;padding:.18em .6em;border-radius:.5em;background:linear-gradient(120deg,rgba(46,242,196,.3),rgba(155,107,255,.35));border:1px solid rgba(46,242,196,.45)}',
        '.aur-hero__text{font-size:1.08em;line-height:1.55;color:rgba(232,236,255,.82);max-width:44em;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;min-height:4.6em}',
        '.aur-hero__buttons{display:flex;margin-top:1.6em}',
        '.aur-hero__dots{display:flex;margin-top:1.4em}',
        '.aur-hero__dot{width:.55em;height:.55em;border-radius:.3em;margin-right:.5em;background:rgba(255,255,255,.22);transition:width .3s,background .3s}',
        '.aur-hero__dot.is-on{width:2.2em;background:var(--aur-grad)}',
        '.aur-fx-high .aur-hero.is-swap .aur-hero__info,.aur-fx-balanced .aur-hero.is-swap .aur-hero__info{animation:aurFade .55s ease both}',
        '@keyframes aurFade{0%{opacity:0;transform:translate3d(-1em,0,0)}100%{opacity:1;transform:none}}',
        '.aur-btn{display:inline-flex;align-items:center;height:3.3em;padding:0 1.5em;margin-right:.8em;border-radius:1.65em;background:var(--aur-glass);border:1px solid var(--aur-line);color:#fff;font-weight:700;font-size:1.02em;white-space:nowrap;cursor:pointer}',
        '.aur-btn .aur-ico{width:1.35em;height:1.35em;margin-right:.6em}',
        '.aur-btn--primary{background:linear-gradient(120deg,rgba(46,242,196,.9),rgba(79,141,255,.9) 55%,rgba(155,107,255,.95));border-color:transparent;color:#04050d}',
        '.aur-btn--icon{padding:0;width:3.3em;justify-content:center}',
        '.aur-btn--icon .aur-ico{margin:0}',
        '.aur-btn.aur-focus{background:#fff;color:#04050d;border-color:#fff;transform:scale(1.06);box-shadow:0 0 0 .22em rgba(46,230,255,.55),0 .8em 2.6em rgba(155,107,255,.55)}',
        '.aur-fx-high .aur-btn,.aur-fx-balanced .aur-btn{transition:transform .18s ease,box-shadow .18s ease}',

        /* ---- Ряды ---- */
        '.aur-section{position:relative;margin-top:1.6em}',
        '.aur-section__head{display:flex;align-items:baseline;padding:0 3em 0 2.6em;margin-bottom:.9em}',
        '.aur-section__title{font-size:1.42em;font-weight:800;letter-spacing:.01em}',
        '.aur-section__title:before{content:"";display:inline-block;width:.32em;height:.95em;margin-right:.6em;border-radius:.2em;background:var(--aur-grad);vertical-align:-.1em}',
        '.aur-section__count{margin-left:.8em;color:var(--aur-faint);font-weight:600}',
        '.aur-track{overflow-x:auto;overflow-y:hidden;padding:1.2em 3em 1.4em 2.6em;margin:-1.2em 0 -1.4em;scrollbar-width:none;display:flex;align-items:flex-start;position:relative}',
        '.aur-track > *{flex-shrink:0}',
        '.aur-track:after{content:"";flex-shrink:0;width:1.8em;height:1px}',
        '.aur-grid{display:flex;flex-wrap:wrap;padding:1.3em 2.2em 0 2.2em}',
        '.aur-msg{margin:1em 3em 0 2.6em;padding:1.6em 1.8em;border-radius:1.2em;background:var(--aur-glass);border:1px solid var(--aur-line);color:var(--aur-dim);font-size:1.05em;line-height:1.5;max-width:50em}',
        '.aur-msg .aur-btn{margin-top:1em}',
        '.aur-hint{margin:0 3em 1em 2.6em;color:var(--aur-dim)}',

        /* ---- Карточки ---- */
        '.aur-card{display:inline-block;position:relative;width:11.6em;margin-right:1.25em;cursor:pointer;white-space:normal}',
        '.aur-grid .aur-card{margin:0 .4em 1.8em .4em}',
        '.aur-card__media{position:relative;width:100%;padding-top:150%;border-radius:1.05em;overflow:hidden;background:linear-gradient(160deg,#151c45,#0a0f28);box-shadow:0 .6em 1.6em rgba(0,0,0,.45)}',
        '.aur-card--wide{width:21em}',
        '.aur-card--wide .aur-card__media{padding-top:56.25%}',
        '.aur-card__ph{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-family:"Unbounded","Manrope",sans-serif;font-size:2.2em;font-weight:800;color:rgba(255,255,255,.28)}',
        '.aur-card__img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;opacity:0}',
        '.aur-card__img.is-loaded{opacity:1}',
        '.aur-fx-high .aur-card__img,.aur-fx-balanced .aur-card__img{transition:opacity .35s ease}',
        '.aur-card__rate{position:absolute;top:.6em;left:.6em;padding:.18em .5em;border-radius:.5em;font-size:.82em;font-weight:800;background:rgba(4,5,13,.78);color:#fff;border:1px solid rgba(46,242,196,.4)}',
        '.aur-card__rate.is-low{border-color:rgba(255,140,120,.4)}',
        '.aur-card__type{position:absolute;top:.6em;right:.6em;padding:.18em .5em;border-radius:.5em;font-size:.72em;font-weight:800;letter-spacing:.08em;text-transform:uppercase;background:rgba(155,107,255,.85);color:#fff}',
        '.aur-card__progress{position:absolute;left:.7em;right:.7em;bottom:.7em;height:.32em;border-radius:.2em;background:rgba(255,255,255,.2);overflow:hidden}',
        '.aur-card__progress > div{height:100%;background:var(--aur-grad)}',
        '.aur-card__info{padding:.75em .2em 0}',
        '.aur-card__title{font-weight:700;font-size:1em;line-height:1.25;max-height:2.5em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
        '.aur-card__meta{color:var(--aur-faint);font-size:.86em;margin-top:.25em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '.aur-card.aur-focus .aur-card__media{box-shadow:0 0 0 .2em #fff,0 0 0 .42em rgba(46,230,255,.55),0 1.2em 3em rgba(155,107,255,.55)}',
        '.aur-card.aur-focus{transform:scale(1.07);z-index:3}',
        '.aur-card.aur-focus .aur-card__title{color:#fff}',
        '.aur-fx-high .aur-card,.aur-fx-balanced .aur-card{transition:transform .2s cubic-bezier(.2,.8,.2,1)}',
        '.aur-fx-high .aur-card.aur-focus .aur-card__media:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(115deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.22) 50%,rgba(255,255,255,0) 65%);background-size:250% 100%;animation:aurSheen 1.1s ease .05s 1 both}',
        '@keyframes aurSheen{0%{background-position:130% 0}100%{background-position:-60% 0}}',
        '.aur-card.is-moving .aur-card__media{box-shadow:0 0 0 .22em var(--aur-teal),0 0 2.4em rgba(46,242,196,.7)}',
        '.aur-card.is-moving:after{content:"\\2190  \\2192";position:absolute;left:0;right:0;top:40%;text-align:center;font-size:1.6em;font-weight:800;color:#fff;text-shadow:0 0 .6em #000}',
        '.aur-skel{display:inline-block;width:11.6em;margin-right:1.25em}',
        '.aur-skel__box{padding-top:150%;border-radius:1.05em;background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.04) 70%);background-size:300% 100%}',
        '.aur-fx-high .aur-skel__box,.aur-fx-balanced .aur-skel__box{animation:aurShimmer 1.4s linear infinite}',
        '@keyframes aurShimmer{0%{background-position:100% 0}100%{background-position:-100% 0}}',
        '.aur-skel__line{height:.9em;margin-top:.8em;width:75%;border-radius:.4em;background:rgba(255,255,255,.06)}',

        /* ---- Плитки (жанры, коллекции) ---- */
        '.aur-tile{display:inline-block;position:relative;width:17em;height:9.4em;margin:0 .4em 1.2em .4em;border-radius:1.2em;overflow:hidden;cursor:pointer;white-space:normal;vertical-align:top;',
        'background:linear-gradient(135deg,#283078,#0a0e24);border:1px solid var(--aur-line)}',
        '.aur-tile__name{position:absolute;left:1.1em;bottom:1em;right:1.1em;font-size:1.3em;font-weight:800;line-height:1.2;text-shadow:0 .1em .6em rgba(0,0,0,.5)}',
        '.aur-tile__sub{position:absolute;left:1.4em;top:1.1em;font-size:.85em;color:rgba(255,255,255,.75);font-weight:700;letter-spacing:.06em}',
        '.aur-tile__mosaic{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;opacity:.55}',
        '.aur-tile__mosaic > div{flex:1;background-size:cover;background-position:50% 30%}',
        '.aur-tile__shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(0deg,rgba(4,5,13,.92),rgba(4,5,13,.1) 75%)}',
        '.aur-tile--create{background:transparent;border:.14em dashed rgba(160,180,255,.35);display:inline-flex;align-items:center;justify-content:center;flex-direction:column;color:var(--aur-dim)}',
        '.aur-tile--create .aur-ico{width:2.4em;height:2.4em;margin-bottom:.4em}',
        '.aur-tile--create .aur-tile__label{font-weight:700}',
        '.aur-tile.aur-focus{transform:scale(1.05);box-shadow:0 0 0 .2em #fff,0 0 0 .42em rgba(46,230,255,.55),0 1em 2.6em rgba(155,107,255,.5);z-index:3}',
        '.aur-tile.is-moving{box-shadow:0 0 0 .22em var(--aur-teal),0 0 2.4em rgba(46,242,196,.7)}',
        '.aur-fx-high .aur-tile,.aur-fx-balanced .aur-tile{transition:transform .2s ease}',

        /* ---- Чипы ---- */
        '.aur-chip{display:inline-flex;align-items:center;height:2.7em;padding:0 1.2em;margin-right:.7em;border-radius:1.35em;background:var(--aur-glass);border:1px solid var(--aur-line);color:var(--aur-text);font-weight:600;white-space:nowrap;cursor:pointer;vertical-align:top}',
        '.aur-chip .aur-ico{width:1.1em;height:1.1em;margin-right:.5em;opacity:.7}',
        '.aur-chip.aur-focus{background:#fff;color:#04050d;border-color:#fff;box-shadow:0 0 0 .2em rgba(46,230,255,.5)}',
        '.aur-person{display:inline-block;width:9em;margin-right:1.2em;text-align:center;cursor:pointer;white-space:normal;vertical-align:top}',
        '.aur-person__photo{position:relative;width:8em;height:8em;margin:0 auto;border-radius:50%;overflow:hidden;background:linear-gradient(160deg,#1a2250,#0a0f28)}',
        '.aur-person__photo .aur-card__img{border-radius:50%}',
        '.aur-person__name{margin-top:.7em;font-weight:700;line-height:1.25;max-height:2.5em;overflow:hidden}',
        '.aur-person.aur-focus .aur-person__photo{box-shadow:0 0 0 .2em #fff,0 0 0 .42em rgba(46,230,255,.55)}',

        /* ---- Поиск ---- */
        '.aur-search{display:flex;padding:0 2.4em 0 2.6em;height:100%}',
        '.aur-kb{width:31em;flex-shrink:0;padding-top:.4em}',
        '.aur-kb__field{display:flex;align-items:center;height:3.6em;padding:0 1.2em;border-radius:1.1em;margin-bottom:1em;background:var(--aur-glass-solid);border:1px solid rgba(46,230,255,.35);box-shadow:0 0 2em rgba(46,230,255,.12) inset}',
        '.aur-kb__field .aur-ico{color:var(--aur-cyan)}',
        '.aur-kb__value{margin-left:.8em;font-size:1.3em;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-grow:1}',
        '.aur-kb__value.is-empty{color:var(--aur-faint);font-weight:500;font-size:1.02em}',
        '.aur-kb__caret{display:inline-block;width:.12em;height:1.1em;margin-left:.1em;background:var(--aur-cyan);vertical-align:-.15em}',
        '.aur-fx-high .aur-kb__caret,.aur-fx-balanced .aur-kb__caret{animation:aurBlink 1s steps(1) infinite}',
        '@keyframes aurBlink{50%{opacity:0}}',
        '.aur-kb__row{display:flex;margin-bottom:.45em}',
        '.aur-key{flex:1;height:2.55em;margin-right:.4em;border-radius:.7em;display:flex;align-items:center;justify-content:center;background:rgba(20,28,66,.6);border:1px solid var(--aur-line);font-weight:700;font-size:1.02em;cursor:pointer;min-width:0}',
        '.aur-key:last-child{margin-right:0}',
        '.aur-key .aur-ico{width:1.3em;height:1.3em}',
        '.aur-key--wide{flex:2.4}',
        '.aur-key--accent{background:linear-gradient(120deg,rgba(46,242,196,.35),rgba(155,107,255,.4))}',
        '.aur-key.aur-focus{background:#fff;color:#04050d;border-color:#fff;box-shadow:0 0 0 .18em rgba(46,230,255,.55)}',
        '.aur-pane{flex-grow:1;min-width:0;margin-left:2em;overflow:hidden;position:relative;height:100%}',
        '.aur-pane .aur-section{margin-top:2.2em}',
        '.aur-pane .aur-section:first-child{margin-top:.4em}',
        '.aur-pane .aur-section__head,.aur-pane .aur-msg,.aur-pane .aur-hint{padding-left:0;margin-left:0}',
        '.aur-pane .aur-track{padding-left:.2em;margin-left:-.2em}',

        /* ---- Подсказка режима перемещения ---- */
        '.aur-banner{position:absolute;left:50%;bottom:2.2em;z-index:9;transform:translateX(-50%);padding:.9em 1.6em;border-radius:1.4em;background:var(--aur-glass-solid);border:1px solid rgba(46,242,196,.5);font-weight:700;box-shadow:0 1em 3em rgba(0,0,0,.6);white-space:nowrap}',

        /* ---- Облегчённый режим ---- */
        '.aur-fx-lite .aur-card.aur-focus,.aur-fx-lite .aur-tile.aur-focus,.aur-fx-lite .aur-btn.aur-focus{transform:none}',
        '.aur-fx-lite .aur-card__media{box-shadow:none}',
        '.aur-fx-lite .aur-bg__img{transition:none}',

        /* ==== Тема AURORA для штатного интерфейса Lampa ==== */
        'body.aurora-theme{background:#04050d}',
        'body.aurora-theme .background__fade{background:#04050d}',

        /* главное меню */
        'body.aurora-theme .wrap__left{background:linear-gradient(180deg,rgba(10,15,40,.94),rgba(5,7,20,.96));border-right:1px solid var(--aur-line);box-shadow:1.5em 0 4em rgba(0,0,0,.45)}',
        'body.aurora-theme.aurora-fx-high .wrap__left{background:linear-gradient(180deg,rgba(14,20,52,.62),rgba(6,9,26,.7));-webkit-backdrop-filter:blur(20px) saturate(140%);backdrop-filter:blur(20px) saturate(140%)}',
        'body.aurora-theme .menu__item{color:var(--aur-dim);border-radius:1.1em;transition:background-color .15s,color .15s}',
        'body.aurora-theme .menu__item.focus,body.aurora-theme .menu__item.traverse,body.aurora-theme .menu__item.hover{background:var(--aur-grad-light);color:#050714;box-shadow:0 .4em 1.8em rgba(79,141,255,.45)}',
        'body.aurora-theme .menu__item.focus .menu__ico [stroke],body.aurora-theme .menu__item.traverse .menu__ico [stroke],body.aurora-theme .menu__item.hover .menu__ico [stroke]{stroke:#050714}',
        'body.aurora-theme .menu__item.focus .menu__ico [fill],body.aurora-theme .menu__item.traverse .menu__ico [fill],body.aurora-theme .menu__item.hover .menu__ico [fill]{fill:#050714}',
        'body.aurora-theme .menu__item.focus .menu__ico [fill="none"],body.aurora-theme .menu__item.traverse .menu__ico [fill="none"],body.aurora-theme .menu__item.hover .menu__ico [fill="none"]{fill:none}',
        'body.aurora-theme .menu__text{font-weight:600}',
        'body.aurora-theme .menu__split{border-top-color:var(--aur-line)}',

        /* шапка */
        'body.aurora-theme .head__body{background:linear-gradient(180deg,rgba(4,5,13,.92) 0%,rgba(4,5,13,.55) 70%,rgba(4,5,13,0) 100%)}',
        'body.aurora-theme .head__title{font-weight:700;letter-spacing:.02em}',
        'body.aurora-theme .head__action{border-radius:50%;transition:background-color .15s}',
        'body.aurora-theme .head__action.focus,body.aurora-theme .head__action.hover{background:var(--aur-grad-light);color:#050714;box-shadow:0 0 0 .15em rgba(46,230,255,.45)}',
        'body.aurora-theme .head__logo-icon img{filter:drop-shadow(0 0 .5em rgba(46,230,255,.6)) hue-rotate(140deg)}',

        /* ряды и карточки Lampa */
        'body.aurora-theme .items-line__title{font-weight:800;letter-spacing:.01em}',
        'body.aurora-theme .items-line__title:before{content:"";display:inline-block;width:.3em;height:.9em;margin-right:.55em;border-radius:.2em;background:var(--aur-grad);vertical-align:-.08em}',
        'body.aurora-theme .card__view{border-radius:1.1em}',
        'body.aurora-theme .card__img{border-radius:1.1em}',
        'body.aurora-theme .card.focus .card__view::after,body.aurora-theme .card.hover .card__view::after{border-color:#fff;border-radius:1.5em;box-shadow:0 0 0 .2em rgba(46,230,255,.55),0 1em 2.6em rgba(155,107,255,.5)}',
        'body.aurora-theme .card__vote{background:rgba(4,5,13,.8);border-radius:.5em;border:1px solid rgba(46,242,196,.4)}',
        'body.aurora-theme .card--tv .card__type{background:#8b5cf6}',
        'body.aurora-theme .card__title{font-weight:700}',

        /* кнопки */
        'body.aurora-theme .full-start__button{background:rgba(16,22,52,.6);border:1px solid var(--aur-line);border-radius:1.4em}',
        'body.aurora-theme .full-start__button.focus{background:var(--aur-grad-light);color:#050714;border-color:transparent;box-shadow:0 0 0 .18em rgba(46,230,255,.55),0 .8em 2.4em rgba(155,107,255,.5)}',
        'body.aurora-theme .simple-button,body.aurora-theme .button{border-radius:1.2em}',
        'body.aurora-theme .simple-button.focus,body.aurora-theme .button.focus{background:var(--aur-grad-light);color:#050714}',

        /* страница фильма */
        'body.aurora-theme .full-start-new.aur-full{min-height:calc(100vh - 6em);display:flex;flex-direction:column;justify-content:flex-end}',
        'body.aurora-theme .aur-full .full-start-new__left{display:none}',
        'body.aurora-theme .aur-full .full-start-new__right{max-width:48em}',
        'body.aurora-theme .aur-full .full-start-new__title{font-weight:800;text-shadow:0 .1em 1.2em rgba(0,0,0,.6)}',
        'body.aurora-theme .aur-full .full-start-new__title.aur-has-logo{margin-bottom:.6em}',
        '.aur-full__logo{display:block;max-width:22em;max-height:7.5em;width:auto;height:auto;filter:drop-shadow(0 .2em .8em rgba(0,0,0,.65))}',
        '.aur-full__type{display:inline-block;padding:.1em .6em;margin-right:.6em;border-radius:.5em;background:linear-gradient(120deg,rgba(46,242,196,.3),rgba(155,107,255,.35));border:1px solid rgba(46,242,196,.45);color:#fff;font-weight:700}',
        '.aur-full__studios{display:flex;flex-wrap:wrap;align-items:center;margin:.2em 0 .9em}',
        '.aur-studio{display:flex;align-items:center;height:2.2em;padding:.3em .8em;margin:0 .6em .4em 0;border-radius:1.1em;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18)}',
        '.aur-studio img{max-height:1.5em;max-width:7em;filter:brightness(0) invert(1)}',
        '.aur-studio.is-text{font-weight:700;font-size:.9em}',
        '.aur-full__descr{max-width:42em;margin:.8em 0 .4em;font-size:1.05em;line-height:1.5;color:rgba(232,236,255,.78);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}',
        'body.aurora-theme .aur-full .full-start__rate{border-radius:.6em}',
        'body.aurora-theme .aur-full .full-start-new__details{color:rgba(232,236,255,.8)}',

        /* выпадающие списки, настройки, модальные окна */
        'body.aurora-theme .selectbox__content,body.aurora-theme .settings__content,body.aurora-theme .modal__content{background:linear-gradient(180deg,#0d1334,#070a1d);border-left:1px solid var(--aur-line)}',
        'body.aurora-theme .modal__content{border:1px solid var(--aur-line);border-radius:1.4em}',
        'body.aurora-theme .selectbox-item.focus,body.aurora-theme .settings-folder.focus,body.aurora-theme .settings-param.focus{background:var(--aur-grad-light)!important;color:#050714}',
        'body.aurora-theme .selectbox-item.focus .selectbox-item__subtitle,body.aurora-theme .settings-param.focus .settings-param__descr,body.aurora-theme .settings-param.focus .settings-param__value{color:#2a2f55;opacity:1}',
        'body.aurora-theme .settings-folder.focus .settings-folder__icon svg,body.aurora-theme .settings-folder.focus .settings-folder__icon img{filter:invert(1)}',
        'body.aurora-theme .noty{background:linear-gradient(120deg,#2ef2c4,#4f8dff 55%,#9b6bff);color:#04050d;font-weight:700}',

        /* ---- Мобильные / узкие экраны ---- */
        '@media (max-width:900px){.aur-root{font-size:.66em}.aur-hero{min-height:22em;padding-top:2em}.aur-hero__title{font-size:2.4em}.aur-kb{width:24em}}',
        '@media (max-width:640px){.aur-search{flex-direction:column}.aur-kb{width:100%}.aur-pane{margin-left:0;margin-top:1em}.aur-bar__actions{overflow:hidden}}'
    ].join('\n');

    var FONTS_URL = 'https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Unbounded:wght@700;800&display=swap';

    /* Палитра подставляется в CSS при внедрении: CSS-переменные не
     * поддерживаются старыми ТВ-браузерами (webOS 3 / Chromium 38). */
    var PALETTE = {
        'aur-bg': '#04050d', 'aur-night': '#0a1030', 'aur-deep': '#070b1f',
        'aur-violet': '#9b6bff', 'aur-blue': '#4f8dff', 'aur-cyan': '#2ee6ff', 'aur-teal': '#2ef2c4',
        'aur-text': '#eef1ff', 'aur-dim': 'rgba(222,228,255,.66)', 'aur-faint': 'rgba(222,228,255,.38)',
        'aur-glass': 'rgba(16,22,52,.55)', 'aur-glass-solid': 'rgba(12,17,42,.92)', 'aur-line': 'rgba(160,180,255,.14)',
        'aur-grad': 'linear-gradient(120deg,#2ef2c4 0%,#4f8dff 45%,#9b6bff 100%)',
        'aur-grad-light': 'linear-gradient(120deg,#c9fff2 0%,#bcd3ff 50%,#e3d2ff 100%)'
    };

    function compileCss(css) {
        return css.replace(/var\(--([a-z-]+)\)/g, function (m, name) {
            return PALETTE[name] !== undefined ? PALETTE[name] : m;
        });
    }

    function injectStyles(fx) {
        if (!document.getElementById('aurora-cinema-css')) {
            var st = document.createElement('style');
            st.id = 'aurora-cinema-css';
            st.type = 'text/css';
            st.appendChild(document.createTextNode(compileCss(CSS)));
            (document.head || document.body).appendChild(st);
        }
        /* Шрифты — необязательное улучшение. Без сети остаётся системный шрифт. */
        if (fx !== 'lite' && !document.getElementById('aurora-cinema-fonts')) {
            try {
                var link = document.createElement('link');
                link.id = 'aurora-cinema-fonts';
                link.rel = 'stylesheet';
                link.href = FONTS_URL;
                (document.head || document.body).appendChild(link);
            } catch (e) {}
        }
    }

    /* ==================================================================
     *  Кэш ответов (в памяти, LRU + TTL) — общий для всех экранов
     * ================================================================== */

    var Cache = {
        max: 160,
        map: {},
        order: [],
        get: function (key) {
            var rec = this.map[key];
            if (!rec) return null;
            if (rec.expire < Date.now()) { this.drop(key); return null; }
            return rec.value;
        },
        set: function (key, value, ttl) {
            if (this.map[key]) this.drop(key);
            this.map[key] = { value: value, expire: Date.now() + (ttl || 10 * 60 * 1000) };
            this.order.push(key);
            while (this.order.length > this.max) this.drop(this.order[0]);
        },
        drop: function (key) {
            delete this.map[key];
            var i = this.order.indexOf(key);
            if (i >= 0) this.order.splice(i, 1);
        }
    };

    /* ==================================================================
     *  TMDB: построение адресов через Lampa.TMDB (учитывает прокси)
     * ================================================================== */

    var FALLBACK_KEY = '4ef0d7355d9ffb5151e987764708ce96';

    function tmdbLang() { return storageField('tmdb_lang', storageField('language', 'ru')) || 'ru'; }

    function tmdbUrl(path, params) {
        var key = (Lampa.TMDB && typeof Lampa.TMDB.key === 'function') ? Lampa.TMDB.key() : FALLBACK_KEY;
        var query = ['api_key=' + encodeURIComponent(key), 'language=' + encodeURIComponent(tmdbLang())];
        if (params) {
            for (var k in params) {
                if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
                var v = params[k];
                if (v === undefined || v === null || v === '') continue;
                query.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
            }
        }
        var u = path + '?' + query.join('&');
        if (Lampa.TMDB && typeof Lampa.TMDB.api === 'function') return Lampa.TMDB.api(u);
        var proto = (Lampa.Utils && Lampa.Utils.protocol) ? Lampa.Utils.protocol() : 'https://';
        return proto + 'api.themoviedb.org/3/' + u;
    }

    function tmdbImg(path, size) {
        if (!path) return '';
        if (/^https?:\/\//.test(path)) return path;
        var u = 't/p/' + size + (path.charAt(0) === '/' ? '' : '/') + path;
        if (Lampa.TMDB && typeof Lampa.TMDB.image === 'function') return Lampa.TMDB.image(u);
        return 'https://image.tmdb.org/' + u;
    }

    function posterOf(item, size) {
        if (item.poster_path) return tmdbImg(item.poster_path, size);
        if (item.profile_path) return tmdbImg(item.profile_path, size);
        if (item.poster && /^https?:/.test(item.poster)) return item.poster;
        if (item.img && /^https?:/.test(item.img)) return item.img;
        return '';
    }

    function backdropOf(item, size) {
        if (item.backdrop_path) return tmdbImg(item.backdrop_path, size);
        if (item.background_image && /^https?:/.test(item.background_image)) return item.background_image;
        return '';
    }

    /* Сетевой клиент одного экземпляра интерфейса. clear() отменяет все запросы. */
    function Net() {
        this.net = new Lampa.Reguest();
        if (this.net.timeout) this.net.timeout(15000);
        this.alive = true;
        this.timers = [];
    }

    Net.prototype.tmdb = function (path, params, ok, fail, ttl) {
        var self = this;
        var url = tmdbUrl(path, params);
        var cached = Cache.get(url);
        if (cached) {
            var t = setTimeout(function () {
                self.timers.splice(self.timers.indexOf(t), 1);
                if (self.alive) ok(cached);
            }, 0);
            self.timers.push(t);
            return;
        }
        this.net.silent(url, function (json) {
            if (!self.alive) return;
            if (!json || typeof json !== 'object') {
                if (fail) fail('bad_response');
                return;
            }
            Cache.set(url, json, ttl);
            try { ok(json); } catch (e) { log('handler error', e && e.stack ? e.stack : e); }
        }, function (a, b) {
            if (!self.alive) return;
            var msg = '';
            try { msg = self.net.errorDecode ? self.net.errorDecode(a, b) : ''; } catch (e) {}
            if (fail) fail(msg || 'network');
        });
    };

    Net.prototype.destroy = function () {
        this.alive = false;
        for (var i = 0; i < this.timers.length; i++) clearTimeout(this.timers[i]);
        this.timers = [];
        try { this.net.clear(); } catch (e) {}
    };

    /* Нормализация карточки TMDB / Lampa: копия + media_type + source */
    function normalize(raw, forceType) {
        if (!raw || raw.id === undefined || raw.id === null) return null;
        var type = forceType || typeOf(raw);
        if (type === 'person') return null;
        var item = extend({}, raw);
        item.media_type = type;
        if (!item.source) item.source = 'tmdb';
        return item;
    }

    function normalizeList(list, forceType, seen) {
        var out = [];
        seen = seen || {};
        if (!isArray(list)) return out;
        for (var i = 0; i < list.length; i++) {
            var raw = list[i];
            if (!raw) continue;
            if (!forceType && raw.media_type === 'person') continue;
            var it = normalize(raw, forceType);
            if (!it) continue;
            var k = keyOf(it);
            if (seen[k]) continue;
            seen[k] = true;
            out.push(it);
        }
        return out;
    }

    /* Компактная копия карточки для хранения в коллекциях */
    function liteCard(item) {
        var keys = ['id', 'title', 'name', 'original_title', 'original_name', 'poster_path', 'backdrop_path', 'vote_average',
            'release_date', 'first_air_date', 'media_type', 'source', 'original_language', 'number_of_seasons', 'genre_ids', 'img', 'poster'];
        var r = {};
        for (var i = 0; i < keys.length; i++) if (item[keys[i]] !== undefined && item[keys[i]] !== null) r[keys[i]] = item[keys[i]];
        if (item.overview) r.overview = String(item.overview).slice(0, 400);
        r.media_type = typeOf(item);
        if (!r.source) r.source = 'tmdb';
        return r;
    }

    /* ==================================================================
     *  Ленивая загрузка изображений
     * ================================================================== */

    function Lazy() {
        var self = this;
        this.queue = [];
        this.active = 0;
        this.limit = 6;
        this.dead = false;
        if (window.IntersectionObserver) {
            try {
                this.io = new IntersectionObserver(function (entries) {
                    for (var i = 0; i < entries.length; i++) {
                        if (entries[i].isIntersecting || entries[i].intersectionRatio > 0) self.load(entries[i].target);
                    }
                }, { root: null, rootMargin: '400px 600px', threshold: 0 });
            } catch (e) { this.io = null; }
        }
    }

    Lazy.prototype.observe = function (img, src) {
        if (!img) return;
        if (!src) { addClass(img.parentNode, 'is-noimg'); return; }
        img._aurSrc = src;
        if (this.io) this.io.observe(img);
        else this.enqueue(img);
    };

    Lazy.prototype.enqueue = function (img) {
        this.queue.push(img);
        this.pump();
    };

    Lazy.prototype.pump = function () {
        var self = this;
        while (!this.dead && this.active < this.limit && this.queue.length) {
            (function (img) {
                self.active++;
                self.load(img, function () { self.active--; self.pump(); });
            })(this.queue.shift());
        }
    };

    Lazy.prototype.load = function (img, done) {
        if (!img || img._aurDone || !img._aurSrc || this.dead) { if (done) done(); return; }
        img._aurDone = true;
        if (this.io) { try { this.io.unobserve(img); } catch (e) {} }
        img.onload = function () {
            img.onload = img.onerror = null;
            addClass(img, 'is-loaded');
            if (done) done();
        };
        img.onerror = function () {
            img.onload = img.onerror = null;
            addClass(img.parentNode, 'is-noimg');
            try { if (Lampa.TMDB && Lampa.TMDB.broken) Lampa.TMDB.broken(); } catch (e) {}
            if (done) done();
        };
        img.src = img._aurSrc;
    };

    /* Предзагрузка соседей при фокусе (контейнеры с overflow отсекают IO) */
    Lazy.prototype.near = function (items, index, ahead) {
        for (var i = Math.max(0, index - 1); i < Math.min(items.length, index + (ahead || 6)); i++) {
            var img = items[i] && items[i].querySelector ? items[i].querySelector('img.aur-card__img') : null;
            if (img && !img._aurDone) this.load(img);
        }
    };

    Lazy.prototype.destroy = function () {
        this.dead = true;
        this.queue = [];
        if (this.io) { try { this.io.disconnect(); } catch (e) {} }
        this.io = null;
    };

    /* ==================================================================
     *  Хранилище коллекций (Lampa.Storage → localStorage + резерв Lampa)
     * ================================================================== */

    var Collections = {
        key: NS + 'collections',
        data: null,
        listeners: [],

        load: function () {
            var raw;
            try { raw = Lampa.Storage.get(this.key, '{}'); } catch (e) { raw = {}; }
            if (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch (e) { raw = {}; } }
            raw = clone(raw) || {};
            var list = isArray(raw.list) ? raw.list : [];
            var clean = [];
            for (var i = 0; i < list.length; i++) {
                var c = list[i];
                if (!c || !c.id) continue;
                var items = isArray(c.items) ? c.items.filter(function (a) { return a && a.id !== undefined; }) : [];
                clean.push({ id: String(c.id), name: String(c.name || T('new_collection')).slice(0, 60), created: c.created || Date.now(), updated: c.updated || Date.now(), items: items });
            }
            this.data = { version: 1, list: clean };
            return this.data;
        },

        all: function () { if (!this.data) this.load(); return this.data.list; },

        get: function (id) {
            var l = this.all();
            for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
            return null;
        },

        save: function () {
            try {
                Lampa.Storage.set(this.key, this.data);
            } catch (e) {
                log('save error', e);
                try { Lampa.Noty.show(T('storage_error')); } catch (er) {}
            }
            for (var i = 0; i < this.listeners.length; i++) { try { this.listeners[i](); } catch (e) {} }
        },

        create: function (name) {
            var c = { id: uid(), name: String(name).slice(0, 60), created: Date.now(), updated: Date.now(), items: [] };
            this.all().unshift(c);
            this.save();
            return c;
        },

        rename: function (id, name) {
            var c = this.get(id);
            if (!c || !name) return;
            c.name = String(name).slice(0, 60);
            c.updated = Date.now();
            this.save();
        },

        remove: function (id) {
            var l = this.all();
            for (var i = 0; i < l.length; i++) if (l[i].id === id) { l.splice(i, 1); break; }
            this.save();
        },

        moveCollection: function (id, delta) {
            var l = this.all();
            for (var i = 0; i < l.length; i++) {
                if (l[i].id === id) {
                    var j = Math.max(0, Math.min(l.length - 1, i + delta));
                    if (j !== i) { var c = l.splice(i, 1)[0]; l.splice(j, 0, c); this.save(); }
                    return j;
                }
            }
            return -1;
        },

        indexOf: function (c, item) {
            var k = keyOf(item);
            for (var i = 0; i < c.items.length; i++) if (keyOf(c.items[i]) === k) return i;
            return -1;
        },

        has: function (id, item) {
            var c = this.get(id);
            return c ? this.indexOf(c, item) >= 0 : false;
        },

        add: function (id, item) {
            var c = this.get(id);
            if (!c || this.indexOf(c, item) >= 0) return false;
            c.items.unshift(liteCard(item));
            c.updated = Date.now();
            this.save();
            return true;
        },

        removeItem: function (id, item) {
            var c = this.get(id);
            if (!c) return false;
            var i = this.indexOf(c, item);
            if (i < 0) return false;
            c.items.splice(i, 1);
            c.updated = Date.now();
            this.save();
            return true;
        },

        moveItem: function (id, from, to, silent) {
            var c = this.get(id);
            if (!c) return from;
            to = Math.max(0, Math.min(c.items.length - 1, to));
            if (from === to || from < 0 || from >= c.items.length) return from;
            var it = c.items.splice(from, 1)[0];
            c.items.splice(to, 0, it);
            c.updated = Date.now();
            if (!silent) this.save();
            return to;
        },

        transfer: function (fromId, toId, item) {
            var from = this.get(fromId), to = this.get(toId);
            if (!from || !to || fromId === toId) return false;
            var i = this.indexOf(from, item);
            if (i < 0) return false;
            var it = from.items.splice(i, 1)[0];
            if (this.indexOf(to, it) < 0) to.items.unshift(it);
            from.updated = to.updated = Date.now();
            this.save();
            return true;
        }
    };

    /* История поисковых запросов */
    var SearchHistory = {
        key: NS + 'search_history',
        max: 24,
        list: function () {
            var l;
            try { l = Lampa.Storage.get(this.key, '[]'); } catch (e) { l = []; }
            if (typeof l === 'string') { try { l = JSON.parse(l); } catch (e) { l = []; } }
            return isArray(l) ? l.filter(function (a) { return typeof a === 'string' && a; }).slice(0, this.max) : [];
        },
        add: function (q) {
            q = String(q || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
            if (q.length < 2) return;
            var l = this.list().filter(function (a) { return a.toLowerCase() !== q.toLowerCase(); });
            l.unshift(q);
            try { Lampa.Storage.set(this.key, l.slice(0, this.max)); } catch (e) {}
        },
        clear: function () { try { Lampa.Storage.set(this.key, []); } catch (e) {} }
    };

    /* ==================================================================
     *  Библиотека Lampa: закладки, история, «Продолжить просмотр»
     * ================================================================== */

    var Library = {
        get: function (type) {
            try {
                if (!Lampa.Favorite || !Lampa.Favorite.get) return [];
                return normalizeList(Lampa.Favorite.get({ type: type }) || []);
            } catch (e) { log('favorite get', e); return []; }
        },

        status: function (item) {
            try { return (Lampa.Favorite && Lampa.Favorite.check) ? (Lampa.Favorite.check(item) || {}) : {}; } catch (e) { return {}; }
        },

        isBookmarked: function (item) { return !!this.status(item).book; },

        toggle: function (type, item) {
            try {
                if (Lampa.Favorite.toggle) return Lampa.Favorite.toggle(type, item);
                if (this.status(item)[type]) { Lampa.Favorite.remove(type, item); return false; }
                Lampa.Favorite.add(type, item);
                return true;
            } catch (e) { log('favorite toggle', e); return false; }
        },

        remove: function (type, item) {
            try { Lampa.Favorite.remove(type, item); return true; } catch (e) { log('favorite remove', e); return false; }
        },

        continues: function () {
            var out = [], seen = {};
            try {
                if (Lampa.Favorite.continues) {
                    var parts = ['movie', 'tv', 'anime'];
                    var all = [];
                    for (var p = 0; p < parts.length; p++) all = all.concat(Lampa.Favorite.continues(parts[p]) || []);
                    out = normalizeList(all, null, seen);
                } else {
                    out = this.get('history').slice(0, 20);
                }
            } catch (e) { log('continues', e); out = []; }
            /* Сохраняем порядок истории (последние просмотренные — первыми) */
            var hist = this.get('history');
            var rank = {};
            for (var i = 0; i < hist.length; i++) rank[keyOf(hist[i])] = i;
            out.sort(function (a, b) {
                var ra = rank[keyOf(a)], rb = rank[keyOf(b)];
                return (ra === undefined ? 999 : ra) - (rb === undefined ? 999 : rb);
            });
            return out.slice(0, 20);
        },

        progress: function (item) {
            try {
                if (!Lampa.Timeline || !Lampa.Timeline.watched) return null;
                if (typeOf(item) === 'tv') {
                    if (!item.original_name) return null;
                    var list = Lampa.Timeline.watched(item, true);
                    return isArray(list) && list.length ? { episodes: list.length } : null;
                }
                if (!item.original_title) return null;
                var v = Lampa.Timeline.watched(item, true);
                return v && v.percent ? { percent: Math.max(2, Math.min(100, v.percent)) } : null;
            } catch (e) { return null; }
        },

        searchLocal: function (q) {
            q = String(q || '').toLowerCase();
            if (q.length < 2) return [];
            var pool = [], seen = {};
            var types = ['book', 'like', 'wath', 'history'];
            for (var t = 0; t < types.length; t++) pool = pool.concat(this.get(types[t]));
            var cols = Collections.all();
            for (var c = 0; c < cols.length; c++) pool = pool.concat(normalizeList(cols[c].items));
            var out = [];
            for (var i = 0; i < pool.length; i++) {
                var it = pool[i], k = keyOf(it);
                if (seen[k]) continue;
                var hay = [it.title, it.name, it.original_title, it.original_name].join(' ').toLowerCase();
                if (hay.indexOf(q) >= 0) { seen[k] = true; out.push(it); }
            }
            return out.slice(0, 30);
        }
    };

    /* Открытие карточки фильма штатным экраном Lampa «full» */
    function openFull(item) {
        if (!item) return;
        var type = typeOf(item);
        try {
            Lampa.Activity.push({
                url: '',
                component: 'full',
                id: item.id,
                method: type,
                card: item,
                source: item.source || 'tmdb'
            });
        } catch (e) { log('open full', e); }
    }

    function openPerson(person) {
        try {
            Lampa.Activity.push({
                url: '',
                title: person.name || T('person'),
                component: 'actor',
                id: person.id,
                job: (person.known_for_department || 'acting').toLowerCase(),
                source: 'tmdb'
            });
        } catch (e) { log('open person', e); }
    }

    /* ==================================================================
     *  Настройки
     * ================================================================== */

    function resolveFx() {
        var v = storageField(NS + 'fx', 'auto');
        if (v === 'high' || v === 'balanced' || v === 'lite') return v;
        try { if (Lampa.Storage.field('light_version')) return 'lite'; } catch (e) {}
        try { if (Lampa.Platform && Lampa.Platform.tv && Lampa.Platform.tv()) return 'balanced'; } catch (e) {}
        return 'high';
    }

    function boolSetting(name, def) {
        var v = storageField(name, def);
        return v === true || v === 'true';
    }

    function themeOn() { return boolSetting(NS + 'theme', true); }

    var PAGES = {};

    /* ==================================================================
     *  Сцена: чёткий кинематографический фон поверх размытого фона Lampa
     *  (общая для экранов AURORA и страницы фильма Lampa)
     * ================================================================== */

    var Stage = {
        el: null,
        layers: [],
        cur: 0,
        url: '',
        token: 0,
        build: function () {
            if (this.el) return;
            this.el = dom('<div class="aurora-stage"><div class="aurora-stage__img"></div><div class="aurora-stage__img"></div>' +
                '<div class="aurora-stage__shade"></div><div class="aurora-glow aurora-glow--a"></div><div class="aurora-glow aurora-glow--b"></div><div class="aurora-glow aurora-glow--c"></div></div>');
            this.layers = toArray(this.el.querySelectorAll('.aurora-stage__img'));
            var bg = document.querySelector('.background');
            if (bg && bg.parentNode) bg.parentNode.insertBefore(this.el, bg.nextSibling);
            else document.body.insertBefore(this.el, document.body.firstChild);
        },
        set: function (url) {
            if (!this.el || !themeOn() || !boolSetting(NS + 'bg', true)) return;
            if (!url) { this.clear(); return; }
            if (url === this.url) return;
            this.url = url;
            var self = this, token = ++this.token;
            var img = new Image();
            img.onload = function () {
                img.onload = img.onerror = null;
                if (token !== self.token) return;
                var next = self.layers[self.cur ? 0 : 1], prev = self.layers[self.cur];
                next.style.backgroundImage = 'url("' + url.replace(/"/g, '%22') + '")';
                addClass(next, 'is-on');
                removeClass(prev, 'is-on');
                self.cur = self.cur ? 0 : 1;
                addClass(self.el, 'is-active');
                addClass(document.body, 'aurora-stage-on');
            };
            img.onerror = function () { img.onload = img.onerror = null; };
            img.src = url;
        },
        setItem: function (item) {
            if (!item) return;
            this.set(backdropOf(item, resolveFx() === 'lite' ? 'w780' : 'w1280'));
        },
        clear: function () {
            this.token++;
            this.url = '';
            if (!this.el) return;
            for (var i = 0; i < this.layers.length; i++) removeClass(this.layers[i], 'is-on');
            removeClass(this.el, 'is-active');
            removeClass(document.body, 'aurora-stage-on');
        }
    };

    /* ==================================================================
     *  Экран AURORA внутри Lampa: одна страница = одна активность Lampa.
     *  Навигация: влево с края — главное меню Lampa, вверх — шапка Lampa,
     *  «Назад» — история активностей Lampa.
     * ================================================================== */

    function App(object) {
        this.object = object || {};
        this.net = new Net();
        this.lazy = new Lazy();
        this.fx = resolveFx();
        this.alive = true;
        this.active = false;
        this.zone = 'main';
        this.topIndex = 0;
        this.row = 0;
        this.col = 0;
        this.rows = [];
        this.topItems = [];
        this.focused = null;
        this.page = null;
        this.moving = null;
        this.timers = {};

        var self = this;
        this._onResize = function () { if (self.alive) self.onResize(); };
        this._onFavorite = debounce(function () { if (self.alive && self.page && self.page.onLibraryChange) self.page.onLibraryChange(); }, 300);
        this._onCollections = function () { if (self.alive && self.page && self.page.onLibraryChange) self.page.onLibraryChange(); };
        this.setBackdropLater = debounce(function (item) { self.setBackdrop(item); }, 450);

        this.build();

        try { Lampa.Listener.follow('resize_end', this._onResize); } catch (e) {}
        try { if (Lampa.Favorite && Lampa.Favorite.listener) Lampa.Favorite.listener.follow('add,remove', this._onFavorite); } catch (e) {}
        Collections.listeners.push(this._onCollections);

        var pageId = this.object.aurora_page && PAGES[this.object.aurora_page] ? this.object.aurora_page : 'home';
        this.page = new PAGES[pageId](this, this.object.aurora_params || {});
        this.main.appendChild(this.page.el);
        toggleClass(this.root, 'is-home', !!this.page.hero);
        this.renderTop();
        this.page.start();
    }

    App.prototype.build = function () {
        this.root = dom(
            '<div class="aur-root layer--wheight aur-fx-' + this.fx + '">' +
                '<div class="aur-bar"><div class="aur-bar__sub"></div><div class="aur-bar__actions"></div></div>' +
                '<div class="aur-main"></div>' +
            '</div>');
        this.bar = qs(this.root, '.aur-bar');
        this.topSub = qs(this.root, '.aur-bar__sub');
        this.topActions = qs(this.root, '.aur-bar__actions');
        this.main = qs(this.root, '.aur-main');
    };

    App.prototype.fitHeight = function () {
        if (!this.root) return;
        var head = document.querySelector('.head');
        var navi = document.querySelector('.navigation-bar');
        var hh = head && head.offsetParent !== null ? head.getBoundingClientRect().height : 0;
        var nh = navi && navi.offsetParent !== null ? navi.getBoundingClientRect().height : 0;
        this.root.style.height = Math.max(200, window.innerHeight - hh - nh) + 'px';
    };

    /* ---------------- Жизненный цикл ---------------- */

    App.prototype.start = function () {
        if (!this.alive) return;
        this.active = true;
        this.fitHeight();
        var self = this;
        Lampa.Controller.add('content', {
            toggle: function () { self.onToggle(); },
            up: function () { self.move('up'); },
            down: function () { self.move('down'); },
            left: function () { self.move('left'); },
            right: function () { self.move('right'); },
            enter: function () { self.enter(); },
            long: function () { self.long(); },
            back: function () { self.back(); }
        });
        Lampa.Controller.toggle('content');
        if (this.page && this.page.resume) this.page.resume();
        this.renderTop();
        this.applyRows(true);
        if (this.focused && this.focused._aurItem) this.setBackdrop(this.focused._aurItem);
    };

    App.prototype.onToggle = function () {
        if (!this.alive) return;
        this.active = true;
        try { if (Lampa.Controller.clear) Lampa.Controller.clear(); } catch (e) {}
        this.refocus();
    };

    App.prototype.stop = function () {
        this.active = false;
        if (this.page && this.page.pause) this.page.pause();
        this.setBackdropLater.cancel();
    };

    App.prototype.destroy = function () {
        if (!this.alive) return;
        this.stop();
        this.alive = false;
        this.moving = null;
        if (this.page) { try { this.page.destroy(); } catch (e) { log('page destroy', e); } }
        this.page = null;
        this.net.destroy();
        this.lazy.destroy();
        this._onFavorite.cancel();
        try { Lampa.Listener.remove('resize_end', this._onResize); } catch (e) {}
        try { if (Lampa.Favorite && Lampa.Favorite.listener) Lampa.Favorite.listener.remove('add,remove', this._onFavorite); } catch (e) {}
        var li = Collections.listeners.indexOf(this._onCollections);
        if (li >= 0) Collections.listeners.splice(li, 1);
        for (var k in this.timers) clearTimeout(this.timers[k]);
        this.timers = {};
        removeNode(this.banner);
        removeNode(this.root);
        this.root = this.main = this.focused = null;
        this.rows = [];
        this.topItems = [];
    };

    App.prototype.onResize = function () {
        this.fitHeight();
        if (this.page && this.page.onResize) this.page.onResize();
        if (this.zone === 'main' && this.focused) this.ensureVisible(this.rows[this.row], this.focused, true);
    };

    App.prototype.setBackdrop = function (item) {
        if (!this.alive || !this.active || !item) return;
        Stage.setItem(item);
    };

    /* ---------------- Переходы (через историю Lampa) ---------------- */

    App.prototype.go = function (pageId, params, title) {
        if (!PAGES[pageId]) return;
        try {
            Lampa.Activity.push({
                url: '',
                title: title || 'AURORA',
                component: COMPONENT,
                aurora_page: pageId,
                aurora_params: params || {},
                page: 1
            });
        } catch (e) { log('go', e); }
    };

    App.prototype.pop = function () {
        try { Lampa.Activity.backward(); } catch (e) {}
    };

    App.prototype.setTitle = function (text) {
        try { if (Lampa.Head && Lampa.Head.title) Lampa.Head.title(text); } catch (e) {}
    };

    /* Панель инструментов страницы (фильтры, действия) */
    App.prototype.renderTop = function () {
        var page = this.page;
        var sub = page && page.subtitle ? page.subtitle() : '';
        this.topSub.textContent = sub;
        cleanNode(this.topActions);
        this.topItems = [];
        var acts = page && page.actions ? page.actions() : [];
        var self = this;
        for (var i = 0; i < acts.length; i++) {
            var a = acts[i];
            var el = dom('<div class="aur-act selector' + (a.on ? ' is-on' : '') + '">' + icon(a.icon || 'filter') +
                (a.label ? '<div class="aur-act__label">' + esc(a.label) + '</div>' : '') +
                (a.value ? '<div class="aur-act__value">' + esc(a.value) + '</div>' : '') + '</div>');
            (function (act) { self.bind(el, function () { act.run(); }); })(a);
            this.topActions.appendChild(el);
            this.topItems.push(el);
        }
        toggleClass(this.root, 'has-bar', !!(sub || acts.length));
        if (page && page.title && page.title()) this.setTitle(page.title());
        if (this.zone === 'top') {
            if (this.topItems.length) this.focusTop(Math.min(this.topIndex, this.topItems.length - 1));
            else this.focusMain(this.row, this.col);
        }
    };

    /* Страница передаёт новые ряды фокуса */
    App.prototype.applyRows = function (keep, prefer) {
        var page = this.page;
        if (!page) return;
        var rows = (page.rows || []).filter(function (r) { return r && r.items && r.items.length; });
        page.rows = rows;
        var prev = prefer || (this.zone === 'main' ? this.focused : null);
        this.rows = rows;

        if (keep && prev) {
            for (var r = 0; r < rows.length; r++) {
                var c = rows[r].items.indexOf(prev);
                if (c >= 0) { this.row = r; this.col = c; break; }
            }
        }
        if (this.row >= rows.length) this.row = Math.max(0, rows.length - 1);
        if (rows.length && this.col >= rows[this.row].items.length) this.col = rows[this.row].items.length - 1;

        if (!this.active) return;
        if (this.zone === 'main') {
            if (rows.length) this.focusMain(this.row, this.col, !keep);
            else if (page.busy) this.setFocus(null);
            else if (this.topItems.length) this.focusTop(0);
            else this.setFocus(null);
        }
    };

    /* ---------------- Фокус ---------------- */

    App.prototype.focusTop = function (i) {
        if (!this.topItems.length) return;
        i = Math.max(0, Math.min(this.topItems.length - 1, i));
        this.topIndex = i;
        this.zone = 'top';
        this.setFocus(this.topItems[i]);
        this.smoothScroll(this.main, 'scrollTop', 0);
    };

    App.prototype.focusMain = function (r, c, instant) {
        if (!this.rows.length) {
            if (this.topItems.length) this.focusTop(0);
            return;
        }
        r = Math.max(0, Math.min(this.rows.length - 1, r));
        var row = this.rows[r];
        c = Math.max(0, Math.min(row.items.length - 1, c));
        this.row = r;
        this.col = c;
        row.mem = c;
        this.zone = 'main';
        var el = row.items[c];
        this.setFocus(el);
        this.ensureVisible(row, el, instant);
        if (row.track || row.grid) this.lazy.near(row.items, c, row.grid ? 12 : 7);
        if (row.more && c >= row.items.length - 4) row.more();
        if (row.onFocus) row.onFocus(el, c);
        if (el && el._aurItem) this.setBackdropLater(el._aurItem);
    };

    App.prototype.refocus = function () {
        if (this.zone === 'top' && this.topItems.length) this.focusTop(this.topIndex);
        else if (this.rows.length) this.focusMain(this.row, this.col, true);
        else if (this.topItems.length) this.focusTop(0);
    };

    App.prototype.locate = function (el, hoverOnly) {
        var i = this.topItems.indexOf(el);
        if (i >= 0) { this.focusTop(i); return; }
        for (var r = 0; r < this.rows.length; r++) {
            var c = this.rows[r].items.indexOf(el);
            if (c >= 0) {
                if (hoverOnly) {
                    this.row = r; this.col = c; this.rows[r].mem = c;
                    this.zone = 'main';
                    this.setFocus(el);
                    if (el._aurItem) this.setBackdropLater(el._aurItem);
                    if (this.rows[r].onFocus) this.rows[r].onFocus(el, c);
                } else this.focusMain(r, c, true);
                return;
            }
        }
    };

    /* ---------------- Пульт ---------------- */

    App.prototype.toMenu = function () { try { Lampa.Controller.toggle('menu'); } catch (e) {} };
    App.prototype.toHead = function () { try { Lampa.Controller.toggle('head'); } catch (e) {} };

    App.prototype.move = function (dir) {
        if (!this.alive) return;
        this.touched = true;
        if (this.moving) { this.moving.onMove(dir); return; }
        if (this.zone === 'top') return this.moveTop(dir);
        return this.moveMain(dir);
    };

    App.prototype.moveTop = function (dir) {
        if (dir === 'left') {
            if (this.topIndex > 0) this.focusTop(this.topIndex - 1);
            else this.toMenu();
        } else if (dir === 'right') {
            if (this.topIndex < this.topItems.length - 1) this.focusTop(this.topIndex + 1);
        } else if (dir === 'down') {
            if (this.rows.length) this.focusMain(Math.min(this.row, this.rows.length - 1), this.col);
        } else if (dir === 'up') this.toHead();
    };

    App.prototype.moveMain = function (dir) {
        var row = this.rows[this.row];
        if (!row) {
            if (dir === 'left') this.toMenu();
            else if (dir === 'up') { if (this.topItems.length) this.focusTop(0); else this.toHead(); }
            return;
        }

        if (dir === 'left') {
            if (this.col > 0) return this.focusMain(this.row, this.col - 1);
            if (row.leftTo) { var lt = row.leftTo(); if (lt !== null && lt !== undefined && this.rows[lt]) return this.focusMain(lt, this.rows[lt].mem || 0); }
            return this.toMenu();
        }
        if (dir === 'right') {
            if (this.col < row.items.length - 1) return this.focusMain(this.row, this.col + 1);
            if (row.rightTo) { var rt = row.rightTo(); if (rt !== null && rt !== undefined && this.rows[rt]) return this.focusMain(rt, this.rows[rt].mem || 0); }
            if (row.more) row.more();
            return;
        }

        var step = dir === 'down' ? 1 : -1;
        var pane = row.pane || 'main';
        for (var i = this.row + step; i >= 0 && i < this.rows.length; i += step) {
            var target = this.rows[i];
            if ((target.pane || 'main') !== pane) continue;
            var col;
            if (row.grid && target.grid && row.gridId === target.gridId) col = Math.min(this.col, target.items.length - 1);
            else if (target.track && target.mem !== undefined) col = target.mem;
            else col = this.nearestIndex(target, this.focused);
            return this.focusMain(i, col);
        }
        if (dir === 'up') {
            if (this.topItems.length) return this.focusTop(Math.min(this.topIndex, this.topItems.length - 1));
            return this.toHead();
        }
        if (dir === 'down' && row.more) row.more();
    };

    App.prototype.back = function () {
        if (!this.alive) return;
        if (this.moving) { this.moving.onDone(); return; }
        if (this.page && this.page.onBack && this.page.onBack()) return;
        if (this.zone === 'top' && this.rows.length) { this.focusMain(this.row, this.col); return; }
        try { Lampa.Activity.backward(); } catch (e) {}
    };

    /* ---------------- Общие помощники ---------------- */

    App.prototype.bind = function (el, enter, long) {
        var self = this;
        el._aurEnter = enter || null;
        el._aurLong = long || null;
        on(el, 'hover:enter', function () {
            if (!self.alive || !self.active || self.moving) return;
            self.locate(el);
            if (el._aurEnter) el._aurEnter();
        });
        on(el, 'hover:long', function () {
            if (!self.alive || !self.active || self.moving) return;
            self.locate(el);
            if (el._aurLong) el._aurLong();
        });
        on(el, 'hover:hover', function () {
            if (!self.alive || !self.active || self.moving) return;
            self.locate(el, true);
        });
        return el;
    };

    App.prototype.setFocus = function (el) {
        if (this.focused && this.focused !== el) removeClass(this.focused, 'aur-focus');
        this.focused = el;
        if (el) addClass(el, 'aur-focus');
    };

    App.prototype.toggle = function () {
        if (this.alive && this.active) Lampa.Controller.toggle('content');
    };

    App.prototype.isActive = function () { return this.alive && this.active; };

    App.prototype.timer = function (name, fn, ms) {
        var self = this;
        clearTimeout(this.timers[name]);
        this.timers[name] = setTimeout(function () { delete self.timers[name]; if (self.alive) fn(); }, ms);
    };

    App.prototype.clearTimer = function (name) { clearTimeout(this.timers[name]); delete this.timers[name]; };

    App.prototype.applyFx = function () {
        if (!this.root) return;
        var fx = resolveFx();
        removeClass(this.root, 'aur-fx-' + this.fx);
        this.fx = fx;
        addClass(this.root, 'aur-fx-' + fx);
        toggleClass(this.root, 'aur-nobg', !boolSetting(NS + 'bg', true));
    };

    App.prototype.updateSubtitle = function () {
        if (this.page && this.page.subtitle) this.topSub.textContent = this.page.subtitle();
    };

    /* Страница передаёт новые ряды фокуса */

    App.prototype.smoothScroll = function (el, prop, to, instant) {
        if (!el) return;
        to = Math.max(0, Math.round(to));
        if (el._aurAnim) { (window.cancelAnimationFrame || clearTimeout)(el._aurAnim); el._aurAnim = null; }
        var from = el[prop];
        if (Math.abs(from - to) < 2) return;
        if (instant || this.fx === 'lite' || !window.requestAnimationFrame) { el[prop] = to; return; }
        var start = null, dur = this.fx === 'high' ? 260 : 180;
        var step = function (ts) {
            if (start === null) start = ts;
            var p = Math.min(1, (ts - start) / dur);
            var e = 1 - Math.pow(1 - p, 3);
            el[prop] = from + (to - from) * e;
            if (p < 1) el._aurAnim = window.requestAnimationFrame(step);
            else el._aurAnim = null;
        };
        el._aurAnim = window.requestAnimationFrame(step);
    };

    App.prototype.ensureVisible = function (row, el, instant) {
        if (!row || !el) return;
        var scroller = row.scroller || this.main;
        var sr = scroller.getBoundingClientRect();
        var target;
        if (row.pin !== undefined) target = row.pin;
        else {
            var anchor = row.grid ? el : (row.el || el);
            var ar = anchor.getBoundingClientRect();
            var top = ar.top - sr.top + scroller.scrollTop;
            var bottom = top + ar.height;
            var margin = scroller.clientHeight * 0.14;
            if (bottom + margin * 0.5 <= scroller.clientHeight) target = 0;
            else if (row.grid) {
                target = scroller.scrollTop;
                if (top - margin < scroller.scrollTop) target = top - margin;
                else if (bottom + margin > scroller.scrollTop + scroller.clientHeight) target = bottom + margin - scroller.clientHeight;
            } else target = top - margin;
        }
        var maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        this.smoothScroll(scroller, 'scrollTop', Math.min(maxTop, Math.max(0, target)), instant);

        if (row.track) {
            var tr = row.track.getBoundingClientRect();
            var er = el.getBoundingClientRect();
            var pad = Math.min(tr.width * 0.25, er.width * 1.4);
            var left = row.track.scrollLeft;
            var next = left;
            if (er.left < tr.left + pad) next = left - (tr.left + pad - er.left);
            else if (er.right > tr.right - pad) next = left + (er.right - (tr.right - pad));
            if (row.items[0] === el) next = 0;
            this.smoothScroll(row.track, 'scrollLeft', next, instant);
        }
    };

    App.prototype.nearestIndex = function (row, el) {
        if (!el || !el.getBoundingClientRect) return 0;
        var r = el.getBoundingClientRect();
        var cx = r.left + r.width / 2;
        var best = 0, dist = Infinity;
        for (var i = 0; i < row.items.length; i++) {
            var ir = row.items[i].getBoundingClientRect();
            var d = Math.abs(ir.left + ir.width / 2 - cx);
            if (d < dist) { dist = d; best = i; }
        }
        return best;
    };

    App.prototype.enter = function () {
        if (!this.alive) return;
        if (this.moving) { this.moving.onDone(); return; }
        var el = this.focused;
        if (el && el._aurEnter) el._aurEnter();
    };

    App.prototype.long = function () {
        if (!this.alive || this.moving) return;
        var el = this.focused;
        if (el && el._aurLong) el._aurLong();
    };

    App.prototype.select = function (title, items, onSelect, extra) {
        var self = this;
        try {
            Lampa.Select.show(extend({
                title: title,
                items: items,
                onSelect: function (a) {
                    self.toggle();
                    if (onSelect) onSelect(a);
                },
                onBack: function () { self.toggle(); }
            }, extra || {}));
        } catch (e) { log('select', e); this.toggle(); }
    };

    App.prototype.prompt = function (title, value, cb) {
        var self = this;
        try {
            Lampa.Input.edit({ title: title, value: value || '', free: true, nosave: true }, function (v) {
                v = String(v || '').replace(/^\s+|\s+$/g, '');
                setTimeout(function () {
                    if (!self.alive) return;
                    self.toggle();
                    if (v) cb(v);
                }, 20);
            });
        } catch (e) { log('input', e); this.toggle(); }
    };

    App.prototype.confirm = function (title, yes, cb) {
        this.select(title, [{ title: yes, yes: true }, { title: T('cancel') }], function (a) { if (a.yes) cb(); });
    };

    App.prototype.notify = function (text) { try { Lampa.Noty.show(text); } catch (e) {} };

    App.prototype.showBanner = function (text) {
        this.hideBanner();
        this.banner = dom('<div class="aur-banner">' + esc(text) + '</div>');
        this.root.appendChild(this.banner);
    };

    App.prototype.hideBanner = function () { removeNode(this.banner); this.banner = null; };

    /* Контекстное меню карточки (долгое нажатие OK) */

    App.prototype.cardMenu = function (item, extra) {
        var self = this;
        var items = [{ title: T('open'), act: 'open' }];
        items.push({ title: Library.isBookmarked(item) ? '✓ ' + T('bookmarks_book') : T('bookmark'), act: 'book' });
        items.push({ title: T('add_to_collection') + '…', act: 'collect' });
        if (extra && extra.length) items = items.concat([{ title: '', separator: true }]).concat(extra);
        this.select(titleOf(item), items, function (a) {
            if (a.act === 'open') openFull(item);
            else if (a.act === 'book') { var on = Library.toggle('book', item); self.notify(on ? T('added_to', { t: T('bookmarks_book') }) : T('removed_from', { t: T('bookmarks_book') })); }
            else if (a.act === 'collect') self.pickCollection(item);
            else if (a.run) a.run();
        });
    };

    App.prototype.pickCollection = function (item) {
        var self = this;
        var list = Collections.all();
        var items = [{ title: '+ ' + T('new_collection'), create: true }];
        for (var i = 0; i < list.length; i++) {
            items.push({ title: list[i].name, subtitle: T('items_count', { n: list[i].items.length }), checkbox: true, checked: Collections.has(list[i].id, item), cid: list[i].id });
        }
        try {
            Lampa.Select.show({
                title: T('add_to_collection'),
                items: items,
                onCheck: function (a) {
                    var c = Collections.get(a.cid);
                    if (!c) return;
                    if (a.checked) { Collections.add(c.id, item); self.notify(T('added_to', { t: c.name })); }
                    else { Collections.removeItem(c.id, item); self.notify(T('removed_from', { t: c.name })); }
                },
                onSelect: function (a) {
                    if (!a.create) { self.toggle(); return; }
                    self.prompt(T('collection_name'), '', function (name) {
                        var c = Collections.create(name);
                        Collections.add(c.id, item);
                        self.notify(T('added_to', { t: c.name }));
                    });
                },
                onBack: function () { self.toggle(); }
            });
        } catch (e) { log('pick collection', e); this.toggle(); }
    };

    /* ==================================================================
     *  UI-конструкторы
     * ================================================================== */

    App.prototype.card = function (item, opts) {
        opts = opts || {};
        var self = this;
        var wide = !!opts.wide;
        var title = titleOf(item);
        var type = typeOf(item);
        var rate = Number(item.vote_average) || 0;
        var src = wide ? (backdropOf(item, 'w500') || posterOf(item, 'w342')) : posterOf(item, this.fx === 'lite' ? 'w185' : 'w342');
        var prog = opts.progress ? Library.progress(item) : null;
        var meta = [];
        if (yearOf(item)) meta.push(yearOf(item));
        meta.push(type === 'tv' ? T('series') : T('movie'));
        if (prog && prog.episodes) meta.push(T('watched_eps', { n: prog.episodes }));
        var h = hue(title);

        var el = dom(
            '<div class="aur-card selector' + (wide ? ' aur-card--wide' : '') + '">' +
                '<div class="aur-card__media" style="background:linear-gradient(160deg,hsl(' + h + ',45%,22%),#0a0f28)">' +
                    '<div class="aur-card__ph">' + esc(initials(title)) + '</div>' +
                    '<img class="aur-card__img" alt="">' +
                    (rate ? '<div class="aur-card__rate' + (rate < 5.5 ? ' is-low' : '') + '">' + rate.toFixed(1) + '</div>' : '') +
                    (type === 'tv' && !wide ? '<div class="aur-card__type">TV</div>' : '') +
                    (prog && prog.percent ? '<div class="aur-card__progress"><div style="width:' + prog.percent + '%"></div></div>' : '') +
                '</div>' +
                '<div class="aur-card__info"><div class="aur-card__title">' + esc(title) + '</div><div class="aur-card__meta">' + esc(meta.join(' · ')) + '</div></div>' +
            '</div>');
        el._aurItem = item;
        this.bind(el,
            function () { if (opts.onEnter) opts.onEnter(item, el); else openFull(item); },
            function () { if (opts.onLong) opts.onLong(item, el); else self.cardMenu(item, opts.menu ? opts.menu(item, el) : null); });
        this.lazy.observe(el.querySelector('img'), src);
        return el;
    };

    App.prototype.section = function (title) {
        var el = dom('<div class="aur-section"><div class="aur-section__head"><div class="aur-section__title"></div><div class="aur-section__count"></div></div><div class="aur-section__body"></div></div>');
        var s = {
            el: el,
            head: qs(el, '.aur-section__head'),
            body: qs(el, '.aur-section__body'),
            titleEl: qs(el, '.aur-section__title'),
            countEl: qs(el, '.aur-section__count')
        };
        s.titleEl.textContent = title;
        s.setCount = function (n) { s.countEl.textContent = n ? String(n) : ''; };
        return s;
    };

    App.prototype.skeleton = function (n) {
        var track = dom('<div class="aur-track"></div>');
        for (var i = 0; i < (n || 8); i++) track.appendChild(dom('<div class="aur-skel"><div class="aur-skel__box"></div><div class="aur-skel__line"></div></div>'));
        return track;
    };

    App.prototype.message = function (text, button, fn, iconName) {
        var el = dom('<div class="aur-msg"><div class="aur-msg__text"></div></div>');
        el.firstChild.textContent = text;
        var btn = null;
        if (button) {
            btn = dom('<div class="aur-btn selector">' + icon(iconName || 'reset') + '<span></span></div>');
            btn.lastChild.textContent = button;
            this.bind(btn, fn);
            el.appendChild(btn);
        }
        return { el: el, button: btn };
    };

    /* Горизонтальный ряд карточек */
    App.prototype.track = function (section, items, opts) {
        opts = opts || {};
        cleanNode(section.body);
        var track = dom('<div class="aur-track"></div>');
        var els = [];
        for (var i = 0; i < items.length; i++) {
            var el = opts.build ? opts.build(items[i], i) : this.card(items[i], opts);
            if (!el) continue;
            track.appendChild(el);
            els.push(el);
        }
        section.body.appendChild(track);
        section.setCount(opts.count === false ? 0 : items.length);
        return { el: section.el, track: track, items: els };
    };

    /* Разбить элементы сетки на ряды по фактическому положению (fallback — расчёт колонок) */
    App.prototype.gridRows = function (els, gridId, container) {
        var rows = [];
        if (!els.length) return rows;
        var visible = els[0].offsetParent !== null;
        if (visible) {
            var cur = null, top = null;
            for (var i = 0; i < els.length; i++) {
                var t = els[i].offsetTop;
                if (cur === null || Math.abs(t - top) > 4) {
                    cur = { items: [], grid: true, gridId: gridId, el: container };
                    rows.push(cur);
                    top = t;
                }
                cur.items.push(els[i]);
            }
        } else {
            var em = parseFloat(window.getComputedStyle ? window.getComputedStyle(this.main).fontSize : 16) || 16;
            var width = (this.main.clientWidth || window.innerWidth) - 4.4 * em;
            var cellW = els[0].classList.contains('aur-tile') ? 17.8 * em : 12.4 * em;
            var cols = Math.max(2, Math.floor(width / cellW));
            for (var j = 0; j < els.length; j += cols) rows.push({ items: els.slice(j, j + cols), grid: true, gridId: gridId, el: container });
        }
        return rows;
    };

    /* ==================================================================
     *  Справочник жанров TMDB (кэш в Storage на сутки)
     * ================================================================== */

    var Genres = {
        mem: {},
        storageKey: function (media) { return NS + 'genres_' + media + '_' + tmdbLang(); },
        cached: function (media) {
            if (this.mem[media]) return this.mem[media];
            try {
                var c = Lampa.Storage.get(this.storageKey(media), '{}');
                if (typeof c === 'string') c = JSON.parse(c);
                if (c && isArray(c.list) && c.time && Date.now() - c.time < 24 * 3600 * 1000) { this.mem[media] = c.list; return c.list; }
            } catch (e) {}
            return null;
        },
        load: function (net, media, ok, fail) {
            var self = this;
            var c = this.cached(media);
            if (c) { ok(c); return; }
            net.tmdb('genre/' + media + '/list', {}, function (json) {
                var list = isArray(json.genres) ? json.genres.filter(function (g) { return g && g.id && g.name; }) : [];
                if (!list.length) { if (fail) fail('empty'); return; }
                self.mem[media] = list;
                try { Lampa.Storage.set(self.storageKey(media), { time: Date.now(), list: list }); } catch (e) {}
                ok(list);
            }, fail, 24 * 3600 * 1000);
        },
        names: function (item, max) {
            var list = this.mem[typeOf(item)] || this.cached(typeOf(item));
            var ids = item.genre_ids || (isArray(item.genres) ? item.genres.map(function (g) { return g.id; }) : []);
            if (!list || !ids) return [];
            var out = [];
            for (var i = 0; i < ids.length && out.length < (max || 3); i++) {
                for (var j = 0; j < list.length; j++) if (list[j].id === ids[i]) { out.push(list[j].name); break; }
            }
            return out;
        }
    };

    /* ==================================================================
     *  Базовая страница
     * ================================================================== */

    function Page(app, params) {
        this.app = app;
        this.params = params || {};
        this.el = dom('<div class="aur-page is-enter"></div>');
        this.rows = [];
        this.dead = false;
    }

    Page.prototype.current = function () { return !this.dead && this.app.page === this; };
    Page.prototype.commit = function (keep) { if (this.current()) this.app.applyRows(keep); };
    Page.prototype.start = function () {};
    Page.prototype.pause = function () {};
    Page.prototype.resume = function () {};
    Page.prototype.destroy = function () { this.dead = true; removeNode(this.el); this.rows = []; };

    function inherit(Child) {
        Child.prototype = Object.create(Page.prototype);
        Child.prototype.constructor = Child;
        return Child;
    }

    /* ==================================================================
     *  Главная
     * ================================================================== */

    function HomePage(app, params) {
        Page.call(this, app, params);
        this.hero = true;
        this.heroItems = [];
        this.heroIndex = 0;
        this.heroItem = null;
        this.slots = {};
        this.sig = {};
        this.data = {};
        var self = this;
        this.heroFromFocus = debounce(function (item) { if (self.current()) self.setHero(item, false); }, 420);
        this.buildDom();
    }
    inherit(HomePage);
    HomePage.prototype.title = function () { return ''; };
    HomePage.prototype.subtitle = function () { return ''; };

    HomePage.prototype.buildDom = function () {
        var app = this.app, self = this;
        this.heroEl = dom(
            '<div class="aur-hero"><div class="aur-hero__info">' +
                '<div class="aur-hero__kicker"></div><div class="aur-hero__title"></div>' +
                '<div class="aur-hero__meta"></div><div class="aur-hero__text"></div>' +
            '</div><div class="aur-hero__buttons"></div><div class="aur-hero__dots"></div></div>');
        this.heroInfo = qs(this.heroEl, '.aur-hero__info');
        this.heroKicker = qs(this.heroEl, '.aur-hero__kicker');
        this.heroTitle = qs(this.heroEl, '.aur-hero__title');
        this.heroMeta = qs(this.heroEl, '.aur-hero__meta');
        this.heroText = qs(this.heroEl, '.aur-hero__text');
        this.heroDots = qs(this.heroEl, '.aur-hero__dots');
        var bwrap = qs(this.heroEl, '.aur-hero__buttons');
        this.heroButtons = bwrap;

        this.btnOpen = dom('<div class="aur-btn aur-btn--primary selector">' + icon('play') + '<span>' + esc(T('details')) + '</span></div>');
        this.btnCollect = dom('<div class="aur-btn selector">' + icon('plus') + '<span>' + esc(T('to_collection')) + '</span></div>');
        this.btnBook = dom('<div class="aur-btn selector">' + icon('favorites') + '<span></span></div>');
        this.btnNext = dom('<div class="aur-btn aur-btn--icon selector">' + icon('next') + '</div>');
        app.bind(this.btnOpen, function () { if (self.heroItem) openFull(self.heroItem); });
        app.bind(this.btnCollect, function () { if (self.heroItem) app.pickCollection(self.heroItem); });
        app.bind(this.btnBook, function () {
            if (!self.heroItem) return;
            var on = Library.toggle('book', self.heroItem);
            app.notify(on ? T('added_to', { t: T('bookmarks_book') }) : T('removed_from', { t: T('bookmarks_book') }));
            self.updateBook();
        });
        app.bind(this.btnNext, function () { self.nextHero(); });
        bwrap.appendChild(this.btnOpen);
        bwrap.appendChild(this.btnCollect);
        bwrap.appendChild(this.btnBook);
        bwrap.appendChild(this.btnNext);
        this.heroKicker.textContent = T('loading');
        this.el.appendChild(this.heroEl);

        var order = ['nav', 'recommended', 'continue', 'movies', 'tv', 'collections', 'favorites', 'history'];
        for (var i = 0; i < order.length; i++) {
            var slot = dom('<div class="aur-slot"></div>');
            this.slots[order[i]] = { el: slot, row: null, rows: null };
            this.el.appendChild(slot);
        }
    };

    HomePage.prototype.start = function () {
        var self = this, app = this.app, net = app.net;

        this.renderNav();
        this.loading('recommended', T('recommended'));
        this.loading('movies', T('popular_movies'));
        this.loading('tv', T('popular_tv'));
        this.renderLocal();
        this.rebuild(false);

        Genres.load(net, 'movie', function () {}, function () {});
        Genres.load(net, 'tv', function () {}, function () {});

        net.tmdb('trending/all/day', {}, function (json) {
            if (self.dead) return;
            var list = normalizeList(json.results).filter(function (a) { return a.backdrop_path; });
            self.heroItems = list.slice(0, 8);
            self.heroIndex = 0;
            self.renderDots();
            if (self.heroItems.length) self.setHero(self.heroItems[0], true);
            else self.heroKicker.textContent = '';
            self.rebuild(true);
            /* Пока пользователь ничего не нажимал — фокус на баннер */
            if (self.heroItem && !app.touched && app.isActive() && app.zone === 'main') app.focusMain(0, 0, true);
            self.scheduleHero();
        }, function () {
            if (self.dead) return;
            self.heroKicker.textContent = '';
            self.heroTitle.textContent = 'AURORA CINEMA';
            self.heroText.textContent = T('no_source');
        }, 30 * 60 * 1000);

        this.loadRecommended();
        this.loadRemote('movies', 'movie/popular', T('popular_movies'), 'movie');
        this.loadRemote('tv', 'tv/popular', T('popular_tv'), 'tv');
    };

    /* Быстрые разделы AURORA (вместо отдельного меню) */
    HomePage.prototype.renderNav = function () {
        var app = this.app;
        var links = [
            { id: 'search', icon: 'search', page: 'search', params: {} },
            { id: 'popular', icon: 'popular', page: 'catalog', params: { kind: 'popular' } },
            { id: 'fresh', icon: 'fresh', page: 'catalog', params: { kind: 'fresh' } },
            { id: 'top', icon: 'top', page: 'catalog', params: { kind: 'top' } },
            { id: 'genres', icon: 'genres', page: 'genres', params: {} },
            { id: 'collections', icon: 'collections', page: 'collections', params: {} },
            { id: 'favorites', icon: 'favorites', page: 'favorites', params: {} },
            { id: 'history', icon: 'history', page: 'history', params: {} }
        ];
        var wrap = dom('<div class="aur-section aur-nav-row"><div class="aur-track"></div></div>');
        var track = wrap.firstChild, items = [];
        for (var i = 0; i < links.length; i++) {
            (function (l) {
                var el = dom('<div class="aur-chip aur-chip--nav selector">' + icon(l.icon) + '<span></span></div>');
                el.lastChild.textContent = T(l.id);
                app.bind(el, function () { app.go(l.page, l.params, T(l.id)); });
                track.appendChild(el);
                items.push(el);
            })(links[i]);
        }
        cleanNode(this.slots.nav.el);
        this.slots.nav.el.appendChild(wrap);
        this.slots.nav.row = { el: wrap, track: track, items: items };
    };

    HomePage.prototype.loading = function (slot, title) {
        var s = this.app.section(title);
        s.body.appendChild(this.app.skeleton(8));
        cleanNode(this.slots[slot].el);
        this.slots[slot].el.appendChild(s.el);
        this.slots[slot].row = null;
    };

    HomePage.prototype.failed = function (slot, title, retry) {
        var self = this;
        var s = this.app.section(title);
        var m = this.app.message(T('load_error'), T('retry'), function () {
            self.loading(slot, title);
            self.rebuild(true);
            retry();
        });
        s.body.appendChild(m.el);
        cleanNode(this.slots[slot].el);
        this.slots[slot].el.appendChild(s.el);
        this.slots[slot].row = { el: s.el, items: [m.button] };
        this.rebuild(true);
    };

    HomePage.prototype.fill = function (slot, title, items, opts) {
        var s = this.app.section(title);
        var row = this.app.track(s, items, opts);
        cleanNode(this.slots[slot].el);
        this.slots[slot].el.appendChild(s.el);
        this.slots[slot].row = row;
        return row;
    };

    HomePage.prototype.loadRemote = function (slot, path, title, type) {
        var self = this;
        this.app.net.tmdb(path, {}, function (json) {
            if (self.dead) return;
            var items = normalizeList(json.results, type);
            if (!items.length) { self.slots[slot].row = null; cleanNode(self.slots[slot].el); self.rebuild(true); return; }
            self.fill(slot, title, items);
            self.rebuild(true);
        }, function () {
            if (self.dead) return;
            self.failed(slot, title, function () { self.loadRemote(slot, path, title, type); });
        });
    };

    HomePage.prototype.loadRecommended = function () {
        var self = this, app = this.app;
        var hist = Library.get('history').filter(function (a) { return a.source === 'tmdb' || !a.source || /^\d+$/.test(String(a.id)); });
        var seed = hist[0];
        var heroRowFocus = function (el) { if (el && el._aurItem) self.heroFromFocus(el._aurItem); };
        var done = function (items, title) {
            if (self.dead) return;
            if (!items.length) { self.slots.recommended.row = null; cleanNode(self.slots.recommended.el); self.rebuild(true); return; }
            var row = self.fill('recommended', title, items.slice(0, 30));
            row.onFocus = heroRowFocus;
            self.rebuild(true);
        };
        var fallback = function () {
            app.net.tmdb('trending/all/week', {}, function (json) { done(normalizeList(json.results), T('recommended')); },
                function () { if (!self.dead) self.failed('recommended', T('recommended'), function () { self.loadRecommended(); }); });
        };
        if (!seed) { fallback(); return; }
        var type = typeOf(seed);
        app.net.tmdb(type + '/' + seed.id + '/recommendations', {}, function (json) {
            var watched = {};
            for (var i = 0; i < hist.length; i++) watched[keyOf(hist[i])] = true;
            var items = normalizeList(json.results, type).filter(function (a) { return !watched[keyOf(a)]; });
            if (items.length < 6) fallback();
            else done(items, T('recommended_for', { t: titleOf(seed) }));
        }, fallback);
    };

    HomePage.prototype.signature = function (list) {
        return list.map(function (a) { return keyOf(a); }).join(',');
    };

    /* Локальные ряды: продолжить просмотр, коллекции, избранное, история */
    HomePage.prototype.renderLocal = function () {
        var app = this.app, self = this;

        var cont = Library.continues();
        var sigC = this.signature(cont);
        if (sigC !== this.sig.cont) {
            this.sig.cont = sigC;
            if (cont.length) this.fill('continue', T('continue_watch'), cont, { wide: true, progress: true });
            else { cleanNode(this.slots['continue'].el); this.slots['continue'].row = null; }
        }

        var cols = Collections.all().filter(function (c) { return c.items.length; }).slice(0, 3);
        var sigK = cols.map(function (c) { return c.id + ':' + c.name + ':' + self.signature(c.items); }).join('|');
        if (sigK !== this.sig.cols) {
            this.sig.cols = sigK;
            var slot = this.slots.collections;
            cleanNode(slot.el);
            slot.row = null;
            slot.rows = [];
            for (var i = 0; i < cols.length; i++) {
                var s = app.section(cols[i].name);
                var r = app.track(s, normalizeList(cols[i].items));
                slot.el.appendChild(s.el);
                slot.rows.push(r);
            }
        }

        var fav = Library.get('book');
        var sigF = this.signature(fav);
        if (sigF !== this.sig.fav) {
            this.sig.fav = sigF;
            if (fav.length) this.fill('favorites', T('favorites'), fav.slice(0, 30));
            else { cleanNode(this.slots.favorites.el); this.slots.favorites.row = null; }
        }

        var hist = Library.get('history');
        var sigH = this.signature(hist);
        if (sigH !== this.sig.hist) {
            this.sig.hist = sigH;
            if (hist.length) this.fill('history', T('history'), hist.slice(0, 30));
            else { cleanNode(this.slots.history.el); this.slots.history.row = null; }
        }
    };

    HomePage.prototype.rebuild = function (keep) {
        var self = this;
        var heroRow = {
            el: this.heroEl,
            items: [this.btnOpen, this.btnCollect, this.btnBook, this.btnNext],
            pin: 0,
            onFocus: function () { if (self.heroItem) self.app.setBackdrop(self.heroItem); }
        };
        var heroItems = [this.btnOpen, this.btnCollect, this.btnBook];
        if (this.heroItems.length > 1) heroItems.push(this.btnNext);
        this.btnNext.style.display = this.heroItems.length > 1 ? '' : 'none';
        this.heroButtons.style.display = this.heroItem ? '' : 'none';
        heroRow.items = heroItems;
        var rows = this.heroItem ? [heroRow] : [];
        var order = ['nav', 'recommended', 'continue', 'movies', 'tv', 'collections', 'favorites', 'history'];
        for (var i = 0; i < order.length; i++) {
            var slot = this.slots[order[i]];
            if (slot.rows) rows = rows.concat(slot.rows);
            if (slot.row) rows.push(slot.row);
        }
        this.rows = rows;
        this.commit(keep);
    };

    HomePage.prototype.renderDots = function () {
        cleanNode(this.heroDots);
        for (var i = 0; i < this.heroItems.length; i++) this.heroDots.appendChild(dom('<div class="aur-hero__dot' + (i === this.heroIndex ? ' is-on' : '') + '"></div>'));
    };

    HomePage.prototype.setHero = function (item, fromList) {
        if (!item) return;
        this.heroItem = item;
        var type = typeOf(item);
        this.heroKicker.textContent = fromList ? T('trending') : T('recommended');
        this.heroTitle.textContent = titleOf(item);
        cleanNode(this.heroMeta);
        var parts = [];
        if (item.vote_average) parts.push('<span class="aur-hero__rate">★ ' + Number(item.vote_average).toFixed(1) + '</span>');
        if (yearOf(item)) parts.push('<span>' + esc(yearOf(item)) + '</span>');
        parts.push('<span>' + esc(type === 'tv' ? T('series') : T('movie')) + '</span>');
        var g = Genres.names(item, 3);
        if (g.length) parts.push('<span>' + esc(g.join(' · ')) + '</span>');
        this.heroMeta.innerHTML = parts.join('');
        this.heroText.textContent = item.overview || '';
        this.updateBook();
        var dots = this.heroDots.children;
        for (var i = 0; i < dots.length; i++) toggleClass(dots[i], 'is-on', fromList && i === this.heroIndex);
        removeClass(this.heroEl, 'is-swap');
        void this.heroEl.offsetWidth;
        addClass(this.heroEl, 'is-swap');
        this.app.setBackdrop(item);
    };

    HomePage.prototype.updateBook = function () {
        var on = this.heroItem ? Library.isBookmarked(this.heroItem) : false;
        this.btnBook.lastChild.textContent = on ? T('unbookmark') : T('bookmark');
        toggleClass(this.btnBook, 'is-on', on);
    };

    HomePage.prototype.nextHero = function () {
        if (!this.heroItems.length) return;
        this.heroIndex = (this.heroIndex + 1) % this.heroItems.length;
        this.setHero(this.heroItems[this.heroIndex], true);
        this.scheduleHero();
    };

    HomePage.prototype.scheduleHero = function () {
        var self = this, app = this.app;
        if (!boolSetting(NS + 'hero_autoplay', true) || this.heroItems.length < 2) return;
        app.timer('hero', function () {
            if (!self.current() || !app.isActive()) return;
            var heroFocused = app.zone !== 'main' || app.row === 0;
            if (heroFocused && !app.moving) self.nextHero();
            else self.scheduleHero();
        }, 10000);
    };

    HomePage.prototype.pause = function () { this.app.clearTimer('hero'); this.heroFromFocus.cancel(); };

    HomePage.prototype.resume = function () {
        this.renderLocal();
        this.updateBook();
        this.rebuild(true);
        if (this.heroItem) this.app.setBackdrop(this.heroItem);
        this.scheduleHero();
    };

    HomePage.prototype.onLibraryChange = function () {
        if (!this.current()) return;
        this.renderLocal();
        this.updateBook();
        this.rebuild(true);
    };

    HomePage.prototype.destroy = function () {
        this.app.clearTimer('hero');
        this.heroFromFocus.cancel();
        Page.prototype.destroy.call(this);
    };

    /* ==================================================================
     *  Каталог (discover TMDB): фильтры, сортировка, бесконечная подгрузка
     * ================================================================== */

    var KINDS = {
        movies:   { media: 'movie', lockMedia: true, sort: 'popular' },
        tv:       { media: 'tv', lockMedia: true, sort: 'popular' },
        cartoons: { media: 'movie', base: { with_genres: '16' }, sort: 'popular', hideGenre: 16 },
        anime:    { media: 'tv', base: { with_genres: '16', with_original_language: 'ja' }, sort: 'popular', hideGenre: 16 },
        popular:  { media: 'movie', sort: 'popular' },
        fresh:    { media: 'movie', sort: 'date' },
        top:      { media: 'movie', sort: 'rating' }
    };

    var SORTS = ['popular', 'rating', 'date', 'votes', 'revenue'];

    function todayStr() {
        var d = new Date();
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }

    function CatalogPage(app, params) {
        Page.call(this, app, params);
        this.kind = KINDS[params.kind] ? params.kind : 'movies';
        this.conf = KINDS[this.kind];
        this.reset(true);
        this.section = app.section('');
        this.section.head.style.display = 'none';
        this.gridEl = dom('<div class="aur-grid"></div>');
        this.statusEl = dom('<div></div>');
        this.el.appendChild(this.gridEl);
        this.el.appendChild(this.statusEl);
    }
    inherit(CatalogPage);

    CatalogPage.prototype.reset = function (initial) {
        var p = initial ? this.params : {};
        this.media = p.media || this.conf.media;
        this.genre = p.genre ? Number(p.genre) : 0;
        this.genreName = p.genreName || '';
        this.year = null;
        this.sort = this.conf.sort;
        this.minRating = 0;
    };

    CatalogPage.prototype.title = function () {
        if (this.genreName && !this.conf.base) return this.genreName;
        return T(this.kind);
    };

    CatalogPage.prototype.subtitle = function () {
        if (this.error && !this.items.length) return '';
        if (!this.total) return this.loading ? T('loading') : '';
        return T('results', { n: this.total }) + (this.totalPages > 1 ? ' · ' + T('page_of', { a: this.page, b: this.totalPages }) : '');
    };

    CatalogPage.prototype.sortLabel = function (s) {
        return { popular: T('sort_popular'), rating: T('sort_rating'), date: T('sort_date'), votes: T('sort_votes'), revenue: T('sort_revenue') }[s];
    };

    CatalogPage.prototype.actions = function () {
        var self = this, acts = [];
        if (!this.conf.lockMedia) acts.push({ icon: this.media === 'tv' ? 'tv' : 'movies', label: T('type'), value: this.media === 'tv' ? T('tv') : T('movies'), run: function () { self.pickMedia(); } });
        acts.push({ icon: 'genres', label: T('genre'), value: this.genre ? this.genreName : T('all'), on: !!this.genre, run: function () { self.pickGenre(); } });
        acts.push({ icon: 'calendar', label: T('year'), value: this.year ? this.year.label : T('any'), on: !!this.year, run: function () { self.pickYear(); } });
        acts.push({ icon: 'sort', label: T('sort'), value: this.sortLabel(this.sort), run: function () { self.pickSort(); } });
        acts.push({ icon: 'star', label: T('rating'), value: this.minRating ? T('rating_from', { n: this.minRating }) : T('any'), on: !!this.minRating, run: function () { self.pickRating(); } });
        if (this.genre || this.year || this.minRating || this.sort !== this.conf.sort || this.media !== (this.params.media || this.conf.media)) {
            acts.push({ icon: 'reset', label: T('reset'), run: function () { self.reset(false); self.reload(); } });
        }
        return acts;
    };

    CatalogPage.prototype.pickMedia = function () {
        var self = this;
        this.app.select(T('type'), [
            { title: T('movies'), media: 'movie', selected: this.media === 'movie' },
            { title: T('tv'), media: 'tv', selected: this.media === 'tv' }
        ], function (a) {
            if (a.media === self.media) return;
            self.media = a.media;
            self.genre = 0; self.genreName = '';
            if (self.media === 'tv' && self.sort === 'revenue') self.sort = 'popular';
            self.reload();
        });
    };

    CatalogPage.prototype.pickGenre = function () {
        var self = this, app = this.app;
        Genres.load(app.net, this.media, function (list) {
            if (self.dead) return;
            var items = [{ title: T('all'), gid: 0, selected: !self.genre }];
            for (var i = 0; i < list.length; i++) {
                if (self.conf.hideGenre && list[i].id === self.conf.hideGenre) continue;
                items.push({ title: list[i].name, gid: list[i].id, selected: self.genre === list[i].id });
            }
            app.select(T('genre'), items, function (a) {
                self.genre = a.gid;
                self.genreName = a.gid ? a.title : '';
                self.reload();
            });
        }, function () { app.notify(T('load_error')); });
    };

    CatalogPage.prototype.pickYear = function () {
        var self = this;
        var y = new Date().getFullYear();
        var items = [{ title: T('any'), val: null, selected: !this.year }];
        for (var i = y; i > y - 12; i--) items.push({ title: String(i), val: { label: String(i), gte: i + '-01-01', lte: i + '-12-31' } });
        var dec = Math.floor((y - 12) / 10) * 10;
        for (var d = dec; d >= 1950; d -= 10) items.push({ title: T('decade', { n: d }), val: { label: T('decade', { n: d }), gte: d + '-01-01', lte: (d + 9) + '-12-31' } });
        items.push({ title: '< 1950', val: { label: '< 1950', gte: '', lte: '1949-12-31' } });
        for (var k = 0; k < items.length; k++) if (this.year && items[k].val && items[k].val.label === this.year.label) items[k].selected = true;
        this.app.select(T('year'), items, function (a) { self.year = a.val; self.reload(); });
    };

    CatalogPage.prototype.pickSort = function () {
        var self = this, items = [];
        for (var i = 0; i < SORTS.length; i++) {
            if (SORTS[i] === 'revenue' && this.media === 'tv') continue;
            items.push({ title: this.sortLabel(SORTS[i]), sort: SORTS[i], selected: this.sort === SORTS[i] });
        }
        this.app.select(T('sort'), items, function (a) { self.sort = a.sort; self.reload(); });
    };

    CatalogPage.prototype.pickRating = function () {
        var self = this;
        var vals = [0, 5, 6, 7, 7.5, 8];
        var items = vals.map(function (v) { return { title: v ? T('rating_from', { n: v }) : T('any'), val: v, selected: self.minRating === v }; });
        this.app.select(T('rating'), items, function (a) { self.minRating = a.val; self.reload(); });
    };

    CatalogPage.prototype.query = function (page) {
        var movie = this.media === 'movie';
        var q = extend({ page: page, include_adult: 'false' }, this.conf.base || {});
        if (this.genre) q.with_genres = q.with_genres ? q.with_genres + ',' + this.genre : String(this.genre);
        var dateField = movie ? 'primary_release_date' : 'first_air_date';
        var today = todayStr();
        if (this.sort === 'popular') q.sort_by = 'popularity.desc';
        else if (this.sort === 'rating') { q.sort_by = 'vote_average.desc'; q['vote_count.gte'] = movie ? 400 : 150; }
        else if (this.sort === 'date') { q.sort_by = dateField + '.desc'; q[dateField + '.lte'] = today; q['vote_count.gte'] = 10; }
        else if (this.sort === 'votes') q.sort_by = 'vote_count.desc';
        else if (this.sort === 'revenue' && movie) q.sort_by = 'revenue.desc';
        else q.sort_by = 'popularity.desc';
        if (this.year) {
            if (this.year.gte) q[dateField + '.gte'] = this.year.gte;
            var lte = this.year.lte;
            if (this.sort === 'date' && lte > today) lte = today;
            q[dateField + '.lte'] = lte;
        }
        if (this.minRating) {
            q['vote_average.gte'] = this.minRating;
            if (!q['vote_count.gte']) q['vote_count.gte'] = 50;
        }
        return q;
    };

    CatalogPage.prototype.start = function () { this.reload(); };

    CatalogPage.prototype.reload = function () {
        this.token = (this.token || 0) + 1;
        this.items = [];
        this.els = [];
        this.seen = {};
        this.page = 0;
        this.total = 0;
        this.totalPages = 1;
        this.loading = false;
        this.busy = true;
        this.error = false;
        this.emptyRow = null;
        cleanNode(this.gridEl);
        cleanNode(this.statusEl);
        this.statusEl.appendChild(this.app.skeleton(8));
        this.app.main.scrollTop = 0;
        this.rows = [];
        if (this.current()) { this.app.renderTop(); this.commit(false); }
        this.loadMore();
    };

    CatalogPage.prototype.loadMore = function () {
        var self = this, app = this.app;
        if (this.loading || this.dead || this.page >= this.totalPages || this.page >= 500) return;
        this.loading = true;
        var token = this.token;
        var next = this.page + 1;
        app.net.tmdb('discover/' + this.media, this.query(next), function (json) {
            if (self.dead || token !== self.token) return;
            self.loading = false;
            self.busy = false;
            self.error = false;
            self.page = next;
            self.total = json.total_results || 0;
            self.totalPages = Math.min(500, json.total_pages || 1);
            var fresh = normalizeList(json.results, self.media, self.seen);
            cleanNode(self.statusEl);
            for (var i = 0; i < fresh.length; i++) {
                var el = app.card(fresh[i]);
                self.gridEl.appendChild(el);
                self.els.push(el);
                self.items.push(fresh[i]);
            }
            if (!self.items.length) self.showEmpty();
            self.layout(true);
            if (self.current()) app.updateSubtitle();
            /* Если экран не заполнен — догружаем следующую страницу */
            if (self.items.length && self.items.length < 30 && self.page < self.totalPages) self.loadMore();
        }, function () {
            if (self.dead || token !== self.token) return;
            self.loading = false;
            self.busy = false;
            self.error = true;
            cleanNode(self.statusEl);
            if (!self.items.length) {
                var m = app.message(T('no_source'), T('retry'), function () { self.reload(); });
                self.statusEl.appendChild(m.el);
                self.rows = [{ el: m.el, items: [m.button] }];
                self.commit(false);
            } else {
                app.notify(T('load_error'));
            }
        });
    };

    CatalogPage.prototype.showEmpty = function () {
        var self = this;
        var m = this.app.message(T('nothing'), T('reset'), function () { self.reset(false); self.reload(); });
        this.statusEl.appendChild(m.el);
        this.emptyRow = { el: m.el, items: [m.button] };
    };

    CatalogPage.prototype.layout = function (keep) {
        var self = this;
        if (!this.items.length) { this.rows = this.emptyRow ? [this.emptyRow] : []; this.commit(keep); return; }
        var rows = this.app.gridRows(this.els, 'catalog', this.gridEl);
        var more = function () { self.loadMore(); };
        for (var i = Math.max(0, rows.length - 2); i < rows.length; i++) rows[i].more = more;
        this.rows = rows;
        this.commit(keep);
    };

    CatalogPage.prototype.resume = function () { if (this.els && this.els.length) this.layout(true); };
    CatalogPage.prototype.onResize = function () { this.layout(true); };

    /* ==================================================================
     *  Жанры
     * ================================================================== */

    function GenresPage(app, params) {
        Page.call(this, app, params);
        this.media = params.media || 'movie';
        this.gridEl = dom('<div class="aur-grid"></div>');
        this.el.appendChild(this.gridEl);
    }
    inherit(GenresPage);
    GenresPage.prototype.title = function () { return T('genres'); };
    GenresPage.prototype.subtitle = function () { return this.media === 'tv' ? T('genres_tv') : T('genres_movie'); };

    GenresPage.prototype.actions = function () {
        var self = this;
        return [
            { icon: 'movies', label: T('movies'), on: this.media === 'movie', run: function () { self.switchTo('movie'); } },
            { icon: 'tv', label: T('tv'), on: this.media === 'tv', run: function () { self.switchTo('tv'); } }
        ];
    };

    GenresPage.prototype.switchTo = function (media) {
        if (media === this.media) return;
        this.media = media;
        this.app.renderTop();
        this.start();
    };

    GenresPage.prototype.start = function () {
        var self = this, app = this.app;
        cleanNode(this.gridEl);
        this.gridEl.appendChild(app.skeleton(6));
        this.busy = true;
        this.els = null;
        this.rows = [];
        this.commit(false);
        var media = this.media;
        Genres.load(app.net, media, function (list) {
            if (self.dead || media !== self.media) return;
            self.busy = false;
            cleanNode(self.gridEl);
            var els = [];
            for (var i = 0; i < list.length; i++) {
                (function (g) {
                    var h = hue(g.name + g.id);
                    var el = dom('<div class="aur-tile selector"><div class="aur-tile__name"></div></div>');
                    el.style.background = 'linear-gradient(135deg,hsla(' + h + ',85%,55%,.55),hsla(' + ((h + 60) % 360) + ',80%,40%,.35) 60%,rgba(10,14,36,.92))';
                    el.firstChild.textContent = g.name;
                    app.bind(el, function () {
                        app.go('catalog', { kind: media === 'tv' ? 'tv' : 'movies', genre: g.id, genreName: g.name, media: media }, g.name);
                    });
                    self.gridEl.appendChild(el);
                    els.push(el);
                })(list[i]);
            }
            self.els = els;
            self.layout(false);
        }, function () {
            if (self.dead) return;
            self.busy = false;
            cleanNode(self.gridEl);
            var m = app.message(T('no_source'), T('retry'), function () { self.start(); });
            self.gridEl.appendChild(m.el);
            self.rows = [{ el: m.el, items: [m.button] }];
            self.commit(false);
        });
    };

    GenresPage.prototype.layout = function (keep) {
        this.rows = this.els ? this.app.gridRows(this.els, 'genres', this.gridEl) : [];
        this.commit(keep);
    };
    GenresPage.prototype.resume = function () { if (this.els) this.layout(true); };
    GenresPage.prototype.onResize = function () { this.layout(true); };

    /* ==================================================================
     *  Поиск: экранная клавиатура, живые результаты, несколько источников
     * ================================================================== */

    var KB = {
        ru: [
            ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ё', 'Ж', 'З', 'И', 'Й'],
            ['К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т', 'У', 'Ф'],
            ['Х', 'Ц', 'Ч', 'Ш', 'Щ', 'Ъ', 'Ы', 'Ь', 'Э', 'Ю', 'Я'],
            ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-']
        ],
        en: [
            ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'],
            ['L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V'],
            ['W', 'X', 'Y', 'Z', '.', ',', ':', '!', '?', '&', "'"],
            ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-']
        ]
    };

    function SearchPage(app, params) {
        Page.call(this, app, params);
        addClass(this.el, 'aur-page--fill');
        this.query = params.query || '';
        this.layoutName = langCode() === 'ru' ? 'ru' : 'en';
        this.token = 0;
        this.kbRows = [];
        this.lastKbRow = 0;
        this.results = {};
        this.slots = {};
        var self = this;
        this.live = debounce(function () { if (!self.dead) self.search(false); }, 650);

        this.wrap = dom('<div class="aur-search"><div class="aur-kb"><div class="aur-kb__field">' + icon('search') +
            '<div class="aur-kb__value"></div></div><div class="aur-kb__keys"></div></div><div class="aur-pane"><div class="aur-pane__inner"></div></div></div>');
        this.valueEl = qs(this.wrap, '.aur-kb__value');
        this.keysEl = qs(this.wrap, '.aur-kb__keys');
        this.pane = qs(this.wrap, '.aur-pane');
        this.inner = qs(this.wrap, '.aur-pane__inner');
        this.inner.style.paddingBottom = '6em';
        this.el.appendChild(this.wrap);

        var order = ['hint', 'suggest', 'history', 'popular', 'movie', 'tv', 'person', 'local', 'status'];
        for (var i = 0; i < order.length; i++) {
            this.slots[order[i]] = { el: dom('<div></div>'), row: null };
            this.inner.appendChild(this.slots[order[i]].el);
        }
        this.buildKeys();
        this.renderValue();
    }
    inherit(SearchPage);

    SearchPage.prototype.title = function () { return T('search'); };
    SearchPage.prototype.subtitle = function () { return this.query ? '«' + this.query + '»' : T('search_hint'); };

    SearchPage.prototype.actions = function () {
        var self = this, acts = [{ icon: 'keyboard', label: T('system_keyboard'), run: function () { self.systemKeyboard(); } }];
        if (Lampa.Search && typeof Lampa.Search.open === 'function') {
            acts.push({ icon: 'globe', label: T('search_everywhere'), run: function () {
                if (self.query) SearchHistory.add(self.query);
                try { Lampa.Search.open({ input: self.query }); } catch (e) { log('lampa search', e); }
            } });
        }
        acts.push({ icon: 'trash', label: T('clear_history'), run: function () {
            SearchHistory.clear();
            self.app.notify(T('saved'));
            if (!self.query) self.renderIdle();
        } });
        return acts;
    };

    SearchPage.prototype.buildKeys = function () {
        var self = this, app = this.app;
        cleanNode(this.keysEl);
        this.kbRows = [];
        var rows = KB[this.layoutName];
        var addKey = function (rowEl, list, label, fn, cls) {
            var k = dom('<div class="aur-key selector' + (cls ? ' ' + cls : '') + '">' + label + '</div>');
            app.bind(k, fn);
            rowEl.appendChild(k);
            list.push(k);
            return k;
        };
        for (var r = 0; r < rows.length; r++) {
            var rowEl = dom('<div class="aur-kb__row"></div>');
            var items = [];
            for (var c = 0; c < rows[r].length; c++) {
                (function (ch) { addKey(rowEl, items, esc(ch), function () { self.type(ch); }); })(rows[r][c]);
            }
            this.keysEl.appendChild(rowEl);
            this.kbRows.push(items);
        }
        var ctl = dom('<div class="aur-kb__row"></div>');
        var citems = [];
        addKey(ctl, citems, this.layoutName === 'ru' ? 'EN' : 'RU', function () {
            self.layoutName = self.layoutName === 'ru' ? 'en' : 'ru';
            var row = app.row, col = app.col;
            self.buildKeys();
            self.layout();
            if (app.zone === 'main') app.focusMain(row, col, true);
        });
        addKey(ctl, citems, icon('space'), function () { self.type(' '); }, 'aur-key--wide');
        addKey(ctl, citems, icon('backspace'), function () { self.erase(); });
        addKey(ctl, citems, icon('trash'), function () { self.setQuery(''); });
        addKey(ctl, citems, icon('search'), function () { self.submit(); }, 'aur-key--accent');
        this.keysEl.appendChild(ctl);
        this.kbRows.push(citems);
    };

    SearchPage.prototype.renderValue = function () {
        if (this.query) {
            this.valueEl.textContent = this.query;
            this.valueEl.appendChild(dom('<span class="aur-kb__caret"></span>'));
            removeClass(this.valueEl, 'is-empty');
        } else {
            this.valueEl.textContent = T('search_hint');
            addClass(this.valueEl, 'is-empty');
        }
        if (this.current()) this.app.updateSubtitle();
    };

    SearchPage.prototype.type = function (ch) {
        if (this.query.length >= 80) return;
        if (ch === ' ' && (!this.query || / $/.test(this.query))) return;
        var lower = this.query.length && !/[\s\-]$/.test(this.query);
        this.query += lower ? ch.toLowerCase() : ch;
        this.renderValue();
        this.live();
    };

    SearchPage.prototype.erase = function () {
        if (!this.query) return;
        this.query = this.query.slice(0, -1);
        this.renderValue();
        if (this.query) this.live(); else { this.live.cancel(); this.renderIdle(); }
    };

    SearchPage.prototype.setQuery = function (q, now) {
        this.query = String(q || '').slice(0, 80);
        this.renderValue();
        if (!this.query) { this.live.cancel(); this.renderIdle(); return; }
        if (now) { this.live.cancel(); this.search(true); } else this.live();
    };

    SearchPage.prototype.submit = function () {
        if (!this.query.replace(/\s+/g, '')) return;
        SearchHistory.add(this.query);
        this.live.cancel();
        this.search(true);
    };

    SearchPage.prototype.systemKeyboard = function () {
        var self = this;
        this.app.prompt(T('search'), this.query, function (v) { self.setQuery(v, true); SearchHistory.add(v); });
    };

    SearchPage.prototype.start = function () {
        if (this.query) this.search(true);
        else this.renderIdle();
    };

    SearchPage.prototype.clearSlots = function () {
        for (var k in this.slots) { cleanNode(this.slots[k].el); this.slots[k].row = null; }
    };

    SearchPage.prototype.chips = function (slot, title, list, iconName) {
        var self = this, app = this.app;
        if (!list.length) { cleanNode(this.slots[slot].el); this.slots[slot].row = null; return; }
        var s = app.section(title);
        var row = app.track(s, list, {
            count: false,
            build: function (text) {
                var el = dom('<div class="aur-chip selector">' + icon(iconName || 'search') + '<span></span></div>');
                el.lastChild.textContent = text;
                app.bind(el, function () { SearchHistory.add(text); self.setQuery(text, true); });
                return el;
            }
        });
        cleanNode(this.slots[slot].el);
        this.slots[slot].el.appendChild(s.el);
        this.slots[slot].row = row;
    };

    SearchPage.prototype.renderIdle = function () {
        var self = this, app = this.app;
        this.token++;
        this.clearSlots();
        this.chips('history', T('search_history'), SearchHistory.list(), 'history');
        var hint = dom('<div class="aur-hint"></div>');
        hint.textContent = T('search_hint');
        this.slots.hint.el.appendChild(hint);
        var token = this.token;
        app.net.tmdb('trending/all/day', {}, function (json) {
            if (self.dead || token !== self.token) return;
            var seen = {}, titles = [];
            var list = normalizeList(json.results);
            for (var i = 0; i < list.length && titles.length < 14; i++) {
                var t = titleOf(list[i]);
                if (t && !seen[t.toLowerCase()]) { seen[t.toLowerCase()] = true; titles.push(t); }
            }
            self.chips('popular', T('search_popular'), titles, 'popular');
            self.layout(true);
        }, function () {}, 60 * 60 * 1000);
        this.layout(true);
    };

    SearchPage.prototype.search = function (final) {
        var self = this, app = this.app;
        var q = this.query.replace(/^\s+|\s+$/g, '');
        if (q.length < 2) { if (!q) this.renderIdle(); return; }
        this.token++;
        var token = this.token;
        this.results = { movie: { items: [], seen: {}, page: 0, pages: 1, loading: false }, tv: { items: [], seen: {}, page: 0, pages: 1, loading: false }, person: { items: [], seen: {}, page: 0, pages: 1, loading: false } };
        this.pending = 3;
        this.clearSlots();
        var st = dom('<div class="aur-hint"></div>');
        st.textContent = T('loading');
        this.slots.status.el.appendChild(st);

        var local = Library.searchLocal(q);
        if (local.length) this.fillCards('local', T('in_library'), local);

        var histMatches = SearchHistory.list().filter(function (h) { return h.toLowerCase().indexOf(q.toLowerCase()) === 0 && h.toLowerCase() !== q.toLowerCase(); }).slice(0, 4);
        this.histMatches = histMatches;
        if (histMatches.length) this.chips('suggest', T('suggestions'), histMatches, 'history');
        this.layout(true);

        this.loadSource('movie', q, token);
        this.loadSource('tv', q, token);
        this.loadSource('person', q, token);
    };

    SearchPage.prototype.loadSource = function (kind, q, token) {
        var self = this, app = this.app;
        var r = this.results[kind];
        if (!r || r.loading || r.page >= r.pages || r.page >= 20) return;
        r.loading = true;
        var next = r.page + 1;
        app.net.tmdb('search/' + kind, { query: q, page: next, include_adult: 'false' }, function (json) {
            if (self.dead || token !== self.token) return;
            r.loading = false;
            r.page = next;
            r.pages = json.total_pages || 1;
            var list = isArray(json.results) ? json.results : [];
            if (kind === 'person') {
                for (var i = 0; i < list.length; i++) {
                    var p = list[i];
                    if (p && p.id && !r.seen[p.id]) { r.seen[p.id] = true; r.items.push(p); }
                }
            } else {
                r.items = r.items.concat(normalizeList(list, kind, r.seen));
            }
            self.renderSource(kind, q, token);
            if (next === 1) self.sourceDone(q, token);
        }, function () {
            if (self.dead || token !== self.token) return;
            r.loading = false;
            if (next === 1) { r.failed = true; self.sourceDone(q, token); }
            else app.notify(T('load_error'));
        }, 5 * 60 * 1000);
    };

    SearchPage.prototype.renderSource = function (kind, q, token) {
        var self = this, app = this.app;
        var r = this.results[kind];
        var title = kind === 'movie' ? T('movies') : kind === 'tv' ? T('tv') : T('persons');
        if (!r.items.length) { cleanNode(this.slots[kind].el); this.slots[kind].row = null; this.layout(true); return; }
        var row;
        if (kind === 'person') {
            var s = app.section(title);
            row = app.track(s, r.items, {
                build: function (p) {
                    var el = dom('<div class="aur-person selector"><div class="aur-person__photo"><div class="aur-card__ph">' + esc(initials(p.name)) + '</div><img class="aur-card__img" alt=""></div><div class="aur-person__name"></div></div>');
                    el.lastChild.textContent = p.name || '';
                    app.lazy.observe(el.querySelector('img'), p.profile_path ? tmdbImg(p.profile_path, 'w185') : '');
                    app.bind(el, function () { SearchHistory.add(self.query); openPerson(p); });
                    return el;
                }
            });
            cleanNode(this.slots[kind].el);
            this.slots[kind].el.appendChild(s.el);
            this.slots[kind].row = row;
        } else {
            row = this.fillCards(kind, title, r.items);
        }
        row.more = function () { self.loadSource(kind, q, token); };
        if (kind !== 'person') this.updateSuggest();
        this.layout(true);
    };

    SearchPage.prototype.fillCards = function (slot, title, items) {
        var self = this, app = this.app;
        var s = app.section(title);
        var row = app.track(s, items, { onEnter: function (item) { SearchHistory.add(self.query); openFull(item); } });
        cleanNode(this.slots[slot].el);
        this.slots[slot].el.appendChild(s.el);
        this.slots[slot].row = row;
        return row;
    };

    /* Автодополнение: история + самые популярные названия из ответов (без дублей) */
    SearchPage.prototype.updateSuggest = function () {
        var pool = this.results.movie.items.concat(this.results.tv.items);
        pool.sort(function (a, b) { return (b.popularity || 0) - (a.popularity || 0); });
        var seen = {}, out = [];
        var q = this.query.toLowerCase();
        var push = function (t) {
            if (!t) return;
            var k = t.toLowerCase();
            if (seen[k] || k === q) return;
            seen[k] = true;
            out.push(t);
        };
        for (var i = 0; i < (this.histMatches || []).length; i++) push(this.histMatches[i]);
        for (var j = 0; j < pool.length && out.length < 10; j++) push(titleOf(pool[j]));
        if (this.slots.suggest.row && this.app.focused && this.slots.suggest.row.items.indexOf(this.app.focused) >= 0) return;
        this.chips('suggest', T('suggestions'), out, 'search');
    };

    SearchPage.prototype.sourceDone = function (q, token) {
        this.pending--;
        if (this.pending > 0) return;
        cleanNode(this.slots.status.el);
        this.slots.status.row = null;
        var r = this.results;
        var any = r.movie.items.length || r.tv.items.length || r.person.items.length || this.slots.local.row;
        if (!any) {
            var allFailed = r.movie.failed && r.tv.failed && r.person.failed;
            var self = this;
            var m = this.app.message(allFailed ? T('no_source') : T('nothing'), allFailed ? T('retry') : null, function () { self.search(true); });
            this.slots.status.el.appendChild(m.el);
            if (m.button) this.slots.status.row = { el: m.el, items: [m.button] };
        }
        this.layout(true);
    };

    SearchPage.prototype.layout = function (keep) {
        var self = this;
        var rows = [];
        for (var i = 0; i < this.kbRows.length; i++) {
            rows.push({ items: this.kbRows[i], pane: 'kb', pin: 0, el: this.keysEl, scroller: this.pane,
                rightTo: function () { return self.firstResultRow(); },
                onFocus: (function (idx) { return function () { self.lastKbRow = idx; }; })(i) });
        }
        var order = ['suggest', 'history', 'popular', 'movie', 'tv', 'person', 'local', 'status'];
        var kbCount = rows.length;
        for (var j = 0; j < order.length; j++) {
            var row = this.slots[order[j]].row;
            if (!row) continue;
            row.pane = 'res';
            row.scroller = this.pane;
            row.leftTo = function () { return Math.min(self.lastKbRow, kbCount - 1); };
            rows.push(row);
        }
        this.rows = rows;
        this.commit(keep);
    };

    SearchPage.prototype.firstResultRow = function () {
        for (var i = 0; i < this.rows.length; i++) if (this.rows[i].pane === 'res') return i;
        return null;
    };

    SearchPage.prototype.resume = function () { this.layout(true); };

    SearchPage.prototype.destroy = function () {
        this.live.cancel();
        this.token++;
        Page.prototype.destroy.call(this);
    };

    /* ==================================================================
     *  Коллекции: список
     * ================================================================== */

    function CollectionsPage(app, params) {
        Page.call(this, app, params);
        this.gridEl = dom('<div class="aur-grid"></div>');
        this.noteEl = dom('<div></div>');
        this.el.appendChild(this.gridEl);
        this.el.appendChild(this.noteEl);
    }
    inherit(CollectionsPage);
    CollectionsPage.prototype.title = function () { return T('collections'); };
    CollectionsPage.prototype.subtitle = function () { var n = Collections.all().length; return n ? T('items_count', { n: n }) : ''; };

    CollectionsPage.prototype.actions = function () {
        var self = this;
        return [{ icon: 'plus', label: T('create_collection'), run: function () { self.createNew(); } }];
    };

    CollectionsPage.prototype.createNew = function () {
        var self = this;
        this.app.prompt(T('collection_name'), '', function (name) {
            var c = Collections.create(name);
            self.focusId = c.id;
            self.render();
            self.app.notify(T('saved'));
        });
    };

    CollectionsPage.prototype.start = function () { this.render(); };

    CollectionsPage.prototype.tile = function (c, index) {
        var app = this.app, self = this;
        var el = dom('<div class="aur-tile selector"><div class="aur-tile__mosaic"></div><div class="aur-tile__shade"></div><div class="aur-tile__sub"></div><div class="aur-tile__name"></div></div>');
        var h = hue(c.name + c.id);
        el.style.background = 'linear-gradient(135deg,hsla(' + h + ',80%,50%,.5),rgba(10,14,36,.95))';
        qs(el, '.aur-tile__name').textContent = c.name;
        qs(el, '.aur-tile__sub').textContent = T('items_count', { n: c.items.length });
        var mosaic = qs(el, '.aur-tile__mosaic');
        for (var i = 0; i < Math.min(3, c.items.length); i++) {
            var src = backdropOf(c.items[i], 'w300') || posterOf(c.items[i], 'w185');
            if (src) {
                var cell = dom('<div></div>');
                cell.style.backgroundImage = 'url("' + src.replace(/"/g, '%22') + '")';
                mosaic.appendChild(cell);
            }
        }
        el._aurCollection = c.id;
        app.bind(el, function () { app.go('collection', { id: c.id }, c.name); }, function () { self.menu(c, index); });
        return el;
    };

    CollectionsPage.prototype.menu = function (c, index) {
        var self = this, app = this.app;
        app.select(c.name, [
            { title: T('open'), act: 'open' },
            { title: T('rename'), act: 'rename' },
            { title: T('move_left'), act: 'left' },
            { title: T('move_right'), act: 'right' },
            { title: T('delete_collection'), act: 'delete' }
        ], function (a) {
            if (a.act === 'open') app.go('collection', { id: c.id }, c.name);
            else if (a.act === 'rename') app.prompt(T('collection_name'), c.name, function (v) { Collections.rename(c.id, v); self.focusId = c.id; self.render(); });
            else if (a.act === 'left' || a.act === 'right') { Collections.moveCollection(c.id, a.act === 'left' ? -1 : 1); self.focusId = c.id; self.render(); }
            else if (a.act === 'delete') app.confirm(T('confirm_delete', { t: c.name }), T('yes_delete'), function () { Collections.remove(c.id); self.render(); });
        });
    };

    CollectionsPage.prototype.render = function () {
        var app = this.app, self = this;
        cleanNode(this.gridEl);
        cleanNode(this.noteEl);
        var els = [];
        var create = dom('<div class="aur-tile aur-tile--create selector">' + icon('plus') + '<div class="aur-tile__label"></div></div>');
        qs(create, '.aur-tile__label').textContent = T('create_collection');
        app.bind(create, function () { self.createNew(); });
        this.gridEl.appendChild(create);
        els.push(create);
        var list = Collections.all();
        var focusEl = null;
        for (var i = 0; i < list.length; i++) {
            var t = this.tile(list[i], i);
            if (this.focusId && list[i].id === this.focusId) focusEl = t;
            this.gridEl.appendChild(t);
            els.push(t);
        }
        if (!list.length) {
            var m = app.message(T('collections_empty'));
            this.noteEl.appendChild(m.el);
        }
        this.els = els;
        this.focusId = null;
        this.layout(true, focusEl);
        if (this.current()) app.updateSubtitle();
    };

    CollectionsPage.prototype.layout = function (keep, focusEl) {
        this.rows = this.app.gridRows(this.els || [], 'collections', this.gridEl);
        if (this.current()) this.app.applyRows(keep, focusEl || null);
    };

    CollectionsPage.prototype.resume = function () { this.render(); };
    CollectionsPage.prototype.onResize = function () { this.layout(true); };
    CollectionsPage.prototype.onLibraryChange = function () { if (this.current() && !this.app.moving) this.render(); };

    /* ==================================================================
     *  Коллекция: карточки, перемещение, перенос, удаление
     * ================================================================== */

    function CollectionPage(app, params) {
        Page.call(this, app, params);
        this.id = params.id;
        this.gridEl = dom('<div class="aur-grid"></div>');
        this.noteEl = dom('<div></div>');
        this.el.appendChild(this.gridEl);
        this.el.appendChild(this.noteEl);
    }
    inherit(CollectionPage);

    CollectionPage.prototype.col = function () { return Collections.get(this.id); };
    CollectionPage.prototype.title = function () { var c = this.col(); return c ? c.name : T('collections'); };
    CollectionPage.prototype.subtitle = function () { var c = this.col(); return c ? T('items_count', { n: c.items.length }) : ''; };

    CollectionPage.prototype.actions = function () {
        var self = this, app = this.app;
        var c = this.col();
        if (!c) return [];
        return [
            { icon: 'edit', label: T('rename'), run: function () {
                app.prompt(T('collection_name'), c.name, function (v) { Collections.rename(c.id, v); app.renderTop(); });
            } },
            { icon: 'sort', label: T('sort'), run: function () { self.pickOrder(); } },
            { icon: 'trash', label: T('delete_collection'), run: function () {
                app.confirm(T('confirm_delete', { t: c.name }), T('yes_delete'), function () { Collections.remove(c.id); app.pop(); });
            } }
        ];
    };

    CollectionPage.prototype.pickOrder = function () {
        var self = this, c = this.col();
        if (!c) return;
        this.app.select(T('sort'), [
            { title: T('sort_title'), by: 'title' },
            { title: T('sort_date'), by: 'year' },
            { title: T('sort_rating'), by: 'rating' }
        ], function (a) {
            c.items.sort(function (x, y) {
                if (a.by === 'title') return titleOf(x).localeCompare(titleOf(y));
                if (a.by === 'year') return String(y.release_date || y.first_air_date || '').localeCompare(String(x.release_date || x.first_air_date || ''));
                return (Number(y.vote_average) || 0) - (Number(x.vote_average) || 0);
            });
            Collections.save();
            self.render();
        });
    };

    CollectionPage.prototype.start = function () { this.render(); };

    CollectionPage.prototype.render = function (focusIndex) {
        var app = this.app, self = this;
        var c = this.col();
        cleanNode(this.gridEl);
        cleanNode(this.noteEl);
        this.els = [];
        if (!c) { this.rows = []; this.commit(false); return; }
        var items = normalizeList(c.items);
        for (var i = 0; i < items.length; i++) {
            (function (item) {
                var el = app.card(item, { menu: function () { return self.extraMenu(item); } });
                self.gridEl.appendChild(el);
                self.els.push(el);
            })(items[i]);
        }
        if (!items.length) this.noteEl.appendChild(app.message(T('collection_empty')).el);
        var focusEl = focusIndex !== undefined ? this.els[Math.min(focusIndex, this.els.length - 1)] : null;
        this.layout(true, focusEl);
        if (this.current()) app.updateSubtitle();
    };

    CollectionPage.prototype.layout = function (keep, focusEl) {
        this.rows = this.app.gridRows(this.els || [], 'collection', this.gridEl);
        if (this.current()) this.app.applyRows(keep, focusEl || null);
    };

    CollectionPage.prototype.indexOfItem = function (item) {
        var c = this.col();
        return c ? Collections.indexOf(c, item) : -1;
    };

    CollectionPage.prototype.extraMenu = function (item) {
        var self = this, app = this.app;
        var c = this.col();
        if (!c) return [];
        return [
            { title: T('move'), run: function () { self.startMove(item); } },
            { title: T('move_start'), run: function () { var i = self.indexOfItem(item); Collections.moveItem(c.id, i, 0); self.render(0); } },
            { title: T('move_end'), run: function () { var i = self.indexOfItem(item); Collections.moveItem(c.id, i, c.items.length - 1); self.render(c.items.length - 1); } },
            { title: T('move_to'), run: function () { self.transfer(item); } },
            { title: T('remove_from_collection'), run: function () {
                var i = self.indexOfItem(item);
                Collections.removeItem(c.id, item);
                app.notify(T('removed_from', { t: c.name }));
                self.render(Math.max(0, i));
            } }
        ];
    };

    CollectionPage.prototype.transfer = function (item) {
        var self = this, app = this.app, c = this.col();
        var others = Collections.all().filter(function (o) { return o.id !== c.id; });
        var items = others.map(function (o) { return { title: o.name, subtitle: T('items_count', { n: o.items.length }), cid: o.id }; });
        items.unshift({ title: '+ ' + T('new_collection'), create: true });
        app.select(T('move_to'), items, function (a) {
            var i = self.indexOfItem(item);
            if (a.create) {
                app.prompt(T('collection_name'), '', function (name) {
                    var n = Collections.create(name);
                    Collections.transfer(c.id, n.id, item);
                    app.notify(T('added_to', { t: n.name }));
                    self.render(Math.max(0, i - 1));
                });
                return;
            }
            var target = Collections.get(a.cid);
            if (target && Collections.transfer(c.id, a.cid, item)) {
                app.notify(T('added_to', { t: target.name }));
                self.render(Math.max(0, i - 1));
            }
        });
    };

    /* Режим перемещения: стрелки двигают карточку, OK / Назад — сохранить */
    CollectionPage.prototype.startMove = function (item) {
        var self = this, app = this.app, c = this.col();
        var index = this.indexOfItem(item);
        if (!c || index < 0) return;
        var el = this.els[index];
        if (!el) return;
        addClass(el, 'is-moving');
        app.showBanner(T('move_mode'));
        app.locate(el);
        app.moving = {
            onMove: function (dir) {
                var cols = self.rows.length ? self.rows[0].items.length : 1;
                var delta = dir === 'left' ? -1 : dir === 'right' ? 1 : dir === 'up' ? -cols : cols;
                var from = self.els.indexOf(el);
                var to = Math.max(0, Math.min(self.els.length - 1, from + delta));
                if (to === from) return;
                Collections.moveItem(c.id, from, to, true);
                self.els.splice(from, 1);
                self.els.splice(to, 0, el);
                var ref = self.els[to + 1] || null;
                self.gridEl.insertBefore(el, ref);
                self.rows = app.gridRows(self.els, 'collection', self.gridEl);
                app.rows = self.rows;
                for (var r = 0; r < self.rows.length; r++) {
                    var ci = self.rows[r].items.indexOf(el);
                    if (ci >= 0) { app.row = r; app.col = ci; app.ensureVisible(self.rows[r], el); break; }
                }
            },
            onDone: function () {
                app.moving = null;
                removeClass(el, 'is-moving');
                app.hideBanner();
                Collections.save();
                app.notify(T('saved'));
                self.render(self.els.indexOf(el));
            }
        };
    };

    CollectionPage.prototype.resume = function () {
        var self = this;
        if (!this.col()) { setTimeout(function () { if (!self.dead) self.app.pop(); }, 0); return; }
        this.render();
    };
    CollectionPage.prototype.onResize = function () { this.layout(true); };
    CollectionPage.prototype.onLibraryChange = function () { if (this.current() && !this.app.moving && this.col()) this.render(); };

    /* ==================================================================
     *  Избранное (закладки Lampa) и история просмотров
     * ================================================================== */

    function LibraryPage(app, params) {
        Page.call(this, app, params);
        this.mode = params.mode || 'favorites';
        this.type = this.mode === 'history' ? 'history' : (params.type || 'book');
        this.gridEl = dom('<div class="aur-grid"></div>');
        this.noteEl = dom('<div></div>');
        this.el.appendChild(this.gridEl);
        this.el.appendChild(this.noteEl);
    }
    inherit(LibraryPage);

    LibraryPage.prototype.title = function () { return this.mode === 'history' ? T('history') : T('favorites'); };
    LibraryPage.prototype.subtitle = function () { return this.count ? T('items_count', { n: this.count }) : ''; };

    LibraryPage.prototype.actions = function () {
        if (this.mode === 'history') return [];
        var self = this, out = [];
        var types = ['book', 'like', 'wath'];
        for (var i = 0; i < types.length; i++) {
            (function (t) {
                out.push({ icon: t === 'book' ? 'favorites' : t === 'like' ? 'star' : 'calendar', label: T('bookmarks_' + t), on: self.type === t, run: function () {
                    if (self.type === t) return;
                    self.type = t;
                    self.app.renderTop();
                    self.render(0);
                } });
            })(types[i]);
        }
        return out;
    };

    LibraryPage.prototype.start = function () { this.render(); };

    LibraryPage.prototype.render = function (focusIndex) {
        var app = this.app, self = this;
        var list = Library.get(this.type);
        this.sig = list.map(keyOf).join(',');
        this.count = list.length;
        cleanNode(this.gridEl);
        cleanNode(this.noteEl);
        this.els = [];
        for (var i = 0; i < list.length; i++) {
            (function (item) {
                var el = app.card(item, {
                    progress: self.mode === 'history',
                    menu: function () {
                        return [{ title: self.mode === 'history' ? T('remove_from_history') : T('delete') + ' · ' + T('bookmarks_' + self.type), run: function () {
                            var idx = self.els.indexOf(el);
                            Library.remove(self.type, item);
                            self.render(Math.max(0, idx));
                        } }];
                    }
                });
                self.gridEl.appendChild(el);
                self.els.push(el);
            })(list[i]);
        }
        if (!list.length) this.noteEl.appendChild(app.message(this.mode === 'history' ? T('history_empty') : T('favorites_empty')).el);
        var focusEl = focusIndex !== undefined ? this.els[Math.min(focusIndex, this.els.length - 1)] : null;
        this.rows = app.gridRows(this.els, 'library', this.gridEl);
        if (this.current()) { app.applyRows(true, focusEl); app.updateSubtitle(); }
    };

    LibraryPage.prototype.resume = function () {
        var sig = Library.get(this.type).map(keyOf).join(',');
        if (sig !== this.sig) this.render();
        else { this.rows = this.app.gridRows(this.els || [], 'library', this.gridEl); this.commit(true); }
    };
    LibraryPage.prototype.onResize = function () { this.rows = this.app.gridRows(this.els || [], 'library', this.gridEl); this.commit(true); };
    LibraryPage.prototype.onLibraryChange = function () { if (this.current()) this.resume(); };

    function FavoritesPage(app, params) { LibraryPage.call(this, app, extend({}, params, { mode: 'favorites' })); }
    FavoritesPage.prototype = LibraryPage.prototype;
    function HistoryPage(app, params) { LibraryPage.call(this, app, extend({}, params, { mode: 'history' })); }
    HistoryPage.prototype = LibraryPage.prototype;

    PAGES.home = HomePage;
    PAGES.catalog = CatalogPage;
    PAGES.genres = GenresPage;
    PAGES.search = SearchPage;
    PAGES.collections = CollectionsPage;
    PAGES.collection = CollectionPage;
    PAGES.favorites = FavoritesPage;
    PAGES.history = HistoryPage;

    /* ==================================================================
     *  Компонент Lampa
     * ================================================================== */

    var instances = [];

    function AuroraComponent(object) {
        var app = null;
        var placeholder = null;

        this.create = function () {
            try {
                app = new App(object);
                instances.push(app);
            } catch (e) {
                log('create error', e && e.stack ? e.stack : e);
                placeholder = dom('<div style="padding:3em;color:#fff"></div>');
                placeholder.textContent = 'AURORA CINEMA: ' + (e && e.message ? e.message : e);
            }
            if (this.activity && this.activity.loader) this.activity.loader(false);
            return this.render();
        };

        this.render = function (js) {
            var el = app ? app.root : (placeholder || (placeholder = dom('<div></div>')));
            return js ? el : $(el);
        };

        this.start = function () {
            addClass(document.body, 'aurora-page');
            if (app) app.start();
            else {
                Lampa.Controller.add('content', {
                    toggle: function () {},
                    left: function () { Lampa.Controller.toggle('menu'); },
                    up: function () { Lampa.Controller.toggle('head'); },
                    back: function () { Lampa.Activity.backward(); }
                });
                Lampa.Controller.toggle('content');
            }
        };

        this.pause = function () {};

        this.stop = function () {
            removeClass(document.body, 'aurora-page');
            if (app) app.stop();
        };

        this.destroy = function () {
            if (app) {
                var i = instances.indexOf(app);
                if (i >= 0) instances.splice(i, 1);
                app.destroy();
            }
            removeNode(placeholder);
            app = null;
            placeholder = null;
        };
    }

    function isAuroraObject(obj) {
        return !!(obj && obj.activity && obj.activity.component instanceof AuroraComponent);
    }

    /* Открыть экран AURORA (если он уже открыт — просто вернуть фокус) */
    function openPage(page, params, title) {
        try {
            var cur = Lampa.Activity.active();
            if (isAuroraObject(cur) && cur.aurora_page === page && JSON.stringify(cur.aurora_params || {}) === JSON.stringify(params || {})) {
                Lampa.Controller.toggle('content');
                return;
            }
            Lampa.Activity.push({ url: '', title: title || 'AURORA', component: COMPONENT, aurora_page: page, aurora_params: params || {}, page: 1 });
        } catch (e) { log('open page', e); }
    }

    /* ==================================================================
     *  Встраивание в Lampa
     * ================================================================== */

    function applyTheme() {
        toggleClass(document.body, 'aurora-theme', themeOn());
        var fx = resolveFx();
        document.body.className = document.body.className.replace(/\baurora-fx-\w+\b/g, '').replace(/\s+/g, ' ');
        addClass(document.body, 'aurora-fx-' + fx);
        if (!themeOn() || !boolSetting(NS + 'bg', true)) Stage.clear();
        for (var i = 0; i < instances.length; i++) instances[i].applyFx();
    }

    /* 1. Главная Lampa → главная AURORA (компонент «main» подменяется обёрткой) */
    var OriginalMain = null;

    function replaceMainEnabled() { return themeOn() && boolSetting(NS + 'replace_main', true); }

    function overrideMain() {
        if (!Lampa.Component.get) return false;
        var orig = Lampa.Component.get('main');
        if (!orig || orig.aurora_wrapper) return !!orig;
        OriginalMain = orig;
        var Wrapped = function (object) {
            if (replaceMainEnabled()) {
                object.aurora_page = 'home';
                return new AuroraComponent(object);
            }
            return new OriginalMain(object);
        };
        Wrapped.aurora_wrapper = true;
        Lampa.Component.add('main', Wrapped);
        return true;
    }

    /* Если штатная главная уже была создана до загрузки плагина — пересоздаём её */
    function refreshStartScreen() {
        var cur = null;
        try { cur = Lampa.Activity.active(); } catch (e) {}
        if (!cur || !cur.activity) return;
        var staleAurora = cur.component === COMPONENT && !isAuroraObject(cur);
        var plainMain = cur.component === 'main' && replaceMainEnabled() && !isAuroraObject(cur);
        if (staleAurora || plainMain) {
            setTimeout(function () {
                try {
                    if (plainMain && !OriginalMain) Lampa.Activity.replace({ url: '', title: cur.title || T('home'), component: COMPONENT, aurora_page: 'home', page: 1 }, true);
                    else Lampa.Activity.replace();
                } catch (e) { log('refresh', e); }
            }, 0);
        }
    }

    /* 2. Пункты главного меню Lampa открывают экраны AURORA */
    function hookMenu() {
        Lampa.Listener.follow('menu', function (e) {
            if (!e || e.type !== 'action' || typeof e.abort !== 'function') return;
            if (!themeOn() || !boolSetting(NS + 'menu_screens', true)) return;
            var map = { movie: 'movies', tv: 'tv', anime: 'anime', cartoon: 'cartoons' };
            if (map[e.action]) {
                e.abort();
                openPage('catalog', { kind: map[e.action] }, T(map[e.action]));
            } else if (e.action === 'search') {
                e.abort();
                openPage('search', {}, T('search'));
            } else if (e.action === 'main' && !OriginalMain && replaceMainEnabled()) {
                e.abort();
                openPage('home', {}, T('home'));
            }
        });
    }

    /* «Коллекции» — штатная кнопка в главном меню Lampa */
    function addCollectionsToMenu() {
        var svg = '<svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON_PATHS.collections + '</svg>';
        var action = function () { openPage('collections', {}, T('collections')); };
        try {
            if (Lampa.Menu && typeof Lampa.Menu.addButton === 'function') {
                var btn = Lampa.Menu.addButton(svg, T('collections'), action);
                if (btn && btn.attr) btn.attr('data-action', 'aurora_collections');
                return;
            }
        } catch (e) {}
        try {
            var li = $('<li class="menu__item selector" data-action="aurora_collections"><div class="menu__ico">' + svg + '</div><div class="menu__text">' + esc(T('collections')) + '</div></li>');
            li.on('hover:enter', action);
            $('.menu .menu__list').eq(0).append(li);
        } catch (e) { log('menu', e); }
    }

    /* 3. Страница фильма Lampa: кинофон, логотип вместо названия, студии, тип */
    function pickLogo(movie) {
        var logos = movie && movie.images && isArray(movie.images.logos) ? movie.images.logos : [];
        if (!logos.length) return '';
        var lang = String(tmdbLang()).slice(0, 2);
        var pick = function (code) {
            for (var i = 0; i < logos.length; i++) if (logos[i] && logos[i].file_path && logos[i].iso_639_1 === code) return logos[i];
            return null;
        };
        var l = pick(lang) || pick('en') || pick(null) || logos[0];
        return l && l.file_path ? tmdbImg(l.file_path, 'w500') : '';
    }

    function enhanceFull(e) {
        var movie = e.data && e.data.movie;
        var body = e.body && e.body[0] ? e.body[0] : null;
        if (!movie || !body) return;
        var cur = null;
        try { cur = Lampa.Activity.active(); } catch (er) {}
        if (cur && cur.component === 'full') Stage.setItem(movie);

        var fs = body.querySelector('.full-start-new');
        if (!fs || fs._aurora) return;
        fs._aurora = true;
        addClass(fs, 'aur-full');

        var titleEl = fs.querySelector('.full-start-new__title');
        var logo = pickLogo(movie);
        if (titleEl && logo) {
            var img = new Image();
            img.className = 'aur-full__logo';
            img.alt = titleOf(movie);
            img.onload = function () {
                img.onload = img.onerror = null;
                titleEl.textContent = '';
                titleEl.appendChild(img);
                addClass(titleEl, 'aur-has-logo');
            };
            img.onerror = function () { img.onload = img.onerror = null; };
            img.src = logo;
        }

        var headEl = fs.querySelector('.full-start-new__head');
        if (headEl) {
            var type = dom('<span class="aur-full__type"></span>');
            type.textContent = typeOf(movie) === 'tv' ? T('series') : T('movie');
            headEl.insertBefore(type, headEl.firstChild);
            removeClass(headEl, 'hide');
        }

        var details = fs.querySelector('.full-start-new__details');
        if (details && details.parentNode && movie.overview) {
            var descr = dom('<div class="aur-full__descr"></div>');
            descr.textContent = movie.overview;
            details.parentNode.insertBefore(descr, details.nextSibling);
        }

        var companies = isArray(movie.production_companies) ? movie.production_companies.slice(0, 4) : [];
        var rate = fs.querySelector('.full-start-new__rate-line');
        if (companies.length && rate && rate.parentNode) {
            var row = dom('<div class="aur-full__studios"></div>');
            for (var i = 0; i < companies.length; i++) {
                var c = companies[i];
                if (!c || !c.name) continue;
                var chip = dom('<div class="aur-studio"></div>');
                if (c.logo_path) {
                    var li = document.createElement('img');
                    li.alt = c.name;
                    li.src = tmdbImg(c.logo_path, 'w185');
                    (function (chipEl, name, image) {
                        image.onerror = function () { image.onerror = null; chipEl.textContent = name; addClass(chipEl, 'is-text'); };
                    })(chip, c.name, li);
                    chip.appendChild(li);
                } else {
                    chip.textContent = c.name;
                    addClass(chip, 'is-text');
                }
                row.appendChild(chip);
            }
            rate.parentNode.insertBefore(row, rate);
        }
    }

    function hookFull() {
        Lampa.Listener.follow('full', function (e) {
            if (!e || e.type !== 'complite' || !themeOn()) return;
            try { enhanceFull(e); } catch (er) { log('full', er && er.stack ? er.stack : er); }
        });
        Lampa.Listener.follow('activity', function (e) {
            if (!e || e.type !== 'start' || !themeOn()) return;
            if (isAuroraObject(e.object)) return;
            if (e.component === 'full' && e.object && e.object.card && e.object.card.backdrop_path) Stage.setItem(e.object.card);
            else Stage.clear();
        });
    }

    /* 4. Настройки */
    function addSettings() {
        if (!Lampa.SettingsApi || !Lampa.SettingsApi.addComponent) return;
        var svg = '<svg viewBox="0 0 48 48" width="36" height="36"><path d="M6 34c6-14 12-22 18-22s12 8 18 22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="12" r="3" fill="#fff"/></svg>';
        try {
            Lampa.SettingsApi.addComponent({ component: COMPONENT, name: 'AURORA CINEMA', icon: svg });
            var add = function (name, type, def, title, descr, onChange, values) {
                var p = { name: NS + name, type: type, 'default': def };
                if (values) p.values = values;
                Lampa.SettingsApi.addParam({ component: COMPONENT, param: p, field: { name: title, description: descr }, onChange: onChange });
            };
            add('theme', 'trigger', true, T('set_theme'), T('set_theme_descr'), applyTheme);
            add('replace_main', 'trigger', true, T('set_main'), T('set_main_descr'));
            add('menu_screens', 'trigger', true, T('set_menu'), T('set_menu_descr'));
            var fx = {};
            fx.auto = T('fx_auto'); fx.high = T('fx_high'); fx.balanced = T('fx_balanced'); fx.lite = T('fx_lite');
            add('fx', 'select', 'auto', T('set_fx'), T('set_fx_descr'), applyTheme, fx);
            add('bg', 'trigger', true, T('set_bg'), T('set_bg_descr'), applyTheme);
            add('hero_autoplay', 'trigger', true, T('set_autoplay'), T('set_autoplay_descr'));
        } catch (e) { log('settings', e); }
    }

    function init() {
        if (window.aurora_cinema_inited) return;
        window.aurora_cinema_inited = true;
        try {
            addSettings();
            injectStyles(resolveFx());
            Stage.build();
            applyTheme();
            Collections.load();
            Lampa.Component.add(COMPONENT, AuroraComponent);
            overrideMain();
            hookMenu();
            hookFull();
            addCollectionsToMenu();
            refreshStartScreen();
            log('ready', VERSION);
        } catch (e) {
            log('init error', e && e.stack ? e.stack : e);
        }
    }

    function boot(tries) {
        if (!lampaReady()) {
            if ((tries || 0) < 200) setTimeout(function () { boot((tries || 0) + 1); }, 100);
            return;
        }
        if (window.appready) init();
        else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
    }

    boot(0);
})();
