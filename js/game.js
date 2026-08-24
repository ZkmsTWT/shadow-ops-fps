class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.renderer = new Renderer(this.canvas);
        this.input = new InputManager();
        this.player = new Player(0, 0, 0);
        this.player.setLoadout(DEFAULT_LOADOUT);
        this.player.initWeapons();
        this.world = new World();
        this.settings = { sensitivity: 1.2, sensHip: 1.2, sensAim: 0.8, sensScope: 0.4, shake: 1, fov: 100, invertX: false, invertY: false, longPressCrouch: false, longPressProne: false, longPressAim: true };
        this.paused = false;
        this.playing = false;
        this.lastTime = 0;
        this.killFeed = [];
        this.killStreak = 0;
        this.lastKillTime = 0;
        window.game = this;
        this.loadSettings();
        this.setupMobile();
    }
    loadSettings() {
        try {
            const saved = localStorage.getItem('fps_settings');
            if (saved) this.settings = { ...this.settings, ...JSON.parse(saved) };
        } catch (e) {}
        this.renderer.updateFOV(this.settings.fov);
    }
    saveSettings() {
        try { localStorage.setItem('fps_settings', JSON.stringify(this.settings)); } catch (e) {}
    }
    setupMobile() {
        const mc = document.getElementById('mobileControls');
        if (this.input.isMobile && mc) { mc.classList.remove('hidden'); mc.classList.add('active'); }
    }
    startTraining() {
        this.world.createTrainingMap();
        this.player.setLoadout(this.getCurrentLoadout());
        this.player.initWeapons();
        const spawn = this.world.getSpawnPoint('player');
        this.player.x = spawn.x; this.player.y = spawn.y; this.player.z = spawn.z;
        this.player.yaw = 0;
        this.renderer.buildWorld(this.world);
        this.startGame();
    }
    startBotMatch() {
        this.world.createMultiplayerMap();
        this.player.setLoadout(this.getCurrentLoadout());
        this.player.initWeapons();
        this.world.spawnBots(this.player.loadout);
        const spawn = this.world.getSpawnPoint('player');
        this.player.x = spawn.x; this.player.y = spawn.y; this.player.z = spawn.z;
        this.player.yaw = 0;
        this.renderer.buildWorld(this.world);
        this.renderer.buildBots(this.world.bots);
        this.startGame();
    }
    startGame() {
        this.playing = true; this.paused = false;
        this.input.reset();
        this.input.lockPointer(this.canvas);
        document.getElementById('hud').classList.add('active');
        document.getElementById('mainMenu').classList.remove('active');
        document.getElementById('multiplayerMenu').classList.remove('active');
        document.getElementById('pauseMenu').classList.remove('active');
        this.renderer.firstPerson.show();
        this.lastTime = performance.now();
        this.loopTarget = (t) => this.loop(t);
        requestAnimationFrame(this.loopTarget);
    }
    pause() {
        this.paused = true;
        this.input.unlockPointer();
        document.getElementById('pauseMenu').classList.add('active');
    }
    resume() {
        this.paused = false;
        this.input.lockPointer(this.canvas);
        document.getElementById('pauseMenu').classList.remove('active');
        this.lastTime = performance.now();
    }
    togglePause() {
        if (!this.playing) return;
        if (this.paused) this.resume(); else this.pause();
    }
    toggleFullscreen() {
        const doc = document;
        if (!doc.fullscreenElement) {
            const el = doc.documentElement;
            if (el.requestFullscreen) el.requestFullscreen();
            else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
            else if (el.mozRequestFullScreen) el.mozRequestFullScreen();
            else if (el.msRequestFullscreen) el.msRequestFullscreen();
        } else {
            if (doc.exitFullscreen) doc.exitFullscreen();
            else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
            else if (doc.mozCancelFullScreen) doc.mozCancelFullScreen();
            else if (doc.msExitFullscreen) doc.msExitFullscreen();
        }
    }
    restart() {
        this.player.respawn(this.world);
        this.world.score = { player: 0, enemy: 0 };
        this.world.elapsed = 0;
        this.killFeed = [];
        if (this.world.training) this.startTraining(); else this.startBotMatch();
    }
    quitToMenu() {
        this.playing = false; this.paused = false;
        this.input.unlockPointer();
        document.getElementById('hud').classList.remove('active');
        document.getElementById('pauseMenu').classList.remove('active');
        document.getElementById('mainMenu').classList.add('active');
        this.renderer.firstPerson.hide();
    }
    getCurrentLoadout() {
        try {
            const saved = localStorage.getItem('fps_loadout');
            if (saved) return JSON.parse(saved);
        } catch (e) {}
        return DEFAULT_LOADOUT;
    }
    loop(time) {
        if (!this.playing) return;
        requestAnimationFrame(this.loopTarget || ((t) => this.loop(t)));
        if (this.paused) return;
        const dt = Math.min(0.05, (time - this.lastTime) / 1000);
        this.lastTime = time;
        this.update(dt);
        this.render();
    }
    update(dt) {
        if (this.input.state.slide) { this.player.startSlide(this.input.state); this.input.state.slide = false; }
        this.player.update(dt, this.world, this.input.state);
        this.world.updateBots(dt, this.player);
        this.world.update(dt);
        this.renderer.update(dt, this.player);
        this.updateHUD();
    }
    render() {
        this.renderer.render(this.player, this.world);
        this.renderer.drawBulletTracers(this.world.tracers);
        const weapon = this.player.currentWeapon;
        const scoped = weapon && weapon.scope && this.player.anim.aim > 0.85;
        if (scoped) {
            this.renderer.firstPerson.drawScope(this.player, this.renderer.damageOverlay);
        } else {
            this.renderer.firstPerson.draw(this.player, this.renderer.recoil, this.renderer.bob.time, this.renderer.damageOverlay, true);
        }
    }
    updateHUD() {
        const weapon = this.player.currentWeapon;
        const slot = this.player.currentSlot;
        const ammo = this.player.ammo[slot];
        document.getElementById('hudWeaponName').textContent = weapon ? weapon.name : '';
        const ammoEl = document.getElementById('hudAmmo');
        const reserveEl = document.getElementById('hudReserve');
        if (weapon && weapon.category === 'melee') {
            if (ammoEl) ammoEl.textContent = '-';
            if (reserveEl) reserveEl.textContent = '';
        } else {
            if (ammoEl) ammoEl.textContent = ammo ? ammo.magazine : '-';
            if (reserveEl) reserveEl.textContent = ammo ? (ammo.reserve >= 9000 ? '/∞' : `/${ammo.reserve}`) : '';
        }
        const healthFill = document.getElementById('healthFill');
        const healthText = document.getElementById('healthText');
        if (healthFill) healthFill.style.width = `${this.player.health}%`;
        if (healthText) healthText.textContent = `${Math.ceil(this.player.health)} HP`;
        const teamScore = document.getElementById('teamScore');
        const enemyScore = document.getElementById('enemyScore');
        if (teamScore) teamScore.textContent = this.world.score.player;
        if (enemyScore) enemyScore.textContent = this.world.score.enemy;
        let stanceText = '站立';
        if (this.player.wallRun.active) stanceText = '滑墙';
        else if (this.player.slide.active) stanceText = '滑铲';
        else if (this.player.climb.active) stanceText = '攀爬';
        else if (this.player.stance === 'crouch') stanceText = '下蹲';
        else if (this.player.stance === 'prone') stanceText = '趴下';
        else if (this.player.isMoving && this.player.isSprinting) stanceText = '奔跑';
        else if (this.player.isMoving) stanceText = '走路';
        const stanceEl = document.getElementById('stanceIndicator');
        if (stanceEl) stanceEl.textContent = stanceText;
        const remaining = Math.max(0, this.world.timeLimit - this.world.elapsed);
        const mins = Math.floor(remaining / 60);
        const secs = Math.floor(remaining % 60);
        const timerEl = document.getElementById('gameTimer');
        if (timerEl) timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
        const crosshair = document.getElementById('crosshair');
        if (crosshair) {
            if (this.player.isAiming) crosshair.classList.add('aiming');
            else crosshair.classList.remove('aiming');
        }
    }
    onHit(target, damage, headshot) {
        const marker = document.getElementById('hitMarker');
        marker.classList.add('active');
        setTimeout(() => marker.classList.remove('active'), 100);
        if (target && !target.alive && !this.world.training) {
            this.addKillFeed('你', target.isBot ? 'Bot' : '敌人', this.player.currentWeapon.name, headshot);
            this.world.score.player++;
            const now = performance.now() / 1000;
            if (now - this.lastKillTime < 5) this.killStreak++;
            else this.killStreak = 1;
            this.lastKillTime = now;
            this.showKillMarker(headshot ? '爆头击杀' : '击杀', this.killStreak);
        }
    }
    onTargetHit() {
        this.world.score.player++;
        this.addKillFeed('你', '靶子', this.player.currentWeapon.name, false);
    }
    addKillFeed(killer, victim, weapon, headshot) {
        const feed = document.getElementById('killFeed');
        if (!feed) return;
        const item = document.createElement('div');
        item.className = 'kill-feed-item';
        const weaponText = weapon ? `[${weapon}] ` : '';
        item.textContent = `${killer} ${weaponText}${victim}${headshot ? ' 爆头' : ''}`;
        feed.appendChild(item);
        if (feed.children.length > 5) feed.removeChild(feed.firstChild);
        setTimeout(() => { if (item.parentNode) item.parentNode.removeChild(item); }, 4000);
    }
    showKillMarker(text, streak) {
        const el = document.getElementById('killMarker');
        if (!el) return;
        el.textContent = streak > 1 ? `${text} x${streak}` : text;
        el.classList.remove('active');
        void el.offsetWidth;
        el.classList.add('active');
        setTimeout(() => el.classList.remove('active'), 700);
    }
    showDamageDirection(attacker) {
        const container = document.getElementById('dirDamage');
        if (!container || !attacker) return;
        const dx = attacker.x - this.player.x;
        const dz = attacker.z - this.player.z;
        const angle = Math.atan2(dx, dz) - this.player.yaw;
        const deg = angle * 180 / Math.PI;
        const flash = document.createElement('div');
        flash.className = 'damage-flash active';
        flash.style.transform = `translate(-50%, -50%) rotate(${deg}deg) translateY(-35vh)`;
        container.appendChild(flash);
        setTimeout(() => { if (flash.parentNode) flash.parentNode.removeChild(flash); }, 450);
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = Game;