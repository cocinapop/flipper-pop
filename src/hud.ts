import { CRITIC_VIP_SEQUENCES, EXPRESS_ORDER_POOL, RECIPES, TV_SECRET_RECIPES, type PinballState } from './types';
import { TOP_ROLLOVERS } from './layout';
import {
  TROPHY_DEFINITIONS,
  pickFeaturedTrophy,
  type TrophyDynamicAward,
  type TrophyId,
} from './trophies';

export class PinballHUD {
  private scoreEl = document.getElementById('score-value')!;
  private multEl = document.getElementById('mult-label')!;
  private ballsDotsEl = document.getElementById('balls-dots')!;
  private recipePlateEl = document.getElementById('recipe-plate')!;
  private recipeTitleEl = document.getElementById('recipe-title')!;
  private recipeCountEl = document.getElementById('recipe-count')!;
  private objectiveBannerEl = document.getElementById('objective-banner');
  private recipeStepsEl = document.getElementById('recipe-steps')!;
  private servicePillEl = document.getElementById('service-pill');
  private streakPillEl = document.getElementById('streak-pill');
  private plungerUiEl = document.getElementById('plunger-ui')!;
  private plungerFillEl = document.getElementById('plunger-fill')!;
  private touchLeftEl = document.getElementById('touch-left')!;
  private touchLeftLabelEl = document.getElementById('touch-left-label');
  private touchRightEl = document.getElementById('touch-right')!;
  private touchRightLabelEl = document.getElementById('touch-right-label');
  private touchLaunchEl = document.getElementById('touch-launch')!;
  private touchLaunchIconEl = document.getElementById('touch-launch-icon');
  private touchLaunchTextEl = document.getElementById('touch-launch-text');
  private titleOverlayEl = document.getElementById('title-overlay')!;
  private gameoverOverlayEl = document.getElementById('gameover-overlay')!;
  private startBtn = document.getElementById('btn-start') as HTMLButtonElement;
  private restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;
  private muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
  private hapticsBtn = document.getElementById('btn-haptics') as HTMLButtonElement | null;
  private titleHighEl = document.getElementById('title-highscore')!;
  private welcomeVoiceBtn = document.getElementById('btn-welcome-voice') as HTMLButtonElement | null;
  private controlsHintEl = document.getElementById('controls-hint');
  private goScoreEl = document.getElementById('go-score')!;
  private goDishesEl = document.getElementById('go-dishes')!;
  private goHighEl = document.getElementById('go-highscore')!;
  private goQuoteEl = document.getElementById('go-chef-quote')!;
  private goLeaderboardEl = document.getElementById('go-leaderboard');
  private goTrophyBoxEl = document.getElementById('go-trophy-box');
  private goTrophyParticlesCanvas = document.getElementById('go-trophy-particles') as HTMLCanvasElement | null;
  private goTrophyCountEl = document.getElementById('go-trophy-count');
  private goTrophyStageEl = document.getElementById('go-trophy-stage');
  private goTrophyImgEl = document.getElementById('go-trophy-img') as HTMLImageElement | null;
  private goTrophyLockTagEl = document.getElementById('go-trophy-lock-tag');
  private goTrophyBadgeEl = document.getElementById('go-trophy-badge');
  private goTrophyNameEl = document.getElementById('go-trophy-name');
  private goTrophyDescEl = document.getElementById('go-trophy-desc');
  private goTrophyRewardEl = document.getElementById('go-trophy-reward');
  private goTrophySaveGuideEl = document.getElementById('go-trophy-save-hint');
  private goInspectTrophyBtn = document.getElementById('btn-inspect-trophy') as HTMLButtonElement | null;
  private goTrophyStripEl = document.getElementById('go-trophy-strip');
  private exportModalEl = document.getElementById('trophy-export-modal');
  private exportImgEl = document.getElementById('trophy-export-img') as HTMLImageElement | null;
  private exportHintEl = document.getElementById('trophy-export-hint');
  private exportCloseBtn = document.getElementById('btn-export-close') as HTMLButtonElement | null;
  private exportCloseXBtn = document.getElementById('btn-export-close-x') as HTMLButtonElement | null;

  private lastRecipeKey = '';
  private lastRecipeExpansionKey = '';
  private recipeAutoExpandTimer = 0;
  private recipePinned = false;
  private lastScore = -1;
  private lastBalls = -1;
  private lastMultKey = '';
  private lastProgressKey = '';
  private lastLeaderboardKey = '';
  private lastTrophyKey = '';
  private selectedTrophyId: TrophyId | null = null;
  private latestUnlockedTrophies: TrophyDynamicAward[] = [];
  private latestRunTrophyId: TrophyId | null = null;
  private latestScore = 0;
  private latestPlayerInitials = '';
  private exportModalOpen = false;
  private trophyCardCache = new Map<string, string>();
  private activeCardRequestSeq = 0;
  private gameoverShowcaseVisible = false;
  private spotlightBurstTimer: number | null = null;
  private trophyAmbientAccum = 0;
  private trophyParticles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    life: number;
    maxLife: number;
    rot: number;
    vrot: number;
    color: string;
    kind: 'star' | 'orb' | 'spark';
  }> = [];
  private lastLeftVisual = false;
  private lastRightVisual = false;
  private lastPlungerVisual = false;
  private lastActionKey = '';
  private lastHighScoreLabels: boolean | null = null;
  private lastIntroActive: boolean | null = null;
  private welcomeVoiceTimer: number | null = null;

  constructor(callbacks: {
    onStart: () => void;
    onRestart: () => void;
    onPlayWelcome?: () => boolean;
    onToggleMute: () => boolean;
    onToggleHaptics: () => boolean;
    onLeftFlipper: (down: boolean) => void;
    onRightFlipper: (down: boolean) => void;
    onPlungerHold: (down: boolean) => void;
  }) {
    this.recipePlateEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.recipePinned = !this.recipePinned;
      this.recipePlateEl.classList.toggle('pinned', this.recipePinned);
      this.recipePlateEl.setAttribute('aria-expanded', this.recipePinned ? 'true' : 'false');
      if (!this.recipePinned) {
        this.recipeAutoExpandTimer = 0;
        this.recipePlateEl.classList.remove('expanded');
      }
    });

    this.startBtn.addEventListener('click', () => {
      if (this.startBtn.disabled) return;
      this.clearWelcomeVoiceState();
      this.startBtn.blur();
      window.focus();
      callbacks.onStart();
    });

    this.welcomeVoiceBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.welcomeVoiceBtn?.blur();
      if (callbacks.onPlayWelcome?.()) {
        this.welcomeVoiceBtn?.classList.add('playing');
        if (this.welcomeVoiceTimer !== null) {
          window.clearTimeout(this.welcomeVoiceTimer);
        }
        this.welcomeVoiceTimer = window.setTimeout(() => {
          this.clearWelcomeVoiceState();
        }, 11200);
      }
    });

    this.restartBtn.addEventListener('click', () => {
      this.restartBtn.blur();
      window.focus();
      callbacks.onRestart();
    });

    this.muteBtn.addEventListener('click', () => {
      this.muteBtn.blur();
      const muted = callbacks.onToggleMute();
      this.setMuted(muted);
    });

    this.hapticsBtn?.addEventListener('click', () => {
      this.hapticsBtn?.blur();
      const enabled = callbacks.onToggleHaptics();
      this.setHapticsEnabled(enabled);
    });

    this.goInspectTrophyBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.goInspectTrophyBtn?.blur();
      void this.openCardPreviewModal();
    });

    this.goTrophyStripEl?.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('.trophy-slot-btn');
      if (!btn) return;
      const id = btn.dataset.trophyId as TrophyId | undefined;
      if (!id) return;
      this.selectedTrophyId = id;
      this.renderTrophyShowcase(this.latestUnlockedTrophies);
      const isUnlocked = this.latestUnlockedTrophies.some((t) => t.id === id);
      this.triggerTrophyCelebration(false, isUnlocked);
    });

    this.exportCloseBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeExportModal();
    });
    this.exportCloseXBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.closeExportModal();
    });
    this.exportModalEl?.addEventListener('click', (e) => {
      if (e.target === this.exportModalEl) {
        this.closeExportModal();
      }
    });

    // Touch / pointer controls (static + dynamic detection without hiding #plunger-ui mid-tap)
    if (
      window.matchMedia('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      (navigator.maxTouchPoints ?? 0) > 0
    ) {
      document.body.classList.add('is-touch');
    }
    let pendingTouchEnable = false;
    const markTouchMode = (target: Node | null) => {
      if (target && this.plungerUiEl.contains(target)) {
        pendingTouchEnable = true;
      } else {
        document.body.classList.add('is-touch');
      }
    };
    window.addEventListener(
      'touchstart',
      (e) => {
        markTouchMode(e.target as Node | null);
      },
      { passive: true }
    );
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') {
          markTouchMode(e.target as Node | null);
        }
      },
      { passive: true }
    );
    const flushPendingTouch = () => {
      if (pendingTouchEnable) {
        pendingTouchEnable = false;
        document.body.classList.add('is-touch');
      }
    };
    window.addEventListener('pointerup', flushPendingTouch, { passive: true });
    window.addEventListener('touchend', flushPendingTouch, { passive: true });

    const bindHold = (el: HTMLElement, fn: (down: boolean) => void, allowClickTap = false) => {
      const activePointers = new Set<number>();
      const activeTouches = new Set<number>();
      let isPressed = false;
      let lastDirectActivityMs = 0;
      let lastTouchPointerDownMs = 0;

      const press = () => {
        lastDirectActivityMs = performance.now();
        if (isPressed) return;
        isPressed = true;
        el.classList.add('pressed');
        fn(true);
      };

      const release = () => {
        activePointers.clear();
        activeTouches.clear();
        lastDirectActivityMs = performance.now();
        if (!isPressed) return;
        isPressed = false;
        el.classList.remove('pressed');
        fn(false);
      };

      const syncRelease = () => {
        if (activePointers.size === 0 && activeTouches.size === 0) {
          release();
        }
      };

      // Unified PointerEvents for touch, mouse, and pen (multi-touch ready with pointer capture)
      el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.pointerType === 'touch') {
          lastTouchPointerDownMs = performance.now();
        }
        activePointers.add(e.pointerId);
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors on detached/synthetic pointers
        }
        press();
      });

      const onWindowPointerEnd = (e: PointerEvent) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        lastDirectActivityMs = performance.now();
        syncRelease();
      };

      // Native TouchEvents with passive:false block iOS/Android double-tap zoom, long-press
      // callout, and scroll hijacking; also act as fallback if PointerEvent did not fire.
      el.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (performance.now() - lastTouchPointerDownMs > 80) {
            for (let i = 0; i < e.changedTouches.length; i++) {
              activeTouches.add(e.changedTouches[i].identifier);
            }
            press();
          }
        },
        { passive: false }
      );

      el.addEventListener(
        'touchmove',
        (e) => {
          e.preventDefault();
        },
        { passive: false }
      );

      const onTouchEnd = (e: TouchEvent) => {
        let matched = false;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const id = e.changedTouches[i].identifier;
          if (activeTouches.has(id)) {
            activeTouches.delete(id);
            matched = true;
          }
        }
        if (matched) {
          lastDirectActivityMs = performance.now();
          if (e.cancelable) e.preventDefault();
          syncRelease();
        }
      };

      window.addEventListener('touchend', onTouchEnd, { passive: false });
      window.addEventListener('touchcancel', onTouchEnd, { passive: false });

      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
      });

      window.addEventListener('pointerup', onWindowPointerEnd);
      window.addEventListener('pointercancel', onWindowPointerEnd);

      // Fallback for synthetic/accessibility clicks (acts as a crisp pulse for flippers or launch).
      // Ignores trailing clicks after any real press/hold regardless of hold duration.
      if (allowClickTap) {
        el.addEventListener('click', (e) => {
          if (isPressed || performance.now() - lastDirectActivityMs < 450) return;
          e.preventDefault();
          e.stopPropagation();
          fn(true);
          fn(false);
        });
      }

      window.addEventListener('blur', () => release());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) release();
      });
    };

    bindHold(this.touchLeftEl, callbacks.onLeftFlipper, true);
    bindHold(this.touchRightEl, callbacks.onRightFlipper, true);
    bindHold(this.touchLaunchEl, callbacks.onPlungerHold, true);
    bindHold(this.plungerUiEl, callbacks.onPlungerHold, true);
  }

  setFlipperPressedVisual(left: boolean, right: boolean, plunger = false): void {
    if (left !== this.lastLeftVisual) {
      this.lastLeftVisual = left;
      this.touchLeftEl.classList.toggle('pressed', left);
    }
    if (right !== this.lastRightVisual) {
      this.lastRightVisual = right;
      this.touchRightEl.classList.toggle('pressed', right);
    }
    if (plunger !== this.lastPlungerVisual) {
      this.lastPlungerVisual = plunger;
      this.touchLaunchEl.classList.toggle('pressed', plunger);
      this.plungerUiEl.classList.toggle('pressed', plunger);
    }
  }

  private clearWelcomeVoiceState(): void {
    if (this.welcomeVoiceTimer !== null) {
      window.clearTimeout(this.welcomeVoiceTimer);
      this.welcomeVoiceTimer = null;
    }
    this.welcomeVoiceBtn?.classList.remove('playing');
  }

  setReady(highScore: number): void {
    this.startBtn.disabled = false;
    this.startBtn.dataset.gate = 'ready';
    this.startBtn.textContent = '🪙 INSERTAR FICHA · JUGAR';
    this.titleHighEl.textContent = `RÉCORD: ${highScore.toLocaleString('es-419')}`;
    if (this.welcomeVoiceBtn) {
      this.welcomeVoiceBtn.disabled = false;
    }
  }

  setMuted(muted: boolean): void {
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  setHapticsEnabled(enabled: boolean): void {
    if (!this.hapticsBtn) return;
    this.hapticsBtn.textContent = enabled ? '📳' : '📴';
    this.hapticsBtn.classList.toggle('off', !enabled);
    this.hapticsBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    this.hapticsBtn.title = enabled ? 'Vibración activada (tocar para desactivar)' : 'Vibración desactivada (tocar para activar)';
  }

  update(dt: number): void {
    if (this.recipeAutoExpandTimer > 0) {
      this.recipeAutoExpandTimer -= dt;
      if (this.recipeAutoExpandTimer <= 0) {
        this.recipeAutoExpandTimer = 0;
        this.recipePlateEl.classList.remove('expanded');
        if (!this.recipePinned) {
          this.recipePlateEl.setAttribute('aria-expanded', 'false');
        }
      }
    }

    if (this.gameoverShowcaseVisible) {
      this.updateTrophyParticles(dt);
    }
  }

  sync(state: PinballState): void {
    document.body.classList.toggle('is-playing', state.screen === 'playing');
    document.body.classList.toggle(
      'is-dmd-zoom',
      (state.screen === 'playing' && (state.slotActive || state.dmdChoiceActive)) || state.highScoreEntryActive
    );
    document.body.classList.toggle('is-highscore-entry', state.highScoreEntryActive);

    if (state.screen !== 'playing') {
      this.recipeAutoExpandTimer = 0;
      this.recipePinned = false;
      this.lastRecipeExpansionKey = '';
      this.recipePlateEl.classList.remove('expanded', 'pinned');
      this.recipePlateEl.setAttribute('aria-expanded', 'false');
    }

    // Overlays
    if (state.screen === 'title') {
      this.closeExportModal();
      this.setGameoverShowcaseVisible(false);
      this.titleOverlayEl.classList.remove('hidden');
      this.gameoverOverlayEl.classList.add('hidden');
      this.selectedTrophyId = null;
      this.lastTrophyKey = '';
      this.titleHighEl.textContent = `RÉCORD: ${state.highScore.toLocaleString('es-419')}`;
    } else if (state.screen === 'playing') {
      this.closeExportModal();
      this.setGameoverShowcaseVisible(false);
      this.titleOverlayEl.classList.add('hidden');
      this.gameoverOverlayEl.classList.add('hidden');
      this.selectedTrophyId = null;
      this.lastTrophyKey = '';
    } else if (state.highScoreEntryActive) {
      this.closeExportModal();
      this.setGameoverShowcaseVisible(false);
      // Hide HTML Game Over card while player enters 3 initials directly on the zoomed 3D Backbox DMD!
      this.titleOverlayEl.classList.add('hidden');
      this.gameoverOverlayEl.classList.add('hidden');
    } else {
      const justOpenedShowcase = !this.gameoverShowcaseVisible;
      this.latestScore = state.score;
      this.latestPlayerInitials =
        state.highScoreRank >= 0 ? (state.leaderboard[state.highScoreRank]?.initials ?? '') : '';
      this.titleOverlayEl.classList.add('hidden');
      this.gameoverOverlayEl.classList.remove('hidden');
      this.setGameoverShowcaseVisible(true);
      this.goScoreEl.textContent = state.score.toLocaleString('es-419');
      this.goDishesEl.textContent = String(state.dishesCompleted);
      this.goHighEl.textContent = state.highScore.toLocaleString('es-419');
      this.goQuoteEl.textContent =
        state.unlockedTrophies.length >= TROPHY_DEFINITIONS.length
          ? 'CHARLIE & TALI: "¡COMPLETASTE LOS 14 TROFEOS, LEYENDA TOTAL!"'
          : state.runTrophyAwarded
            ? `CHARLIE & TALI: "¡SUMÁS ${state.runTrophyAwarded.name.toUpperCase()} A TU VITRINA!"`
            : state.criticDefeatedCount > 0
              ? 'EL CRÍTICO: "¡CINCO ESTRELLAS! ¡BRILLANTE COCINA!"'
              : state.dishesCompleted >= 3
                ? 'CHARLIE & TALI: "¡QUÉ TURNO TAN BRUTAL, CHEF!"'
                : state.dishesCompleted >= 1
                  ? 'CHARLIE: "¡VOY CALIENTE!" · TALI: "¡OTRA RONDA!"'
                  : 'TALI: "¡DAME, APÚRATE E INTENTA DE NUEVO!"';

      if (this.goLeaderboardEl) {
        const lbKey = `${state.highScoreRank}:${state.leaderboard.map((e) => `${e.initials}:${e.score}`).join('|')}`;
        if (lbKey !== this.lastLeaderboardKey) {
          this.lastLeaderboardKey = lbKey;
          this.goLeaderboardEl.innerHTML = state.leaderboard
            .slice(0, 5)
            .map((entry, idx) => {
              const isNew = idx === state.highScoreRank;
              return `<div class="lb-row${isNew ? ' lb-new' : ''}"><span class="lb-rank">#${idx + 1}</span><span class="lb-init">${entry.initials}</span><span class="lb-pts">${entry.score.toLocaleString('es-419')}</span></div>`;
            })
            .join('');
        }
      }

      const runTrophyId = state.runTrophyAwarded?.id ?? null;
      const trophyKey = `${state.score}:${this.latestPlayerInitials}:${runTrophyId ?? ''}:${state.unlockedTrophies.map((t) => `${t.id}:${t.triggerKind}:${t.name}`).join('|')}`;
      if (trophyKey !== this.lastTrophyKey || !this.selectedTrophyId) {
        this.lastTrophyKey = trophyKey;
        this.latestUnlockedTrophies = state.unlockedTrophies;
        this.latestRunTrophyId = runTrophyId;
        if (
          justOpenedShowcase ||
          !this.selectedTrophyId ||
          !TROPHY_DEFINITIONS.some((def) => def.id === this.selectedTrophyId)
        ) {
          const featured = state.runTrophyAwarded ?? pickFeaturedTrophy(state.unlockedTrophies);
          this.selectedTrophyId = featured?.id ?? TROPHY_DEFINITIONS[0].id;
        }
        this.renderTrophyShowcase(state.unlockedTrophies);
      }

      if (justOpenedShowcase) {
        this.triggerTrophyCelebration(true, Boolean(state.runTrophyAwarded || state.unlockedTrophies.length > 0));
      }
    }

    // Score & multiplier
    if (state.score !== this.lastScore) {
      this.lastScore = state.score;
      this.scoreEl.textContent = state.score.toLocaleString('es-419');
    }
    const effMult = state.multiplier * (state.feverActive ? 2 : 1) * (state.nightDeliveryActive ? 3 : 1);
    const rainSec = state.ingredientRainActive ? Math.ceil(state.ingredientRainTimeLeft) : 0;
    const nightSec = state.nightDeliveryActive ? Math.ceil(state.nightDeliveryTimeLeft) : 0;
    const multKey = `${effMult}:${state.feverActive ? 1 : 0}:${rainSec}:${nightSec}`;
    if (multKey !== this.lastMultKey) {
      this.lastMultKey = multKey;
      const tags: string[] = [`${effMult}X`];
      if (state.nightDeliveryActive) tags.push(`🌙3X ${nightSec}s`);
      if (state.feverActive) tags.push('🔥');
      if (state.ingredientRainActive) tags.push(`🌧️ ${rainSec}s`);
      this.multEl.textContent = tags.join(' ');
    }

    // Ball dots
    if (state.ballsLeft !== this.lastBalls) {
      this.lastBalls = state.ballsLeft;
      const totalDots = Math.max(3, state.ballsLeft);
      let html = '';
      for (let i = 0; i < totalDots; i++) {
        html += `<span class="ball-dot${i >= state.ballsLeft ? ' spent' : ''}"></span>`;
      }
      this.ballsDotsEl.innerHTML = html;
    }

    // Recipe steps OR active special timed event (Critic VIP, TV Secret Menu, Pedidos Express, Charlie del Futuro)
    const recipe = RECIPES[state.recipeIndex % RECIPES.length];
    const activeStep = recipe.steps[state.recipeStepIndex];
    const criticSeq = CRITIC_VIP_SEQUENCES[state.criticDefeatedCount % CRITIC_VIP_SEQUENCES.length];
    const criticStep = criticSeq[state.criticStepIndex];
    const criticSec = state.criticActive ? Math.ceil(state.criticTimeLeft) : 0;
    const tvRecipe = TV_SECRET_RECIPES[state.tvMenuRecipeIndex % TV_SECRET_RECIPES.length];
    const tvStep = tvRecipe.steps[state.tvMenuStepIndex];
    const tvSec = state.tvMenuActive ? Math.ceil(state.tvMenuTimeLeft) : 0;
    const expressSec = state.expressOrdersActive ? Math.ceil(state.expressOrdersTimeLeft) : 0;
    const expressSteps = state.expressOrdersTargetIndices.map(
      (idx) => EXPRESS_ORDER_POOL[idx % EXPRESS_ORDER_POOL.length]
    );
    const expressActiveStep = expressSteps[state.expressOrdersCompleted];
    const futureSec = state.futureChefActive ? Math.ceil(state.futureChefTimeLeft) : 0;

    // Auto-expand the compact drawer briefly only when a step/recipe/event milestone actually updates
    const expansionKey = state.criticActive
      ? `CRITIC:${state.criticDefeatedCount}:${state.criticStepIndex}`
      : state.tvMenuActive
        ? `TV:${state.tvMenuRecipeIndex}:${state.tvMenuStepIndex}`
        : state.expressOrdersActive
          ? `EXPRESS:${state.expressOrdersWonCount}:${state.expressOrdersCompleted}`
          : state.futureChefActive
            ? `FUTURE:${state.futureChefHits}`
            : `${state.recipeIndex}:${state.recipeStepIndex}:${state.dishesCompleted}`;
    if (state.screen === 'playing' && expansionKey !== this.lastRecipeExpansionKey) {
      if (this.lastRecipeExpansionKey !== '') {
        this.recipeAutoExpandTimer = 2.8;
        this.recipePlateEl.classList.add('expanded');
        this.recipePlateEl.setAttribute('aria-expanded', 'true');
      }
      this.lastRecipeExpansionKey = expansionKey;
    }

    const recipeKey = state.criticActive
      ? `CRITIC:${state.criticDefeatedCount}:${state.criticStepIndex}:${criticSec}`
      : state.tvMenuActive
        ? `TV:${state.tvMenuRecipeIndex}:${state.tvMenuStepIndex}:${tvSec}`
        : state.expressOrdersActive
          ? `EXPRESS:${state.expressOrdersWonCount}:${state.expressOrdersCompleted}:${expressSec}`
          : state.futureChefActive
            ? `FUTURE:${state.futureChefHits}:${futureSec}`
            : `${state.recipeIndex}:${state.recipeStepIndex}:${state.dishesCompleted}`;
    if (recipeKey !== this.lastRecipeKey) {
      this.lastRecipeKey = recipeKey;
      if (state.criticActive) {
        this.recipeTitleEl.textContent = '⭐ CRÍTICO VIP';
        this.recipeCountEl.textContent = `${state.criticStepIndex}/3 · ${criticSec}S`;
        this.recipeStepsEl.innerHTML = criticSeq
          .map((s, idx) => {
            const cls = idx < state.criticStepIndex ? 'done' : idx === state.criticStepIndex ? 'active' : '';
            const icon = idx < state.criticStepIndex ? '★' : String(idx + 1);
            return `<div class="recipe-step ${cls}"><span class="step-badge">${icon}</span><span>${s.label} <em style="opacity:0.82">(${s.hint})</em></span></div>`;
          })
          .join('');
      } else if (state.tvMenuActive) {
        this.recipeTitleEl.textContent = '📺 MENÚ SECRETO';
        this.recipeCountEl.textContent = `${state.tvMenuStepIndex}/${tvRecipe.steps.length} · ${tvSec}S`;
        this.recipeStepsEl.innerHTML = tvRecipe.steps
          .map((s, idx) => {
            const cls = idx < state.tvMenuStepIndex ? 'done' : idx === state.tvMenuStepIndex ? 'active' : '';
            const icon = idx < state.tvMenuStepIndex ? '★' : String(idx + 1);
            return `<div class="recipe-step ${cls}"><span class="step-badge">${icon}</span><span>${s.label} <em style="opacity:0.82">(${s.hint})</em></span></div>`;
          })
          .join('');
      } else if (state.expressOrdersActive) {
        this.recipeTitleEl.textContent = '⚡ PEDIDOS EXPRESS';
        this.recipeCountEl.textContent = `${state.expressOrdersCompleted}/${state.expressOrdersTotal} · ${expressSec}S`;
        this.recipeStepsEl.innerHTML = expressSteps
          .map((s, idx) => {
            const cls =
              idx < state.expressOrdersCompleted ? 'done' : idx === state.expressOrdersCompleted ? 'active' : '';
            const icon = idx < state.expressOrdersCompleted ? '✓' : String(idx + 1);
            return `<div class="recipe-step ${cls}"><span class="step-badge">${icon}</span><span>${s.label} <em style="opacity:0.82">(${s.hint})</em></span></div>`;
          })
          .join('');
      } else if (state.futureChefActive) {
        this.recipeTitleEl.textContent = '🛸 CHARLIE FUTURO';
        this.recipeCountEl.textContent = `${state.futureChefHits}/${state.futureChefGoal} · ${futureSec}S`;
        this.recipeStepsEl.innerHTML = [
          `<div class="recipe-step ${state.futureChefHits >= state.futureChefGoal ? 'done' : 'active'}"><span class="step-badge">⚡</span><span>Pegale a los portales holo (${state.futureChefHits}/${state.futureChefGoal})</span></div>`,
          `<div class="recipe-step ${state.futureChefBonusClaimed ? 'done' : ''}"><span class="step-badge">★</span><span>Bono Cuántico +25.000 PTS</span></div>`,
        ].join('');
      } else {
        this.recipeTitleEl.textContent = recipe.name.toUpperCase();
        this.recipeCountEl.textContent = `${state.recipeStepIndex}/${recipe.steps.length} · ${state.dishesCompleted}P`;
        this.recipeStepsEl.innerHTML = recipe.steps
          .map((s, idx) => {
            const cls =
              idx < state.recipeStepIndex
                ? 'done'
                : idx === state.recipeStepIndex
                  ? 'active'
                  : '';
            const icon = idx < state.recipeStepIndex ? '✓' : String(idx + 1);
            return `<div class="recipe-step ${cls}"><span class="step-badge">${icon}</span><span>${s.ingredient} <em style="opacity:0.78">(${s.hint})</em></span></div>`;
          })
          .join('');
      }
    }

    // Clear objective aim banner + Service / Streak progression pills
    const feverSec = state.feverActive ? Math.ceil(state.feverTimeLeft) : 0;
    const barrierSec = state.drainBarrierActive ? Math.ceil(state.drainBarrierTimeLeft) : 0;
    const skillLaneLabel = TOP_ROLLOVERS[state.skillShotLaneIndex]?.label ?? 'O';
    const progressKey = `${state.serviceModeActive ? 1 : 0}:${state.serviceProgress}:${state.dessertRampOpen ? 1 : 0}:${state.combo}:${feverSec}:${barrierSec}:${rainSec}:${state.ingredientRainCombo}:${state.lockedBalls}:${state.inShooterLane ? 1 : 0}:${state.slotActive ? 1 : 0}:${state.criticActive ? criticSec : 0}:${state.criticStepIndex}:${state.tvMenuActive ? tvSec : 0}:${state.tvMenuStepIndex}:${state.expressOrdersActive ? expressSec : 0}:${state.expressOrdersCompleted}:${state.futureChefActive ? futureSec : 0}:${state.futureChefHits}:${state.nightDeliveryActive ? nightSec : 0}:${state.skillShotActive ? state.skillShotLaneIndex : -1}:${activeStep?.hint ?? ''}`;
    if (progressKey !== this.lastProgressKey) {
      this.lastProgressKey = progressKey;
      if (this.objectiveBannerEl) {
        this.objectiveBannerEl.className = '';
        if (state.slotActive) {
          this.objectiveBannerEl.classList.add('service');
          this.objectiveBannerEl.textContent = '🎰 FRENÁ LOS 3 REELES';
        } else if (state.inShooterLane && state.lockedBalls > 0 && !state.dmdChoiceActive) {
          this.objectiveBannerEl.classList.add('fever');
          this.objectiveBannerEl.textContent = `🔒 OLLA ${state.lockedBalls}/3 · 🚀 LANZÁ`;
        } else if (state.criticActive) {
          this.objectiveBannerEl.classList.add('critic');
          this.objectiveBannerEl.textContent = `🚨 VIP (${criticSec}s) ▶ ${criticStep ? criticStep.hint : 'SERVILO'}`;
        } else if (state.tvMenuActive) {
          this.objectiveBannerEl.classList.add('tv_menu');
          this.objectiveBannerEl.textContent = `📺 TELE (${tvSec}s) ▶ ${tvStep ? tvStep.hint : '¡A EMPLATAR!'}`;
        } else if (state.expressOrdersActive) {
          this.objectiveBannerEl.classList.add('express');
          this.objectiveBannerEl.textContent = `⚡ EXPRESS ${state.expressOrdersCompleted}/3 (${expressSec}s) ▶ ${expressActiveStep ? expressActiveStep.hint : '¡YA!'}`;
        } else if (state.futureChefActive) {
          this.objectiveBannerEl.classList.add('future');
          this.objectiveBannerEl.textContent = `🛸 FUTURO (${futureSec}s) · HOLO ${state.futureChefHits}/${state.futureChefGoal}`;
        } else if (state.skillShotActive) {
          this.objectiveBannerEl.classList.add('skillshot');
          this.objectiveBannerEl.textContent = `🎯 CARRIL "${skillLaneLabel}" (+25K)`;
        } else if (state.nightDeliveryActive) {
          this.objectiveBannerEl.classList.add('night');
          this.objectiveBannerEl.textContent = `🌙 3X (${nightSec}s) ▶ ${activeStep ? activeStep.hint : 'A FULL'}`;
        } else if (state.serviceModeActive || state.activeBalls > 1) {
          this.objectiveBannerEl.classList.add('service');
          const vallaTag = state.drainBarrierActive ? ` · 🛡️${barrierSec}s` : '';
          this.objectiveBannerEl.textContent = `⚡ MULTIBALL (${state.activeBalls})${vallaTag}`;
        } else if (state.ingredientRainActive) {
          this.objectiveBannerEl.classList.add('dessert');
          this.objectiveBannerEl.textContent = `🌧️ LLUVIA (${rainSec}s) · x${state.ingredientRainCombo}`;
        } else if (state.dessertRampOpen) {
          this.objectiveBannerEl.classList.add('dessert');
          this.objectiveBannerEl.textContent = '🍰 RAMPA IZQ (BOLA EXTRA)';
        } else if (state.feverActive) {
          this.objectiveBannerEl.classList.add('fever');
          this.objectiveBannerEl.textContent = `🔥 2X (${feverSec}s) ▶ ${activeStep ? activeStep.hint : 'A FULL'}`;
        } else {
          this.objectiveBannerEl.textContent = activeStep
            ? `▶ ${activeStep.hint}`
            : '▶ COMPLETÁ LA RECETA';
        }
      }

      if (this.servicePillEl) {
        this.servicePillEl.className = 'prog-pill';
        if (state.criticActive) {
          this.servicePillEl.classList.add('warn');
          this.servicePillEl.textContent = `⭐ VIP ${state.criticStepIndex}/3 · ${criticSec}s`;
        } else if (state.tvMenuActive) {
          this.servicePillEl.classList.add('warn');
          this.servicePillEl.textContent = `📺 TELE ${state.tvMenuStepIndex}/3 · ${tvSec}s`;
        } else if (state.expressOrdersActive) {
          this.servicePillEl.classList.add('warn');
          this.servicePillEl.textContent = `⚡ CIERRE ${expressSec}s · ${state.expressOrdersCompleted}/3`;
        } else if (state.futureChefActive) {
          this.servicePillEl.classList.add('hot');
          this.servicePillEl.textContent = `🛸 HOLO ${state.futureChefHits}/${state.futureChefGoal} · ${futureSec}s`;
        } else if (state.serviceModeActive) {
          this.servicePillEl.classList.add('hot');
          this.servicePillEl.textContent = '⚡ SERVICIO ACTIVO';
        } else if (state.lockedBalls > 0) {
          this.servicePillEl.classList.add('warn');
          this.servicePillEl.textContent = `🔒 OLLA ${state.lockedBalls}/3`;
        } else if (state.serviceProgress >= 2) {
          this.servicePillEl.classList.add('warn');
          this.servicePillEl.textContent = '⚡ SERVICIO 2/3 ¡1 MÁS!';
        } else {
          this.servicePillEl.textContent = `⚡ SERVICIO ${state.serviceProgress}/3`;
        }
      }

      if (this.streakPillEl) {
        this.streakPillEl.className = 'prog-pill';
        if (state.drainBarrierActive) {
          this.streakPillEl.classList.add('hot');
          this.streakPillEl.textContent = `🛡️ VALLA ${barrierSec}s`;
        } else if (state.tvMenuActive) {
          this.streakPillEl.classList.add('warn');
          this.streakPillEl.textContent = `⚖️ JURADO ${state.tvMenuJudgeScoreText}`;
        } else if (state.expressOrdersActive) {
          this.streakPillEl.classList.add('warn');
          this.streakPillEl.textContent = `⏱️ EXPRESS ${expressSec}s`;
        } else if (state.futureChefActive) {
          this.streakPillEl.classList.add('hot');
          this.streakPillEl.textContent = `⚡ AÑO 3000`;
        } else if (state.nightDeliveryActive) {
          this.streakPillEl.classList.add('hot');
          this.streakPillEl.textContent = `🌙 3X ${nightSec}s`;
        } else if (state.ingredientRainActive) {
          this.streakPillEl.classList.add('hot');
          this.streakPillEl.textContent = `🌧️ LLUVIA ${rainSec}s`;
        } else if (state.feverActive) {
          this.streakPillEl.classList.add('hot');
          this.streakPillEl.textContent = `🔥 FIEBRE ${feverSec}s`;
        } else if (state.combo >= 4) {
          this.streakPillEl.classList.add('hot');
          this.streakPillEl.textContent = `✨ RACHA x${state.combo}/7`;
        } else {
          this.streakPillEl.textContent = `RACHA ${state.combo}/7`;
        }
      }
    }

    // Plunger meter & touch launch / DMD confirm / Slot stop / High Score Entry button
    const showPlunger =
      state.screen === 'playing' &&
      state.inShooterLane &&
      !state.dmdChoiceActive &&
      !state.slotActive &&
      !state.introActive;
    this.plungerUiEl.classList.toggle('visible', showPlunger);
    const showActionBtn =
      state.highScoreEntryActive ||
      (state.screen === 'playing' &&
        !state.introActive &&
        (state.inShooterLane || state.dmdChoiceActive || state.slotActive));
    this.touchLaunchEl.classList.toggle('visible', showActionBtn);
    const actionIcon = state.highScoreEntryActive
      ? '✔'
      : state.slotActive
        ? '🎰'
        : state.dmdChoiceActive
          ? '★'
          : '🚀';
    const actionLabel = state.highScoreEntryActive
      ? 'OK'
      : state.slotActive
        ? 'FRENAR'
        : state.dmdChoiceActive
          ? 'ELEGIR'
          : 'LANZAR';
    const actionKey = `${actionIcon}:${actionLabel}`;
    if (actionKey !== this.lastActionKey) {
      this.lastActionKey = actionKey;
      if (this.touchLaunchIconEl) {
        this.touchLaunchIconEl.textContent = actionIcon;
      }
      if (this.touchLaunchTextEl) {
        this.touchLaunchTextEl.textContent = actionLabel;
      }
    }
    if (state.highScoreEntryActive !== this.lastHighScoreLabels) {
      this.lastHighScoreLabels = state.highScoreEntryActive;
      if (this.touchLeftLabelEl) {
        this.touchLeftLabelEl.textContent = state.highScoreEntryActive ? 'A-Z' : 'IZQ';
      }
      if (this.touchRightLabelEl) {
        this.touchRightLabelEl.textContent = state.highScoreEntryActive ? 'A-Z' : 'DER';
      }
    }

    // Hide desktop keyboard hint while intro sequence runs (on touch devices CSS already hides it)
    const hideControlsHint = state.screen === 'playing' && state.introActive;
    if (hideControlsHint !== this.lastIntroActive) {
      this.lastIntroActive = hideControlsHint;
      if (this.controlsHintEl) {
        this.controlsHintEl.style.display = hideControlsHint ? 'none' : '';
      }
    }

    const powerRatio = showPlunger ? Math.max(0, Math.min(1, state.plungerPower)) : 0;
    this.plungerFillEl.style.width = `${Math.round(powerRatio * 100)}%`;
    this.touchLaunchEl.style.setProperty('--launch-power', `${Math.round(powerRatio * 360)}deg`);
  }

  private setGameoverShowcaseVisible(visible: boolean): void {
    if (this.gameoverShowcaseVisible === visible) return;
    this.gameoverShowcaseVisible = visible;
    if (!visible) {
      this.trophyParticles.length = 0;
      this.trophyAmbientAccum = 0;
      const canvas = this.goTrophyParticlesCanvas;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }

  private triggerTrophyCelebration(isOpen: boolean, isUnlocked = true): void {
    if (this.goTrophyStageEl && isUnlocked) {
      this.goTrophyStageEl.classList.remove('spotlight-burst');
      // Force reflow so the CSS burst animation reliably replays on every trophy switch
      void this.goTrophyStageEl.offsetWidth;
      this.goTrophyStageEl.classList.add('spotlight-burst');
      if (this.spotlightBurstTimer !== null) {
        window.clearTimeout(this.spotlightBurstTimer);
      }
      this.spotlightBurstTimer = window.setTimeout(() => {
        this.spotlightBurstTimer = null;
        this.goTrophyStageEl?.classList.remove('spotlight-burst');
      }, 720);
    }

    const count = isOpen ? (isUnlocked ? 44 : 20) : isUnlocked ? 30 : 12;
    this.spawnTrophyBurst(count, isOpen);
  }

  private getTrophyStageCenter(): { cx: number; cy: number; w: number; h: number } {
    const box = this.goTrophyBoxEl;
    const stage = this.goTrophyStageEl;
    if (!box) return { cx: 100, cy: 110, w: 320, h: 260 };
    const boxRect = box.getBoundingClientRect();
    const w = Math.max(1, boxRect.width);
    const h = Math.max(1, boxRect.height);
    if (stage) {
      const stRect = stage.getBoundingClientRect();
      return {
        cx: stRect.left - boxRect.left + stRect.width * 0.5,
        cy: stRect.top - boxRect.top + stRect.height * 0.5,
        w,
        h,
      };
    }
    return { cx: w * 0.28, cy: h * 0.48, w, h };
  }

  private spawnTrophyBurst(count: number, wideSpread: boolean): void {
    const { cx, cy } = this.getTrophyStageCenter();
    const activeAward = this.latestUnlockedTrophies.find((t) => t.id === this.selectedTrophyId);
    const palette = [
      '#ffe033',
      '#fff4a3',
      '#ffbe2e',
      '#ffd700',
      '#ffffff',
      activeAward?.accent ?? '#ffe033',
    ];
    const kinds: Array<'star' | 'orb' | 'spark'> = ['star', 'star', 'orb', 'spark'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (wideSpread ? 68 : 54) + Math.random() * (wideSpread ? 145 : 115);
      const maxLife = 0.72 + Math.random() * 0.85;
      this.trophyParticles.push({
        x: cx + (Math.random() - 0.5) * 44,
        y: cy + (Math.random() - 0.5) * 56,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (wideSpread ? 52 : 38),
        size: 3.2 + Math.random() * 5.2,
        life: maxLife,
        maxLife,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 7.5,
        color: palette[Math.floor(Math.random() * palette.length)],
        kind: kinds[Math.floor(Math.random() * kinds.length)],
      });
    }

    if (this.trophyParticles.length > 96) {
      this.trophyParticles.splice(0, this.trophyParticles.length - 96);
    }
  }

  private updateTrophyParticles(dt: number): void {
    const canvas = this.goTrophyParticlesCanvas;
    const box = this.goTrophyBoxEl;
    if (!canvas || !box) return;

    const rect = box.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Gentle continuous golden shimmer motes while an unlocked trophy is displayed
    const hasUnlockedSelected = this.latestUnlockedTrophies.some(
      (t) => t.id === this.selectedTrophyId
    );
    if (hasUnlockedSelected) {
      this.trophyAmbientAccum += dt;
      while (this.trophyAmbientAccum >= 0.095) {
        this.trophyAmbientAccum -= 0.095;
        const { cx, cy } = this.getTrophyStageCenter();
        const maxLife = 0.95 + Math.random() * 0.75;
        this.trophyParticles.push({
          x: cx + (Math.random() - 0.5) * 145,
          y: cy + 55 + (Math.random() - 0.5) * 45,
          vx: (Math.random() - 0.5) * 18,
          vy: -(24 + Math.random() * 34),
          size: 2.2 + Math.random() * 3.4,
          life: maxLife,
          maxLife,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 4.0,
          color: Math.random() < 0.72 ? '#ffe033' : '#fff6b8',
          kind: Math.random() < 0.55 ? 'star' : 'orb',
        });
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    for (let i = this.trophyParticles.length - 1; i >= 0; i--) {
      const p = this.trophyParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.trophyParticles.splice(i, 1);
        continue;
      }
      p.vy += 68 * dt; // soft celebratory gravity
      p.vx *= 1 - Math.min(0.95, 1.35 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      const t = p.life / p.maxLife;
      const fadeIn = Math.min(1, (1 - t) * 5.0);
      const twinkle = 0.75 + 0.25 * Math.sin(p.life * 22 + p.rot);
      const alpha = Math.max(0, Math.min(1, t * fadeIn * twinkle));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.shadowColor = '#ffe033';
      ctx.shadowBlur = p.kind === 'star' ? 10 : 7;

      if (p.kind === 'star') {
        // 4-point golden arcade sparkle star
        const rOut = p.size;
        const rIn = p.size * 0.34;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? rOut : rIn;
          const a = (k * Math.PI) / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'spark') {
        // Golden confetti glint bar
        ctx.fillRect(-p.size * 0.9, -p.size * 0.34, p.size * 1.8, p.size * 0.68);
      } else {
        // Soft golden bokeh orb
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderTrophyShowcase(unlocked: TrophyDynamicAward[]): void {
    const unlockedById = new Map<TrophyId, TrophyDynamicAward>(
      unlocked.map((award) => [award.id, award])
    );

    if (this.goTrophyCountEl) {
      this.goTrophyCountEl.textContent = `${unlocked.length} / ${TROPHY_DEFINITIONS.length}`;
    }

    const activeId = this.selectedTrophyId ?? pickFeaturedTrophy(unlocked)?.id ?? TROPHY_DEFINITIONS[0].id;
    const def = TROPHY_DEFINITIONS.find((d) => d.id === activeId) ?? TROPHY_DEFINITIONS[0];
    const award = unlockedById.get(def.id) ?? null;

    if (this.goTrophyBoxEl) {
      this.goTrophyBoxEl.style.setProperty('--trophy-accent', award ? award.accent : '#ffe033');
    }

    this.goTrophyStageEl?.classList.toggle('locked', !award);
    this.goTrophyLockTagEl?.classList.toggle('hidden', Boolean(award));

    if (this.goTrophyBadgeEl) {
      this.goTrophyBadgeEl.textContent = award ? award.badge : def.lockedBadge;
      this.goTrophyBadgeEl.style.borderColor = award ? award.accent : 'rgba(255, 255, 255, 0.28)';
      this.goTrophyBadgeEl.style.color = award ? award.accent : '#c5d4ef';
    }
    if (this.goTrophyNameEl) {
      this.goTrophyNameEl.textContent = award ? award.name : def.baseName;
    }
    if (this.goTrophyDescEl) {
      this.goTrophyDescEl.textContent = award ? award.description : def.lockedHint;
    }
    const isNewThisRun = Boolean(award && award.id === this.latestRunTrophyId);
    if (this.goTrophyRewardEl) {
      this.goTrophyRewardEl.textContent = award
        ? isNewThisRun
          ? `🎉 ¡NUEVO EN ESTA PARTIDA! · ${award.rewardLabel}`
          : `🏅 EN TU COLECCIÓN · ${award.rewardLabel}`
        : '🔒 Logro pendiente · 1 premio nuevo por partida';
      this.goTrophyRewardEl.style.color = award ? (isNewThisRun ? '#9dff6b' : '#ffe033') : '#b7c7e6';
    }

    if (this.goTrophySaveGuideEl) {
      this.goTrophySaveGuideEl.classList.toggle('locked', !award);
      this.goTrophySaveGuideEl.textContent = award
        ? '📲 Mantené apretada la imagen para guardarla en tu galería'
        : '🔒 Desbloqueá este trofeo para ver tu tarjeta coleccionable.';
    }
    if (this.goInspectTrophyBtn) {
      this.goInspectTrophyBtn.classList.toggle('hidden', !award);
    }

    // Render collectible PNG card directly into the visible <img> when unlocked
    const reqSeq = ++this.activeCardRequestSeq;
    if (award) {
      const cacheKey = this.getTrophyCardCacheKey(award);
      const cached = this.trophyCardCache.get(cacheKey);
      if (cached && this.goTrophyImgEl) {
        this.goTrophyImgEl.src = cached;
        this.goTrophyImgEl.alt = `${award.name} — Cocina Pop X`;
      } else {
        if (this.goTrophyImgEl) {
          this.goTrophyImgEl.src = def.imagePath;
          this.goTrophyImgEl.alt = `${award.name} — Cocina Pop X`;
        }
        void this.ensureTrophyCardDataUrl(award).then((dataUrl) => {
          if (reqSeq !== this.activeCardRequestSeq || !this.goTrophyImgEl) return;
          this.goTrophyImgEl.src = dataUrl;
          this.goTrophyImgEl.alt = `${award.name} — Cocina Pop X`;
        });
      }
    } else if (this.goTrophyImgEl) {
      this.goTrophyImgEl.src = def.imagePath;
      this.goTrophyImgEl.alt = def.baseName;
    }

    if (this.goTrophyStripEl) {
      this.goTrophyStripEl.innerHTML = TROPHY_DEFINITIONS.map((item) => {
        const itemAward = unlockedById.get(item.id);
        const isSelected = item.id === def.id;
        const isNewSlot = Boolean(itemAward && item.id === this.latestRunTrophyId);
        const stateCls = itemAward ? 'unlocked' : 'locked';
        const newCls = isNewSlot ? ' new-this-run' : '';
        const selCls = isSelected ? ' selected' : '';
        const statusIcon = isNewSlot ? '✨' : itemAward ? '✅' : '🔒';
        const titleText = itemAward
          ? isNewSlot
            ? `${itemAward.name} (¡Ganado en esta partida!)`
            : itemAward.name
          : `${item.baseName} (Bloqueado)`;
        return `<button type="button" class="trophy-slot-btn ${stateCls}${newCls}${selCls}" data-trophy-id="${item.id}" role="option" aria-selected="${isSelected ? 'true' : 'false'}" title="${titleText}"><span class="trophy-slot-thumb"><img src="${item.imagePath}" alt="${item.baseName}" loading="lazy"></span><span class="trophy-slot-status" aria-hidden="true">${statusIcon}</span></button>`;
      }).join('');
    }
  }

  private getTrophyCardCacheKey(award: TrophyDynamicAward): string {
    return `${award.id}:${award.triggerKind}:${award.name}:${this.latestScore}:${this.latestPlayerInitials}`;
  }

  private async ensureTrophyCardDataUrl(award: TrophyDynamicAward): Promise<string> {
    const key = this.getTrophyCardCacheKey(award);
    const cached = this.trophyCardCache.get(key);
    if (cached) return cached;

    try {
      const trophyImg = await this.loadCorsSafeTrophyImage(award.imagePath);
      const dataUrl = this.renderTrophyCardDataUrl(
        award,
        trophyImg,
        this.latestScore,
        this.latestPlayerInitials
      );
      this.trophyCardCache.set(key, dataUrl);
      return dataUrl;
    } catch {
      return award.imagePath;
    }
  }

  private async openCardPreviewModal(): Promise<void> {
    const activeId = this.selectedTrophyId;
    if (!activeId) return;
    const award = this.latestUnlockedTrophies.find((t) => t.id === activeId);
    if (!award) return;

    this.triggerTrophyCelebration(false, true);
    const dataUrl = await this.ensureTrophyCardDataUrl(award);
    if (this.exportImgEl) {
      this.exportImgEl.src = dataUrl;
      this.exportImgEl.alt = `${award.name} — Cocina Pop X`;
    }
    if (this.exportHintEl) {
      this.exportHintEl.textContent =
        '📲 Mantené apretada la imagen para guardarla en tu galería';
    }
    this.exportModalOpen = true;
    this.exportModalEl?.classList.remove('hidden');
  }

  isExportModalOpen(): boolean {
    return this.exportModalOpen;
  }

  closeExportModal(): void {
    if (!this.exportModalOpen) return;
    this.exportModalOpen = false;
    this.exportModalEl?.classList.add('hidden');
    if (this.exportImgEl) {
      this.exportImgEl.src = '';
    }
  }

  private isImageCanvasSafe(img: HTMLImageElement): boolean {
    if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) return false;
    try {
      const probe = document.createElement('canvas');
      probe.width = 2;
      probe.height = 2;
      const pctx = probe.getContext('2d');
      if (!pctx) return false;
      pctx.drawImage(img, 0, 0, 2, 2);
      probe.toDataURL('image/png');
      return true;
    } catch {
      return false;
    }
  }

  private async loadCorsSafeTrophyImage(imagePath: string): Promise<HTMLImageElement | null> {
    // 1. Load fresh Image with crossOrigin='anonymous'
    const loadImg = (src: string, useCors: boolean): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        const img = new Image();
        if (useCors) img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const corsImg = await loadImg(imagePath, true);
    if (corsImg && this.isImageCanvasSafe(corsImg)) {
      return corsImg;
    }

    // 2. Fallback: same-origin fetch -> blob -> ObjectURL -> Image (guarantees untainted canvas)
    try {
      const res = await fetch(imagePath);
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const blobImg = await loadImg(url, false);
        URL.revokeObjectURL(url);
        if (blobImg && this.isImageCanvasSafe(blobImg)) {
          return blobImg;
        }
      }
    } catch {
      // Ignore fetch errors in strict environments
    }

    return null;
  }

  private drawRoundedRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  private wrapCanvasText(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    maxLines: number
  ): string[] {
    const words = text.trim().split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
        if (lines.length >= maxLines - 1) break;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    return lines;
  }

  private renderTrophyCardDataUrl(
    award: TrophyDynamicAward,
    trophyImg: HTMLImageElement | null,
    score: number,
    initials: string
  ): string {
    const W = 1024;
    const H = 1280;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No 2D context available');
    }

    // 1. Arcade Pop-Art dark violet background + radial glows
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#180933');
    bgGrad.addColorStop(0.52, '#0d0620');
    bgGrad.addColorStop(1, '#1c082b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const pinkGlow = ctx.createRadialGradient(180, 180, 10, 180, 180, 520);
    pinkGlow.addColorStop(0, 'rgba(255, 46, 147, 0.28)');
    pinkGlow.addColorStop(1, 'rgba(255, 46, 147, 0)');
    ctx.fillStyle = pinkGlow;
    ctx.fillRect(0, 0, W, H);

    const cyanGlow = ctx.createRadialGradient(W - 160, H - 220, 10, W - 160, H - 220, 540);
    cyanGlow.addColorStop(0, 'rgba(0, 229, 255, 0.22)');
    cyanGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = cyanGlow;
    ctx.fillRect(0, 0, W, H);

    // Subtle halftone pop-art dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    for (let y = 32; y < H; y += 36) {
      for (let x = 32; x < W; x += 36) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Outer golden neon border + inner cyan frame
    this.drawRoundedRectPath(ctx, 28, 28, W - 56, H - 56, 36);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffe033';
    ctx.stroke();

    this.drawRoundedRectPath(ctx, 44, 44, W - 88, H - 88, 26);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.55)';
    ctx.stroke();

    // 3. Top Header Branding
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 28px "ChakraPetch", system-ui, sans-serif';
    ctx.fillStyle = '#7df3ff';
    ctx.fillText('★  COCINA POP X · TROFEO OFICIAL 3D  ★', W * 0.5, 102);

    // Dynamic Badge Pill
    ctx.font = '700 26px "ChakraPetch", system-ui, sans-serif';
    const badgeText = award.badge.toUpperCase();
    const badgeW = Math.min(W - 160, Math.max(280, ctx.measureText(badgeText).width + 72));
    this.drawRoundedRectPath(ctx, (W - badgeW) * 0.5, 134, badgeW, 54, 27);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = award.accent || '#ffe033';
    ctx.stroke();
    ctx.fillStyle = award.accent || '#ffe033';
    ctx.fillText(badgeText, W * 0.5, 162, badgeW - 36);

    // 4. Studio Pedestal Stage for the 3D Trophy Figurine
    const stageSize = 620;
    const stageX = (W - stageSize) * 0.5;
    const stageY = 216;

    ctx.save();
    this.drawRoundedRectPath(ctx, stageX, stageY, stageSize, stageSize, 32);
    const stageGrad = ctx.createRadialGradient(
      W * 0.5,
      stageY + stageSize * 0.42,
      30,
      W * 0.5,
      stageY + stageSize * 0.5,
      stageSize * 0.65
    );
    stageGrad.addColorStop(0, '#ffffff');
    stageGrad.addColorStop(0.62, '#eef4ff');
    stageGrad.addColorStop(1, '#cfdcf2');
    ctx.fillStyle = stageGrad;
    ctx.fill();
    ctx.clip();

    if (trophyImg) {
      const pad = 28;
      const avail = stageSize - pad * 2;
      const scale = Math.min(avail / trophyImg.naturalWidth, avail / trophyImg.naturalHeight);
      const dw = trophyImg.naturalWidth * scale;
      const dh = trophyImg.naturalHeight * scale;
      ctx.drawImage(
        trophyImg,
        stageX + (stageSize - dw) * 0.5,
        stageY + (stageSize - dh) * 0.5,
        dw,
        dh
      );
    }
    ctx.restore();

    this.drawRoundedRectPath(ctx, stageX, stageY, stageSize, stageSize, 32);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffe033';
    ctx.stroke();

    // 5. Trophy Name & Description Plaque
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 54px "Bangers", "ChakraPetch", system-ui, sans-serif';
    const titleLines = this.wrapCanvasText(ctx, award.name.toUpperCase(), W - 150, 2);
    let textY = 898;
    for (const line of titleLines) {
      ctx.fillStyle = '#140424';
      ctx.fillText(line, W * 0.5 + 3, textY + 4, W - 140);
      ctx.fillStyle = '#ffe966';
      ctx.fillText(line, W * 0.5, textY, W - 140);
      textY += 56;
    }

    ctx.font = '700 26px "ChakraPetch", system-ui, sans-serif';
    ctx.fillStyle = '#d8e7ff';
    const descLines = this.wrapCanvasText(ctx, award.description, W - 160, 3);
    textY += 10;
    for (const line of descLines) {
      ctx.fillText(line, W * 0.5, textY, W - 150);
      textY += 36;
    }

    // 6. Reward Banner Pill
    const rewardY = 1106;
    const rewardText = `🎁  ${award.rewardLabel}`;
    ctx.font = '700 28px "ChakraPetch", system-ui, sans-serif';
    const rewardW = Math.min(W - 140, Math.max(460, ctx.measureText(rewardText).width + 72));
    this.drawRoundedRectPath(ctx, (W - rewardW) * 0.5, rewardY - 30, rewardW, 60, 30);
    ctx.fillStyle = 'rgba(40, 199, 111, 0.22)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#9dff6b';
    ctx.stroke();
    ctx.fillStyle = '#9dff6b';
    ctx.fillText(rewardText, W * 0.5, rewardY + 1, rewardW - 36);

    // 7. Footer Score & Initials
    const scoreStr = score.toLocaleString('es-419');
    const footerText = initials
      ? `CHEF ${initials}  ·  ${scoreStr} PTS  ·  PINBALL ARCADE 3D`
      : `PUNTUACIÓN: ${scoreStr} PTS  ·  PINBALL ARCADE 3D`;
    ctx.font = '700 22px "ChakraPetch", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 240, 180, 0.85)';
    ctx.fillText(footerText, W * 0.5, 1192, W - 140);

    return canvas.toDataURL('image/png');
  }
}
