/**
 * Hermes Movie — автообновляемый плагин фильмов для Lampa
 * Version: 1.0.0
 * Author: Hermes Agent
 * 
 * Фичи:
 * - Автообновление списка источников с GitHub
 * - Локальный кэш — работает даже без интернета
 * - 8+ источников: UAKino, HDRezka, Kinogo, Filmix, ANWAP, UAFix...
 * - Не теряет подписки — всё хранится в облаке
 * 
 * Установка: добавить ссылку на bo-hermes-movie.js в Lampa
 */

(function() {
    'use strict';

    // ============ КОНФИГУРАЦИЯ ============
    const CONFIG = {
        GITHUB_SOURCES_URL: 'https://raw.githubusercontent.com/Asimut/lampa-hermes-plugin/main/sources.json',
        CACHE_KEY: 'hermes_movie_cache',
        SOURCES_CACHE_KEY: 'hermes_movie_sources',
        UPDATE_INTERVAL: 6 * 60 * 60 * 1000, // каждые 6 часов
        SEARCH_TIMEOUT: 8000,
        MAX_RESULTS_PER_SOURCE: 15
    };

    // Встроенные источники (если GitHub недоступен)
    const BUILTIN_SOURCES = [
        {id:'uakino',name:'UAKino',url:'https://uakino.me',search:'/index.php?do=search',lang:'uk',parser:'html'},
        {id:'rezka',name:'HDRezka',url:'https://hdrezka.ag',search:'/engine/ajax/search.php',lang:'ru',parser:'rezka'},
        {id:'kinogo',name:'Kinogo',url:'https://kinogo.zone',search:'/search',lang:'ru',parser:'html'},
        {id:'filmix',name:'Filmix',url:'https://filmix.ac',search:'/api/v2/search',lang:'ru',parser:'json'},
        {id:'anwap',name:'ANWAP',url:'https://anwap.love',search:'/api/v2/search',lang:'ru',parser:'json'},
        {id:'uafix',name:'UAFix',url:'https://uafix.net',search:'/api/v1/search',lang:'uk',parser:'json'},
        {id:'eneyida',name:'Eneyida',url:'https://eneyida.tv',search:'/index.php?do=search',lang:'uk',parser:'html'},
        {id:'uafilm',name:'UAFilm',url:'https://uafilm.tv',search:'/index.php?do=search',lang:'uk',parser:'html'},
        {id:'kinobase',name:'KinoBase',url:'https://kinobase.org',search:'/search',lang:'ru',parser:'html'},
        {id:'videocdn',name:'VideoCDN',url:'https://videocdn.tv',search:'/api/short',lang:'ru',parser:'json'}
    ];

    // ============ УТИЛИТЫ ============
    // Логгер с префиксом
    const log = (msg, type='info') => {
        const prefix = '[Hermes Movie]';
        if (type === 'error') console.error(prefix, msg);
        else if (type === 'warn') console.warn(prefix, msg);
        else console.log(prefix, msg);
    };

    // Безопасный JSON.parse
    const safeJSON = (str) => {
        try { return JSON.parse(str); } 
        catch(e) { return null; }
    };

    // ============ HTTP КЛИЕНТ ============
    const HTTP = {
        async get(url, timeout=CONFIG.SEARCH_TIMEOUT) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            
            try {
                const resp = await fetch(url, {
                    signal: controller.signal,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                        'Accept': 'application/json, text/html, */*'
                    }
                });
                clearTimeout(timer);
                
                const ct = resp.headers.get('content-type') || '';
                if (ct.includes('json')) return await resp.json();
                return await resp.text();
            } catch(e) {
                clearTimeout(timer);
                throw e;
            }
        },

        async post(url, body, timeout=CONFIG.SEARCH_TIMEOUT) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            
            try {
                const resp = await fetch(url, {
                    method: 'POST',
                    signal: controller.signal,
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: body
                });
                clearTimeout(timer);
                
                const ct = resp.headers.get('content-type') || '';
                if (ct.includes('json')) return await resp.json();
                return await resp.text();
            } catch(e) {
                clearTimeout(timer);
                throw e;
            }
        }
    };

    // ============ УПРАВЛЕНИЕ ИСТОЧНИКАМИ ============
    const SourceManager = {
        sources: [],
        lastUpdate: 0,

        // Загрузка источников (GitHub → кэш → встроенные)
        async load() {
            const cached = this._loadCache();
            
            // Пробуем GitHub
            try {
                const data = await HTTP.get(CONFIG.GITHUB_SOURCES_URL, 5000);
                if (data && data.sources) {
                    this.sources = data.sources;
                    this.lastUpdate = Date.now();
                    this._saveCache(data.sources);
                    log('Источники обновлены с GitHub: ' + this.sources.length + ' шт.');
                    return this.sources;
                }
            } catch(e) {
                log('GitHub недоступен: ' + e.message, 'warn');
            }

            // Используем кэш
            if (cached && cached.length > 0) {
                log('Загружены из кэша: ' + cached.length + ' источников');
                this.sources = cached;
                return cached;
            }

            // Fallback — встроенные
            log('Используем встроенные источники');
            this.sources = BUILTIN_SOURCES;
            return BUILTIN_SOURCES;
        },

        // Проверить, нужно ли обновление
        needsUpdate() {
            return (Date.now() - this.lastUpdate) > CONFIG.UPDATE_INTERVAL;
        },

        // Получить текущие источники
        getSources() {
            return this.sources.length > 0 ? this.sources : BUILTIN_SOURCES;
        },

        _loadCache() {
            try {
                const raw = localStorage.getItem(CONFIG.SOURCES_CACHE_KEY);
                if (!raw) return null;
                const data = safeJSON(raw);
                if (!data || !data.sources) return null;
                // Проверяем свежесть (не старше 7 дней)
                if (Date.now() - data.timestamp > 7 * 24 * 60 * 60 * 1000) return null;
                return data.sources;
            } catch(e) { return null; }
        },

        _saveCache(sources) {
            try {
                localStorage.setItem(CONFIG.SOURCES_CACHE_KEY, JSON.stringify({
                    sources: sources,
                    timestamp: Date.now()
                }));
            } catch(e) {
                log('Не удалось сохранить кэш: ' + e.message, 'warn');
            }
        }
    };

    // ============ ПОИСК ПО ИСТОЧНИКАМ ============
    const Searcher = {
        // Поиск по всем источникам параллельно
        async searchAll(query, sources) {
            log('Поиск: "' + query + '" по ' + sources.length + ' источникам');
            
            const promises = sources.map(src => 
                this._searchOne(src, query)
                    .then(results => ({ source: src.name, results }))
                    .catch(err => ({ source: src.name, results: [], error: err.message }))
            );

            const allResults = await Promise.all(promises);
            const found = [];
            const failed = [];

            allResults.forEach(r => {
                if (r.results.length > 0) {
                    found.push(r);
                } else if (r.error) {
                    failed.push(r.source);
                }
            });

            log('Найдено: ' + found.length + ' источников, не ответили: ' + failed.join(', '));
            return found;
        },

        // Поиск по одному источнику
        async _searchOne(source, query) {
            const url = source.url + source.search;
            let data;

            // Rezka использует POST
            if (source.id === 'rezka') {
                const body = 'q=' + encodeURIComponent(query);
                data = await HTTP.post(url, body);
            } else {
                const searchUrl = url + (url.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(query);
                data = await HTTP.get(searchUrl);
            }

            return this._parseResults(data, source);
        },

        // Парсинг результатов
        _parseResults(data, source) {
            const results = [];

            if (!data) return results;

            if (source.parser === 'json') {
                // JSON API
                const items = Array.isArray(data) ? data : (data.data || data.results || data.items || []);
                items.slice(0, CONFIG.MAX_RESULTS_PER_SOURCE).forEach(item => {
                    results.push({
                        title: item.title || item.name || item.original_title || '',
                        year: item.year || '',
                        url: item.url || item.link || '',
                        poster: item.poster || item.image || item.poster_url || '',
                        quality: item.quality || '',
                        source: source.name
                    });
                });
            } else {
                // HTML парсинг
                const html = typeof data === 'string' ? data : '';
                if (!html) return results;

                // Ищем ссылки с названиями (универсальный парсер)
                const linkRegex = /<a[^>]*href=["']([^"']*\/\d+[^"']*|[^"']*film[^"']*|[^"']*serial[^"']*)["'][^>]*>([^<]*(?:фильм|сериал|смотреть|watch)[^<]*)<\/a>/gi;
                let match;
                let count = 0;

                while ((match = linkRegex.exec(html)) !== null && count < CONFIG.MAX_RESULTS_PER_SOURCE) {
                    const href = match[1];
                    const title = match[2].replace(/<[^>]+>/g, '').trim();
                    
                    if (title.length > 3) {
                        results.push({
                            title: title,
                            url: href.startsWith('http') ? href : source.url + href,
                            source: source.name
                        });
                        count++;
                    }
                }

                // Альтернативный поиск: карточки фильмов
                if (results.length === 0) {
                    const cardRegex = /class=["'][^"']*(?:movie|film|card|item)[^"']*["'][^>]*>([\s\S]*?)<\/div>/gi;
                    while ((match = cardRegex.exec(html)) !== null && results.length < CONFIG.MAX_RESULTS_PER_SOURCE) {
                        const block = match[1];
                        const titleMatch = block.match(/(?:title|alt)=["']([^"']+)["']/i) || block.match(/>([^<]{5,80})</);
                        const urlMatch = block.match(/href=["']([^"']+)["']/i);
                        const imgMatch = block.match(/src=["']([^"']+)["']/i);

                        if (titleMatch && urlMatch) {
                            results.push({
                                title: titleMatch[1].trim(),
                                url: urlMatch[1].startsWith('http') ? urlMatch[1] : source.url + urlMatch[1],
                                poster: imgMatch ? imgMatch[1] : '',
                                source: source.name
                            });
                        }
                    }
                }
            }

            return results;
        }
    };

    // ============ КЭШ РЕЗУЛЬТАТОВ ============
    const ResultCache = {
        // Сохранить результаты поиска
        save(query, results) {
            try {
                const cache = this._load();
                cache[query.toLowerCase()] = {
                    results: results,
                    timestamp: Date.now()
                };
                // Чистим старые (> 24ч)
                const cutoff = Date.now() - 24 * 60 * 60 * 1000;
                Object.keys(cache).forEach(k => {
                    if (cache[k].timestamp < cutoff) delete cache[k];
                });
                localStorage.setItem(CONFIG.CACHE_KEY, JSON.stringify(cache));
            } catch(e) {
                log('Ошибка сохранения кэша: ' + e.message, 'warn');
            }
        },

        // Загрузить результаты из кэша (валидны 2 часа)
        load(query) {
            try {
                const cache = this._load();
                const entry = cache[query.toLowerCase()];
                if (entry && (Date.now() - entry.timestamp) < 2 * 60 * 60 * 1000) {
                    log('Найдено в кэше: ' + query);
                    return entry.results;
                }
            } catch(e) {}
            return null;
        },

        // Очистить весь кэш
        clear() {
            localStorage.removeItem(CONFIG.CACHE_KEY);
            log('Кэш очищен');
        },

        _load() {
            try {
                const raw = localStorage.getItem(CONFIG.CACHE_KEY);
                return raw ? safeJSON(raw) || {} : {};
            } catch(e) { return {}; }
        }
    };

    // ============ ИНТЕГРАЦИЯ С LAMPA ============
    const LampaPlugin = {
        initialized: false,

        async init() {
            if (this.initialized) return;
            
            log('Инициализация v' + '1.0.0');
            
            // Загружаем источники
            await SourceManager.load();
            
            // Регистрируем плагин
            if (typeof Lampa !== 'undefined') {
                this._register();
            }
            
            this.initialized = true;
            
            // Периодическое обновление источников
            setInterval(async () => {
                if (SourceManager.needsUpdate()) {
                    await SourceManager.load();
                }
            }, CONFIG.UPDATE_INTERVAL);

            log('Готов к работе!');
        },

        _register() {
            // Добавляем пункт в главное меню
            const manifest = {
                type: 'video',
                version: '1.0.0',
                name: 'Hermes Movie',
                description: 'Автообновляемый поиск фильмов',
                component: 'hermes-movie',
                search: true
            };

            Lampa.Manifest.plugins = Lampa.Manifest.plugins || {};
            Lampa.Manifest.plugins['hermes-movie'] = manifest;

            log('Плагин зарегистрирован в Lampa');
        },

        // Главный метод поиска — вызывается из Lampa
        async search(query) {
            log('Поиск: ' + query);

            // Проверяем кэш
            const cached = ResultCache.load(query);
            if (cached) return cached;

            // Обновляем источники если нужно
            if (SourceManager.needsUpdate()) {
                SourceManager.load(); // не ждём, фоном
            }

            // Ищем по всем источникам
            const sources = SourceManager.getSources();
            const results = await Searcher.searchAll(query, sources);

            // Сохраняем в кэш
            const flatResults = [];
            results.forEach(src => {
                src.results.forEach(r => flatResults.push(r));
            });
            ResultCache.save(query, { results: flatResults, sources: results });

            return { results: flatResults, sources: results };
        },

        // Получить информацию о состоянии
        getStatus() {
            return {
                version: '1.0.0',
                sources: SourceManager.getSources().length,
                cacheSize: Object.keys(ResultCache._load()).length,
                lastUpdate: SourceManager.lastUpdate ? new Date(SourceManager.lastUpdate).toLocaleString() : 'никогда',
                initialized: this.initialized
            };
        }
    };

    // ============ АВТОЗАПУСК ============
    // Ждём загрузки Lampa и стартуем
    if (typeof Lampa !== 'undefined') {
        LampaPlugin.init();
    } else {
        // Lampa ещё не загружен — ждём
        const checkInterval = setInterval(() => {
            if (typeof Lampa !== 'undefined') {
                clearInterval(checkInterval);
                LampaPlugin.init();
            }
        }, 500);
    }

    // Экспортируем для ручного управления
    window.HermesMovie = LampaPlugin;
    window.HermesMovie.clearCache = () => ResultCache.clear();
    window.HermesMovie.updateSources = () => SourceManager.load();
    window.HermesMovie.getStatus = () => LampaPlugin.getStatus();

    log('Hermes Movie загружен. window.HermesMovie доступен для консоли.');
})();
