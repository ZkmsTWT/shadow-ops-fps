class World {
    constructor() {
        this.walls = [];
        this.bots = [];
        this.tracers = [];
        this.spawnPoints = { player: [], enemy: [] };
        this.timeLimit = 600;
        this.elapsed = 0;
        this.score = { player: 0, enemy: 0 };
        this.botCount = 5;
        this.training = false;
        this.targets = [];
        this.lastBotUpdate = 0;
    }
    createTrainingMap() {
        this.training = true; this.walls = []; this.targets = [];
        this.spawnPoints.player = [{ x: 0, y: 0, z: 0 }];
        this.spawnPoints.enemy = [];
        this.addFloor(-60, 60, -60, 60, '#1e1e2f');
        this.addWallsFromLayout([
            {x:-20,z:-20,w:6,h:2,d:6},{x:20,z:-20,w:6,h:2,d:6},{x:-20,z:20,w:6,h:2,d:6},{x:20,z:20,w:6,h:2,d:6},
            {x:0,z:-35,w:12,h:2.5,d:4},{x:0,z:35,w:12,h:2.5,d:4},{x:-35,z:0,w:4,h:2.5,d:12},{x:35,z:0,w:4,h:2.5,d:12}
        ]);
        const targetPositions=[{x:-20,z:-20},{x:20,z:-20},{x:0,z:-30},{x:-20,z:20},{x:20,z:20},{x:0,z:30},{x:-30,z:0},{x:30,z:0},{x:0,z:0}];
        for(const pos of targetPositions){
            this.targets.push({x:pos.x,y:1.5,z:pos.z,health:100,maxHealth:100,radius:0.6,active:true});
        }
    }
    createMultiplayerMap() {
        this.training = false; this.walls = []; this.targets = [];
        this.addFloor(-80, 80, -60, 60, '#181825');
        this.spawnPoints.player = [{x:-65,y:0,z:0},{x:-60,y:0,z:18},{x:-60,y:0,z:-18},{x:-40,y:0,z:35}];
        this.spawnPoints.enemy = [{x:65,y:0,z:0},{x:60,y:0,z:18},{x:60,y:0,z:-18},{x:40,y:0,z:-35}];
        const containers=[
            {x:-25,z:0,w:3.5,h:2.6,d:20,col:'#e1b12c'},
            {x:25,z:0,w:3.5,h:2.6,d:20,col:'#e1b12c'},
            {x:0,z:-25,w:20,h:2.6,d:3.5,col:'#c23616'},
            {x:0,z:25,w:20,h:2.6,d:3.5,col:'#c23616'},
            {x:-48,z:-30,w:3.5,h:2.6,d:14,col:'#0097e6'},
            {x:48,z:30,w:3.5,h:2.6,d:14,col:'#0097e6'},
            {x:-40,z:35,w:14,h:2.6,d:3.5,col:'#44bd32'},
            {x:40,z:-35,w:14,h:2.6,d:3.5,col:'#44bd32'},
            {x:-15,z:-15,w:7,h:2.6,d:7,col:'#8c7ae6'},
            {x:15,z:15,w:7,h:2.6,d:7,col:'#8c7ae6'},
            {x:-15,z:15,w:7,h:2.6,d:7,col:'#487eb0'},
            {x:15,z:-15,w:7,h:2.6,d:7,col:'#487eb0'},
            {x:0,z:0,w:8,h:2.6,d:3.5,col:'#e84118'},
            {x:-55,z:0,w:6,h:2.6,d:6,col:'#fbc531'},
            {x:55,z:0,w:6,h:2.6,d:6,col:'#fbc531'}
        ];
        for(const c of containers) this.addContainer(c.x,c.z,c.w,c.h,c.d,c.col);
    }
    addFloor(minX, maxX, minZ, maxZ, color) {
        const cx=(minX+maxX)*0.5,cz=(minZ+maxZ)*0.5;
        this.walls.push({ vertices: [{x:minX,y:0,z:minZ},{x:maxX,y:0,z:minZ},{x:maxX,y:0,z:maxZ},{x:minX,y:0,z:maxZ}], color: color, x: cx, z: cz, y: 0, isFloor: true });
    }
    addContainer(x,z,w,h,d,col){
        const hh=w*0.5,dd=d*0.5;
        this.addBox(x,0,z,w,h,d,col);
    }
    addBox(x,y,z,w,h,d,col){
        const hh=w*0.5,dd=d*0.5;
        const base=[
            {x:x-hh,y:y,z:z-dd},{x:x+hh,y:y,z:z-dd},{x:x+hh,y:y,z:z+dd},{x:x-hh,y:y,z:z+dd}
        ];
        const top=base.map(v=>({x:v.x,y:v.y+h,z:v.z}));
        const faces=[
            {v:[base[0],base[1],top[1],top[0]],n:'front'},
            {v:[base[1],base[2],top[2],top[1]],n:'right'},
            {v:[base[2],base[3],top[3],top[2]],n:'back'},
            {v:[base[3],base[0],top[0],top[3]],n:'left'},
            {v:[top[0],top[1],top[2],top[3]],n:'top'}
        ];
        for(const f of faces) this.walls.push({vertices:f.v,color:this.shadeFace(col,f.n),x:x,y:y+h*0.5,z:z,w:w,d:d,h:h,isBox:true});
    }
    shadeFace(col,name){
        const base={
            '#e1b12c':{front:'#e1b12c',right:'#b8962a',back:'#e1b12c',left:'#f0c53e',top:'#f5d76e'},
            '#c23616':{front:'#c23616',right:'#9a2b12',back:'#c23616',left:'#d94e2b',top:'#e85d3c'},
            '#0097e6':{front:'#0097e6',right:'#007bbd',back:'#0097e6',left:'#33abf0',top:'#66c1f4'},
            '#44bd32':{front:'#44bd32',right:'#369a27',back:'#44bd32',left:'#68cc59',top:'#8bd980'},
            '#8c7ae6':{front:'#8c7ae6',right:'#6c5ce7',back:'#8c7ae6',left:'#a29bfe',top:'#b3aeff'},
            '#487eb0':{front:'#487eb0',right:'#346392',back:'#487eb0',left:'#6a9cc9',top:'#8ab6d9'},
            '#e84118':{front:'#e84118',right:'#b83212',back:'#e84118',left:'#f06a4a',top:'#f28f77'},
            '#fbc531':{front:'#fbc531',right:'#d4a828',back:'#fbc531',left:'#fcd667',top:'#fde08f'},
            '#718093':{front:'#718093',right:'#5a6675',back:'#718093',left:'#8a96a3',top:'#a3adb8'}
        };
        return (base[col]&&base[col][name])||col;
    }
    addRamp(o){
        const hh=o.w*0.5,dd=o.d*0.5;
        const x=o.x,z=o.z;
        const v1={x:x-hh,y:o.y,z:z-dd*o.dir},v2={x:x+hh,y:o.y,z:z-dd*o.dir};
        const v3={x:x+hh,y:o.y+o.h,z:z+dd*o.dir},v4={x:x-hh,y:o.y+o.h,z:z+dd*o.dir};
        this.walls.push({vertices:[v1,v2,v3,v4],color:o.col,x:x,y:o.y+o.h*0.5,z:z,w:o.w,d:o.d,h:o.h,isRamp:true});
    }
    addWallsFromLayout(layouts) {
        for (const l of layouts) {
            const halfW = l.w / 2, halfD = l.d / 2, h = l.h;
            const front = [{x:l.x-halfW,y:0,z:l.z-halfD},{x:l.x+halfW,y:0,z:l.z-halfD},{x:l.x+halfW,y:h,z:l.z-halfD},{x:l.x-halfW,y:h,z:l.z-halfD}];
            const back = front.map(v => ({x:v.x,y:v.y,z:v.z+halfD*2}));
            const side1 = [{x:l.x-halfW,y:0,z:l.z-halfD},{x:l.x-halfW,y:0,z:l.z+halfD},{x:l.x-halfW,y:h,z:l.z+halfD},{x:l.x-halfW,y:h,z:l.z-halfD}];
            const side2 = [{x:l.x+halfW,y:0,z:l.z-halfD},{x:l.x+halfW,y:0,z:l.z+halfD},{x:l.x+halfW,y:h,z:l.z+halfD},{x:l.x+halfW,y:h,z:l.z-halfD}];
            const top = [{x:l.x-halfW,y:h,z:l.z-halfD},{x:l.x+halfW,y:h,z:l.z-halfD},{x:l.x+halfW,y:h,z:l.z+halfD},{x:l.x-halfW,y:h,z:l.z+halfD}];
            this.walls.push({vertices:front,color:'#3d566e',x:l.x,z:l.z,w:l.w,d:l.d,h:l.h});
            this.walls.push({vertices:back,color:'#34495e',x:l.x,z:l.z,w:l.w,d:l.d,h:l.h});
            this.walls.push({vertices:side1,color:'#3d566e',x:l.x,z:l.z,w:l.w,d:l.d,h:l.h});
            this.walls.push({vertices:side2,color:'#3d566e',x:l.x,z:l.z,w:l.w,d:l.d,h:l.h});
            this.walls.push({vertices:top,color:'#445566',x:l.x,z:l.z,w:l.w,d:l.d,h:l.h});
        }
    }
    getTopY(x, z) {
        let top = -100;
        for (const wall of this.walls) {
            if (wall.isFloor || !wall.vertices) continue;
            if (!wall._aabb) {
                const xs = wall.vertices.map(v => v.x), zs = wall.vertices.map(v => v.z), ys = wall.vertices.map(v => v.y);
                wall._aabb = {
                    minX: Math.min(...xs), maxX: Math.max(...xs),
                    minZ: Math.min(...zs), maxZ: Math.max(...zs),
                    minY: Math.min(...ys), maxY: Math.max(...ys)
                };
            }
            const a = wall._aabb;
            if (x > a.minX && x < a.maxX && z > a.minZ && z < a.maxZ) {
                top = Math.max(top, a.maxY);
            }
        }
        return top;
    }
    getFloorHeight(x, z) {
        let h = -1000;
        for (const wall of this.walls) {
            if (!wall.isFloor || !wall.vertices) continue;
            if (!wall._aabb) {
                const xs = wall.vertices.map(v => v.x), zs = wall.vertices.map(v => v.z), ys = wall.vertices.map(v => v.y);
                wall._aabb = {
                    minX: Math.min(...xs), maxX: Math.max(...xs),
                    minZ: Math.min(...zs), maxZ: Math.max(...zs),
                    minY: Math.min(...ys), maxY: Math.max(...ys)
                };
            }
            const a = wall._aabb;
            if (x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ) {
                h = Math.max(h, a.minY);
            }
        }
        if(h===-1000) h=-20;
        return h;
    }
    spawnBots(playerLoadout) {
        this.bots = [];
        for (let i = 0; i < this.botCount; i++) {
            const spawn = this.getSpawnPoint('enemy');
            const bot = new Player(spawn.x, spawn.y, spawn.z, true);
            bot.setLoadout({ primary: 'ak47', secondary: 'deagle', melee: 'claw' });
            bot.yaw = Math.PI;
            this.bots.push(bot);
        }
    }
    getSpawnPoint(team) {
        const points = this.spawnPoints[team] || [{x:0,y:0,z:0}];
        return points[Math.floor(Math.random() * points.length)];
    }
    checkCollision(x, y, z, width, height) {
        for (const wall of this.walls) {
            if (!wall.vertices || wall.vertices.length !== 4) continue;
            if (wall.isFloor) continue;
            if (!wall._aabb) {
                const xs = wall.vertices.map(v => v.x), zs = wall.vertices.map(v => v.z), ys = wall.vertices.map(v => v.y);
                wall._aabb = {
                    minX: Math.min(...xs), maxX: Math.max(...xs),
                    minZ: Math.min(...zs), maxZ: Math.max(...zs),
                    minY: Math.min(...ys), maxY: Math.max(...ys)
                };
            }
            const a = wall._aabb;
            if (x + width * 0.5 > a.minX && x - width * 0.5 < a.maxX &&
                z + width * 0.5 > a.minZ && z - width * 0.5 < a.maxZ &&
                y + height > a.minY && y < a.maxY) {
                return true;
            }
        }
        return false;
    }
    raycast(origin, dir, maxDist, attacker, weapon) {
        const step = 0.04;
        for (let dist = step; dist <= maxDist; dist += step) {
            const x = origin.x + dir.x * dist;
            const y = origin.y + dir.y * dist;
            const z = origin.z + dir.z * dist;
            if (this.checkCollision(x, y, z, 0.05, 0.05)) {
                this.createImpact(x, y, z);
                return { hit: true, type: 'wall', point: {x,y,z} };
            }
            for (const bot of this.bots) {
                if (bot !== attacker && bot.alive && bot.team !== attacker.team) {
                    const hbW = bot.hitboxWidth || 0.42, hbH = bot.hitboxHeight || 1.75;
                    const dx = x - bot.x, dy = y - (bot.y + hbH * 0.5), dz = z - bot.z;
                    const rx = Math.max(0, Math.abs(dx) - hbW * 0.5);
                    const ry = Math.max(0, Math.abs(dy) - hbH * 0.5);
                    const rz = Math.max(0, Math.abs(dz) - hbW * 0.5);
                    if (rx * rx + ry * ry + rz * rz < (hbW * 0.5) * (hbW * 0.5)) {
                        const isHeadshot = dy > hbH * 0.10;
                        const damage = weapon.damage * (isHeadshot ? weapon.headshotMult : 1);
                        bot.takeDamage(damage, attacker);
                        if (window.game) window.game.onHit(bot, damage, isHeadshot);
                        return { hit: true, type: 'enemy', point: {x,y,z} };
                    }
                }
            }
            if (this.training) {
                for (const target of this.targets) {
                    if (!target.active) continue;
                    const dx = x - target.x, dy = y - target.y, dz = z - target.z;
                    if (dx * dx + dy * dy + dz * dz < target.radius * target.radius) {
                        target.health -= weapon.damage;
                        if (target.health <= 0) { target.health = target.maxHealth; if (window.game) window.game.onTargetHit(); }
                        if (window.game) window.game.onHit(target, weapon.damage, false);
                        return { hit: true, type: 'target', point: {x,y,z} };
                    }
                }
            }
        }
        return { hit: false };
    }
    createImpact(x, y, z) {}
    hasLineOfSight(from, to) {
        const dx = to.x - from.x, dy = (to.y + to.eyeHeight) - (from.y + from.eyeHeight), dz = to.z - from.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist <= 0) return true;
        const dirX = dx / dist, dirY = dy / dist, dirZ = dz / dist;
        for (let d = 0.2; d < dist; d += 0.25) {
            const x = from.x + dirX * d, y = from.y + from.eyeHeight + dirY * d, z = from.z + dirZ * d;
            if (this.checkCollision(x, y, z, 0.05, 0.05)) return false;
        }
        return true;
    }
    addTracer(start, end, cameraPos, cameraRot) {
        this.tracers.push({ start, end, cameraPos, cameraRot, time: performance.now() / 1000 });
    }
    updateBots(dt, player) {
        this.lastBotUpdate += dt;
        if (this.lastBotUpdate < 0.05) return;
        const updateDt = this.lastBotUpdate;
        this.lastBotUpdate = 0;
        for (const bot of this.bots) {
            if (!bot.alive) continue;
            const dx = player.x - bot.x;
            const dy = player.y + player.eyeHeight - (bot.y + bot.eyeHeight);
            const dz = player.z - bot.z;
            const dist = Math.sqrt(dx * dx + dz * dz);
            bot.yaw = Math.atan2(dx, dz);
            bot.pitch = Math.atan2(dy, dist);
            const dirX = dx / dist, dirZ = dz / dist;
            const stopDist = bot.currentWeapon.category === 'shotgun' ? 8 : 25;
            if (dist > stopDist) {
                bot.vx = dirX * bot.speed; bot.vz = dirZ * bot.speed; bot.isMoving = true;
            } else if (dist < stopDist - 5) {
                bot.vx = -dirX * bot.speed; bot.vz = -dirZ * bot.speed; bot.isMoving = true;
            } else {
                bot.vx *= 0.8; bot.vz *= 0.8; bot.isMoving = false;
            }
            if (dist < bot.currentWeapon.range && Math.random() < 0.03 && this.hasLineOfSight(bot, player)) {
                if (bot.currentWeapon.category === 'melee' && dist < 3) bot.fireMelee(this);
                else if (bot.ammo[bot.currentSlot].magazine > 0) bot.fireWeapon(this);
                else bot.startReload();
                if (bot.ammo[bot.currentSlot].magazine <= 0 && bot.currentSlot === 'primary') bot.swapWeapon();
            }
            if (bot.reloading) { bot.reloadTimer -= updateDt; if (bot.reloadTimer <= 0) bot.finishReload(); }
            bot.applyPhysics(updateDt, this);
        }
    }
    update(dt) {
        this.elapsed += dt;
        this.tracers = this.tracers.filter(t => (performance.now() / 1000 - t.time) < 0.15);
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = World;