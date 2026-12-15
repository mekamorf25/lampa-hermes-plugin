<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hermes Movie — готовый файл</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Golos+Text:wght@400;500;600;700&family=Unbounded:wght@500;700&display=swap');
:root{--paper:#f4f2ec;--ink:#202b29;--muted:#58635d;--accent:#c9ef77;--line:#d1d7cb}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:'Golos Text',sans-serif}main{max-width:1100px;margin:auto;padding:40px 24px}header{display:flex;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:22px;gap:20px}.brand{font-family:'Unbounded',sans-serif;font-size:17px}.tag{font-size:13px;color:var(--muted)}.hero{padding:65px 0 35px;animation:reveal .6s both}.eyebrow{font-size:12px;letter-spacing:2px;text-transform:uppercase}h1{font-family:'Unbounded',sans-serif;font-size:clamp(30px,5vw,58px);letter-spacing:-2px;line-height:1.2;margin:20px 0}p{max-width:760px;line-height:1.7;color:var(--muted)}.actions{display:flex;gap:12px;flex-wrap:wrap;margin:28px 0}button{border:1px solid var(--ink);padding:15px 22px;background:transparent;color:var(--ink);font:600 14px 'Golos Text',sans-serif;cursor:pointer;transition:transform .2s,background .2s}button:first-child{background:var(--accent)}button:hover{transform:translateY(-3px);background:#deedc8}button:active{transform:scale(.98)}button:focus-visible{outline:3px solid #52732b;outline-offset:4px}.instructions{display:grid;grid-template-columns:1fr 1fr;gap:36px;border-top:1px solid var(--line);padding:30px 0}h2{font-family:'Unbounded',sans-serif;font-size:17px}ol{padding-left:22px;line-height:1.8}code{overflow-wrap:anywhere;font-size:13px}textarea{display:block;width:100%;height:540px;background:#202b29;color:#e3eedb;border:0;padding:24px;font:13px/1.6 monospace;tab-size:4;resize:vertical}label{display:block;margin-bottom:14px;font-weight:600}.notice{border-left:3px solid #729539;padding:0 20px;margin:28px 0}.status{min-height:24px;font-size:14px}footer{padding:25px 0;color:var(--muted);font-size:12px}@keyframes reveal{from{opacity:0;transform:translateY(15px)}to{opacity:1;transform:none}}@media(max-width:650px){.instructions{grid-template-columns:1fr;gap:12px}.hero{padding-top:38px}header{flex-direction:column}h1{letter-spacing:-1px}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<main>
<header><span class="brand">HERMES / MOVIE</span><span class="tag">Ваш форк · mekamorf25</span></header>
<section class="hero">
<span class="eyebrow">Готовый файл плагина</span>
<h1>Источники —<br>из вашего GitHub.</h1>
<p>Скачайте <strong>hermes-movie.js</strong> и замените им файл в своём репозитории. Код читает ваш sources.json, преобразует parser в type и повторно загружает список каждые 6 часов, пока Lampa открыта.</p>
<div class="actions"><button id="download" type="button">Скачать hermes-movie.js ↓</button><button id="copy" type="button">Копировать код</button></div>
<div id="status" class="status" role="status" aria-live="polite"></div>
</section>
<section class="instructions">
<div><h2>01 / Замените файл</h2><ol><li>Скачайте файл кнопкой выше.</li><li>В своём репозитории GitHub загрузите его вместо <code>hermes-movie.js</code>.</li><li>Сохраните изменения через Commit changes.</li></ol></div>
<div><h2>02 / Подключите в Lampa</h2><p>Удалите старое подключение Hermes, добавьте ссылку ниже и перезапустите Lampa:</p><code>https://raw.githubusercontent.com/mekamorf25/lampa-hermes-plugin/refs/heads/main/hermes-movie.js</code></div>
</section>
<div class="notice"><p><strong>Важно:</strong> это исправление загрузки источников, а не гарантия работы сайтов. CORS, защита сайтов и несовпадение API могут мешать поиску. Ссылки на страницы результатов открываются как страницы: они не передаются в видеоплеер как видео. Код, как и оригинал, добавляет отдельную кнопку Hermes, а не интегрируется в «Смотреть».</p></div>
<label for="source">Содержимое hermes-movie.js</label>
<textarea id="source" spellcheck="false" readonly aria-label="Готовый код hermes-movie.js">
/**
 * Hermes Movie — отдельная кнопка поиска в карточке Lampa.
 * Установка:
 * https://raw.githubusercontent.com/mekamorf25/lampa-hermes-plugin/refs/heads/main/hermes-movie.js
 *
 * Список загружается при запуске и каждые 6 часов.
 * API источников и CORS требуют проверки на вашем устройстве.
 */
(function () {
    'use strict';

    if (window.hermesMovieInstalled) return;
    window.hermesMovieInstalled = true;

    var GITHUB_SOURCES_URL =
        'https://raw.githubusercontent.com/mekamorf25/lampa-hermes-plugin/refs/heads/main/sources.json';
    var UPDATE_INTERVAL = 6 * 60 * 60 * 1000;
    var CACHE_KEY = 'hermes_movie_sources_v2';
    var SOURCES = [];
    var loading = false;
    var started = false;

    function log(message) {
        console.log('[HM]', message);
    }

    function notify(message) {
        if (window.Lampa && Lampa.Noty) Lampa.Noty.show(message);
        else log(message);
    }

    function request(method, url, body, callback) {
        var xhr = new XMLHttpRequest();
        var complete = false;

        function finish(error, data) {
            if (complete) return;
            complete = true;
            callback(error, data);
        }

        try {
            xhr.open(method, url, true);
            xhr.timeout = 12000;
            if (method === 'POST') {
                xhr.setRequestHeader(
                    'Content-Type',
                    'application/x-www-form-urlencoded'
                );
            }
            xhr.onload = function () {
                if (xhr.status >= 200 && xhr.status < 300) {
                    finish(null, xhr.responseText);
                } else finish('HTTP ' + xhr.status);
            };
            xhr.onerror = function () { finish('Сеть или CORS'); };
            xhr.ontimeout = function () { finish('Тайм-аут'); };
            xhr.onabort = function () { finish('Запрос отменён'); };
            xhr.send(method === 'POST' ? body : null);
        } catch (error) {
            finish(error.message);
        }
    }

    function normalize(data) {
        var list = Array.isArray(data) ? data : data && data.sources;
        if (!Array.isArray(list)) throw new Error('Нет массива sources');

        var result = list.filter(function (source) {
            return source &&
                typeof source.url === 'string' &&
                /^https?:\/\//i.test(source.url) &&
                typeof source.search === 'string' &&
                source.search.length > 0;
        }).map(function (source) {
            return {
                id: source.id || '',
                name: source.name || source.id || 'Источник',
                url: source.url.replace(/\/+$/, ''),
                search: source.search,
                type: source.type || source.parser || 'html'
            };
        });

        if (!result.length) throw new Error('Нет подходящих источников');
        return result;
    }

    function readCache() {
        try {
            var cached = JSON.parse(localStorage.getItem(CACHE_KEY));
            if (cached) SOURCES = normalize(cached.sources);
        } catch (error) {
            log('Кэш недоступен: ' + error.message);
        }
    }

    function loadSources(callback) {
        if (loading) {
            if (callback) callback();
            return;
        }
        loading = true;
        var separator = GITHUB_SOURCES_URL.indexOf('?') === -1 ? '?' : '&';
        var url = GITHUB_SOURCES_URL + separator + 't=' + Date.now();

        request('GET', url, null, function (error, text) {
            loading = false;
            if (!error) {
                try {
                    SOURCES = normalize(JSON.parse(text));
                    try {
                        localStorage.setItem(CACHE_KEY, JSON.stringify({
                            sources: SOURCES,
                            saved: Date.now()
                        }));
                    } catch (storageError) {
                        log('Не удалось сохранить кэш');
                    }
                    log('Источники загружены: ' + SOURCES.length);
                } catch (parseError) {
                    error = parseError.message;
                }
            }
            if (error) {
                log('Ошибка обновления: ' + error);
                log('Сохранено источников: ' + SOURCES.length);
            }
            if (callback) callback();
        });
    }

    function absoluteUrl(link, base) {
        try {
            var url = new URL(link, base + '/');
            return /^https?:$/.test(url.protocol) ? url.href : '';
        } catch (error) {
            return '';
        }
    }

    function parseResults(source, text) {
        var results = [];
        var seen = {};

        function add(title, link) {
            if (typeof link !== 'string') return;
            var url = absoluteUrl(link, source.url);
            var name = String(title || '').replace(/\s+/g, ' ').trim();
            if (!url || !name || seen[url] || results.length >= 8) return;
            seen[url] = true;
            results.push({title: name, url: url, source: source.name});
        }

        // Общий JSON-разбор. Специфичные API могут требовать иной схемы.
        if (source.type === 'json' || source.type === 'rezka') {
            try {
                var json = JSON.parse(text);
                var items = Array.isArray(json)
                    ? json
                    : (json.data || json.results || json.items || []);
                if (Array.isArray(items)) {
                    items.forEach(function (item) {
                        if (!item || typeof item !== 'object') return;
                        add(item.title || item.name, item.url || item.link || item.video);
                    });
                }
            } catch (error) {
                // Rezka может возвращать HTML вместо JSON.
            }
        }

        if (source.type === 'html' ||
            (source.type === 'rezka' && !results.length)) {
            var doc = new DOMParser().parseFromString(text, 'text/html');
            var links = doc.querySelectorAll('a[href]');
            for (var i = 0; i < links.length && results.length < 8; i++) {
                var title = (links[i].textContent || '').trim();
                if (title.length >= 5 && title.length <= 150) {
                    add(title, links[i].getAttribute('href'));
                }
            }
        }
        return results;
    }

    function searchSource(source, query, callback) {
        var url = source.url + '/' + source.search.replace(/^\/+/, '');
        var method = source.type === 'rezka' ? 'POST' : 'GET';
        var body = 'q=' + encodeURIComponent(query);

        if (method === 'GET') {
            url += (url.indexOf('?') >= 0 ? '&' : '?') + body;
        }

        // GET получает правильный callback — в оригинале было 3 аргумента
        // при сигнатуре get(url, callback), что ломало поиск.
        request(method, url, body, function (error, text) {
            if (error) {
                log(source.name + ': ' + error);
                callback([]);
                return;
            }
            try {
                callback(parseResults(source, text || ''));
            } catch (parseError) {
                log(source.name + ': ' + parseError.message);
                callback([]);
            }
        });
    }

    function showResults(items, movie) {
        Lampa.Select.show({
            title: 'Hermes: ' + (movie.title || movie.name),
            items: items.map(function (item) {
                return {
                    title: item.source + ': ' + item.title,
                    url: item.url
                };
            }),
            onSelect: function (item) {
                // Результат обычно является HTML-страницей, а не видео.
                // Не отправляем произвольную страницу в Lampa.Player.
                var opened = window.open(item.url, '_blank');
                if (opened) {
                    try { opened.opener = null; } catch (error) {}
                } else {
                    notify('Не удалось открыть страницу: ' + item.url);
                }
            },
            onBack: function () {
                Lampa.Controller.toggle('content');
            }
        });
    }

    function runSearch(movie) {
        if (!SOURCES.length) {
            notify('Источники не загружены. Повторите после обновления.');
            loadSources();
            return;
        }

        // Снимок списка: обновление JSON не меняет текущий поиск.
        var sources = SOURCES.slice();
        var all = [];
        var done = 0;
        var seen = {};
        Lampa.Loading.start();

        sources.forEach(function (source) {
            searchSource(source, movie.title || movie.name, function (results) {
                results.forEach(function (item) {
                    if (!seen[item.url]) {
                        seen[item.url] = true;
                        all.push(item);
                    }
                });
                done++;
                if (done === sources.length) {
                    Lampa.Loading.stop();
                    if (all.length) showResults(all, movie);
                    else notify('Ничего не найдено. Проверьте API источников и CORS.');
                }
            });
        });
    }

    var cardGeneration = 0;

    function addButton(event, attempt, generation) {
        if (generation !== cardGeneration) return;
        if (!window.jQuery || !event || !event.data) return;

        var movie = event.data.movie;
        if (!movie || !(movie.title || movie.name)) return;

        var $ = window.jQuery;
        if ($('.hermes-online-btn').length) return;
        var target = $('.full-start__buttons, .full__buttons, .movie__buttons').first();

        if (!target.length) {
            if (attempt < 10) {
                setTimeout(function () {
                    addButton(event, attempt + 1, generation);
                }, 500);
            }
            return;
        }

        var button = $('<div class="full-start__button selector hermes-online-btn">' +
            '<span>Искать через Hermes</span></div>');
        var searching = false;

        button.on('hover:enter', function () {
            if (searching) return;
            searching = true;
            // Защита от повторного нажатия во время сетевых запросов.
            setTimeout(function () { searching = false; }, 15000);
            runSearch(movie);
        });

        target.append(button);
    }

    function start() {
        if (started) return;
        started = true;
        readCache();

        Lampa.Listener.follow('full', function (event) {
            if (event.type === 'complite') {
                cardGeneration++;
                var generation = cardGeneration;
                setTimeout(function () {
                    addButton(event, 0, generation);
                }, 500);
            }
        });

        loadSources();
        setInterval(function () {
            loadSources();
        }, UPDATE_INTERVAL);
        log('Готово. Откройте карточку фильма: «Искать через Hermes».');
    }

    var attempts = 0;
    var subscribed = false;

    function waitForLampa() {
        attempts++;
        if (window.Lampa && Lampa.Listener && window.jQuery) {
            if (window.appready) {
                start();
                return;
            }
            if (!subscribed) {
                subscribed = true;
                Lampa.Listener.follow('app', function (event) {
                    if (event.type === 'ready') start();
                });
            }
        }

        if (!started && attempts < 120) {
            setTimeout(waitForLampa, 1000);
        } else if (!started) {
            log('Lampa не готова. Перезапустите приложение.');
        }
    }

    waitForLampa();
})();
</textarea>
<footer>Если sources.json недоступен, используется последний успешно сохранённый список. Обновление кода плагина и обновление списка источников — разные операции.</footer>
</main>
<script>
const source=document.getElementById('source');
const status=document.getElementById('status');
document.getElementById('download').addEventListener('click',()=>{
const blob=new Blob([source.value],{type:'text/javascript;charset=utf-8'});
const url=URL.createObjectURL(blob);
const link=document.createElement('a');
link.href=url;link.download='hermes-movie.js';
document.body.appendChild(link);link.click();link.remove();
setTimeout(()=>URL.revokeObjectURL(url),10000);
status.textContent='Файл подготовлен к скачиванию. Загрузите его в свой репозиторий.';
});
document.getElementById('copy').addEventListener('click',async()=>{
try{await navigator.clipboard.writeText(source.value);status.textContent='Код скопирован.';}
catch(e){source.focus();source.select();status.textContent='Код выделен. Нажмите Ctrl+C или используйте команду копирования.';}
});
</script>
</body>
</html>

})();
