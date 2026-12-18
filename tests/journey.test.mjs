import assert from 'node:assert/strict';

// Use the studio's manual Web driver. No warps, debug resources, enemy damage,
// forced weather or stage completion on this path.
export async function checkFirstJourney(page, screenshot) {
  await page.locator('.hub-banter [data-action="start-stage"]').click();
  const start = await page.evaluate(() => {
    const game = window.game;
    const walk = (x) => {
      game.hold('KeyD', true);
      for (let i = 0; i < 150 && game.state.snapshot.x < x; i++) game.step(1, false);
      game.hold('KeyD', false);
      game.step(22, false);
    };
    // Wait at spawn so the two flowers still exercise sunny and rainy play.
    if (game.state.snapshot.weatherTime < 29.9) throw new Error('Short initial weather cycle');
    for (let i = 0; i < 22; i++) game.step(60, false);
    game.step(3, false);
    walk(72);
    game.press('KeyE');
    game.step(20, false);
    walk(147);
    game.step(1);
    return game.state.snapshot;
  });
  assert.equal(start.logs, 2);
  assert.equal(start.atFlower, true);
  await screenshot(page, 'bellflower.png');
  await page.evaluate(() => {
    window.game.press('KeyQ');
    window.game.step(18);
  });
  assert.equal(await page.evaluate(() => window.game.state.snapshot.flowers), 1);
  await screenshot(page, 'bloom.png');
  const finish = await page.evaluate(() => {
    const game = window.game;
    const step = (n) => game.step(n, false);
    const walk = (x, stop = 22, jumping = false) => {
      if (jumping) game.hold('Space', true);
      game.hold('KeyD', true);
      for (let i = 0; i < (jumping ? 50 : 240) && game.state.snapshot.x < x && game.scene === 'playing'; i++)
        step(1);
      game.hold('KeyD', false);
      step(stop);
      if (jumping) game.hold('Space', false);
    };
    const jump = (x, stop = 39) => walk(x, stop, true);
    const press = (key, n) => {
      game.press(key);
      step(n);
    };
    jump(183);
    jump(236);
    const upper = game.state.snapshot;
    walk(351);
    jump(409, 26);
    walk(460, 1);
    game.press('KeyK');
    walk(507, 2);
    press('KeyQ', 4);
    walk(535, 2);
    press('KeyJ', 24);
    walk(673);
    const wet = game.state.snapshot.weather;
    press('KeyQ', 20);
    jump(722);
    jump(773);
    walk(914);
    jump(992, 26);
    walk(985, 1);
    game.press('KeyK');
    walk(1029, 1);
    press('KeyJ', 20);
    press('KeyQ', 10);
    walk(1164);
    game.step(1);
    return { upper, wet, end: game.state };
  });
  assert.equal(finish.upper.ringLogs, 1);
  assert.equal(finish.upper.grounded, true);
  assert.equal(finish.wet, 'rain');
  assert.equal(finish.end.mode, 'result', JSON.stringify(finish.end.snapshot));
  assert.equal(finish.end.snapshot.flowers, 2);
  assert.equal(finish.end.save.ringLogs, 2);
  assert.ok(finish.end.result.reward.defeated > 0);
  assert.equal(finish.end.save.logs, finish.end.result.reward.logs);
  await screenshot(page, 'first-clear.png');
  await page.locator('[data-action="result-primary"]').click();
  assert.equal(await page.evaluate(() => window.game.state.stage), 1);
  console.log('✓ 只用按键通过露水小径，晴雨各开一朵花，收齐两根年轮木，结算并进入下一关');
}

export async function checkCampaign(page, screenshot) {
  const firstAttack = await page.evaluate(() => {
    const T = window.__forestTest,
      g = window.game;
    T.startBoss(4);
    for (let i = 0; i < 180 && g.state.snapshot.bossState !== 'windup'; i++) g.step(1, false);
    g.step(8);
    return g.state.snapshot;
  });
  assert.equal(firstAttack.bossState, 'windup');
  assert.equal(firstAttack.bossAttack, 'lightning');
  await screenshot(page, 'storm-guardian.png');
  const skills = await page.evaluate(() => {
    const T = window.__forestTest,
      g = window.game;
    return ['sunny', 'rain', 'wind', 'thunder', 'snow', 'thunderstorm', 'blizzard'].map((weather) => {
      T.startStage(0, 0);
      T.setWeather(weather);
      T.fillEnergy();
      const before = g.state.snapshot.energy;
      g.press('KeyQ');
      g.step(10);
      return { weather, before, after: g.state.snapshot };
    });
  });
  for (const { weather, before, after } of skills) {
    assert.equal(after.weather, weather);
    assert.ok(after.skillCooldown > 0 && after.energy < before, `cast failed for ${weather}`);
    if (weather === 'wind') assert.ok(after.y < 164);
  }
  console.log('✓ 七种天气下施放天气铃并绘制技能，风铃托起角色');
  const data = await page.evaluate(() => {
    const T = window.__forestTest,
      g = window.game,
      bad = [];
    for (let c = 0; c < 5; c++)
      for (let s = 0; s < 4; s++) {
        T.startStage(c, s);
        g.step(45, false);
        const a = g.state.snapshot;
        if (!a.grounded || a.hp !== a.maxHp || a.y !== 164) bad.push([c, s, a]);
        g.step(90, false);
        if (g.scene !== 'playing' || g.state.snapshot.y > 216) bad.push([c, s, g.scene]);
      }
    T.startBoss(0);
    g.step(5, false);
    T.damageBoss(1);
    g.step(86, false);
    const boss = g.state.snapshot;
    T.startStage(0, 0);
    g.step(90, false);
    g.press('Escape');
    g.step(1, false);
    const before = g.state.snapshot;
    g.step(90, false);
    const after = g.state.snapshot;
    T.startStage(0, 0);
    g.hold('KeyD', true);
    g.step(268, false);
    g.hold('KeyD', false);
    g.step(70, false);
    const recovered = g.state.snapshot;
    T.startDaily();
    g.step(100, false);
    const daily = g.state.snapshot;
    T.startDaily();
    g.step(100, false);
    const repeat = g.state.snapshot;
    return { bad, boss, before, after, recovered, daily, repeat };
  });
  assert.deepEqual(data.bad, []);
  assert.ok(['windup', 'charge', 'leap', 'recover'].includes(data.boss.bossState), JSON.stringify(data.boss));
  assert.deepEqual(data.before, data.after);
  assert.equal(data.recovered.grounded, true);
  assert.equal(data.recovered.hp, data.recovered.maxHp - 1);
  assert.ok(Math.abs(data.recovered.x - 303) < 1, JSON.stringify(data.recovered));
  assert.deepEqual(data.daily, data.repeat);
  console.log('✓ 20 关出生与静置存活、Boss 受击后行动、暂停冻结、跌落复活、每日重试一致');
}
