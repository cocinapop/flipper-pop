import * as THREE from 'three';
import { TOP_ROLLOVERS } from './layout';
import { CRITIC_VIP_SEQUENCES, EXPRESS_ORDER_POOL, RECIPES, TV_SECRET_RECIPES, type PinballState } from './types';

export type SlotSymbol = 'burger' | 'spatula' | 'chili' | 'extraball' | 'doublex' | 'delivery';
export type DmdIconKind = 'flame' | 'crown' | 'cake' | 'bolt' | 'star' | SlotSymbol;

export interface DmdOption {
  id: string;
  label: string;
  shortDesc: string;
  accent: string;
  icon?: DmdIconKind;
}

export interface DmdChoiceEvent {
  title: string;
  options: DmdOption[];
  selectedIndex: number;
  timeLeft: number;
  maxTime: number;
}

export interface DmdHighScoreEntry {
  score: number;
  dishes: number;
  rank: number;
  initials: [number, number, number];
  cursor: number;
}

export type DmdSpeaker = 'CHARLIE' | 'TALI' | 'BOTH' | 'CRITIC' | 'JUDGE' | 'NONE';
export type DmdMood = 'normal' | 'ouch' | 'slip' | 'argue' | 'highfive' | 'sneeze';
export type DmdPriority = 'low' | 'normal' | 'high';

export type SlotPrizeKind = 'points' | 'rain' | 'fever' | 'extraball' | 'multiplier' | 'delivery' | 'mixed';

export interface SlotPrizeResult {
  prizeKind: SlotPrizeKind;
  symbol: SlotSymbol;
  matchCount: 1 | 2 | 3;
  headline: string;
  rewardLabel: string;
  rewardDetail: string;
  accent: string;
  points: number;
}

export interface DmdSlotGame {
  title: string;
  modeTag: string;
  reels: [SlotSymbol | null, SlotSymbol | null, SlotSymbol | null];
  reelPhases: [number, number, number];
  reelLockAges: [number, number, number];
  reelsLocked: number;
  reelAutoTimer: number;
  reelAutoMax: number;
  elapsed: number;
  celebrationElapsed: number;
  celebrationDuration: number;
  result: SlotPrizeResult | null;
  resultDispatched: boolean;
  lastTickStep: number;
  forcedSymbol?: SlotSymbol;
}

export interface DmdUpdateEvents {
  autoConfirmed: DmdOption | null;
  slotTick: number;
  slotLockedReel: number;
  slotResult: SlotPrizeResult | null;
  slotFinished: boolean;
}

interface DmdFlashEvent {
  title: string;
  subtitle: string;
  accent: string;
  timeLeft: number;
  maxTime: number;
  speaker: DmdSpeaker;
  quote?: string;
  mood: DmdMood;
  priority: DmdPriority;
}

const PRIORITY_RANK: Record<DmdPriority, number> = {
  low: 0,
  normal: 1,
  high: 2,
};

export type DmdIntroMode =
  | 'none'
  | 'off'
  | 'coin'
  | 'showcase_skillet'
  | 'showcase_pot'
  | 'showcase_ramp'
  | 'boot';

const SERVICE_QUOTES = [
  { speaker: 'CHARLIE', text: '¡VOY CALIENTE!' },
  { speaker: 'TALI', text: '¡OÍDO, MARCHA!' },
  { speaker: 'TALI', text: '¡LA PUTA MADRE CHARLIE, VOS SOS EL CHEF!' },
  { speaker: 'TALI', text: '¡FUEGO EN LA COCINA!' },
  { speaker: 'CHARLIE', text: '¡QUEMÉ TODO, LA CONCHA DE LA LORA!' },
  { speaker: 'CHARLIE', text: '¡PARÁ TALI, NO ME ROMPAS LAS PELOTAS!' },
  { speaker: 'TALI', text: '¡TENÉS MANOS DE MANTECA, PELOTUDO!' },
  { speaker: 'CHARLIE', text: '¡ANDATE A CAGAR, TALI! ¡DA VUELTA LAS MILAS VOS!' },
  { speaker: 'TALI', text: '¡SALIENDO MESA CUATRO!' },
  { speaker: 'CHARLIE', text: '¡LE PUSE AZÚCAR EN VEZ DE SAL!' },
  { speaker: 'TALI', text: '¡¿QUÉ MIERDA HICISTE, CHARLIE?! ¡LEÉ LA COMANDA!' },
  { speaker: 'CHARLIE', text: '¡TE REVOLEO LA SARTÉN POR LA CABEZA, TALI!' },
  { speaker: 'TALI', text: '¡DEJÁ DE LLORAR CON LA CEBOLLA, CHARLIE!' },
  { speaker: 'CHARLIE', text: '¡CEBAME UN MATE QUE SE APAGA EL FUEGO!' },
  { speaker: 'TALI', text: '¡LA MESA OCHO TIENE HAMBRE, SACALO YA!' },
  { speaker: 'CHARLIE', text: '¡SE VOLCÓ LA PIMIENTA! ¡ACHÍS!' },
  { speaker: 'TALI', text: '¡QUÉ PINTAZA, CHARLIE! ¡SOMOS UNOS CRACKS!' },
  { speaker: 'TALI', text: '¡LIMPIÁ ESA PLANCHA, CHARLIE!' },
  { speaker: 'TALI', text: '¡FALTA LECHUGA, METÉ PEDIDO CHARLIE!' },
  { speaker: 'CHARLIE', text: '¡ME CORTÉ, NO PUEDO SER MÁS PASPADO!' },
  { speaker: 'TALI', text: '¡CHE PEDAZO DE SALAME, SE TE ESCAPÓ LA BOLA!' },
  { speaker: 'CHARLIE', text: '¡LA MOTO DEL DELIVERY ESPERA AFUERA, APURATE!' },
  { speaker: 'TALI', text: '¿SABÉS CÓMO TE DICEN? ¡EL MAESTRO DEL CARBÓN!' },
  { speaker: 'TALI', text: '¿SABÉS CÓMO TE DICEN? ¡SARTÉN SIN TEFLÓN, PURO HUMO!' },
  { speaker: 'TALI', text: '¿SABÉS CÓMO TE DICEN? ¡MICROONDAS VIEJO, MUCHO RUIDO!' },
  { speaker: 'TALI', text: '¡TENÉS MENOS TIMING QUE UN HUEVO DURO PASADO!' },
  { speaker: 'TALI', text: '¡DALE CHEF CENIZA, SACÁ ALGO SIN CARBÓN ACTIVADO!' },
  { speaker: 'TALI', text: '¡SOS TAN SALAME QUE TE PUSIERON EN LA TABLA DE FIAMBRES!' },
  { speaker: 'CHARLIE', text: '¡PARÁ DE LADRAR, TALI! ¡PARECÉS CHIHUAHUA CON GORRO!' },
  { speaker: 'TALI', text: '¡TENÉS MENOS REFLEJOS QUE PAPA FRITA EN SODA!' },
  { speaker: 'CHARLIE', text: '¡AY SÍ, SARGENTO ESPÁTULA! ¡ME CORTÁS LA MAYONESA!' },
  { speaker: 'CHARLIE', text: '¡TRES BOLAS A LA VEZ! ¡LLAMÁ A LOS BOMBEROS!' },
  { speaker: 'TALI', text: '¡SOS MÁS LENTO QUE UN CHURRO SIN DULCE DE LECHE!' },
  { speaker: 'CHARLIE', text: '¡NO FUI YO, FUE UN FANTASMA CON DELANTAL!' },
  { speaker: 'CHARLIE', text: '¿DÓNDE APRENDISTE A COCINAR ASÍ, TALI?' },
  { speaker: 'TALI', text: '¡PERO SI VOS FUISTE MI PROFESOR, BOLUDO!' },
  { speaker: 'TALI', text: 'DALE, "TODO DULCE", ¿TE PONÉS EL DISFRAZ DE CUPCAKE?' },
  { speaker: 'CHARLIE', text: '¡CHE, ESO ERA PASTELERÍA ARTÍSTICA PARA LA TELE!' },
  { speaker: 'TALI', text: 'EN LA FACU ERAS SERIO, EN TODO DULCE ERAS MERENGUE.' },
  { speaker: 'CHARLIE', text: '¡YO SALÍA EN LA TELE, VOS NI EL HORNO PRENDÉS!' },
  { speaker: 'CHARLIE', text: '¡ESO NO TE LO ENSEÑÉ EN LA UNIVERSIDAD!' },
  { speaker: 'TALI', text: '¡MENOS MAL, PROFE TODO DULCE, SIN MANGA PASTELERA!' },
];

export const SLOT_SYMBOLS: readonly SlotSymbol[] = ['burger', 'spatula', 'chili', 'extraball', 'doublex', 'delivery'];

const SLOT_SYMBOL_META: Record<
  SlotSymbol,
  { name: string; accent: string; prizeKind: SlotPrizeKind; tripleLabel: string; tripleDetail: string; doubleLabel: string; doubleDetail: string; triplePts: number; doublePts: number }
> = {
  burger: {
    name: 'BURGER',
    accent: '#ffe033',
    prizeKind: 'points',
    tripleLabel: '+4,000 PTS',
    tripleDetail: 'JACKPOT HAMBURGUESA DORADA',
    doubleLabel: '+2,500 PTS',
    doubleDetail: 'PROPINA ESPECIAL DEL CHEF',
    triplePts: 4000,
    doublePts: 2500,
  },
  spatula: {
    name: 'ESPÁTULA',
    accent: '#39ff5a',
    prizeKind: 'rain',
    tripleLabel: 'LLUVIA 12S + 1,500',
    tripleDetail: 'LLUVIA DE INGREDIENTES + BONO',
    doubleLabel: 'LLUVIA 10S',
    doubleDetail: '¡ATRAPÁ INGREDIENTES EN EL TABLERO!',
    triplePts: 1500,
    doublePts: 800,
  },
  chili: {
    name: 'AJÍ 2X',
    accent: '#ff3b7f',
    prizeKind: 'fever',
    tripleLabel: 'FIEBRE 2X + 1,500',
    tripleDetail: '15S DE PUNTOS DOBLES + BONO',
    doubleLabel: 'FIEBRE 2X (12S)',
    doubleDetail: '¡PUNTOS AL DOBLE ACTIVADOS!',
    triplePts: 1500,
    doublePts: 600,
  },
  extraball: {
    name: 'BOLA EXTRA',
    accent: '#ff6be6',
    prizeKind: 'extraball',
    tripleLabel: '¡+1 BOLA EXTRA!',
    tripleDetail: 'BOLA EXTRA SUMADA AL CONTADOR',
    doubleLabel: 'POSTRE VIP + 1,500',
    doubleDetail: 'RAMPA POSTRE ABIERTA + PUNTOS',
    triplePts: 1000,
    doublePts: 1500,
  },
  doublex: {
    name: 'MULTI 2X',
    accent: '#00f5d4',
    prizeKind: 'multiplier',
    tripleLabel: 'MULTI +2X + 1,000',
    tripleDetail: 'MULTIPLICADOR SUBE +2X AL TOQUE',
    doubleLabel: 'MULTI +1X + 1,000',
    doubleDetail: 'MULTIPLICADOR SUBE +1X',
    triplePts: 1000,
    doublePts: 1000,
  },
  delivery: {
    name: 'DELIVERY 3X',
    accent: '#a855ff',
    prizeKind: 'delivery',
    tripleLabel: 'NOCTURNO 3X + 2,000',
    tripleDetail: '18S DE NEÓN NOCTURNO ¡PUNTOS X3!',
    doubleLabel: 'DELIVERY 3X (18S)',
    doubleDetail: '¡SE CORTÓ LA LUZ! PUNTOS POR TRES',
    triplePts: 2000,
    doublePts: 1000,
  },
};

const REEL_SPEEDS: readonly [number, number, number] = [6.4, 7.6, 8.8];
const REEL_AUTO_STOP_SEC = 3.2;

/**
 * Pro Arcade Dot-Matrix Display (DMD) rendered onto the 3D rotating backbox screen.
 * Front face (`texture`): Scoreboard, clear objective/progression, coin-insert boot, Charlie & Tali reactions,
 * interactive bonus choice, and interactive 3-reel front-facing Slot Mini-Game Plaque.
 * Back face (`serviceTexture`): Animated "Modo Servicio" kitchen chaos with Charlie & Tali!
 */
export class BackboxDMD {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;

  public readonly serviceCanvas: HTMLCanvasElement;
  public readonly serviceTexture: THREE.CanvasTexture;
  private sCtx: CanvasRenderingContext2D;

  public activeChoice: DmdChoiceEvent | null = null;
  public activeSlot: DmdSlotGame | null = null;
  public activeHighScoreEntry: DmdHighScoreEntry | null = null;
  public introMode: DmdIntroMode = 'none';
  public introProgress = 0;

  private flashEvent: DmdFlashEvent | null = null;
  private elapsed = 0;
  private redrawAccum = 0;
  private dirty = true;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 960;
    this.canvas.height = 272;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable for DMD');
    this.ctx = ctx;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;

    this.serviceCanvas = document.createElement('canvas');
    this.serviceCanvas.width = 960;
    this.serviceCanvas.height = 272;
    const sCtx = this.serviceCanvas.getContext('2d');
    if (!sCtx) throw new Error('2D canvas unavailable for Service DMD');
    this.sCtx = sCtx;

    this.serviceTexture = new THREE.CanvasTexture(this.serviceCanvas);
    this.serviceTexture.colorSpace = THREE.SRGBColorSpace;
    this.serviceTexture.minFilter = THREE.LinearFilter;
    this.serviceTexture.magFilter = THREE.LinearFilter;
    this.serviceTexture.generateMipmaps = false;

    this.renderIdle('BIENVENIDO A COCINA POP X', 'FAST FASHION FOOD · SI SABÉS, ENTRÁS');
    this.renderServicePanel({
      screen: 'playing',
      score: 0,
      highScore: 0,
      lives: 3,
      ballsLeft: 3,
      activeBalls: 3,
      multiplier: 2,
      feverActive: false,
      feverTimeLeft: 0,
      serviceModeActive: true,
      serviceProgress: 3,
      dmdFlipped: true,
      dessertRampOpen: false,
      dessertProgress: 0,
      dishesCompleted: 0,
      recipeIndex: 0,
      recipeStepIndex: 0,
      combo: 0,
      inShooterLane: false,
      plungerPower: 0,
      cartActive: false,
      dmdChoiceActive: false,
      dmdChoiceIndex: 0,
      slotActive: false,
      slotReelsLocked: 0,
      introActive: false,
      introStage: 0,
      musicMode: 'service',
      inRamp: false,
      inScoop: false,
      ingredientRainActive: false,
      ingredientRainTimeLeft: 0,
      ingredientRainCombo: 0,
      criticActive: false,
      criticTimeLeft: 0,
      criticStepIndex: 0,
      criticDefeatedCount: 0,
      nightDeliveryActive: false,
      nightDeliveryTimeLeft: 0,
      tvMenuActive: false,
      tvMenuTimeLeft: 0,
      tvMenuRecipeIndex: 0,
      tvMenuStepIndex: 0,
      tvMenuJudgeScoreText: '10/10',
      tvMenuJudgeCritique: '',
      tvMenuCompletedCount: 0,
      expressOrdersActive: false,
      expressOrdersTimeLeft: 0,
      expressOrdersCompleted: 0,
      expressOrdersTotal: 3,
      expressOrdersTargetIndices: [0, 1, 2],
      expressOrdersWonCount: 0,
      futureChefActive: false,
      futureChefTimeLeft: 0,
      futureChefHits: 0,
      futureChefGoal: 5,
      futureChefBonusClaimed: false,
      skillShotActive: false,
      skillShotLaneIndex: 0,
      skillShotTimeLeft: 0,
      highScoreEntryActive: false,
      highScoreRank: -1,
      leaderboard: [],
      hapticsEnabled: true,
      lockedBalls: 0,
      lockEjecting: false,
      skilletActive: false,
      skilletPhase: 'hidden',
      skilletBallsInside: 0,
      drainBarrierActive: false,
      drainBarrierTimeLeft: 0,
      unlockedTrophies: [],
      runTrophyAwarded: null,
      player: { x: 0, y: 0, z: 0, vx: 0, vz: 0 },
    });
  }

  public openHighScoreEntry(score: number, dishes: number, rank: number): void {
    this.activeChoice = null;
    this.activeSlot = null;
    this.flashEvent = null;
    this.activeHighScoreEntry = {
      score,
      dishes,
      rank,
      initials: [0, 0, 0], // A, A, A
      cursor: 0,
    };
    this.dirty = true;
  }

  public cycleHighScoreLetter(delta: number): void {
    const hs = this.activeHighScoreEntry;
    if (!hs) return;
    hs.initials[hs.cursor] = (hs.initials[hs.cursor] + delta + 26) % 26;
    this.dirty = true;
  }

  /**
   * Confirms the active initial letter. Returns the completed 3-letter string
   * once the 3rd initial is confirmed, or null while moving to the next slot.
   */
  public confirmHighScoreLetter(): string | null {
    const hs = this.activeHighScoreEntry;
    if (!hs) return null;
    if (hs.cursor < 2) {
      hs.cursor += 1;
      this.dirty = true;
      return null;
    }
    const letters = hs.initials.map((idx) => String.fromCharCode(65 + idx)).join('');
    this.activeHighScoreEntry = null;
    this.dirty = true;
    return letters;
  }

  public clearHighScoreEntry(): void {
    if (this.activeHighScoreEntry) {
      this.activeHighScoreEntry = null;
      this.dirty = true;
    }
  }

  public setIntroMode(mode: DmdIntroMode, progress = 0): void {
    if (this.introMode !== mode || Math.abs(this.introProgress - progress) > 0.02) {
      this.introMode = mode;
      this.introProgress = progress;
      this.dirty = true;
    }
  }

  public showEvent(
    title: string,
    subtitle: string,
    accent = '#38d8ff',
    durationSec = 2.4,
    speaker: DmdSpeaker = 'NONE',
    quote?: string,
    mood: DmdMood = 'normal',
    priority: DmdPriority = 'normal'
  ): boolean {
    if (this.flashEvent) {
      const curRank = PRIORITY_RANK[this.flashEvent.priority];
      const nextRank = PRIORITY_RANK[priority];
      const curAge = this.flashEvent.maxTime - this.flashEvent.timeLeft;
      if (nextRank < curRank && this.flashEvent.timeLeft > 0.35) {
        return false;
      }
      if (nextRank === curRank && priority !== 'high' && curAge < 0.85 && this.flashEvent.timeLeft > 0.55) {
        return false;
      }
    }
    this.flashEvent = {
      title: title.toUpperCase(),
      subtitle: subtitle.toUpperCase(),
      accent,
      timeLeft: durationSec,
      maxTime: durationSec,
      speaker,
      quote: quote ? quote.toUpperCase() : undefined,
      mood,
      priority,
    };
    this.dirty = true;
    return true;
  }

  /**
   * Starts the front-facing interactive 3-reel kitchen slot mini-game plaque.
   * Player stops reels 1 -> 2 -> 3 with flippers / Space / Enter / touch (with auto-stop failsafe).
   */
  public startInteractiveSlot(title: string, modeTag = 'BONUS DE MODO', forcedSymbol?: SlotSymbol): void {
    this.activeChoice = null;
    const baseSeed = Math.random() * SLOT_SYMBOLS.length;
    this.activeSlot = {
      title: title.toUpperCase(),
      modeTag: modeTag.toUpperCase(),
      reels: [null, null, null],
      reelPhases: [baseSeed, baseSeed + 1.7, baseSeed + 3.1],
      reelLockAges: [0, 0, 0],
      reelsLocked: 0,
      reelAutoTimer: REEL_AUTO_STOP_SEC,
      reelAutoMax: REEL_AUTO_STOP_SEC,
      elapsed: 0,
      celebrationElapsed: 0,
      celebrationDuration: 2.0,
      result: null,
      resultDispatched: false,
      lastTickStep: -1,
      forcedSymbol,
    };
    this.dirty = true;
  }

  /**
   * Stops the next spinning reel (or skips the celebration readout after 0.65s).
   * Returns the locked reel index (0..2), 99 if celebration skipped, or -1 if ignored.
   */
  public stopNextSlotReel(): number {
    const slot = this.activeSlot;
    if (!slot) return -1;

    if (slot.reelsLocked >= 3) {
      if (slot.celebrationElapsed >= 0.65) {
        this.activeSlot = null;
        this.dirty = true;
        return 99;
      }
      return -1;
    }

    const idx = slot.reelsLocked;
    let chosen: SlotSymbol;
    if (slot.forcedSymbol) {
      chosen = slot.forcedSymbol;
    } else {
      const phase = slot.reelPhases[idx];
      const symIdx = ((Math.round(phase) % SLOT_SYMBOLS.length) + SLOT_SYMBOLS.length) % SLOT_SYMBOLS.length;
      chosen = SLOT_SYMBOLS[symIdx];

      // Fair arcade skill-assist: if player times close to Reel 0's symbol, snap cleanly to reward timing!
      if (idx > 0 && slot.reels[0]) {
        const targetIdx = SLOT_SYMBOLS.indexOf(slot.reels[0]);
        const fracDist = Math.abs(((phase - targetIdx + SLOT_SYMBOLS.length * 10 + 0.5) % SLOT_SYMBOLS.length) - 0.5);
        if (fracDist < 0.68) {
          chosen = slot.reels[0];
        }
      }
    }

    slot.reels[idx] = chosen;
    slot.reelLockAges[idx] = 0;
    slot.reelsLocked = idx + 1;
    slot.reelAutoTimer = REEL_AUTO_STOP_SEC;
    if (slot.reelsLocked === 3) {
      slot.result = this.evaluateSlotResult(slot.reels as [SlotSymbol, SlotSymbol, SlotSymbol]);
      slot.celebrationElapsed = 0;
    }
    this.dirty = true;
    return idx;
  }

  private evaluateSlotResult(reels: [SlotSymbol, SlotSymbol, SlotSymbol]): SlotPrizeResult {
    const [a, b, c] = reels;
    if (a === b && b === c) {
      const meta = SLOT_SYMBOL_META[a];
      return {
        prizeKind: meta.prizeKind,
        symbol: a,
        matchCount: 3,
        headline: '¡TRIPLE JACKPOT!',
        rewardLabel: meta.tripleLabel,
        rewardDetail: meta.tripleDetail,
        accent: meta.accent,
        points: meta.triplePts,
      };
    }

    const pairSym = a === b ? a : b === c ? b : a === c ? a : null;
    if (pairSym) {
      const meta = SLOT_SYMBOL_META[pairSym];
      return {
        prizeKind: meta.prizeKind,
        symbol: pairSym,
        matchCount: 2,
        headline: '¡DOBLE PREMIO!',
        rewardLabel: meta.doubleLabel,
        rewardDetail: meta.doubleDetail,
        accent: meta.accent,
        points: meta.doublePts,
      };
    }

    // 3 different symbols -> guaranteed Chef Mixed Combo prize!
    return {
      prizeKind: 'mixed',
      symbol: a,
      matchCount: 1,
      headline: '¡COMBO DEL CHEF!',
      rewardLabel: '+1,200 PTS + MULTI +1X',
      rewardDetail: 'MEZCLA DE COCINA · SIGUE LA RACHA',
      accent: '#38d8ff',
      points: 1200,
    };
  }

  public clearSlotBonus(): void {
    if (this.activeSlot) {
      this.activeSlot = null;
      this.dirty = true;
    }
  }

  public openChoice(title: string, options: DmdOption[], timeoutSec = 9.0): void {
    this.activeChoice = {
      title: title.toUpperCase(),
      options,
      selectedIndex: 0,
      timeLeft: timeoutSec,
      maxTime: timeoutSec,
    };
    this.dirty = true;
  }

  public moveChoice(delta: number): void {
    if (!this.activeChoice) return;
    const len = this.activeChoice.options.length;
    this.activeChoice.selectedIndex = (this.activeChoice.selectedIndex + delta + len) % len;
    this.dirty = true;
  }

  public confirmChoice(): DmdOption | null {
    if (!this.activeChoice) return null;
    const chosen = this.activeChoice.options[this.activeChoice.selectedIndex] ?? null;
    this.activeChoice = null;
    this.dirty = true;
    return chosen;
  }

  public clearChoice(): void {
    if (this.activeChoice) {
      this.activeChoice = null;
      this.dirty = true;
    }
  }

  /**
   * Advances DMD timers and redraws at ~24-30 Hz (or immediately on dirty state).
   * Returns choice/slot events so main.ts can play crisp synchronized SFX and grant prizes.
   */
  public update(dt: number, state: PinballState): DmdUpdateEvents {
    this.elapsed += dt;
    const events: DmdUpdateEvents = {
      autoConfirmed: null,
      slotTick: -1,
      slotLockedReel: -1,
      slotResult: null,
      slotFinished: false,
    };

    if (this.activeChoice) {
      this.activeChoice.timeLeft -= dt;
      if (this.activeChoice.timeLeft <= 0) {
        events.autoConfirmed = this.confirmChoice();
      }
    } else if (this.activeSlot) {
      const slot = this.activeSlot;
      slot.elapsed += dt;

      for (let i = 0; i < 3; i++) {
        if (i < slot.reelsLocked) {
          slot.reelLockAges[i] += dt;
        } else {
          slot.reelPhases[i] += dt * REEL_SPEEDS[i];
        }
      }

      if (slot.reelsLocked < 3) {
        slot.reelAutoTimer -= dt;
        const tickInterval = slot.reelsLocked === 2 ? 0.085 : 0.105;
        const tickStep = Math.floor(slot.elapsed / tickInterval);
        if (tickStep !== slot.lastTickStep) {
          slot.lastTickStep = tickStep;
          events.slotTick = tickStep;
        }
        if (slot.reelAutoTimer <= 0) {
          const locked = this.stopNextSlotReel();
          if (locked >= 0 && locked < 3) {
            events.slotLockedReel = locked;
          }
        }
      } else {
        slot.celebrationElapsed += dt;
        if (!slot.resultDispatched && slot.result && slot.celebrationElapsed >= 0.12) {
          slot.resultDispatched = true;
          events.slotResult = slot.result;
          this.dirty = true;
        }
        if (slot.celebrationElapsed >= slot.celebrationDuration) {
          this.activeSlot = null;
          events.slotFinished = true;
          this.dirty = true;
        }
      }
    } else if (this.flashEvent) {
      this.flashEvent.timeLeft -= dt;
      if (this.flashEvent.timeLeft <= 0) {
        this.flashEvent = null;
        this.dirty = true;
      }
    }

    const targetStep = this.activeSlot ? 1 / 30 : 1 / 20;
    this.redrawAccum += dt;
    if (this.dirty || this.redrawAccum >= targetStep) {
      this.redrawAccum = 0;
      this.dirty = false;
      this.redraw(state);
      if (state.serviceModeActive || state.dmdFlipped) {
        this.renderServicePanel(state);
      }
    }

    return events;
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, borderColor: string, chaseLights = false): void {
    // Crisp deep obsidian-indigo backdrop (zero muddy orange tint!)
    ctx.fillStyle = '#080614';
    ctx.fillRect(0, 0, w, h);

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, w * 0.54);
    grad.addColorStop(0, 'rgba(60, 48, 128, 0.18)');
    grad.addColorStop(0.65, 'rgba(24, 14, 58, 0.10)');
    grad.addColorStop(1, 'rgba(6, 4, 14, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(15, 15, w - 30, h - 30);

    if (chaseLights) {
      const phase = Math.floor(this.elapsed * 12);
      const step = 34;
      for (let i = 0; i < Math.floor((w - 34) / step); i++) {
        const x = 24 + i * step;
        const litTop = (i + phase) % 3 === 0;
        const litBot = (i - phase + 300) % 3 === 0;
        ctx.fillStyle = litTop ? '#fff48f' : 'rgba(130, 210, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(x, 8, litTop ? 3.8 : 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = litBot ? '#ff55bb' : 'rgba(255, 95, 180, 0.20)';
        ctx.beginPath();
        ctx.arc(x, h - 8, litBot ? 3.8 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawDotMatrixOverlay(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1.2);
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 1, h);
    }
  }

  /**
   * Draws the flipped 180° "MODO SERVICIO" panel featuring Charlie & Tali
   * frantically cranking out orders during 3-ball Multiball!
   */
  private renderServicePanel(state: PinballState): void {
    const ctx = this.sCtx;
    const w = this.serviceCanvas.width;
    const h = this.serviceCanvas.height;
    const t = this.elapsed;

    // Crisp electric cyan & neon magenta kitchen rush backdrop (balanced brightness, zero orange wash)
    const strobe = Math.sin(t * 14) > 0;
    this.drawBackdrop(ctx, w, h, strobe ? '#38e8ff' : '#ff3b9a', true);

    const bgGlow = ctx.createLinearGradient(0, 0, 0, h);
    bgGlow.addColorStop(0, strobe ? 'rgba(0, 220, 255, 0.16)' : 'rgba(255, 46, 147, 0.15)');
    bgGlow.addColorStop(0.55, 'rgba(18, 12, 42, 0.10)');
    bgGlow.addColorStop(1, 'rgba(255, 208, 60, 0.12)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(14, 14, w - 28, h - 28);

    // Top flashing marquee header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 32px "ChakraPetch", sans-serif';
    ctx.fillStyle = strobe ? '#fff580' : '#ffffff';
    ctx.shadowColor = '#00c8ff';
    ctx.shadowBlur = 10;
    ctx.fillText(`⚡ ¡SERVICIO EN MARCHA! · ${Math.max(1, state.activeBalls)} BOLAS ⚡`, w * 0.5, 38);
    ctx.shadowBlur = 0;

    // Stainless steel kitchen pass-through counter across lower third
    ctx.fillStyle = '#2d3242';
    ctx.fillRect(20, 202, w - 40, 16);
    ctx.fillStyle = '#8fa3c4';
    ctx.fillRect(20, 202, w - 40, 4);

    // === CHARLIE (Left cartoon chef: tall toque, bushy mustache, red scarf, tossing sizzling skillet) ===
    this.drawCharlie(ctx, 132, 168, t);

    // === TALI (Right cartoon chef: tilted cap, ponytail, glasses, ringing bell & launching burgers) ===
    this.drawTali(ctx, w - 132, 168, t);

    // === FLYING ORDERS ZOOMING ACROSS CENTER COUNTER ===
    for (let i = 0; i < 3; i++) {
      const phase = (t * 1.45 + i / 3) % 1;
      const fx = 245 + phase * (w - 490);
      const fy = 186 - Math.sin(phase * Math.PI) * 34;
      this.drawFlyingOrder(ctx, fx, fy, i);
    }

    // Center live score & speech bubble from Charlie or Tali
    const quoteIdx = Math.floor(t / 1.85) % SERVICE_QUOTES.length;
    const q = SERVICE_QUOTES[quoteIdx];
    const isCharlie = q.speaker === 'CHARLIE';

    // High-contrast dark comic speech bubble (prevents bloom glare on text!)
    const bx = w * 0.5;
    const by = 104;
    const bw = 428;
    const bh = 66;
    ctx.save();
    ctx.fillStyle = isCharlie ? '#260e18' : '#12102c';
    ctx.strokeStyle = isCharlie ? '#ffae00' : '#00f5d4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx - bw * 0.5, by - bh * 0.5, bw, bh, 16);
    ctx.fill();
    ctx.stroke();

    // Pointer triangle toward active speaker
    ctx.beginPath();
    if (isCharlie) {
      ctx.moveTo(bx - bw * 0.5 + 2, by + 6);
      ctx.lineTo(bx - bw * 0.5 - 24, by + 22);
      ctx.lineTo(bx - bw * 0.5 + 20, by + 22);
    } else {
      ctx.moveTo(bx + bw * 0.5 - 2, by + 6);
      ctx.lineTo(bx + bw * 0.5 + 24, by + 22);
      ctx.lineTo(bx + bw * 0.5 - 20, by + 22);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isCharlie ? '#ffae00' : '#00f5d4';
    ctx.font = '900 18px "ChakraPetch", sans-serif';
    ctx.fillText(q.speaker, bx, by - 15);

    ctx.fillStyle = '#fff9e6';
    ctx.font = q.text.length > 32 ? '900 22px "ChakraPetch", sans-serif' : '900 26px "ChakraPetch", sans-serif';
    ctx.fillText(q.text, bx, by + 13, bw - 28);
    ctx.restore();

    // Bottom bar: live score & chef labels
    ctx.font = '900 24px "ChakraPetch", sans-serif';
    ctx.fillStyle = '#ffe066';
    ctx.textAlign = 'left';
    ctx.fillText('CHARLIE', 66, 240);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7ff8ff';
    ctx.fillText('TALI', w - 82, 240);

    ctx.textAlign = 'center';
    ctx.font = '900 34px "ChakraPetch", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ffaa00';
    ctx.shadowBlur = 10;
    ctx.fillText(`PTS: ${state.score.toLocaleString('es-419')} · MULTIBALL X${state.multiplier * (state.feverActive ? 2 : 1)}`, w * 0.5, 240);
    ctx.shadowBlur = 0;

    this.drawDotMatrixOverlay(ctx, w, h);
    this.serviceTexture.needsUpdate = true;
  }

  private drawCharlie(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, mood: DmdMood = 'normal'): void {
    const isOuch = mood === 'ouch';
    const isSlip = mood === 'slip';
    const isArgue = mood === 'argue';
    const isHighFive = mood === 'highfive';
    const isSneeze = mood === 'sneeze';
    const hop = isSlip
      ? Math.abs(Math.sin(t * 24)) * 16
      : isSneeze
        ? Math.abs(Math.sin(t * 26)) * 14
        : Math.abs(Math.sin(t * (isOuch || isHighFive ? 20 : 14))) * (isOuch || isHighFive ? 12 : 9);
    const tilt = isSlip
      ? -0.45 + Math.sin(t * 26) * 0.25
      : isSneeze
        ? -0.22 + Math.sin(t * 28) * 0.22
        : isHighFive
          ? 0.14 + Math.sin(t * 16) * 0.08
          : Math.sin(t * (isOuch || isArgue ? 18 : 11)) * (isOuch || isArgue ? 0.14 : 0.08);
    ctx.save();
    ctx.translate(x, y - hop);

    // Pepper cloud puff when Charlie sneezes!
    if (isSneeze) {
      ctx.fillStyle = 'rgba(255, 224, 120, 0.26)';
      ctx.beginPath();
      ctx.arc(38 + Math.sin(t * 18) * 6, -24, 24, 0, Math.PI * 2);
      ctx.arc(58 + Math.cos(t * 16) * 5, -34, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d1410';
      for (let i = 0; i < 8; i++) {
        const px = 26 + ((i * 19 + t * 80) % 52);
        const py = -42 + Math.sin(t * 14 + i * 1.7) * 18;
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Oil puddle splash beneath Charlie when slipping!
    if (isSlip) {
      ctx.fillStyle = '#ffd000';
      ctx.beginPath();
      ctx.ellipse(0, 48 + hop * 0.4, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.arc(-28, 36 + hop * 0.3, 5, 0, Math.PI * 2);
      ctx.arc(32, 34 + hop * 0.3, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(tilt);

    // Chef coat torso
    ctx.fillStyle = '#f8f9fc';
    ctx.beginPath();
    ctx.roundRect(-36, -6, 72, 48, 12);
    ctx.fill();
    // Red neckerchief
    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(22, -4);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#f2be94';
    ctx.beginPath();
    ctx.arc(0, -30, 26, 0, Math.PI * 2);
    ctx.fill();

    // Big expressive eyes based on comedic mood
    if (isSneeze) {
      // Tightly squinted >< sneeze eyes + wide comic sneeze mouth!
      ctx.strokeStyle = '#140c1c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-15, -38);
      ctx.lineTo(-6, -34);
      ctx.lineTo(-15, -30);
      ctx.moveTo(15, -38);
      ctx.lineTo(6, -34);
      ctx.lineTo(15, -30);
      ctx.stroke();
      ctx.fillStyle = '#7a1228';
      ctx.beginPath();
      ctx.ellipse(2, -13, 8, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isOuch || isSlip) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-9, -34, 6.5, 0, Math.PI * 2);
      ctx.arc(10, -34, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#140c1c';
      ctx.beginPath();
      ctx.arc(-9, -34, 2.5, 0, Math.PI * 2);
      ctx.arc(10, -34, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Goofy open O-mouth
      ctx.fillStyle = '#6b1224';
      ctx.beginPath();
      ctx.ellipse(0, -14, 6.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isArgue) {
      ctx.fillStyle = '#140c1c';
      ctx.beginPath();
      ctx.arc(-9, -32, 4.5, 0, Math.PI * 2);
      ctx.arc(10, -32, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Furrowed comic eyebrows
      ctx.strokeStyle = '#4a2010';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, -42);
      ctx.lineTo(-4, -37);
      ctx.moveTo(17, -42);
      ctx.lineTo(5, -37);
      ctx.stroke();
      ctx.fillStyle = '#7a1228';
      ctx.fillRect(-8, -17, 16, 7);
    } else {
      ctx.fillStyle = '#140c1c';
      ctx.beginPath();
      ctx.arc(-9, -34, 4, 0, Math.PI * 2);
      ctx.arc(10, -34, 4, 0, Math.PI * 2);
      ctx.fill();
      if (isHighFive) {
        ctx.strokeStyle = '#7a1228';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -20, 9, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
    }

    // Bushy handlebar mustache
    ctx.fillStyle = '#5c2d16';
    ctx.beginPath();
    ctx.ellipse(-10, -21, 13, 6, -0.25, 0, Math.PI * 2);
    ctx.ellipse(10, -21, 13, 6, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Tall puffy chef toque
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-24, -68, 48, 22);
    ctx.beginPath();
    ctx.arc(-16, -72, 16, 0, Math.PI * 2);
    ctx.arc(0, -78, 18, 0, Math.PI * 2);
    ctx.arc(16, -72, 16, 0, Math.PI * 2);
    ctx.fill();

    if (isOuch) {
      // Comedic raised hand with oversized cartoon Band-Aid (curita) & comic stars
      const wave = Math.sin(t * 26) * 0.22;
      ctx.save();
      ctx.translate(32, -8);
      ctx.rotate(-0.55 + wave);
      ctx.fillStyle = '#f2be94';
      ctx.beginPath();
      ctx.roundRect(0, -10, 26, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd699';
      ctx.strokeStyle = '#c47b35';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(6, -13, 18, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(10, -6, 10, 12);
      ctx.fillStyle = '#ffe033';
      ctx.beginPath();
      ctx.arc(24, -22 + Math.sin(t * 20) * 4, 5, 0, Math.PI * 2);
      ctx.arc(34, -10 + Math.cos(t * 20) * 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (isSlip) {
      // Flailing arms + spinning dizzy stars!
      ctx.fillStyle = '#ffe033';
      for (let i = 0; i < 3; i++) {
        const a = t * 9 + i * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 34, -84 + Math.sin(a) * 9, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2be94';
      ctx.beginPath();
      ctx.roundRect(30, -28 + Math.sin(t * 28) * 8, 24, 14, 7);
      ctx.roundRect(-54, -26 - Math.sin(t * 28) * 8, 24, 14, 7);
      ctx.fill();
    } else if (isHighFive) {
      // Raised high-five palm + golden comic clap starburst!
      const clap = Math.sin(t * 20) * 6;
      ctx.save();
      ctx.translate(34, -24 + clap * 0.4);
      ctx.fillStyle = '#f2be94';
      ctx.beginPath();
      ctx.arc(14, -8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe033';
      ctx.beginPath();
      ctx.arc(28, -14, 9 + Math.abs(clap), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Rapidly tossing skillet in right hand!
      const flipAng = Math.sin(t * 22) * 0.42;
      ctx.save();
      ctx.translate(34, 4);
      ctx.rotate(flipAng);
      ctx.fillStyle = '#252936';
      ctx.fillRect(0, -4, 40, 8);
      ctx.beginPath();
      ctx.ellipse(46, 0, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Sizzling flames above pan
      ctx.fillStyle = '#ff9500';
      const fH = 12 + Math.abs(Math.sin(t * 28)) * 12;
      ctx.beginPath();
      ctx.moveTo(34, -4);
      ctx.lineTo(46, -4 - fH);
      ctx.lineTo(58, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawTali(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, mood: DmdMood = 'normal'): void {
    const isArgue = mood === 'argue';
    const isHighFive = mood === 'highfive';
    const hop = Math.abs(Math.cos(t * (isArgue || isHighFive ? 20 : 15))) * (isHighFive ? 12 : 9);
    const tilt = isHighFive
      ? -0.14 - Math.sin(t * 16) * 0.08
      : -Math.sin(t * (isArgue ? 18 : 12)) * (isArgue ? 0.13 : 0.08);
    ctx.save();
    ctx.translate(x, y - hop);
    ctx.rotate(tilt);

    // Ponytail bouncing behind head
    ctx.fillStyle = '#2e1638';
    ctx.beginPath();
    ctx.ellipse(26, -30 + Math.sin(t * 18) * 4, 14, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Chef jacket + vibrant magenta apron
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-34, -6, 68, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ff2e93';
    ctx.fillRect(-20, 4, 40, 38);

    // Head
    ctx.fillStyle = '#e8aa7e';
    ctx.beginPath();
    ctx.arc(0, -30, 25, 0, Math.PI * 2);
    ctx.fill();

    // Hair bangs
    ctx.fillStyle = '#2e1638';
    ctx.beginPath();
    ctx.arc(0, -36, 25, Math.PI, Math.PI * 2);
    ctx.fill();

    // Expressive eyes + mouth
    ctx.fillStyle = '#140c1c';
    ctx.beginPath();
    ctx.arc(-9, -31, 4, 0, Math.PI * 2);
    ctx.arc(9, -31, 4, 0, Math.PI * 2);
    ctx.fill();
    if (isArgue) {
      ctx.strokeStyle = '#2e1638';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-16, -39);
      ctx.lineTo(-4, -35);
      ctx.moveTo(16, -39);
      ctx.lineTo(4, -35);
      ctx.stroke();
      ctx.fillStyle = '#991b3b';
      ctx.beginPath();
      ctx.ellipse(0, -18, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#991b3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -23, 9, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }

    // Tilted sporty chef cap
    ctx.save();
    ctx.rotate(-0.15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-22, -64, 44, 16);
    ctx.beginPath();
    ctx.arc(-10, -68, 14, 0, Math.PI * 2);
    ctx.arc(10, -68, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f5d4';
    ctx.fillRect(-22, -52, 44, 5);
    ctx.restore();

    if (isHighFive) {
      // Tali raising left hand for a celebratory high-five!
      const clap = Math.sin(t * 20) * 6;
      ctx.save();
      ctx.translate(-34, -24 + clap * 0.4);
      ctx.fillStyle = '#e8aa7e';
      ctx.beginPath();
      ctx.arc(-14, -8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.arc(-28, -14, 9 + Math.abs(clap), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (isArgue) {
      // Waving a kitchen order ticket slip in frustration!
      const wave = Math.sin(t * 24) * 0.35;
      ctx.save();
      ctx.translate(-34, -4);
      ctx.rotate(wave);
      ctx.fillStyle = '#fff5cc';
      ctx.strokeStyle = '#ff2e63';
      ctx.lineWidth = 2;
      ctx.fillRect(-34, -18, 26, 30);
      ctx.strokeRect(-34, -18, 26, 30);
      ctx.fillStyle = '#ff2e63';
      ctx.fillRect(-30, -10, 18, 3);
      ctx.fillRect(-30, -2, 14, 3);
      ctx.restore();
    } else {
      // Left arm flipping a spatula / ringing service bell!
      const armSwing = Math.cos(t * 24) * 0.45;
      ctx.save();
      ctx.translate(-32, 4);
      ctx.rotate(armSwing);
      ctx.fillStyle = '#cfd8e8';
      ctx.fillRect(-38, -3, 38, 6);
      ctx.fillStyle = '#ffe033';
      ctx.fillRect(-52, -9, 16, 18);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawCritic(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, mood: DmdMood = 'normal'): void {
    const isAngry = mood === 'argue' || mood === 'ouch';
    const isImpressed = mood === 'highfive';
    const bob = Math.sin(t * (isAngry ? 18 : 7)) * (isAngry ? 7 : 4);
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(isAngry ? Math.sin(t * 22) * 0.1 : 0);

    // Fancy dark velvet suit + burgundy bow tie
    ctx.fillStyle = '#1b142c';
    ctx.beginPath();
    ctx.roundRect(-34, -4, 68, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#f8f5ec';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(14, -4);
    ctx.lineTo(0, 22);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d91644';
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-14, 12);
    ctx.moveTo(14, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(14, 12);
    ctx.fill();

    // Snooty elongated head
    ctx.fillStyle = '#f0c4a0';
    ctx.beginPath();
    ctx.ellipse(0, -30, 23, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stylish French critic beret
    ctx.fillStyle = '#5c122e';
    ctx.beginPath();
    ctx.ellipse(4, -56, 30, 12, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(0, -68, 4, 8);

    // Golden monocle on right eye
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, -33, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(130, 230, 255, 0.25)';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(19, -30);
    ctx.lineTo(24, -6);
    ctx.stroke();

    // Eyes & eyebrows
    ctx.fillStyle = '#140c1c';
    ctx.beginPath();
    ctx.arc(-9, -33, 3.8, 0, Math.PI * 2);
    ctx.arc(10, -33, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d1a14';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (isAngry) {
      ctx.moveTo(-17, -43);
      ctx.lineTo(-3, -38);
      ctx.moveTo(18, -43);
      ctx.lineTo(4, -38);
    } else {
      ctx.moveTo(-16, -42);
      ctx.lineTo(-3, -44);
      ctx.moveTo(4, -44);
      ctx.lineTo(17, -46);
    }
    ctx.stroke();

    // Curled pencil mustache
    ctx.strokeStyle = '#2d1a14';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-18, -22);
    ctx.quadraticCurveTo(-8, -18, 0, -22);
    ctx.quadraticCurveTo(8, -18, 18, -22);
    ctx.stroke();

    // Mouth / reaction
    if (isAngry) {
      ctx.fillStyle = '#7a1228';
      ctx.beginPath();
      ctx.ellipse(0, -11, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isImpressed) {
      ctx.strokeStyle = '#7a1228';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -16, 8, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#7a1228';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, -13);
      ctx.lineTo(6, -15);
      ctx.stroke();
    }

    // Golden Guide Notepad held on left
    ctx.save();
    ctx.translate(-38, -2);
    ctx.rotate(-0.15 + Math.sin(t * 10) * 0.08);
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#8a1c3a';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-16, -20, 26, 34);
    ctx.strokeRect(-16, -20, 26, 34);
    ctx.fillStyle = '#8a1c3a';
    ctx.font = '900 13px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isImpressed ? '5★' : isAngry ? '1★' : 'VIP', -3, 2);
    ctx.restore();

    ctx.restore();
  }

  /**
   * Original fictional ruthless TV cooking-show judge ("Jueza Renata")
   * holding an animated score paddle displaying crazy unpredictable scores!
   */
  private drawJudgeRenata(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    t: number,
    mood: DmdMood = 'normal',
    scoreBadge = '0/10'
  ): void {
    const isAngry = mood === 'argue' || mood === 'ouch';
    const isImpressed = mood === 'highfive';
    const bob = Math.sin(t * (isAngry ? 16 : 8)) * (isAngry ? 6 : 3.5);
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(isAngry ? Math.sin(t * 18) * 0.09 : 0);

    // Sleek burgundy TV studio blazer + gold lapel pin
    ctx.fillStyle = '#5e0f38';
    ctx.beginPath();
    ctx.roundRect(-34, -4, 68, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(12, -4);
    ctx.lineTo(0, 20);
    ctx.closePath();
    ctx.fill();

    // Sharp asymmetrical dark bob hair (back)
    ctx.fillStyle = '#1b1026';
    ctx.beginPath();
    ctx.arc(0, -34, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-30, -34, 60, 24);

    // Face
    ctx.fillStyle = '#f2c2a2';
    ctx.beginPath();
    ctx.ellipse(0, -30, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sharp diagonal bangs
    ctx.fillStyle = '#1b1026';
    ctx.beginPath();
    ctx.moveTo(-24, -48);
    ctx.lineTo(24, -48);
    ctx.lineTo(22, -36);
    ctx.lineTo(-8, -42);
    ctx.lineTo(-22, -34);
    ctx.closePath();
    ctx.fill();

    // Fierce red cat-eye glasses
    ctx.strokeStyle = '#ff2a55';
    ctx.lineWidth = 3.2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.roundRect(-20, -39, 17, 11, 4);
    ctx.roundRect(3, -39, 17, 11, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -34);
    ctx.lineTo(3, -34);
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#140c1c';
    ctx.beginPath();
    ctx.arc(-11, -33, 3.2, 0, Math.PI * 2);
    ctx.arc(11, -33, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive lipstick mouth
    ctx.fillStyle = '#d91644';
    if (isAngry) {
      ctx.beginPath();
      ctx.ellipse(0, -14, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isImpressed) {
      ctx.strokeStyle = '#d91644';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -18, 8, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillRect(-7, -15, 14, 3.5);
    }

    // Raised TV Judge Score Paddle on left side!
    const paddleWave = Math.sin(t * 14) * 0.14;
    ctx.save();
    ctx.translate(-42, -16);
    ctx.rotate(-0.18 + paddleWave);
    ctx.fillStyle = '#cfd8e8';
    ctx.fillRect(-3, 8, 6, 30);
    ctx.fillStyle = isImpressed ? '#ffe033' : '#ff2e63';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-28, -22, 56, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isImpressed ? '#180826' : '#ffffff';
    ctx.font = scoreBadge.length > 4 ? '900 15px "ChakraPetch", sans-serif' : '900 18px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scoreBadge, 0, -4, 50);
    ctx.restore();

    ctx.restore();
  }

  private drawFlyingOrder(ctx: CanvasRenderingContext2D, x: number, y: number, variant: number): void {
    ctx.save();
    ctx.translate(x, y);
    // Motion speed lines
    ctx.strokeStyle = 'rgba(255, 240, 120, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-34, -4);
    ctx.lineTo(-18, -4);
    ctx.moveTo(-38, 4);
    ctx.lineTo(-22, 4);
    ctx.stroke();

    // Plate
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 6, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (variant === 0) {
      // Burger
      ctx.fillStyle = '#e69438';
      ctx.beginPath();
      ctx.arc(0, 0, 14, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#4d2212';
      ctx.fillRect(-14, 0, 28, 5);
      ctx.fillStyle = '#39ff5a';
      ctx.fillRect(-15, -2, 30, 3);
    } else if (variant === 1) {
      // Pizza slice
      ctx.fillStyle = '#ffcf33';
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.lineTo(14, 4);
      ctx.lineTo(0, -16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e6192e';
      ctx.beginPath();
      ctx.arc(0, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Fries / Hot dog
      ctx.fillStyle = '#ff2e63';
      ctx.fillRect(-10, -10, 20, 15);
      ctx.fillStyle = '#ffe033';
      for (let f = -7; f <= 7; f += 4.5) {
        ctx.fillRect(f - 1.5, -18, 3, 10);
      }
    }
    ctx.restore();
  }

  private drawIcon(kind: DmdIconKind, cx: number, cy: number, size: number, accent: string, active: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (active) {
      const bounce = Math.sin(this.elapsed * 11) * 3.0;
      ctx.translate(0, bounce);
      ctx.shadowColor = accent;
      ctx.shadowBlur = 14;
    }

    if (kind === 'flame') {
      ctx.fillStyle = '#ff2a20';
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.96);
      ctx.quadraticCurveTo(size * 0.88, -size * 0.1, size * 0.56, size * 0.74);
      ctx.quadraticCurveTo(0, size * 1.06, -size * 0.56, size * 0.74);
      ctx.quadraticCurveTo(-size * 0.88, -size * 0.1, 0, -size * 0.96);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffe548';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.45);
      ctx.quadraticCurveTo(size * 0.44, size * 0.08, size * 0.27, size * 0.56);
      ctx.quadraticCurveTo(0, size * 0.74, -size * 0.27, size * 0.56);
      ctx.quadraticCurveTo(-size * 0.44, size * 0.08, 0, -size * 0.45);
      ctx.fill();
    } else if (kind === 'crown') {
      ctx.fillStyle = '#ffd700';
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      ctx.beginPath();
      ctx.moveTo(-size * 0.76, size * 0.56);
      ctx.lineTo(-size * 0.88, -size * 0.38);
      ctx.lineTo(-size * 0.32, size * 0.06);
      ctx.lineTo(0, -size * 0.70);
      ctx.lineTo(size * 0.32, size * 0.06);
      ctx.lineTo(size * 0.88, -size * 0.38);
      ctx.lineTo(size * 0.76, size * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff2e63';
      ctx.fillRect(-size * 0.72, size * 0.34, size * 1.44, size * 0.22);
      ctx.fillStyle = '#00f5d4';
      ctx.beginPath();
      ctx.arc(0, -size * 0.06, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'cake') {
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      ctx.fillStyle = '#ff4df0';
      ctx.beginPath();
      ctx.arc(0, -size * 0.12, size * 0.64, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(-size * 0.60, -size * 0.08);
      ctx.lineTo(size * 0.60, -size * 0.08);
      ctx.lineTo(size * 0.42, size * 0.66);
      ctx.lineTo(-size * 0.42, size * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff2255';
      ctx.beginPath();
      ctx.arc(0, -size * 0.76, size * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'bolt') {
      ctx.fillStyle = '#00f5d4';
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      ctx.beginPath();
      ctx.moveTo(size * 0.18, -size * 0.94);
      ctx.lineTo(-size * 0.60, size * 0.08);
      ctx.lineTo(-size * 0.04, size * 0.08);
      ctx.lineTo(-size * 0.22, size * 0.94);
      ctx.lineTo(size * 0.60, -size * 0.12);
      ctx.lineTo(size * 0.04, -size * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'burger') {
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      // Top sesame bun
      ctx.fillStyle = '#f4a836';
      ctx.beginPath();
      ctx.arc(0, -size * 0.10, size * 0.72, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crisp lettuce wave
      ctx.fillStyle = '#39ff5a';
      ctx.fillRect(-size * 0.78, -size * 0.10, size * 1.56, size * 0.18);
      ctx.strokeRect(-size * 0.78, -size * 0.10, size * 1.56, size * 0.18);
      // Sizzling patty + melted cheddar
      ctx.fillStyle = '#70321b';
      ctx.beginPath();
      ctx.roundRect(-size * 0.74, size * 0.08, size * 1.48, size * 0.28, size * 0.12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe033';
      ctx.beginPath();
      ctx.moveTo(-size * 0.56, size * 0.08);
      ctx.lineTo(0, size * 0.34);
      ctx.lineTo(size * 0.56, size * 0.08);
      ctx.closePath();
      ctx.fill();
      // Bottom bun
      ctx.fillStyle = '#e6942e';
      ctx.beginPath();
      ctx.roundRect(-size * 0.68, size * 0.36, size * 1.36, size * 0.26, size * 0.10);
      ctx.fill();
      ctx.stroke();
      // Sesame seeds
      ctx.fillStyle = '#fff5cc';
      for (const [sx, sy] of [[-0.32, -0.45], [0, -0.56], [0.32, -0.45]]) {
        ctx.beginPath();
        ctx.ellipse(size * sx, size * sy, size * 0.09, size * 0.045, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'spatula') {
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      ctx.rotate(-Math.PI * 0.22);
      // Golden spatula blade
      ctx.fillStyle = '#ffe033';
      ctx.beginPath();
      ctx.roundRect(-size * 0.42, -size * 0.88, size * 0.84, size * 0.78, size * 0.14);
      ctx.fill();
      ctx.stroke();
      // Blade vent slots
      ctx.fillStyle = '#180c2c';
      for (const sx of [-0.20, 0, 0.20]) {
        ctx.fillRect(size * sx - size * 0.05, -size * 0.70, size * 0.10, size * 0.42);
      }
      // Neck + emerald arcade handle
      ctx.fillStyle = '#d0dcff';
      ctx.fillRect(-size * 0.10, -size * 0.12, size * 0.20, size * 0.42);
      ctx.strokeRect(-size * 0.10, -size * 0.12, size * 0.20, size * 0.42);
      ctx.fillStyle = '#39ff5a';
      ctx.beginPath();
      ctx.roundRect(-size * 0.18, size * 0.24, size * 0.36, size * 0.64, size * 0.14);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'chili') {
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      // Fiery crimson chili pepper
      ctx.fillStyle = '#ff2255';
      ctx.beginPath();
      ctx.moveTo(size * 0.18, -size * 0.56);
      ctx.quadraticCurveTo(size * 0.86, -size * 0.10, size * 0.18, size * 0.84);
      ctx.quadraticCurveTo(-size * 0.64, size * 0.66, -size * 0.42, -size * 0.26);
      ctx.quadraticCurveTo(-size * 0.14, -size * 0.62, size * 0.18, -size * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy highlight
      ctx.strokeStyle = '#ff99bb';
      ctx.lineWidth = Math.max(2, size * 0.08);
      ctx.beginPath();
      ctx.arc(size * 0.05, size * 0.05, size * 0.34, -0.4, 0.9);
      ctx.stroke();
      // Green stem
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.10);
      ctx.fillStyle = '#39ff5a';
      ctx.beginPath();
      ctx.moveTo(-size * 0.16, -size * 0.52);
      ctx.lineTo(size * 0.16, -size * 0.52);
      ctx.lineTo(size * 0.04, -size * 0.92);
      ctx.lineTo(-size * 0.20, -size * 0.84);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'extraball') {
      // Chrome arcade pinball + "+1" badge
      const ballGrad = ctx.createRadialGradient(-size * 0.26, -size * 0.28, size * 0.08, 0, 0, size * 0.78);
      ballGrad.addColorStop(0, '#ffffff');
      ballGrad.addColorStop(0.5, '#b8d4ff');
      ballGrad.addColorStop(1, '#4a5a82');
      ctx.fillStyle = ballGrad;
      ctx.strokeStyle = '#ff6be6';
      ctx.lineWidth = Math.max(3, size * 0.11);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#140622';
      ctx.font = `900 ${Math.round(size * 0.72)}px "ChakraPetch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+1', 0, 2);
    } else if (kind === 'doublex') {
      // Electric cyan "2X" hexagon badge
      ctx.fillStyle = '#0e1e3a';
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = Math.max(3, size * 0.11);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const x = Math.cos(a) * size * 0.84;
        const y = Math.sin(a) * size * 0.84;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#00f5d4';
      ctx.font = `900 ${Math.round(size * 0.82)}px "ChakraPetch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2X', 0, 3);
    } else if (kind === 'delivery') {
      // Neon midnight crescent moon + electric 3X badge
      ctx.fillStyle = '#180c36';
      ctx.strokeStyle = '#a855ff';
      ctx.lineWidth = Math.max(3, size * 0.11);
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe033';
      ctx.beginPath();
      ctx.arc(-size * 0.12, -size * 0.04, size * 0.50, 0.35, Math.PI * 2 - 0.35);
      ctx.arc(size * 0.12, -size * 0.12, size * 0.38, Math.PI * 2 - 0.55, 0.55, true);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#00f5ff';
      ctx.font = `900 ${Math.round(size * 0.54)}px "ChakraPetch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('3X', size * 0.28, size * 0.22);
    } else {
      ctx.fillStyle = '#ffe033';
      ctx.strokeStyle = '#140622';
      ctx.lineWidth = Math.max(2.5, size * 0.11);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? size * 0.88 : size * 0.40;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawKeyBadge(x: number, y: number, text: string, color: string): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '800 16px "ChakraPetch", sans-serif';
    const tw = ctx.measureText(text).width + 20;
    const bh = 26;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - tw * 0.5, y - bh * 0.5, tw, bh, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  private renderIdle(line1: string, line2: string, borderColor = '#38d8ff', subtitleColor = '#7df3ff'): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.drawBackdrop(ctx, w, h, borderColor, true);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = line1.length > 22 ? '900 54px "ChakraPetch", "Bangers", sans-serif' : '900 68px "ChakraPetch", "Bangers", sans-serif';
    ctx.fillStyle = '#ffe966';
    ctx.shadowColor = borderColor === '#ff2e93' ? '#ff2e93' : '#ff2e93';
    ctx.shadowBlur = 14;
    ctx.fillText(line1, w * 0.5, 102, w - 68);

    ctx.font = '800 30px "ChakraPetch", sans-serif';
    ctx.fillStyle = subtitleColor;
    ctx.shadowColor = borderColor;
    ctx.shadowBlur = 8;
    ctx.fillText(line2, w * 0.5, 188, w - 72);

    ctx.shadowBlur = 0;
    this.drawDotMatrixOverlay(ctx, w, h);
    this.texture.needsUpdate = true;
  }

  private redraw(state: PinballState): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // 0. Coin-Insert Intro Boot Animation
    if (this.introMode !== 'none') {
      if (this.introMode === 'off') {
        ctx.fillStyle = '#050206';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(255, 120, 30, 0.25)';
        ctx.lineWidth = 3;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        this.drawDotMatrixOverlay(ctx, w, h);
        this.texture.needsUpdate = true;
        return;
      }
      if (this.introMode === 'coin') {
        this.drawBackdrop(ctx, w, h, '#ffd700', true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 58px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe95c';
        ctx.shadowColor = '#ff9500';
        ctx.shadowBlur = 18;
        ctx.fillText('¡FICHA INSERTADA · 1 CRÉDITO!', w * 0.5, 108);
        ctx.font = '800 32px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#00f5d4';
        ctx.shadowBlur = 8;
        ctx.fillText('ENCENDIENDO COCINA POP X...', w * 0.5, 182);
        ctx.shadowBlur = 0;
        this.drawDotMatrixOverlay(ctx, w, h);
        this.texture.needsUpdate = true;
        return;
      }
      if (this.introMode === 'showcase_skillet') {
        this.drawBackdrop(ctx, w, h, '#ff6b00', true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 24px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#00f5d4';
        ctx.fillText('★ FAST FASHION FOOD · SHOWCASE 1/4 ★', w * 0.5, 42);
        ctx.font = '900 58px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe95c';
        ctx.shadowColor = '#ff3b00';
        ctx.shadowBlur = 18;
        ctx.fillText('🍳 SARTÉN POP AL FUEGO', w * 0.5, 118, w - 64);
        ctx.font = '800 28px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 8;
        ctx.fillText('ATRAPÁ LA BOLA · COCINÁ COMBOS · DISPARO TURBO', w * 0.5, 190, w - 64);
        ctx.shadowBlur = 0;
        this.drawDotMatrixOverlay(ctx, w, h);
        this.texture.needsUpdate = true;
        return;
      }
      if (this.introMode === 'showcase_pot') {
        this.drawBackdrop(ctx, w, h, '#00f5d4', true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 24px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe033';
        ctx.fillText('★ FAST FASHION FOOD · SHOWCASE 2/4 ★', w * 0.5, 42);
        ctx.font = '900 56px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#38e8ff';
        ctx.shadowColor = '#00b4ff';
        ctx.shadowBlur = 18;
        ctx.fillText('🍲 OLLA A PRESIÓN · LOCK', w * 0.5, 118, w - 64);
        ctx.font = '800 28px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 8;
        ctx.fillText('CARGÁ 3 BOLAS Y DESATÁ EL MULTIBALL CAÓTICO', w * 0.5, 190, w - 64);
        ctx.shadowBlur = 0;
        this.drawDotMatrixOverlay(ctx, w, h);
        this.texture.needsUpdate = true;
        return;
      }
      if (this.introMode === 'showcase_ramp') {
        this.drawBackdrop(ctx, w, h, '#ff2e93', true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 24px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#39ff5a';
        ctx.fillText('★ FAST FASHION FOOD · SHOWCASE 3/4 ★', w * 0.5, 42);
        ctx.font = '900 58px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ff77cc';
        ctx.shadowColor = '#ff2e93';
        ctx.shadowBlur = 18;
        ctx.fillText('🎢 RAMPA LOCA & POSTRES', w * 0.5, 118, w - 64);
        ctx.font = '800 28px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe95c';
        ctx.shadowBlur = 8;
        ctx.fillText('RECETAS AL CORTE · BUCLE SECRETO DE BOLA EXTRA', w * 0.5, 190, w - 64);
        ctx.shadowBlur = 0;
        this.drawDotMatrixOverlay(ctx, w, h);
        this.texture.needsUpdate = true;
        return;
      }
      if (this.introMode === 'boot') {
        this.drawBackdrop(ctx, w, h, '#ff2e93', true);
        ctx.save();
        ctx.translate(106, 178);
        ctx.scale(0.76, 0.76);
        this.drawCharlie(ctx, 0, 0, this.elapsed);
        ctx.restore();

        ctx.save();
        ctx.translate(w - 106, 178);
        ctx.scale(0.76, 0.76);
        this.drawTali(ctx, 0, 0, this.elapsed);
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 24px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#00f5d4';
        ctx.fillText('★ FAST FASHION FOOD · COMIDA CON ONDA ★', w * 0.5, 46, 620);
        ctx.font = '900 50px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ff2e93';
        ctx.shadowBlur = 18;
        ctx.fillText('BIENVENIDO A COCINA POP X', w * 0.5, 112, 620);
        ctx.font = '800 28px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe066';
        ctx.shadowBlur = 10;
        ctx.fillText('CHARLIE: "¡VOY CALIENTE!" · TALI: "¡DAME, APÚRATE!"', w * 0.5, 182, 640);
        ctx.shadowBlur = 0;
        this.drawDotMatrixOverlay(ctx, w, h);
        this.texture.needsUpdate = true;
        return;
      }
    }

    // 1. Pro Interactive Arcade Choice Mini-Game Panel (highest priority)
    if (this.activeChoice) {
      const ch = this.activeChoice;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 10);
      this.drawBackdrop(ctx, w, h, pulse > 0.5 ? '#ffe033' : '#ff2e93', true);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '900 32px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffe966';
      ctx.shadowColor = '#ff6b00';
      ctx.shadowBlur = 12;
      ctx.fillText(`★ ${ch.title} ★`, w * 0.5, 38, w - 80);
      ctx.shadowBlur = 0;

      const barW = w - 80;
      const barX = 40;
      const barY = 60;
      const pct = Math.max(0, Math.min(1, ch.timeLeft / Math.max(ch.maxTime, 0.1)));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(barX, barY, barW, 8);
      const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      barGrad.addColorStop(0, '#00f5d4');
      barGrad.addColorStop(0.5, '#ffe033');
      barGrad.addColorStop(1, '#ff2e63');
      ctx.fillStyle = barGrad;
      ctx.fillRect(barX, barY, barW * pct, 8);

      const count = ch.options.length;
      const padX = 28;
      const gap = 16;
      const boxW = (w - padX * 2 - gap * (count - 1)) / count;
      const boxY = 78;
      const boxH = 140;

      for (let i = 0; i < count; i++) {
        const opt = ch.options[i];
        const bx = padX + i * (boxW + gap);
        const selected = i === ch.selectedIndex;

        const cardGrad = ctx.createLinearGradient(bx, boxY, bx, boxY + boxH);
        if (selected) {
          cardGrad.addColorStop(0, 'rgba(255, 196, 30, 0.34)');
          cardGrad.addColorStop(1, 'rgba(255, 40, 140, 0.24)');
        } else {
          cardGrad.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
          cardGrad.addColorStop(1, 'rgba(20, 10, 35, 0.35)');
        }
        ctx.fillStyle = cardGrad;
        ctx.beginPath();
        ctx.roundRect(bx, boxY, boxW, boxH, 12);
        ctx.fill();

        ctx.strokeStyle = selected ? (pulse > 0.4 ? '#fff266' : opt.accent) : 'rgba(255, 175, 80, 0.28)';
        ctx.lineWidth = selected ? 4.5 : 2;
        ctx.stroke();

        const iconKind: DmdIconKind =
          opt.icon ??
          (opt.id.includes('fever')
            ? 'flame'
            : opt.id.includes('dessert')
              ? 'cake'
              : opt.id.includes('mult')
                ? 'bolt'
                : 'crown');
        this.drawIcon(iconKind, bx + boxW * 0.5, boxY + 42, 22, opt.accent, selected);

        ctx.font = selected ? '900 28px "ChakraPetch", sans-serif' : '700 24px "ChakraPetch", sans-serif';
        ctx.fillStyle = selected ? '#ffffff' : '#ffb86c';
        if (selected) {
          ctx.shadowColor = opt.accent;
          ctx.shadowBlur = 12;
        }
        ctx.fillText(selected ? `▶ ${opt.label} ◀` : opt.label, bx + boxW * 0.5, boxY + 88, boxW - 18);
        ctx.shadowBlur = 0;

        ctx.font = '700 18px "ChakraPetch", sans-serif';
        ctx.fillStyle = selected ? '#ffe966' : 'rgba(255, 210, 160, 0.72)';
        ctx.fillText(opt.shortDesc, bx + boxW * 0.5, boxY + 118, boxW - 18);
      }

      this.drawKeyBadge(170, h - 28, '◀ FLIPPER IZQ', '#00f5d4');
      this.drawKeyBadge(w * 0.5, h - 28, `ESPACIO / ENTER · ELEGIR (${Math.ceil(ch.timeLeft)}S)`, '#ffe033');
      this.drawKeyBadge(w - 170, h - 28, 'FLIPPER DER ▶', '#00f5d4');

      this.drawDotMatrixOverlay(ctx, w, h);
      this.texture.needsUpdate = true;
      return;
    }

    // 1.5. Front-Facing Interactive 3-Reel Kitchen Slot Mini-Game Plaque!
    if (this.activeSlot) {
      const slot = this.activeSlot;
      const allLocked = slot.reelsLocked >= 3 && slot.result !== null;
      const inCelebration = allLocked && slot.celebrationElapsed >= 0.28;
      const strobe = Math.sin(this.elapsed * (allLocked ? 18 : 12)) > 0;
      const winAccent = slot.result?.accent ?? '#38d8ff';
      const borderColor = inCelebration
        ? strobe
          ? '#fff366'
          : winAccent
        : allLocked
          ? '#ffe033'
          : slot.reelsLocked === 2
            ? strobe
              ? '#ff3b9a'
              : '#38d8ff'
            : '#38d8ff';

      this.drawBackdrop(ctx, w, h, borderColor, true);

      // Vertical arcade marquee side bulbs
      const sidePhase = Math.floor(this.elapsed * 14);
      for (let i = 0; i < 6; i++) {
        const sy = 36 + i * 40;
        const litL = (i + sidePhase) % 2 === 0;
        const litR = (i + sidePhase + 1) % 2 === 0;
        ctx.fillStyle = litL ? '#fff380' : 'rgba(56, 216, 255, 0.22)';
        ctx.beginPath();
        ctx.arc(8, sy, litL ? 4.0 : 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = litR ? '#38e8ff' : 'rgba(255, 77, 173, 0.22)';
        ctx.beginPath();
        ctx.arc(w - 8, sy, litR ? 4.0 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (inCelebration && slot.result) {
        // === CRISP WIN / PRIZE RESULT READOUT ===
        const res = slot.result;
        const winAge = slot.celebrationElapsed - 0.28;
        const entryPop =
          winAge < 0.20
            ? 0.84 + Math.sin((winAge / 0.20) * (Math.PI * 0.65)) * 0.20
            : 1.0 + Math.sin(winAge * 8.5) * 0.02;

        // Subtle rotating sunburst rays
        ctx.save();
        ctx.beginPath();
        ctx.rect(14, 14, w - 28, h - 28);
        ctx.clip();
        ctx.translate(w * 0.5, h * 0.5);
        const rayCount = 14;
        const rot = winAge * 0.65;
        for (let i = 0; i < rayCount; i++) {
          const a0 = rot + (i * Math.PI * 2) / rayCount;
          const a1 = a0 + Math.PI / rayCount;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 216, 255, 0.10)' : 'rgba(255, 224, 51, 0.10)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, w * 0.65, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Flanking winning symbol medallions
        for (let m = 0; m < 2; m++) {
          const mx = m === 0 ? 112 : w - 112;
          const my = 136;
          const bob = Math.sin(winAge * 9 + m * Math.PI) * 4;
          ctx.save();
          ctx.translate(mx, my + bob);
          ctx.scale(entryPop, entryPop);
          ctx.fillStyle = '#140b2a';
          ctx.strokeStyle = strobe ? '#ffe033' : res.accent;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(0, 0, 50, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          this.drawIcon(res.symbol, 0, 0, 34, res.accent, true);
          ctx.restore();
        }

        // Center result readout
        ctx.save();
        ctx.translate(w * 0.5, 0);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.save();
        ctx.translate(0, 48);
        ctx.scale(entryPop, entryPop);
        ctx.font = '900 38px "ChakraPetch", sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#0e0720';
        ctx.lineJoin = 'round';
        const headText = `★ ${res.headline} ★`;
        ctx.strokeText(headText, 0, 0, 560);
        ctx.fillStyle = strobe ? '#fff466' : '#ffffff';
        ctx.fillText(headText, 0, 0, 560);
        ctx.restore();

        const pillW = 540;
        const pillH = 72;
        ctx.save();
        ctx.translate(0, 118);
        ctx.scale(entryPop, entryPop);
        ctx.fillStyle = '#110824';
        ctx.strokeStyle = strobe ? '#ffe033' : res.accent;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.roundRect(-pillW * 0.5, -pillH * 0.5, pillW, pillH, 16);
        ctx.fill();
        ctx.stroke();
        ctx.font = '900 46px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe966';
        ctx.fillText(res.rewardLabel, 0, 2, pillW - 34);
        ctx.restore();

        const detW = 540;
        const detH = 36;
        ctx.fillStyle = 'rgba(10, 8, 28, 0.94)';
        ctx.strokeStyle = '#39ff5a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-detW * 0.5, 184 - detH * 0.5, detW, detH, 10);
        ctx.fill();
        ctx.stroke();
        ctx.font = '800 22px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#6bff88';
        ctx.fillText(`✔ ${res.rewardDetail}`, 0, 185, detW - 24);

        const donePct = Math.max(0, Math.min(1, winAge / Math.max(0.1, slot.celebrationDuration - 0.28)));
        const barW = 460;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.beginPath();
        ctx.roundRect(-barW * 0.5, 218, barW, 9, 5);
        ctx.fill();
        ctx.fillStyle = '#38e8ff';
        ctx.beginPath();
        ctx.roundRect(-barW * 0.5, 218, Math.max(8, barW * (1 - donePct)), 9, 5);
        ctx.fill();

        ctx.font = '800 15px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#c8ecff';
        ctx.fillText('VOLVIENDO AL TABLERO · ESPACIO PARA CONTINUAR', 0, 244);
        ctx.restore();

        this.drawDotMatrixOverlay(ctx, w, h);
        this.texture.needsUpdate = true;
        return;
      }

      // === INTERACTIVE 3-REEL SPINNING & PLAYER LOCK-IN PHASE ===
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Top header: mode badge + title
      ctx.font = '900 31px "ChakraPetch", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#0e0720';
      ctx.lineJoin = 'round';
      const headerLabel = allLocked
        ? '★ ¡REELES DETENIDOS! ★'
        : slot.reelsLocked === 2
          ? `🎰 ${slot.title} · ¡FRENÁ EL ÚLTIMO REEL!`
          : `🎰 ${slot.title} · ¡FRENÁ REEL ${slot.reelsLocked + 1}/3!`;
      ctx.strokeText(headerLabel, w * 0.5, 34, w - 72);
      ctx.fillStyle = allLocked ? '#fff466' : slot.reelsLocked === 2 && strobe ? '#ff77cc' : '#ffffff';
      ctx.fillText(headerLabel, w * 0.5, 34, w - 72);

      // Per-reel auto-stop countdown bar directly under header
      const autoW = w - 160;
      const autoX = 80;
      const autoPct = allLocked ? 1 : Math.max(0, Math.min(1, slot.reelAutoTimer / Math.max(0.1, slot.reelAutoMax)));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.roundRect(autoX, 54, autoW, 7, 4);
      ctx.fill();
      ctx.fillStyle = autoPct < 0.35 ? '#ff3b7f' : '#38e8ff';
      ctx.beginPath();
      ctx.roundRect(autoX, 54, Math.max(6, autoW * autoPct), 7, 4);
      ctx.fill();

      // 3 Wide Arcade Slot Reels
      const reelW = 176;
      const reelH = 128;
      const reelGap = 24;
      const totalReelsW = reelW * 3 + reelGap * 2;
      const startX = (w - totalReelsW) * 0.5;
      const reelY = 72;
      const paylineY = reelY + reelH * 0.5;

      // Center neon payline + arrows
      ctx.save();
      ctx.strokeStyle = allLocked ? '#ffe033' : 'rgba(56, 232, 255, 0.52)';
      ctx.lineWidth = allLocked ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(startX - 36, paylineY);
      ctx.lineTo(startX + totalReelsW + 36, paylineY);
      ctx.stroke();

      ctx.fillStyle = allLocked || strobe ? '#ffe033' : '#38e8ff';
      ctx.beginPath();
      ctx.moveTo(startX - 10, paylineY);
      ctx.lineTo(startX - 32, paylineY - 12);
      ctx.lineTo(startX - 32, paylineY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(startX + totalReelsW + 10, paylineY);
      ctx.lineTo(startX + totalReelsW + 32, paylineY - 12);
      ctx.lineTo(startX + totalReelsW + 32, paylineY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      for (let i = 0; i < 3; i++) {
        const rx = startX + i * (reelW + reelGap);
        const lockedSym = slot.reels[i];
        const locked = lockedSym !== null;
        const isNextToStop = i === slot.reelsLocked;
        const lockAge = slot.reelLockAges[i];
        const lockPop = locked && lockAge < 0.20 ? 1.0 + Math.sin((lockAge / 0.20) * Math.PI) * 0.14 : 1.0;

        ctx.save();
        ctx.translate(rx + reelW * 0.5, reelY + reelH * 0.5);
        ctx.scale(lockPop, lockPop);

        // Highlight halo behind the active reel waiting to be stopped
        if (isNextToStop) {
          ctx.fillStyle = strobe ? 'rgba(56, 232, 255, 0.24)' : 'rgba(255, 224, 51, 0.20)';
          ctx.beginPath();
          ctx.roundRect(-reelW * 0.5 - 8, -reelH * 0.5 - 8, reelW + 16, reelH + 16, 16);
          ctx.fill();
        }

        // Metallic reel housing
        const boxGrad = ctx.createLinearGradient(0, -reelH * 0.5, 0, reelH * 0.5);
        if (locked) {
          boxGrad.addColorStop(0, '#181036');
          boxGrad.addColorStop(0.5, '#2b1b58');
          boxGrad.addColorStop(1, '#140c2c');
        } else {
          boxGrad.addColorStop(0, '#0a0718');
          boxGrad.addColorStop(0.5, '#191334');
          boxGrad.addColorStop(1, '#0a0718');
        }
        ctx.fillStyle = boxGrad;
        ctx.beginPath();
        ctx.roundRect(-reelW * 0.5, -reelH * 0.5, reelW, reelH, 14);
        ctx.fill();

        // Clip interior for scrolling / locked symbol
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-reelW * 0.5 + 5, -reelH * 0.5 + 5, reelW - 10, reelH - 10, 10);
        ctx.clip();

        if (locked && lockedSym) {
          const meta = SLOT_SYMBOL_META[lockedSym];
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.beginPath();
          ctx.arc(0, -8, 42, 0, Math.PI * 2);
          ctx.fill();
          const settleY = lockAge < 0.14 ? Math.sin((lockAge / 0.14) * Math.PI) * 7 : 0;
          this.drawIcon(lockedSym, 0, -10 + settleY, 34, meta.accent, true);

          // Crisp symbol name tag at bottom of locked reel
          ctx.font = '900 16px "ChakraPetch", sans-serif';
          ctx.fillStyle = meta.accent;
          ctx.fillText(meta.name, 0, reelH * 0.5 - 16);

          if (lockAge < 0.20) {
            const flashAlpha = (1 - lockAge / 0.20) * 0.55;
            ctx.fillStyle = `rgba(255, 255, 230, ${flashAlpha.toFixed(2)})`;
            ctx.fillRect(-reelW * 0.5, -reelH * 0.5, reelW, reelH);
          }
        } else {
          const phase = slot.reelPhases[i];
          const baseIdx = ((Math.floor(phase) % SLOT_SYMBOLS.length) + SLOT_SYMBOLS.length) % SLOT_SYMBOLS.length;
          const nextIdx = (baseIdx + 1) % SLOT_SYMBOLS.length;
          const frac = phase - Math.floor(phase);
          const span = 98;
          const symA = SLOT_SYMBOLS[baseIdx];
          const symB = SLOT_SYMBOLS[nextIdx];
          this.drawIcon(symA, 0, frac * span, 30, SLOT_SYMBOL_META[symA].accent, false);
          this.drawIcon(symB, 0, (frac - 1) * span, 30, SLOT_SYMBOL_META[symB].accent, false);
        }

        // Top & bottom curved reel shading
        const shadeTop = ctx.createLinearGradient(0, -reelH * 0.5, 0, -reelH * 0.5 + 22);
        shadeTop.addColorStop(0, 'rgba(4, 2, 12, 0.72)');
        shadeTop.addColorStop(1, 'rgba(4, 2, 12, 0)');
        ctx.fillStyle = shadeTop;
        ctx.fillRect(-reelW * 0.5, -reelH * 0.5, reelW, 22);

        const shadeBot = ctx.createLinearGradient(0, reelH * 0.5 - 22, 0, reelH * 0.5);
        shadeBot.addColorStop(0, 'rgba(4, 2, 12, 0)');
        shadeBot.addColorStop(1, 'rgba(4, 2, 12, 0.72)');
        ctx.fillStyle = shadeBot;
        ctx.fillRect(-reelW * 0.5, reelH * 0.5 - 22, reelW, 22);
        ctx.restore();

        // Reel bezel border
        ctx.strokeStyle = locked
          ? SLOT_SYMBOL_META[lockedSym!].accent
          : isNextToStop
            ? strobe
              ? '#ffe033'
              : '#38e8ff'
            : 'rgba(150, 200, 255, 0.36)';
        ctx.lineWidth = locked || isNextToStop ? 4.5 : 2.5;
        ctx.beginPath();
        ctx.roundRect(-reelW * 0.5, -reelH * 0.5, reelW, reelH, 14);
        ctx.stroke();

        if (locked) {
          ctx.fillStyle = '#0f0820';
          ctx.strokeStyle = '#39ff5a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(reelW * 0.5 - 16, -reelH * 0.5 + 16, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#39ff5a';
          ctx.font = '900 15px "ChakraPetch", sans-serif';
          ctx.fillText('✔', reelW * 0.5 - 16, -reelH * 0.5 + 17);
        }
        ctx.restore();
      }

      // Bottom interactive controls bar
      if (!allLocked) {
        this.drawKeyBadge(170, h - 30, '◀ FLIPPER IZQ', '#38e8ff');
        this.drawKeyBadge(w * 0.5, h - 30, `ESPACIO / ENTER · ¡FRENAR REEL ${slot.reelsLocked + 1}!`, '#ffe033');
        this.drawKeyBadge(w - 170, h - 30, 'FLIPPER DER ▶', '#38e8ff');
      } else if (slot.result) {
        ctx.font = '900 30px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe966';
        ctx.fillText(`★ ${slot.result.headline} · ${slot.result.rewardLabel} ★`, w * 0.5, h - 30, w - 72);
      }

      this.drawDotMatrixOverlay(ctx, w, h);
      this.texture.needsUpdate = true;
      return;
    }

    // 1.75. Classic Arcade 3-Initial High Score Entry Screen (when player qualifies for Top 5!)
    if (this.activeHighScoreEntry) {
      const hs = this.activeHighScoreEntry;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 12);
      this.drawBackdrop(ctx, w, h, pulse > 0.5 ? '#ffe033' : '#ff2e93', true);

      // Subtle central highlight panel framing the 3-initial entry zone
      const zoneW = 564;
      const zoneX = (w - zoneW) * 0.5;
      ctx.fillStyle = 'rgba(20, 10, 44, 0.72)';
      ctx.strokeStyle = 'rgba(255, 224, 51, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(zoneX, 16, zoneW, h - 32, 16);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.font = '900 32px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffe966';
      ctx.shadowColor = '#ff2e93';
      ctx.shadowBlur = 12;
      ctx.fillText(
        `🏆 RÉCORD #${hs.rank + 1} · ${hs.score.toLocaleString('es-419')} PTS 🏆`,
        w * 0.5,
        35,
        zoneW - 24
      );
      ctx.shadowBlur = 0;

      ctx.font = '800 18px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#7df3ff';
      ctx.fillText('INGRESÁ TUS 3 INICIALES', w * 0.5, 62, zoneW - 24);

      // 3 Huge Arcade Initial Letter Boxes tightly centered for portrait & desktop readability
      const boxW = 132;
      const boxH = 122;
      const gap = 28;
      const totalW = boxW * 3 + gap * 2;
      const startX = (w - totalW) * 0.5;
      const boxY = 84;

      for (let i = 0; i < 3; i++) {
        const bx = startX + i * (boxW + gap);
        const active = i === hs.cursor;
        const done = i < hs.cursor;
        const letter = String.fromCharCode(65 + hs.initials[i]);

        ctx.fillStyle = active
          ? 'rgba(255, 224, 51, 0.28)'
          : done
            ? 'rgba(57, 255, 90, 0.18)'
            : 'rgba(255, 255, 255, 0.08)';
        ctx.strokeStyle = active
          ? pulse > 0.5
            ? '#ffffff'
            : '#ffe033'
          : done
            ? '#39ff5a'
            : 'rgba(130, 190, 255, 0.42)';
        ctx.lineWidth = active ? 6 : 3;
        ctx.beginPath();
        ctx.roundRect(bx, boxY, boxW, boxH, 16);
        ctx.fill();
        ctx.stroke();

        // Up/Down cycle triangles on active slot
        if (active) {
          ctx.fillStyle = '#ffe033';
          ctx.beginPath();
          ctx.moveTo(bx + boxW * 0.5, boxY - 12);
          ctx.lineTo(bx + boxW * 0.5 - 14, boxY - 1);
          ctx.lineTo(bx + boxW * 0.5 + 14, boxY - 1);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(bx + boxW * 0.5, boxY + boxH + 12);
          ctx.lineTo(bx + boxW * 0.5 - 14, boxY + boxH + 1);
          ctx.lineTo(bx + boxW * 0.5 + 14, boxY + boxH + 1);
          ctx.closePath();
          ctx.fill();
        }

        ctx.font = '900 88px "ChakraPetch", sans-serif';
        ctx.fillStyle = active ? '#ffffff' : done ? '#9dffb0' : '#b8cee8';
        if (active) {
          ctx.shadowColor = '#ffe033';
          ctx.shadowBlur = 16;
        }
        ctx.fillText(letter, bx + boxW * 0.5, boxY + boxH * 0.5 + 5);
        ctx.shadowBlur = 0;
      }

      // Single crisp centered control hint that fits cleanly inside zoomed portrait & desktop view
      this.drawKeyBadge(w * 0.5, h - 28, '◀ IZQ / DER ▶: A-Z   ·   OK / ESPACIO: CONFIRMAR', '#ffe033');

      this.drawDotMatrixOverlay(ctx, w, h);
      this.texture.needsUpdate = true;
      return;
    }

    // 2. Title or Game Over attract screen (with Welcome, Provocative Tagline & Top 5 Leaderboard!)
    if (state.screen === 'title') {
      const hasLb = state.leaderboard.length > 0;
      const slideCount = hasLb ? 3 : 2;
      const cycle = Math.floor(this.elapsed / 4.0) % slideCount;
      if (cycle === 2 && hasLb) {
        this.renderLeaderboard(state, '🏆 TOP 5 COCINA POP X 🏆');
        return;
      }
      if (cycle === 1) {
        const pulse = Math.floor(this.elapsed * 3) % 2 === 0;
        this.renderIdle(
          'NO ES PARA TODOS COCINA POP X',
          pulse ? '★ SI SABÉS, ENTRÁS · INSERTÁ FICHA ★' : 'FAST FASHION FOOD · COMIDA CON ONDA',
          '#ff2e93',
          '#ffe033'
        );
        return;
      }
      const blink = Math.floor(this.elapsed * 2) % 2 === 0;
      this.renderIdle(
        'BIENVENIDO A COCINA POP X',
        blink ? 'FAST FASHION FOOD · COMIDA CON ONDA' : `RÉCORD: ${state.highScore.toLocaleString('es-419')} PTS · INSERTÁ FICHA`,
        '#38d8ff',
        '#7df3ff'
      );
      return;
    }

    if (state.screen === 'gameover' && !this.flashEvent) {
      if (state.leaderboard.length > 0) {
        this.renderLeaderboard(state, '🏆 TABLA DE RÉCORDS · TOP 5 🏆');
      } else {
        this.renderIdle('¡CIERRE DE COCINA!', `FINAL: ${state.score.toLocaleString('es-419')} PTS · PLATOS: ${state.dishesCompleted}`);
      }
      return;
    }

    // 3. Timed Flash Event Callout (Centralized Backbox Arcade Announcements + Charlie, Tali & El Crítico!)
    if (this.flashEvent) {
      const ev = this.flashEvent;
      const age = ev.maxTime - ev.timeLeft;
      const pop = age < 0.18 ? 0.86 + (age / 0.18) * 0.18 : 1.0 + Math.sin(this.elapsed * 14) * 0.02;
      this.drawBackdrop(ctx, w, h, ev.accent, true);

      // Subtle animated accent sweep band
      const sweep = ctx.createLinearGradient(0, 0, w, 0);
      sweep.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sweep.addColorStop(0.5, 'rgba(255, 210, 80, 0.12)');
      sweep.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sweep;
      ctx.fillRect(18, 18, w - 36, h - 36);

      const hasLeft = ev.speaker === 'CHARLIE' || ev.speaker === 'BOTH';
      const hasRight =
        ev.speaker === 'TALI' || ev.speaker === 'BOTH' || ev.speaker === 'CRITIC' || ev.speaker === 'JUDGE';

      if (hasLeft) {
        ctx.save();
        ctx.translate(106, 176);
        ctx.scale(0.76, 0.76);
        this.drawCharlie(ctx, 0, 0, this.elapsed, ev.mood);
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 18px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffe066';
        ctx.fillText('CHARLIE', 106, 240);
      }
      if (hasRight) {
        ctx.save();
        ctx.translate(w - 106, 176);
        ctx.scale(0.76, 0.76);
        if (ev.speaker === 'CRITIC') {
          this.drawCritic(ctx, 0, 0, this.elapsed, ev.mood);
        } else if (ev.speaker === 'JUDGE') {
          this.drawJudgeRenata(ctx, 0, 0, this.elapsed, ev.mood, state.tvMenuJudgeScoreText || '0/10');
        } else {
          this.drawTali(ctx, 0, 0, this.elapsed, ev.mood);
        }
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 18px "ChakraPetch", sans-serif';
        ctx.fillStyle = ev.speaker === 'CRITIC' ? '#ffd700' : ev.speaker === 'JUDGE' ? '#ff4d94' : '#00f5d4';
        ctx.fillText(
          ev.speaker === 'CRITIC' ? 'EL CRÍTICO' : ev.speaker === 'JUDGE' ? 'JUEZA RENATA' : 'TALI',
          w - 106,
          240
        );
      }

      const centerMaxW = hasLeft && hasRight ? 590 : hasLeft || hasRight ? 680 : w - 80;
      const centerX = hasLeft && !hasRight ? w * 0.56 : !hasLeft && hasRight ? w * 0.44 : w * 0.5;

      ctx.save();
      ctx.translate(centerX, h * 0.5);
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (ev.quote) {
        // High-contrast speaker quote pill at top of event
        const pillColor =
          ev.speaker === 'TALI'
            ? '#00f5d4'
            : ev.speaker === 'CRITIC'
              ? '#ffd700'
              : ev.speaker === 'JUDGE'
                ? '#ff5ca8'
                : '#ffcf33';
        const pillBg =
          ev.speaker === 'TALI'
            ? '#10142e'
            : ev.speaker === 'CRITIC' || ev.speaker === 'JUDGE'
              ? '#260b1c'
              : '#2b1018';
        ctx.font =
          ev.quote.length > 48
            ? '900 20px "ChakraPetch", sans-serif'
            : ev.quote.length > 36
              ? '900 23px "ChakraPetch", sans-serif'
              : '900 28px "ChakraPetch", sans-serif';
        const qw = Math.min(centerMaxW, ctx.measureText(ev.quote).width + 42);
        ctx.fillStyle = pillBg;
        ctx.strokeStyle = pillColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(-qw * 0.5, -108, qw, 48, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pillColor;
        ctx.fillText(ev.quote, 0, -83, centerMaxW - 24);

        // Big event title
        ctx.font = '900 58px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = ev.accent;
        ctx.shadowBlur = 16;
        ctx.fillText(ev.title, 0, -2, centerMaxW);
        ctx.shadowBlur = 0;

        // Crisp subtitle
        ctx.font = '800 34px "ChakraPetch", sans-serif';
        ctx.fillStyle = ev.accent;
        ctx.fillText(ev.subtitle, 0, 68, centerMaxW);
      } else {
        ctx.font = '900 60px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = ev.accent;
        ctx.shadowBlur = 18;
        ctx.fillText(ev.title, 0, -34, centerMaxW);
        ctx.shadowBlur = 0;

        ctx.font = '800 34px "ChakraPetch", sans-serif';
        ctx.fillStyle = ev.accent;
        ctx.fillText(ev.subtitle, 0, 48, centerMaxW);
      }
      ctx.restore();

      this.drawDotMatrixOverlay(ctx, w, h);
      this.texture.needsUpdate = true;
      return;
    }

    // 3.5. Special Live DMD Broadcast: "MENÚ SECRETO DE LA TELE"
    if (state.tvMenuActive) {
      const t = this.elapsed;
      const strobe = Math.sin(t * 10) > 0;
      this.drawBackdrop(ctx, w, h, strobe ? '#ffe033' : '#ff2e93', true);

      // Animated TV Studio Spotlights
      ctx.save();
      ctx.fillStyle = 'rgba(255, 224, 51, 0.08)';
      ctx.beginPath();
      ctx.moveTo(140, 14);
      ctx.lineTo(290 + Math.sin(t * 2.2) * 80, h - 14);
      ctx.lineTo(150 + Math.sin(t * 2.2) * 80, h - 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 46, 147, 0.08)';
      ctx.beginPath();
      ctx.moveTo(w - 140, 14);
      ctx.lineTo(w - 150 + Math.cos(t * 2.0) * 80, h - 14);
      ctx.lineTo(w - 290 + Math.cos(t * 2.0) * 80, h - 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Top broadcast bar
      ctx.fillStyle = '#24081c';
      ctx.fillRect(18, 16, w - 36, 36);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = '900 20px "ChakraPetch", sans-serif';
      ctx.fillStyle = strobe ? '#ff2a55' : '#ff7799';
      ctx.fillText('● EN VIVO', 30, 34);
      ctx.fillStyle = '#ffe966';
      ctx.fillText('MENÚ SECRETO DE LA TELE · CANAL GOURMET POP', 148, 34, 540);
      ctx.textAlign = 'right';
      const urgent = state.tvMenuTimeLeft <= 8.0;
      ctx.fillStyle = urgent && strobe ? '#ff2e63' : '#00f5d4';
      ctx.font = '900 24px "ChakraPetch", sans-serif';
      ctx.fillText(`⏱ ${state.tvMenuTimeLeft.toFixed(1)}S`, w - 30, 34);

      // Left: Charlie & Tali live debate mini-portrait; Right: Jueza Renata holding crazy score paddle!
      const debatePhase = Math.floor(t / 3.2) % 2;
      ctx.save();
      ctx.translate(92, 166);
      ctx.scale(0.68, 0.68);
      if (debatePhase === 0) {
        this.drawCharlie(ctx, 0, 0, t, 'argue');
      } else {
        this.drawTali(ctx, 0, 0, t, 'argue');
      }
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.font = '900 16px "ChakraPetch", sans-serif';
      ctx.fillStyle = debatePhase === 0 ? '#ffe066' : '#00f5d4';
      ctx.fillText(debatePhase === 0 ? 'CHARLIE' : 'TALI', 92, 224);

      ctx.save();
      ctx.translate(w - 102, 166);
      ctx.scale(0.70, 0.70);
      this.drawJudgeRenata(ctx, 0, 0, t, state.tvMenuJudgeScoreText.startsWith('0') || state.tvMenuJudgeScoreText.startsWith('-') ? 'argue' : 'highfive', state.tvMenuJudgeScoreText);
      ctx.restore();
      ctx.fillStyle = '#ff66aa';
      ctx.fillText('JUEZA RENATA', w - 102, 224);

      // Center panel: Secret Recipe + Current Target + Live Critique / Debate
      const tvRecipe = TV_SECRET_RECIPES[state.tvMenuRecipeIndex % TV_SECRET_RECIPES.length];
      const tvStep = tvRecipe.steps[state.tvMenuStepIndex];
      ctx.textAlign = 'center';
      ctx.font = '900 26px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffe966';
      ctx.fillText(`📺 ${tvRecipe.name.toUpperCase()}`, w * 0.5, 82, 560);

      // Judge critique pill
      const critText =
        state.tvMenuJudgeCritique ||
        'JUEZA RENATA: "¡SORPRENDEME, CHARLIE, O TE CLAVO UN CERO!"';
      ctx.fillStyle = '#200a24';
      ctx.strokeStyle = '#ff4d94';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(184, 102, w - 368, 38, 9);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 19px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(critText, w * 0.5, 121, w - 390);

      // Charlie vs Tali live argument line
      const argText =
        debatePhase === 0
          ? 'CHARLIE: "¡ES ALTA COCINA DEL FUTURO, RENATA NO ENTIENDE MI ARTE!"'
          : 'TALI: "¡DEJÁ EL CAVIAR DE ACETO Y TERMINÁ EL PLATO, BOLUDO!"';
      ctx.font = '800 18px "ChakraPetch", sans-serif';
      ctx.fillStyle = debatePhase === 0 ? '#ffe066' : '#7df3ff';
      ctx.fillText(argText, w * 0.5, 158, 560);

      // Bottom target bar + timer progress
      ctx.fillStyle = 'rgba(26, 10, 38, 0.94)';
      ctx.fillRect(172, 180, w - 344, 58);
      ctx.strokeStyle = '#ffe033';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(172, 180, w - 344, 58);
      ctx.font = '900 24px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(
        tvStep
          ? `PASO ${state.tvMenuStepIndex + 1}/3: ${tvStep.label.toUpperCase()} ➔ ${tvStep.hint.toUpperCase()}`
          : '★ ¡RECETA SECRETA CASI LISTA! ★',
        w * 0.5,
        204,
        w - 370
      );
      const pct = Math.max(0, Math.min(1, state.tvMenuTimeLeft / 28));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(184, 224, w - 368, 7);
      ctx.fillStyle = urgent ? '#ff2e63' : '#ffe033';
      ctx.fillRect(184, 224, (w - 368) * pct, 7);

      this.drawDotMatrixOverlay(ctx, w, h);
      this.texture.needsUpdate = true;
      return;
    }

    // 3.6. Special Live DMD Mode: "PEDIDOS EXPRESS" (3 rapid orders before kitchen closes!)
    if (state.expressOrdersActive) {
      const t = this.elapsed;
      const urgent = state.expressOrdersTimeLeft <= 7.0;
      const strobe = Math.sin(t * (urgent ? 18 : 12)) > 0;
      this.drawBackdrop(ctx, w, h, strobe ? '#ff3b00' : '#ffe033', true);

      // Header marquee
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = '900 28px "ChakraPetch", sans-serif';
      ctx.fillStyle = strobe ? '#fff580' : '#ff6b35';
      ctx.fillText('⚡ PEDIDOS EXPRESS · ¡CIERRA LA COCINA!', 32, 42, 620);

      ctx.textAlign = 'right';
      ctx.font = '900 42px "ChakraPetch", sans-serif';
      ctx.fillStyle = urgent && strobe ? '#ff2e63' : '#ffffff';
      ctx.fillText(`⏱ ${state.expressOrdersTimeLeft.toFixed(1)}S`, w - 32, 44);

      // Tali rushing Charlie on the right
      ctx.save();
      ctx.translate(w - 98, 174);
      ctx.scale(0.72, 0.72);
      this.drawTali(ctx, 0, 0, t, 'argue');
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.font = '900 16px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#00f5d4';
      ctx.fillText('TALI', w - 98, 234);

      // 3 Express Order Ticket Cards on the left/center
      const steps = state.expressOrdersTargetIndices.map(
        (idx) => EXPRESS_ORDER_POOL[idx % EXPRESS_ORDER_POOL.length]
      );
      const cardW = 226;
      const cardH = 88;
      const gap = 14;
      const startX = 32;
      const cardY = 74;
      for (let i = 0; i < 3; i++) {
        const s = steps[i];
        const done = i < state.expressOrdersCompleted;
        const active = i === state.expressOrdersCompleted;
        const cx = startX + i * (cardW + gap);
        ctx.fillStyle = done
          ? 'rgba(57, 255, 90, 0.22)'
          : active
            ? 'rgba(255, 95, 0, 0.28)'
            : 'rgba(255, 255, 255, 0.06)';
        ctx.strokeStyle = done ? '#39ff5a' : active ? (strobe ? '#ffe033' : '#ff3b00') : 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = active ? 4 : 2;
        ctx.beginPath();
        ctx.roundRect(cx, cardY, cardW, cardH, 10);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.font = '900 17px "ChakraPetch", sans-serif';
        ctx.fillStyle = done ? '#6bff88' : active ? '#ffe966' : '#aab8d0';
        ctx.fillText(done ? `✔ PEDIDO ${i + 1} LISTO` : `PEDIDO ${i + 1}/3`, cx + cardW * 0.5, cardY + 22);

        ctx.font = '900 20px "ChakraPetch", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(s ? s.label.toUpperCase() : 'EXPRESS', cx + cardW * 0.5, cardY + 48, cardW - 14);

        ctx.font = '800 16px "ChakraPetch", sans-serif';
        ctx.fillStyle = done ? '#9dffb0' : '#00f5ff';
        ctx.fillText(s ? `➔ ${s.hint.toUpperCase()}` : '', cx + cardW * 0.5, cardY + 72, cardW - 14);
      }

      // Tali's urgent callout bar + countdown progress
      const remaining = Math.max(0, state.expressOrdersTotal - state.expressOrdersCompleted);
      const rushQuote =
        remaining === 3
          ? 'TALI: "¡DALE CHARLIE, BAJAN LA PERSIANA! ¡3 PEDIDOS YA!"'
          : remaining === 2
            ? 'TALI: "¡BIEN, FALTAN DOS! ¡METELE TURBO A ESAS MANOS!"'
            : 'TALI: "¡ÚLTIMO PEDIDO ANTES DEL CIERRE! ¡CLAVALO YA!"';
      ctx.fillStyle = 'rgba(34, 10, 18, 0.94)';
      ctx.fillRect(32, 178, w - 216, 60);
      ctx.strokeStyle = urgent ? '#ff2e63' : '#ff9f1c';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(32, 178, w - 216, 60);
      ctx.textAlign = 'center';
      ctx.font = '900 22px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffe966';
      ctx.fillText(rushQuote, 32 + (w - 216) * 0.5, 202, w - 240);

      const ePct = Math.max(0, Math.min(1, state.expressOrdersTimeLeft / 22));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(46, 224, w - 244, 8);
      ctx.fillStyle = urgent ? '#ff2e63' : '#ffe033';
      ctx.fillRect(46, 224, (w - 244) * ePct, 8);

      this.drawDotMatrixOverlay(ctx, w, h);
      this.texture.needsUpdate = true;
      return;
    }

    // 3.7. Special Live DMD Mode: "CHARLIE DEL FUTURO" (Holograms & Year 3000 Tech!)
    if (state.futureChefActive) {
      const t = this.elapsed;
      const strobe = Math.sin(t * 11) > 0;
      this.drawBackdrop(ctx, w, h, strobe ? '#00f5ff' : '#b44dff', true);

      // Cyber holographic wireframe grid lines
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 245, 255, 0.16)';
      ctx.lineWidth = 1.5;
      const gridShift = (t * 42) % 48;
      for (let gx = 20 + gridShift; gx < w - 20; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 16);
        ctx.lineTo(gx, h - 16);
        ctx.stroke();
      }
      // Scanning laser line
      const scanY = 20 + ((t * 95) % (h - 40));
      ctx.strokeStyle = 'rgba(0, 245, 255, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(16, scanY);
      ctx.lineTo(w - 16, scanY);
      ctx.stroke();
      ctx.restore();

      // Left: Charlie with glowing cyan cyber visor; Right: Tali bringing him down to earth
      ctx.save();
      ctx.translate(98, 174);
      ctx.scale(0.72, 0.72);
      this.drawCharlie(ctx, 0, 0, t, 'highfive');
      // Glowing cyan futuristic visor over Charlie's eyes!
      ctx.fillStyle = 'rgba(0, 245, 255, 0.85)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-22, -42, 44, 13, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 16px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#00f5ff';
      ctx.fillText('CHEF 3000', 98, 234);

      ctx.save();
      ctx.translate(w - 98, 174);
      ctx.scale(0.72, 0.72);
      this.drawTali(ctx, 0, 0, t, 'argue');
      ctx.restore();
      ctx.fillStyle = '#ff6be6';
      ctx.fillText('TALI', w - 98, 234);

      // Center cyber telemetry
      ctx.font = '900 32px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#00f5ff';
      ctx.shadowColor = '#b44dff';
      ctx.shadowBlur = 12;
      ctx.fillText(`🛸 CHARLIE DEL FUTURO · ${state.futureChefTimeLeft.toFixed(1)}S`, w * 0.5, 48, 590);
      ctx.shadowBlur = 0;

      // Big Holo-Diana hit counter
      ctx.fillStyle = 'rgba(10, 18, 42, 0.90)';
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(216, 76, w - 432, 66, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 34px "ChakraPetch", sans-serif';
      ctx.fillStyle = state.futureChefHits >= state.futureChefGoal ? '#39ff5a' : '#ffe966';
      ctx.fillText(
        state.futureChefHits >= state.futureChefGoal
          ? `★ BONO CUÁNTICO +25K · HOLO x${state.futureChefHits} ★`
          : `PORTALES HOLOGRÁFICOS: ${state.futureChefHits}/${state.futureChefGoal}`,
        w * 0.5,
        109,
        w - 460
      );

      // Alternating Charlie del Futuro vs Tali down-to-earth quote
      const fPhase = Math.floor(t / 3.4) % 2;
      const fQuote =
        fPhase === 0
          ? 'CHARLIE: "¡SOY DEL AÑO 3000! ¡ESPUMA CUÁNTICA Y LÁSERES!"'
          : 'TALI: "¡VOLVETE AL AÑO 3000 Y CORTAME LAS PAPAS, CHARLIE!"';
      ctx.font = '800 20px "ChakraPetch", sans-serif';
      ctx.fillStyle = fPhase === 0 ? '#7df3ff' : '#ff85d0';
      ctx.fillText(fQuote, w * 0.5, 168, 580);

      // Countdown bar + score
      const fPct = Math.max(0, Math.min(1, state.futureChefTimeLeft / 18));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(216, 194, w - 432, 10);
      ctx.fillStyle = strobe ? '#00f5ff' : '#b44dff';
      ctx.fillRect(216, 194, (w - 432) * fPct, 10);

      ctx.font = '900 22px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`PTS: ${state.score.toLocaleString('es-419')} · ¡GOLPEÁ LOS HOLOGRAMAS!`, w * 0.5, 226, 580);

      this.drawDotMatrixOverlay(ctx, w, h);
      this.texture.needsUpdate = true;
      return;
    }

    // 4. Default Live Gameplay Telemetry on Backbox DMD (with Critic Boss, Night Delivery 3X, and Skill Shot!)
    const borderCol = state.criticActive
      ? '#ffd700'
      : state.nightDeliveryActive
        ? '#a855ff'
        : state.skillShotActive
          ? '#ffe033'
          : state.feverActive
            ? '#ff3b7f'
            : state.ingredientRainActive
              ? '#39ff5a'
              : state.dessertRampOpen
                ? '#ff6be6'
                : '#38d8ff';
    this.drawBackdrop(
      ctx,
      w,
      h,
      borderCol,
      state.criticActive ||
        state.nightDeliveryActive ||
        state.skillShotActive ||
        state.feverActive ||
        state.ingredientRainActive ||
        state.dessertRampOpen
    );

    ctx.textBaseline = 'middle';
    const recipe = RECIPES[state.recipeIndex % RECIPES.length];
    const step = recipe.steps[state.recipeStepIndex];
    const stepNum = Math.min(recipe.steps.length, state.recipeStepIndex + 1);
    const effMult = state.multiplier * (state.feverActive ? 2 : 1) * (state.nightDeliveryActive ? 3 : 1);

    // Top-left chef team & streak status badge
    ctx.textAlign = 'left';
    ctx.font = '800 19px "ChakraPetch", sans-serif';
    if (state.criticActive) {
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`⭐ JEFE: EL CRÍTICO DE LA GUÍA · VIP ${state.criticStepIndex}/3`, 34, 38);
    } else if (state.nightDeliveryActive) {
      ctx.fillStyle = '#00f5ff';
      ctx.fillText(`🌙 DELIVERY NOCTURNO ACTIVO · ¡TODOS LOS PUNTOS X3!`, 34, 38);
    } else if (state.skillShotActive) {
      ctx.fillStyle = '#ffe033';
      ctx.fillText(`🎯 TIRO DE PRECISIÓN · ¡PEGALE AL CARRIL ILUMINADO!`, 34, 38);
    } else if (state.combo >= 4) {
      ctx.fillStyle = '#39ff5a';
      ctx.fillText(`🔥 ¡IMPARABLE! RACHA x${state.combo}/7 · ¡CASI FIEBRE!`, 34, 38);
    } else if (state.combo >= 2) {
      ctx.fillStyle = '#ffe066';
      ctx.fillText(`✨ ¡VAS BIEN! RACHA x${state.combo}/7`, 34, 38);
    } else if (state.dishesCompleted > 0 && state.dishesCompleted % 2 === 1) {
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`PLATOS: ${state.dishesCompleted} · ⭐ ¡1 PLATO MÁS PARA EL CRÍTICO!`, 34, 38);
    } else {
      ctx.fillStyle = '#7df3ff';
      ctx.fillText(`PLATOS LISTOS: ${state.dishesCompleted} · CHARLIE & TALI`, 34, 38);
    }

    // Big crisp arcade score
    ctx.font = '900 70px "ChakraPetch", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = borderCol;
    ctx.shadowBlur = 10;
    ctx.fillText(state.score.toLocaleString('es-419'), 34, 110);
    ctx.shadowBlur = 0;

    // Right status block: Active mode timer OR Service Multiball progress & Multiplier
    ctx.textAlign = 'right';
    if (state.criticActive) {
      const urgent = state.criticTimeLeft <= 8.0;
      ctx.font = '900 36px "ChakraPetch", sans-serif';
      ctx.fillStyle = urgent && Math.sin(this.elapsed * 16) > 0 ? '#ff2e63' : '#ffd700';
      ctx.fillText(`🚨 CRÍTICO · ${state.criticTimeLeft.toFixed(1)}S`, w - 34, 62);
      const cW = 330;
      const cX = w - 34 - cW;
      const cPct = Math.max(0, Math.min(1, state.criticTimeLeft / 28));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(cX, 96, cW, 13);
      ctx.fillStyle = urgent ? '#ff2e63' : '#ffd700';
      ctx.fillRect(cX, 96, cW * cPct, 13);
      ctx.font = '800 21px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ff99cc';
      ctx.fillText(`JACKPOT +50,000 · BOLAS: ${state.ballsLeft}`, w - 34, 136);
    } else if (state.nightDeliveryActive) {
      ctx.font = '900 34px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#00f5ff';
      ctx.fillText(`🌙 NOCTURNO 3X · ${state.nightDeliveryTimeLeft.toFixed(1)}S`, w - 34, 62);
      const nW = 330;
      const nX = w - 34 - nW;
      const nPct = Math.max(0, Math.min(1, state.nightDeliveryTimeLeft / 16));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(nX, 96, nW, 13);
      ctx.fillStyle = '#a855ff';
      ctx.fillRect(nX, 96, nW * nPct, 13);
      ctx.font = '800 21px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffe066';
      ctx.fillText(`MULTI TOTAL: X${effMult} · BOLAS: ${state.ballsLeft}`, w - 34, 136);
    } else if (state.skillShotActive) {
      const lane = TOP_ROLLOVERS[state.skillShotLaneIndex];
      ctx.font = '900 34px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffe033';
      ctx.fillText(`🎯 SKILL SHOT · ${state.skillShotTimeLeft.toFixed(1)}S`, w - 34, 62);
      const sW = 330;
      const sX = w - 34 - sW;
      const sPct = Math.max(0, Math.min(1, state.skillShotTimeLeft / 4.2));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(sX, 96, sW, 13);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(sX, 96, sW * sPct, 13);
      ctx.font = '800 21px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#7df3ff';
      ctx.fillText(`CARRIL "${lane?.label ?? 'O'}" · +25,000 PTS DIRECTOS`, w - 34, 136);
    } else if (state.feverActive) {
      ctx.font = '900 36px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ff5ca8';
      ctx.fillText(`🔥 FIEBRE 2X · ${state.feverTimeLeft.toFixed(1)}S`, w - 34, 62);
      const fW = 330;
      const fX = w - 34 - fW;
      const fPct = Math.max(0, Math.min(1, state.feverTimeLeft / 14));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(fX, 96, fW, 13);
      ctx.fillStyle = '#ffe033';
      ctx.fillRect(fX, 96, fW * fPct, 13);
      ctx.font = '800 21px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#7df3ff';
      const rainTag = state.ingredientRainActive ? ` · 🌧️ ${Math.ceil(state.ingredientRainTimeLeft)}S` : '';
      ctx.fillText(`BOLAS: ${state.ballsLeft} · OLLA: ${state.lockedBalls}/3${rainTag}`, w - 34, 136);
    } else if (state.ingredientRainActive) {
      ctx.font = '900 34px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#39ff5a';
      ctx.fillText(`🌧️ LLUVIA · ${state.ingredientRainTimeLeft.toFixed(1)}S`, w - 34, 62);
      const rW = 330;
      const rX = w - 34 - rW;
      const rPct = Math.max(0, Math.min(1, state.ingredientRainTimeLeft / 12));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(rX, 96, rW, 13);
      ctx.fillStyle = '#39ff5a';
      ctx.fillRect(rX, 96, rW * rPct, 13);
      ctx.font = '800 21px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ffe066';
      ctx.fillText(`COMBO LLUVIA: x${state.ingredientRainCombo} · BOLAS: ${state.ballsLeft}`, w - 34, 136);
    } else if (state.dessertRampOpen) {
      ctx.font = '900 34px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#ff77cc';
      ctx.fillText('🍰 POSTRE: ¡RAMPA IZQ!', w - 34, 68);
      ctx.font = '800 22px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#7df3ff';
      ctx.fillText(`X${effMult} · BOLAS: ${state.ballsLeft} · OLLA: ${state.lockedBalls}/3`, w - 34, 122);
    } else {
      ctx.font = '900 36px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#7df3ff';
      ctx.fillText(`X${effMult} · BOLAS: ${state.ballsLeft}`, w - 34, 68);
      ctx.font = '800 22px "ChakraPetch", sans-serif';
      ctx.fillStyle = state.lockedBalls >= 2 || state.serviceProgress >= 2 ? '#ffe033' : state.lockedBalls > 0 || state.serviceProgress > 0 ? '#a8d8ff' : '#8b95b5';
      ctx.fillText(
        state.lockedBalls >= 2
          ? '🔒 ¡OLLA 2/3 · 1 MÁS PARA MULTIBALL!'
          : state.lockedBalls > 0
            ? `🔒 OLLA ${state.lockedBalls}/3 · SERVICIO ${state.serviceProgress}/3`
            : state.serviceProgress >= 2
              ? '⚡ ¡SERVICIO 2/3 · FALTA 1 AGUJERO!'
              : `OLLA ${state.lockedBalls}/3 · SERVICIO ${state.serviceProgress}/3`,
        w - 34,
        122
      );
    }

    // Bottom command bar: Unmistakable Objective + Target Direction
    ctx.fillStyle = state.criticActive ? 'rgba(42, 12, 24, 0.94)' : 'rgba(20, 16, 46, 0.90)';
    ctx.fillRect(24, 174, w - 48, 68);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(24, 174, w - 48, 68);

    ctx.textAlign = 'center';
    ctx.font = '900 28px "ChakraPetch", sans-serif';
    ctx.fillStyle = '#ffffff';
    let nextText: string;
    if (state.criticActive) {
      const seq = CRITIC_VIP_SEQUENCES[state.criticDefeatedCount % CRITIC_VIP_SEQUENCES.length];
      const cStep = seq[state.criticStepIndex];
      nextText = cStep
        ? `⭐ PLATO VIP [${state.criticStepIndex + 1}/3]: ${cStep.label.toUpperCase()} ➔ ${cStep.hint.toUpperCase()}`
        : '⭐ ¡PLATO VIP CASI LISTO!';
    } else if (state.skillShotActive) {
      const lane = TOP_ROLLOVERS[state.skillShotLaneIndex];
      nextText = `🎯 TIRO DE PRECISIÓN: APUNTÁ AL CARRIL "${lane?.label ?? 'O'}" SUPERIOR (+25,000 PTS)`;
    } else {
      nextText = step
        ? `OBJETIVO [${stepNum}/${recipe.steps.length}]: ${step.ingredient.toUpperCase()} ➔ ${step.hint.toUpperCase()}`
        : `¡PLATO ${recipe.name.toUpperCase()} CASI LISTO!`;
    }
    ctx.fillText(nextText, w * 0.5, 208, w - 76);

    this.drawDotMatrixOverlay(ctx, w, h);
    this.texture.needsUpdate = true;
  }

  private renderLeaderboard(state: PinballState, heading: string): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.drawBackdrop(ctx, w, h, '#ffe033', true);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 30px "ChakraPetch", sans-serif';
    ctx.fillStyle = '#ffe966';
    ctx.shadowColor = '#ff2e93';
    ctx.shadowBlur = 10;
    ctx.fillText(heading, w * 0.5, 36);
    ctx.shadowBlur = 0;

    const entries = state.leaderboard.slice(0, 5);
    const startY = 74;
    const rowH = 35;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const ry = startY + i * rowH;
      const isHighlight = state.screen === 'gameover' && i === state.highScoreRank;

      ctx.fillStyle = isHighlight ? 'rgba(255, 224, 51, 0.22)' : 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.roundRect(120, ry - 14, w - 240, 29, 6);
      ctx.fill();
      if (isHighlight) {
        ctx.strokeStyle = '#ffe033';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.font = '900 22px "ChakraPetch", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = i === 0 ? '#ffd700' : isHighlight ? '#ffffff' : '#ffcf56';
      ctx.fillText(`#${i + 1}`, 144, ry + 1);

      ctx.fillStyle = isHighlight ? '#ffe966' : '#7df3ff';
      ctx.fillText(e.initials, 232, ry + 1);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${e.score.toLocaleString('es-419')} PTS`, w - 144, ry + 1);
    }

    this.drawDotMatrixOverlay(ctx, w, h);
    this.texture.needsUpdate = true;
  }
}
