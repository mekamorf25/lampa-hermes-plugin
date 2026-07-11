/**
 * Bootstrap loader для Hermes Movie
 * 
 * Установка в Lampa:
 * 1. Открой Lampa → Настройки → Плагины
 * 2. Нажми "+" → "Добавить из URL"
 * 3. Вставь: https://raw.githubusercontent.com/Asimut/lampa-hermes-plugin/main/bo-hermes-movie.js
 * 
 * Или через консоль (F12):
 * Lampa.Utils.putScriptAsync(['https://raw.githubusercontent.com/Asimut/lampa-hermes-plugin/main/hermes-movie.js'], function(){});
 */
(function () {
    'use strict';
    
    // Загружаем основной скрипт
    if (typeof Lampa !== 'undefined' && Lampa.Utils && Lampa.Utils.putScriptAsync) {
        Lampa.Utils.putScriptAsync(
            ['https://raw.githubusercontent.com/Asimut/lampa-hermes-plugin/main/hermes-movie.js'],
            function () {
                console.log('[Hermes Movie] Плагин загружен!');
                if (window.HermesMovie) {
                    console.log('[Hermes Movie] Статус:', window.HermesMovie.getStatus());
                }
            }
        );
    } else {
        // Lampa ещё не готова — пробуем позже
        var retries = 0;
        var maxRetries = 20;
        var interval = setInterval(function () {
            retries++;
            if (typeof Lampa !== 'undefined' && Lampa.Utils && Lampa.Utils.putScriptAsync) {
                clearInterval(interval);
                Lampa.Utils.putScriptAsync(
                    ['https://raw.githubusercontent.com/Asimut/lampa-hermes-plugin/main/hermes-movie.js'],
                    function () {
                        console.log('[Hermes Movie] OK');
                    }
                );
            } else if (retries >= maxRetries) {
                clearInterval(interval);
                console.error('[Hermes Movie] Lampa не найдена после ' + maxRetries + ' попыток');
            }
        }, 1000);
    }
})();
