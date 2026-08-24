const DEFAULT_CONTROLS = {
    moveForward: 'KeyW',
    moveBack: 'KeyS',
    moveLeft: 'KeyA',
    moveRight: 'KeyD',
    jump: 'Space',
    sprint: 'ShiftLeft',
    crouch: 'KeyC',
    prone: 'KeyX',
    slide: 'KeyV',
    reload: 'KeyR',
    swapWeapon: 'KeyQ',
    aim: 'KeyE',
    pause: 'Escape'
};

const CONTROL_LABELS = {
    moveForward: '前进',
    moveBack: '后退',
    moveLeft: '左移',
    moveRight: '右移',
    jump: '跳跃',
    sprint: '冲刺',
    crouch: '下蹲',
    prone: '趴下',
    slide: '滑铲',
    reload: '换弹',
    swapWeapon: '切换武器',
    aim: '瞄准',
    pause: '暂停'
};

class InputManager {
    constructor() {
        this.keys = {};
        this.mouse = { locked: false };

        // 触控状态
        this.joystick = { active: false, dx: 0, dy: 0, id: null, originX: 0, originY: 0 };
        this.lookTouch = { active: false, id: null, lastX: 0, lastY: 0, btnStartX: null, btnStartY: null };
        this.fireTouch = { active: false, id: null };

        this.state = {
            moveForward: 0, moveRight: 0,
            lookX: 0, lookY: 0,
            jump: false, crouch: false, prone: false,
            sprint: false, slide: false,
            fire: false, firePressed: false,
            aim: false, reload: false, swapWeapon: false,
            climb: false
        };

        this.controls = { ...DEFAULT_CONTROLS };
        this.loadControls();
        this.hudLayout = this.loadHudLayout();

        this.isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        this.setupKeyboard();
        this.setupMouse();
        this.setupTouch();
    }

    loadControls() {
        try {
            const saved = localStorage.getItem('fps_controls');
            if (saved) this.controls = { ...this.controls, ...JSON.parse(saved) };
        } catch (e) {}
    }

    saveControls() {
        try { localStorage.setItem('fps_controls', JSON.stringify(this.controls)); } catch (e) {}
    }

    setControl(action, code) {
        this.controls[action] = code;
        this.saveControls();
    }

    resetControls() {
        this.controls = { ...DEFAULT_CONTROLS };
        this.saveControls();
    }

    loadHudLayout() {
        const defaults = {
            version: 2,
            size: 1.0,
            opacity: 0.5,
            joystick: { left: 0.03, bottom: 0.03 },
            fire: { right: 0.04, bottom: 0.04, size: 1.25 },
            aim: { right: 0.06, bottom: 0.22 },
            jump: { right: 0.22, bottom: 0.04 },
            crouch: { right: 0.22, bottom: 0.20 },
            prone: { right: 0.22, bottom: 0.36 },
            slide: { right: 0.38, bottom: 0.04 },
            reload: { right: 0.38, bottom: 0.20 },
            swap: { right: 0.38, bottom: 0.36 }
        };
        try {
            const saved = localStorage.getItem('fps_hud_layout');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed.version === defaults.version) return { ...defaults, ...parsed };
            }
        } catch (e) {}
        return defaults;
    }

    saveHudLayout() {
        try { localStorage.setItem('fps_hud_layout', JSON.stringify({ ...this.hudLayout, version: 2 })); } catch (e) {}
    }

    resetHudLayout() {
        localStorage.removeItem('fps_hud_layout');
        this.hudLayout = this.loadHudLayout();
        this.applyHudLayout();
    }

    applyHudLayout() {
        const layout = this.hudLayout;
        const setPos = (el, cfg) => {
            if (!el || !cfg) return;
            if (cfg.left != null) el.style.left = `calc(${cfg.left * 100}% + ${cfg.leftPx || 0}px)`;
            if (cfg.right != null) el.style.right = `calc(${cfg.right * 100}% + ${cfg.rightPx || 0}px)`;
            if (cfg.bottom != null) el.style.bottom = `calc(${cfg.bottom * 100}% + ${cfg.bottomPx || 0}px)`;
            if (cfg.top != null) el.style.top = `calc(${cfg.top * 100}% + ${cfg.topPx || 0}px)`;
            const s = (cfg.size || 1) * layout.size;
            el.style.width = `clamp(44px, ${6.5 * s}vh, ${60 * s}px)`;
            el.style.height = `clamp(44px, ${6.5 * s}vh, ${60 * s}px)`;
            el.style.opacity = layout.opacity;
        };
        const joystick = document.getElementById('moveJoystick');
        if (joystick) {
            const cfg = layout.joystick;
            joystick.style.left = `calc(${cfg.left * 100}% + ${cfg.leftPx || 0}px)`;
            joystick.style.bottom = `calc(${cfg.bottom * 100}% + ${cfg.bottomPx || 0}px)`;
            joystick.style.opacity = layout.opacity;
        }
        const map = {
            fire: 'fireBtn', aim: 'aimBtn', jump: 'jumpBtn',
            crouch: 'crouchBtn', prone: 'proneBtn', slide: 'slideBtn',
            reload: 'reloadBtn', swap: 'swapBtn'
        };
        for (const key in map) {
            const el = document.getElementById(map[key]);
            setPos(el, layout[key]);
        }
    }

    setupKeyboard() {
        const updateMove = () => {
            const c = this.controls;
            let fw = 0, rt = 0;
            if (this.keys[c.moveForward]) fw += 1;
            if (this.keys[c.moveBack]) fw -= 1;
            if (this.keys[c.moveLeft]) rt -= 1;
            if (this.keys[c.moveRight]) rt += 1;
            this.state.moveForward = fw;
            this.state.moveRight = rt;
        };

        document.addEventListener('keydown', (e) => {
            if (this.keys[e.code]) return;
            this.keys[e.code] = true;
            const c = this.controls;
            if (e.code === c.jump) this.state.jump = true;
            if (e.code === c.sprint) this.state.sprint = true;
            if (e.code === c.reload) this.state.reload = true;
            if (e.code === c.swapWeapon) this.state.swapWeapon = true;
            if (e.code === c.aim) this.state.aim = !this.state.aim;
            if (e.code === c.pause && window.game) window.game.togglePause();
            if (e.code === c.crouch) {
                const long = window.game ? window.game.settings.longPressCrouch : false;
                if (!long) { this.state.crouch = !this.state.crouch; if (this.state.crouch) this.state.prone = false; }
                else { this.state.crouch = true; if (this.state.crouch) this.state.prone = false; }
            }
            if (e.code === c.prone) {
                const long = window.game ? window.game.settings.longPressProne : false;
                if (!long) { this.state.prone = !this.state.prone; if (this.state.prone) this.state.crouch = false; }
                else { this.state.prone = true; if (this.state.prone) this.state.crouch = false; }
            }
            if (e.code === c.slide) this.state.slide = true;
            updateMove();
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            const c = this.controls;
            if (e.code === c.jump) this.state.jump = false;
            if (e.code === c.sprint) this.state.sprint = false;
            if (e.code === c.slide) this.state.slide = false;
            if (e.code === c.reload) this.state.reload = false;
            if (e.code === c.swapWeapon) this.state.swapWeapon = false;
            if (e.code === c.crouch && window.game && window.game.settings.longPressCrouch) this.state.crouch = false;
            if (e.code === c.prone && window.game && window.game.settings.longPressProne) this.state.prone = false;
            if (e.code === c.aim && window.game && window.game.settings.longPressAim) this.state.aim = false;
            updateMove();
        });
    }

    setupMouse() {
        document.addEventListener('mousemove', (e) => {
            if (this.mouse.locked) {
                this.state.lookX += e.movementX;
                this.state.lookY += e.movementY;
            }
        });

        document.addEventListener('mousedown', (e) => {
            if (e.button === 0) { this.state.fire = true; this.state.firePressed = true; }
            if (e.button === 2) this.state.aim = !this.state.aim;
        });

        document.addEventListener('mouseup', (e) => {
            if (e.button === 0) { this.state.fire = false; this.state.firePressed = false; }
        });

        document.addEventListener('contextmenu', e => e.preventDefault());
        document.addEventListener('pointerlockchange', () => {
            this.mouse.locked = !!document.pointerLockElement;
        });
    }

    setupTouch() {
        const joystick = document.getElementById('moveJoystick');
        const knob = joystick ? joystick.querySelector('.joystick-knob') : null;
        const lookArea = document.getElementById('lookArea');
        const actionButtons = document.getElementById('actionButtons');
        const btns = {
            fire: document.getElementById('fireBtn'),
            jump: document.getElementById('jumpBtn'),
            crouch: document.getElementById('crouchBtn'),
            prone: document.getElementById('proneBtn'),
            slide: document.getElementById('slideBtn'),
            reload: document.getElementById('reloadBtn'),
            swap: document.getElementById('swapBtn'),
            aim: document.getElementById('aimBtn')
        };

        // 摇杆
        if (joystick) {
            joystick.addEventListener('touchstart', e => {
                e.preventDefault();
                if (this.joystick.active) return;
                const t = e.changedTouches[0];
                const rect = joystick.getBoundingClientRect();
                this.joystick.active = true;
                this.joystick.id = t.identifier;
                this.joystick.originX = rect.left + rect.width / 2;
                this.joystick.originY = rect.top + rect.height / 2;
                this.updateJoystick(t.clientX, t.clientY, knob);
            }, { passive: false });

            const endJoy = (e) => {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (e.changedTouches[i].identifier === this.joystick.id) {
                        this.joystick.active = false;
                        this.joystick.id = null;
                        this.joystick.dx = 0; this.joystick.dy = 0;
                        if (knob) knob.style.transform = `translate(-50%, -50%)`;
                        this.state.moveForward = 0; this.state.moveRight = 0;
                        break;
                    }
                }
            };
            joystick.addEventListener('touchmove', e => {
                e.preventDefault();
                if (!this.joystick.active) return;
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (t.identifier === this.joystick.id) {
                        this.updateJoystick(t.clientX, t.clientY, knob);
                        break;
                    }
                }
            }, { passive: false });
            joystick.addEventListener('touchend', e => { e.preventDefault(); endJoy(e); }, { passive: false });
            joystick.addEventListener('touchcancel', e => { e.preventDefault(); endJoy(e); }, { passive: false });
        }

        // 右半屏视角控制（多点触控，与摇杆/按钮互不干扰）
        const handleLookStart = (t) => {
            if (this.lookTouch.active || (this.joystick.active && t.identifier === this.joystick.id)) return false;
            this.lookTouch.active = true;
            this.lookTouch.id = t.identifier;
            this.lookTouch.lastX = t.clientX;
            this.lookTouch.lastY = t.clientY;
            return true;
        };
        const handleLookMove = (t) => {
            if (!this.lookTouch.active || t.identifier !== this.lookTouch.id) return;
            let sens = (window.game ? window.game.settings.sensHip : 1.2) * 3.0;
            if (window.game && window.game.player && window.game.player.isAiming) {
                sens = (window.game.player.currentWeapon && window.game.player.currentWeapon.scope ? window.game.settings.sensScope : window.game.settings.sensAim) * 3.0;
            }
            const invertX = window.game && window.game.settings.invertX ? -1 : 1;
            const invertY = window.game && window.game.settings.invertY ? -1 : 1;
            const dx = t.clientX - this.lookTouch.lastX;
            const dy = t.clientY - this.lookTouch.lastY;
            this.state.lookX += dx * sens * invertX;
            this.state.lookY += dy * sens * invertY;
            this.lookTouch.lastX = t.clientX;
            this.lookTouch.lastY = t.clientY;
        };
        const handleLookEnd = (t) => {
            if (this.lookTouch.active && t.identifier === this.lookTouch.id) {
                this.lookTouch.active = false;
                this.lookTouch.id = null;
            }
        };

        if (lookArea) {
            lookArea.addEventListener('touchstart', e => {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    if (handleLookStart(e.changedTouches[i])) break;
                }
            }, { passive: false });
            lookArea.addEventListener('touchmove', e => {
                e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) handleLookMove(e.changedTouches[i]);
            }, { passive: false });
            lookArea.addEventListener('touchend', e => { e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) handleLookEnd(e.changedTouches[i]); }, { passive: false });
            lookArea.addEventListener('touchcancel', e => { e.preventDefault(); for (let i = 0; i < e.changedTouches.length; i++) handleLookEnd(e.changedTouches[i]); }, { passive: false });
        }

        // 按钮区域同时允许在按钮上滑屏转视角（手指在按钮空白处拖动也能转向）
        if (actionButtons) {
            actionButtons.addEventListener('touchstart', e => {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (this.joystick.active && t.identifier === this.joystick.id) continue;
                    if (!this.lookTouch.active) {
                        this.lookTouch.active = true;
                        this.lookTouch.id = t.identifier;
                        this.lookTouch.lastX = t.clientX;
                        this.lookTouch.lastY = t.clientY;
                        this.lookTouch.btnStartX = t.clientX;
                        this.lookTouch.btnStartY = t.clientY;
                    }
                }
            }, { passive: false });
            actionButtons.addEventListener('touchmove', e => {
                e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (this.lookTouch.id !== t.identifier) continue;
                    if (this.lookTouch.btnStartX == null) continue;
                    const dx = Math.abs(t.clientX - this.lookTouch.btnStartX);
                    const dy = Math.abs(t.clientY - this.lookTouch.btnStartY);
                    if (dx > 6 || dy > 6) {
                        handleLookMove(t);
                        this.lookTouch.btnStartX = t.clientX;
                        this.lookTouch.btnStartY = t.clientY;
                    }
                }
            }, { passive: false });
            actionButtons.addEventListener('touchend', e => {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (this.lookTouch.id === t.identifier) {
                        this.lookTouch.active = false;
                        this.lookTouch.id = null;
                    }
                }
                this.lookTouch.btnStartX = null;
                this.lookTouch.btnStartY = null;
            }, { passive: false });
            actionButtons.addEventListener('touchcancel', e => {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const t = e.changedTouches[i];
                    if (this.lookTouch.id === t.identifier) {
                        this.lookTouch.active = false;
                        this.lookTouch.id = null;
                    }
                }
                this.lookTouch.btnStartX = null;
                this.lookTouch.btnStartY = null;
            }, { passive: false });
        }

        // 按钮绑定：长按模式在按下时动态读取设置
        const bindBtn = (btn, key, toggle = false, holdSetting = null, isFire = false) => {
            if (!btn) return;
            let isHold = false;
            const isLongPress = () => {
                if (!window.game || !holdSetting) return false;
                const defaults = { crouch: false, prone: false, aim: true };
                const key = 'longPress' + holdSetting[0].toUpperCase() + holdSetting.slice(1);
                const val = window.game.settings[key];
                return val === undefined ? defaults[holdSetting] : !!val;
            };
            btn.addEventListener('touchstart', e => {
                e.preventDefault();
                e.stopPropagation();
                isHold = !!holdSetting && isLongPress();
                if (isFire) {
                    this.state[key] = true;
                    this.state.firePressed = true;
                    btn.classList.add('active');
                } else if (isHold) {
                    this.state[key] = true;
                    btn.classList.add('active');
                } else if (toggle) {
                    this.state[key] = !this.state[key];
                    btn.classList.toggle('active', this.state[key]);
                } else {
                    this.state[key] = true;
                    btn.classList.add('active');
                }
            }, { passive: false });
            const release = e => {
                e.preventDefault();
                e.stopPropagation();
                if (isFire) {
                    this.state[key] = false;
                    this.state.firePressed = false;
                    btn.classList.remove('active');
                } else if (isHold) {
                    this.state[key] = false;
                    btn.classList.remove('active');
                } else if (!toggle) {
                    this.state[key] = false;
                    btn.classList.remove('active');
                }
                isHold = false;
            };
            btn.addEventListener('touchend', release, { passive: false });
            btn.addEventListener('touchcancel', release, { passive: false });
        };

        bindBtn(btns.fire, 'fire', false, null, true);
        bindBtn(btns.jump, 'jump');
        bindBtn(btns.slide, 'slide');
        bindBtn(btns.reload, 'reload');
        bindBtn(btns.crouch, 'crouch', false, 'crouch');
        bindBtn(btns.prone, 'prone', false, 'prone');
        bindBtn(btns.aim, 'aim', true, 'aim');

        if (btns.swap) {
            let sx = 0, sy = 0, sActive = false;
            btns.swap.addEventListener('touchstart', e => {
                e.preventDefault(); e.stopPropagation();
                sActive = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
            }, { passive: false });
            btns.swap.addEventListener('touchmove', e => {
                e.preventDefault(); e.stopPropagation();
            }, { passive: false });
            const endSwap = e => {
                e.preventDefault(); e.stopPropagation();
                if (!sActive) return;
                sActive = false;
                const ex = e.changedTouches[0].clientX, ey = e.changedTouches[0].clientY;
                const dx = ex - sx, dy = ey - sy;
                const adx = Math.abs(dx), ady = Math.abs(dy);
                const p = window.game ? window.game.player : null;
                if (!p) return;
                if (Math.max(adx, ady) < 16) {
                    p.swapWeapon();
                    return;
                }
                if (ady > adx) {
                    if (dy < 0) { p.currentSlot = 'melee'; }
                    else if (dy > 0) { p.swapWeapon(); }
                } else {
                    if (dx < 0) { p.currentSlot = 'primary'; }
                    else if (dx > 0) { p.currentSlot = 'secondary'; }
                }
            };
            btns.swap.addEventListener('touchend', endSwap, { passive: false });
            btns.swap.addEventListener('touchcancel', endSwap, { passive: false });
        }

        this.applyHudLayout();
    }

    updateJoystick(x, y, knob) {
        const maxDist = 45;
        let dx = x - this.joystick.originX;
        let dy = y - this.joystick.originY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > maxDist) { dx = dx / dist * maxDist; dy = dy / dist * maxDist; }
        if (knob) knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;

        // 死区
        const dead = 0.12;
        let nx = dx / maxDist, ny = dy / maxDist;
        const len = Math.sqrt(nx * nx + ny * ny);
        if (len < dead) { nx = 0; ny = 0; }
        else {
            const scaled = (len - dead) / (1 - dead);
            nx = (nx / len) * scaled;
            ny = (ny / len) * scaled;
        }
        this.joystick.dx = nx;
        this.joystick.dy = ny;
        this.state.moveForward = -ny;
        this.state.moveRight = nx;
        // 手机摇杆推到底自动奔跑
        this.state.sprint = len > 0.9;
    }

    lockPointer(element) {
        if (!this.isMobile && element.requestPointerLock) {
            element.requestPointerLock();
        }
    }

    unlockPointer() {
        if (document.exitPointerLock) document.exitPointerLock();
    }

    reset() {
        this.state.moveForward = 0;
        this.state.moveRight = 0;
        this.state.lookX = 0;
        this.state.lookY = 0;
        this.state.fire = false;
        this.state.firePressed = false;
        this.state.jump = false;
        this.state.crouch = false;
        this.state.prone = false;
        this.state.sprint = false;
        this.state.slide = false;
        this.state.aim = false;
        this.state.reload = false;
        this.state.swapWeapon = false;
        this.state.climb = false;
        const joy = document.querySelector('.joystick-knob');
        if (joy) joy.style.transform = `translate(-50%, -50%)`;
        document.querySelectorAll('.action-btn.active').forEach(b => b.classList.remove('active'));
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { InputManager, DEFAULT_CONTROLS, CONTROL_LABELS };