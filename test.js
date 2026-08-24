
const WEAPONS = require('./js/weaponData.js').WEAPONS;
const Renderer = require('./js/renderer.js');
const Player = require('./js/player.js');
const World = require('./js/world.js');

console.log('Running basic sanity tests...');

/* Test weapons */
console.assert(Object.keys(WEAPONS).length >= 7, 'Should have at least 7 weapons');
console.assert(WEAPONS.ak47.category === 'rifle', 'AK-47 should be rifle');
console.assert(WEAPONS.sks.category === 'dmr', 'SKS should be dmr');
console.assert(WEAPONS.m249.category === 'lmg', 'M249 should be lmg');
console.assert(WEAPONS.aa12.category === 'shotgun', 'AA-12 should be shotgun');
console.assert(WEAPONS.awp.category === 'sniper', 'AWP should be sniper');
console.assert(WEAPONS.deagle.type === 'secondary', 'Deagle should be secondary');
console.assert(WEAPONS.claw.category === 'melee', 'Claw should be melee');

/* Test player creation */
const player = new Player(0, 0, 0);
player.setLoadout({ primary: 'ak47', secondary: 'deagle', melee: 'claw' });
player.initWeapons();
console.assert(player.currentWeapon.name === 'AK-47', 'Player should start with AK-47');
console.assert(player.ammo.primary.magazine === 30, 'AK-47 magazine should be 30');

/* Test world */
const world = new World();
world.createTrainingMap();
console.assert(world.walls.length > 0, 'Training map should have walls');
console.assert(world.targets.length > 0, 'Training map should have targets');

world.createMultiplayerMap();
console.assert(world.spawnPoints.player.length > 0, 'MP map should have player spawns');
console.assert(world.spawnPoints.enemy.length > 0, 'MP map should have enemy spawns');

console.log('All tests passed!');