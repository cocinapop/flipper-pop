import type { TrophyDynamicAward, TrophyTriggerKind } from './trophies';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type MusicMode = 'normal' | 'service' | 'tv_menu' | 'future' | 'night' | 'urgent';

export type TargetZoneId =
  | 'left_lane'
  | 'bumpers'
  | 'right_ramp'
  | 'left_targets'
  | 'left_ramp'
  | 'right_targets'
  | 'top_orbit';

export type ScoopHoleId = 'pasa_platos' | 'tubo_pedidos';

export interface RecipeStep {
  ingredient: string;
  target: TargetZoneId;
  hint: string;
}

export interface RecipeDef {
  id: string;
  name: string;
  voiceKey:
    | 'chef_burger'
    | 'chef_pizza'
    | 'chef_hotdog'
    | 'chef_milanesa'
    | 'chef_empanadas'
    | 'chef_papas'
    | 'chef_choripan'
    | 'chef_lomito'
    | 'chef_fugazzeta'
    | 'chef_churros';
  bonus: number;
  steps: RecipeStep[];
}

export interface LeaderboardEntry {
  initials: string;
  score: number;
  dishes: number;
}

export interface CriticStep {
  label: string;
  target: TargetZoneId;
  hint: string;
}

export const CRITIC_VIP_SEQUENCES: readonly CriticStep[][] = [
  [
    { label: 'Entrada Gourmet', target: 'left_ramp', hint: 'Rampa Izq' },
    { label: 'Salteado Flambeado', target: 'bumpers', hint: 'Parachoques' },
    { label: 'Emplatado VIP', target: 'right_ramp', hint: 'Rampa Der' },
  ],
  [
    { label: 'Carpaccio Express', target: 'left_targets', hint: 'Objetivos Izq' },
    { label: 'Salsa Secreta', target: 'top_orbit', hint: 'Carril Superior' },
    { label: 'Postre de Autor', target: 'right_targets', hint: 'Objetivos Der' },
  ],
];

export interface TvSecretRecipeDef {
  id: string;
  name: string;
  bonus: number;
  steps: CriticStep[];
}

export const TV_SECRET_RECIPES: readonly TvSecretRecipeDef[] = [
  {
    id: 'caesar_caviar',
    name: 'Caesar Reversionada con Caviar de Aceto',
    bonus: 35000,
    steps: [
      { label: 'Caviar de Aceto', target: 'left_ramp', hint: 'Rampa Izq' },
      { label: 'Crutón Flotante', target: 'bumpers', hint: 'Parachoques' },
      { label: 'Emulsión de Anchoa', target: 'right_ramp', hint: 'Rampa Der' },
    ],
  },
  {
    id: 'espuma_chori',
    name: 'Espuma de Choripán Futurista',
    bonus: 38000,
    steps: [
      { label: 'Aire de Chimichurri', target: 'left_targets', hint: 'Objetivos Izq' },
      { label: 'Esfera de Chori', target: 'bumpers', hint: 'Parachoques' },
      { label: 'Crujiente de Pan', target: 'top_orbit', hint: 'Carril Superior' },
    ],
  },
  {
    id: 'mila_mate',
    name: 'Milanesa Deconstruida en Humo de Mate',
    bonus: 40000,
    steps: [
      { label: 'Bruma de Yerba', target: 'right_targets', hint: 'Objetivos Der' },
      { label: 'Lámina de Muzza', target: 'left_ramp', hint: 'Rampa Izq' },
      { label: 'Polvo de Napolitana', target: 'right_ramp', hint: 'Rampa Der' },
    ],
  },
];

export interface TvJudgeCritique {
  scoreBadge: string;
  critique: string;
  pointsDelta: number;
  accent: string;
  mood: 'argue' | 'highfive' | 'ouch';
}

export const TV_JUDGE_CRITIQUES: readonly TvJudgeCritique[] = [
  {
    scoreBadge: '0/10',
    critique: 'JUEZA RENATA: "0/10 ¡ESO NO ES UNA CAESAR, CHARLIE!"',
    pointsDelta: -500,
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    scoreBadge: '11/10',
    critique: 'JUEZA RENATA: "11/10 ¡BRILLANTE LOCURA! ¡+10.000 PTS DE JURADO!"',
    pointsDelta: 10000,
    accent: '#ffe033',
    mood: 'highfive',
  },
  {
    scoreBadge: '-500',
    critique: 'JUEZA RENATA: "-500 PTS POR PASPADO ¡VICKY, TRAÉ AGUA!"',
    pointsDelta: -500,
    accent: '#ff3b7f',
    mood: 'ouch',
  },
  {
    scoreBadge: '10/10',
    critique: 'JUEZA RENATA: "10/10 ¡CAVIAR DE ACETO GENIAL! ¡+8.000 PTS!"',
    pointsDelta: 8000,
    accent: '#00f5d4',
    mood: 'highfive',
  },
  {
    scoreBadge: '2/10',
    critique: 'JUEZA RENATA: "2/10 ¡DEMASIADA ESPUMA, CHEF! +2.222 PTS LOCOS"',
    pointsDelta: 2222,
    accent: '#ff9f1c',
    mood: 'argue',
  },
  {
    scoreBadge: '99/10',
    critique: 'JUEZA RENATA: "99/10 ¡VICKY, NO ENTIENDO NADA PERO ME ENCANTA!"',
    pointsDelta: 12000,
    accent: '#ffe033',
    mood: 'highfive',
  },
];

export const EXPRESS_ORDER_POOL: readonly CriticStep[] = [
  { label: 'Doble Cheddar al Toque', target: 'left_ramp', hint: 'Rampa Izq' },
  { label: 'Chori Express', target: 'bumpers', hint: 'Parachoques' },
  { label: 'Papas Turbo', target: 'right_ramp', hint: 'Rampa Der' },
  { label: 'Milanga Relámpago', target: 'left_targets', hint: 'Objetivos Izq' },
  { label: 'Empanadas Voladoras', target: 'right_targets', hint: 'Objetivos Der' },
  { label: 'Lomito al Vuelo', target: 'top_orbit', hint: 'Carril Superior' },
];

export interface PinballState {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  ballsLeft: number;
  activeBalls: number;
  multiplier: number;
  feverActive: boolean;
  feverTimeLeft: number;
  serviceModeActive: boolean;
  serviceProgress: number;
  dmdFlipped: boolean;
  dessertRampOpen: boolean;
  dessertProgress: number;
  dishesCompleted: number;
  recipeIndex: number;
  recipeStepIndex: number;
  combo: number;
  inShooterLane: boolean;
  plungerPower: number;
  cartActive: boolean;
  dmdChoiceActive: boolean;
  dmdChoiceIndex: number;
  slotActive: boolean;
  slotReelsLocked: number;
  introActive: boolean;
  introStage: number;
  musicMode: MusicMode;
  inRamp: boolean;
  inScoop: boolean;
  ingredientRainActive: boolean;
  ingredientRainTimeLeft: number;
  ingredientRainCombo: number;
  criticActive: boolean;
  criticTimeLeft: number;
  criticStepIndex: number;
  criticDefeatedCount: number;
  nightDeliveryActive: boolean;
  nightDeliveryTimeLeft: number;
  tvMenuActive: boolean;
  tvMenuTimeLeft: number;
  tvMenuRecipeIndex: number;
  tvMenuStepIndex: number;
  tvMenuJudgeScoreText: string;
  tvMenuJudgeCritique: string;
  tvMenuCompletedCount: number;
  expressOrdersActive: boolean;
  expressOrdersTimeLeft: number;
  expressOrdersCompleted: number;
  expressOrdersTotal: number;
  expressOrdersTargetIndices: number[];
  expressOrdersWonCount: number;
  futureChefActive: boolean;
  futureChefTimeLeft: number;
  futureChefHits: number;
  futureChefGoal: number;
  futureChefBonusClaimed: boolean;
  skillShotActive: boolean;
  skillShotLaneIndex: number;
  skillShotTimeLeft: number;
  highScoreEntryActive: boolean;
  highScoreRank: number;
  leaderboard: LeaderboardEntry[];
  hapticsEnabled: boolean;
  lockedBalls: number;
  lockEjecting: boolean;
  skilletActive: boolean;
  skilletPhase: 'hidden' | 'rising' | 'open' | 'cooking' | 'ejecting' | 'lowering';
  skilletBallsInside: number;
  drainBarrierActive: boolean;
  drainBarrierTimeLeft: number;
  unlockedTrophies: TrophyDynamicAward[];
  runTrophyAwarded: TrophyDynamicAward | null;
  player: { x: number; y: number; z: number; vx: number; vz: number };
}

export interface GameHandle {
  state: PinballState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  skipIntro(): void;
  launch(power?: number): void;
  triggerTarget(zone: TargetZoneId): void;
  triggerDmdChoice(): void;
  triggerSlotBonus?(optionId?: string): void;
  stopSlotReel?(): void;
  triggerRamp(id?: 'left_ramp' | 'right_ramp', speedNorm?: number): void;
  triggerScoop(id?: ScoopHoleId): void;
  triggerServiceMode(): void;
  triggerBallLock?(): void;
  triggerSkilletPop?(captureBall?: boolean): void;
  triggerDrainBarrier?(duration?: number): void;
  triggerIngredientRain?(): void;
  triggerCriticBoss?(): void;
  triggerNightDelivery?(): void;
  triggerTvSecretMenu?(): void;
  triggerExpressOrders?(): void;
  triggerFutureChef?(): void;
  triggerFutureHoloHit?(): void;
  triggerSkillShot?(): void;
  triggerGameOver?(score?: number): void;
  unlockTrophy?(trigger: TrophyTriggerKind): TrophyDynamicAward | null;
  toggleHaptics?(): boolean;
  triggerBumperHit?(index?: number): void;
  triggerBanter?(
    kind?:
      | 'tali_lechuga'
      | 'charlie_corte'
      | 'charlie_queme'
      | 'tali_fuego'
      | 'tali_plancha'
      | 'charlie_aceite'
      | 'tali_comandas'
      | 'tali_papas'
      | 'charlie_choca'
      | 'charlie_azucar'
      | 'tali_cebolla'
      | 'charlie_mate'
      | 'tali_mesa_ocho'
      | 'charlie_pimienta'
      | 'tali_cracks'
      | 'tali_puta_madre'
      | 'tali_plato_piso'
      | 'tali_quemaste'
      | 'tali_que_mierda'
      | 'charlie_puta_madre'
      | 'charlie_pelotas'
      | 'charlie_cagada'
      | 'charlie_carajo'
      | 'tali_boludo_bola'
      | 'charlie_culpa_tali'
      | 'tali_manos_manteca'
      | 'charlie_andate_cagar'
      | 'tali_ni_una_empanada'
      | 'charlie_sarten_cabeza'
      | 'tali_che_genio'
      | 'charlie_delivery_moto'
      | 'tali_chiste_carbon'
      | 'tali_chiste_teflon'
      | 'tali_chiste_microondas'
      | 'tali_chiste_huevo'
      | 'tali_chiste_ceniza'
      | 'tali_chiste_colador'
      | 'facu_profesor'
      | 'todo_dulce_cupcake'
      | 'todo_dulce_merengue'
      | 'facu_manga_pastelera'
      | 'tali_dale_todo_dulce'
      | 'charlie_reprobada_facu'
      | 'tali_todo_dulce_postre'
      | 'reina_servicio'
      | 'chamuyo_barra'
      | 'anecdota_burrito'
      | 'anecdota_mandonas'
      | 'anecdota_dinamita'
      | 'anecdota_embrion'
      | 'maestro_siete_fuegos'
      | 'tele_jurado_diez'
      | 'tele_conductora_caviar'
      | 'futuro_tecnicas'
      | 'futuro_espuma'
  ): void;
  setVisualMode?(mode: 'normal' | 'fever' | 'service' | 'dessert' | 'rain' | 'night' | 'critic' | 'tv_menu' | 'express' | 'future'): void;
  getFlippers?(): {
    leftAngle: number;
    rightAngle: number;
    leftActive: boolean;
    rightActive: boolean;
    leftPressed?: boolean;
    rightPressed?: boolean;
  };
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export const RECIPES: RecipeDef[] = [
  {
    id: 'burger',
    name: 'Hamburguesa Clásica',
    voiceKey: 'chef_burger',
    bonus: 2500,
    steps: [
      { ingredient: 'Pan Dorado', target: 'left_targets', hint: 'Objetivos Izq' },
      { ingredient: 'Carne a la Plancha', target: 'bumpers', hint: 'Parachoques' },
      { ingredient: 'Queso Fundido', target: 'right_ramp', hint: 'Rampa Der' },
    ],
  },
  {
    id: 'pizza',
    name: 'Pizza Suprema',
    voiceKey: 'chef_pizza',
    bonus: 3000,
    steps: [
      { ingredient: 'Masa Crujiente', target: 'left_ramp', hint: 'Rampa Izq' },
      { ingredient: 'Salsa de Tomate', target: 'right_targets', hint: 'Objetivos Der' },
      { ingredient: 'Pepperoni Picante', target: 'bumpers', hint: 'Parachoques' },
    ],
  },
  {
    id: 'hotdog',
    name: 'Hot Dog Especial',
    voiceKey: 'chef_hotdog',
    bonus: 3500,
    steps: [
      { ingredient: 'Salchicha Grill', target: 'right_ramp', hint: 'Rampa Der' },
      { ingredient: 'Mostaza Pop', target: 'left_targets', hint: 'Objetivos Izq' },
      { ingredient: 'Cebolla Caramelizada', target: 'top_orbit', hint: 'Carril Superior' },
    ],
  },
  {
    id: 'milanesa',
    name: 'Milanesa Napolitana',
    voiceKey: 'chef_milanesa',
    bonus: 4000,
    steps: [
      { ingredient: 'Milanesa Crocante', target: 'bumpers', hint: 'Parachoques' },
      { ingredient: 'Salsa y Jamón', target: 'left_ramp', hint: 'Rampa Izq' },
      { ingredient: 'Muzzarella Gratinada', target: 'right_targets', hint: 'Objetivos Der' },
    ],
  },
  {
    id: 'empanadas',
    name: 'Empanadas Criollas',
    voiceKey: 'chef_empanadas',
    bonus: 4200,
    steps: [
      { ingredient: 'Repulgue Maestro', target: 'left_targets', hint: 'Objetivos Izq' },
      { ingredient: 'Relleno Jugoso', target: 'top_orbit', hint: 'Carril Superior' },
      { ingredient: 'Horno de Barro', target: 'right_ramp', hint: 'Rampa Der' },
    ],
  },
  {
    id: 'papas_cheddar',
    name: 'Papas Cheddar Pop',
    voiceKey: 'chef_papas',
    bonus: 3800,
    steps: [
      { ingredient: 'Corte Bastón', target: 'right_targets', hint: 'Objetivos Der' },
      { ingredient: 'Fritura Dorada', target: 'left_ramp', hint: 'Rampa Izq' },
      { ingredient: 'Cheddar y Panceta', target: 'bumpers', hint: 'Parachoques' },
    ],
  },
  {
    id: 'choripan',
    name: 'Choripán de Cancha',
    voiceKey: 'chef_choripan',
    bonus: 4500,
    steps: [
      { ingredient: 'Pan Francés Crocante', target: 'top_orbit', hint: 'Carril Superior' },
      { ingredient: 'Chori a las Brasas', target: 'bumpers', hint: 'Parachoques' },
      { ingredient: 'Chimichurri Bravo', target: 'left_ramp', hint: 'Rampa Izq' },
    ],
  },
  {
    id: 'lomito',
    name: 'Lomito Completo',
    voiceKey: 'chef_lomito',
    bonus: 5000,
    steps: [
      { ingredient: 'Lomo a la Plancha', target: 'left_targets', hint: 'Objetivos Izq' },
      { ingredient: 'Jamón y Queso', target: 'right_targets', hint: 'Objetivos Der' },
      { ingredient: 'Huevo a Caballo', target: 'bumpers', hint: 'Parachoques' },
      { ingredient: 'Mayonesa Casera', target: 'right_ramp', hint: 'Rampa Der' },
    ],
  },
  {
    id: 'fugazzeta',
    name: 'Fugazzeta Rellena',
    voiceKey: 'chef_fugazzeta',
    bonus: 4800,
    steps: [
      { ingredient: 'Doble Muzzarella', target: 'right_ramp', hint: 'Rampa Der' },
      { ingredient: 'Cebolla Dorada', target: 'top_orbit', hint: 'Carril Superior' },
      { ingredient: 'Toque de Orégano', target: 'left_targets', hint: 'Objetivos Izq' },
    ],
  },
  {
    id: 'churros',
    name: 'Churros con Dulce de Leche',
    voiceKey: 'chef_churros',
    bonus: 5200,
    steps: [
      { ingredient: 'Masa Calentita', target: 'left_ramp', hint: 'Rampa Izq' },
      { ingredient: 'Fritura Crujiente', target: 'bumpers', hint: 'Parachoques' },
      { ingredient: 'Lluvia de Azúcar', target: 'top_orbit', hint: 'Carril Superior' },
      { ingredient: 'Dulce de Leche Full', target: 'right_targets', hint: 'Objetivos Der' },
    ],
  },
];
