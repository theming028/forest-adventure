import './style.css';
import './viewport.css';
import { installFullscreen } from './ui/Fullscreen';

import { AudioEngine } from './core/AudioEngine';
import { Input } from './core/Input';
import { SaveStore, todayKey } from './core/SaveStore';
import type { Action, GameMode, RewardSummary, UpgradeId, WeatherType } from './core/types';
import { CHAPTERS, DETAIL_SCALE, DIALOGUES, STORY_DIALOGUE_AFTER_BOSS, VIEW_H, VIEW_W } from './data/content';
import { PixelRenderer } from './render/PixelRenderer';
import { GameSimulation, FIXED_DT } from './sim/GameSimulation';
import { buildLevel } from './sim/level';
import { ForestUI } from './ui/ForestUI';
import type {
  GameContext,
  GameOverView,
  HubTab,
  ModalKind,
  PlayHudState,
  ResultView,
  SettingKey,
} from './ui/ForestUI';

interface DialogueState {
  key: string;
  index: number;
}

interface AppState {
  mode: GameMode;
  chapter: number;
  stage: number;
  daily: boolean;
  isBoss: boolean;
  paused: boolean;
  modal: ModalKind | null;
  dialogue: DialogueState | null;
  sim: GameSimulation | null;
  result: ResultView | null;
  gameOver: GameOverView | null;
  pendingStoryAfterResult: string | null;
  hubTab: HubTab;
  banterIndex: number;
  toast: string | null;
  toastTimer: number;
}

const state: AppState = {
  mode: 'title',
  chapter: 0,
  stage: 0,
  daily: false,
  isBoss: false,
  paused: false,
  modal: null,
  dialogue: null,
  sim: null,
  result: null,
  gameOver: null,
  pendingStoryAfterResult: null,
  hubTab: 'upgrades',
  banterIndex: 0,
  toast: null,
  toastTimer: 0,
};

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Missing #app root element');

const canvas = document.createElement('canvas');
canvas.width = VIEW_W * DETAIL_SCALE;
canvas.height = VIEW_H * DETAIL_SCALE;
canvas.setAttribute('aria-label', '森林保卫战游戏画面');
canvas.setAttribute('role', 'img');

const renderer = new PixelRenderer(canvas);
installFullscreen();
const saveStore = new SaveStore();
const audio = new AudioEngine();
const input = new Input(window);
const touchCapable =
  (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
  (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);

let worldTime = 0;
let lastFrameTime = performance.now();
let accumulator = 0;
const manual = new URLSearchParams(location.search).get('manual') === '1';
let rafSteppingDisabled = manual;

// ---------------------------------------------------------------------------
// Settings & audio helpers
// ---------------------------------------------------------------------------

function applySettingsToRuntime(): void {
  const settings = saveStore.data.settings;
  audio.setVolumes(settings.music, settings.sfx);
  ui.setReducedMotion(settings.reducedMotion);
}

function unlockAudio(): void {
  if (!audio.isStarted) {
    audio.start();
    applySettingsToRuntime();
  }
}

window.addEventListener(
  'pointerdown',
  () => {
    unlockAudio();
  },
  { passive: true },
);
window.addEventListener('keydown', () => {
  unlockAudio();
});
window.addEventListener(
  'touchstart',
  () => {
    unlockAudio();
  },
  { passive: true },
);

// ---------------------------------------------------------------------------
// Canvas & render helpers
// ---------------------------------------------------------------------------

function mountCanvas(): void {
  const host = ui.getCanvasHost();
  if (!host) return;
  if (canvas.parentElement !== host) host.appendChild(canvas);
}

function renderFrame(): void {
  const settings = saveStore.data.settings;
  const reducedMotion = settings.reducedMotion;
  const screenShake = settings.screenShake && !reducedMotion;
  if (state.mode === 'title') {
    renderer.renderTitle(worldTime, reducedMotion);
  } else if (state.mode === 'hub' || state.mode === 'ending') {
    renderer.renderHub(saveStore.data, worldTime, reducedMotion);
  } else if (state.sim) {
    renderer.render(state.sim, { reducedMotion, screenShake, touch: touchCapable });
  } else {
    renderer.renderTitle(worldTime, reducedMotion);
  }
}

function hudState(): PlayHudState {
  const sim = state.sim;
  return {
    chapter: state.chapter,
    stage: state.stage,
    daily: state.daily,
    isBoss: state.isBoss,
    nearbyStump: Boolean(sim?.getNearbyStump()),
    nearbySign: sim?.getNearbySign() ?? null,
    toast: state.toast,
  };
}

function refreshNow(): void {
  if (state.mode === 'playing' && state.sim) {
    ui.updatePlay(state.sim.getSnapshot(), hudState());
  }
  renderFrame();
}

function dailyCompletedToday(): boolean {
  return saveStore.data.daily.date === todayKey() && saveStore.data.daily.completed;
}

function resetSessionState(): void {
  state.paused = false;
  state.modal = null;
  state.dialogue = null;
  state.result = null;
  state.gameOver = null;
  state.pendingStoryAfterResult = null;
  state.toast = null;
  state.toastTimer = 0;
  input.releaseAllVirtual();
  clearTouchPointers();
}

function clearSession(): void {
  resetSessionState();
  state.sim = null;
  state.daily = false;
  state.isBoss = false;
}

// ---------------------------------------------------------------------------
// Scene transitions
// ---------------------------------------------------------------------------

function goTitle(): void {
  clearSession();
  state.mode = 'title';
  audio.setScene('title');
  audio.setWeather('sunny');
  audio.setPaused(false);
  ui.showTitle(saveStore.hasProgress(), dailyCompletedToday());
  mountCanvas();
  ui.showOverlay(null);
  renderFrame();
}

function openHub(): void {
  const previousMode = state.mode;
  clearSession();
  state.mode = 'hub';
  if (previousMode !== 'title') state.banterIndex = (state.banterIndex + 1) % 8;
  audio.setScene('hub');
  audio.setWeather('sunny');
  audio.setPaused(false);
  ui.showHub(saveStore.data, state.hubTab, state.banterIndex);
  mountCanvas();
  ui.showOverlay(null);
  renderFrame();
}

function showEnding(): void {
  clearSession();
  state.mode = 'ending';
  audio.setScene('ending');
  audio.setWeather('sunny');
  audio.setPaused(false);
  ui.showEnding(saveStore.data);
  mountCanvas();
  ui.showOverlay(null);
  renderFrame();
}

function startLevelSimulation(
  chapter: number,
  stage: number,
  daily: boolean,
  dailySeed = 0,
  force = true,
): void {
  const safeChapter = Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(chapter)));
  const safeStage = Math.max(0, Math.min(3, Math.floor(stage)));
  if (!daily && !force && !saveStore.isStageUnlocked(safeChapter, safeStage)) return;

  const level = buildLevel(safeChapter, safeStage, daily, dailySeed);
  const sim = new GameSimulation(level, saveStore.getStats());
  const stageIndex = level.stage;
  const chapterIndex = level.chapter;

  resetSessionState();
  state.mode = 'playing';
  state.sim = sim;
  state.chapter = chapterIndex;
  state.stage = stageIndex;
  state.daily = daily;
  state.isBoss = !daily && stageIndex === 3;

  audio.setScene('play', chapterIndex, state.isBoss);
  audio.setWeather(sim.weather.current);
  audio.setPaused(false);

  const ctx: GameContext = {
    chapter: chapterIndex,
    stage: stageIndex,
    daily,
    isBoss: state.isBoss,
  };
  ui.showGame(ctx, hudState());
  mountCanvas();
  ui.toggleTouchClass(touchCapable);
  ui.setControlsHidden(false);
  ui.showOverlay(null);
  ui.updatePlay(sim.getSnapshot(), hudState());
  renderFrame();
}

function startStage(chapter: number, stage: number, force = false): void {
  if (!Number.isInteger(chapter) || !Number.isInteger(stage)) return;
  if (chapter < 0 || chapter >= CHAPTERS.length || stage < 0 || stage > 3) return;
  if (!force && !saveStore.isStageUnlocked(chapter, stage)) return;
  startLevelSimulation(chapter, stage, false, 0, true);
}

function startDaily(): void {
  const seed = Number(todayKey().replaceAll('-', '')) >>> 0;
  startLevelSimulation(0, 0, true, seed, true);
}

// ---------------------------------------------------------------------------
// Dialogue / modals / pause
// ---------------------------------------------------------------------------

function openDialogue(key: string): void {
  const lines = DIALOGUES[key];
  if (!lines || lines.length === 0) {
    finishDialogueKey(key);
    return;
  }
  state.modal = null;
  state.dialogue = { key, index: 0 };
  ui.showOverlay({ type: 'dialogue', dialogue: { key, index: 0, lines } });
}

function refreshDialogueOverlay(): void {
  if (!state.dialogue) return;
  const lines = DIALOGUES[state.dialogue.key] ?? [];
  ui.showOverlay({
    type: 'dialogue',
    dialogue: { key: state.dialogue.key, index: state.dialogue.index, lines },
  });
}

function advanceDialogue(): void {
  if (!state.dialogue) return;
  const lines = DIALOGUES[state.dialogue.key] ?? [];
  audio.sfx('ui');
  if (state.dialogue.index < lines.length - 1) {
    state.dialogue.index += 1;
    refreshDialogueOverlay();
    return;
  }
  finishDialogue();
}

function finishDialogue(): void {
  if (!state.dialogue) return;
  const key = state.dialogue.key;
  state.dialogue = null;
  finishDialogueKey(key);
}

function finishDialogueKey(key: string): void {
  if (key === 'intro') {
    saveStore.markStory('intro');
    audio.sfx('confirm');
    openHub();
    return;
  }
  if (key === 'twist') {
    saveStore.markStory('twist');
    audio.sfx('confirm');
    openHub();
    return;
  }
  if (key === 'ending') {
    saveStore.markStory('ending');
    audio.sfx('confirm');
    showEnding();
    return;
  }
  audio.sfx('confirm');
  openHub();
}

function openModal(kind: ModalKind): void {
  if (state.dialogue || state.paused) return;
  state.modal = kind;
  audio.sfx('ui');
  if (kind === 'settings') {
    ui.showOverlay({ type: 'settings', save: saveStore.data });
  } else if (kind === 'chapters') {
    ui.showOverlay({ type: 'chapters', save: saveStore.data });
  } else {
    ui.showOverlay({ type: 'confirmReset' });
  }
}

function closeModal(): void {
  if (!state.modal) return;
  state.modal = null;
  audio.sfx('ui');
  ui.showOverlay(null);
}

function setPaused(paused: boolean): void {
  if (!state.sim || state.mode !== 'playing') return;
  if (paused && (state.modal || state.dialogue)) return;
  if (state.paused === paused) return;
  state.paused = paused;
  audio.setPaused(paused);
  if (paused) {
    input.releaseAllVirtual();
    clearTouchPointers();
    audio.sfx('ui');
    ui.showOverlay({ type: 'pause', save: saveStore.data });
  } else {
    audio.sfx('ui');
    ui.showOverlay(null);
  }
  const button = ui.root.querySelector<HTMLElement>('[data-pause-button]');
  if (button) {
    button.setAttribute('aria-label', paused ? '继续游戏' : '暂停游戏');
    button.innerHTML = paused ? '<span>▶</span><small>继续</small>' : '<span>Ⅱ</span><small>暂停</small>';
  }
}

function togglePause(): void {
  if (state.mode !== 'playing' || !state.sim) return;
  setPaused(!state.paused);
}

// ---------------------------------------------------------------------------
// Simulation events, settlement & game over
// ---------------------------------------------------------------------------

function settleStage(): void {
  const sim = state.sim;
  if (!sim || state.mode !== 'playing') return;

  const chapter = state.chapter;
  const stage = state.stage;
  const daily = state.daily;
  const isBoss = state.isBoss;
  const chapterDef = CHAPTERS[chapter] ?? CHAPTERS[0];
  const reward: RewardSummary = { ...sim.reward, daily };
  const dailyBonus = daily && !dailyCompletedToday();
  let newBest = false;
  let pendingStory: string | null = null;

  // Count time only once, when the run ends.
  saveStore.data.playSeconds += Math.round(sim.elapsed * 10) / 10;

  if (daily) {
    const previousBest = saveStore.data.daily.date === todayKey() ? saveStore.data.daily.bestScore : 0;
    newBest = reward.score > previousBest;
    saveStore.completeDaily(reward);
  } else {
    const record = saveStore.data.chapters[chapter][stage];
    const wasCompleted = record.completed;
    newBest = reward.score > record.bestScore;
    saveStore.completeStage(chapter, stage, reward);
    if (isBoss) {
      const storyKey = STORY_DIALOGUE_AFTER_BOSS[chapter];
      if (storyKey === 'twist' || storyKey === 'ending') {
        const seen = saveStore.data.story[storyKey];
        if (!seen) pendingStory = storyKey;
      } else if (storyKey && !wasCompleted) {
        pendingStory = storyKey;
      }
    }
  }
  saveStore.save();

  state.pendingStoryAfterResult = pendingStory;
  state.result = {
    reward,
    dailyBonus,
    chapter,
    stage,
    daily,
    isBoss,
    title: daily ? '每日天气挑战' : (chapterDef.stageNames[stage] ?? chapterDef.bossName),
    newBest,
    primaryLabel: pendingStory
      ? '继续剧情'
      : !daily && !isBoss
        ? `下一关 · ${chapterDef.stageNames[stage + 1]}`
        : '回到蘑菇屋',
  };
  state.mode = 'result';
  state.paused = false;
  state.modal = null;
  state.dialogue = null;
  state.toast = null;
  state.toastTimer = 0;
  input.releaseAllVirtual();
  clearTouchPointers();
  audio.setPaused(false);
  audio.setWeather('sunny');

  ui.showResult(state.result, saveStore.data);
  mountCanvas();
  ui.showOverlay(null);
  renderFrame();
}

function showGameOver(): void {
  const sim = state.sim;
  if (!sim || state.mode !== 'playing') return;
  const chapterDef = CHAPTERS[state.chapter] ?? CHAPTERS[0];
  state.mode = 'gameover';
  state.paused = false;
  state.modal = null;
  state.dialogue = null;
  state.toast = null;
  state.toastTimer = 0;
  input.releaseAllVirtual();
  clearTouchPointers();
  audio.setPaused(false);

  const reason = !sim.fellToDeath ? '体力耗尽，被森林里的怪兽击倒' : '不小心跌进了深谷';
  state.gameOver = {
    chapter: state.chapter,
    stage: state.stage,
    title: state.daily ? '每日天气挑战' : (chapterDef.stageNames[state.stage] ?? chapterDef.name),
    reason,
    hint: state.daily ? '每日挑战会轮换七种天气。留意三秒预警，用天气铃化解最危险的一拍。' : chapterDef.hint,
  };
  ui.showGameOver(state.gameOver);
  mountCanvas();
  ui.showOverlay(null);
  renderFrame();
}

function processEvents(sim: GameSimulation): void {
  if (sim.events.length === 0) return;
  const events = sim.events.splice(0, sim.events.length);
  let transitioned = false;

  for (const event of events) {
    switch (event.type) {
      case 'sfx':
        if (event.value) audio.sfx(event.value);
        break;
      case 'toast':
        if (event.value) {
          state.toast = event.value;
          state.toastTimer = event.value.startsWith('+') ? 0.85 : 1.65;
        }
        break;
      case 'weather':
        if (event.value) {
          audio.setWeather(event.value as WeatherType);
        } else {
          audio.setWeather(sim.weather.current);
        }
        break;
      case 'bossDefeated':
        audio.setScene('play', state.chapter, false);
        break;
      case 'shake':
        if (event.amount) sim.shake = Math.max(sim.shake, event.amount);
        break;
      case 'complete':
        if (!transitioned && state.mode === 'playing') {
          transitioned = true;
          settleStage();
        }
        break;
      case 'dead':
        if (!transitioned && state.mode === 'playing') {
          transitioned = true;
          showGameOver();
        }
        break;
      default:
        break;
    }
  }
}

// ---------------------------------------------------------------------------
// Controls callbacks for ForestUI
// ---------------------------------------------------------------------------

function buyUpgrade(id: UpgradeId): boolean {
  const ok = saveStore.buyUpgrade(id);
  if (ok) {
    audio.sfx('upgrade');
    if (state.mode === 'hub') {
      ui.updateHub(saveStore.data, state.hubTab, state.banterIndex);
      renderFrame();
    }
  } else {
    audio.sfx('hurtBlocked');
  }
  return ok;
}

function newJourney(): void {
  saveStore.reset();
  applySettingsToRuntime();
  clearSession();
  state.mode = 'title';
  audio.setScene('title');
  audio.setWeather('sunny');
  audio.setPaused(false);
  audio.sfx('confirm');
  ui.showTitle(false, false);
  mountCanvas();
  renderFrame();
  openDialogue('intro');
}

function retryCurrentStage(): void {
  if (state.daily) {
    startDaily();
  } else {
    startStage(state.chapter, state.stage, true);
  }
}

const ui = new ForestUI(app, {
  onTitle: goTitle,
  onContinue: () => {
    audio.sfx('ui');
    openHub();
  },
  onNewJourney: () => {
    newJourney();
  },
  onStartDaily: () => {
    audio.sfx('confirm');
    startDaily();
  },
  onOpenChapters: () => {
    openModal('chapters');
  },
  onOpenSettings: () => {
    openModal('settings');
  },
  onCloseModal: () => {
    closeModal();
  },
  onHubTab: (tab) => {
    state.hubTab = tab;
    audio.sfx('ui');
    ui.updateHub(saveStore.data, tab, state.banterIndex);
  },
  onBuyUpgrade: (id) => {
    buyUpgrade(id);
  },
  onStartStage: (chapter, stage) => {
    audio.sfx('confirm');
    startStage(chapter, stage, false);
  },
  onOpenReset: () => {
    openModal('confirmReset');
  },
  onConfirmReset: () => {
    newJourney();
  },
  onResume: () => {
    togglePause();
  },
  onPauseRestart: () => {
    audio.sfx('confirm');
    retryCurrentStage();
  },
  onQuitToHub: () => {
    if (state.mode === 'playing' && state.sim) {
      saveStore.data.playSeconds += Math.round(state.sim.elapsed * 10) / 10;
      saveStore.save();
    }
    audio.sfx('ui');
    openHub();
  },
  onDialogueNext: () => {
    advanceDialogue();
  },
  onDialogueSkip: () => {
    audio.sfx('ui');
    finishDialogue();
  },
  onResultPrimary: () => {
    if (state.mode !== 'result') return;
    const storyKey = state.pendingStoryAfterResult;
    state.pendingStoryAfterResult = null;
    audio.sfx('confirm');
    if (storyKey) {
      openDialogue(storyKey);
    } else if (!state.daily && !state.isBoss) {
      startStage(state.chapter, state.stage + 1);
    } else {
      openHub();
    }
  },
  onResultRetry: () => {
    audio.sfx('confirm');
    retryCurrentStage();
  },
  onResultHub: () => {
    audio.sfx('ui');
    openHub();
  },
  onGameOverRetry: () => {
    audio.sfx('confirm');
    retryCurrentStage();
  },
  onGameOverHub: () => {
    audio.sfx('ui');
    openHub();
  },
  onEndingHub: () => {
    audio.sfx('ui');
    openHub();
  },
  onSettingChange: (key: SettingKey, value: number | boolean) => {
    if (key === 'reducedMotion' || key === 'screenShake') {
      saveStore.data.settings[key] = Boolean(value);
    } else {
      saveStore.data.settings[key] = Number(value);
    }
    applySettingsToRuntime();
    saveStore.save();
    if (state.paused) {
      // Keep the pause overlay's values in sync without rebuilding it.
      const output = ui.root.querySelector<HTMLOutputElement>(`[data-setting-output="${key}"]`);
      if (output && typeof value === 'number') output.textContent = `${Math.round(value * 100)}%`;
    }
  },
});

// ---------------------------------------------------------------------------
// Touch controls
// ---------------------------------------------------------------------------

interface TouchPointerTrack {
  action: Action;
  element: HTMLElement;
}

const touchPointers = new Map<number, TouchPointerTrack>();

function findVirtualControl(target: EventTarget | null): TouchPointerTrack | null {
  if (!(target instanceof Element)) return null;
  const element = target.closest<HTMLElement>('[data-virtual-action]');
  if (!element) return null;
  const action = element.dataset.virtualAction as Action | undefined;
  if (!action) return null;
  return { action, element };
}

function clearTouchPointers(): void {
  for (const track of touchPointers.values()) {
    track.element.classList.remove('is-pressed');
  }
  touchPointers.clear();
}

ui.root.addEventListener('pointerdown', (event) => {
  const track = findVirtualControl(event.target);
  if (!track) return;
  event.preventDefault();
  touchPointers.set(event.pointerId, track);
  track.element.classList.add('is-pressed');
  input.setVirtual(track.action, true);
  try {
    track.element.setPointerCapture(event.pointerId);
  } catch {
    // Pointer capture is a progressive enhancement; virtual input still works.
  }
});

function releaseTouchPointer(event: PointerEvent): void {
  const track = touchPointers.get(event.pointerId);
  if (!track) return;
  touchPointers.delete(event.pointerId);
  track.element.classList.remove('is-pressed');
  const stillHeld = Array.from(touchPointers.values()).some((t) => t.action === track.action);
  if (!stillHeld) input.setVirtual(track.action, false);
}

ui.root.addEventListener('pointerup', releaseTouchPointer);
ui.root.addEventListener('pointercancel', releaseTouchPointer);
ui.root.addEventListener('lostpointercapture', releaseTouchPointer);

// ---------------------------------------------------------------------------
// Fixed-step loop
// ---------------------------------------------------------------------------

function fixedStep(dt: number): void {
  input.pollGamepad();

  if (state.dialogue) {
    if (input.consume('pause')) {
      audio.sfx('ui');
      finishDialogue();
      return;
    }
    if (input.consume('confirm')) {
      advanceDialogue();
    }
    return;
  }

  if (state.modal) {
    if (input.consume('pause') || input.consume('confirm')) closeModal();
    return;
  }

  if (state.paused) {
    if (input.consume('pause') || input.consume('confirm')) setPaused(false);
    return;
  }

  if (state.mode === 'playing' && state.sim) {
    if (input.consume('pause')) {
      setPaused(true);
      return;
    }
    state.sim.step(dt, input);
    processEvents(state.sim);
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) {
        state.toastTimer = 0;
        state.toast = null;
      }
    }
  }
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const rawDt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;
  const dt = Math.max(0, Math.min(0.1, Number.isFinite(rawDt) ? rawDt : 0));
  worldTime += dt;

  if (!rafSteppingDisabled) {
    accumulator += dt;
    let steps = 0;
    while (accumulator >= FIXED_DT && steps < 6) {
      fixedStep(FIXED_DT);
      accumulator -= FIXED_DT;
      steps += 1;
    }
    if (steps === 6) accumulator = 0;
    if (steps > 0) input.endFrame();
  }

  audio.update(dt);

  // Paused and settled scenes already hold their final pixels. Avoid redrawing
  // the full canvas while the user reads a modal or result.
  if (state.paused || state.mode === 'result' || state.mode === 'gameover' || document.hidden) return;
  if (state.mode === 'playing' && state.sim) ui.updatePlay(state.sim.getSnapshot(), hudState());
  renderFrame();
}

document.addEventListener('visibilitychange', () => {
  lastFrameTime = performance.now();
  accumulator = 0;
  if (document.hidden) {
    input.releaseAllVirtual();
    clearTouchPointers();
    if (state.mode === 'playing' && !state.paused && !state.modal && !state.dialogue) {
      setPaused(true);
    }
  }
});

// ---------------------------------------------------------------------------
// Boot & automated test bridge
// ---------------------------------------------------------------------------

function getTestState() {
  const snapshot = state.sim ? state.sim.getSnapshot() : null;
  const save = saveStore.data;
  return {
    mode: state.mode,
    chapter: state.chapter,
    stage: state.stage,
    daily: state.daily,
    isBoss: state.isBoss,
    paused: state.paused,
    modal: state.modal,
    dialogue: {
      active: Boolean(state.dialogue),
      key: state.dialogue?.key ?? null,
      index: state.dialogue?.index ?? 0,
    },
    snapshot,
    save: {
      logs: save.logs,
      ringLogs: save.ringLogs,
      eggLogs: save.eggLogs,
      crystals: save.crystals,
      upgrades: { ...save.upgrades },
      hasIntro: save.story.intro,
      hasTwist: save.story.twist,
      hasEnding: save.story.ending,
      dailyCompleted: dailyCompletedToday(),
      settings: { ...save.settings },
    },
    warningVisible: Boolean(snapshot?.warning),
    toast: state.toast,
    result: state.result ? { ...state.result, reward: { ...state.result.reward } } : null,
    gameOver: state.gameOver ? { ...state.gameOver } : null,
    pendingStory: state.pendingStoryAfterResult,
    bossHp: snapshot?.bossHp ?? 0,
    bossPhase: snapshot?.bossPhase ?? 0,
    skillCooldown: snapshot?.skillCooldown ?? 0,
  };
}

function testFinishStage(): void {
  const sim = state.sim;
  if (!sim) return;
  sim.finishStage();
  processEvents(sim);
  refreshNow();
}

const testApi = {
  getState: getTestState,
  goToTitle: () => {
    goTitle();
  },
  openHub: () => {
    openHub();
  },
  startStage: (chapter: number, stage: number) => {
    startStage(chapter, stage, true);
  },
  startBoss: (chapter: number) => {
    startStage(chapter, 3, true);
  },
  startDaily: () => {
    startDaily();
  },
  skipDialogue: () => {
    finishDialogue();
  },
  advanceDialogue: () => {
    advanceDialogue();
  },
  warp: (x: number, y?: number) => {
    if (state.sim) state.sim.debugWarp(x, y);
    refreshNow();
  },
  warpToStump: (): boolean => {
    const sim = state.sim;
    if (!sim) return false;
    const stump = sim.stumps.find((s) => !s.used);
    if (!stump) return false;
    sim.debugWarp(stump.x);
    refreshNow();
    return true;
  },
  setWeather: (weather: WeatherType, timeLeft?: number) => {
    const sim = state.sim;
    if (!sim) return;
    sim.setWeather(weather, timeLeft);
    processEvents(sim);
    refreshNow();
  },
  fillEnergy: () => {
    state.sim?.debugFillEnergy();
    refreshNow();
  },
  defeatBoss: () => {
    const sim = state.sim;
    if (!sim) return;
    sim.debugDefeatBoss();
    processEvents(sim);
    refreshNow();
  },
  damageBoss: (amount: number) => {
    const sim = state.sim;
    if (!sim) return;
    sim.debugDamageBoss(amount);
    processEvents(sim);
    refreshNow();
  },
  giveResources: (logs: number, ringLogs: number, eggLogs: number, crystals = 0) => {
    saveStore.data.logs += Math.max(0, Math.floor(logs));
    saveStore.data.ringLogs += Math.max(0, Math.floor(ringLogs));
    saveStore.data.eggLogs += Math.max(0, Math.floor(eggLogs));
    saveStore.data.crystals += Math.max(0, Math.floor(crystals));
    saveStore.save();
    if (state.mode === 'hub') {
      ui.updateHub(saveStore.data, state.hubTab, state.banterIndex);
      renderFrame();
    }
  },
  buyUpgrade: (id: UpgradeId) => buyUpgrade(id),
  finishStage: () => {
    testFinishStage();
  },
  setPaused: (paused: boolean) => {
    setPaused(paused);
  },
  tick: (frames = 1, draw = true) => {
    rafSteppingDisabled = true;
    const count = Math.max(1, Math.floor(frames));
    for (let i = 0; i < count; i += 1) {
      fixedStep(FIXED_DT);
      input.endFrame();
    }
    worldTime += count * FIXED_DT;
    if (draw) refreshNow();
  },
};

// The Web studio driver reads snapshots, never the mutable simulation. Buttons
// pass through the same physical-key mapping as the keyboard listeners.
const studioDriver = {
  get scene() {
    return state.mode;
  },
  get state() {
    return getTestState();
  },
  press(code: string) {
    input.pulseKey(code);
  },
  hold(code: string, on: boolean) {
    input.holdKey(code, on);
  },
  step: testApi.tick,
};

declare global {
  interface Window {
    game?: typeof studioDriver;
    __forestTest?: typeof testApi;
  }
}

if (manual || import.meta.env.DEV) {
  window.game = studioDriver;
  window.__forestTest = testApi;
}

// Manual, paused and settled scenes also need a fresh projection on rotation.
window.addEventListener('resize', renderFrame);
document.addEventListener('fullscreenchange', renderFrame);

// Initial scene
applySettingsToRuntime();
goTitle();
if (!manual)
  requestAnimationFrame((now) => {
    lastFrameTime = now;
    frame(now);
  });
