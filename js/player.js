class Player {
    constructor(x, y, z, isBot = false) {
        this.x=x;this.y=y;this.z=z;
        this.vx=0;this.vy=0;this.vz=0;
        this.pitch=0;this.yaw=0;
        this.height=1.75;this.width=0.42;this.eyeHeight=1.65;this.hitboxHeight=1.75;this.hitboxWidth=0.42;
        this.health=100;this.maxHealth=100;
        this.walkSpeed=5.0;this.speed=5.0;this.sprintSpeed=12.5;this.crouchSpeed=3.4;this.proneSpeed=1.6;
        this.jumpForce=8.2;this.climbSpeed=4;
        this.onGround=false;this.isMoving=false;this.isSprinting=false;
        this.isBot=isBot;this.team=isBot?'enemy':'player';
        this.alive=true;this.respawnTime=0;
        this.stance='stand';this.targetHeight=1.75;this.currentHeight=1.75;
        this.slide={active:false,time:0,duration:1.3,dirX:0,dirZ:0,speed:15,baseSpeed:0};
        this.wallRun={active:false,time:0,duration:0.7,dirX:0,dirZ:0,nx:0,nz:0};
        this.climb={active:false,time:0,duration:0.4,startY:0,endY:0,startX:0,endX:0,startZ:0,endZ:0};
        this.loadout={primary:'ak47',secondary:'deagle',melee:'claw'};
        this.weapons={};this.currentSlot='primary';this.ammo={};
        this.reloading=false;this.reloadTimer=0;this.lastFireTime=0;
        this.isAiming=false;this.meleeSwing=false;this.meleeTimer=0;
        this.anim={weaponSwitch:0,reload:0,aim:0,aimTarget:0,bob:0,landTime:0};
        this.stats={kills:0,deaths:0};
    }
    initWeapons(){for(const slot in this.loadout){const id=this.loadout[slot];this.weapons[slot]=WEAPONS[id];this.ammo[slot]={magazine:WEAPONS[id].magazine,reserve:9999};}}
    setLoadout(loadout){this.loadout={...loadout};this.initWeapons();}
    get currentWeapon(){return this.weapons[this.currentSlot];}
    update(dt,world,input){
        if(!this.alive){this.respawnTime-=dt;if(this.respawnTime<=0)this.respawn(world);return;}
        this.updateStance(dt,input);
        this.updateSlide(dt,input);
        this.updateWallRun(dt,input,world);
        this.updateClimb(dt);
        if(!this.isBot){
            this.updateClimbInput(input,world);
            this.updateMovement(dt,input,world);
            this.updateAim(input);
            this.updateWeapon(dt,input,world);
        }
        this.applyPhysics(dt,world);
        this.height=this.currentHeight;
        this.eyeHeight=1.65;
        this.hitboxHeight=1.75;
        this.hitboxWidth=0.42;
        this.updateAnimations(dt);
    }
    updateStance(dt,input){
        if(this.slide.active||this.climb.active)return;
        if(input.prone){this.stance='prone';this.targetHeight=1.05;}
        else if(input.crouch || this.slide.active){
            // 冲刺时按蹲 = 滑铲
            if(this.isSprinting&&this.onGround&&this.stance==='stand'&&!this.slide.active){
                this.startSlide(input);
                return;
            }
            this.stance='crouch';this.targetHeight=1.05;
        }
        else{this.stance='stand';this.targetHeight=1.75;}
        const l=Math.min(1,dt*8);
        this.currentHeight+=(this.targetHeight-this.currentHeight)*l;
    }
    updateSlide(dt,input){
        if(!this.slide.active)return;
        if(input&&input.jump){
            this.slide.active=false;
            this.stance='stand';
            this.targetHeight=1.75;
            this.vy=this.jumpForce;
            this.onGround=false;
            input.jump=false;
            return;
        }
        this.slide.time-=dt;
        this.currentHeight=0.55;this.targetHeight=0.55;
        if (this.slide.time <= 0) {
            this.slide.active = false;
            this.stance = 'stand';
            this.targetHeight = 1.75;
            if(input){input.crouch=false;}
        }
        const t=Math.max(0,Math.min(1,this.slide.time/this.slide.duration));
        const curve=Math.sin((1-t)*Math.PI);
        const targetSpeed=this.slide.baseSpeed*curve;
        this.slide.speed+=(targetSpeed-this.slide.speed)*Math.min(1,dt*12);
        this.vx=this.slide.dirX*this.slide.speed;
        this.vz=this.slide.dirZ*this.slide.speed;
        if(this.slide.time<=0||this.slide.speed<2){this.slide.active=false;this.stance='prone';}
    }
    startSlide(input){
        if(this.slide.active||!this.onGround||this.climb.active)return;
        if(this.stance!=='stand'&&this.stance!=='crouch')return;
        const speed=Math.sqrt(this.vx*this.vx+this.vz*this.vz);
        if(speed<3)return;
        this.slide.active=true;this.slide.time=this.slide.duration;
        this.slide.baseSpeed=Math.max(this.sprintSpeed*1.5,speed*1.3);
        this.slide.speed=speed*0.4;
        const dirLen=Math.max(0.001,speed);
        this.slide.dirX=this.vx/dirLen;this.slide.dirZ=this.vz/dirLen;
        this.stance='prone';
    }
    updateClimbInput(input,world){
        if(this.climb.active||this.slide.active||this.wallRun.active||!input.jump)return;
        if(!this.onGround && this.vy>0)return;
        const fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);
        const reach=0.85;
        const cx=this.x+fx*reach,cz=this.z+fz*reach;
        const topY=world.getTopY(cx,cz);
        const minClimb=this.y+0.15;
        const maxClimb=this.y+this.currentHeight+1.2;
        if(topY>minClimb&&topY<maxClimb){
            this.startClimb(topY,cx,cz);
            input.jump=false;
        }
    }
    updateWallRun(dt,input,world){
        if(this.wallRun.active){
            this.wallRun.time-=dt;
            if(input.jump){
                this.wallRun.active=false;
                this.vy=this.jumpForce*0.9;
                this.vx+=this.wallRun.nx*8;
                this.vz+=this.wallRun.nz*8;
                input.jump=false;
                return;
            }
            if(this.wallRun.time<=0||this.onGround){this.wallRun.active=false;return;}
            this.vy=-2;
            const ws=this.sprintSpeed*1.1;
            this.vx=this.wallRun.dirX*ws;
            this.vz=this.wallRun.dirZ*ws;
            return;
        }
        if(this.onGround||this.climb.active||this.slide.active||!input.moveForward)return;
        const fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);
        const rx=Math.sin(this.yaw+Math.PI/2),rz=Math.cos(this.yaw+Math.PI/2);
        const checkSide=(sx,sz)=>{
            const cx=this.x+sx*0.45,cz=this.z+sz*0.45,cy=this.y+this.currentHeight*0.5;
            return world.checkCollision(cx,cy,cz,0.25,0.8);
        };
        let side=null,nx=0,nz=0;
        if(input.moveRight>0.3&&checkSide(rx,rz)){side='right';nx=-rx;nz=-rz;}
        else if(input.moveRight<-0.3&&checkSide(-rx,-rz)){side='left';nx=rx;nz=rz;}
        if(!side)return;
        this.wallRun.active=true;this.wallRun.time=this.wallRun.duration;
        this.wallRun.dirX=fx;this.wallRun.dirZ=fz;
        this.wallRun.nx=nx;this.wallRun.nz=nz;
        this.vy=Math.max(this.vy,3);
    }
    startClimb(topY,edgeX,edgeZ){
        this.climb.active=true;this.climb.time=0;
        this.climb.startY=this.y;this.climb.endY=topY+0.02;
        this.climb.startX=this.x;this.climb.endX=edgeX;
        this.climb.startZ=this.z;this.climb.endZ=edgeZ;
        this.vx=0;this.vy=0;this.vz=0;
    }
    updateClimb(dt){
        if(!this.climb.active)return;
        this.climb.time+=dt;
        const t=Math.min(1,this.climb.time/this.climb.duration);
        const s=t*t*(3-2*t);
        this.x=this.climb.startX+(this.climb.endX-this.climb.startX)*s;
        this.y=this.climb.startY+(this.climb.endY-this.climb.startY)*s;
        this.z=this.climb.startZ+(this.climb.endZ-this.climb.startZ)*s;
        this.currentHeight=1.1;
        if(t>=1){this.climb.active=false;this.onGround=true;this.currentHeight=1.75;}
    }
    updateMovement(dt,input,world){
        if(this.slide.active||this.climb.active)return;
        const moveMag = Math.sqrt(input.moveForward*input.moveForward + input.moveRight*input.moveRight);
        const sprintInput = input.sprint;
        let speed=this.speed;
        if(this.stance==='crouch')speed=this.crouchSpeed;
        else if(this.stance==='prone')speed=this.proneSpeed;
        else if(this.isAiming)speed=this.speed*0.55;
        else if(sprintInput&&moveMag>0.5)speed=this.sprintSpeed;
        this.isSprinting=(speed===this.sprintSpeed);
        const fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);
        const rx=Math.sin(this.yaw+Math.PI/2),rz=Math.cos(this.yaw+Math.PI/2);
        let mx=0,mz=0;
        const mf=-input.moveForward;
        if(mf){mx+=fx*mf;mz+=fz*mf;}
        if(input.moveRight){mx+=rx*input.moveRight;mz+=rz*input.moveRight;}
        const len=Math.sqrt(mx*mx+mz*mz);
        if(len>0){mx/=len;mz/=len;}
        this.isMoving=(len>0);
        const accel=this.onGround?24:5;
        this.vx+=(mx*speed-this.vx)*Math.min(1,accel*dt);
        this.vz+=(mz*speed-this.vz)*Math.min(1,accel*dt);
        if(input.jump&&this.onGround&&!this.climb.active){
            this.vy=this.jumpForce;this.onGround=false;
            this.stance='stand';this.targetHeight=1.75;
            input.jump=false;
        }
        this.moveSpeed=Math.sqrt(this.vx*this.vx+this.vz*this.vz)/this.sprintSpeed;
    }
    updateAim(input){
        const g=window.game;
        let sens=g?g.settings.sensHip:1.2;
        if(g&&this.isAiming){
            sens=this.currentWeapon&&this.currentWeapon.scope?g.settings.sensScope:g.settings.sensAim;
        }
        this.yaw+=input.lookX*0.0022*sens;
        this.pitch+=input.lookY*0.0022*sens;
        this.pitch=Math.max(-Math.PI/2+0.01,Math.min(Math.PI/2-0.01,this.pitch));
        input.lookX=0;input.lookY=0;
    }
    updateWeapon(dt,input,world){
        this.isAiming=input.aim;
        this.anim.aimTarget=(this.isAiming&&!this.isSprinting&&!this.slide.active&&!this.climb.active)?1:0;
        if(this.currentWeapon.category==='melee')this.anim.aimTarget=0;
        this.anim.aim+=(this.anim.aimTarget-this.anim.aim)*Math.min(1,dt*10);
        if(this.reloading){
            this.anim.reload=Math.min(1,this.anim.reload+dt/this.reloadTimer);
            this.reloadTimer-=dt;
            if(this.reloadTimer<=0)this.finishReload();
            return;
        }else this.anim.reload=Math.max(0,this.anim.reload-dt*3);
        if(this.meleeSwing){this.meleeTimer-=dt;if(this.meleeTimer<=0)this.meleeSwing=false;}
        if(input.reload){input.reload=false;this.startReload();return;}
        if(input.swapWeapon){input.swapWeapon=false;this.swapWeapon();}
        const weapon=this.currentWeapon;
        const now=performance.now()/1000;
        const fireInterval=60/weapon.fireRate;
        if(input.fire){
            if(weapon.category==='melee'){
                if(now-this.lastFireTime>fireInterval&&!this.meleeSwing){this.fireMelee(world);this.lastFireTime=now;}
            }else if(this.ammo[this.currentSlot].magazine>0){
                if(now-this.lastFireTime>fireInterval){this.fireWeapon(world);this.lastFireTime=now;}
            }else this.startReload();
        }
    }
    fireWeapon(world){
        const weapon=this.currentWeapon;
        const slot=this.currentSlot;
        this.ammo[slot].magazine--;
        if(window.game&&window.game.renderer){
            window.game.renderer.addRecoil(weapon);
            window.game.renderer.triggerMuzzleFlash();
        }
        const spreadBase=this.isAiming&&weapon.scope?weapon.spread*0.15:(this.isAiming?weapon.spread*0.35:weapon.spread);
        const moveFactor=this.isMoving?weapon.moveSpread:0;
        const spread=spreadBase+moveFactor;
        const pellets=weapon.pellets||1;
        // 枪口从眼睛沿视线前伸 0.45 米，避免第一人称模型遮挡或弹道起点偏移
        const baseDirX=Math.sin(this.yaw)*Math.cos(this.pitch);
        const baseDirY=Math.sin(this.pitch);
        const baseDirZ=Math.cos(this.yaw)*Math.cos(this.pitch);
        const muzzleOffset=0.90;
        const cameraPos={x:this.x+baseDirX*muzzleOffset,y:this.y+this.eyeHeight+baseDirY*muzzleOffset,z:this.z+baseDirZ*muzzleOffset};
        const cameraRot={pitch:this.pitch,yaw:this.yaw};
        for(let i=0;i<pellets;i++){
            const op=(Math.random()-0.5)*spread;
            const oy=(Math.random()-0.5)*spread;
            const dirX=Math.sin(this.yaw+oy)*Math.cos(this.pitch+op);
            const dirY=Math.sin(this.pitch+op);
            const dirZ=Math.cos(this.yaw+oy)*Math.cos(this.pitch+op);
            world.raycast(cameraPos,{x:dirX,y:dirY,z:dirZ},weapon.range,this,weapon);
        }
        world.addTracer(cameraPos,{x:cameraPos.x+baseDirX*weapon.range,y:cameraPos.y+baseDirY*weapon.range,z:cameraPos.z+baseDirZ*weapon.range},cameraPos,cameraRot);
    }
    fireMelee(world){
        this.meleeSwing=true;this.meleeTimer=0.32;
        const weapon=this.currentWeapon;
        const origin={x:this.x,y:this.y+this.eyeHeight,z:this.z};
        const yaw=this.yaw,pitch=this.pitch;
        const range=weapon.range||2.5;
        const angle=weapon.meleeAngle||1.05;
        // check bots within cone and range
        for(const bot of world.bots){
            if(!bot.alive||bot===this||bot.team===this.team)continue;
            const dx=bot.x-origin.x,dy=(bot.y+bot.hitboxHeight*0.5)-origin.y,dz=bot.z-origin.z;
            const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
            if(dist>range)continue;
            const targetYaw=Math.atan2(dx,dz);
            const targetPitch=Math.atan2(dy,Math.sqrt(dx*dx+dz*dz));
            let yawDiff=Math.abs(targetYaw-yaw);
            while(yawDiff>Math.PI)yawDiff=Math.abs(yawDiff-2*Math.PI);
            const pitchDiff=Math.abs(targetPitch-pitch);
            if(yawDiff<angle&&pitchDiff<angle*0.6){
                const isHeadshot=dy>bot.hitboxHeight*0.3;
                const damage=weapon.damage*(isHeadshot?weapon.headshotMult:1);
                bot.takeDamage(damage,this);
                if(window.game)window.game.onHit(bot,damage,isHeadshot);
            }
        }
    }
    startReload(){
        const weapon=this.currentWeapon;
        if(weapon.category==='melee')return;
        const slot=this.currentSlot;
        if(this.ammo[slot].magazine>=weapon.magazine)return;
        this.reloading=true;this.reloadTimer=weapon.reloadTime/1000;
        this.anim.reload=0;
    }
    finishReload(){
        this.reloading=false;
        const weapon=this.currentWeapon;
        const slot=this.currentSlot;
        this.ammo[slot].magazine=weapon.magazine;
    }
    swapWeapon(){
        if(this.currentSlot==='primary')this.currentSlot='secondary';
        else if(this.currentSlot==='secondary')this.currentSlot='primary';
        else this.currentSlot='primary';
        this.reloading=false;this.anim.weaponSwitch=0.12;
    }
    applyPhysics(dt,world){
        if(this.wallRun.active){
            const nextX=this.x+this.vx*dt;
            const nextZ=this.z+this.vz*dt;
            const nextY=this.y+this.vy*dt;
            if(!world.checkCollision(nextX, this.y, this.z, this.hitboxWidth, this.hitboxHeight)){this.x=nextX;}else{this.vx=0;this.wallRun.active=false;}
            if(!world.checkCollision(this.x, this.y, nextZ, this.hitboxWidth, this.hitboxHeight)){this.z=nextZ;}else{this.vz=0;this.wallRun.active=false;}
            this.y=nextY;
            const floorY=world.getFloorHeight(this.x,this.z);
            if(nextY<=floorY+0.04){this.y=floorY;this.vy=0;this.onGround=true;this.wallRun.active=false;}
            else{this.onGround=false;}
            return;
        }
        if(this.climb.active)return;
        this.vy-=28*dt;
        const nextX=this.x+this.vx*dt;
        const nextZ=this.z+this.vz*dt;
        const nextY=this.y+this.vy*dt;
        if(!world.checkCollision(nextX, this.y, this.z, this.hitboxWidth, this.hitboxHeight)){this.x=nextX;}else{this.vx=0;}
        if(!world.checkCollision(this.x, this.y, nextZ, this.hitboxWidth, this.hitboxHeight)){this.z=nextZ;}else{this.vz=0;}
        const floorY=world.getFloorHeight(this.x,this.z);
        if(this.vy<=0&&nextY<=floorY+0.04){
            if(this.anim.landTime<=0&&this.y-floorY>0.35)this.anim.landTime=0.08;
            this.y=floorY;this.vy=0;this.onGround=true;
        }else{
            if(this.vy>0&&world.checkCollision(this.x, nextY, this.z, this.hitboxWidth, this.hitboxHeight)){this.vy=0;}
            else{this.y=nextY;}
            this.onGround=false;
        }
        if(this.y<-20)this.die(null,null);
    }
    updateAnimations(dt){
        this.anim.bob+=dt*14*this.moveSpeed*(this.onGround?1:0.2);
        this.anim.landTime=Math.max(0,this.anim.landTime-dt);
        if(this.anim.weaponSwitch>0)this.anim.weaponSwitch=Math.max(0,this.anim.weaponSwitch-dt);
    }
    takeDamage(amount,attacker){
        if(!this.alive)return;
        this.health-=amount;
        if(!this.isBot&&window.game){
            window.game.renderer.takeDamage();
            if(attacker)window.game.showDamageDirection(attacker);
        }
        if(this.health<=0)this.die(null,attacker);
    }
    die(world,attacker){
        this.alive=false;this.health=0;this.stats.deaths++;
        if(attacker&&attacker!==this)attacker.stats.kills++;
        this.respawnTime=3;
        if(!this.isBot&&window.game)window.game.addKillFeed(this.isBot?'Bot':'你',attacker?(attacker.isBot?'Bot':'敌人'):'世界','',false);
    }
    respawn(world){
        const spawn=world.getSpawnPoint(this.team);
        this.x=spawn.x;this.y=spawn.y;this.z=spawn.z;
        this.vx=0;this.vy=0;this.vz=0;
        this.health=this.maxHealth;this.alive=true;
        this.stance='stand';this.currentHeight=1.75;
        this.slide.active=false;this.climb.active=false;this.wallRun.active=false;this.reloading=false;
        this.initWeapons();
    }
}

if(typeof module!=='undefined'&&module.exports)module.exports=Player;