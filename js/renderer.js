class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.fov = 100;
        this.nearClip = 0.1;
        this.farClip = 300;
        this.shake = { amount: 0, decay: 3, offset: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0 } };
        this.recoil = { rotation: { x: 0, y: 0 }, position: { z: 0, y: 0 }, decay: 8 };
        this.bob = { time: 0, amount: 0.05, speed: 14 };
        this.damageOverlay = 0;
        this.firstPerson = new FirstPersonView(this);

        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x1a1a2e, 20, 120);
        this.scene.background = new THREE.Color(0x0f0f1a);

        this.camera = new THREE.PerspectiveCamera(this.fov, this.width / this.height, this.nearClip, this.farClip);
        this.renderer3d = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
        this.renderer3d.setSize(this.width, this.height);
        this.renderer3d.setPixelRatio(1);
        this.renderer3d.shadowMap.enabled = false;

        this.worldGroup = new THREE.Group();
        this.scene.add(this.worldGroup);
        this.wallMeshes = [];
        this.bots = [];
        this.targets = [];
        this.tracerLines = [];

        const ambient = new THREE.AmbientLight(0xffffff, 0.55);
        this.scene.add(ambient);
        const dir = new THREE.DirectionalLight(0xffffff, 0.6);
        dir.position.set(50, 80, 30);
        this.scene.add(dir);

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer3d.setSize(this.width, this.height);
        this.firstPerson.resize(this.width, this.height);
    }

    updateFOV(fov) { this.fov = fov; }
    addShake(amount) { this.shake.amount = Math.min(this.shake.amount + amount, 1.5); }
    triggerMuzzleFlash() { this.firstPerson.triggerMuzzleFlash(); }
    takeDamage() { this.damageOverlay = 1; }

    addRecoil(weapon) {
        this.recoil.rotation.x += weapon.recoilY * (0.8 + Math.random() * 0.4);
        this.recoil.rotation.y += (Math.random() - 0.5) * weapon.recoilX * 2;
        this.recoil.position.z += 0.18; this.recoil.position.y += 0.04;
        this.addShake(weapon.recoilY * 0.3);
    }

    update(dt, player) {
        const shakeMult = window.game ? window.game.settings.shake : 1;
        this.shake.amount = Math.max(0, this.shake.amount - this.shake.decay * dt);
        this.shake.offset.x = (Math.random() - 0.5) * this.shake.amount * 0.3 * shakeMult;
        this.shake.offset.y = (Math.random() - 0.5) * this.shake.amount * 0.3 * shakeMult;
        this.shake.rotation.x = (Math.random() - 0.5) * this.shake.amount * 0.05 * shakeMult;
        this.shake.rotation.y = (Math.random() - 0.5) * this.shake.amount * 0.05 * shakeMult;
        const decay = Math.min(1, this.recoil.decay * dt);
        this.recoil.rotation.x *= (1 - decay); this.recoil.rotation.y *= (1 - decay);
        this.recoil.position.z *= (1 - decay); this.recoil.position.y *= (1 - decay);
        this.bob.time += dt * this.bob.speed * player.moveSpeed * (player.onGround ? 1 : 0.3);
        this.damageOverlay = Math.max(0, this.damageOverlay - dt * 2);
        let targetFOV = window.game ? window.game.settings.fov : 100;
        if (player.anim.aimTarget > 0.5) targetFOV = player.currentWeapon.scope ? 30 : 70;
        this.fov += (targetFOV - this.fov) * Math.min(1, dt * 8);
        this.camera.fov = this.fov;
        this.camera.updateProjectionMatrix();
        this.firstPerson.setScopeTarget(player.anim.aim > 0.9 && player.currentWeapon.scope ? 1 : 0);
        this.firstPerson.update(dt);
    }

    getViewOffset(player) {
        const bobY = Math.sin(this.bob.time) * this.bob.amount * (player.onGround && player.isMoving ? 1 : 0);
        const bobX = Math.cos(this.bob.time * 0.5) * this.bob.amount * 0.5 * (player.onGround && player.isMoving ? 1 : 0);
        const land = player.anim.landTime > 0 ? Math.sin(player.anim.landTime * Math.PI * 10) * 0.03 : 0;
        return { x: bobX + this.shake.offset.x, y: bobY + this.shake.offset.y - land, z: this.shake.offset.z + this.recoil.position.z };
    }

    getViewRotation(player) {
        return { pitch: player.pitch + this.recoil.rotation.x + this.shake.rotation.x, yaw: player.yaw + this.recoil.rotation.y + this.shake.rotation.y };
    }

    setCameraFromPlayer(player) {
        const off = this.getViewOffset(player);
        const rot = this.getViewRotation(player);
        this.camera.position.set(player.x + off.x, player.y + player.currentHeight * 0.94 + off.y, player.z + off.z);
        const order = new THREE.Euler(rot.pitch, rot.yaw, 0, 'YXZ');
        this.camera.rotation.copy(order);
    }

    clearScene() {
        this.worldGroup.clear();
        this.wallMeshes = [];
    }

    buildWorld(world) {
        this.clearScene();
        this.addFloor();
        for (const wall of world.walls) {
            if (wall.isFloor) continue;
            this.addWall(wall);
        }
        this.buildBots(world.bots);
        this.buildTargets(world.targets || []);
    }

    addFloor() {
        const geo = new THREE.PlaneGeometry(300, 300);
        const mat = new THREE.MeshBasicMaterial({ color: 0x252538 });
        const floor = new THREE.Mesh(geo, mat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0;
        this.worldGroup.add(floor);

        const grid = new THREE.GridHelper(300, 100, 0xff4757, 0x3a3a4a);
        grid.position.y = 0.02;
        grid.material.opacity = 0.35;
        grid.material.transparent = true;
        this.worldGroup.add(grid);
    }

    addWall(wall) {
        if (!wall.w || !wall.h || !wall.d) return;
        const geo = new THREE.BoxGeometry(wall.w, wall.h, wall.d);
        const color = new THREE.Color(wall.color || '#ff4757');
        const mat = new THREE.MeshLambertMaterial({ color });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(wall.x, wall.y, wall.z);
        this.worldGroup.add(mesh);
        this.wallMeshes.push(mesh);
    }

    buildBots(bots) {
        this.bots.forEach(b => this.worldGroup.remove(b.mesh));
        this.bots = [];
        this.botModelScale = 1.0;
        const skin = 0xf1f2f6;
        const enemyShirt = 0xff4757, enemyPants = 0xc23616;
        const teamShirt = 0x2ed573, teamPants = 0x1e8449;
        this.teamColors = { enemy: { shirt: enemyShirt, pants: enemyPants }, team: { shirt: teamShirt, pants: teamPants } };
        const modelScale = this.botModelScale;

        const addBox = (parent, w, h, d, color, px, py, pz) => {
            const geo = new THREE.BoxGeometry(w, h, d);
            const mat = new THREE.MeshToonMaterial({ color: color });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(px, py, pz);
            const edges = new THREE.EdgesGeometry(geo);
            const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 1 }));
            mesh.add(line);
            parent.add(mesh);
            return mesh;
        };

        this.buildBotMesh = (parent, shirt, pants) => {
            const h = 1.75 * modelScale;
            parent.scale.set(1,1,1);
            while(parent.children.length) parent.remove(parent.children[0]);
            addBox(parent, 0.44 * modelScale, 0.55 * modelScale, 0.22 * modelScale, shirt, 0, h * 0.6, 0);
            addBox(parent, 0.28 * modelScale, 0.28 * modelScale, 0.28 * modelScale, skin, 0, h * 0.87, 0);
            addBox(parent, 0.13 * modelScale, 0.42 * modelScale, 0.13 * modelScale, shirt, 0.28 * modelScale, h * 0.66, 0);
            addBox(parent, 0.13 * modelScale, 0.42 * modelScale, 0.13 * modelScale, shirt, -0.28 * modelScale, h * 0.66, 0);
            addBox(parent, 0.11 * modelScale, 0.36 * modelScale, 0.11 * modelScale, skin, 0.28 * modelScale, h * 0.43, 0);
            addBox(parent, 0.11 * modelScale, 0.36 * modelScale, 0.11 * modelScale, skin, -0.28 * modelScale, h * 0.43, 0);
            addBox(parent, 0.15 * modelScale, 0.52 * modelScale, 0.15 * modelScale, pants, 0.14 * modelScale, h * 0.18, 0);
            addBox(parent, 0.15 * modelScale, 0.52 * modelScale, 0.15 * modelScale, pants, -0.14 * modelScale, h * 0.18, 0);
        };

        for (const bot of bots) {
            const group = new THREE.Group();
            const shirt = bot.team === 'enemy' ? enemyShirt : teamShirt;
            const pants = bot.team === 'enemy' ? enemyPants : teamPants;
            this.buildBotMesh(group, shirt, pants);
            this.worldGroup.add(group);
            this.bots.push({ bot, mesh: group });
        }
    }

    getBotModelHeight() {
        return 1.75 * (this.botModelScale || 1.0);
    }

    getBotModelScale() {
        return this.botModelScale || 1.0;
    }

    updateBots() {
        for (const item of this.bots) {
            if (!item.bot.alive) { item.mesh.visible = false; continue; }
            item.mesh.visible = true;
            item.mesh.position.set(item.bot.x, item.bot.y, item.bot.z);
            item.mesh.rotation.y = item.bot.yaw;
            const s = this.botModelScale || 1.0;
            item.mesh.scale.set(s, s, s);
            if (item.mesh.children.length === 0) {
                const colors = this.teamColors[item.bot.team] || this.teamColors.enemy;
                this.buildBotMesh(item.mesh, colors.shirt, colors.pants);
            }
            const modelH = 1.75 * s;
            item.mesh.position.y += (modelH - item.bot.currentHeight) * 0.5;
        }
    }

    buildTargets(targets) {
        this.targets.forEach(t => this.worldGroup.remove(t.mesh));
        this.targets = [];
        const geo = new THREE.CylinderGeometry(0.6, 0.6, 1.8, 16);
        const mat = new THREE.MeshLambertMaterial({ color: 0xffa502 });
        for (const target of targets) {
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(target.x, target.y, target.z);
            this.worldGroup.add(mesh);
            this.targets.push({ target, mesh });
        }
    }

    drawSky() {}
    drawGround() {}
    drawWall() {}
    drawEnemy() {}
    clear() {}

    drawBulletTracers(tracers) {
        for (const line of this.tracerLines) this.worldGroup.remove(line);
        this.tracerLines = [];
        const now = performance.now() / 1000;
        const mat = new THREE.LineBasicMaterial({ color: 0xffa502, transparent: true, opacity: 0.7 });
        for (const tracer of tracers) {
            const alpha = Math.max(0, 1 - (now - tracer.time) * 8);
            if (alpha <= 0) continue;
            const geo = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(tracer.start.x, tracer.start.y, tracer.start.z),
                new THREE.Vector3(tracer.end.x, tracer.end.y, tracer.end.z)
            ]);
            const line = new THREE.Line(geo, mat.clone());
            line.material.opacity = alpha;
            this.worldGroup.add(line);
            this.tracerLines.push(line);
        }
    }

    drawDamageOverlay() {
        // damage overlay is now rendered inside FirstPersonView
    }

    addKillMarker() {}

    drawFirstPerson(player) {
        this.firstPerson.draw(player, this.recoil, this.bob.time, this.damageOverlay, true);
    }

    drawScope(player) {
        this.firstPerson.drawScope(player, this.damageOverlay);
    }

    render(player, world) {
        this.setCameraFromPlayer(player);
        this.updateBots();
        for (const t of this.targets) {
            t.mesh.visible = t.target.active;
        }
        this.renderer3d.render(this.scene, this.camera);
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = Renderer;