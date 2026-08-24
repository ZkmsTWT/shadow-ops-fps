let game;
let ui;

document.addEventListener('DOMContentLoaded', () => {
    try {
        if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
        }
        game = new Game();
        ui = new UIManager(game);
        console.log('Shadow Ops FPS Demo initialized');
    } catch (e) {
        console.error('Game initialization failed:', e);
        document.getElementById('loading').querySelector('.loading-text').textContent = '加载失败，请刷新重试';
    }
});

/* Cordova / Capacitor integration hooks for APK packaging */
if (typeof cordova !== 'undefined' || typeof Capacitor !== 'undefined') {
    document.addEventListener('deviceready', () => {
        console.log('Device ready - Cordova/Capacitor mode active');
        if (window.StatusBar) window.StatusBar.hide();
        if (window.AndroidFullScreen) window.AndroidFullScreen.immersiveMode();
    }, false);
    document.addEventListener('pause', () => {
        if (game && game.playing && !game.paused) game.pause();
    });
}

/* PWA service worker registration (optional) */
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Game, UIManager };
}