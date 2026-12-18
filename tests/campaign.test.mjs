import assert from 'node:assert/strict';
import { createServer } from 'vite';
// Load the project's TypeScript directly, without a browser or mutable save file.
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
});
try {
  const { buildLevel } = await server.ssrLoadModule('/src/sim/level.ts');
  const { GameSimulation, FIXED_DT } = await server.ssrLoadModule('/src/sim/GameSimulation.ts');
  const { SaveStore } = await server.ssrLoadModule('/src/core/SaveStore.ts');
  const store = new SaveStore();
  // Test the optional detour separately; the campaign below still takes the low path.
  const grove = new GameSimulation(buildLevel(0, 0), store.getStats());
  const advance = (frames, interact = false) => {
    for (let i = 0; i < frames; i++) grove.step(FIXED_DT, {
      consume: k => interact && !i && k === 'interact', isDown: () => false, wasReleased: () => false,
    });
  };
  grove.debugWarp(242, 108);
  advance(12);
  assert.match(grove.nodeHint()?.text ?? '', /蘑菇弹跳/);
  const logs = grove.reward.logs;
  advance(75, true);
  assert.equal(grove.grove.chest, true);
  advance(3, true);
  assert.equal(grove.reward.logs, logs + 3);
  grove.debugWarp(1098, 162);
  advance(12);
  assert.match(grove.nodeHint()?.text ?? '', /松鼠/);
  advance(2, true);
  const savedAt = grove.grove.savedAt;
  assert.ok(savedAt > 0);
  advance(3, true);
  assert.equal(grove.grove.savedAt, savedAt);
  console.log('✓ 首关蘑菇宝箱与松鼠救援均只触发一次');
  let failures = [];
  for (let c = 0; c < 5; c++)
    for (let s = 0; s < 4; s++) {
      for (const k of ['workbench', 'roof', 'lamp', 'totem', 'trap'])
        if (store.canBuyUpgrade(k)) store.buyUpgrade(k);
      const level = buildLevel(c, s);
      const unlocked = store.isStageUnlocked(c, s);
      const sim = new GameSimulation(level, store.getStats());
      const p = sim.player;
      let keys = new Set(),
        last = new Set();
      let jumps = 0;
      for (let i = 0; i < 60 * 47 && sim.status === 'playing'; i++) {
        last = keys;
        keys = new Set();
        const cx = p.x + 6;
        const dir = s === 3 ? Math.sign(sim.enemies[0].x - cx) : 1;
        const target = sim.enemies
          .filter((e) => !e.dead && Math.abs(e.y - (p.y + 20)) < 30 && Math.sign(e.x - cx) === dir)
          .sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0];
        const gap = level.platforms.find(
          (v) =>
            v.solid &&
            v.x + v.w >= cx &&
            v.x + v.w < cx + 21 &&
            !level.platforms.some((z) => z.solid && z.x === v.x + v.w),
        );
        if (s !== 3 || !target || Math.abs(target.x - cx) > target.w * 0.5 + 14)
          keys.add(dir === 1 ? 'right' : 'left');
        if (s !== 3 && (gap || p.vy < 0 || (!p.grounded && last.has('jump')))) keys.add('jump');
        if (
          target &&
          Math.abs(target.x - cx) < target.w * 0.5 + 22 &&
          p.attackCooldown < 0.05 &&
          !last.has('attack')
        )
          keys.add('attack');
        if (
          p.skillCooldown <= 0 &&
          p.energy >= 1 &&
          !last.has('skill') &&
          ((p.hp < p.maxHp && sim.weather.current === 'sunny') ||
            (target && Math.abs(target.x - cx) < 55 && sim.weather.current !== 'wind' && !keys.has('attack')))
        )
          keys.add('skill');
        if (sim.getNearbyStump()) keys.add('interact');
        if (keys.has('jump') && !last.has('jump')) jumps++;
        sim.events.length = 0;
        sim.step(FIXED_DT, {
          consume: (k) => keys.has(k) && !last.has(k),
          isDown: (k) => keys.has(k),
          wasReleased: (k) => last.has(k) && !keys.has(k),
        });
      }
      if (sim.status === 'won') store.completeStage(c, s, sim.reward);
      if (sim.status !== 'won' || !unlocked)
        failures.push([level.id, sim.status, unlocked, Math.round(p.x), p.hp]);
      console.log(
        level.id,
        sim.status,
        `hp ${p.hp}, ${Math.round(sim.time)}s, ${jumps} jumps, upgrades ${Object.values(store.data.upgrades).join('')}`,
      );
    }
  assert.deepEqual(failures, []);
  console.log('✓ 从空存档按顺序走完 20 关，仅用实得资源购买升级');
} finally {
  await server.close();
}
