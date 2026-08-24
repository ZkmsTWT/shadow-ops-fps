class UIManager {
    constructor(game) {
        this.game = game;
        this.currentScreen = 'mainMenu';
        this.loadoutSlot = null;
        this.waitingForKey = null;
        this.hudDragging = null;
        this.setupMenus();
        this.setupLoadout();
        this.setupSettings();
        this.setupControls();
    }

    setupMenus() {
        document.querySelectorAll('[data-action]').forEach(btn => btn.addEventListener('click', e => this.handleAction(e.target.dataset.action)));
    }

    handleAction(action) {
        const map = {
            'multiplayer': () => this.showScreen('multiplayerMenu'),
            'training': () => this.game.startTraining(),
            'loadout': () => { this.showScreen('loadoutMenu'); this.updateLoadoutDisplay(); },
            'settings': () => this.showScreen('settingsMenu'),
            'controls': () => { this.showScreen('controlsMenu'); this.renderControls(); },
            'hudEditor': () => { this.showScreen('hudEditor'); this.setupHudEditor(); },
            'quit': () => { if (confirm('确定要退出游戏吗？')) window.close(); },
            'back': () => this.showScreen('mainMenu'),
            'botmatch': () => this.game.startBotMatch(),
            'custom': () => alert('自定义房间功能开发中...'),
            'resume': () => this.game.resume(),
            'restart': () => this.game.restart(),
            'menu': () => this.game.quitToMenu(),
            'changePrimary': () => this.openWeaponList('primary'),
            'changeSecondary': () => this.openWeaponList('secondary'),
            'resetControls': () => { this.game.input.resetControls(); this.renderControls(); },'fullscreen': () => { this.game.toggleFullscreen(); }
        };
        if (map[action]) map[action]();
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const s = document.getElementById(screenId);
        if (s) s.classList.add('active');
        this.currentScreen = screenId;
        if (screenId === 'mainMenu') document.getElementById('hud').classList.remove('active');
    }

    setupLoadout() {
        this.loadout = this.game.getCurrentLoadout();
        this.updateLoadoutDisplay();
    }

    updateLoadoutDisplay() {
        const p = WEAPONS[this.loadout.primary], s = WEAPONS[this.loadout.secondary], m = WEAPONS[this.loadout.melee];
        document.getElementById('primaryDisplay').textContent = p ? p.fullName : 'AK-47';
        document.getElementById('secondaryDisplay').textContent = s ? s.fullName : '沙漠之鹰';
        document.getElementById('meleeDisplay').textContent = m ? m.fullName : '爪刀';
    }

    openWeaponList(slot) {
        this.loadoutSlot = slot;
        const list = document.getElementById('weaponOptions');
        list.innerHTML = '';
        const ids = WEAPON_BY_CATEGORY[slot];
        for (const id of ids) {
            const w = WEAPONS[id];
            const d = document.createElement('div');
            d.className = 'weapon-option';
            if (this.loadout[slot] === id) d.classList.add('selected');
            d.innerHTML = `<div class='weapon-type'>${this.getCategoryName(w.category)}<\/div><div style='font-weight:700;'>${w.fullName}<\/div><div class='weapon-stats'>伤害:${w.damage}|射速:${w.fireRate}|弹容:${w.magazine}<\/div>`;
            d.addEventListener('click', () => {
                this.loadout[slot] = id;
                localStorage.setItem('fps_loadout', JSON.stringify(this.loadout));
                this.updateLoadoutDisplay();
                this.openWeaponList(slot);
            });
            list.appendChild(d);
        }
    }

    getCategoryName(cat) {
        const names = { rifle: '突击步枪', dmr: '射手步枪', lmg: '机枪', shotgun: '霰弹枪', sniper: '狙击枪', pistol: '手枪', melee: '近战' };
        return names[cat] || cat;
    }

    setupSettings() {
        const sensHip = document.getElementById('sensHipSlider'), sensAim = document.getElementById('sensAimSlider'), sensScope = document.getElementById('sensScopeSlider'), shake = document.getElementById('shakeSlider'), fov = document.getElementById('fovSlider'), invertX = document.getElementById('invertX'), invertY = document.getElementById('invertY'), lpCrouch = document.getElementById('longPressCrouch'), lpProne = document.getElementById('longPressProne'), lpAim = document.getElementById('longPressAim');
        if (!sensHip || !sensAim || !sensScope) return;
        sensHip.value = this.game.settings.sensHip;
        sensAim.value = this.game.settings.sensAim;
        sensScope.value = this.game.settings.sensScope;
        shake.value = this.game.settings.shake;
        fov.value = this.game.settings.fov;
        invertX.checked = !!this.game.settings.invertX;
        invertY.checked = !!this.game.settings.invertY;
        if(lpCrouch)lpCrouch.checked=this.game.settings.longPressCrouch!==false;if(lpProne)lpProne.checked=this.game.settings.longPressProne!==false;if(lpAim)lpAim.checked=this.game.settings.longPressAim!==false;
        document.getElementById('sensHipValue').textContent = this.game.settings.sensHip.toFixed(1);
        document.getElementById('sensAimValue').textContent = this.game.settings.sensAim.toFixed(1);
        document.getElementById('sensScopeValue').textContent = this.game.settings.sensScope.toFixed(2);
        document.getElementById('shakeValue').textContent = this.game.settings.shake.toFixed(1);
        document.getElementById('fovValue').textContent = this.game.settings.fov;
        sensHip.addEventListener('input', e => { this.game.settings.sensHip = parseFloat(e.target.value); document.getElementById('sensHipValue').textContent = this.game.settings.sensHip.toFixed(1); this.game.saveSettings(); });
        sensAim.addEventListener('input', e => { this.game.settings.sensAim = parseFloat(e.target.value); document.getElementById('sensAimValue').textContent = this.game.settings.sensAim.toFixed(1); this.game.saveSettings(); });
        sensScope.addEventListener('input', e => { this.game.settings.sensScope = parseFloat(e.target.value); document.getElementById('sensScopeValue').textContent = this.game.settings.sensScope.toFixed(2); this.game.saveSettings(); });
        shake.addEventListener('input', e => { this.game.settings.shake = parseFloat(e.target.value); document.getElementById('shakeValue').textContent = this.game.settings.shake.toFixed(1); this.game.saveSettings(); });
        fov.addEventListener('input', e => { this.game.settings.fov = parseInt(e.target.value); document.getElementById('fovValue').textContent = this.game.settings.fov; this.game.renderer.updateFOV(this.game.settings.fov); this.game.saveSettings(); });
        invertX.addEventListener('change', e => { this.game.settings.invertX = e.target.checked; this.game.saveSettings(); });
        invertY.addEventListener('change', e => { this.game.settings.invertY = e.target.checked; this.game.saveSettings(); });
        if(lpCrouch)lpCrouch.addEventListener('change',e=>{this.game.settings.longPressCrouch=e.target.checked;this.game.saveSettings();});
        if(lpProne)lpProne.addEventListener('change',e=>{this.game.settings.longPressProne=e.target.checked;this.game.saveSettings();});
        if(lpAim)lpAim.addEventListener('change',e=>{this.game.settings.longPressAim=e.target.checked;this.game.saveSettings();});
    }

    setupControls() {
        this.renderControls();
        document.addEventListener('keydown', e => {
            if (!this.waitingForKey || this.currentScreen !== 'controlsMenu') return;
            if (e.code === 'Escape') { this.waitingForKey = null; this.renderControls(); return; }
            this.game.input.setControl(this.waitingForKey, e.code);
            this.waitingForKey = null;
            this.renderControls();
        });
    }

    renderControls() {
        const grid = document.getElementById('controlGrid');
        if (!grid) return;
        grid.innerHTML = '';
        for (const action in CONTROL_LABELS) {
            const item = document.createElement('div');
            item.className = 'control-item' + (this.waitingForKey === action ? ' waiting' : '');
            item.innerHTML = `<span>${CONTROL_LABELS[action]}<\/span><span class='control-key'>${this.game.input.controls[action]}<\/span>`;
            item.addEventListener('click', () => { this.waitingForKey = action; this.renderControls(); });
            grid.appendChild(item);
        }
    }

    setupHudEditor() {
        const container = document.getElementById('hudEditorElements');
        if (!container) return;
        container.innerHTML = '';
        const layout = this.game.input.hudLayout;
        const elements = [
            { key: 'joystick', label: '摇杆', className: 'joystick' },
            { key: 'fire', label: '开火' },
            { key: 'aim', label: '瞄准' },
            { key: 'jump', label: '跳' },
            { key: 'crouch', label: '蹲' },
            { key: 'prone', label: '趴' },
            { key: 'slide', label: '滑' },
            { key: 'reload', label: '换弹' },
            { key: 'swap', label: '切枪' }
        ];

        const updateValue = () => {
            document.getElementById('hudSizeValue').textContent = Math.round(layout.size * 100) + '%';
            document.getElementById('hudOpacityValue').textContent = Math.round(layout.opacity * 100) + '%';
        };

        const createItem = (cfg) => {
            const el = document.createElement('div');
            el.className = 'hud-editor-item' + (cfg.className ? ' ' + cfg.className : '');
            el.textContent = cfg.label;
            const l = layout[cfg.key];
            const s = (l.size || 1) * layout.size;
            const size = Math.max(60, Math.min(160, window.innerHeight * 0.065 * s));
            el.style.width = size + 'px';
            el.style.height = size + 'px';
            if (l.left != null) el.style.left = (l.left * 100) + '%';
            if (l.right != null) el.style.right = (l.right * 100) + '%';
            if (l.bottom != null) el.style.bottom = (l.bottom * 100) + '%';
            if (l.top != null) el.style.top = (l.top * 100) + '%';
            el.dataset.key = cfg.key;
            container.appendChild(el);
        };

        const rebuildItems = () => { container.innerHTML = ''; elements.forEach(createItem); updateValue(); };
        rebuildItems();

        const startDrag = (e) => {
            const target = e.target.closest('.hud-editor-item');
            if (!target) return;
            this.hudDragging = { el: target, key: target.dataset.key, startX: e.clientX || e.touches[0].clientX, startY: e.clientY || e.touches[0].clientY };
            const rect = target.getBoundingClientRect();
            const parent = container.getBoundingClientRect();
            this.hudDragging.origLeft = rect.left - parent.left;
            this.hudDragging.origTop = rect.top - parent.top;
            this.hudDragging.w = rect.width;
            this.hudDragging.h = rect.height;
            e.preventDefault();
        };

        const moveDrag = (e) => {
            if (!this.hudDragging) return;
            const cx = e.clientX || (e.touches ? e.touches[0].clientX : 0);
            const cy = e.clientY || (e.touches ? e.touches[0].clientY : 0);
            const dx = cx - this.hudDragging.startX;
            const dy = cy - this.hudDragging.startY;
            const parent = container.getBoundingClientRect();
            let nx = this.hudDragging.origLeft + dx;
            let ny = this.hudDragging.origTop + dy;
            nx = Math.max(0, Math.min(parent.width - this.hudDragging.w, nx));
            ny = Math.max(0, Math.min(parent.height - this.hudDragging.h, ny));

            const key = this.hudDragging.key;
            const cfg = layout[key];
            if (cfg.left != null) {
                cfg.left = nx / parent.width;
                delete cfg.right;
            } else if (cfg.right != null) {
                cfg.right = (parent.width - nx - this.hudDragging.w) / parent.width;
                delete cfg.left;
            }
            if (cfg.bottom != null) {
                cfg.bottom = (parent.height - ny - this.hudDragging.h) / parent.height;
                delete cfg.top;
            } else if (cfg.top != null) {
                cfg.top = ny / parent.height;
                delete cfg.bottom;
            }

            this.hudDragging.el.style.left = nx + 'px';
            this.hudDragging.el.style.top = ny + 'px';
            this.hudDragging.el.style.right = 'auto';
            this.hudDragging.el.style.bottom = 'auto';
            e.preventDefault();
        };

        const endDrag = () => {
            if (!this.hudDragging) return;
            this.hudDragging = null;
        };

        container.addEventListener('mousedown', startDrag);
        container.addEventListener('touchstart', startDrag, { passive: false });
        window.addEventListener('mousemove', moveDrag);
        window.addEventListener('touchmove', moveDrag, { passive: false });
        window.addEventListener('mouseup', endDrag);
        window.addEventListener('touchend', endDrag);

        document.getElementById('hudSizeDown').onclick = () => { layout.size = Math.max(0.5, layout.size - 0.1); rebuildItems(); };
        document.getElementById('hudSizeUp').onclick = () => { layout.size = Math.min(4.0, layout.size + 0.1); rebuildItems(); };
        document.getElementById('hudOpacityDown').onclick = () => { layout.opacity = Math.max(0.1, layout.opacity - 0.1); rebuildItems(); };
        document.getElementById('hudOpacityUp').onclick = () => { layout.opacity = Math.min(1.0, layout.opacity + 0.1); rebuildItems(); };
        document.getElementById('hudReset').onclick = () => { this.game.input.resetHudLayout(); this.setupHudEditor(); };
        document.getElementById('hudDone').onclick = () => {
            this.game.input.saveHudLayout();
            this.game.input.applyHudLayout();
            this.showScreen('settingsMenu');
        };
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = UIManager;