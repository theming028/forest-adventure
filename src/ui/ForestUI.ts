import { resourceIcons, weatherIcons, upgradeIcons } from './Icons';
import {
  CHAPTERS,
  ENEMY_INFO,
  ENEMY_ORDER,
  HUB_BANTERS,
  UPGRADES,
  UPGRADE_BY_ID,
  WEATHER_INFO,
} from '../data/content';
import type {
  DialogueLine,
  PortraitKind,
  RewardSummary,
  SaveData,
  UpgradeId,
  WeatherType,
} from '../core/types';
import type { GameSimulation } from '../sim/GameSimulation';

export type HubTab = 'upgrades' | 'journey' | 'codex';
export type ModalKind = 'settings' | 'chapters' | 'confirmReset';
export type SettingKey = keyof SaveData['settings'];
export type Snapshot = ReturnType<GameSimulation['getSnapshot']>;

export interface GameContext {
  chapter: number;
  stage: number;
  daily: boolean;
  isBoss: boolean;
}

export interface PlayHudState {
  chapter: number;
  stage: number;
  daily: boolean;
  isBoss: boolean;
  nearbyStump: boolean;
  nearbySign: string | null;
  toast: string | null;
}

export interface ResultView {
  reward: RewardSummary;
  dailyBonus: boolean;
  chapter: number;
  stage: number;
  daily: boolean;
  isBoss: boolean;
  title: string;
  newBest: boolean;
  primaryLabel: string;
}

export interface GameOverView {
  chapter: number;
  stage: number;
  title: string;
  reason: string;
  hint: string;
}

export interface DialogueView {
  key: string;
  index: number;
  lines: DialogueLine[];
}

export type OverlayView =
  | { type: 'dialogue'; dialogue: DialogueView }
  | { type: 'pause'; save: SaveData }
  | { type: 'settings'; save: SaveData }
  | { type: 'chapters'; save: SaveData }
  | { type: 'confirmReset' }
  | null;

export interface UICallbacks {
  onTitle: () => void;
  onContinue: () => void;
  onNewJourney: () => void;
  onStartDaily: () => void;
  onOpenChapters: () => void;
  onOpenSettings: () => void;
  onCloseModal: () => void;
  onHubTab: (tab: HubTab) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onStartStage: (chapter: number, stage: number) => void;
  onOpenReset: () => void;
  onConfirmReset: () => void;
  onResume: () => void;
  onPauseRestart: () => void;
  onQuitToHub: () => void;
  onDialogueNext: () => void;
  onDialogueSkip: () => void;
  onResultPrimary: () => void;
  onResultRetry: () => void;
  onResultHub: () => void;
  onGameOverRetry: () => void;
  onGameOverHub: () => void;
  onEndingHub: () => void;
  onSettingChange: (key: SettingKey, value: number | boolean) => void;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--';
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatLongTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} 小时 ${mins} 分`;
  return `${Math.max(1, mins)} 分钟`;
}

function starsMarkup(stars: number): string {
  return `<span class="star-row" aria-label="${stars} 星">${[0, 1, 2]
    .map((i) => `<span class="${i < stars ? 'star is-on' : 'star'}">★</span>`)
    .join('')}</span>`;
}

function glyphIcon(name: string): string {
  const icons: Record<string, string> = {
    ...resourceIcons,
    heart: '♥',
    clock: '◷',
    sun: '☀',
    settings: '⚙',
    reset: '↺',
    map: '◇',
    play: '▶',
    home: '⌂',
    sound: '♪',
  };
  return icons[name] ?? '•';
}

function resourceChip(
  kind: 'logs' | 'ringLogs' | 'eggLogs' | 'crystals',
  value: number,
  label: string,
  compact = false,
): string {
  return `<span class="resource-chip resource-chip--${kind}${compact ? ' is-compact' : ''}" title="${label}">
    <span class="resource-icon" aria-hidden="true">${glyphIcon(kind)}</span>
    <span class="resource-name">${label}</span>
    <strong>${value}</strong>
  </span>`;
}

function saveResources(save: SaveData, compact = false): string {
  return [
    resourceChip('logs', save.logs, '原木', compact),
    resourceChip('ringLogs', save.ringLogs, '年轮木', compact),
    resourceChip('eggLogs', save.eggLogs, '彩蛋木', compact),
    resourceChip('crystals', save.crystals, '结晶', compact),
  ].join('');
}

function chapterUnlocked(save: SaveData, chapter: number): boolean {
  return chapter === 0 || Boolean(save.chapters[chapter - 1]?.[3]?.completed);
}

function stageUnlocked(save: SaveData, chapter: number, stage: number): boolean {
  if (!chapterUnlocked(save, chapter)) return false;
  return stage === 0 || Boolean(save.chapters[chapter]?.[stage - 1]?.completed);
}

function recommendedStage(save: SaveData): { chapter: number; stage: number } {
  for (let c = 0; c < CHAPTERS.length; c++) {
    if (!chapterUnlocked(save, c)) break;
    for (let s = 0; s < 4; s++) {
      if (!save.chapters[c][s].completed) return { chapter: c, stage: s };
    }
  }
  return { chapter: CHAPTERS.length - 1, stage: 3 };
}

function completedStages(save: SaveData): number {
  return save.chapters.reduce((sum, chapter) => sum + chapter.filter((stage) => stage.completed).length, 0);
}

function finishedChapters(save: SaveData): number {
  return save.chapters.filter((chapter) => chapter[3]?.completed).length;
}

function portraitMarkup(kind: PortraitKind, label = ''): string {
  const face = `<ellipse cx="24" cy="30" rx="15" ry="13" fill="#ffcf92"/><path d="M20 36q4 4 8 0" fill="none" stroke="#863832" stroke-width="1.6"/><g fill="#342337"><ellipse cx="18" cy="30" rx="1.8" ry="2.6"/><ellipse cx="30" cy="30" rx="1.8" ry="2.6"/></g><path d="M12 34h4m16 0h4" stroke="#f39168" stroke-width="2.5"/>`;
  const drawing = {
    granny: `<path d="M8 16Q1 44 14 46H35Q48 42 40 16Z" fill="#fcecd9"/>${face}<path d="M3 23C2 -3 44 -6 45 23Q31 19 3 23Z" fill="#dc5140" stroke="#722632" stroke-width="2"/><g fill="#ffdda1"><circle cx="14" cy="15" r="4"/><circle cx="29" cy="10" r="3"/><circle cx="36" cy="16" r="2"/></g><g stroke="#763a2e" fill="none" stroke-width="1.5"><circle cx="17" cy="30" r="5"/><circle cx="31" cy="30" r="5"/><path d="M22 30h4"/></g>`,
    hero: `<path d="M9 43Q25 39 39 43L43 50H5Z" fill="#fb5637"/>${face}<path d="M7 25C5 3 44 4 41 25Q25 21 7 25Z" fill="#bb6935" stroke="#552c27" stroke-width="2"/><path d="M23 13Q6 12 10 3Q20 2 23 13Q26 0 41 3Q37 13 23 13" fill="#9bd94c"/><path d="M11 19l4 2 4 -3 5 2 5 -3 5 3" stroke="#ffe175" stroke-width="1.5" fill="none"/>`,
    firefly: `<g fill="#93dfd2" stroke="#ccfff9"><path d="M21 22Q-1 -5 4 18Q6 26 21 22Q-2 28 10 35Z"/><path d="M27 22Q49 -5 44 18Q42 26 27 22Q50 28 38 35Z"/></g><circle cx="24" cy="33" r="12" fill="#ffda4444"/><circle cx="24" cy="33" r="8" fill="#ffe554"/><path d="M21 18Q20 7 14 5M27 18Q28 7 34 5" fill="none" stroke="#ffe385" stroke-width="2"/><circle cx="24" cy="21" r="10" fill="#ffef9f"/><g fill="#282034"><circle cx="20" cy="20" r="1.8"/><circle cx="28" cy="20" r="1.8"/></g><path d="M21 24q3 4 6 0" fill="none" stroke="#5f332d" stroke-width="1.4"/>`,
    beast: `<path d="M15 27L2 5L15 14L24 2L33 14L46 5L33 27Z" fill="#fbc559"/><ellipse cx="24" cy="29" rx="20" ry="16" fill="#a797ea"/><ellipse cx="24" cy="30" rx="15" ry="11" fill="#343057"/><g fill="#ffec70"><path d="M24 9L18 20H24L21 26L31 15H25Z"/><circle cx="17" cy="30" r="3"/><circle cx="31" cy="30" r="3"/></g>`,
    narrator: `<path d="M4 10Q14 5 24 14Q34 5 44 10V39Q34 34 24 42Q14 34 4 39Z" fill="#ffdfa0"/><path d="M24 14V42M10 18l9 2M10 25l9 2M29 20l9 -2M29 27l9 -2" stroke="#a96436" stroke-width="2"/>`,
  };
  return `<svg class="portrait-svg" viewBox="0 0 48 48" role="img" aria-label="${escapeHtml(label || kind)}" stroke-linecap="round"><rect width="48" height="48" fill="#163e3a"/>${drawing[kind]}</svg>`;
}

function presentBanter(save: SaveData, index: number): DialogueLine {
  if (!save.chapters[0][0].completed)
    return {
      speaker: '灯灯',
      portrait: 'firefly',
      text: '溪边那朵铃花，听见铃声就开。你踩上去试试。',
    };
  let key = 'early';
  if (save.eggLogs > 0) key = 'egg';
  else if (chapterUnlocked(save, 4)) key = 'late';
  else if (chapterUnlocked(save, 2)) key = 'mid';
  const list = HUB_BANTERS[key] ?? HUB_BANTERS.early;
  return list[Math.abs(index) % list.length];
}

function settingsFields(save: SaveData): string {
  const s = save.settings;
  return `
    <div class="settings-fields">
      <label class="range-field" for="setting-music">
        <span class="field-head"><span>森林配乐</span><output data-setting-output="music">${Math.round(s.music * 100)}%</output></span>
        <input id="setting-music" data-setting="music" type="range" min="0" max="100" value="${Math.round(s.music * 100)}" aria-label="森林配乐音量">
      </label>
      <label class="range-field" for="setting-sfx">
        <span class="field-head"><span>动作与环境音效</span><output data-setting-output="sfx">${Math.round(s.sfx * 100)}%</output></span>
        <input id="setting-sfx" data-setting="sfx" type="range" min="0" max="100" value="${Math.round(s.sfx * 100)}" aria-label="动作与环境音效音量">
      </label>
      <label class="toggle-field" for="setting-motion">
        <span><strong>减弱动态</strong><small>关闭非必要漂浮、闪烁与画面震动</small></span>
        <input id="setting-motion" data-setting="reducedMotion" type="checkbox" ${s.reducedMotion ? 'checked' : ''}>
        <i aria-hidden="true"></i>
      </label>
      <label class="toggle-field" for="setting-shake">
        <span><strong>屏幕震动</strong><small>命中、落雷与首领攻击时轻微震动</small></span>
        <input id="setting-shake" data-setting="screenShake" type="checkbox" ${s.screenShake ? 'checked' : ''}>
        <i aria-hidden="true"></i>
      </label>
    </div>`;
}

export class ForestUI {
  readonly root: HTMLElement;
  private readonly callbacks: UICallbacks;
  private playEls: Record<string, HTMLElement> = {};
  private lastHudKey = '';

  constructor(root: HTMLElement, callbacks: UICallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    root.addEventListener('click', this.onClick);
    root.addEventListener('input', this.onInput);
    root.addEventListener('change', this.onChange);
  }

  private onClick = (event: Event) => {
    const target = event.target as Element | null;
    const element = target?.closest<HTMLElement>('[data-action]');
    if (!element || element.hasAttribute('disabled')) return;
    const action = element.dataset.action;
    if (!action) return;

    switch (action) {
      case 'title':
        this.callbacks.onTitle();
        break;
      case 'continue':
        this.callbacks.onContinue();
        break;
      case 'new-journey':
        this.callbacks.onNewJourney();
        break;
      case 'daily':
        this.callbacks.onStartDaily();
        break;
      case 'open-chapters':
        this.callbacks.onOpenChapters();
        break;
      case 'open-settings':
        this.callbacks.onOpenSettings();
        break;
      case 'close-modal':
        this.callbacks.onCloseModal();
        break;
      case 'hub-tab':
        if (
          element.dataset.tab === 'upgrades' ||
          element.dataset.tab === 'journey' ||
          element.dataset.tab === 'codex'
        ) {
          this.callbacks.onHubTab(element.dataset.tab);
        }
        break;
      case 'buy-upgrade':
        if (element.dataset.id && element.dataset.id in UPGRADE_BY_ID) {
          this.callbacks.onBuyUpgrade(element.dataset.id as UpgradeId);
        }
        break;
      case 'start-stage': {
        const chapter = Number(element.dataset.chapter);
        const stage = Number(element.dataset.stage);
        if (Number.isInteger(chapter) && Number.isInteger(stage)) this.callbacks.onStartStage(chapter, stage);
        break;
      }
      case 'open-reset':
        this.callbacks.onOpenReset();
        break;
      case 'confirm-reset':
        this.callbacks.onConfirmReset();
        break;
      case 'resume':
        this.callbacks.onResume();
        break;
      case 'pause-restart':
        this.callbacks.onPauseRestart();
        break;
      case 'quit-hub':
      case 'result-hub':
      case 'gameover-hub':
      case 'ending-hub':
        this.callbacks.onQuitToHub();
        break;
      case 'dialogue-next':
        this.callbacks.onDialogueNext();
        break;
      case 'dialogue-skip':
        this.callbacks.onDialogueSkip();
        break;
      case 'result-primary':
        this.callbacks.onResultPrimary();
        break;
      case 'result-retry':
        this.callbacks.onResultRetry();
        break;
      case 'gameover-retry':
        this.callbacks.onGameOverRetry();
        break;
      default:
        break;
    }
  };

  private onInput = (event: Event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'range') return;
    this.applySetting(input);
  };

  private onChange = (event: Event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type === 'range') return;
    this.applySetting(input);
  };

  private applySetting(input: HTMLInputElement) {
    const rawKey = input.dataset.setting;
    if (!rawKey) return;
    const isBoolean = rawKey === 'reducedMotion' || rawKey === 'screenShake';
    const key = rawKey as SettingKey;
    const value = isBoolean ? input.checked : Math.max(0, Math.min(100, Number(input.value))) / 100;
    const output = this.root.querySelector<HTMLOutputElement>(`[data-setting-output="${rawKey}"]`);
    if (output) output.textContent = `${Math.round(Number(input.value))}%`;
    this.callbacks.onSettingChange(key, value);
  }

  setReducedMotion(value: boolean): void {
    this.root.classList.toggle('reduced-motion', value);
  }

  getCanvasHost(): HTMLElement | null {
    return this.root.querySelector<HTMLElement>('[data-canvas-host]');
  }

  private mountPoint(): string {
    return '<div class="canvas-host" data-canvas-host></div>';
  }

  showTitle(hasProgress: boolean, dailyCompleted: boolean): void {
    this.playEls = {};
    this.lastHudKey = '';
    this.root.innerHTML = `
      <section class="title-screen" aria-label="森林保卫战标题页">
        <div class="title-stage">
          <div class="title-canvas canvas-frame">
            ${this.mountPoint()}
            <div class="canvas-vignette" aria-hidden="true"></div>
          </div>
          <div class="title-poster">
            <div class="logo-wrap">
              <h1 class="game-logo"><span>森林</span><span class="logo-accent">保卫战</span></h1>
            </div>
            <nav class="title-menu" aria-label="主菜单">
              <button type="button" class="menu-btn menu-btn--primary" data-action="${hasProgress ? 'continue' : 'new-journey'}">${hasProgress ? '继续游戏' : '开始新旅程'}</button>
              <button type="button" class="menu-btn" data-action="open-chapters">章节选择</button>
              <button type="button" class="menu-btn" data-action="daily">每日天气挑战${dailyCompleted ? ' ✓' : ''}</button>
              <button type="button" class="menu-btn" data-action="open-settings">设置</button>
              ${hasProgress ? '<button type="button" class="menu-btn" data-action="open-reset">重新开始</button>' : ''}
            </nav>
          </div>
          <div class="title-controls-note">
            <span><kbd>A D</kbd> 移动</span><span><kbd>E</kbd> 采伐</span>
            <span><kbd>Space</kbd> 跳跃</span>
            <span><kbd>J</kbd> 挥剑</span>
            <span><kbd>K</kbd> 闪避</span>
            <span><kbd>Q</kbd> 天气铃</span>
          </div>
          <div class="overlay-root" id="overlay-root"></div>
        </div>
      </section>`;
  }

  showHub(save: SaveData, tab: HubTab, banterIndex: number): void {
    this.playEls = {};
    this.lastHudKey = '';
    const banter = presentBanter(save, banterIndex);
    const rec = recommendedStage(save);
    const recChapter = CHAPTERS[rec.chapter];

    this.root.innerHTML = `
      <section class="hub-screen" aria-label="蘑菇屋基地">
        <header class="hub-header">
          <div class="hub-brand">

            <div><h1>栗芽的蘑菇屋</h1></div>
          </div>
          <div class="resource-bar" aria-label="资源">${saveResources(save)}</div>
          <div class="hub-header-actions">
            <button type="button" class="icon-btn" data-action="open-settings" aria-label="设置" title="设置">${glyphIcon('settings')}</button>
            <button type="button" class="icon-btn" data-action="title" title="返回标题" aria-label="返回标题">⌂</button>
            <button type="button" class="icon-btn icon-btn--danger" data-action="open-reset" aria-label="重置存档" title="重置存档">${glyphIcon('reset')}</button>
          </div>
        </header>
        <div class="hub-canvas canvas-frame">${this.mountPoint()}</div>
        <div class="hub-layout">
          <div class="hub-stage-column">
            <div class="hub-banter paper-strip">
              <div class="portrait portrait--${banter.portrait}">${portraitMarkup(banter.portrait, banter.speaker)}</div>
              <div class="banter-copy">
                <span class="micro-label">${escapeHtml(banter.speaker)}</span>
                <p>“${escapeHtml(banter.text)}”</p>
              </div>
              <button type="button" class="btn btn--amber btn--small" data-action="start-stage" data-chapter="${rec.chapter}" data-stage="${rec.stage}">
                <span>外出冒险</span><b>${recChapter.stageNames[rec.stage]} →</b>
              </button>
            </div>
          </div>
          <aside class="hub-panel paper-panel" aria-label="基地功能面板">
            <div class="hub-tabs" role="tablist" aria-label="基地菜单">
              ${this.hubTabButton('upgrades', '⌂', '修缮小屋', tab)}
              ${this.hubTabButton('journey', '◇', '冒险地图', tab)}
              ${this.hubTabButton('codex', '✦', '森林图鉴', tab)}
            </div>
            <div class="hub-panel-body" id="hub-panel-body">${this.hubPanelBody(save, tab)}</div>
          </aside>
        </div>
        <div class="overlay-root" id="overlay-root"></div>
      </section>`;
  }

  private hubTabButton(tab: HubTab, icon: string, label: string, current: HubTab): string {
    const selected = tab === current;
    return `<button type="button" role="tab" aria-selected="${selected}" class="hub-tab${selected ? ' is-active' : ''}" data-action="hub-tab" data-tab="${tab}"><span>${icon}</span>${label}</button>`;
  }

  updateHub(save: SaveData, tab: HubTab, banterIndex: number): void {
    const body = this.root.querySelector<HTMLElement>('#hub-panel-body');
    if (body) {
      const switched = !this.root.querySelector(`.hub-tab.is-active[data-tab="${tab}"]`);
      body.innerHTML = this.hubPanelBody(save, tab);
      if (switched) body.scrollTop = 0;
    }
    this.root.querySelectorAll<HTMLElement>('.hub-tab').forEach((button) => {
      const active = button.dataset.tab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    const banter = presentBanter(save, banterIndex);
    const portrait = this.root.querySelector<HTMLElement>('.hub-banter .portrait');
    if (portrait) {
      portrait.className = `portrait portrait--${banter.portrait}`;
      portrait.innerHTML = portraitMarkup(banter.portrait, banter.speaker);
    }
    const speaker = this.root.querySelector<HTMLElement>('.banter-copy .micro-label');
    if (speaker) speaker.textContent = `${banter.speaker}`;
    const copy = this.root.querySelector<HTMLElement>('.banter-copy p');
    if (copy) copy.textContent = `“${banter.text}”`;
    const headerResources = this.root.querySelector<HTMLElement>('.resource-bar');
    if (headerResources) headerResources.innerHTML = saveResources(save);
  }

  private hubPanelBody(save: SaveData, tab: HubTab): string {
    if (tab === 'journey') return this.journeyPanel(save);
    if (tab === 'codex') return this.codexPanel();
    return this.upgradesPanel(save);
  }

  private upgradesPanel(save: SaveData): string {
    const roofNote =
      save.logs >= 2 ? '木头够了，先把屋顶那个洞补上吧。' : '屋顶还漏雨。去溪边带两根原木回来。';
    const cards = UPGRADES.map((def) => {
      const level = save.upgrades[def.id];
      const maxed = level >= def.maxLevel;
      const cost = maxed ? null : def.costs[level];
      const canBuy = cost ? save.logs >= cost.logs && save.ringLogs >= cost.ringLogs : false;
      const pips = Array.from(
        { length: def.maxLevel },
        (_, i) => `<i class="${i < level ? 'is-on' : ''}"></i>`,
      ).join('');
      const costHtml = cost
        ? `<div class="upgrade-costs">
            <span class="cost-chip${save.logs < cost.logs ? ' is-missing' : ''}"><b>${glyphIcon('logs')}</b>${cost.logs} 原木</span>
            ${cost.ringLogs > 0 ? `<span class="cost-chip cost-chip--ring${save.ringLogs < cost.ringLogs ? ' is-missing' : ''}"><b>${glyphIcon('ringLogs')}</b>${cost.ringLogs} 年轮木</span>` : ''}
          </div>`
        : '<span class="maxed-tag">修好了</span>';
      return `<article class="upgrade-card${maxed ? ' is-maxed' : ''}">
        <div class="upgrade-head">
          <span class="upgrade-glyph" aria-hidden="true">${upgradeIcons[def.id]}</span>
          <div class="upgrade-title"><h3>${def.name}</h3><strong class="effect-label">${def.effectLabel(level)}${
            maxed
              ? ''
              : ` → ${def
                  .effectLabel(level + 1)
                  .split(' ')
                  .pop()}`
          }</strong></div>
          <div class="level-pips" aria-label="已修缮 ${level} 次，共 ${def.maxLevel} 次">${pips}</div>
        </div>
        <div class="upgrade-foot">
          <div>
            ${costHtml}
          </div>
          <button type="button" class="btn btn--amber btn--buy" data-action="buy-upgrade" data-id="${def.id}" ${!canBuy ? 'disabled' : ''}>
            ${maxed ? '完成' : canBuy ? '修缮' : '材料不足'}
          </button>
        </div>
      </article>`;
    }).join('');
    return `
      <div class="panel-heading">
        <h2>婆婆的修理单</h2>
        <p>${save.upgrades.roof === 0 ? roofNote : '补过的地方画一片叶子。三片就修好了。'}</p>
      </div>
      <div class="upgrade-list">${cards}</div>
`;
  }

  private journeyPanel(save: SaveData): string {
    const rec = recommendedStage(save);
    const recDef = CHAPTERS[rec.chapter];
    const chapters = CHAPTERS.map((chapter) => {
      const unlocked = chapterUnlocked(save, chapter.id);
      const records = save.chapters[chapter.id];
      const done = records.filter((r) => r.completed).length;
      const stageButtons = chapter.stageNames
        .map((name, stage) => {
          const rec = records[stage];
          const available = unlocked && stageUnlocked(save, chapter.id, stage);
          const isBoss = stage === 3;
          return `<button type="button" class="stage-ticket${rec.completed ? ' is-complete' : ''}${isBoss ? ' is-boss' : ''}" data-action="start-stage" data-chapter="${chapter.id}" data-stage="${stage}" ${!available ? 'disabled' : ''} aria-label="${chapter.name} ${name}${available ? '' : ' 未解锁'}">
          <span class="stage-index">${isBoss ? '首领' : `0${stage + 1}`}</span>
          <span class="stage-copy"><strong>${name}</strong><small>${available ? (rec.completed ? `${formatTime(rec.bestTime)} · ${rec.bestScore} 分` : '可挑战') : '完成上一关解锁'}</small></span>
          <span class="stage-mark">${rec.completed ? '✓' : available ? '→' : '▣'}</span>
        </button>`;
        })
        .join('');
      return `<section class="chapter-card${unlocked ? '' : ' is-locked'}" style="--chapter-accent:${chapter.accent};--chapter-soft:${chapter.accentSoft}">
        <div class="chapter-head">
          <div><span class="chapter-act">${chapter.act} · ${chapter.place}</span><h3>${chapter.name}</h3></div>
          <div class="chapter-state">${unlocked ? `<span>${done}/4</span>${starsMarkup(records[3].stars)}` : `<span>未解锁</span><small>击败上一章的守护兽</small>`}</div>
        </div>
        <p class="chapter-desc">${chapter.description}</p>
        <div class="stage-list">${stageButtons}</div>
      </section>`;
    }).join('');
    return `
      <div class="panel-heading panel-heading--journey">

        <h2>${recDef.act} · ${recDef.name}　<small>${completedStages(save)} / ${CHAPTERS.length * 4}</small></h2>
        <p>${recDef.tagline}。点亮三座图腾，就能见到这一带的守护兽。</p>
        <div class="journey-actions">
          <button type="button" class="btn btn--amber" data-action="start-stage" data-chapter="${rec.chapter}" data-stage="${rec.stage}" ${!stageUnlocked(save, rec.chapter, rec.stage) ? 'disabled' : ''}>继续：${recDef.stageNames[rec.stage]} →</button>
          <button type="button" class="btn btn--ghost" data-action="daily">✦ 今日天气挑战</button>
        </div>
      </div>
      <div class="chapter-list">${chapters}</div>`;
  }

  private codexPanel(): string {
    const weather = (
      ['sunny', 'rain', 'wind', 'thunder', 'snow', 'thunderstorm', 'blizzard'] as WeatherType[]
    )
      .map((key) => {
        const w = WEATHER_INFO[key];
        return `<article class="codex-row codex-weather" style="--codex-accent:${w.color}">
          <span class="codex-glyph">${weatherIcons[key]}</span>
          <div><span class="codex-title"><strong>${w.label}</strong><small>${w.skillName}</small></span><p>${w.mechanic}</p><em>${w.skillName} · ${w.skillDesc}</em></div>
        </article>`;
      })
      .join('');
    const enemies = ENEMY_ORDER.map((key) => {
      const e = ENEMY_INFO[key];
      return `<article class="codex-row" style="--codex-accent:${e.color}">
        <span class="codex-glyph">${e.glyph}</span>
        <div><span class="codex-title"><strong>${e.name}</strong><small>弱点：${e.weakness}</small></span><p>${e.weatherHabit}</p><em>${e.tip}</em></div>
      </article>`;
    }).join('');
    return `
      <div class="panel-heading">
        <h2>天气铃的七种声音</h2>
        <p>切换前总有 3 秒预警。看懂预告，再决定是躲开、引雷、借风，还是等晴天反击。</p>
      </div>
      <h3 class="codex-section-title">七种天气</h3>
      <div class="codex-list">${weather}</div>
      <h3 class="codex-section-title">六类怪兽</h3>
      <div class="codex-list">${enemies}</div>`;
  }

  showGame(ctx: GameContext, hud: PlayHudState): void {
    this.playEls = {};
    this.lastHudKey = '';
    const chapter = CHAPTERS[ctx.chapter];
    const mission = ctx.daily
      ? '每日天气挑战 · 一路轮换七种天气'
      : ctx.isBoss
        ? `击败 ${chapter.bossName} · 观察前摇与天气弱点`
        : '抵达微光图腾 · 沿途采集原木与天气结晶';
    this.root.innerHTML = `
      <section class="game-screen is-playing" aria-label="关卡游玩界面">
        <div class="mobile-objective"><span>${ctx.daily ? '每日挑战' : chapter.act}</span><strong>${escapeHtml(chapter.stageNames[ctx.stage] ?? chapter.bossName)}</strong><small>${mission}</small></div>
        <div class="game-rig">
          <div class="game-stage canvas-frame">
            ${this.mountPoint()}
            <div class="hud-layer" data-play-hud>
              <div class="hud-top">
                <div class="hud-vitals">
                  <div class="hud-hearts" data-hud="hearts" aria-label="生命"></div>
                  <div class="hud-energy" data-hud="energy" aria-label="天气能量"></div>
                </div>
                <div class="hud-title"><span class="hud-act" data-hud="act"></span><strong data-hud="title"></strong><small data-hud="objective"></small><span class="route-track" aria-hidden="true"><i data-hud="route"></i></span></div>
                <div class="hud-loot">
                  <span title="普通原木"><b>${glyphIcon('logs')}</b><i data-hud="logs">0</i></span>
                  <span title="年轮木"><b>${glyphIcon('ringLogs')}</b><i data-hud="ringLogs">0</i></span>
                  <span title="彩蛋木"><b>${glyphIcon('eggLogs')}</b><i data-hud="eggLogs">0</i></span>
                  <span title="天气结晶"><b>${glyphIcon('crystals')}</b><i data-hud="crystals">0</i></span>
                </div>
              </div>
              <div class="hud-weather" data-hud="weatherBox">
                <span class="weather-glyph" data-hud="weatherGlyph"></span>
                <div><strong data-hud="weatherLabel"></strong><small data-hud="weatherNext"></small></div>
                <span class="weather-clock" data-hud="weatherTime"></span>
              </div>
              <div class="weather-warning" data-hud="warning" hidden><span aria-hidden="true">ϟ</span><b data-hud="warningText"></b></div>
              <div class="boss-hud" data-hud="bossBox" hidden>
                <div class="boss-meta"><span data-hud="bossName"></span><small data-hud="bossPhase"></small></div>
                <div class="boss-track"><i data-hud="bossFill"></i></div>
                <small class="boss-tip" data-hud="bossTip"></small>
              </div>
              <div class="hud-toast" data-hud="toast" role="status" aria-live="polite"></div>
              <div class="hud-bottom">
                <div class="mechanic-chip"><span class="micro-label" data-hud="weatherShort"></span><p data-hud="mechanic"></p></div>
                <div class="interact-chip" data-hud="interact" hidden><kbd data-hud="actionKey">E</kbd><span data-hud="interactText"></span></div>
                <div class="skill-chip" data-hud="skill">
                  <span class="skill-key">Q</span>
                  <div><span class="micro-label">天气铃 · 1 格能量</span><strong data-hud="skillName"></strong><small data-hud="skillDesc"></small></div>
                  <span class="skill-state" data-hud="skillState">就绪</span>
                </div>
              </div>
            </div>
          </div>
          <div class="touch-controls" aria-label="触屏操作">
            <div class="touch-cluster touch-cluster--move">
              <button type="button" class="touch-key touch-key--dir" data-virtual-action="left" aria-label="向左"><span>◀</span><small>移动</small></button>
              <button type="button" class="touch-key touch-key--dir" data-virtual-action="right" aria-label="向右"><span>▶</span><small>移动</small></button>
            </div>
            <div class="touch-cluster touch-cluster--actions">
              <button type="button" class="touch-key touch-key--small" data-virtual-action="interact" aria-label="交互"><span>E</span><small>交互</small></button>
              <button type="button" class="touch-key touch-key--small" data-virtual-action="dodge" aria-label="闪避"><span>K</span><small>闪避</small></button>
              <button type="button" class="touch-key touch-key--small" data-virtual-action="attack" aria-label="攻击"><span>J</span><small>攻击</small></button>
              <button type="button" class="touch-key touch-key--skill" data-virtual-action="skill" aria-label="天气铃"><span>Q</span><small>天气铃</small></button>
              <button type="button" class="touch-key touch-key--jump" data-virtual-action="jump" aria-label="跳跃"><span>▲</span><small>跳跃</small></button>
            </div>
          </div>
          <div class="mobile-hud-note"><span data-mobile-weather></span><span data-mobile-mechanic></span></div>
        </div>
        <div class="pause-corner"><button type="button" class="pause-btn" data-action="resume" data-pause-button aria-label="暂停游戏"><span>Ⅱ</span><small>暂停</small></button></div>
        <div class="overlay-root" id="overlay-root"></div>
      </section>`;
    this.bindPlayElements();
    this.updatePlayProxy();
  }

  private bindPlayElements(): void {
    this.playEls = {};
    this.root.querySelectorAll<HTMLElement>('[data-hud]').forEach((el) => {
      const key = el.dataset.hud;
      if (key) this.playEls[key] = el;
    });
    const noteWeather = this.root.querySelector<HTMLElement>('[data-mobile-weather]');
    if (noteWeather) this.playEls.mobileWeather = noteWeather;
    const noteMechanic = this.root.querySelector<HTMLElement>('[data-mobile-mechanic]');
    if (noteMechanic) this.playEls.mobileMechanic = noteMechanic;
  }

  // Called immediately after showGame until the first real snapshot arrives.
  private updatePlayProxy(): void {
    const hearts = this.playEls.hearts;
    if (hearts && !hearts.textContent)
      hearts.innerHTML =
        '<span class="heart is-on">♥</span><span class="heart is-on">♥</span><span class="heart is-on">♥</span><span class="heart is-on">♥</span>';
  }

  updatePlay(snapshot: Snapshot, hud: PlayHudState): void {
    if (!this.playEls.hearts) this.bindPlayElements();
    const chapter = CHAPTERS[hud.chapter] ?? CHAPTERS[0];
    const weather = WEATHER_INFO[snapshot.weather];
    const next = WEATHER_INFO[snapshot.nextWeather];
    const isBossAlive = hud.isBoss && snapshot.bossMaxHp > 0 && snapshot.bossHp > 0;
    const stump = hud.nearbyStump;
    const first = !hud.daily && hud.chapter === 0 && hud.stage === 0;
    const tutorial =
      first && snapshot.x < 48
        ? '向右走，靠近树桩'
        : first && ((snapshot.x > 320 && snapshot.x < 371) || (snapshot.x > 884 && snapshot.x < 934))
          ? '按住跳跃，越过溪流'
          : '';
    const key = stump
      ? 'E'
      : snapshot.atFlower
        ? 'Q'
        : tutorial
          ? snapshot.x < 48
            ? '→'
            : this.root.querySelector('.touch-enabled')
              ? '▲'
              : '空格'
          : '◆';
    const interactText = stump
      ? '砍树桩 · +2 原木'
      : snapshot.atFlower
        ? snapshot.energy < 1
          ? '等待回能，或拾取蓝色结晶'
          : '摇响天气铃，唤醒花台'
        : (hud.nearbySign ?? tutorial);
    const progress = Math.floor(100 * Math.min(1, snapshot.x / snapshot.goalX));
    const toast = hud.toast ?? '';
    const hudKey = [
      snapshot.hp,
      snapshot.maxHp,
      Math.floor(snapshot.energy * 10),
      snapshot.maxEnergy,
      snapshot.logs,
      snapshot.ringLogs,
      snapshot.eggLogs,
      snapshot.crystals,
      snapshot.weather,
      Math.ceil(snapshot.weatherTime),
      snapshot.warning,
      Math.ceil(snapshot.skillCooldown * 10),
      snapshot.bossHp,
      snapshot.bossPhase,
      Math.ceil(snapshot.bossOverload * 10),
      key,
      interactText,
      progress,
      snapshot.nextWeather,
      toast,
    ].join('|');
    if (hudKey === this.lastHudKey) return;
    this.lastHudKey = hudKey;

    const setText = (key: string, value: string) => {
      const el = this.playEls[key];
      if (el && el.textContent !== value) el.textContent = value;
    };
    setText('actionKey', key);
    this.playEls.route?.style.setProperty('width', `${progress}%`);
    this.playEls.title.parentElement!.hidden = hud.isBoss;

    this.playEls.hearts.innerHTML = Array.from(
      { length: Math.max(snapshot.maxHp, snapshot.hp) },
      (_, i) =>
        `<span class="heart${i < snapshot.hp ? ' is-on' : ''}">${i < snapshot.hp ? '♥' : '♡'}</span>`,
    ).join('');
    const fullPips = Math.floor(snapshot.energy);
    this.playEls.energy.innerHTML = Array.from(
      { length: snapshot.maxEnergy },
      (_, i) =>
        `<span style="--fill:${Math.max(0, Math.min(100, (snapshot.energy - i) * 100))}%" class="energy-pip${i < fullPips ? ' is-on' : ''}"></span>`,
    ).join('');
    this.playEls.energy.setAttribute(
      'aria-label',
      `天气能量 ${Math.min(fullPips, snapshot.maxEnergy)} / ${snapshot.maxEnergy}`,
    );

    setText('act', hud.daily ? '今日' : `${chapter.act} · ${chapter.place}`);
    setText('title', hud.daily ? '每日天气挑战' : (chapter.stageNames[hud.stage] ?? chapter.bossName));
    setText(
      'objective',
      hud.daily
        ? '穿过轮换天气，抵达终点'
        : hud.isBoss
          ? `目标：击败 ${chapter.bossName}`
          : '目标：点亮终点图腾',
    );
    setText('logs', String(snapshot.logs));
    setText('ringLogs', String(snapshot.ringLogs));
    setText('eggLogs', String(snapshot.eggLogs));
    setText('crystals', String(snapshot.crystals));

    const weatherBox = this.playEls.weatherBox;
    weatherBox?.style.setProperty('--weather-color', weather.color);
    weatherBox?.style.setProperty('--weather-soft', weather.tint);
    const symbol = this.playEls.weatherGlyph;
    if (symbol.dataset.weather !== snapshot.weather) {
      symbol.dataset.weather = snapshot.weather;
      symbol.innerHTML = weatherIcons[snapshot.weather];
    }
    setText('weatherLabel', weather.label);
    setText('weatherNext', snapshot.nextWeather === snapshot.weather ? '天气稳定' : `即将转为${next.label}`);
    setText(
      'weatherTime',
      snapshot.nextWeather === snapshot.weather ? '' : `${Math.max(0, Math.ceil(snapshot.weatherTime))}s`,
    );
    setText('weatherShort', `${weather.short} · 天气机制`);
    setText('mechanic', weather.mechanic);
    setText('skillName', weather.skillName);
    this.playEls.skill.title = weather.skillDesc;
    setText('skillDesc', weather.skillDesc);
    setText(
      'skillState',
      snapshot.skillCooldown > 0
        ? `${snapshot.skillCooldown.toFixed(1)}s`
        : snapshot.energy >= 1
          ? '就绪'
          : '能量不足',
    );
    this.playEls.skill?.classList.toggle('is-cooling', snapshot.skillCooldown > 0);
    this.playEls.skill?.classList.toggle('is-empty', snapshot.energy < 1 && snapshot.skillCooldown <= 0);
    if (this.playEls.mobileWeather)
      this.playEls.mobileWeather.textContent = `${weather.glyph} ${weather.label} · ${Math.max(0, Math.ceil(snapshot.weatherTime))}s`;
    if (this.playEls.mobileMechanic) this.playEls.mobileMechanic.textContent = weather.mechanic;

    const warning = this.playEls.warning;
    if (warning) {
      warning.hidden = !snapshot.warning;
      warning.style.setProperty('--weather-color', next.color);
    }
    if (snapshot.warning)
      setText('warningText', `${Math.max(1, Math.ceil(snapshot.weatherTime))} 秒后转${next.label}`);

    const bossBox = this.playEls.bossBox;
    if (bossBox) bossBox.hidden = !isBossAlive;
    if (isBossAlive) {
      setText('bossName', chapter.bossName);
      setText(
        'bossPhase',
        snapshot.bossOverload > 0
          ? '引雷过载 · 虚弱'
          : `阶段 ${Math.max(1, Math.min(3, snapshot.bossPhase + 1))} / 3`,
      );
      const pct = Math.max(0, Math.min(100, (snapshot.bossHp / snapshot.bossMaxHp) * 100));
      const fill = this.playEls.bossFill;
      if (fill) fill.style.width = `${pct}%`;
      setText(
        'bossTip',
        snapshot.bossOverload > 0
          ? '追击窗口！趁它跪地过载集中攻击'
          : `${chapter.bossTitle} · ${chapter.hint}`,
      );
    }

    const interact = this.playEls.interact;
    if (interact) interact.hidden = !interactText;
    this.playEls.skill?.classList.toggle('is-needed', snapshot.atFlower);
    setText('interactText', interactText);

    const toastEl = this.playEls.toast;
    if (toastEl) {
      toastEl.hidden = Boolean(interactText && !hud.isBoss);
      toastEl.textContent = toast;
      toastEl.classList.toggle('is-visible', Boolean(toast));
    }
  }

  showResult(view: ResultView, save: SaveData): void {
    this.playEls = {};
    this.lastHudKey = '';
    const chapter = CHAPTERS[view.chapter] ?? CHAPTERS[0];
    const reward = view.reward;
    const record = view.daily ? null : save.chapters[view.chapter][view.stage];
    const best = view.daily ? save.daily.bestScore : (record?.bestScore ?? reward.score);
    const starHint =
      reward.stars === 3
        ? '三星通关'
        : reward.damageTaken > 1
          ? '少受伤可再得一星'
          : view.isBoss
            ? '收齐两颗结晶可再得一星'
            : '收集两根年轮木可再得一星';
    const awarded = view.daily
      ? { logs: view.dailyBonus ? 6 : 0, ringLogs: view.dailyBonus ? 1 : 0, eggLogs: 0, crystals: 0 }
      : reward;
    const rewardItems = [
      ['logs', '原木', awarded.logs],
      ['ringLogs', '年轮木', awarded.ringLogs],
      ['eggLogs', '彩蛋木', awarded.eggLogs],
      ['crystals', '天气结晶', awarded.crystals],
    ]
      .map(
        ([kind, label, count]) =>
          `<div class="reward-item reward-item--${kind}"><span>${glyphIcon(String(kind))}</span><strong>+${count}</strong><small>${label}</small></div>`,
      )
      .join('');
    this.root.innerHTML = `
      <section class="game-screen is-result" aria-label="关卡结算">
        <div class="result-stage">
          <div class="result-canvas canvas-frame">
            ${this.mountPoint()}
            <div class="result-veil" aria-hidden="true"></div>
          </div>
          <article class="result-card paper-panel">

            <div class="result-heading">
              <div><p class="micro-label">${view.daily ? '每日天气挑战' : `${chapter.act} · ${chapter.place}`}</p><h1>${escapeHtml(view.title)}</h1><p>${view.daily ? (view.dailyBonus ? '今日首通奖励已入库。' : '今日奖励已领取，本次只更新最佳成绩。') : view.isBoss ? `${chapter.bossName}身上的黑雾散开了。` : '图腾亮了。木头已经送回蘑菇屋。'}</p></div>
              <div class="result-rating">${starsMarkup(reward.stars)}<small>${starHint}</small></div>
            </div>
            <div class="rewards-row">${rewardItems}</div>
            <div class="result-stats">
              <div><span>用时</span><strong>${formatTime(reward.time)}</strong></div>
              <div><span>击败怪兽</span><strong>${reward.defeated}</strong></div>
              <div><span>受伤次数</span><strong>${reward.damageTaken}</strong></div>
              <div><span>本局得分</span><strong>${reward.score}</strong></div>
              <div><span>${view.newBest ? '新纪录' : '历史最佳'}</span><strong>${best}</strong></div>
            </div>
            <div class="result-actions">
              <button type="button" class="btn btn--amber btn--large" data-action="result-primary"><span>${view.primaryLabel}</span><b>→</b></button>
              <button type="button" class="btn btn--ghost" data-action="result-retry">再试一次</button>
              <button type="button" class="btn btn--ghost" ${view.primaryLabel === '回到蘑菇屋' ? 'hidden' : ''} data-action="result-hub">返回蘑菇屋</button>
            </div>
          </article>
        </div>
        <div class="overlay-root" id="overlay-root"></div>
      </section>`;
  }

  showGameOver(view: GameOverView): void {
    this.playEls = {};
    this.root.innerHTML = `
      <section class="game-screen is-result is-gameover" aria-label="关卡失败">
        <div class="result-stage">
          <div class="result-canvas canvas-frame">
            ${this.mountPoint()}
            <div class="result-veil result-veil--warm" aria-hidden="true"></div>
          </div>
          <article class="result-card result-card--fail paper-panel">

            <div class="result-heading">
              <div><p class="micro-label">${CHAPTERS[view.chapter].act} · ${escapeHtml(view.title)}</p><h1>先歇一会儿</h1><p>${escapeHtml(view.reason)}。</p></div>
              <div class="fail-portrait">${portraitMarkup('firefly', '灯灯')}</div>
            </div>
            <div class="fail-tip"><span>苔帽婆婆的纸条</span><p>${escapeHtml(view.hint)}</p></div>
            <div class="result-actions result-actions--center">
              <button type="button" class="btn btn--amber btn--large" data-action="gameover-retry"><span>再试一次</span><b>→</b></button>
              <button type="button" class="btn btn--ghost" data-action="gameover-hub">返回蘑菇屋</button>
            </div>
          </article>
        </div>
        <div class="overlay-root" id="overlay-root"></div>
      </section>`;
  }

  showEnding(save: SaveData): void {
    const upgrades = Object.values(save.upgrades).reduce((sum, level) => sum + level, 0);
    const allChapters = finishedChapters(save);
    this.root.innerHTML = `
      <section class="ending-screen" aria-label="结尾">
        <div class="ending-canvas canvas-frame">
          ${this.mountPoint()}
          <div class="canvas-vignette" aria-hidden="true"></div>
        </div>
        <article class="ending-card paper-panel">

          <div class="ending-emblem" aria-hidden="true"><span>☀</span><i>ϟ</i><span>❄</span></div>
          <h1>第一声春雷</h1>
          <p class="ending-lead">钟塔响过三声。栗芽推开窗，溪边的铃花全开了。</p>
          <div class="ending-weather-row">${(['sunny', 'rain', 'wind', 'thunder', 'snow', 'thunderstorm', 'blizzard'] as WeatherType[]).map((w) => `<span style="--ending-weather:${WEATHER_INFO[w].color}">${weatherIcons[w]}<small>${WEATHER_INFO[w].short}</small></span>`).join('')}</div>
          <div class="ending-stats">
            <div><span>点亮章节</span><strong>${allChapters} / 5</strong></div>
            <div><span>蘑菇屋修缮</span><strong>${upgrades} / 15</strong></div>
            <div><span>收集原木</span><strong>${save.logs}</strong></div>
            <div><span>守护旅程</span><strong>${formatLongTime(save.playSeconds)}</strong></div>
          </div>
          <p class="ending-quote">“我数过了，连桥底下那朵也开了。”　灯灯</p>
          <button type="button" class="btn btn--amber btn--large" data-action="ending-hub"><span>回到蘑菇屋</span><b>→</b></button>
        </article>
        <div class="overlay-root" id="overlay-root"></div>
      </section>`;
  }

  showOverlay(view: OverlayView): void {
    const root = this.root.querySelector<HTMLElement>('#overlay-root');
    if (!root) return;
    if (!view) {
      root.innerHTML = '';
      root.classList.remove('has-overlay');
      return;
    }
    root.classList.add('has-overlay');
    if (view.type === 'dialogue') {
      root.innerHTML = this.dialogueOverlay(view.dialogue);
    } else if (view.type === 'pause') {
      root.innerHTML = this.pauseOverlay(view.save);
    } else if (view.type === 'settings') {
      root.innerHTML = this.settingsOverlay(view.save);
    } else if (view.type === 'chapters') {
      root.innerHTML = this.chaptersOverlay(view.save);
    } else {
      root.innerHTML = this.confirmResetOverlay();
    }
  }

  private dialogueOverlay(dialogue: DialogueView): string {
    const line = dialogue.lines[dialogue.index];
    if (!line) return '';
    const progress = dialogue.lines
      .map((_, i) => `<i class="${i <= dialogue.index ? 'is-on' : ''}"></i>`)
      .join('');
    return `<div class="overlay-backdrop overlay-backdrop--dialogue" role="dialog" aria-modal="true" aria-label="森林剧情对话">
      <article class="dialogue-box paper-panel">
        <div class="dialogue-portrait portrait portrait--${line.portrait}">${portraitMarkup(line.portrait, line.speaker)}</div>
        <div class="dialogue-body">
          <div class="dialogue-meta"><span class="speaker-tag">${escapeHtml(line.speaker)}</span><span class="dialogue-progress">${progress}<b>${dialogue.index + 1} / ${dialogue.lines.length}</b></span></div>
          <p class="dialogue-text">${escapeHtml(line.text)}</p>
          <div class="dialogue-actions">
            <button type="button" class="text-btn" data-action="dialogue-skip">跳过剧情 <kbd>Esc</kbd></button>
            <button type="button" class="btn btn--amber" data-action="dialogue-next"><span>${dialogue.index === dialogue.lines.length - 1 ? '收好这段话' : '下一句'}</span><kbd>Enter</kbd></button>
          </div>
        </div>
      </article>
    </div>`;
  }

  private pauseOverlay(save: SaveData): string {
    return `<div class="overlay-backdrop" role="dialog" aria-modal="true" aria-label="游戏暂停">
      <article class="pause-panel paper-panel">
        <div class="pause-heading">
          <div><h2>暂停</h2><p>继续会回到当前位置。退出本关会放弃这次采集。</p></div>
          <button type="button" class="modal-close" data-action="resume" aria-label="继续游戏">×</button>
        </div>
        <div class="pause-grid">
          <div class="pause-actions">
            <button type="button" class="btn btn--amber btn--large" data-action="resume"><span>继续冒险</span><b>▶</b></button>
            <button type="button" class="btn btn--ghost" data-action="pause-restart">重新开始本关</button>
            <button type="button" class="btn btn--ghost" data-action="quit-hub">退出本关，返回蘑菇屋</button>
            <div class="control-card">
              <span class="micro-label">操作速查</span>
              <div><kbd>A D</kbd><span>移动</span></div>
              <div><kbd>Space</kbd><span>跳跃</span></div>
              <div><kbd>J</kbd><span>攻击</span></div>
              <div><kbd>K</kbd><span>闪避</span></div>
              <div><kbd>E</kbd><span>交互 / 砍树桩</span></div>
              <div><kbd>Q</kbd><span>天气铃技能</span></div>
            </div>
          </div>
          <div class="pause-settings">
            <div class="section-rule"><span>声音与画面</span><i></i></div>
            ${settingsFields(save)}
            <p class="settings-note">设置会立即生效并写入存档。减弱动态也会关闭非必要的场景动画与屏幕震动。</p>
          </div>
        </div>
      </article>
    </div>`;
  }

  private settingsOverlay(save: SaveData): string {
    return `<div class="overlay-backdrop" role="dialog" aria-modal="true" aria-label="设置">
      <article class="settings-panel paper-panel">
        <div class="pause-heading">
          <div><h2>声音与画面</h2><p>音乐与环境音会在第一次点击或按键后开始播放。</p></div>
          <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭设置">×</button>
        </div>
        ${settingsFields(save)}
        <p class="settings-note">全部设置即时保存。键盘、手柄与触屏均可操作；暂停键为 Esc / P。</p>
        <button type="button" class="btn btn--amber btn--large" data-action="close-modal"><span>保存并返回</span><b>✓</b></button>
      </article>
    </div>`;
  }

  private chaptersOverlay(save: SaveData): string {
    const cards = CHAPTERS.map((chapter) => {
      const unlocked = chapterUnlocked(save, chapter.id);
      const stages = chapter.stageNames
        .map((name, stage) => {
          const available = unlocked && stageUnlocked(save, chapter.id, stage);
          const rec = save.chapters[chapter.id][stage];
          const isBoss = stage === 3;
          return `<button type="button" class="chapter-select-stage${isBoss ? ' is-boss' : ''}" data-action="start-stage" data-chapter="${chapter.id}" data-stage="${stage}" ${!available ? 'disabled' : ''}>
          <span>${isBoss ? '首领' : `0${stage + 1}`}</span><strong>${name}</strong><small>${available ? (rec.completed ? `最佳 ${rec.bestScore} 分` : '出发') : '未解锁'}</small>
        </button>`;
        })
        .join('');
      return `<article class="chapter-select-card${unlocked ? '' : ' is-locked'}" style="--chapter-accent:${chapter.accent};--chapter-soft:${chapter.accentSoft}">
        <div class="chapter-select-number">0${chapter.id + 1}</div>
        <div class="chapter-select-copy"><span>${chapter.act} · ${chapter.place}</span><h3>${chapter.name}</h3><p>${unlocked ? `${chapter.tagline} · ${chapter.bossName}` : '击败上一章的守护兽后开放。'}</p></div>
        <div class="chapter-select-stages">${stages}</div>
      </article>`;
    }).join('');
    return `<div class="overlay-backdrop" role="dialog" aria-modal="true" aria-label="章节选择">
      <article class="chapters-panel paper-panel">
        <div class="pause-heading">
          <div><h2>章节选择</h2><p>可以从任何已解锁的关卡重新出发，记录与资源会自动保存。</p></div>
          <button type="button" class="modal-close" data-action="close-modal" aria-label="关闭章节选择">×</button>
        </div>
        <div class="chapter-select-list">${cards}</div>
      </article>
    </div>`;
  }

  private confirmResetOverlay(): string {
    return `<div class="overlay-backdrop" role="alertdialog" aria-modal="true" aria-label="确认重置存档">
      <article class="confirm-panel paper-panel">
        <div class="warning-crest" aria-hidden="true">↺</div>

        <h2>要重新点燃整段旅程吗？</h2>
        <p>蘑菇屋升级、关卡星级、收集资源与已读剧情都会清空。这个动作无法撤销。</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn--ghost" data-action="close-modal">先保留存档</button>
          <button type="button" class="btn btn--danger" data-action="confirm-reset">确认重置并重新开始</button>
        </div>
      </article>
    </div>`;
  }

  setControlsHidden(hidden: boolean): void {
    this.root.querySelector('.game-screen')?.classList.toggle('controls-hidden', hidden);
  }

  toggleTouchClass(enabled: boolean): void {
    this.root.querySelector('.game-screen')?.classList.toggle('touch-enabled', enabled);
  }
}
