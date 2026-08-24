class FirstPersonView {
    constructor(renderer) {
        this.r = renderer;
        this.canvas = document.createElement('canvas');
        this.canvas.id = 'fpOverlay';
        this.canvas.style.position = 'fixed';
        this.canvas.style.top = '0';
        this.canvas.style.left = '0';
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.canvas.style.pointerEvents = 'none';
        this.canvas.style.zIndex = '7';
        document.body.appendChild(this.canvas);

        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.muzzleFlash = { active: false, time: 0, duration: 0.08 };
        this.scopeIn = 0;
        this.scopeTarget = 0;
        this.weaponId = null;
    }

    resize(w, h) {
        this.width = w; this.height = h;
        this.canvas.width = w; this.canvas.height = h;
    }

    show() { this.canvas.style.display = 'block'; }
    hide() { this.canvas.style.display = 'none'; }
    triggerMuzzleFlash() { this.muzzleFlash.active = true; this.muzzleFlash.time = this.muzzleFlash.duration; }

    update(dt) {
        if (this.muzzleFlash.active) { this.muzzleFlash.time -= dt; if (this.muzzleFlash.time <= 0) this.muzzleFlash.active = false; }
        this.scopeIn += (this.scopeTarget - this.scopeIn) * Math.min(1, dt * 10);
    }

    setScopeTarget(t) { this.scopeTarget = t; }

    draw(player, recoil, bobTime, damageOverlay, shouldDrawLegs = true) {
        const ctx = this.canvas.getContext('2d');
        ctx.clearRect(0, 0, this.width, this.height);
        const weapon = player.currentWeapon;
        if (!weapon) return;
        const aim = player.anim.aim;
        if (aim > 0.01 && !weapon.scope && weapon.category !== 'melee') {
            this.drawRedDot(aim);
        }
        if (damageOverlay > 0) this.drawDamageOverlay2D(damageOverlay);
    }

    drawRedDot(alpha) {
        const ctx = this.canvas.getContext('2d');
        const w = this.width, h = this.height;
        const cx = w * 0.5, cy = h * 0.5;
        const size = Math.max(w, h) * 0.012;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = 'rgba(255, 60, 60, 0.85)';
        ctx.fillStyle = 'rgba(255, 40, 40, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - size * 2.5, cy); ctx.lineTo(cx - size * 0.8, cy);
        ctx.moveTo(cx + size * 0.8, cy); ctx.lineTo(cx + size * 2.5, cy);
        ctx.moveTo(cx, cy - size * 2.5); ctx.lineTo(cx, cy - size * 0.8);
        ctx.moveTo(cx, cy + size * 0.8); ctx.lineTo(cx, cy + size * 2.5);
        ctx.stroke();
        ctx.restore();
    }

    drawDamageOverlay2D(alpha) {
        const ctx = this.canvas.getContext('2d');
        ctx.save();
        ctx.fillStyle = `rgba(255, 71, 87, ${alpha * 0.4})`;
        ctx.fillRect(0, 0, this.width, this.height);
        const g = ctx.createRadialGradient(this.width * 0.5, this.height * 0.5, this.height * 0.2, this.width * 0.5, this.height * 0.5, this.height * 0.7);
        g.addColorStop(0, 'rgba(255,71,87,0)'); g.addColorStop(1, `rgba(139,0,0,${alpha * 0.5})`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, this.width, this.height);
        ctx.restore();
    }

    drawScope(player, damageOverlay = 0) {
        const ctx = this.canvas.getContext('2d');
        ctx.clearRect(0, 0, this.width, this.height);
        const w = this.width, h = this.height;
        const cx = w * 0.5, cy = h * 0.5;
        const max = Math.max(w, h);
        const radius = max * 0.30;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        const grad = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius);
        grad.addColorStop(0, 'rgba(20,30,20,0.1)');
        grad.addColorStop(0.7, 'rgba(20,30,20,0.15)');
        grad.addColorStop(1, 'rgba(0,0,0,0.55)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.95)';
        ctx.lineWidth = max * 0.035;
        ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(46,213,115,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - radius); ctx.lineTo(cx, cy + radius);
        ctx.moveTo(cx - radius, cy); ctx.lineTo(cx + radius, cy);
        ctx.stroke();
        const tick = max * 0.018;
        ctx.strokeStyle = 'rgba(46,213,115,0.55)';
        ctx.lineWidth = 1.5;
        for (let i = 1; i <= 4; i++) {
            const d = radius * 0.22 * i;
            ctx.beginPath(); ctx.moveTo(cx - tick, cy - d); ctx.lineTo(cx + tick, cy - d); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx - tick, cy + d); ctx.lineTo(cx + tick, cy + d); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx - d, cy - tick); ctx.lineTo(cx - d, cy + tick); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(cx + d, cy - tick); ctx.lineTo(cx + d, cy + tick); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.font = `${max * 0.025}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('4x', cx + radius * 0.62, cy - radius * 0.62);
        ctx.restore();
        if (damageOverlay > 0) this.drawDamageOverlay2D(damageOverlay);
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = FirstPersonView;
