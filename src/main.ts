import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { PinballAudio, type ChefVoiceKey } from './audio';
import { BackboxDMD, type DmdOption, type SlotPrizeResult, type SlotSymbol } from './dmd';
import { PinballHaptics } from './haptics';
import { PinballHUD } from './hud';
import { FutureChefManager, type FutureHoloHitEvent } from './futureChef';
import { IngredientRainManager } from './ingredientRain';
import { BALL_LOCK_POS, BUMPERS, CART_TRACK_Z, DRAIN_BARRIER_POS, PLAYFIELD_CENTER_X, SCOOP_HOLES, SHOOTER_CENTER_X, SKILLET_POP_POS, STANDUP_TARGETS, TABLE_TILT_RAD, TARGET_BEACONS, TOP_ROLLOVERS } from './layout';
import { KitchenParticles } from './particles';
import { PinballPhysics, type SkilletPhase } from './physics';
import { warmupShaders } from './shaderWarmup';
import { buildPinballScene, drawBallLockStatusPlaque, type BuiltTable } from './tableBuilder';
import {
  buildDynamicTrophyAward,
  sanitizeSavedTrophies,
  type TrophyDynamicAward,
  type TrophyTriggerKind,
} from './trophies';
import {
  CRITIC_VIP_SEQUENCES,
  EXPRESS_ORDER_POOL,
  RECIPES,
  TV_JUDGE_CRITIQUES,
  TV_SECRET_RECIPES,
  type LeaderboardEntry,
  type MusicMode,
  type PinballState,
  type ScoopHoleId,
  type TargetZoneId,
} from './types';

const FEVER_DURATION = 14.0;
const INTRO_DURATION = 6.80;
const SERVICE_TARGET_HITS = 3;
const INGREDIENT_RAIN_DURATION = 12.0;
const BUMPER_RAIN_THRESHOLD = 10;
const CRITIC_DURATION = 28.0;
const CRITIC_DISHES_INTERVAL = 2;
const CRITIC_JACKPOT = 50000;
const NIGHT_DELIVERY_DURATION = 16.0;
const RAMP_DELIVERY_THRESHOLD = 5;
const TV_MENU_DURATION = 28.0;
const TV_MENU_COOLDOWN = 42.0;
const TV_TARGET_THRESHOLD = 7;
const EXPRESS_ORDERS_DURATION = 22.0;
const EXPRESS_ORDERS_BONUS = 30000;
const EXPRESS_COOLDOWN = 38.0;
const FUTURE_CHEF_DURATION = 18.0;
const FUTURE_CHEF_BONUS = 25000;
const FUTURE_COOLDOWN = 40.0;
const SKILL_SHOT_DURATION = 4.2;
const SKILL_SHOT_BONUS = 25000;
const MODE_BREATHING_COOLDOWN = 5.5;
const SLOT_COOLDOWN = 36.0;
const RAIN_COOLDOWN = 30.0;
const NIGHT_COOLDOWN = 36.0;
const SKILLET_COOLDOWN = 22.0;
const SCOOP_SERVICE_COOLDOWN = 11.0;
const MULTIBALL_COOLDOWN = 28.0;
const LEADERBOARD_STORAGE_KEY = 'cocina_pop_x_leaderboard_v1';
const TROPHY_COLLECTION_STORAGE_KEY = 'cocina_pop_x_trophies_v1';

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { initials: 'CHL', score: 45000, dishes: 4 },
  { initials: 'TAL', score: 32000, dishes: 3 },
  { initials: 'POP', score: 22000, dishes: 2 },
  { initials: 'MIL', score: 14000, dishes: 1 },
  { initials: 'PAN', score: 8000, dishes: 1 },
];

interface KitchenBanterLine {
  voice: ChefVoiceKey;
  speaker: 'CHARLIE' | 'TALI' | 'BOTH';
  title: string;
  quote: string;
  accent: string;
  mood?: 'normal' | 'ouch' | 'slip' | 'argue' | 'highfive' | 'sneeze';
  extraSfx?: 'cook_knife_chop';
  reply?: Omit<KitchenBanterLine, 'reply'>;
}

const FACU_TODO_DULCE_EXCHANGES: readonly KitchenBanterLine[] = [
  {
    voice: 'charlie_donde_aprendiste',
    speaker: 'BOTH',
    title: '🎓 ¿DÓNDE APRENDISTE?',
    quote: 'CHARLIE: "¿DÓNDE APRENDISTE A COCINAR ASÍ, TALI?"',
    accent: '#ffae00',
    mood: 'argue',
    reply: {
      voice: 'tali_fuiste_mi_profesor',
      speaker: 'BOTH',
      title: '🎓 ¡FUISTE MI PROFE!',
      quote: 'TALI: "¡PERO SI VOS FUISTE MI PROFESOR, BOLUDO! ¿NO TE ACORDÁS?"',
      accent: '#00f5d4',
      mood: 'argue',
    },
  },
  {
    voice: 'tali_todo_dulce_cupcake',
    speaker: 'BOTH',
    title: '🧁 ¡DALE, TODO DULCE!',
    quote: 'TALI: "DALE, \'TODO DULCE\', ¿NO TE QUERÉS PONER EL DISFRAZ DE CUPCAKE PARA SACAR ESTE PEDIDO?"',
    accent: '#ff6be6',
    mood: 'argue',
    reply: {
      voice: 'charlie_pasteleria_tele',
      speaker: 'BOTH',
      title: '📺 ¡ERA TELEVISIÓN!',
      quote: 'CHARLIE: "¡CHE, ESO ERA PASTELERÍA ARTÍSTICA PARA LA TELE!"',
      accent: '#ffe033',
      mood: 'ouch',
    },
  },
  {
    voice: 'tali_facu_merengue',
    speaker: 'BOTH',
    title: '🍦 ¡DISFRAZ DE MERENGUE!',
    quote: 'TALI: "EN LA FACU DE COCINA ERAS MÁS SERIO, EN TODO DULCE TE DISFRAZABAS DE MERENGUE."',
    accent: '#ff4df0',
    mood: 'argue',
    reply: {
      voice: 'charlie_salia_en_tele',
      speaker: 'BOTH',
      title: '📺 ¡YO SALÍA EN LA TELE!',
      quote: 'CHARLIE: "¡POR LO MENOS YO SALÍA EN LA TELE, VOS NI EL HORNO PRENDÉS!"',
      accent: '#ff7b00',
      mood: 'argue',
    },
  },
  {
    voice: 'charlie_no_te_ensene',
    speaker: 'BOTH',
    title: '🎓 ¡ESO NO TE LO ENSEÑÉ!',
    quote: 'CHARLIE: "¡ESO NO TE LO ENSEÑÉ EN LA UNIVERSIDAD!"',
    accent: '#ff9f1c',
    mood: 'argue',
    reply: {
      voice: 'tali_profe_todo_dulce',
      speaker: 'BOTH',
      title: '🎂 ¡PROFE TODO DULCE!',
      quote: 'TALI: "¡MENOS MAL, PROFE TODO DULCE, SINO ESTARÍA HACIENDO PAVADAS CON MANGA PASTELERA!"',
      accent: '#ff2e93',
      mood: 'argue',
    },
  },
];

const COCINA_POP_HISTORY_EXCHANGES: readonly KitchenBanterLine[] = [
  {
    voice: 'charlie_anecdota_burrito',
    speaker: 'BOTH',
    title: '🌯 ¡SIN BURRITOS!',
    quote: 'CHARLIE: "¿TE ACORDÁS CUANDO NOS QUEDAMOS SIN BURRITOS Y EL CLIENTE PIDIÓ ALGO PARECIDO?"',
    accent: '#ffe033',
    mood: 'normal',
    reply: {
      voice: 'tali_anecdota_caballito',
      speaker: 'BOTH',
      title: '🐴 ¡UN CABALLITO!',
      quote: 'TALI: "¡SÍ, Y LE OFRECIMOS UN CABALLITO! ¡17 AÑOS DE COCINA POP Y SEGUIMOS IGUAL!"',
      accent: '#ff2e93',
      mood: 'highfive',
    },
  },
  {
    voice: 'charlie_anecdota_mandonas',
    speaker: 'BOTH',
    title: '🍩 ¿TENÉS MANDONAS?',
    quote: 'CHARLIE: "¡TALI, UN CLIENTE PIDIÓ \'MANDONAS\' EN VEZ DE DONAS Y NOS QUEDAMOS HELADOS!"',
    accent: '#00e5ff',
    mood: 'ouch',
    reply: {
      voice: 'tali_anecdota_dona',
      speaker: 'BOTH',
      title: '👩‍🍳 ¡UNA SOLA MANDONA!',
      quote: 'TALI: "¡JAJA! ¡LE HUBIERAS DICHO QUE MANDONA EN ESTA COCINA YA HAY UNA SOLA!"',
      accent: '#ff6be6',
      mood: 'highfive',
    },
  },
  {
    voice: 'charlie_anecdota_dinamita',
    speaker: 'BOTH',
    title: '🧨 ¡SALTEADO DINAMITA!',
    quote: 'CHARLIE: "¡TALI, UN CLIENTE PIDIÓ \'SALTEADO DINAMITA\' EN VEZ DE SALTEADO VIETNAMITA!"',
    accent: '#ff5500',
    mood: 'ouch',
    reply: {
      voice: 'tali_anecdota_vietnamita',
      speaker: 'BOTH',
      title: '🌶️ ¡WOK EXPLOSIVO!',
      quote: 'TALI: "¡JAJA! ¡CON LO PICANTE QUE TE SALE EL WOK, CAPAZ QUE NO LE PIFIÓ TANTO, CHARLIE!"',
      accent: '#ffe033',
      mood: 'highfive',
    },
  },
  {
    voice: 'charlie_anecdota_embrion',
    speaker: 'BOTH',
    title: '🐣 ¡EMBRIÓN DE POLLO!',
    quote: 'CHARLIE: "¡NO SABÉS LO QUE PIDIERON RECIÉN! ¡UN \'EMBRIÓN DE POLLO\' EN VEZ DE BRIOCHE DE POLLO!"',
    accent: '#39ff5a',
    mood: 'ouch',
    reply: {
      voice: 'tali_anecdota_brioche',
      speaker: 'BOTH',
      title: '🥐 ¡MANDALE EL BRIOCHE!',
      quote: 'TALI: "¡JAJA! ¡PARÁ QUE TODAVÍA NI NACIÓ! ¡MANDALE UN BRIOCHE ANTES DE QUE SE ARREPIENTA!"',
      accent: '#ff2e93',
      mood: 'highfive',
    },
  },
  {
    voice: 'charlie_reina_servicio',
    speaker: 'BOTH',
    title: '👑 ¡LA REINA DEL SERVICIO!',
    quote: 'CHARLIE: "¡APLAUSOS PARA TALI, LA REINA DEL SERVICIO! YO CHARLO CON LOS CLIENTES PARA QUE NO SE ABURRAN."',
    accent: '#ffe033',
    mood: 'highfive',
    reply: {
      voice: 'tali_no_tocas_sarten',
      speaker: 'BOTH',
      title: '🍳 ¡AGARRÁ UNA SARTÉN!',
      quote: 'TALI: "¡DALE, CHAMUYERO! ¡HACE 17 AÑOS QUE NO AGARRÁS UNA SARTÉN, VENÍ A DARME UNA MANO!"',
      accent: '#ff2e93',
      mood: 'argue',
    },
  },
  {
    voice: 'tali_charlando_barra',
    speaker: 'BOTH',
    title: '🗣️ ¡SOLTÁ EL CHAMUYO!',
    quote: 'TALI: "¡CHE CHARLIE, SOLTÁ EL CHAMUYO EN LA BARRA QUE ESTOY SACANDO DIEZ COMANDAS SOLA!"',
    accent: '#00e5ff',
    mood: 'argue',
    reply: {
      voice: 'charlie_relaciones_publicas',
      speaker: 'BOTH',
      title: '🎤 ¡RELACIONES PÚBLICAS!',
      quote: 'CHARLIE: "¡PARÁ, REINA DEL SERVICIO! ¡LO MÍO SON LAS RELACIONES PÚBLICAS, SIN MI CHARLA NO VIENE NADIE!"',
      accent: '#ff9f1c',
      mood: 'highfive',
    },
  },
];

const TV_SHOW_BANTER_EXCHANGES: readonly KitchenBanterLine[] = [
  {
    voice: 'charlie_tele_jurado_diez',
    speaker: 'BOTH',
    title: '🔟 ¡UN DIEZ EN LA TELE!',
    quote: 'CHARLIE: "¡ACORDATE EN LA TELE! LA JURADO MÁS BRAVA PROBÓ MI PLATO Y ME CLAVÓ UN DIEZ."',
    accent: '#ffe033',
    mood: 'highfive',
    reply: {
      voice: 'tali_tele_ensalada_caesar',
      speaker: 'BOTH',
      title: '🥗 ¡ESO NO ES UNA CAESAR!',
      quote: 'TALI: "¡CONTÁ TAMBIÉN TU ENSALADA CAESAR RE LOCA! ¡TE DIJO QUE ESO NO ERA UNA CAESAR!"',
      accent: '#ff2e93',
      mood: 'argue',
    },
  },
  {
    voice: 'tali_tele_conductora_caviar',
    speaker: 'BOTH',
    title: '🫧 ¡CAVIAR DE ACETO!',
    quote: 'TALI: "¡A LA CONDUCTORA DE LA TELE LA VOLVÍAS LOCA CON TU CAVIAR DE ACETO BALSÁMICO!"',
    accent: '#ff6be6',
    mood: 'argue',
    reply: {
      voice: 'charlie_tele_caviar_genio',
      speaker: 'BOTH',
      title: '📺 ¡COCINA MOLECULAR!',
      quote: 'CHARLIE: "¡ERA ALTA COCINA MOLECULAR! ¡LA CONDUCTORA NO ENTENDÍA NADA PERO APLAUDIERON TODOS!"',
      accent: '#00e5ff',
      mood: 'highfive',
    },
  },
];

const FUTURE_CHEF_BANTER_EXCHANGES: readonly KitchenBanterLine[] = [
  {
    voice: 'charlie_futuro_tecnicas',
    speaker: 'BOTH',
    title: '🚀 ¡CHEF DEL FUTURO!',
    quote: 'CHARLIE: "¡SOY DEL FUTURO, TALI! ¡ESTAS TÉCNICAS TODAVÍA NO EXISTEN EN ESTE SIGLO!"',
    accent: '#00f5ff',
    mood: 'highfive',
    reply: {
      voice: 'tali_futuro_milanesa',
      speaker: 'BOTH',
      title: '🍽️ ¡SACÁ LA MILANESA!',
      quote: 'TALI: "¡DEJATE DE DELIRAR, LOCO DEL FUTURO, Y SACÁ LA MILANESA DE LA MESA CINCO!"',
      accent: '#ff2e63',
      mood: 'argue',
    },
  },
  {
    voice: 'charlie_futuro_espuma',
    speaker: 'BOTH',
    title: '🛸 ¡CHEF DEL AÑO 3000!',
    quote: 'CHARLIE: "¡VENGO DEL AÑO 3000, TALI! ¡TODO SE COME EN ESPUMA CUÁNTICA Y ESFERAS DE CHIMI!"',
    accent: '#a855ff',
    mood: 'highfive',
    reply: {
      voice: 'tali_futuro_volvete',
      speaker: 'BOTH',
      title: '🍟 ¡CORTÁ LAS PAPAS!',
      quote: 'TALI: "¡VOLVETE AL AÑO 3000, CHARLIE, PERO ANTES CORTAME LAS PAPAS QUE SE PRENDE FUEGO TODO!"',
      accent: '#ff7b00',
      mood: 'argue',
    },
  },
];

const TODO_DULCE_SOLO_LINES: readonly KitchenBanterLine[] = [
  {
    voice: 'tali_dale_todo_dulce',
    speaker: 'BOTH',
    title: '🧁 ¡DALE, TODO DULCE!',
    quote: 'TALI: "¡DALE, TODO DULCE! ¡TIRALE MÁS GLACÉ QUE ESTAMOS AL AIRE!"',
    accent: '#ff6be6',
    mood: 'argue',
  },
  {
    voice: 'charlie_reprobada_facu',
    speaker: 'BOTH',
    title: '🎓 ¡UN DOS EN LA FACU!',
    quote: 'CHARLIE: "¡EN LA FACU TE PONÍA UN DOS POR ESA JUGADA, TALI!"',
    accent: '#ffae00',
    mood: 'argue',
  },
  {
    voice: 'tali_todo_dulce_postre',
    speaker: 'BOTH',
    title: '🍰 ¡HORA DE TODO DULCE!',
    quote: 'TALI: "¡CHE, TODO DULCE! ¡LLEGÓ TU MOMENTO DE BRILLAR CON EL POSTRE, MAESTRO!"',
    accent: '#ff4df0',
    mood: 'highfive',
  },
];

const TALI_SPICY_JOKES: readonly KitchenBanterLine[] = [
  {
    voice: 'tali_chiste_carbon',
    speaker: 'BOTH',
    title: '🔥 ¡MAESTRO DEL CARBÓN!',
    quote: 'TALI: "¿SABÉS CÓMO TE DICEN, CHARLIE? ¡EL MAESTRO DEL CARBÓN, QUEMÁS HASTA EL AGUA!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'tali_chiste_teflon',
    speaker: 'BOTH',
    title: '🍳 ¡SARTÉN SIN TEFLÓN!',
    quote: 'TALI: "¿SABÉS CÓMO TE DICEN? ¡SARTÉN SIN TEFLÓN, TODO SE TE PEGA Y HACÉS HUMO!"',
    accent: '#ff7b00',
    mood: 'argue',
  },
  {
    voice: 'tali_chiste_microondas',
    speaker: 'BOTH',
    title: '⚡ ¡MICROONDAS VIEJO!',
    quote: 'TALI: "¿SABÉS CÓMO TE DICEN EN EL BARRIO? ¡MICROONDAS VIEJO, MUCHO RUIDO Y CALENTÁS POCO!"',
    accent: '#ffe033',
    mood: 'argue',
  },
  {
    voice: 'tali_chiste_huevo',
    speaker: 'BOTH',
    title: '🥚 ¡CERO TIMING!',
    quote: 'TALI: "¡CHE CHARLIE, TENÉS MENOS TIMING QUE UN HUEVO DURO PASADO DE DIEZ MINUTOS!"',
    accent: '#00f5d4',
    mood: 'argue',
  },
  {
    voice: 'tali_chiste_ceniza',
    speaker: 'BOTH',
    title: '💨 ¡CHEF CENIZA!',
    quote: 'TALI: "¡DALE, CHEF CENIZA, SACÁ UN PLATO SIN QUE PAREZCA CARBÓN ACTIVADO!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'tali_chiste_colador',
    speaker: 'BOTH',
    title: '🕳️ ¡COLADOR ROTO!',
    quote: 'TALI: "¿SABÉS CÓMO TE DICEN? ¡COLADOR ROTO, SE TE ESCAPA HASTA LO YA SERVIDO!"',
    accent: '#ff4df0',
    mood: 'argue',
  },
  {
    voice: 'tali_insulto_salame',
    speaker: 'BOTH',
    title: '🥪 ¡TABLA DE FIAMBRES!',
    quote: 'TALI: "¡CHE CHARLIE, SOS TAN SALAME QUE TE PUSIERON EN LA TABLA DE FIAMBRES! ¡DESPERTATE, GIL!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'charlie_cagada_pedo_tali',
    speaker: 'BOTH',
    title: '🐕 ¡PARÁ DE LADRAR!',
    quote: 'CHARLIE: "¡PARÁ DE LADRAR, TALI, QUE PARECÉS UN CHIHUAHUA CON GORRO DE CHEF!"',
    accent: '#ff7b00',
    mood: 'argue',
  },
  {
    voice: 'tali_insulto_papa_frita',
    speaker: 'BOTH',
    title: '🍟 ¡PAPA FRITA EN SODA!',
    quote: 'TALI: "¡TENÉS MENOS REFLEJOS QUE UNA PAPA FRITA REMOJADA EN SODA, CHARLIE!"',
    accent: '#ffe033',
    mood: 'argue',
  },
  {
    voice: 'charlie_insulto_sargento',
    speaker: 'BOTH',
    title: '🥄 ¡SARGENTO ESPÁTULA!',
    quote: 'CHARLIE: "¡AY SÍ, SARGENTO ESPÁTULA! ¡GRITÁS TANTO QUE ME CORTÁS LA MAYONESA!"',
    accent: '#00f5d4',
    mood: 'argue',
  },
  {
    voice: 'tali_insulto_churro',
    speaker: 'BOTH',
    title: '🍩 ¡CHURRO SIN DULCE!',
    quote: 'TALI: "¡SOS MÁS LENTO QUE UN CHURRO SIN DULCE DE LECHE, CHARLIE! ¡METÉ PATA!"',
    accent: '#ff4df0',
    mood: 'argue',
  },
  {
    voice: 'charlie_disparate_raton',
    speaker: 'BOTH',
    title: '👻 ¡FANTASMA EN COCINA!',
    quote: 'CHARLIE: "¡TE JURO QUE NO FUI YO, TALI, FUE UN FANTASMA CON DELANTAL QUE APAGÓ LA HORNALLA!"',
    accent: '#a855ff',
    mood: 'ouch',
  },
  {
    voice: 'tali_maestro_siete_fuegos',
    speaker: 'BOTH',
    title: '🔥 ¡SIETE FUEGOS!',
    quote: 'TALI: "¡DALE, NO TE HAGAS EL MAESTRO DE LOS SIETE FUEGOS Y DEJÁ DE QUEMAR TODO!"',
    accent: '#ff4d00',
    mood: 'argue',
  },
  {
    voice: 'tali_lava_platos',
    speaker: 'BOTH',
    title: '🧽 ¡A LA BACHA, CHARLIE!',
    quote: 'TALI: "¡ANDÁ A LAVAR LOS PLATOS MEJOR, CHARLIE!"',
    accent: '#00e5ff',
    mood: 'argue',
  },
  {
    voice: 'tali_carne_cruda',
    speaker: 'BOTH',
    title: '🥩 ¡BIFE CRUDO!',
    quote: 'TALI: "¡CHE CHARLIE, ESE BIFE ESTÁ TAN CRUDO QUE TODAVÍA BUSCA PASTO!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'tali_mucho_aceite',
    speaker: 'BOTH',
    title: '🛢️ ¡PILETA DE ACEITE!',
    quote: 'TALI: "¡PARÁ CON EL ACEITE, CHARLIE! ¡LAS PAPAS YA NECESITAN SALVAVIDAS!"',
    accent: '#ffe033',
    mood: 'argue',
  },
  {
    voice: 'tali_tomo_cocina',
    speaker: 'BOTH',
    title: '👩‍🍳 ¡TOMO EL MANDO!',
    quote: 'TALI: "¡CORRETE DE LA HORNALLA QUE TOMO EL MANDO ANTES DE QUE NOS CLAUSUREN!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'charlie_fuego_artistico',
    speaker: 'BOTH',
    title: '🎨 ¡AHUMADO GOURMET!',
    quote: 'CHARLIE: "¡NO ESTÁ QUEMADO, TALI, ES AHUMADO GOURMET! ¡ES ARTE CULINARIO!"',
    accent: '#ff9f1c',
    mood: 'argue',
  },
];

/**
 * Curated priority queue of signature Cocina Pop anecdotes, TV show stories,
 * "la reina del servicio", "maestro de los siete fuegos", and "chef del futuro"
 * banter so players reliably hear them early in a normal 3-ball game.
 */
const SIGNATURE_BANTER_QUEUE: readonly KitchenBanterLine[] = [
  COCINA_POP_HISTORY_EXCHANGES[4], // La Reina del Servicio
  TV_SHOW_BANTER_EXCHANGES[0], // El 10 de la Jurado + Ensalada Caesar
  TALI_SPICY_JOKES[12], // Maestro de los Siete Fuegos
  FUTURE_CHEF_BANTER_EXCHANGES[0], // Chef del Futuro (técnicas)
  COCINA_POP_HISTORY_EXCHANGES[0], // Sin Burritos -> Caballito
  TV_SHOW_BANTER_EXCHANGES[1], // La Conductora + Caviar de Aceto Balsámico
  COCINA_POP_HISTORY_EXCHANGES[1], // Mandonas / Donas
  COCINA_POP_HISTORY_EXCHANGES[2], // Salteado Dinamita / Vietnamita
  FUTURE_CHEF_BANTER_EXCHANGES[1], // Chef del Año 3000 (espuma cuántica)
  COCINA_POP_HISTORY_EXCHANGES[3], // Embrión de Pollo / Brioche
  COCINA_POP_HISTORY_EXCHANGES[5], // Soltá el Chamuyo / Reina del Servicio & RRPP
];

const FAIL_DRAIN_BANTER: readonly KitchenBanterLine[] = [
  TALI_SPICY_JOKES[12],
  TALI_SPICY_JOKES[13],
  FACU_TODO_DULCE_EXCHANGES[0],
  TALI_SPICY_JOKES[14],
  TALI_SPICY_JOKES[15],
  TALI_SPICY_JOKES[16],
  TALI_SPICY_JOKES[17],
  TALI_SPICY_JOKES[0],
  FACU_TODO_DULCE_EXCHANGES[3],
  TALI_SPICY_JOKES[6],
  TODO_DULCE_SOLO_LINES[1],
  TALI_SPICY_JOKES[8],
  FACU_TODO_DULCE_EXCHANGES[2],
  TALI_SPICY_JOKES[5],
  TALI_SPICY_JOKES[7],
  TALI_SPICY_JOKES[2],
  TALI_SPICY_JOKES[11],
  {
    voice: 'tali_boludo_bola',
    speaker: 'BOTH',
    title: '🤬 ¡PEDAZO DE SALAME!',
    quote: 'TALI: "¡CHE PEDAZO DE SALAME! ¡SE TE ESCAPÓ LA BOLA!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  TALI_SPICY_JOKES[1],
  TALI_SPICY_JOKES[3],
  TALI_SPICY_JOKES[4],
  {
    voice: 'charlie_culpa_tali',
    speaker: 'BOTH',
    title: '💢 ¡PLANCHA CON GRASA!',
    quote: 'CHARLIE: "¡QUÉ ME GRITÁS, LOCA! ¡VOS DEJASTE LA PLANCHA LLENA DE GRASA!"',
    accent: '#ff5500',
    mood: 'argue',
  },
  {
    voice: 'tali_ni_una_empanada',
    speaker: 'BOTH',
    title: '🥟 ¡EMPANADAS AL TACHO!',
    quote: 'TALI: "¡LA RE PUTA MADRE, CHARLIE! ¡TIRASTE LAS EMPANADAS AL TACHO!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'tali_puta_madre_charlie',
    speaker: 'BOTH',
    title: '🤬 ¡VOS SOS EL CHEF!',
    quote: 'TALI: "¡LA PUTA MADRE CHARLIE, VOS SOS EL CHEF, TENÉS QUE SABER!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'charlie_la_puta_madre',
    speaker: 'CHARLIE',
    title: '🔥 ¡SE QUEMÓ EL HORNO!',
    quote: 'CHARLIE: "¡LA PUTA MADRE! ¡SE FUE LA BOLA Y SE QUEMÓ TODO!"',
    accent: '#ff3b00',
    mood: 'ouch',
  },
  {
    voice: 'tali_la_concha_plato',
    speaker: 'BOTH',
    title: '💥 ¡PLATO AL PISO!',
    quote: 'TALI: "¡LA CONCHA DE LA LORA, CHARLIE! ¡SE FUE AL PISO!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'charlie_que_cagada',
    speaker: 'CHARLIE',
    title: '💀 ¡QUÉ CAGADA!',
    quote: 'CHARLIE: "¡QUÉ CAGADA ME MANDÉ! ¡LA PUTA MADRE!"',
    accent: '#ff5500',
    mood: 'ouch',
  },
  {
    voice: 'tali_carajo_quemaste',
    speaker: 'BOTH',
    title: '🔥 ¡PEDIDO QUEMADO!',
    quote: 'TALI: "¡LA PUTA QUE LO PARIÓ, CHARLIE! ¡QUEMASTE EL PEDIDO!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'charlie_todo_al_carajo',
    speaker: 'BOTH',
    title: '🚨 ¡TODO AL CARAJO!',
    quote: 'CHARLIE: "¡SE FUE TODO AL CARAJO, TALI! ¡NOS RAJAN HOY!"',
    accent: '#ff3b00',
    mood: 'ouch',
  },
  {
    voice: 'charlie_queme_todo',
    speaker: 'CHARLIE',
    title: '🔥 ¡SE QUEMÓ TODO!',
    quote: 'CHARLIE: "¡QUEMÉ TODO, LA CONCHA DE LA LORA!"',
    accent: '#ff3b00',
    mood: 'ouch',
  },
];

const CRITIC_PANIC_BANTER: readonly KitchenBanterLine[] = [
  {
    voice: 'tali_panico_critico',
    speaker: 'BOTH',
    title: '😱 ¡NOS CIERRAN EL LOCAL!',
    quote: 'TALI: "¡LA PUTA MADRE CHARLIE, LLEGÓ EL CRÍTICO! ¡APURATE BOLUDO!"',
    accent: '#ffd700',
    mood: 'argue',
  },
  {
    voice: 'charlie_panico_critico',
    speaker: 'BOTH',
    title: '😰 ¡ME TIEMBLAN LAS MANOS!',
    quote: 'CHARLIE: "¡AY LA CONCHA DE LA LORA! ¡SE ME CAE LA ESPÁTULA, TALI!"',
    accent: '#ff2e63',
    mood: 'ouch',
  },
];

const NIGHT_DELIVERY_BANTER: readonly KitchenBanterLine[] = [
  {
    voice: 'charlie_delivery_moto',
    speaker: 'BOTH',
    title: '🛵 ¡LA MOTO ESPERA!',
    quote: 'CHARLIE: "¡LA MOTO DEL DELIVERY ESPERA AFUERA, SACALO O NOS CAGAN A PALOS!"',
    accent: '#a855ff',
    mood: 'argue',
  },
  {
    voice: 'tali_delivery_nocturno',
    speaker: 'BOTH',
    title: '🌙 ¡DELIVERY 3X!',
    quote: 'TALI: "¡SE CORTÓ LA LUZ, CHARLIE! ¡PUNTOS POR TRES, METELE PATA!"',
    accent: '#00f5ff',
    mood: 'normal',
  },
];

const OFF_ORDER_BANTER: readonly KitchenBanterLine[] = [
  TALI_SPICY_JOKES[12],
  TALI_SPICY_JOKES[13],
  FACU_TODO_DULCE_EXCHANGES[0],
  TALI_SPICY_JOKES[14],
  TALI_SPICY_JOKES[15],
  TALI_SPICY_JOKES[16],
  TALI_SPICY_JOKES[17],
  TALI_SPICY_JOKES[1],
  FACU_TODO_DULCE_EXCHANGES[1],
  TALI_SPICY_JOKES[7],
  FACU_TODO_DULCE_EXCHANGES[2],
  TALI_SPICY_JOKES[4],
  FACU_TODO_DULCE_EXCHANGES[3],
  TODO_DULCE_SOLO_LINES[1],
  TALI_SPICY_JOKES[9],
  TALI_SPICY_JOKES[10],
  TALI_SPICY_JOKES[0],
  {
    voice: 'tali_manos_manteca',
    speaker: 'BOTH',
    title: '🧈 ¡MANOS DE MANTECA!',
    quote: 'TALI: "¡TENÉS MANOS DE MANTECA, CHARLIE! ¡NI UN HUEVO FRITO SACÁS, PELOTUDO!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  TALI_SPICY_JOKES[6],
  TALI_SPICY_JOKES[11],
  TALI_SPICY_JOKES[2],
  TALI_SPICY_JOKES[3],
  {
    voice: 'charlie_andate_cagar',
    speaker: 'BOTH',
    title: '🍳 ¡PONETE VOS, TALI!',
    quote: 'CHARLIE: "¡ANDATE A CAGAR, TALI! ¡DA VUELTA LAS MILANESAS VOS SI SOS TAN VIVA!"',
    accent: '#ff7b00',
    mood: 'argue',
  },
  {
    voice: 'charlie_sarten_cabeza',
    speaker: 'BOTH',
    title: '🍳 ¡GUARDA LA SARTÉN!',
    quote: 'CHARLIE: "¡PARÁ DE ROMPERME LAS BOLAS, TALI, QUE TE REVOLEO LA SARTÉN!"',
    accent: '#ff5500',
    mood: 'argue',
  },
  {
    voice: 'tali_puta_madre_charlie',
    speaker: 'BOTH',
    title: '🤬 ¡VOS SOS EL CHEF!',
    quote: 'TALI: "¡LA PUTA MADRE CHARLIE, VOS SOS EL CHEF, TENÉS QUE SABER!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'tali_que_mierda_hiciste',
    speaker: 'BOTH',
    title: '📋 ¡LEÉ LA COMANDA!',
    quote: 'TALI: "¡¿QUÉ MIERDA HICISTE, CHARLIE?! ¡LEÉ LA COMANDA!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'charlie_no_rompas_pelotas',
    speaker: 'BOTH',
    title: '💢 ¡ESTOY A MIL!',
    quote: 'CHARLIE: "¡PARÁ TALI, NO ME ROMPAS LAS PELOTAS QUE ESTOY A MIL!"',
    accent: '#ff7b00',
    mood: 'argue',
  },
  {
    voice: 'tali_carajo_quemaste',
    speaker: 'BOTH',
    title: '🔥 ¡PEDIDO QUEMADO!',
    quote: 'TALI: "¡LA PUTA QUE LO PARIÓ, CHARLIE! ¡QUEMASTE EL PEDIDO!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'charlie_que_cagada',
    speaker: 'CHARLIE',
    title: '💀 ¡QUÉ CAGADA!',
    quote: 'CHARLIE: "¡QUÉ CAGADA ME MANDÉ! ¡LA PUTA MADRE!"',
    accent: '#ff5500',
    mood: 'ouch',
  },
  {
    voice: 'tali_la_concha_plato',
    speaker: 'BOTH',
    title: '💥 ¡PLATO AL PISO!',
    quote: 'TALI: "¡LA CONCHA DE LA LORA, CHARLIE! ¡SE FUE AL PISO!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'charlie_todo_al_carajo',
    speaker: 'BOTH',
    title: '🚨 ¡TODO AL CARAJO!',
    quote: 'CHARLIE: "¡SE FUE TODO AL CARAJO, TALI! ¡NOS RAJAN HOY!"',
    accent: '#ff3b00',
    mood: 'ouch',
  },
  {
    voice: 'charlie_sal_azucar',
    speaker: 'BOTH',
    title: '🧂 ¡AZÚCAR EN LA SALSA!',
    quote: 'CHARLIE: "¡LE PUSE AZÚCAR EN VEZ DE SAL!" · TALI: "¡NOOO!"',
    accent: '#ff4df0',
    mood: 'ouch',
  },
  {
    voice: 'tali_corta_cebolla',
    speaker: 'BOTH',
    title: '🧅 ¡MAR DE LÁGRIMAS!',
    quote: 'TALI: "¡DEJÁ DE LLORAR CON LA CEBOLLA, CHARLIE!"',
    accent: '#00f5d4',
    mood: 'argue',
  },
  {
    voice: 'charlie_pimienta_achis',
    speaker: 'BOTH',
    title: '🌶️ ¡NUBE DE PIMIENTA!',
    quote: 'CHARLIE: "¡SE VOLCÓ LA PIMIENTA! ¡ACHÍS!" · TALI: "¡SALUD!"',
    accent: '#ffe033',
    mood: 'sneeze',
  },
  {
    voice: 'charlie_queme_todo',
    speaker: 'CHARLIE',
    title: '🔥 ¡SE QUEMÓ TODO!',
    quote: 'CHARLIE: "¡QUEMÉ TODO, LA CONCHA DE LA LORA!"',
    accent: '#ff3b00',
    mood: 'ouch',
  },
  {
    voice: 'tali_cruzaste_pedidos',
    speaker: 'BOTH',
    title: '📋 ¡COMANDAS CRUZADAS!',
    quote: 'TALI: "¡CHARLIE, MEZCLASTE LAS COMANDAS! ¡SIN CEBOLLA!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'tali_donde_papas',
    speaker: 'BOTH',
    title: '🍟 ¡¿Y LAS PAPAS?!',
    quote: 'TALI: "¡¿QUIÉN SE OLVIDÓ LAS PAPAS FRITAS?! ¡VOS, CHARLIE!"',
    accent: '#ffe033',
    mood: 'argue',
  },
  {
    voice: 'charlie_resbale_aceite',
    speaker: 'CHARLIE',
    title: '🛢️ ¡PATINADA EN ACEITE!',
    quote: 'CHARLIE: "¡UYYY, ME RESBALÉ CON EL ACEITE, GUARDAAA!"',
    accent: '#ffd000',
    mood: 'slip',
  },
  {
    voice: 'tali_limpia_plancha',
    speaker: 'TALI',
    title: '¡PLANCHA SUCIA!',
    quote: 'TALI: "¡LIMPIÁ ESA PLANCHA, CHARLIE!"',
    accent: '#00f5d4',
  },
  {
    voice: 'tali_falta_lechuga',
    speaker: 'TALI',
    title: '¡FALTA LECHUGA!',
    quote: 'TALI: "¡FALTA LECHUGA, METÉ PEDIDO CHARLIE!"',
    accent: '#39ff5a',
  },
  {
    voice: 'charlie_me_corte',
    speaker: 'CHARLIE',
    title: '🩹 ¡AY, CHARLIE!',
    quote: 'CHARLIE: "¡ME CORTÉ, NO PUEDO SER MÁS PASPADO!"',
    accent: '#ffae00',
    mood: 'ouch',
    extraSfx: 'cook_knife_chop',
  },
  {
    voice: 'tali_sos_boludo',
    speaker: 'BOTH',
    title: '¡ESE NO ES EL PLATO!',
    quote: 'TALI: "¡¿SOS BOLUDO, CHARLIE?! ¡ESE NO ES EL PLATO!"',
    accent: '#ff2e63',
    mood: 'argue',
  },
  {
    voice: 'charlie_no_pago_hora',
    speaker: 'CHARLIE',
    title: '¡APURÁ LA COCINA!',
    quote: 'CHARLIE: "¡DALE, TALI, QUE NO TE PAGO POR HORA!"',
    accent: '#ff9f1c',
  },
  {
    voice: 'charlie_ese_no_va',
    speaker: 'CHARLIE',
    title: '¡MIRÁ LA COMANDA!',
    quote: 'CHARLIE: "¡CHE, TALI, MIRÁ LA COMANDA QUE SALE MAL!"',
    accent: '#ffae00',
  },
];

const BUMPER_BANTER: readonly KitchenBanterLine[] = [
  COCINA_POP_HISTORY_EXCHANGES[4],
  TV_SHOW_BANTER_EXCHANGES[0],
  FUTURE_CHEF_BANTER_EXCHANGES[0],
  COCINA_POP_HISTORY_EXCHANGES[0],
  TV_SHOW_BANTER_EXCHANGES[1],
  FACU_TODO_DULCE_EXCHANGES[1],
  COCINA_POP_HISTORY_EXCHANGES[5],
  COCINA_POP_HISTORY_EXCHANGES[2],
  TALI_SPICY_JOKES[12],
  FUTURE_CHEF_BANTER_EXCHANGES[1],
  TALI_SPICY_JOKES[2],
  COCINA_POP_HISTORY_EXCHANGES[1],
  TODO_DULCE_SOLO_LINES[0],
  COCINA_POP_HISTORY_EXCHANGES[3],
  TALI_SPICY_JOKES[13],
  TALI_SPICY_JOKES[9],
  FACU_TODO_DULCE_EXCHANGES[2],
  TALI_SPICY_JOKES[3],
  FACU_TODO_DULCE_EXCHANGES[0],
  TALI_SPICY_JOKES[11],
  {
    voice: 'charlie_pimienta_achis',
    speaker: 'BOTH',
    title: '🌶️ ¡NUBE DE PIMIENTA!',
    quote: 'CHARLIE: "¡SE VOLCÓ LA PIMIENTA! ¡ACHÍS!" · TALI: "¡SALUD!"',
    accent: '#ffe033',
    mood: 'sneeze',
  },
  TALI_SPICY_JOKES[6],
  TALI_SPICY_JOKES[7],
  TALI_SPICY_JOKES[0],
  TALI_SPICY_JOKES[1],
  {
    voice: 'charlie_mate_plancha',
    speaker: 'CHARLIE',
    title: '🧉 ¡UN MATE URGENTE!',
    quote: 'CHARLIE: "¡CEBAME UN MATE QUE SE APAGA EL FUEGO!"',
    accent: '#39ff5a',
  },
  {
    voice: 'tali_mesa_ocho_espera',
    speaker: 'TALI',
    title: '🍽️ ¡MESA OCHO FURIOSA!',
    quote: 'TALI: "¡LA MESA OCHO TIENE HAMBRE, SACALO YA!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'tali_fuego_cocina',
    speaker: 'TALI',
    title: '🔥 ¡FUEGO EN COCINA!',
    quote: 'TALI: "¡FUEGO EN LA COCINA!"',
    accent: '#ff5500',
  },
  {
    voice: 'charlie_resbale_aceite',
    speaker: 'CHARLIE',
    title: '🛢️ ¡GUARDA EL ACEITE!',
    quote: 'CHARLIE: "¡UYYY, ME RESBALÉ CON EL ACEITE, GUARDAAA!"',
    accent: '#ffd000',
    mood: 'slip',
  },
  {
    voice: 'tali_limpia_plancha',
    speaker: 'TALI',
    title: '¡PLANCHA AL ROJO!',
    quote: 'TALI: "¡LIMPIÁ ESA PLANCHA, CHARLIE!"',
    accent: '#00f5d4',
  },
  {
    voice: 'tali_donde_papas',
    speaker: 'BOTH',
    title: '🍟 ¡FALTAN LAS PAPAS!',
    quote: 'TALI: "¡¿QUIÉN SE OLVIDÓ LAS PAPAS FRITAS?! ¡VOS, CHARLIE!"',
    accent: '#ffe033',
    mood: 'argue',
  },
  {
    voice: 'tali_oido_marcha',
    speaker: 'TALI',
    title: '¡MARCHANDO A FULL!',
    quote: 'TALI: "¡OÍDO, MARCHA!"',
    accent: '#ffe033',
  },
  {
    voice: 'tali_falta_lechuga',
    speaker: 'TALI',
    title: '¡FALTA LECHUGA!',
    quote: 'TALI: "¡FALTA LECHUGA, METÉ PEDIDO CHARLIE!"',
    accent: '#39ff5a',
  },
  {
    voice: 'charlie_quema_plancha',
    speaker: 'CHARLIE',
    title: '¡PLANCHA AL ROJO!',
    quote: 'CHARLIE: "¡SE ME QUEMA LA PLANCHA!"',
    accent: '#ff5500',
  },
  {
    voice: 'charlie_me_corte',
    speaker: 'CHARLIE',
    title: '🩹 ¡AY, CHARLIE!',
    quote: 'CHARLIE: "¡ME CORTÉ, NO PUEDO SER MÁS PASPADO!"',
    accent: '#ffae00',
    mood: 'ouch',
    extraSfx: 'cook_knife_chop',
  },
  {
    voice: 'tali_ojo_sarten',
    speaker: 'TALI',
    title: '¡FUEGO EN PARACHOQUES!',
    quote: 'TALI: "¡OJO CON LA SARTÉN!"',
    accent: '#00f5d4',
  },
];

const RAMP_BANTER: readonly KitchenBanterLine[] = [
  COCINA_POP_HISTORY_EXCHANGES[4],
  TV_SHOW_BANTER_EXCHANGES[0],
  FUTURE_CHEF_BANTER_EXCHANGES[0],
  COCINA_POP_HISTORY_EXCHANGES[1],
  TV_SHOW_BANTER_EXCHANGES[1],
  TODO_DULCE_SOLO_LINES[0],
  COCINA_POP_HISTORY_EXCHANGES[5],
  FUTURE_CHEF_BANTER_EXCHANGES[1],
  COCINA_POP_HISTORY_EXCHANGES[3],
  {
    voice: 'tali_che_genio',
    speaker: 'BOTH',
    title: '🔥 ¡QUÉ TIRO CLAVASTE!',
    quote: 'TALI: "¡EPA, MIRÁ QUÉ TIRO CLAVASTE, BOLUDO! ¡AL FIN HACÉS UNA BIEN!"',
    accent: '#ffe033',
    mood: 'highfive',
  },
  COCINA_POP_HISTORY_EXCHANGES[0],
  FACU_TODO_DULCE_EXCHANGES[1],
  COCINA_POP_HISTORY_EXCHANGES[2],
  {
    voice: 'charlie_delivery_moto',
    speaker: 'BOTH',
    title: '🛵 ¡DELIVERY AL TOQUE!',
    quote: 'CHARLIE: "¡LA MOTO DEL DELIVERY ESPERA AFUERA, TALI! ¡SACALO YA!"',
    accent: '#a855ff',
    mood: 'argue',
  },
  {
    voice: 'tali_somos_cracks',
    speaker: 'BOTH',
    title: '⭐ ¡SOMOS UNOS CRACKS!',
    quote: 'TALI: "¡QUÉ PINTAZA, CHARLIE! ¡SOMOS UNOS CRACKS!"',
    accent: '#ffe033',
    mood: 'highfive',
  },
  {
    voice: 'tali_mesa_ocho_espera',
    speaker: 'TALI',
    title: '🍽️ ¡SALE MESA OCHO!',
    quote: 'TALI: "¡LA MESA OCHO TIENE HAMBRE, SACALO YA!"',
    accent: '#ff2e93',
    mood: 'argue',
  },
  {
    voice: 'tali_saliendo_mesa_cuatro',
    speaker: 'TALI',
    title: '🍽️ ¡MESA CUATRO!',
    quote: 'TALI: "¡SALIENDO MESA CUATRO!"',
    accent: '#ffe033',
  },
  {
    voice: 'tali_oido_marcha',
    speaker: 'TALI',
    title: '¡MARCHANDO PEDIDO!',
    quote: 'TALI: "¡OÍDO, MARCHA!"',
    accent: '#6dff6b',
  },
  {
    voice: 'tali_fuego_cocina',
    speaker: 'TALI',
    title: '🔥 ¡RIEL EN LLAMAS!',
    quote: 'TALI: "¡FUEGO EN LA COCINA!"',
    accent: '#ff5500',
  },
  {
    voice: 'tali_va_volando',
    speaker: 'TALI',
    title: '¡RIEL EXPRESS!',
    quote: 'TALI: "¡AHÍ VA VOLANDO POR LA RAMPA!"',
    accent: '#6dff6b',
  },
  {
    voice: 'charlie_no_pago_hora',
    speaker: 'CHARLIE',
    title: '¡PEDIDO EXPRESS!',
    quote: 'CHARLIE: "¡DALE, TALI, QUE NO TE PAGO POR HORA!"',
    accent: '#ff9f1c',
  },
  {
    voice: 'charlie_voy_caliente',
    speaker: 'CHARLIE',
    title: '¡RIEL CALIENTE!',
    quote: 'CHARLIE: "¡VOY CALIENTE!"',
    accent: '#ff9f1c',
  },
];

const DISH_BONUS_OPTIONS: DmdOption[] = [
  { id: 'fever_boost', label: 'FIEBRE 2X', shortDesc: '15S ¡A TODA PLANCHA!', accent: '#ff2e63', icon: 'flame' },
  { id: 'score_jackpot', label: '+3,000 PTS', shortDesc: 'PROPINA DEL CHEF', accent: '#ffe033', icon: 'crown' },
  { id: 'dessert_vip', label: 'POSTRE VIP', shortDesc: 'RAMPA + MULTI +1X', accent: '#ff4df0', icon: 'cake' },
];

const BALL_BONUS_OPTIONS: DmdOption[] = [
  { id: 'mult_up', label: 'MULTI +1X', shortDesc: 'SUBE MULTIPLICADOR', accent: '#00f5d4', icon: 'bolt' },
  { id: 'barrier_start', label: 'VALLA 10S', shortDesc: 'ESCUDO AL LANZAR BOLA', accent: '#38e8ff', icon: 'star' },
  { id: 'olla_charge', label: 'OLLA +1', shortDesc: 'AVANZA HACIA MULTIBALL', accent: '#39ff5a', icon: 'flame' },
];

type QueuedMajorEvent =
  | { kind: 'critic'; priority: 4 }
  | { kind: 'service'; priority: 3 }
  | { kind: 'tv_menu'; priority: 3 }
  | { kind: 'express'; priority: 3 }
  | { kind: 'future'; priority: 3 }
  | { kind: 'night'; priority: 2 }
  | { kind: 'rain'; priority: 2 }
  | { kind: 'slot'; priority: 1; title: string; modeTag: string };

/**
 * Lightweight display-space saturation, contrast, mode tint, and subtle arcade vignette pass
 * so the pinball cabinet, playfield artwork, and backbox stay crisp and high-contrast without glare.
 */
const ArcadeColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.04 },
    uBrightness: { value: 1.02 },
    uVignette: { value: 0.16 },
    uTint: { value: new THREE.Color(0xffffff) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uBrightness;
    uniform float uVignette;
    uniform vec3 uTint;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb * uTint * uBrightness;
      col = (col - 0.5) * uContrast + 0.5;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette * 2.1;
      col *= clamp(vig, 0.72, 1.0);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), tex.a);
    }
  `,
};

class CocinaPopPinballGame {
  private canvas: HTMLCanvasElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer!: EffectComposer;
  private bloomPass!: UnrealBloomPass;
  private colorGradePass!: ShaderPass;
  private timer = new THREE.Timer();

  private table!: BuiltTable;
  private physics!: PinballPhysics;
  private particles!: KitchenParticles;
  private audio = new PinballAudio();
  private haptics = new PinballHaptics();
  private ingredientRain = new IngredientRainManager();
  private futureChef = new FutureChefManager();
  private dmd!: BackboxDMD;
  private hud!: PinballHUD;

  private paused = false;
  private accumulator = 0;
  private elapsed = 0;
  private plungerHeld = false;
  private shakeTime = 0;
  private shakeMag = 0;
  private feverParticleTimer = 0;
  private feverFlashTimer = 0;
  private pendingServiceAfterSlot = false;
  private pendingSlotPrizeAction: (() => void) | null = null;
  private queuedMajorEvent: QueuedMajorEvent | null = null;
  private slotQueueDelay = 0;
  private modeBreathingCooldown = 0;
  private slotCooldown = 0;
  private rainCooldown = 0;
  private nightCooldown = 0;
  private tvMenuCooldown = 0;
  private expressCooldown = 0;
  private futureCooldown = 0;
  private skilletCooldown = 0;
  private scoopServiceCooldown = 0;
  private multiballCooldown = 0;
  private armedLaunchBarrier = 0;
  private ambientSteamTimer = 0;
  private comboTimer = 0;
  private bumperRainHits = 0;
  private rampDeliveryCount = 0;
  private standupTvHits = 0;
  private rampExpressHits = 0;
  private futureChargeHits = 0;
  private tvCritiqueTimer = 0;
  private tvCritiqueIdx = 0;
  private tvDebateToggle = 0;
  private expressRushTimer = 0;
  private futureBanterTimer = 0;
  private criticPanicTimer = 0;
  private criticPanicIdx = 0;
  private nightBanterTimer = 0;
  private dessertTodoDulceToggle = 0;
  private pendingBanterReply: {
    delay: number;
    line: Omit<KitchenBanterLine, 'reply'>;
    subtitle: string;
    priority: 'low' | 'normal' | 'high';
  } | null = null;
  private skillShotLaneCursor = 0;
  private rampSparkTimer = 0;
  private rampFlashPulse = 0;
  private rampFlashSpeed = 0.7;
  private plungerSnapTimer = 0;
  private launchPovTimer = 0;
  private skilletPopTimer = 0;
  private prevGamepadLeft = false;
  private prevGamepadRight = false;
  private prevGamepadLaunch = false;

  // Dynamic follow / POV / DMD / Coin-intro camera state
  private camPos = new THREE.Vector3(0, 11.2, 10.45);
  private camLook = new THREE.Vector3(0, 0.35, -0.05);
  private camDesiredPos = new THREE.Vector3();
  private camDesiredLook = new THREE.Vector3();
  private camInitialized = false;

  // Scratch vectors for ramp & scoop POV math (zero per-frame GC)
  private tmpPt = new THREE.Vector3();
  private tmpPtNext = new THREE.Vector3();
  private tmpTang = new THREE.Vector3();
  private tmpCoinWorld = new THREE.Vector3();

  // Coin-insert & arcade boot-up intro state
  private introElapsed = 0;
  private introCoinDropped = false;
  private introPowerUpPlayed = false;
  private introWaveStep = 0;
  private introShowcaseStep = 0;
  private introBallCuePlayed = false;
  private introSkilletPreview = 0;
  private introPotPreview = 0;
  private canvasPlungerPointerId: number | null = null;
  private canvasPlungerTouchId: number | null = null;
  private canvasPlungerStartY = 0;
  private canvasPointerRoles = new Map<number, 'left' | 'right' | 'plunger'>();
  private canvasTouchRoles = new Map<number, 'left' | 'right' | 'plunger'>();
  private leftFlipperSources = new Set<string>();
  private rightFlipperSources = new Set<string>();
  private flipperInputDirty = false;

  // Rotating 180° DMD & Modo Servicio (Multiball) state
  private dmdFlipAngle = 0;
  private serviceFlipShowcaseTimer = 0;
  private serviceChatterTimer = 0;

  // Dynamic arcade flasher, griddle heat light, rim burst & mode palette scratch colors
  private leftFlipperFlash = 0;
  private rightFlipperFlash = 0;
  private leftLaneFlash = 0;
  private rightLaneFlash = 0;
  private leftHeldForDmd = false;
  private rightHeldForDmd = false;
  private gameoverInputGuardUntil = 0;
  private upperFlasherPulse = 0;
  private lowerFlasherPulse = 0;
  private upperFlasherColor = new THREE.Color(0xffe082);
  private lowerFlasherColor = new THREE.Color(0x38d8ff);
  private griddleHeatPulse = 0;
  private griddleFlashTimer = 0;
  private griddleLightX = -0.26;
  private griddleLightZ = -1.40;
  private rimBurstPulse = 0;
  private rimBurstColor = new THREE.Color(0x38d8ff);
  private readonly tmpColorA = new THREE.Color();
  private readonly tmpColorB = new THREE.Color();
  private readonly griddleWarmColor = new THREE.Color(0xff9a44);
  private cartHitBounce = 0;
  private failDrainBanterIdx = 0;
  private offOrderBanterIdx = 0;
  private bumperBanterIdx = 0;
  private rampBanterIdx = 0;
  private playedSignatureVoices = new Set<ChefVoiceKey>();
  private banterDeliveryCount = 0;
  private pendingBallBonusTitle: string | null = null;
  private pendingBallBonusDelay = 0;
  private lockEjectSteamTimer = 0;
  private lockCaptureRattleTimer = 0;
  private lockCameraCueTimer = 0;
  private drainBarrierFlash = 0;

  public state: PinballState = {
    screen: 'title',
    score: 0,
    highScore: 0,
    lives: 3,
    ballsLeft: 3,
    activeBalls: 1,
    multiplier: 1,
    feverActive: false,
    feverTimeLeft: 0,
    serviceModeActive: false,
    serviceProgress: 0,
    dmdFlipped: false,
    dessertRampOpen: false,
    dessertProgress: 0,
    dishesCompleted: 0,
    recipeIndex: 0,
    recipeStepIndex: 0,
    combo: 0,
    inShooterLane: true,
    plungerPower: 0,
    cartActive: false,
    dmdChoiceActive: false,
    dmdChoiceIndex: 0,
    slotActive: false,
    slotReelsLocked: 0,
    introActive: false,
    introStage: 0,
    musicMode: 'normal',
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
    leaderboard: [...DEFAULT_LEADERBOARD],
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
    player: { x: 2.44, y: 0.18, z: 4.38, vx: 0, vz: 0 },
  };
  private collectedTrophies: TrophyDynamicAward[] = [];
  private runTrophyAwarded: TrophyDynamicAward | null = null;
  private runMilestonesHit = new Set<TrophyTriggerKind>();

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  }

  async boot(): Promise<void> {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 0.86;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.15, 85);
    this.dmd = new BackboxDMD();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth * 0.5)), Math.max(1, Math.floor(window.innerHeight * 0.5))),
      0.18,
      0.32,
      0.94
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    this.colorGradePass = new ShaderPass(ArcadeColorGradeShader);
    this.composer.addPass(this.colorGradePass);

    this.hud = new PinballHUD({
      onStart: () => this.startGame(),
      onRestart: () => this.startGame(),
      onPlayWelcome: () => this.audio.playWelcomeIntro(),
      onToggleMute: () => this.audio.toggleMute(),
      onToggleHaptics: () => {
        const enabled = this.haptics.toggle();
        this.state.hapticsEnabled = enabled;
        return enabled;
      },
      onLeftFlipper: (down) => this.setLeftFlipper(down, 'hud'),
      onRightFlipper: (down) => this.setRightFlipper(down, 'hud'),
      onPlungerHold: (down) => this.setPlungerHeld(down),
    });

    this.physics = new PinballPhysics({
      onBumperHit: (id, x, z, pts) => this.handleBumperHit(id, x, z, pts),
      onSlingshotHit: (id, x, z) => this.handleSlingshotHit(id, x, z),
      onTargetHit: (id, zone, x, z) => this.handleTargetHit(id, zone, x, z),
      onRolloverHit: (id, x, z) => this.handleRolloverHit(id, x, z),
      onRampEnter: (id, speedNorm) => this.handleRampEnter(id, speedNorm),
      onScoopEnter: (fromId, toId, ballIdx) => this.handleScoopEnter(fromId, toId, ballIdx),
      onScoopEject: (toId, ballIdx) => this.handleScoopEject(toId, ballIdx),
      onCartHit: (x, z) => this.handleCartHit(x, z),
      onFlipperHit: (side, x, z) => this.handleFlipperHit(side, x, z),
      onSideLanePass: (side, laneType, x, z) => this.handleSideLanePass(side, laneType, x, z),
      onBallDrain: (ballIdx, remaining) => this.handleBallDrain(ballIdx, remaining),
      onBallLockCapture: (lockedCount, isFull) => this.handleBallLockCapture(lockedCount, isFull),
      onBallLockMultiballEject: () => this.handleBallLockMultiballEject(),
      onBallLockJackpot: (x, z) => this.handleBallLockJackpot(x, z),
      onSkilletPhaseChange: (phase) => this.handleSkilletPhaseChange(phase),
      onSkilletBallCapture: (ballCount) => this.handleSkilletBallCapture(ballCount),
      onSkilletCookTick: (ballCount, x, z) => this.handleSkilletCookTick(ballCount, x, z),
      onSkilletEject: (ballCount) => this.handleSkilletEject(ballCount),
      onDrainBarrierHit: (x, z) => this.handleDrainBarrierHit(x, z),
      onDrainBarrierEnd: () => this.handleDrainBarrierEnd(),
    });

    const [table, savedHigh, savedTrophies] = await Promise.all([
      buildPinballScene(this.scene, this.renderer, this.dmd.texture, this.dmd.serviceTexture),
      loadState<number>('high_score', 0),
      loadState<TrophyDynamicAward[]>('trophy_collection', []),
      this.physics.init(),
      this.audio.preload(),
    ]);

    this.table = table;
    this.state.leaderboard = this.loadLeaderboard();
    const topLbScore = this.state.leaderboard[0]?.score ?? 0;
    this.state.highScore = Math.max(Number.isFinite(savedHigh) ? savedHigh : 0, topLbScore);
    this.collectedTrophies = this.mergeTrophyCollections(
      sanitizeSavedTrophies(savedTrophies),
      this.loadLocalTrophyCollection()
    );
    this.state.unlockedTrophies = [...this.collectedTrophies];
    this.state.runTrophyAwarded = null;

    this.particles = new KitchenParticles();
    this.table.playfieldRoot.add(this.particles.group);
    this.table.playfieldRoot.add(this.ingredientRain.group);
    this.table.playfieldRoot.add(this.futureChef.group);

    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clearAllFlipperInputs();
        this.plungerHeld = false;
        this.canvasPointerRoles.clear();
        this.canvasTouchRoles.clear();
        this.canvasPlungerPointerId = null;
        this.canvasPlungerTouchId = null;
      }
    });

    this.bindKeyboard();
    this.bindCanvasPlunger();

    await warmupShaders({
      renderer: this.renderer,
      scene: this.scene,
      camera: this.camera,
      composer: this.composer,
      textures: this.table.texturesToWarm,
    });

    this.state.hapticsEnabled = this.haptics.isEnabled();
    this.hud.setMuted(this.audio.isMuted());
    this.hud.setHapticsEnabled(this.state.hapticsEnabled);
    this.hud.setReady(this.state.highScore);
    this.hud.sync(this.state);

    // Register deterministic window.game handle
    window.game = {
      state: this.state,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.fixedUpdate(1 / 60);
          this.updateCamera(1 / 60);
        }
        this.syncVisuals(0);
        this.hud.sync(this.state);
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      start: () => this.startGame(),
      skipIntro: () => this.finishIntro(),
      launch: (power = 0.82) => {
        if (this.state.introActive) this.finishIntro();
        this.audio.unlockAndStartBgm();
        this.physics.launchBall(power);
        this.plungerSnapTimer = 0.28;
        this.activateSkillShot();
        if (power >= 0.72 || this.state.skillShotActive) {
          this.launchPovTimer = 0.95;
        }
        this.particles.spawnSteamPuff(SHOOTER_CENTER_X, 0.22, 4.45, 7);
        this.particles.spawnNeonSparks(SHOOTER_CENTER_X, 0.22, 4.45, 0xffe066, 12);
        this.audio.playSfx('plunger_launch');
        this.haptics.plungerLaunch();
      },
      triggerTarget: (zone: TargetZoneId) => {
        if (this.state.criticActive) {
          this.checkCriticProgress(zone);
        } else if (this.state.tvMenuActive) {
          this.checkTvMenuProgress(zone);
        } else if (this.state.expressOrdersActive) {
          this.checkExpressOrdersProgress(zone);
        } else {
          this.checkRecipeProgress(zone);
        }
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerDmdChoice: () => {
        if (this.state.introActive) this.finishIntro();
        this.openDishBonusChoice('¡COMANDA BONUS! ELIGE');
        this.syncVisuals(0);
        this.hud.sync(this.state);
      },
      triggerSlotBonus: (optionId?: string) => {
        if (this.state.introActive) this.finishIntro();
        const validSyms: SlotSymbol[] = ['burger', 'spatula', 'chili', 'extraball', 'doublex', 'delivery'];
        const forced = optionId && validSyms.includes(optionId as SlotSymbol) ? (optionId as SlotSymbol) : undefined;
        this.openInteractiveSlot('PLACA SLOT DE COCINA', 'MODO BONUS', forced);
        this.syncVisuals(0);
        this.hud.sync(this.state);
      },
      stopSlotReel: () => {
        this.stopActiveSlotReel();
        this.syncVisuals(0);
        this.hud.sync(this.state);
      },
      triggerRamp: (id: 'left_ramp' | 'right_ramp' = 'left_ramp', speedNorm = 0.92) => {
        if (this.state.introActive) this.finishIntro();
        this.physics.startRampRide(id, speedNorm);
        this.state.inRamp = true;
        this.syncVisuals(0);
        this.hud.sync(this.state);
      },
      triggerScoop: (id: ScoopHoleId = 'pasa_platos') => {
        if (this.state.introActive) this.finishIntro();
        this.physics.startScoopTransit(id);
        this.state.inScoop = true;
        this.syncVisuals(0);
        this.hud.sync(this.state);
      },
      triggerServiceMode: () => {
        if (this.state.introActive) this.finishIntro();
        this.activateServiceMode();
        this.syncVisuals(0);
        this.hud.sync(this.state);
      },
      triggerBallLock: () => {
        if (this.state.introActive) this.finishIntro();
        this.physics.triggerBallLockEntry();
        this.state.lockedBalls = this.physics.lockedBalls;
        this.state.lockEjecting = this.physics.lockEjecting;
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerSkilletPop: (captureBall = false) => {
        if (this.state.introActive) this.finishIntro();
        if (this.physics.skilletPhase === 'hidden') {
          this.physics.activateSkilletPop();
          // Advance rising quickly for immediate visual inspection when requested
          if (captureBall) {
            this.physics.skilletPhase = 'open';
            this.physics.skilletHeightNorm = 1;
            this.physics.captureBallInSkillet();
          }
        } else if (captureBall) {
          this.physics.captureBallInSkillet();
        }
        this.state.skilletPhase = this.physics.skilletPhase;
        this.state.skilletActive = this.physics.skilletPhase !== 'hidden';
        this.state.skilletBallsInside = this.physics.getSkilletBallCount();
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerDrainBarrier: (duration = 12.0) => {
        if (this.state.introActive) this.finishIntro();
        this.activateDrainBarrier(duration, true);
        this.physics.drainBarrierHeightNorm = 1;
        this.state.drainBarrierActive = true;
        this.state.drainBarrierTimeLeft = this.physics.drainBarrierTimeLeft;
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerIngredientRain: () => {
        if (this.state.introActive) this.finishIntro();
        this.activateIngredientRain();
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerCriticBoss: () => {
        if (this.state.introActive) this.finishIntro();
        this.startCriticBoss();
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerNightDelivery: () => {
        if (this.state.introActive) this.finishIntro();
        this.activateNightDelivery(true);
        for (let i = 0; i < 20; i++) this.syncVisuals(0.05);
        this.hud.sync(this.state);
      },
      triggerTvSecretMenu: () => {
        if (this.state.introActive) this.finishIntro();
        this.clearConflictingBoardModesForMultiball();
        if (this.state.criticActive) this.failCriticBoss(true);
        this.startTvSecretMenu();
        for (let i = 0; i < 12; i++) this.syncVisuals(0.05);
        this.hud.sync(this.state);
      },
      triggerExpressOrders: () => {
        if (this.state.introActive) this.finishIntro();
        this.clearConflictingBoardModesForMultiball();
        if (this.state.criticActive) this.failCriticBoss(true);
        this.startExpressOrders();
        for (let i = 0; i < 12; i++) this.syncVisuals(0.05);
        this.hud.sync(this.state);
      },
      triggerFutureChef: () => {
        if (this.state.introActive) this.finishIntro();
        this.clearConflictingBoardModesForMultiball();
        if (this.state.criticActive) this.failCriticBoss(true);
        this.startFutureChef();
        for (let i = 0; i < 16; i++) {
          this.futureChef.update(0.05, []);
          this.syncVisuals(0.05);
        }
        this.hud.sync(this.state);
      },
      triggerFutureHoloHit: () => {
        const ev = this.futureChef.forceHitOne();
        if (ev) {
          this.handleFutureHoloHit(ev);
          this.syncVisuals(0.016);
          this.hud.sync(this.state);
        }
      },
      triggerSkillShot: () => {
        if (this.state.introActive) this.finishIntro();
        this.activateSkillShot();
        const lane = TOP_ROLLOVERS[this.state.skillShotLaneIndex];
        if (lane) {
          this.handleRolloverHit(lane.id, lane.x, lane.z);
        }
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerGameOver: (score?: number) => {
        if (this.state.introActive) this.finishIntro();
        if (typeof score === 'number') {
          this.state.score = score;
          if (score > this.state.highScore) this.state.highScore = score;
        }
        this.state.ballsLeft = 1;
        this.handleBallDrain(0, 0);
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      unlockTrophy: (trigger: TrophyTriggerKind) => {
        const award = this.awardTrophy(trigger, { showDmd: true });
        this.hud.sync(this.state);
        return award;
      },
      toggleHaptics: () => {
        const enabled = this.haptics.toggle();
        this.state.hapticsEnabled = enabled;
        this.hud.setHapticsEnabled(enabled);
        return enabled;
      },
      triggerBumperHit: (index = 0) => {
        if (this.state.introActive) this.finishIntro();
        const b = BUMPERS[Math.abs(index) % BUMPERS.length];
        this.handleBumperHit(b.id, b.x, b.z, b.points);
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      triggerBanter: (
        kind:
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
          | 'futuro_espuma' = 'tali_chiste_carbon'
      ) => {
        if (this.state.introActive) this.finishIntro();
        if (kind === 'charlie_choca') {
          this.triggerGriddleBanterFx('BOTH', '#ffe033');
          this.dmd.showEvent(
            '🙌 ¡CHOCÁ ESOS CINCO!',
            '¡COMBO IMPARABLE EN COCINA!',
            '#ffe033',
            2.8,
            'BOTH',
            'CHARLIE: "¡CHOCÁ ESOS CINCO, TALI! ¡SOMOS IMPARABLES!"',
            'highfive',
            'high'
          );
          this.syncVisuals(0.016);
          this.hud.sync(this.state);
          return;
        }
        const voiceMap = {
          tali_lechuga: 'tali_falta_lechuga',
          charlie_corte: 'charlie_me_corte',
          charlie_queme: 'charlie_queme_todo',
          tali_fuego: 'tali_fuego_cocina',
          tali_plancha: 'tali_limpia_plancha',
          charlie_aceite: 'charlie_resbale_aceite',
          tali_comandas: 'tali_cruzaste_pedidos',
          tali_papas: 'tali_donde_papas',
          charlie_azucar: 'charlie_sal_azucar',
          tali_cebolla: 'tali_corta_cebolla',
          charlie_mate: 'charlie_mate_plancha',
          tali_mesa_ocho: 'tali_mesa_ocho_espera',
          charlie_pimienta: 'charlie_pimienta_achis',
          tali_cracks: 'tali_somos_cracks',
          tali_puta_madre: 'tali_puta_madre_charlie',
          tali_plato_piso: 'tali_la_concha_plato',
          tali_quemaste: 'tali_carajo_quemaste',
          tali_que_mierda: 'tali_que_mierda_hiciste',
          charlie_puta_madre: 'charlie_la_puta_madre',
          charlie_pelotas: 'charlie_no_rompas_pelotas',
          charlie_cagada: 'charlie_que_cagada',
          charlie_carajo: 'charlie_todo_al_carajo',
          tali_boludo_bola: 'tali_boludo_bola',
          charlie_culpa_tali: 'charlie_culpa_tali',
          tali_manos_manteca: 'tali_manos_manteca',
          charlie_andate_cagar: 'charlie_andate_cagar',
          tali_ni_una_empanada: 'tali_ni_una_empanada',
          charlie_sarten_cabeza: 'charlie_sarten_cabeza',
          tali_che_genio: 'tali_che_genio',
          charlie_delivery_moto: 'charlie_delivery_moto',
          tali_chiste_carbon: 'tali_chiste_carbon',
          tali_chiste_teflon: 'tali_chiste_teflon',
          tali_chiste_microondas: 'tali_chiste_microondas',
          tali_chiste_huevo: 'tali_chiste_huevo',
          tali_chiste_ceniza: 'tali_chiste_ceniza',
          tali_chiste_colador: 'tali_chiste_colador',
          facu_profesor: 'charlie_donde_aprendiste',
          todo_dulce_cupcake: 'tali_todo_dulce_cupcake',
          todo_dulce_merengue: 'tali_facu_merengue',
          facu_manga_pastelera: 'charlie_no_te_ensene',
          tali_dale_todo_dulce: 'tali_dale_todo_dulce',
          charlie_reprobada_facu: 'charlie_reprobada_facu',
          tali_todo_dulce_postre: 'tali_todo_dulce_postre',
          reina_servicio: 'charlie_reina_servicio',
          chamuyo_barra: 'tali_charlando_barra',
          anecdota_burrito: 'charlie_anecdota_burrito',
          anecdota_mandonas: 'charlie_anecdota_mandonas',
          anecdota_dinamita: 'charlie_anecdota_dinamita',
          anecdota_embrion: 'charlie_anecdota_embrion',
          maestro_siete_fuegos: 'tali_maestro_siete_fuegos',
          tele_jurado_diez: 'charlie_tele_jurado_diez',
          tele_conductora_caviar: 'tali_tele_conductora_caviar',
          futuro_tecnicas: 'charlie_futuro_tecnicas',
          futuro_espuma: 'charlie_futuro_espuma',
        } as const;
        const targetVoice = voiceMap[kind];
        const line =
          [...SIGNATURE_BANTER_QUEUE, ...TV_SHOW_BANTER_EXCHANGES, ...FUTURE_CHEF_BANTER_EXCHANGES, ...COCINA_POP_HISTORY_EXCHANGES, ...FACU_TODO_DULCE_EXCHANGES, ...TODO_DULCE_SOLO_LINES, ...TALI_SPICY_JOKES, ...FAIL_DRAIN_BANTER, ...OFF_ORDER_BANTER, ...BUMPER_BANTER, ...RAMP_BANTER, ...CRITIC_PANIC_BANTER, ...NIGHT_DELIVERY_BANTER].find(
            (l) => l.voice === targetVoice
          ) ?? TALI_SPICY_JOKES[0];
        this.audio.playChefVoice(line.voice, true);
        this.triggerGriddleBanterFx(line.speaker, line.accent);
        const firstDur = Math.max(2.4, this.audio.getVoiceDurationSec(line.voice));
        this.dmd.showEvent(
          line.title,
          '¡CAOS EN LA COCINA!',
          line.accent,
          firstDur,
          line.speaker,
          line.quote,
          line.mood ?? 'normal',
          'high'
        );
        this.scheduleBanterReply(line, '¡CAOS EN LA COCINA!', 'high');
        this.syncVisuals(0.016);
        this.hud.sync(this.state);
      },
      setVisualMode: (mode: 'normal' | 'fever' | 'service' | 'dessert' | 'rain' | 'night' | 'critic' | 'tv_menu' | 'express' | 'future') => {
        if (this.state.introActive) this.finishIntro();
        this.state.feverActive = mode === 'fever';
        this.state.feverTimeLeft = mode === 'fever' ? FEVER_DURATION : 0;
        this.feverFlashTimer = mode === 'fever' ? 1.0 : 0;
        this.state.serviceModeActive = mode === 'service';
        this.state.dmdFlipped = mode === 'service';
        this.state.dessertRampOpen = mode === 'dessert';
        this.state.ingredientRainActive = mode === 'rain';
        this.state.ingredientRainTimeLeft = mode === 'rain' ? INGREDIENT_RAIN_DURATION : 0;
        this.state.nightDeliveryActive = mode === 'night';
        this.state.nightDeliveryTimeLeft = mode === 'night' ? NIGHT_DELIVERY_DURATION : 0;
        this.state.criticActive = mode === 'critic';
        this.state.criticTimeLeft = mode === 'critic' ? CRITIC_DURATION : 0;
        this.state.tvMenuActive = mode === 'tv_menu';
        this.state.tvMenuTimeLeft = mode === 'tv_menu' ? TV_MENU_DURATION : 0;
        this.state.expressOrdersActive = mode === 'express';
        this.state.expressOrdersTimeLeft = mode === 'express' ? EXPRESS_ORDERS_DURATION : 0;
        if (mode === 'future') {
          this.futureChef.activate(FUTURE_CHEF_DURATION);
          this.state.futureChefActive = true;
          this.state.futureChefTimeLeft = FUTURE_CHEF_DURATION;
        } else {
          this.futureChef.reset();
          this.state.futureChefActive = false;
          this.state.futureChefTimeLeft = 0;
        }
        this.syncMusicMode();
        for (let i = 0; i < 30; i++) {
          if (mode === 'future') this.futureChef.update(0.05, []);
          this.syncVisuals(0.05);
        }
        this.hud.sync(this.state);
      },
      getFlippers: () => ({
        leftAngle: this.physics.leftFlipperAngle,
        rightAngle: this.physics.rightFlipperAngle,
        leftActive: this.physics.isLeftFlipperActive(),
        rightActive: this.physics.isRightFlipperActive(),
        leftPressed: this.physics.leftFlipperPressed,
        rightPressed: this.physics.rightFlipperPressed,
      }),
    };

    requestAnimationFrame((t) => this.loop(t));
  }

  private loadLeaderboard(): LeaderboardEntry[] {
    try {
      const raw = window.localStorage.getItem(LEADERBOARD_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid: LeaderboardEntry[] = parsed
            .filter((e) => e && typeof e.initials === 'string' && typeof e.score === 'number')
            .map((e) => ({
              initials: String(e.initials).toUpperCase().slice(0, 3).padEnd(3, 'A'),
              score: Math.max(0, Math.round(e.score)),
              dishes: Math.max(0, Math.round(Number(e.dishes) || 0)),
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, 5);
          if (valid.length > 0) return valid;
        }
      }
    } catch {
      // Ignore storage read errors in restricted contexts
    }
    return DEFAULT_LEADERBOARD.map((e) => ({ ...e }));
  }

  private saveLeaderboard(entries: LeaderboardEntry[]): void {
    const sorted = [...entries].sort((a, b) => b.score - a.score).slice(0, 5);
    this.state.leaderboard = sorted;
    if (sorted[0] && sorted[0].score > this.state.highScore) {
      this.state.highScore = sorted[0].score;
    }
    try {
      window.localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(sorted));
    } catch {
      // Ignore storage write errors
    }
    saveState('high_score', this.state.highScore);
  }

  private getQualifyingLeaderboardRank(score: number): number {
    if (score <= 0) return -1;
    const lb = this.state.leaderboard;
    for (let i = 0; i < 5; i++) {
      if (!lb[i] || score > lb[i].score) {
        return i;
      }
    }
    return -1;
  }

  private finalizeHighScoreInitials(initials: string): void {
    const entry: LeaderboardEntry = {
      initials: initials.toUpperCase().slice(0, 3),
      score: this.state.score,
      dishes: this.state.dishesCompleted,
    };
    const next = [...this.state.leaderboard, entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const rank = next.findIndex((e) => e === entry);
    this.state.highScoreRank = rank;
    this.state.highScoreEntryActive = false;
    this.dmd.clearHighScoreEntry();
    this.leftHeldForDmd = false;
    this.rightHeldForDmd = false;
    this.gameoverInputGuardUntil = performance.now() + 900;
    this.saveLeaderboard(next);
    this.awardTrophy('high_score_record', { showDmd: false, grantBonus: false });
    this.audio.playSlotWin();
    this.audio.playChefVoice('tali_che_genio', true);
    this.haptics.celebration();
    this.hud.sync(this.state);
  }

  private loadLocalTrophyCollection(): TrophyDynamicAward[] {
    try {
      const raw = window.localStorage.getItem(TROPHY_COLLECTION_STORAGE_KEY);
      if (!raw) return [];
      return sanitizeSavedTrophies(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  private mergeTrophyCollections(
    primary: readonly TrophyDynamicAward[],
    secondary: readonly TrophyDynamicAward[]
  ): TrophyDynamicAward[] {
    const map = new Map<string, TrophyDynamicAward>();
    for (const item of primary) {
      map.set(item.id, item);
    }
    for (const item of secondary) {
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
    return Array.from(map.values());
  }

  private syncUnlockedTrophiesState(): void {
    this.state.runTrophyAwarded = this.runTrophyAwarded;
    this.state.unlockedTrophies = this.runTrophyAwarded
      ? [...this.collectedTrophies, this.runTrophyAwarded]
      : [...this.collectedTrophies];
  }

  private saveTrophyCollection(): void {
    const combined = this.runTrophyAwarded
      ? [...this.collectedTrophies, this.runTrophyAwarded]
      : [...this.collectedTrophies];
    try {
      window.localStorage.setItem(TROPHY_COLLECTION_STORAGE_KEY, JSON.stringify(combined));
    } catch {
      // Ignore storage write errors in restricted contexts
    }
    saveState('trophy_collection', combined);
  }

  private commitRunTrophyToCollection(): void {
    if (
      this.runTrophyAwarded &&
      !this.collectedTrophies.some((t) => t.id === this.runTrophyAwarded?.id)
    ) {
      this.collectedTrophies = [...this.collectedTrophies, this.runTrophyAwarded];
    }
    this.runTrophyAwarded = null;
    this.syncUnlockedTrophiesState();
    this.saveTrophyCollection();
  }

  private awardTrophy(
    trigger: TrophyTriggerKind,
    opts?: { recipeName?: string; showDmd?: boolean; grantBonus?: boolean }
  ): TrophyDynamicAward | null {
    this.runMilestonesHit.add(trigger);

    const award = buildDynamicTrophyAward(trigger, {
      score: this.state.score,
      dishesCompleted: this.state.dishesCompleted,
      combo: this.state.combo,
      multiplier: this.state.multiplier,
      highScoreRank: this.state.highScoreRank,
      unlockedCount: this.state.unlockedTrophies.length,
      recipeName: opts?.recipeName,
    });
    if (!award) return null;

    // Already collected in a previous game: skip so the player unlocks a new prize in this run
    if (this.collectedTrophies.some((t) => t.id === award.id)) {
      if (
        trigger !== 'grand_champion' &&
        this.runMilestonesHit.size >= 3 &&
        !this.collectedTrophies.some((t) => t.id === 'trio_pop')
      ) {
        return this.awardTrophy('grand_champion', { showDmd: false, grantBonus: opts?.grantBonus });
      }
      return null;
    }

    // Strictly at most 1 new trophy per game:
    // - If none awarded yet in this game, award this one.
    // - If one was already awarded in this game, only upgrade it if the new milestone
    //   is for the same trophy (stronger label) or has higher prestige!
    const prevRunAward = this.runTrophyAwarded;
    let bonusDelta = award.rewardPoints;
    if (prevRunAward) {
      if (prevRunAward.id === award.id) {
        if (
          (trigger === 'master_recipes' && prevRunAward.triggerKind !== 'master_recipes') ||
          (trigger === 'high_score_record' && prevRunAward.triggerKind !== 'high_score_record') ||
          (trigger === 'service_multiball' && prevRunAward.triggerKind === 'pressure_pot_lock')
        ) {
          this.runTrophyAwarded = {
            ...award,
            rewardPoints: prevRunAward.rewardPoints,
          };
          this.syncUnlockedTrophiesState();
          this.saveTrophyCollection();
        }
        return null;
      }
      if (award.prestige <= prevRunAward.prestige) {
        // Keep the higher-prestige trophy already earned in this game (max 1 per game)
        if (
          trigger !== 'grand_champion' &&
          this.runMilestonesHit.size >= 3 &&
          !this.collectedTrophies.some((t) => t.id === 'trio_pop')
        ) {
          return this.awardTrophy('grand_champion', { showDmd: false, grantBonus: opts?.grantBonus });
        }
        return null;
      }
      bonusDelta = Math.max(0, award.rewardPoints - prevRunAward.rewardPoints);
    }

    this.runTrophyAwarded = award;
    this.syncUnlockedTrophiesState();
    this.saveTrophyCollection();

    if (opts?.grantBonus !== false && bonusDelta > 0) {
      this.state.score += bonusDelta;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
        saveState('high_score', this.state.highScore);
      }
    }

    if (
      opts?.showDmd !== false &&
      this.state.screen === 'playing' &&
      !this.dmd.activeSlot &&
      !this.dmd.activeChoice &&
      !this.dmd.activeHighScoreEntry &&
      !this.state.serviceModeActive
    ) {
      this.dmd.showEvent(
        `🏆 TROFEO: ${award.name.toUpperCase()}`,
        `${award.rewardLabel.toUpperCase()} · ¡DESCARGALO AL FINAL!`,
        award.accent,
        2.6,
        'NONE',
        undefined,
        'highfive',
        'normal'
      );
    }

    // Meta-milestone: hitting 3+ distinct milestones in a single game upgrades the run's single prize to Trío Pop if still uncollected
    if (
      trigger !== 'grand_champion' &&
      this.runMilestonesHit.size >= 3 &&
      !this.collectedTrophies.some((t) => t.id === 'trio_pop') &&
      this.runTrophyAwarded.id !== 'trio_pop'
    ) {
      return this.awardTrophy('grand_champion', { showDmd: false, grantBonus: opts?.grantBonus });
    }

    return this.runTrophyAwarded;
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / Math.max(h, 1);

    this.camera.aspect = aspect;
    if (aspect < 0.72) {
      this.camera.fov = 48;
    } else if (aspect < 1.15) {
      this.camera.fov = 45;
    } else {
      this.camera.fov = 43;
    }
    this.camera.updateProjectionMatrix();

    if (!this.camInitialized) {
      this.updateCamera(0);
      this.camInitialized = true;
    } else {
      this.updateCamera(0.016);
    }

    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }

  private updateCamera(dt: number): void {
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 0.72;
    const isTablet = aspect >= 0.72 && aspect < 1.15;

    let posSpeed = 4.5;
    let lookSpeed = 6.0;

    if (this.dmd?.activeHighScoreEntry) {
      // === PRO FRONT-FACING BACKBOX DMD ZOOM FOR ARCADE HIGH SCORE INITIALS ENTRY ===
      // Dead-on perpendicular (0° pitch/yaw) and tightly framed on the central 3-initial entry layout
      const dmdC = this.table.dmdWorldCenter;
      const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const tanHalfV = Math.tan(vFovRad * 0.5);
      // Central 580px of the 960px DMD holds all title, 3 big initial boxes, and controls (~2.10 world units)
      const targetContentWidth = isPortrait ? 2.12 : 2.38;
      const widthFill = isPortrait ? 0.93 : 0.90;
      const heightFill = isPortrait ? 0.78 : 0.70;
      const distForWidth = (targetContentWidth * 0.5) / (tanHalfV * aspect * widthFill);
      const distForHeight = (0.98 * 0.5) / (tanHalfV * heightFill);
      const dist = Math.max(distForWidth, distForHeight, 1.78);
      // Keep camera & look target at identical Y so the DMD is 100% square and front-facing
      const yShift = aspect > 1.85 ? 0.05 : 0.0;

      this.camDesiredPos.set(dmdC.x, dmdC.y - yShift, dmdC.z + dist);
      this.camDesiredLook.set(dmdC.x, dmdC.y - yShift, dmdC.z);
      posSpeed = 10.5;
      lookSpeed = 12.5;
    } else if (this.state.screen !== 'playing') {
      // === CINEMATIC ARCADE ATTRACT-MODE 3-SHOT CABINET SHOWCASE (inspired by reference sheets) ===
      const tourT = this.elapsed % 13.5;
      if (tourT < 5.5) {
        // Shot 1: Hero three-quarter full-cabinet orbit showing translite, neon speakers, coin door & playfield
        const p = tourT / 5.5;
        const ang = THREE.MathUtils.lerp(-0.46, 0.42, 0.5 - 0.5 * Math.cos(p * Math.PI));
        const rad = isPortrait ? 14.8 : isTablet ? 13.2 : 12.2;
        this.camDesiredPos.set(Math.sin(ang) * rad * 0.72, isPortrait ? 8.8 : 7.4, Math.cos(ang) * rad);
        this.camDesiredLook.set(0, 0.85, -0.65);
        posSpeed = 2.4;
        lookSpeed = 3.2;
      } else if (tourT < 9.5) {
        // Shot 2: Low-angle macro sweep gliding over glowing flippers, burger deck art & pop bumpers
        const p = (tourT - 5.5) / 4.0;
        const sx = THREE.MathUtils.lerp(-1.4, 1.2, p);
        const sz = THREE.MathUtils.lerp(6.8, 4.6, p);
        this.camDesiredPos.set(sx, isPortrait ? 5.8 : 4.2, sz);
        this.camDesiredLook.set(-0.2, 0.15, THREE.MathUtils.lerp(1.4, -1.6, p));
        posSpeed = 2.2;
        lookSpeed = 2.8;
      } else {
        // Shot 3: Crisp Backbox & Translite showcase pulling back smoothly to full machine
        const p = (tourT - 9.5) / 4.0;
        const dist = THREE.MathUtils.lerp(isPortrait ? 7.4 : 5.6, isPortrait ? 11.8 : 9.8, p);
        this.camDesiredPos.set(Math.sin(p * Math.PI) * 1.6, THREE.MathUtils.lerp(3.4, 7.6, p), -3.2 + dist);
        this.camDesiredLook.set(0, THREE.MathUtils.lerp(3.1, 0.8, p), THREE.MathUtils.lerp(-5.2, -0.6, p));
        posSpeed = 2.2;
        lookSpeed = 2.8;
      }
    } else if (this.state.introActive) {
      // === ENHANCED 6-BEAT CINEMATIC MACHINE SHOWCASE & COIN-INSERT INTRO CAMERA ===
      this.table.playfieldRoot.updateMatrixWorld(true);
      this.tmpCoinWorld.set(-0.36, -0.78, 5.78);
      this.table.playfieldRoot.localToWorld(this.tmpCoinWorld);

      if (this.introElapsed < 1.10) {
        // Beat 0: Close-up three-quarter angle framing the sculpted fingers, palm, wristwatch & golden token!
        const zoomDist = isPortrait ? 3.1 : 2.25;
        this.camDesiredPos.set(this.tmpCoinWorld.x + 0.88, this.tmpCoinWorld.y + 0.36, this.tmpCoinWorld.z + zoomDist);
        this.camDesiredLook.set(this.tmpCoinWorld.x + 0.04, this.tmpCoinWorld.y - 0.06, this.tmpCoinWorld.z + 0.16);
        posSpeed = 6.8;
        lookSpeed = 8.0;
      } else if (this.introElapsed < 2.35) {
        // Beat 1: Spotlight on SARTÉN POP (retractable center frying pan & flippers igniting!)
        const p = THREE.MathUtils.clamp((this.introElapsed - 1.10) / 1.25, 0, 1);
        const ease = p * p * (3 - 2 * p);
        this.tmpPt.set(SKILLET_POP_POS.x, 0.28, SKILLET_POP_POS.z);
        this.table.playfieldRoot.localToWorld(this.tmpPt);
        const orbitX = THREE.MathUtils.lerp(-1.55, 1.05, ease);
        const camY = this.tmpPt.y + (isPortrait ? 4.3 : 3.25);
        const camZ = this.tmpPt.z + (isPortrait ? 4.4 : 3.35);
        this.camDesiredPos.set(this.tmpPt.x + orbitX, camY, camZ);
        this.camDesiredLook.set(this.tmpPt.x, this.tmpPt.y + 0.12, this.tmpPt.z - 0.15);
        posSpeed = 4.6;
        lookSpeed = 6.0;
      } else if (this.introElapsed < 3.60) {
        // Beat 2: Spotlight on OLLA A PRESIÓN (Ball Lock) & Pop Bumpers igniting!
        const p = THREE.MathUtils.clamp((this.introElapsed - 2.35) / 1.25, 0, 1);
        const ease = p * p * (3 - 2 * p);
        this.tmpPt.set(BALL_LOCK_POS.x, 0.36, BALL_LOCK_POS.z);
        this.table.playfieldRoot.localToWorld(this.tmpPt);
        const orbitX = THREE.MathUtils.lerp(1.45, -0.55, ease);
        const camY = this.tmpPt.y + (isPortrait ? 4.2 : 3.15);
        const camZ = this.tmpPt.z + (isPortrait ? 4.45 : 3.4);
        this.camDesiredPos.set(this.tmpPt.x + orbitX, camY, camZ);
        this.camDesiredLook.set(this.tmpPt.x - 0.32 * ease, this.tmpPt.y + 0.15, this.tmpPt.z - 0.45 * ease);
        posSpeed = 4.4;
        lookSpeed = 5.8;
      } else if (this.introElapsed < 4.85) {
        // Beat 3: Sweeping flyover across RAMPA LOCA & upper standup targets!
        const p = THREE.MathUtils.clamp((this.introElapsed - 3.60) / 1.25, 0, 1);
        const ease = p * p * (3 - 2 * p);
        const sx = THREE.MathUtils.lerp(2.05, -2.05, ease);
        const sy = THREE.MathUtils.lerp(isPortrait ? 5.6 : 4.25, isPortrait ? 6.4 : 4.95, ease);
        const sz = THREE.MathUtils.lerp(isPortrait ? 3.4 : 2.35, isPortrait ? 2.6 : 1.75, ease);
        this.camDesiredPos.set(sx, sy, sz);
        this.camDesiredLook.set(THREE.MathUtils.lerp(0.85, -0.95, ease), 0.72, -2.45);
        posSpeed = 4.2;
        lookSpeed = 5.6;
      } else if (this.introElapsed < 6.00) {
        // Beat 4: Crisp Backbox DMD & Translite pop-art branding reveal ("BIENVENIDO A COCINA POP X")!
        const dmdC = this.table.dmdWorldCenter;
        const dist = isPortrait ? 6.1 : 4.15;
        this.camDesiredPos.set(0, dmdC.y + 0.38, dmdC.z + dist);
        this.camDesiredLook.set(0, dmdC.y + 0.22, dmdC.z);
        posSpeed = 4.8;
        lookSpeed = 6.2;
      } else {
        // Beat 5: Hero pullback settling smoothly into playable view with chrome ball ready in shooter lane!
        this.camDesiredPos.set(
          0.1,
          isPortrait ? 12.1 : isTablet ? 10.5 : 9.3,
          isPortrait ? 11.0 : isTablet ? 10.1 : 9.7
        );
        this.camDesiredLook.set(-0.08, 0.25, 1.15);
        posSpeed = 5.4;
        lookSpeed = 6.6;
      }
    } else if (this.serviceFlipShowcaseTimer > 0) {
      // === DRAMATIC 180° PANEL FLIP SHOWCASE FOR CHARLIE & TALI MODO SERVICIO ===
      const dmdC = this.table.dmdWorldCenter;
      const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const tanHalfV = Math.tan(vFovRad * 0.5);
      const distForWidth = (3.65 * 0.5) / (tanHalfV * aspect * 0.80);
      const dist = Math.max(distForWidth, 3.2);
      this.camDesiredPos.set(dmdC.x, dmdC.y + 0.08, dmdC.z + dist);
      this.camDesiredLook.set(dmdC.x, dmdC.y, dmdC.z);
      posSpeed = 6.5;
      lookSpeed = 8.0;
    } else if (this.dmd?.activeChoice || this.dmd?.activeSlot) {
      // === PRO FRONT-FACING BACKBOX DMD ZOOM (CHOICE & SLOT-MACHINE BONUS) ===
      const dmdC = this.table.dmdWorldCenter;
      const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const tanHalfV = Math.tan(vFovRad * 0.5);
      const distForWidth = (3.48 * 0.5) / (tanHalfV * aspect * 0.84);
      const distForHeight = (0.98 * 0.5) / (tanHalfV * 0.44);
      const dist = Math.max(distForWidth, distForHeight, 2.55);

      this.camDesiredPos.set(dmdC.x, dmdC.y + 0.04, dmdC.z + dist);
      this.camDesiredLook.set(dmdC.x, dmdC.y, dmdC.z);
      posSpeed = 7.2;
      lookSpeed = 8.8;
    } else if (this.physics.activeScoop && this.state.activeBalls === 1) {
      // === DYNAMIC SCOOP HOLE TELEPORTER POV ===
      const sc = this.physics.activeScoop.state;
      const bp = this.physics.activeScoop.ball.body.translation();
      const toHole = SCOOP_HOLES.find((h) => h.id === sc.toId)!;
      this.table.playfieldRoot.updateMatrixWorld(true);

      this.tmpPt.set(bp.x, Math.max(0.18, bp.y + 0.2), bp.z);
      this.tmpPtNext.set(toHole.x, 0.22, toHole.z);
      this.table.playfieldRoot.localToWorld(this.tmpPt);
      this.table.playfieldRoot.localToWorld(this.tmpPtNext);

      if (sc.phase === 'suck') {
        // Swoop tight into the glowing vortex as the ball gets sucked in!
        this.camDesiredPos.set(this.tmpPt.x * 0.7, this.tmpPt.y + (isPortrait ? 3.2 : 2.3), this.tmpPt.z + (isPortrait ? 3.0 : 2.2));
        this.camDesiredLook.copy(this.tmpPt);
        posSpeed = 8.5;
        lookSpeed = 10.5;
      } else {
        // Low-angle tunnel transit glide tracking across to the exit scoop hole!
        this.camDesiredPos.set(
          THREE.MathUtils.lerp(this.tmpPt.x, this.tmpPtNext.x, 0.35),
          this.tmpPt.y + (isPortrait ? 2.6 : 1.85),
          this.tmpPt.z + (isPortrait ? 3.3 : 2.45)
        );
        this.camDesiredLook.lerpVectors(this.tmpPt, this.tmpPtNext, 0.65);
        posSpeed = 9.5;
        lookSpeed = 11.5;
      }
    } else if (this.physics.activeRamp && this.state.activeBalls === 1) {
      // === DYNAMIC BALL POV / CHASE CAMERA IN TUNNELS & RAILS ===
      const ramp = this.physics.activeRamp;
      const curve = this.table.rampCurves.get(ramp.id);
      if (curve) {
        const t = THREE.MathUtils.clamp(ramp.t, 0.0, 0.995);
        const tNext = THREE.MathUtils.clamp(t + 0.04, 0.01, 1.0);
        this.table.playfieldRoot.updateMatrixWorld(true);

        this.tmpPt.copy(curve.getPoint(t));
        this.tmpPtNext.copy(curve.getPoint(tNext));
        this.table.playfieldRoot.localToWorld(this.tmpPt);
        this.table.playfieldRoot.localToWorld(this.tmpPtNext);

        this.tmpTang.subVectors(this.tmpPtNext, this.tmpPt);
        if (this.tmpTang.lengthSq() < 1e-6) {
          this.tmpTang.set(0, 0, 1);
        } else {
          this.tmpTang.normalize();
        }

        const chaseBack = isPortrait ? 1.55 : 1.32;
        const chaseUp = isPortrait ? 0.72 : 0.58;
        this.camDesiredPos
          .copy(this.tmpPt)
          .addScaledVector(this.tmpTang, -chaseBack);
        this.camDesiredPos.y += chaseUp;

        this.camDesiredLook
          .copy(this.tmpPt)
          .addScaledVector(this.tmpTang, 1.45);
        this.camDesiredLook.y += 0.06;

        posSpeed = 9.0;
        lookSpeed = 11.5;
      }
    } else if (
      this.physics.skilletPhase === 'cooking' ||
      this.physics.skilletPhase === 'ejecting' ||
      this.skilletPopTimer > 0
    ) {
      // === SARTÉN POP MICRO-ZOOM & PUNCHY EJECT CAMERA POP ===
      this.table.playfieldRoot.updateMatrixWorld(true);
      this.tmpPt.set(SKILLET_POP_POS.x, 0.26, SKILLET_POP_POS.z);
      this.table.playfieldRoot.localToWorld(this.tmpPt);

      const isPop = this.physics.skilletPhase === 'ejecting' || this.skilletPopTimer > 0;
      const popKick = this.skilletPopTimer > 0 ? Math.sin((this.skilletPopTimer / 0.45) * Math.PI) : 0;
      const zoomY = (isPortrait ? 6.0 : isTablet ? 5.1 : 4.55) + (isPop ? 1.05 + popKick * 0.95 : 0);
      const zoomZ = (isPortrait ? 4.85 : isTablet ? 4.15 : 3.65) + (isPop ? 0.95 + popKick * 0.85 : 0);
      this.camDesiredPos.set(
        this.tmpPt.x * 0.65 + (isPop ? 0 : Math.sin(this.elapsed * 14) * 0.04),
        this.tmpPt.y + zoomY,
        this.tmpPt.z + zoomZ
      );
      this.camDesiredLook.set(this.tmpPt.x, this.tmpPt.y + (isPop ? 0.35 : 0.12), this.tmpPt.z - (isPop ? 0.45 : 0.05));
      posSpeed = isPop ? 10.5 : 7.8;
      lookSpeed = isPop ? 12.0 : 9.2;
    } else if (this.launchPovTimer > 0 && this.state.activeBalls === 1) {
      // === LAUNCH POV CAMERA FOLLOWING THE BALL ROCKETING UP THE SHOOTER LANE ===
      this.table.playfieldRoot.updateMatrixWorld(true);
      const bx = this.state.player.x;
      const bz = this.state.player.z;
      this.tmpPt.set(bx, 0.24, bz);
      this.table.playfieldRoot.localToWorld(this.tmpPt);

      this.camDesiredPos.set(
        THREE.MathUtils.clamp(this.tmpPt.x * 0.84 + 0.14, -1.6, 2.75),
        this.tmpPt.y + (isPortrait ? 2.55 : isTablet ? 2.1 : 1.75),
        this.tmpPt.z + (isPortrait ? 3.25 : isTablet ? 2.75 : 2.35)
      );
      this.camDesiredLook.set(
        this.tmpPt.x * 0.72,
        this.tmpPt.y + 0.14,
        this.tmpPt.z - 2.65
      );
      posSpeed = 9.2;
      lookSpeed = 11.5;
    } else if (this.lockCameraCueTimer > 0 && this.state.activeBalls === 1) {
      // === BRIEF OLLA A PRESIÓN BALL-LOCK VISUAL CUE (highlights rattling pot & fresh ball in shooter) ===
      if (isPortrait) {
        this.camDesiredPos.set(0.65, 9.6, 8.8);
        this.camDesiredLook.set(BALL_LOCK_POS.x * 0.72, 0.35, BALL_LOCK_POS.z + 1.25);
      } else if (isTablet) {
        this.camDesiredPos.set(0.6, 8.4, 8.1);
        this.camDesiredLook.set(BALL_LOCK_POS.x * 0.72, 0.35, BALL_LOCK_POS.z + 1.15);
      } else {
        this.camDesiredPos.set(0.55, 7.6, 7.8);
        this.camDesiredLook.set(BALL_LOCK_POS.x * 0.72, 0.35, BALL_LOCK_POS.z + 1.05);
      }
      posSpeed = 5.4;
      lookSpeed = 7.0;
    } else if (this.state.activeBalls > 1) {
      // === WIDE MULTIBALL VIEW SO ALL 3 BALLS + FLIPPED CHARLIE & TALI PANEL ARE READABLE ===
      if (isPortrait) {
        this.camDesiredPos.set(0, 12.6, 11.2);
        this.camDesiredLook.set(-0.15, 0.15, 0.35);
      } else if (isTablet) {
        this.camDesiredPos.set(0, 11.2, 10.4);
        this.camDesiredLook.set(-0.15, 0.15, 0.2);
      } else {
        this.camDesiredPos.set(0, 10.2, 10.1);
        this.camDesiredLook.set(-0.15, 0.25, 0.1);
      }
      posSpeed = 3.8;
      lookSpeed = 5.0;
    } else {
      // Smooth dynamic follow camera tracking the ball's journey up and down the playfield
      const bx = this.state.player.x;
      const bz = this.state.player.z;
      const vz = this.state.player.vz;

      const focusZ = THREE.MathUtils.clamp(bz + vz * 0.07, -4.6, 4.2);
      const tZ = THREE.MathUtils.clamp((focusZ + 4.5) / 8.5, 0, 1);
      const relX = THREE.MathUtils.clamp(bx - PLAYFIELD_CENTER_X, -2.5, 2.5);

      if (isPortrait) {
        const y = THREE.MathUtils.lerp(11.4, 12.2, tZ);
        const z = THREE.MathUtils.lerp(7.2, 11.1, tZ);
        const x = PLAYFIELD_CENTER_X * 0.25 + relX * 0.14;
        const ly = THREE.MathUtils.lerp(0.85, 0.25, tZ);
        const lz = THREE.MathUtils.lerp(-1.95, 1.15, tZ);
        const lx = PLAYFIELD_CENTER_X * 0.35 + relX * 0.18;
        this.camDesiredPos.set(x, y, z);
        this.camDesiredLook.set(lx, ly, lz);
      } else if (isTablet) {
        const y = THREE.MathUtils.lerp(9.6, 10.6, tZ);
        const z = THREE.MathUtils.lerp(6.0, 10.2, tZ);
        const x = PLAYFIELD_CENTER_X * 0.28 + relX * 0.18;
        const ly = THREE.MathUtils.lerp(0.85, 0.22, tZ);
        const lz = THREE.MathUtils.lerp(-2.1, 1.25, tZ);
        const lx = PLAYFIELD_CENTER_X * 0.40 + relX * 0.24;
        this.camDesiredPos.set(x, y, z);
        this.camDesiredLook.set(lx, ly, lz);
      } else {
        const y = THREE.MathUtils.lerp(8.4, 9.4, tZ);
        const z = THREE.MathUtils.lerp(5.6, 9.8, tZ);
        const x = PLAYFIELD_CENTER_X * 0.30 + relX * 0.22;
        const ly = THREE.MathUtils.lerp(0.95, 0.28, tZ);
        const lz = THREE.MathUtils.lerp(-2.25, 1.35, tZ);
        const lx = PLAYFIELD_CENTER_X * 0.45 + relX * 0.28;
        this.camDesiredPos.set(x, y, z);
        this.camDesiredLook.set(lx, ly, lz);
      }
    }

    if (dt <= 0 || !this.camInitialized) {
      this.camPos.copy(this.camDesiredPos);
      this.camLook.copy(this.camDesiredLook);
    } else {
      const posAlpha = 1 - Math.exp(-posSpeed * dt);
      const lookAlpha = 1 - Math.exp(-lookSpeed * dt);
      this.camPos.lerp(this.camDesiredPos, posAlpha);
      this.camLook.lerp(this.camDesiredLook, lookAlpha);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private bindKeyboard(): void {
    const matchKey = (e: KeyboardEvent) => {
      const k = (e.key || '').toLowerCase();
      const isLaunch =
        e.code === 'Space' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyS' ||
        e.code === 'Enter' ||
        k === ' ' ||
        k === 'arrowdown' ||
        k === 's' ||
        k === 'enter';
      const isLeft =
        e.code === 'ArrowLeft' ||
        e.code === 'KeyA' ||
        e.code === 'KeyZ' ||
        e.code === 'ShiftLeft' ||
        (k === 'shift' && e.location === KeyboardEvent.DOM_KEY_LOCATION_LEFT) ||
        k === 'arrowleft' ||
        k === 'a' ||
        k === 'z';
      const isRight =
        e.code === 'ArrowRight' ||
        e.code === 'KeyD' ||
        e.code === 'Slash' ||
        e.code === 'ShiftRight' ||
        (k === 'shift' && e.location === KeyboardEvent.DOM_KEY_LOCATION_RIGHT) ||
        k === 'arrowright' ||
        k === 'd' ||
        k === '/' ||
        k === '-';
      const isNudge =
        e.code === 'ArrowUp' ||
        e.code === 'KeyW' ||
        e.code === 'KeyX' ||
        k === 'arrowup' ||
        k === 'w' ||
        k === 'x';
      const keyId = `key:${e.code || k || e.location}`;
      return { isLaunch, isLeft, isRight, isNudge, keyId };
    };

    window.addEventListener('keydown', (e) => {
      const { isLaunch, isLeft, isRight, isNudge, keyId } = matchKey(e);
      if (this.state.highScoreEntryActive && this.dmd.activeHighScoreEntry) {
        if (isLeft || isRight || isLaunch) e.preventDefault();
        if (isLeft && !e.repeat) {
          this.setLeftFlipper(true, keyId);
        } else if (isRight && !e.repeat) {
          this.setRightFlipper(true, keyId);
        } else if (isLaunch && !e.repeat) {
          this.confirmHighScoreEntryStep();
        }
        return;
      }
      if (this.state.screen !== 'playing') {
        if (this.hud.isExportModalOpen()) {
          if (e.code === 'Escape' || e.key === 'Escape') {
            e.preventDefault();
            this.hud.closeExportModal();
          }
          return;
        }
        if ((e.code === 'Space' || e.code === 'Enter' || e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          const startBtn = document.getElementById('btn-start') as HTMLButtonElement | null;
          if (this.state.screen === 'title' && startBtn && !startBtn.disabled) {
            e.preventDefault();
            this.startGame();
          } else if (this.state.screen === 'gameover' && performance.now() >= this.gameoverInputGuardUntil) {
            e.preventDefault();
            this.startGame();
          }
        }
        return;
      }

      if (isLaunch || isLeft || isRight || isNudge) {
        e.preventDefault();
      }

      if (this.state.introActive) {
        if (isLaunch && !e.repeat && this.introElapsed > 0.15) {
          this.finishIntro();
          this.setPlungerHeld(true);
        } else if ((isLeft || isRight) && !e.repeat && this.introElapsed > 0.15) {
          this.finishIntro();
          if (isLeft) this.setLeftFlipper(true, keyId);
          else this.setRightFlipper(true, keyId);
        }
        return;
      }

      if (isLeft) {
        if (!e.repeat || (!this.leftFlipperSources.has(keyId) && !this.dmd.activeChoice && !this.dmd.activeSlot)) {
          this.setLeftFlipper(true, keyId);
        }
      } else if (isRight) {
        if (!e.repeat || (!this.rightFlipperSources.has(keyId) && !this.dmd.activeChoice && !this.dmd.activeSlot)) {
          this.setRightFlipper(true, keyId);
        }
      } else if (isLaunch) {
        if (!e.repeat) this.setPlungerHeld(true);
      } else if (isNudge && !e.repeat) {
        this.doNudge();
      }
    });

    window.addEventListener('keyup', (e) => {
      const { isLaunch, isLeft, isRight, keyId } = matchKey(e);
      if (isLeft) {
        this.setLeftFlipper(false, keyId);
      } else if (isRight) {
        this.setRightFlipper(false, keyId);
      } else if (isLaunch) {
        this.setPlungerHeld(false);
      }
    });

    window.addEventListener('blur', () => {
      this.clearAllFlipperInputs();
      if (this.plungerHeld) {
        this.setPlungerHeld(false);
      }
      this.canvasPointerRoles.clear();
      this.canvasTouchRoles.clear();
      this.canvasPlungerPointerId = null;
      this.canvasPlungerTouchId = null;
    });
  }

  private bindCanvasPlunger(): void {
    const handleCanvasContactStart = (
      contactId: number,
      clientX: number,
      clientY: number,
      isTouch: boolean
    ): void => {
      if (this.state.highScoreEntryActive && this.dmd.activeHighScoreEntry) {
        const rect = this.canvas.getBoundingClientRect();
        const relX = (clientX - rect.left) / Math.max(rect.width, 1);
        if (relX < 0.32) {
          this.dmd.cycleHighScoreLetter(-1);
          this.audio.playSfx('target_hit', { volume: 0.55, rate: 1.1 });
        } else if (relX > 0.68) {
          this.dmd.cycleHighScoreLetter(1);
          this.audio.playSfx('target_hit', { volume: 0.55, rate: 1.25 });
        } else {
          this.confirmHighScoreEntryStep();
        }
        return;
      }
      if (this.state.screen !== 'playing') return;
      if (this.state.introActive) {
        if (this.introElapsed > 0.15) {
          this.finishIntro();
        }
        return;
      }
      if (this.dmd.activeSlot) {
        this.stopActiveSlotReel();
        return;
      }

      const rect = this.canvas.getBoundingClientRect();
      const relX = (clientX - rect.left) / Math.max(rect.width, 1);
      const relY = (clientY - rect.top) / Math.max(rect.height, 1);
      const prefix = isTouch ? 'canvas-touch' : 'canvas';
      const sourceId = `${prefix}:${contactId}`;

      if (this.dmd.activeChoice) {
        if (relX < 0.32) {
          this.setLeftFlipper(true, sourceId);
          this.setLeftFlipper(false, sourceId);
        } else if (relX > 0.68) {
          this.setRightFlipper(true, sourceId);
          this.setRightFlipper(false, sourceId);
        } else {
          this.confirmDmdChoice();
        }
        return;
      }

      const roleMap = isTouch ? this.canvasTouchRoles : this.canvasPointerRoles;

      // If ball is waiting in shooter lane, tapping/pulling down in the right shooter zone launches it
      if (this.physics.isBallInShooterLane() && relX >= 0.65 && relY >= 0.22) {
        if (isTouch) {
          this.canvasPlungerTouchId = contactId;
        } else {
          this.canvasPlungerPointerId = contactId;
        }
        this.canvasPlungerStartY = clientY;
        roleMap.set(contactId, 'plunger');
        this.setPlungerHeld(true);
        return;
      }

      // Direct left/right playfield touch/click operates flippers (full multi-touch ready)
      if (relX < 0.5) {
        roleMap.set(contactId, 'left');
        this.setLeftFlipper(true, sourceId);
      } else {
        roleMap.set(contactId, 'right');
        this.setRightFlipper(true, sourceId);
      }
    };

    const handleCanvasContactEnd = (contactId: number, isTouch: boolean): void => {
      const roleMap = isTouch ? this.canvasTouchRoles : this.canvasPointerRoles;
      const role = roleMap.get(contactId);
      if (!role) return;
      roleMap.delete(contactId);
      const sourceId = `${isTouch ? 'canvas-touch' : 'canvas'}:${contactId}`;
      if (role === 'plunger') {
        if (isTouch && this.canvasPlungerTouchId === contactId) {
          this.canvasPlungerTouchId = null;
        } else if (!isTouch && this.canvasPlungerPointerId === contactId) {
          this.canvasPlungerPointerId = null;
        }
        this.setPlungerHeld(false);
      } else if (role === 'left') {
        this.setLeftFlipper(false, sourceId);
      } else if (role === 'right') {
        this.setRightFlipper(false, sourceId);
      }
    };

    let lastCanvasTouchPointerDownMs = 0;

    // Unified PointerEvents for touch, mouse, and pen (full multi-touch ready with pointer capture)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType === 'mouse' && document.activeElement !== this.canvas) {
        this.canvas.focus({ preventScroll: true });
      }
      if (this.state.screen !== 'playing' && !this.state.highScoreEntryActive) return;
      e.preventDefault();
      if (e.pointerType === 'touch') {
        lastCanvasTouchPointerDownMs = performance.now();
      }
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on detached/synthetic pointers
      }
      handleCanvasContactStart(e.pointerId, e.clientX, e.clientY, false);
    });

    window.addEventListener('pointermove', (e) => {
      if (this.canvasPlungerPointerId !== e.pointerId || !this.plungerHeld) return;
      const pullPx = Math.max(0, e.clientY - this.canvasPlungerStartY);
      const dragPower = Math.min(1.0, pullPx / 120);
      if (dragPower > this.state.plungerPower) {
        this.state.plungerPower = dragPower;
      }
    });

    const releaseCanvasPointer = (e: PointerEvent) => {
      handleCanvasContactEnd(e.pointerId, false);
    };

    window.addEventListener('pointerup', releaseCanvasPointer);
    window.addEventListener('pointercancel', releaseCanvasPointer);

    // Native TouchEvents with passive:false block iOS/Android pinch-zoom, double-tap zoom,
    // and long-press callout; also act as fallback when PointerEvent does not fire.
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.state.screen !== 'playing' && !this.state.highScoreEntryActive) return;
        e.preventDefault();
        if (performance.now() - lastCanvasTouchPointerDownMs > 80) {
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            handleCanvasContactStart(t.identifier, t.clientX, t.clientY, true);
          }
        }
      },
      { passive: false }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (this.state.screen !== 'playing') return;
        e.preventDefault();
        if (this.canvasPlungerTouchId === null || !this.plungerHeld) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.canvasPlungerTouchId) {
            const pullPx = Math.max(0, t.clientY - this.canvasPlungerStartY);
            const dragPower = Math.min(1.0, pullPx / 120);
            if (dragPower > this.state.plungerPower) {
              this.state.plungerPower = dragPower;
            }
          }
        }
      },
      { passive: false }
    );

    const onWindowTouchEnd = (e: TouchEvent) => {
      let matched = false;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const id = e.changedTouches[i].identifier;
        if (this.canvasTouchRoles.has(id)) {
          handleCanvasContactEnd(id, true);
          matched = true;
        }
      }
      if (matched && e.cancelable) {
        e.preventDefault();
      }
    };

    window.addEventListener('touchend', onWindowTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onWindowTouchEnd, { passive: false });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  private clearAllFlipperInputs(): void {
    this.leftFlipperSources.clear();
    this.rightFlipperSources.clear();
    this.leftHeldForDmd = false;
    this.rightHeldForDmd = false;
    this.physics?.resetFlippers();
  }

  private pollHardwareGamepad(): void {
    if (this.state.screen !== 'playing' || this.state.introActive || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (!gp) return;

    const leftDown = Boolean(gp.buttons[4]?.pressed || gp.buttons[6]?.pressed || gp.buttons[14]?.pressed);
    const rightDown = Boolean(gp.buttons[5]?.pressed || gp.buttons[7]?.pressed || gp.buttons[15]?.pressed);
    const launchDown = Boolean(gp.buttons[0]?.pressed || gp.buttons[13]?.pressed);

    if (leftDown !== this.prevGamepadLeft) {
      this.prevGamepadLeft = leftDown;
      this.setLeftFlipper(leftDown, 'gamepad');
    }
    if (rightDown !== this.prevGamepadRight) {
      this.prevGamepadRight = rightDown;
      this.setRightFlipper(rightDown, 'gamepad');
    }
    if (launchDown !== this.prevGamepadLaunch) {
      this.prevGamepadLaunch = launchDown;
      this.setPlungerHeld(launchDown);
    }
  }

  private confirmHighScoreEntryStep(): void {
    if (!this.dmd.activeHighScoreEntry) return;
    const doneInitials = this.dmd.confirmHighScoreLetter();
    if (doneInitials) {
      this.finalizeHighScoreInitials(doneInitials);
    } else {
      this.audio.playSlotLock(this.dmd.activeHighScoreEntry?.cursor ?? 1);
      this.haptics.targetHit();
    }
  }

  private setLeftFlipper(down: boolean, source = 'default'): void {
    if (!down) {
      this.leftFlipperSources.delete(source);
      this.leftHeldForDmd = false;
      if (this.leftFlipperSources.size === 0) {
        const wasPressed = this.physics.leftFlipperPressed;
        this.physics.leftFlipperPressed = false;
        if (wasPressed) {
          this.flipperInputDirty = true;
          if (this.state.screen === 'playing' && !this.dmd.activeChoice && !this.dmd.activeSlot) {
            this.audio.playSfx('flipper_down', { volume: 0.45, jitter: 0.05, minGapMs: 12 });
          }
        }
      }
      return;
    }

    if (this.state.highScoreEntryActive && this.dmd.activeHighScoreEntry) {
      this.leftHeldForDmd = true;
      if (this.rightHeldForDmd) {
        this.confirmHighScoreEntryStep();
      } else {
        this.dmd.cycleHighScoreLetter(-1);
        this.audio.playSfx('target_hit', { volume: 0.55, rate: 1.1 });
      }
      return;
    }

    if (this.state.screen !== 'playing') return;
    if (this.state.introActive) {
      if (this.introElapsed > 0.15) this.finishIntro();
      else return;
    }
    this.audio.unlockAndStartBgm();

    if (this.dmd.activeSlot) {
      this.stopActiveSlotReel();
      return;
    }

    if (this.dmd.activeChoice) {
      this.leftHeldForDmd = true;
      if (this.rightHeldForDmd) {
        this.confirmDmdChoice();
      } else {
        this.dmd.moveChoice(-1);
        this.state.dmdChoiceIndex = this.dmd.activeChoice?.selectedIndex ?? 0;
        this.audio.playSfx('target_hit', { volume: 0.55, rate: 1.1 });
      }
      return;
    }

    const wasHeld = this.leftFlipperSources.size > 0;
    this.leftFlipperSources.add(source);
    this.physics.leftFlipperPressed = true;
    this.physics.triggerLeftFlipperPulse(0.092);
    if (!wasHeld) {
      this.flipperInputDirty = true;
      this.leftFlipperFlash = 1.0;
      this.audio.playSfx('flipper_up', { volume: 0.72, jitter: 0.05, minGapMs: 12 });
      this.haptics.flipperPress();
    }
  }

  private setRightFlipper(down: boolean, source = 'default'): void {
    if (!down) {
      this.rightFlipperSources.delete(source);
      this.rightHeldForDmd = false;
      if (this.rightFlipperSources.size === 0) {
        const wasPressed = this.physics.rightFlipperPressed;
        this.physics.rightFlipperPressed = false;
        if (wasPressed) {
          this.flipperInputDirty = true;
          if (this.state.screen === 'playing' && !this.dmd.activeChoice && !this.dmd.activeSlot) {
            this.audio.playSfx('flipper_down', { volume: 0.45, jitter: 0.05, minGapMs: 12 });
          }
        }
      }
      return;
    }

    if (this.state.highScoreEntryActive && this.dmd.activeHighScoreEntry) {
      this.rightHeldForDmd = true;
      if (this.leftHeldForDmd) {
        this.confirmHighScoreEntryStep();
      } else {
        this.dmd.cycleHighScoreLetter(1);
        this.audio.playSfx('target_hit', { volume: 0.55, rate: 1.25 });
      }
      return;
    }

    if (this.state.screen !== 'playing') return;
    if (this.state.introActive) {
      if (this.introElapsed > 0.15) this.finishIntro();
      else return;
    }
    this.audio.unlockAndStartBgm();

    if (this.dmd.activeSlot) {
      this.stopActiveSlotReel();
      return;
    }

    if (this.dmd.activeChoice) {
      this.rightHeldForDmd = true;
      if (this.leftHeldForDmd) {
        this.confirmDmdChoice();
      } else {
        this.dmd.moveChoice(1);
        this.state.dmdChoiceIndex = this.dmd.activeChoice?.selectedIndex ?? 0;
        this.audio.playSfx('target_hit', { volume: 0.55, rate: 1.25 });
      }
      return;
    }

    const wasHeld = this.rightFlipperSources.size > 0;
    this.rightFlipperSources.add(source);
    this.physics.rightFlipperPressed = true;
    this.physics.triggerRightFlipperPulse(0.092);
    if (!wasHeld) {
      this.flipperInputDirty = true;
      this.rightFlipperFlash = 1.0;
      this.audio.playSfx('flipper_up', { volume: 0.72, jitter: 0.05, minGapMs: 12 });
      this.haptics.flipperPress();
    }
  }

  private setPlungerHeld(down: boolean): void {
    if (this.state.highScoreEntryActive && this.dmd.activeHighScoreEntry) {
      if (down) this.confirmHighScoreEntryStep();
      return;
    }
    if (this.state.screen !== 'playing') return;
    if (this.state.introActive) {
      if (down && this.introElapsed > 0.35) {
        this.finishIntro();
      } else {
        return;
      }
    }
    this.audio.unlockAndStartBgm();

    if (this.dmd.activeSlot) {
      if (down) this.stopActiveSlotReel();
      return;
    }
    if (this.dmd.activeChoice) {
      if (down) this.confirmDmdChoice();
      return;
    }

    if (down) {
      if (this.physics.isBallInShooterLane()) {
        this.plungerHeld = true;
      }
    } else if (this.plungerHeld) {
      this.plungerHeld = false;
      this.pendingBallBonusTitle = null;
      this.pendingBallBonusDelay = 0;
      // Quick tap launches at strong crisp arcade power; holding lets the player tune shot power
      const p =
        this.state.plungerPower < 0.25
          ? 0.78 + Math.random() * 0.14
          : Math.max(0.55, this.state.plungerPower);
      this.physics.launchBall(p);
      this.state.plungerPower = 0;
      this.plungerSnapTimer = 0.28;
      this.activateSkillShot();
      if (p >= 0.72 || this.state.skillShotActive) {
        this.launchPovTimer = 0.95;
      }
      this.particles.spawnSteamPuff(SHOOTER_CENTER_X, 0.22, 4.45, 7);
      this.particles.spawnNeonSparks(SHOOTER_CENTER_X, 0.22, 4.45, 0xffe066, 14);
      if (this.armedLaunchBarrier > 0) {
        this.activateDrainBarrier(this.armedLaunchBarrier, false);
        this.armedLaunchBarrier = 0;
      }
      this.audio.playSfx('plunger_launch', { volume: 0.85 });
      this.audio.playChefVoice('charlie_voy_caliente', false);
      const laneLabel = TOP_ROLLOVERS[this.state.skillShotLaneIndex]?.label ?? 'O';
      this.dmd.showEvent(
        '🎯 ¡TIRO DE PRECISIÓN!',
        `PEGALE AL CARRIL "${laneLabel}" (+25,000 PTS)`,
        '#ffe033',
        2.0,
        'CHARLIE',
        'CHARLIE: "¡VOY CALIENTE! ¡CLAVALA ARRIBA!"',
        'normal',
        'low'
      );
      this.haptics.plungerLaunch();
    }
  }

  private doNudge(): void {
    if (this.state.screen !== 'playing' || this.dmd.activeChoice || this.dmd.activeSlot || this.state.introActive) return;
    this.physics.nudge((Math.random() - 0.5) * 1.4, -0.7);
    this.addShake(0.16, 0.14);
    this.audio.playSfx('flipper_down', { volume: 0.5, rate: 0.7 });
    this.haptics.nudge();
  }

  private openInteractiveSlot(title: string, modeTag: string, forcedSymbol?: SlotSymbol): void {
    this.clearAllFlipperInputs();
    this.dmd.clearChoice();
    this.state.dmdChoiceActive = false;
    this.pendingSlotPrizeAction = null;
    this.dmd.startInteractiveSlot(title, modeTag, forcedSymbol);
    this.state.slotActive = true;
    this.state.slotReelsLocked = 0;
    this.audio.playSfx('power_up', { volume: 0.72, rate: 1.15 });
    this.hud.sync(this.state);
  }

  private stopActiveSlotReel(): void {
    if (!this.dmd.activeSlot) return;
    const locked = this.dmd.stopNextSlotReel();
    if (locked >= 0 && locked < 3) {
      this.audio.playSlotLock(locked);
      this.haptics.targetHit();
      this.triggerGriddleBurstLight(-0.28, -1.42, 0x38d8ff, 0xffe033, 1.0);
    } else if (locked === 99) {
      this.finishInteractiveSlot();
    }
    this.state.slotActive = this.dmd.activeSlot !== null;
    this.state.slotReelsLocked = this.dmd.activeSlot?.reelsLocked ?? 0;
    this.hud.sync(this.state);
  }

  private applySlotPrize(res: SlotPrizeResult): void {
    this.audio.playSlotWin();
    this.haptics.celebration();
    this.addShake(0.22, 0.11);
    this.triggerGriddleBurstLight(-0.28, -1.42, 0x38d8ff, 0x39ff5a, 1.45);
    this.particles.spawnBanterSparks(-0.28, 0.44, -1.42, 'BOTH', 20);

    if (res.points > 0) {
      this.addScore(res.points);
    }

    // Defer full-board mode prizes until finishInteractiveSlot() so the player sees them start on the full playfield!
    if (res.prizeKind === 'points') {
      this.audio.playChefVoice('tali_somos_cracks', true);
    } else if (res.prizeKind === 'rain') {
      this.pendingSlotPrizeAction = () => this.activateIngredientRain(true);
      this.audio.playChefVoice('tali_somos_cracks', true);
    } else if (res.prizeKind === 'fever') {
      this.pendingSlotPrizeAction = () => this.activateFeverMode(true);
      this.audio.playChefVoice('charlie_voy_caliente', true);
    } else if (res.prizeKind === 'extraball') {
      if (res.matchCount === 3 && this.state.ballsLeft < 5) {
        this.state.ballsLeft += 1;
        this.state.lives = this.state.ballsLeft;
        this.audio.playSfx('extra_ball', { volume: 0.92 });
      } else {
        this.state.dessertRampOpen = true;
      }
      this.audio.playChefVoice('tali_somos_cracks', true);
    } else if (res.prizeKind === 'multiplier') {
      const inc = res.matchCount === 3 ? 2 : 1;
      this.state.multiplier = Math.min(5, this.state.multiplier + inc);
      this.audio.playChefVoice('charlie_choca_cinco', true);
    } else if (res.prizeKind === 'delivery') {
      this.pendingSlotPrizeAction = () => this.activateNightDelivery(true);
    } else {
      this.state.multiplier = Math.min(5, this.state.multiplier + 1);
      this.audio.playChefVoice('chef_marchando', true);
    }

    saveState('high_score', this.state.highScore);
    this.hud.sync(this.state);
  }

  private finishInteractiveSlot(): void {
    this.state.slotActive = false;
    this.state.slotReelsLocked = 0;
    this.slotCooldown = SLOT_COOLDOWN;
    if (this.pendingServiceAfterSlot) {
      this.pendingServiceAfterSlot = false;
      this.pendingSlotPrizeAction = null;
      this.activateServiceMode(true);
    } else if (this.pendingSlotPrizeAction) {
      const action = this.pendingSlotPrizeAction;
      this.pendingSlotPrizeAction = null;
      action();
    } else {
      this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, 3.5);
    }
    this.hud.sync(this.state);
  }

  private openDishBonusChoice(title: string): void {
    this.clearAllFlipperInputs();
    this.dmd.clearSlotBonus();
    this.state.slotActive = false;
    this.dmd.openChoice(title, DISH_BONUS_OPTIONS, 9.0);
    this.state.dmdChoiceActive = true;
    this.state.dmdChoiceIndex = 0;
  }

  private openBallBonusChoice(title: string): void {
    this.clearAllFlipperInputs();
    this.dmd.clearSlotBonus();
    this.state.slotActive = false;
    this.dmd.openChoice(title, BALL_BONUS_OPTIONS, 8.5);
    this.state.dmdChoiceActive = true;
    this.state.dmdChoiceIndex = 0;
  }

  private confirmDmdChoice(): void {
    const chosen = this.dmd.confirmChoice();
    this.leftHeldForDmd = false;
    this.rightHeldForDmd = false;
    this.state.dmdChoiceActive = false;
    this.state.dmdChoiceIndex = 0;
    if (chosen) {
      this.applyDmdBonus(chosen);
    }
    this.hud.sync(this.state);
  }

  private applyDmdBonus(opt: DmdOption): void {
    this.audio.playSfx('recipe_complete', { volume: 0.85, rate: 1.15 });
    this.haptics.celebration();

    if (opt.id === 'fever_boost') {
      this.activateFeverMode();
    } else if (opt.id === 'score_jackpot') {
      const gained = this.addScore(3000);
      this.audio.playChefVoice('tali_somos_cracks', true);
      this.dmd.showEvent('¡JACKPOT DE COCINA!', `+${gained.toLocaleString('es-419')} PTS`, '#ffe033', 2.4, 'BOTH', undefined, 'highfive');
    } else if (opt.id === 'dessert_vip') {
      this.state.dessertRampOpen = true;
      this.state.multiplier = Math.min(5, this.state.multiplier + 1);
      this.audio.playChefVoice('tali_somos_cracks', true);
      this.dmd.showEvent('¡POSTRE VIP!', `RAMPA IZQ ABIERTA · MULTI X${this.state.multiplier}`, '#ff6be6', 2.4, 'BOTH', undefined, 'highfive');
    } else if (opt.id === 'mult_up') {
      this.state.multiplier = Math.min(5, this.state.multiplier + 1);
      this.audio.playChefVoice('tali_dame_apurate', true);
      this.dmd.showEvent('¡MULTIPLICADOR ARRIBA!', `MULTI X${this.state.multiplier} ACTIVO`, '#38e8ff', 2.2, 'TALI');
    } else if (opt.id === 'barrier_start') {
      this.armedLaunchBarrier = 10.0;
      this.audio.playChefVoice('charlie_voy_caliente', true);
      this.dmd.showEvent('🛡️ ¡VALLA LISTA!', 'SE ACTIVA 10S AL LANZAR LA BOLA', '#00f5ff', 2.4, 'CHARLIE');
    } else if (opt.id === 'olla_charge') {
      if (this.physics.lockedBalls < 2) {
        this.physics.lockedBalls += 1;
        this.state.lockedBalls = this.physics.lockedBalls;
        const gained = this.addScore(1000);
        this.audio.playPressureHiss(false);
        this.audio.playChefVoice('tali_oido_marcha', true);
        this.dmd.showEvent(`🔒 ¡OLLA ${this.state.lockedBalls}/3 CARGADA!`, `+${gained.toLocaleString('es-419')} PTS · ¡MÁS CERCA DEL MULTIBALL!`, '#39ff5a', 2.4, 'TALI');
      } else {
        const gained = this.addScore(3000);
        this.audio.playChefVoice('tali_somos_cracks', true);
        this.dmd.showEvent('🔒 ¡OLLA CASI LLENA!', `+${gained.toLocaleString('es-419')} PTS · ¡1 BOLA MÁS PARA MULTIBALL!`, '#ffe033', 2.4, 'BOTH', undefined, 'highfive');
      }
    } else if (opt.id === 'delivery_night') {
      this.activateNightDelivery(true);
    } else if (opt.id === 'open_dessert') {
      this.state.dessertRampOpen = true;
      this.audio.playChefVoice('charlie_voy_caliente', true);
      this.dmd.showEvent('¡RAMPA POSTRE ABIERTA!', 'APUNTÁ A LA RAMPA IZQUIERDA', '#ff6be6', 2.4, 'CHARLIE');
    } else if (opt.id === 'ingredient_rain') {
      this.activateIngredientRain(true);
    } else if (opt.id === 'score_boost') {
      const gained = this.addScore(1500);
      this.audio.playChefVoice('chef_marchando');
      this.dmd.showEvent('¡BONO DE SERVICIO!', `+${gained.toLocaleString('es-419')} PTS`, '#ffe033', 2.2);
    }

    this.triggerGriddleBurstLight(-0.28, -1.42, 0x38d8ff, 0xffe033, 1.2);
    this.particles.spawnBanterSparks(-0.28, 0.44, -1.42, 'BOTH', 16);
    saveState('high_score', this.state.highScore);
  }

  public startGame(): void {
    (document.activeElement as HTMLElement | null)?.blur?.();
    window.focus();
    this.canvas.focus({ preventScroll: true });
    this.canvasPointerRoles.clear();
    this.canvasTouchRoles.clear();
    this.canvasPlungerPointerId = null;
    this.canvasPlungerTouchId = null;
    this.audio.unlockAndStartBgm();
    this.audio.setServiceMode(false);
    this.audio.resetVoiceCooldowns();
    this.failDrainBanterIdx = 0;
    this.offOrderBanterIdx = 0;
    this.bumperBanterIdx = 0;
    this.rampBanterIdx = 0;
    this.banterDeliveryCount = 0;
    if (this.playedSignatureVoices.size >= SIGNATURE_BANTER_QUEUE.length) {
      this.playedSignatureVoices.clear();
    }
    this.pendingBallBonusTitle = null;
    this.pendingBallBonusDelay = 0;
    this.pendingServiceAfterSlot = false;
    this.pendingSlotPrizeAction = null;
    this.queuedMajorEvent = null;
    this.slotQueueDelay = 0;
    this.modeBreathingCooldown = 0;
    this.slotCooldown = 0;
    this.rainCooldown = 0;
    this.nightCooldown = 0;
    this.tvMenuCooldown = 0;
    this.expressCooldown = 0;
    this.futureCooldown = 0;
    this.skilletCooldown = 0;
    this.scoopServiceCooldown = 0;
    this.multiballCooldown = 0;
    this.armedLaunchBarrier = 0;
    this.feverFlashTimer = 0;
    this.bumperRainHits = 0;
    this.rampDeliveryCount = 0;
    this.standupTvHits = 0;
    this.rampExpressHits = 0;
    this.futureChargeHits = 0;
    this.tvCritiqueTimer = 0;
    this.tvCritiqueIdx = 0;
    this.tvDebateToggle = 0;
    this.expressRushTimer = 0;
    this.futureBanterTimer = 0;
    this.criticPanicTimer = 0;
    this.criticPanicIdx = 0;
    this.nightBanterTimer = 0;
    this.rampSparkTimer = 0;
    this.rampFlashPulse = 0;
    this.ingredientRain.reset();
    this.futureChef.reset();
    this.griddleHeatPulse = 0;
    this.griddleFlashTimer = 0;
    this.rimBurstPulse = 0;
    this.state.screen = 'playing';
    this.state.score = 0;
    this.state.ballsLeft = 3;
    this.state.lives = 3;
    this.state.activeBalls = 1;
    this.state.multiplier = 1;
    this.state.feverActive = false;
    this.state.feverTimeLeft = 0;
    this.state.serviceModeActive = false;
    this.state.serviceProgress = 0;
    this.state.dmdFlipped = false;
    this.dmdFlipAngle = 0;
    this.serviceFlipShowcaseTimer = 0;
    this.serviceChatterTimer = 0;
    this.pendingBanterReply = null;
    this.plungerSnapTimer = 0;
    this.launchPovTimer = 0;
    this.skilletPopTimer = 0;
    this.state.dessertRampOpen = false;
    this.state.dessertProgress = 0;
    this.state.dishesCompleted = 0;
    this.state.recipeIndex = 0;
    this.state.recipeStepIndex = 0;
    this.state.combo = 0;
    this.state.inShooterLane = true;
    this.state.plungerPower = 0;
    this.state.dmdChoiceActive = false;
    this.state.dmdChoiceIndex = 0;
    this.state.slotActive = false;
    this.state.slotReelsLocked = 0;
    this.state.inRamp = false;
    this.state.inScoop = false;
    this.state.ingredientRainActive = false;
    this.state.ingredientRainTimeLeft = 0;
    this.state.ingredientRainCombo = 0;
    this.state.criticActive = false;
    this.state.criticTimeLeft = 0;
    this.state.criticStepIndex = 0;
    this.state.criticDefeatedCount = 0;
    this.state.nightDeliveryActive = false;
    this.state.nightDeliveryTimeLeft = 0;
    this.state.tvMenuActive = false;
    this.state.tvMenuTimeLeft = 0;
    this.state.tvMenuRecipeIndex = 0;
    this.state.tvMenuStepIndex = 0;
    this.state.tvMenuJudgeScoreText = '10/10';
    this.state.tvMenuJudgeCritique = '';
    this.state.tvMenuCompletedCount = 0;
    this.state.expressOrdersActive = false;
    this.state.expressOrdersTimeLeft = 0;
    this.state.expressOrdersCompleted = 0;
    this.state.expressOrdersTotal = 3;
    this.state.expressOrdersTargetIndices = [0, 1, 2];
    this.state.expressOrdersWonCount = 0;
    this.state.futureChefActive = false;
    this.state.futureChefTimeLeft = 0;
    this.state.futureChefHits = 0;
    this.state.futureChefGoal = this.futureChef.goal;
    this.state.futureChefBonusClaimed = false;
    this.state.skillShotActive = false;
    this.state.skillShotLaneIndex = 0;
    this.state.skillShotTimeLeft = 0;
    this.state.highScoreEntryActive = false;
    this.state.highScoreRank = -1;
    this.state.lockedBalls = 0;
    this.state.lockEjecting = false;
    this.state.skilletActive = false;
    this.state.skilletPhase = 'hidden';
    this.state.skilletBallsInside = 0;
    this.state.drainBarrierActive = false;
    this.state.drainBarrierTimeLeft = 0;
    this.commitRunTrophyToCollection();
    this.runMilestonesHit.clear();
    this.lockEjectSteamTimer = 0;
    this.lockCaptureRattleTimer = 0;
    this.lockCameraCueTimer = 0;
    this.drainBarrierFlash = 0;
    this.plungerHeld = false;
    this.canvasPlungerPointerId = null;
    this.clearAllFlipperInputs();
    this.dmd.clearChoice();
    this.dmd.clearSlotBonus();
    this.dmd.clearHighScoreEntry();
    this.physics.resetAllMechanics();
    this.physics.resetBallToShooter();

    // Kick off the Enhanced 6-Beat Machine Showcase & Coin-Insert Intro Sequence!
    this.state.introActive = true;
    this.state.introStage = 0;
    this.introElapsed = 0;
    this.introCoinDropped = false;
    this.introPowerUpPlayed = false;
    this.introWaveStep = 0;
    this.introShowcaseStep = 0;
    this.introBallCuePlayed = false;
    this.introSkilletPreview = 0;
    this.introPotPreview = 0;
    this.dmd.setIntroMode('off', 0);
    this.table.coinIntroGroup.visible = true;
    this.syncMusicMode();
    this.hud.sync(this.state);
  }

  private resolveMusicMode(): MusicMode {
    if (this.state.screen !== 'playing') return 'normal';
    if (this.state.criticActive || this.state.expressOrdersActive) return 'urgent';
    if (this.state.tvMenuActive) return 'tv_menu';
    if (this.state.futureChefActive) return 'future';
    if (this.state.nightDeliveryActive) return 'night';
    if (this.state.serviceModeActive || this.state.activeBalls > 1) return 'service';
    return 'normal';
  }

  private syncMusicMode(): void {
    const targetMode = this.resolveMusicMode();
    this.state.musicMode = targetMode;
    this.audio.setMusicMode(targetMode, 650);
    this.audio.setFeverEnergy(this.state.screen === 'playing' && this.state.feverActive);
  }

  private finishIntro(): void {
    if (!this.state.introActive) return;
    this.state.introActive = false;
    this.state.introStage = 0;
    this.introSkilletPreview = 0;
    this.introPotPreview = 0;
    this.state.inShooterLane = this.physics.isBallInShooterLane();
    this.table.coinIntroGroup.visible = false;
    this.dmd.setIntroMode('none', 0);
    this.audio.ensureBgm();
    this.syncMusicMode();
    this.dmd.showEvent(
      '¡BOLA LISTA!',
      'ESPACIO / ↓ O TOCÁ LANZAR',
      '#ffe033',
      3.0,
      'BOTH',
      'CHARLIE: "¡VOY CALIENTE!" · TALI: "¡DAME, APÚRATE!"'
    );
    this.hud.sync(this.state);
  }

  private updateIntro(dt: number): void {
    this.introElapsed += dt;

    // Beat 0 (0.00s -> 1.10s): Sculpted 3D hand pinching & inserting the golden token into the slot
    if (this.introElapsed < 1.10) {
      this.state.introStage = 0;
      const p = THREE.MathUtils.clamp(this.introElapsed / 0.85, 0, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      const zSlide = 0.96 * (1 - ease) + 0.08;
      this.table.introHandGroup.position.set(0.05 * (1 - ease), -0.04 * (1 - ease), zSlide);
      this.table.introHandGroup.rotation.set(-0.12 * (1 - ease) + 0.05 * ease, 0.08 * (1 - ease), -0.08 * (1 - ease));

      if (!this.introCoinDropped) {
        this.table.introCoinMesh.visible = true;
        this.table.introCoinMesh.position.set(0.05 * (1 - ease), 0.015 - 0.04 * (1 - ease), zSlide - 0.14);
        this.table.introCoinMesh.rotation.set(0.18 * (1 - ease), 0, 0);
      }

      if (this.introElapsed >= 0.82 && !this.introCoinDropped) {
        this.introCoinDropped = true;
        this.table.introCoinMesh.visible = false;
        this.audio.playSfx('coin_insert', { volume: 0.95 });
        this.dmd.setIntroMode('coin', 0.5);
        this.table.coinSlotMat.emissive.setHex(0xffd700);
        this.table.coinSlotMat.emissiveIntensity = 3.2;
      }
    } else {
      const ret = THREE.MathUtils.clamp((this.introElapsed - 1.10) / 0.35, 0, 1);
      this.table.introHandGroup.position.z = 0.08 + ret * 1.45;
      this.table.introHandGroup.position.y = -0.18 * ret;
      if (ret >= 1) this.table.coinIntroGroup.visible = false;
    }

    // Beat 1 (1.10s -> 2.35s): Spotlight on SARTÉN POP + flipper & slingshot ignition!
    if (this.introElapsed >= 1.10 && this.introElapsed < 2.35) {
      this.state.introStage = 1;
      const localT = (this.introElapsed - 1.10) / 1.25;
      // Smoothly rise Sartén Pop for the showcase, hold sizzling, then retract as we pan away
      if (localT < 0.25) {
        this.introSkilletPreview = localT / 0.25;
      } else if (localT < 0.78) {
        this.introSkilletPreview = 1.0;
      } else {
        this.introSkilletPreview = Math.max(0, 1 - (localT - 0.78) / 0.22);
      }
    } else {
      this.introSkilletPreview = Math.max(0, this.introSkilletPreview - dt * 4.5);
    }

    if (this.introElapsed >= 1.12 && !this.introPowerUpPlayed) {
      this.introPowerUpPlayed = true;
      this.dmd.setIntroMode('showcase_skillet', 0.25);
      this.audio.playSfx('power_up', { volume: 0.84 });
      this.audio.playSkilletToss(false);
      this.leftFlipperFlash = 1.7;
      this.rightFlipperFlash = 1.7;
      this.leftLaneFlash = 1.6;
      this.rightLaneFlash = 1.6;
      this.lowerFlasherPulse = 1.8;
      this.lowerFlasherColor.setHex(0xff6b00);
      this.triggerGriddleBurstLight(SKILLET_POP_POS.x, SKILLET_POP_POS.z, 0xff6b00, 0xffe033, 1.45);
      this.particles.spawnFireBurst(SKILLET_POP_POS.x, 0.32, SKILLET_POP_POS.z, 18);
      this.particles.spawnSteamPuff(SKILLET_POP_POS.x, 0.42, SKILLET_POP_POS.z, 8);
      for (const vis of this.table.slingVisuals.values()) vis.flash = 1.4;
    }

    if (this.introElapsed >= 1.68 && this.introShowcaseStep < 1) {
      this.introShowcaseStep = 1;
      this.particles.spawnFireBurst(SKILLET_POP_POS.x, 0.36, SKILLET_POP_POS.z, 14);
      this.particles.spawnNeonSparks(SKILLET_POP_POS.x, 0.32, SKILLET_POP_POS.z, 0x00f5ff, 12);
      this.audio.playSfx('sizzle', { volume: 0.55 });
    }

    // Beat 2 (2.35s -> 3.60s): Spotlight on OLLA A PRESIÓN (Ball Lock) & Pop Bumpers!
    if (this.introElapsed >= 2.35 && this.introElapsed < 3.60) {
      this.state.introStage = 2;
      this.introPotPreview = 1.0;
    } else {
      this.introPotPreview = Math.max(0, this.introPotPreview - dt * 4.0);
    }

    if (this.introElapsed >= 2.35 && this.introShowcaseStep < 2) {
      this.introShowcaseStep = 2;
      this.dmd.setIntroMode('showcase_pot', 0.5);
      this.audio.playPressureHiss(false);
      this.triggerGriddleBurstLight(BALL_LOCK_POS.x, BALL_LOCK_POS.z, 0x00f5d4, 0xffe033, 1.5);
      this.particles.spawnSteamPuff(BALL_LOCK_POS.x, 0.58, BALL_LOCK_POS.z, 12);
      this.particles.spawnNeonSparks(BALL_LOCK_POS.x, 0.45, BALL_LOCK_POS.z, 0x39ff5a, 14);
    }

    // Sequential pop bumpers ignite during Beat 2 (2.60s, 2.86s, 3.12s)
    const bumperWaveTimes = [2.60, 2.86, 3.12];
    const bumperOrder = [2, 0, 1];
    for (let i = 0; i < bumperWaveTimes.length; i++) {
      const stepNum = i + 1;
      if (this.introElapsed >= bumperWaveTimes[i] && this.introWaveStep < stepNum) {
        this.introWaveStep = stepNum;
        const b = BUMPERS[bumperOrder[i]];
        const vis = this.table.bumperVisuals.get(b.id);
        if (vis) {
          vis.flash = 1.6;
          vis.spinVel = 15.0;
        }
        this.triggerGriddleBurstLight(b.x, b.z, b.emissive, b.color, 1.35);
        this.particles.spawnFireBurst(b.x, 0.42, b.z, 12);
        this.particles.spawnSteamPuff(b.x, 0.46, b.z, 5);
        this.audio.playSfx('cook_bell_ding', { volume: 0.55, rate: 0.96 + i * 0.14 });
      }
    }

    // Beat 3 (3.60s -> 4.85s): Spotlight on RAMPA LOCA & Standup Targets!
    if (this.introElapsed >= 3.60 && this.introElapsed < 4.85) {
      this.state.introStage = 3;
    }

    if (this.introElapsed >= 3.60 && this.introShowcaseStep < 3) {
      this.introShowcaseStep = 3;
      this.dmd.setIntroMode('showcase_ramp', 0.75);
      this.rampFlashSpeed = 1.15;
      this.rampFlashPulse = 2.1;
      this.audio.playRampKitchenSfx('right_ramp');
      this.triggerGriddleBurstLight(1.42, -2.45, 0xff2e93, 0x39ff5a, 1.5);
      for (const tDef of STANDUP_TARGETS) {
        const vis = this.table.targetVisuals.get(tDef.id);
        if (vis) {
          vis.flash = 1.5;
          vis.wobble = 0.95;
        }
        this.particles.spawnNeonSparks(tDef.x, 0.28, tDef.z, tDef.color, 8);
      }
      for (const hole of SCOOP_HOLES) {
        const sc = this.table.scoopVisuals.get(hole.id);
        if (sc) sc.flash = 1.5;
        this.particles.spawnNeonSparks(hole.x, 0.25, hole.z, hole.color, 10);
      }
    }

    if (this.introElapsed >= 4.22 && this.introShowcaseStep < 4) {
      this.introShowcaseStep = 4;
      this.rampFlashPulse = 1.8;
      this.triggerGriddleBurstLight(-1.96, -2.45, 0x6dff6b, 0xff2e93, 1.45);
      this.particles.spawnNeonSparks(-1.96, 0.42, -2.45, 0xff77cc, 14);
      this.particles.spawnNeonSparks(1.42, 0.42, -2.45, 0x00f5d4, 14);
      this.audio.playSfx('target_hit', { volume: 0.62, rate: 1.18 });
    }

    // Beat 4 (4.85s -> 6.00s): Backbox DMD & Pop-Art Branding Reveal ("BIENVENIDO A COCINA POP X")!
    if (this.introElapsed >= 4.85 && this.introElapsed < 6.00) {
      this.state.introStage = 4;
    }

    if (this.introElapsed >= 4.85 && this.introShowcaseStep < 5) {
      this.introShowcaseStep = 5;
      this.dmd.setIntroMode('boot', 1.0);
      this.audio.playServiceBell();
      this.audio.playChefVoice('chef_oido', true);
      this.upperFlasherPulse = 1.8;
      this.lowerFlasherPulse = 1.6;
      this.lowerFlasherColor.setHex(0xff2e93);
      this.rimBurstColor.setHex(0xffe033);
      this.rimBurstPulse = 1.8;
    }

    // Beat 5 (6.00s -> 6.80s): Hero Pullback & Shooter Lane Chrome Ball Sparkle!
    if (this.introElapsed >= 6.00) {
      this.state.introStage = 5;
    }

    if (this.introElapsed >= 6.10 && !this.introBallCuePlayed) {
      this.introBallCuePlayed = true;
      this.lowerFlasherPulse = 1.45;
      this.lowerFlasherColor.setHex(0xffe033);
      this.particles.spawnNeonSparks(SHOOTER_CENTER_X, 0.28, 4.38, 0xffe033, 18);
      this.particles.spawnNeonSparks(SHOOTER_CENTER_X, 0.28, 4.38, 0x38e8ff, 12);
      this.audio.playSfx('target_hit', { volume: 0.65, rate: 1.35 });
    }

    this.hud.sync(this.state);

    if (this.introElapsed >= INTRO_DURATION) {
      this.finishIntro();
    }
  }

  private addScore(basePoints: number): number {
    const mult =
      this.state.multiplier *
      (this.state.feverActive ? 2 : 1) *
      (this.state.nightDeliveryActive ? 3 : 1);
    const gained = Math.round(basePoints * mult);
    this.state.score += gained;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
    }
    return gained;
  }

  private activateSkillShot(): void {
    const laneIdx = this.skillShotLaneCursor % TOP_ROLLOVERS.length;
    this.skillShotLaneCursor += 1;
    this.state.skillShotActive = true;
    this.state.skillShotLaneIndex = laneIdx;
    this.state.skillShotTimeLeft = SKILL_SHOT_DURATION;
    this.hud.sync(this.state);
  }

  private getKitchenPhase(): 'early' | 'rush' | 'climax' {
    if (this.state.criticActive || this.state.dishesCompleted >= CRITIC_DISHES_INTERVAL || this.state.ballsLeft <= 1) {
      return 'climax';
    }
    if (
      this.state.dishesCompleted >= 1 ||
      this.state.ballsLeft === 2 ||
      this.state.serviceModeActive ||
      this.state.nightDeliveryActive ||
      this.state.ingredientRainActive ||
      this.state.lockedBalls >= 2
    ) {
      return 'rush';
    }
    return 'early';
  }

  private isAnyMajorModeActive(): boolean {
    return (
      this.state.criticActive ||
      this.state.serviceModeActive ||
      this.state.activeBalls > 1 ||
      this.state.lockEjecting ||
      this.state.nightDeliveryActive ||
      this.state.ingredientRainActive ||
      this.state.tvMenuActive ||
      this.state.expressOrdersActive ||
      this.state.futureChefActive
    );
  }

  private isCameraBusy(): boolean {
    return (
      this.state.inRamp ||
      this.state.inScoop ||
      this.state.slotActive ||
      this.state.dmdChoiceActive ||
      this.state.introActive ||
      this.serviceFlipShowcaseTimer > 0 ||
      this.lockCameraCueTimer > 0
    );
  }

  private canStartMajorModeNow(): boolean {
    return (
      !this.isAnyMajorModeActive() &&
      this.modeBreathingCooldown <= 0 &&
      !this.isCameraBusy() &&
      !this.state.inShooterLane &&
      !this.state.skillShotActive
    );
  }

  private queueMajorEvent(ev: QueuedMajorEvent): void {
    if (!this.queuedMajorEvent || ev.priority >= this.queuedMajorEvent.priority) {
      this.queuedMajorEvent = ev;
      if (ev.kind === 'slot') {
        this.slotQueueDelay = 0.55;
      }
    }
  }

  private processQueuedMajorEvent(): void {
    const ev = this.queuedMajorEvent;
    if (!ev) return;
    if (!this.canStartMajorModeNow()) return;
    if (ev.kind === 'slot') {
      if (this.slotQueueDelay > 0) return;
      if (this.slotCooldown > 0) {
        this.queuedMajorEvent = null;
        return;
      }
    }
    this.queuedMajorEvent = null;
    if (ev.kind === 'critic') {
      this.startCriticBoss();
    } else if (ev.kind === 'service') {
      this.activateServiceMode(true);
    } else if (ev.kind === 'tv_menu') {
      this.startTvSecretMenu();
    } else if (ev.kind === 'express') {
      this.startExpressOrders();
    } else if (ev.kind === 'future') {
      this.startFutureChef();
    } else if (ev.kind === 'night') {
      this.activateNightDelivery(true);
    } else if (ev.kind === 'rain') {
      this.activateIngredientRain(true);
    } else if (ev.kind === 'slot') {
      this.openInteractiveSlot(ev.title, ev.modeTag);
    }
  }

  private activateNightDelivery(showDmd = true): void {
    this.rampDeliveryCount = 0;
    this.state.nightDeliveryActive = true;
    this.state.nightDeliveryTimeLeft = NIGHT_DELIVERY_DURATION;
    this.awardTrophy('night_delivery', { showDmd: false });
    this.nightBanterTimer = 8.5;
    this.addShake(0.24, 0.13);
    this.haptics.celebration();
    this.upperFlasherPulse = 1.4;
    this.lowerFlasherPulse = 1.4;
    this.upperFlasherColor.setHex(0xa855ff);
    this.lowerFlasherColor.setHex(0x00f5ff);
    this.audio.playNightPowerCut();
    this.audio.playChefVoice('tali_delivery_nocturno', true);
    for (const b of BUMPERS) {
      this.particles.spawnNeonSparks(b.x, 0.42, b.z, 0x00f5ff, 14);
    }
    if (showDmd && !this.dmd.activeSlot) {
      this.dmd.showEvent(
        '🌙 ¡DELIVERY NOCTURNO 3X!',
        `¡SE CORTÓ LA LUZ! PUNTOS POR TRES (${Math.round(NIGHT_DELIVERY_DURATION)}S)`,
        '#a855ff',
        3.0,
        'BOTH',
        'TALI: "¡SE CORTÓ LA LUZ, CHARLIE! ¡PUNTOS POR TRES, METELE PATA!"',
        'normal',
        'high'
      );
    }
    this.hud.sync(this.state);
  }

  private startCriticBoss(): void {
    this.state.criticActive = true;
    this.state.criticTimeLeft = CRITIC_DURATION;
    this.state.criticStepIndex = 0;
    this.awardTrophy('critic_boss', { showDmd: false });
    this.criticPanicTimer = 9.0;
    this.addShake(0.32, 0.16);
    this.haptics.celebration();
    this.upperFlasherPulse = 1.6;
    this.lowerFlasherPulse = 1.4;
    this.upperFlasherColor.setHex(0xffd700);
    this.lowerFlasherColor.setHex(0xff1e56);
    this.audio.playCriticAlarm();
    this.audio.playChefVoice('critico_llegada', true);
    for (const b of BUMPERS) {
      this.particles.spawnFireBurst(b.x, 0.42, b.z, 14);
    }
    const seq = CRITIC_VIP_SEQUENCES[this.state.criticDefeatedCount % CRITIC_VIP_SEQUENCES.length];
    const first = seq[0];
    this.dmd.showEvent(
      '⭐ ¡EL CRÍTICO DE LA GUÍA!',
      `28S VIP · EMPEZÁ POR: ${first.hint.toUpperCase()}`,
      '#ffd700',
      3.8,
      'CRITIC',
      'CRÍTICO: "¡TIENEN SEGUNDOS PARA EL PLATO VIP... O LES CLAUSURO EL BOLICHE!"',
      'normal',
      'high'
    );
    // Special climax moment: raise central Sartén Pop if ready!
    if (this.physics.skilletPhase === 'hidden' && this.skilletCooldown <= 0) {
      this.physics.activateSkilletPop();
    }
    this.hud.sync(this.state);
  }

  private checkCriticProgress(hitZone: TargetZoneId): boolean {
    if (!this.state.criticActive) return false;
    const seq = CRITIC_VIP_SEQUENCES[this.state.criticDefeatedCount % CRITIC_VIP_SEQUENCES.length];
    const current = seq[this.state.criticStepIndex];
    if (!current || current.target !== hitZone) return false;

    this.state.criticStepIndex += 1;
    if (this.state.criticStepIndex < seq.length) {
      const gained = this.addScore(2000);
      this.audio.playSfx('target_hit', { volume: 0.95, rate: 1.22 });
      this.audio.playServiceBell();
      this.haptics.celebration();
      const panic = CRITIC_PANIC_BANTER[this.criticPanicIdx % CRITIC_PANIC_BANTER.length];
      this.criticPanicIdx += 1;
      this.audio.playChefVoice(panic.voice, true);
      const nextStep = seq[this.state.criticStepIndex];
      this.dmd.showEvent(
        `★ VIP ${this.state.criticStepIndex}/3: ${current.label} +${gained.toLocaleString('es-419')}`,
        `¡AHORA APUNTÁ A: ${nextStep.hint.toUpperCase()}!`,
        '#ffd700',
        2.6,
        'BOTH',
        panic.quote,
        panic.mood ?? 'argue',
        'high'
      );
    } else {
      this.winCriticBoss();
    }
    return true;
  }

  private winCriticBoss(): void {
    this.state.criticActive = false;
    this.state.criticTimeLeft = 0;
    this.state.criticStepIndex = 0;
    this.state.criticDefeatedCount += 1;
    this.state.multiplier = Math.min(5, this.state.multiplier + 1);
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
    // Direct huge VIP Jackpot!
    this.state.score += CRITIC_JACKPOT;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
    }
    this.audio.playSlotWin();
    this.audio.playServiceBell();
    this.audio.playChefVoice('critico_victoria', true);
    this.addShake(0.36, 0.18);
    this.haptics.celebration();
    this.triggerGriddleBurstLight(-0.28, -1.42, 0xffd700, 0x39ff5a, 1.5);
    for (const b of BUMPERS) {
      this.particles.spawnFireBurst(b.x, 0.45, b.z, 22);
      this.particles.spawnNeonSparks(b.x, 0.45, b.z, 0xffd700, 18);
    }
    this.dmd.showEvent(
      '⭐⭐⭐⭐⭐ ¡CRÍTICO CONQUISTADO!',
      `JACKPOT VIP +${CRITIC_JACKPOT.toLocaleString('es-419')} PTS`,
      '#ffd700',
      4.2,
      'CRITIC',
      'CRÍTICO: "¡SUBLIME! ¡CINCO ESTRELLAS PARA COCINA POP!"',
      'highfive',
      'high'
    );
    saveState('high_score', this.state.highScore);
    this.hud.sync(this.state);
  }

  private failCriticBoss(quietForDrain = false): void {
    if (!this.state.criticActive) return;
    this.state.criticActive = false;
    this.state.criticTimeLeft = 0;
    this.state.criticStepIndex = 0;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
    if (!quietForDrain) {
      this.audio.playSfx('drain', { volume: 0.78, rate: 0.85 });
      this.audio.playChefVoice('critico_furioso', true);
      this.addShake(0.28, 0.14);
      this.triggerGriddleBurstLight(-0.28, -1.42, 0xff1e56, 0xff3b00, 1.3);
      this.dmd.showEvent(
        '⭐☆☆☆☆ ¡EL CRÍTICO SE FUE FURIOSO!',
        'CHARLIE: "¡LA CONCHA DE LA LORA, NOS PUSO 1 ESTRELLA!"',
        '#ff2e63',
        4.0,
        'CRITIC',
        'CRÍTICO: "¡UN DESASTRE TOTAL! ¡ESTO ESTÁ CRUDO, FRÍO Y SALADO!"',
        'argue',
        'high'
      );
    }
    this.hud.sync(this.state);
  }

  // === EVENTO 1: "MENÚ SECRETO DE LA TELE" (Jueza Renata + Recetas vanguardistas + Críticas locas en DMD) ===
  private startTvSecretMenu(): void {
    const recipeIdx = this.state.tvMenuCompletedCount % TV_SECRET_RECIPES.length;
    const tvRecipe = TV_SECRET_RECIPES[recipeIdx];
    this.state.tvMenuActive = true;
    this.state.tvMenuTimeLeft = TV_MENU_DURATION;
    this.state.tvMenuRecipeIndex = recipeIdx;
    this.state.tvMenuStepIndex = 0;
    this.awardTrophy('tv_secret_menu', { showDmd: false });
    this.state.tvMenuJudgeScoreText = 'EN VIVO';
    this.state.tvMenuJudgeCritique = 'JUEZA RENATA: "¡SORPRENDEME, CHARLIE, O TE CLAVO UN CERO!"';
    this.standupTvHits = 0;
    this.tvCritiqueTimer = 6.8;
    this.addShake(0.28, 0.14);
    this.haptics.celebration();
    this.upperFlasherPulse = 1.5;
    this.lowerFlasherPulse = 1.3;
    this.upperFlasherColor.setHex(0xff2e93);
    this.lowerFlasherColor.setHex(0xffe033);
    this.audio.playTvShowSting();
    this.audio.playChefVoice('jueza_tele_inicio', true);
    for (const b of BUMPERS) {
      this.particles.spawnNeonSparks(b.x, 0.42, b.z, 0xffe033, 12);
    }
    const first = tvRecipe.steps[0];
    this.dmd.showEvent(
      '📺 ¡MENÚ SECRETO DE LA TELE!',
      `${tvRecipe.name.toUpperCase()} · ▶ ${first.hint.toUpperCase()}`,
      '#ffe033',
      3.6,
      'JUDGE',
      'JUEZA RENATA: "¡AL AIRE! ¡TENÉS SEGUNDOS O TE PONGO UN CERO!"',
      'argue',
      'high'
    );
    this.hud.sync(this.state);
  }

  private triggerTvJudgeCritique(isStepHit: boolean): void {
    const critique = TV_JUDGE_CRITIQUES[this.tvCritiqueIdx % TV_JUDGE_CRITIQUES.length];
    this.tvCritiqueIdx += 1;
    this.state.tvMenuJudgeScoreText = critique.scoreBadge;
    this.state.tvMenuJudgeCritique = critique.critique;

    // Apply crazy unpredictable judge score adjustment (clamped >= 0)
    if (critique.pointsDelta >= 0) {
      this.state.score += critique.pointsDelta;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
      }
    } else {
      this.state.score = Math.max(0, this.state.score + critique.pointsDelta);
    }

    const isPositive = critique.pointsDelta > 0;
    const ptsTag =
      critique.pointsDelta > 0
        ? `+${critique.pointsDelta.toLocaleString('es-419')} PTS DE JURADO`
        : `${critique.pointsDelta.toLocaleString('es-419')} PTS POR PASPADO`;

    if (isStepHit) {
      this.audio.playChefVoice(isPositive ? 'jueza_tele_once' : 'jueza_tele_cero', true);
    } else {
      // Alternate live Charlie vs Tali debate about the judge's crazy score!
      const debateIdx = this.tvDebateToggle % 2;
      this.tvDebateToggle += 1;
      this.audio.playChefVoice(
        debateIdx === 0 ? 'charlie_tele_jurado_diez' : 'tali_tele_ensalada_caesar',
        false
      );
    }

    this.dmd.showEvent(
      `⚖️ JURADO: ${critique.scoreBadge} · ${ptsTag}`,
      isPositive ? 'CHARLIE: "¡TOMÁ TALI, SOY UN GENIO!"' : 'TALI: "¡TE DIJE QUE ESA ESPUMA ERA UN PAPELÓN!"',
      critique.accent,
      2.6,
      'JUDGE',
      critique.critique,
      critique.mood,
      'high'
    );
  }

  private checkTvMenuProgress(hitZone: TargetZoneId): boolean {
    if (!this.state.tvMenuActive) return false;
    const tvRecipe = TV_SECRET_RECIPES[this.state.tvMenuRecipeIndex % TV_SECRET_RECIPES.length];
    const current = tvRecipe.steps[this.state.tvMenuStepIndex];
    if (!current || current.target !== hitZone) return false;

    this.state.tvMenuStepIndex += 1;
    if (this.state.tvMenuStepIndex < tvRecipe.steps.length) {
      this.addScore(2000);
      this.audio.playSfx('target_hit', { volume: 0.9, rate: 1.24 });
      this.audio.playServiceBell();
      this.haptics.celebration();
      this.tvCritiqueTimer = 7.2;
      this.triggerTvJudgeCritique(true);
    } else {
      this.winTvSecretMenu();
    }
    this.hud.sync(this.state);
    return true;
  }

  private winTvSecretMenu(): void {
    const tvRecipe = TV_SECRET_RECIPES[this.state.tvMenuRecipeIndex % TV_SECRET_RECIPES.length];
    this.state.tvMenuActive = false;
    this.state.tvMenuTimeLeft = 0;
    this.state.tvMenuStepIndex = 0;
    this.state.tvMenuCompletedCount += 1;
    this.state.tvMenuJudgeScoreText = '11/10';
    this.state.multiplier = Math.min(5, this.state.multiplier + 1);
    this.tvMenuCooldown = TV_MENU_COOLDOWN;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);

    this.state.score += tvRecipe.bonus;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
    }
    this.audio.playSlotWin();
    this.audio.playTvShowSting();
    this.audio.playChefVoice('jueza_tele_once', true);
    this.addShake(0.34, 0.16);
    this.haptics.celebration();
    this.triggerGriddleBurstLight(-0.28, -1.42, 0xffe033, 0xff2e93, 1.5);
    for (const b of BUMPERS) {
      this.particles.spawnFireBurst(b.x, 0.45, b.z, 20);
      this.particles.spawnNeonSparks(b.x, 0.45, b.z, 0xffe033, 18);
    }
    this.dmd.showEvent(
      '🏆 ¡11/10 EN LA TELE!',
      `${tvRecipe.name.toUpperCase()} · +${tvRecipe.bonus.toLocaleString('es-419')} PTS`,
      '#ffe033',
      4.0,
      'JUDGE',
      'JUEZA RENATA: "¡BRILLANTE LOCURA, CHARLIE! ¡DIEZ MIL APLAUSOS EN EL ESTUDIO!"',
      'highfive',
      'high'
    );
    saveState('high_score', this.state.highScore);
    this.hud.sync(this.state);
  }

  private failTvSecretMenu(quietForDrain = false): void {
    if (!this.state.tvMenuActive) return;
    this.state.tvMenuActive = false;
    this.state.tvMenuTimeLeft = 0;
    this.state.tvMenuStepIndex = 0;
    this.state.tvMenuJudgeScoreText = '0/10';
    this.tvMenuCooldown = TV_MENU_COOLDOWN * 0.75;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
    if (!quietForDrain) {
      this.audio.playSfx('drain', { volume: 0.72, rate: 0.88 });
      this.audio.playChefVoice('jueza_tele_cero', true);
      this.addShake(0.24, 0.12);
      this.dmd.showEvent(
        '📺 ¡0/10 · CORTE A COMERCIALES!',
        'TALI: "¡QUÉ PAPELÓN EN VIVO, CHARLIE!"',
        '#ff2e63',
        3.6,
        'JUDGE',
        'JUEZA RENATA: "¡CERO DE DIEZ! ¡ESO NO ES UNA CAESAR, NI PARA LA REPETICIÓN!"',
        'argue',
        'high'
      );
    }
    this.hud.sync(this.state);
  }

  // === EVENTO 2: "PEDIDOS EXPRESS" (Tali pide 3 pedidos frenéticos antes del cierre) ===
  private startExpressOrders(): void {
    // Pick 3 distinct express orders from the pool
    const offset = (this.state.expressOrdersWonCount * 2) % EXPRESS_ORDER_POOL.length;
    const indices = [
      offset % EXPRESS_ORDER_POOL.length,
      (offset + 2) % EXPRESS_ORDER_POOL.length,
      (offset + 4) % EXPRESS_ORDER_POOL.length,
    ];
    this.state.expressOrdersActive = true;
    this.state.expressOrdersTimeLeft = EXPRESS_ORDERS_DURATION;
    this.state.expressOrdersCompleted = 0;
    this.state.expressOrdersTotal = 3;
    this.state.expressOrdersTargetIndices = indices;
    this.awardTrophy('express_orders', { showDmd: false });
    this.rampExpressHits = 0;
    this.expressRushTimer = 6.5;

    this.addShake(0.28, 0.14);
    this.haptics.celebration();
    this.upperFlasherPulse = 1.5;
    this.lowerFlasherPulse = 1.4;
    this.upperFlasherColor.setHex(0xff3b00);
    this.lowerFlasherColor.setHex(0xffe033);
    this.audio.playExpressAlarm();
    this.audio.playChefVoice('tali_express_inicio', true);
    for (const b of BUMPERS) {
      this.particles.spawnFireBurst(b.x, 0.42, b.z, 12);
    }
    const first = EXPRESS_ORDER_POOL[indices[0]];
    this.dmd.showEvent(
      '⚡ ¡PEDIDOS EXPRESS · CIERRA LA COCINA!',
      `SACÁ 3 PLATOS EN ${Math.round(EXPRESS_ORDERS_DURATION)}S · ▶ ${first.hint.toUpperCase()}`,
      '#ff5500',
      3.2,
      'TALI',
      'TALI: "¡CHARLIE, CIERRA LA COCINA! ¡SACÁ TRES PEDIDOS EXPRESS YA O NOS MATAN!"',
      'argue',
      'high'
    );
    this.hud.sync(this.state);
  }

  private checkExpressOrdersProgress(hitZone: TargetZoneId): boolean {
    if (!this.state.expressOrdersActive) return false;
    const idx = this.state.expressOrdersTargetIndices[this.state.expressOrdersCompleted];
    const current = EXPRESS_ORDER_POOL[idx % EXPRESS_ORDER_POOL.length];
    if (!current || current.target !== hitZone) return false;

    this.state.expressOrdersCompleted += 1;
    if (this.state.expressOrdersCompleted < this.state.expressOrdersTotal) {
      const gained = this.addScore(2500);
      this.audio.playExpressAlarm();
      this.haptics.celebration();
      const nextIdx = this.state.expressOrdersTargetIndices[this.state.expressOrdersCompleted];
      const nextStep = EXPRESS_ORDER_POOL[nextIdx % EXPRESS_ORDER_POOL.length];
      const left = this.state.expressOrdersTotal - this.state.expressOrdersCompleted;
      this.audio.playChefVoice(left === 1 ? 'tali_mas_rapido' : 'tali_dame_apurate', true);
      this.dmd.showEvent(
        `⚡ ¡PEDIDO ${this.state.expressOrdersCompleted}/3 LISTO! +${gained.toLocaleString('es-419')}`,
        `QUEDAN ${Math.ceil(this.state.expressOrdersTimeLeft)}S · ▶ ${nextStep.hint.toUpperCase()}`,
        '#ffe033',
        2.2,
        'TALI',
        left === 1
          ? 'TALI: "¡FALTA UNO SOLO ANTES DEL CIERRE! ¡METELE TURBO, CHARLIE!"'
          : 'TALI: "¡UNO AFUERA! ¡DALE QUE BAJAN LA PERSIANA!"',
        'argue',
        'high'
      );
    } else {
      this.winExpressOrders();
    }
    this.hud.sync(this.state);
    return true;
  }

  private winExpressOrders(): void {
    this.state.expressOrdersActive = false;
    this.state.expressOrdersTimeLeft = 0;
    this.state.expressOrdersWonCount += 1;
    this.state.multiplier = Math.min(5, this.state.multiplier + 1);
    this.expressCooldown = EXPRESS_COOLDOWN;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);

    this.state.score += EXPRESS_ORDERS_BONUS;
    if (this.state.score > this.state.highScore) {
      this.state.highScore = this.state.score;
    }
    this.audio.playSlotWin();
    this.audio.playServiceBell();
    this.audio.playChefVoice('tali_express_victoria', true);
    this.addShake(0.32, 0.16);
    this.haptics.celebration();
    this.triggerGriddleBurstLight(-0.28, -1.42, 0x39ff5a, 0xffe033, 1.5);
    for (const b of BUMPERS) {
      this.particles.spawnFireBurst(b.x, 0.44, b.z, 18);
      this.particles.spawnNeonSparks(b.x, 0.44, b.z, 0xffe033, 16);
    }
    this.dmd.showEvent(
      '⚡ ¡3/3 PEDIDOS EXPRESS SALIDOS!',
      `BONO VELOCIDAD +${EXPRESS_ORDERS_BONUS.toLocaleString('es-419')} PTS · MULTI X${this.state.multiplier}`,
      '#39ff5a',
      3.8,
      'BOTH',
      'TALI: "¡TRES DE TRES ANTES DEL CIERRE! ¡QUÉ CRACKS, SALVAMOS EL TURNO!"',
      'highfive',
      'high'
    );
    saveState('high_score', this.state.highScore);
    this.hud.sync(this.state);
  }

  private failExpressOrders(quietForDrain = false): void {
    if (!this.state.expressOrdersActive) return;
    this.state.expressOrdersActive = false;
    this.state.expressOrdersTimeLeft = 0;
    this.expressCooldown = EXPRESS_COOLDOWN * 0.75;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
    if (!quietForDrain) {
      this.audio.playSfx('drain', { volume: 0.72, rate: 0.9 });
      this.audio.playChefVoice('tali_mesa_ocho_espera', true);
      this.addShake(0.22, 0.11);
      this.dmd.showEvent(
        '🚪 ¡PERSIANA BAJA · CIERRE DE COCINA!',
        `SALIERON ${this.state.expressOrdersCompleted}/3 · ¡SE QUEDARON SIN CENAR!`,
        '#ff2e63',
        3.2,
        'TALI',
        'TALI: "¡SE NOS CERRÓ LA COCINA, CHARLIE! ¡MÁS RÁPIDO LA PRÓXIMA!"',
        'argue',
        'high'
      );
    }
    this.hud.sync(this.state);
  }

  // === EVENTO 3: "CHARLIE DEL FUTURO" (Hologramas 3D, Portales y Láseres en el tablero) ===
  private startFutureChef(): void {
    this.futureChargeHits = 0;
    this.futureChef.activate(FUTURE_CHEF_DURATION);
    this.state.futureChefActive = true;
    this.state.futureChefTimeLeft = this.futureChef.timeLeft;
    this.state.futureChefHits = 0;
    this.state.futureChefGoal = this.futureChef.goal;
    this.state.futureChefBonusClaimed = false;
    this.awardTrophy('future_chef', { showDmd: false });
    this.futureBanterTimer = 6.2;

    this.addShake(0.26, 0.13);
    this.haptics.celebration();
    this.upperFlasherPulse = 1.6;
    this.lowerFlasherPulse = 1.4;
    this.upperFlasherColor.setHex(0x00f5ff);
    this.lowerFlasherColor.setHex(0xb44dff);
    this.audio.playFutureHoloActivate();
    this.audio.playChefVoice('charlie_futuro_tecnicas', true);
    for (const pos of this.futureChef.getActivePositions()) {
      this.particles.spawnNeonSparks(pos.x, 0.36, pos.z, pos.color, 14);
    }
    this.dmd.showEvent(
      '🛸 ¡CHARLIE DEL FUTURO · AÑO 3000!',
      '¡GOLPEÁ LOS PORTALES HOLOGRÁFICOS EN EL TABLERO!',
      '#00f5ff',
      3.4,
      'BOTH',
      'CHARLIE: "¡SOY DEL FUTURO, TALI! ¡ESTAS TÉCNICAS HOLOGRÁFICAS SON DEL AÑO 3000!"',
      'highfive',
      'high'
    );
    this.hud.sync(this.state);
  }

  private handleFutureHoloHit(ev: FutureHoloHitEvent): void {
    const gained = this.addScore(2500 + ev.hits * 500);
    this.state.futureChefHits = ev.hits;
    this.registerComboHit();
    this.audio.playFutureHoloHit(ev.hits);
    this.haptics.ingredientPickup(ev.hits);
    this.particles.spawnNeonSparks(ev.x, 0.34, ev.z, ev.color, 20);
    this.particles.spawnNeonSparks(ev.x, 0.34, ev.z, 0xb44dff, 12);
    this.triggerGriddleBurstLight(ev.x, ev.z, ev.color, 0xb44dff, 1.35);
    this.addShake(0.11, 0.06);

    if (ev.hits >= this.state.futureChefGoal && !this.state.futureChefBonusClaimed) {
      this.state.futureChefBonusClaimed = true;
      this.state.score += FUTURE_CHEF_BONUS;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
      }
      this.audio.playSlotWin();
      this.audio.playChefVoice('tali_futuro_milanesa', true);
      this.dmd.showEvent(
        '🛸 ¡SUPER BONO CUÁNTICO +25.000!',
        `${ev.hits} PORTALES HOLOGRÁFICOS · ¡SEGUÍ SUMANDO!`,
        '#00f5ff',
        3.0,
        'BOTH',
        'TALI: "¡DEJATE DE DELIRAR, LOCO DEL FUTURO, Y SACÁ LA MILANESA!"',
        'argue',
        'high'
      );
      saveState('high_score', this.state.highScore);
    } else if (!this.state.serviceModeActive) {
      this.dmd.showEvent(
        `⚡ ¡${ev.name.toUpperCase()}! (${ev.hits}/${this.state.futureChefGoal})`,
        `+${gained.toLocaleString('es-419')} PTS · TECNOLOGÍA AÑO 3000`,
        '#00f5ff',
        1.8,
        ev.hits % 2 === 0 ? 'TALI' : 'CHARLIE',
        ev.hits % 2 === 0
          ? 'TALI: "¡VOLVETE AL AÑO 3000 Y CORTAME LAS PAPAS, CHARLIE!"'
          : 'CHARLIE: "¡ESPUMA CUÁNTICA Y PORTALES LÁSER, TALI!"',
        ev.hits % 2 === 0 ? 'argue' : 'highfive',
        'low'
      );
    }
  }

  private endFutureChef(quietForDrain = false): void {
    const wasActive = this.state.futureChefActive || this.futureChef.active;
    this.futureChef.reset();
    this.state.futureChefActive = false;
    this.state.futureChefTimeLeft = 0;
    if (!wasActive) return;
    this.futureCooldown = FUTURE_COOLDOWN;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
    if (!quietForDrain) {
      this.audio.playChefVoice('tali_futuro_volvete', true);
      this.dmd.showEvent(
        '🛸 ¡FIN DEL VIAJE AL AÑO 3000!',
        `PORTALES GOLPEADOS: ${this.state.futureChefHits} · ¡DE VUELTA A LA PLANCHA!`,
        '#b44dff',
        2.8,
        'BOTH',
        'TALI: "¡BASTA DE HOLOGRAMAS, CHARLIE! ¡VOLVÉ A CORTAR LAS PAPAS!"',
        'argue',
        'normal'
      );
    }
    this.hud.sync(this.state);
  }

  private registerComboHit(): void {
    this.state.combo += 1;
    this.comboTimer = 3.8;
    if (this.state.combo === 4) {
      this.awardTrophy('combo_streak', { showDmd: false });
    }
    if (this.state.combo === 4 && !this.state.feverActive && !this.isAnyMajorModeActive()) {
      this.audio.playChefVoice('charlie_choca_cinco', true);
      this.triggerGriddleBanterFx('BOTH', '#ffe033');
      this.dmd.showEvent(
        '🙌 ¡CHOCÁ ESOS CINCO!',
        '¡RACHA X4! ¡UNA MÁS PARA LA SARTÉN POP!',
        '#ffe033',
        2.4,
        'BOTH',
        'CHARLIE: "¡CHOCÁ ESOS CINCO, TALI! ¡SOMOS IMPARABLES!"',
        'highfive'
      );
    }
    // Early-game highlight: combo 5 raises the central Sartén Pop cleanly without overlapping Night/Rain/Slot
    if (
      this.state.combo === 5 &&
      this.physics.skilletPhase === 'hidden' &&
      this.skilletCooldown <= 0 &&
      !this.state.nightDeliveryActive &&
      !this.state.ingredientRainActive &&
      !this.state.slotActive
    ) {
      this.physics.activateSkilletPop();
    }
    // Combo 7 triggers Modo Fiebre 2X cleanly when no other major mode is running
    if (
      this.state.combo >= 7 &&
      !this.state.feverActive &&
      !this.isAnyMajorModeActive() &&
      this.modeBreathingCooldown <= 0
    ) {
      this.activateFeverMode();
    }
  }

  private activateFeverMode(showDmd = true): void {
    this.state.feverActive = true;
    this.state.feverTimeLeft = FEVER_DURATION;
    this.awardTrophy('fever_mode', { showDmd: false });
    this.feverFlashTimer = 1.15;
    this.state.combo = 0;
    this.addShake(0.24, 0.14);
    this.haptics.celebration();
    this.upperFlasherPulse = 1.1;
    this.lowerFlasherPulse = 1.05;
    this.upperFlasherColor.setHex(0xff3b7f);
    this.lowerFlasherColor.setHex(0xffe066);
    this.audio.playServiceBell();
    const feverVoice = Math.random() < 0.5 ? 'tali_fuego_cocina' : 'chef_fever';
    this.audio.playChefVoice(feverVoice, true);
    if (showDmd && !this.dmd.activeSlot) {
      this.dmd.showEvent(
        '🔥 ¡MODO FIEBRE 2X!',
        `¡PUNTOS AL DOBLE POR ${Math.round(FEVER_DURATION)}S!`,
        '#ff3b7f',
        2.6,
        'BOTH',
        'TALI: "¡FUEGO EN LA COCINA!" · CHARLIE: "¡VOY CALIENTE!"'
      );
    }
    for (const b of BUMPERS) {
      this.particles.spawnFireBurst(b.x, 0.35, b.z, 16);
    }
  }

  private activateIngredientRain(showDmd = true): void {
    this.bumperRainHits = 0;
    this.ingredientRain.activate(INGREDIENT_RAIN_DURATION);
    this.state.ingredientRainActive = true;
    this.state.ingredientRainTimeLeft = this.ingredientRain.timeLeft;
    this.state.ingredientRainCombo = this.ingredientRain.combo;
    this.awardTrophy('ingredient_rain', { showDmd: false });
    this.haptics.celebration();
    this.addShake(0.20, 0.11);
    this.upperFlasherPulse = 1.3;
    this.lowerFlasherPulse = 1.1;
    this.upperFlasherColor.setHex(0x39ff5a);
    this.lowerFlasherColor.setHex(0xffe033);
    this.triggerGriddleBurstLight(-0.28, -1.42, 0x39ff5a, 0xffe033, 1.2);
    this.audio.playServiceBell();
    this.audio.playSfx('power_up', { volume: 0.78, rate: 1.12 });

    for (const pos of this.ingredientRain.getActivePositions()) {
      this.particles.spawnNeonSparks(pos.x, 0.35, pos.z, 0xffe033, 10);
    }

    if (showDmd && !this.dmd.activeSlot) {
      const voice: ChefVoiceKey = Math.random() < 0.5 ? 'tali_somos_cracks' : 'charlie_voy_caliente';
      this.audio.playChefVoice(voice, true);
      if (!this.state.serviceModeActive) {
        this.dmd.showEvent(
          '🌧️ ¡LLUVIA DE INGREDIENTES!',
          '¡ATRÁPALOS RÁPIDO PARA COMBOS EXTRA!',
          '#39ff5a',
          3.0,
          'BOTH',
          'CHARLIE & TALI: "¡LLUEVEN INGREDIENTES! ¡A GOLPEARLOS YA!"',
          'highfive',
          'high'
        );
      }
    }
  }

  private checkRecipeProgress(hitZone: TargetZoneId): boolean {
    if (this.state.criticActive) {
      return this.checkCriticProgress(hitZone);
    }
    if (this.state.tvMenuActive) {
      return this.checkTvMenuProgress(hitZone);
    }
    if (this.state.expressOrdersActive) {
      return this.checkExpressOrdersProgress(hitZone);
    }
    const recipe = RECIPES[this.state.recipeIndex % RECIPES.length];
    const currentStep = recipe.steps[this.state.recipeStepIndex];
    if (!currentStep || currentStep.target !== hitZone) return false;

    this.state.recipeStepIndex += 1;
    if (this.state.recipeStepIndex < recipe.steps.length) {
      const gained = this.addScore(500);
      this.audio.playSfx('target_hit', { volume: 0.9, rate: 1.15 });
      this.haptics.targetHit();
      const isChurros = recipe.id === 'churros';
      const isTaliTurn = this.state.recipeStepIndex === 1;
      const voiceKey: ChefVoiceKey = isChurros
        ? isTaliTurn
          ? 'tali_todo_dulce_postre'
          : 'tali_dale_todo_dulce'
        : isTaliTurn
          ? 'tali_oido_marcha'
          : 'tali_saliendo_mesa_cuatro';
      const quote = isChurros
        ? isTaliTurn
          ? 'TALI: "¡CHE, TODO DULCE! ¡LLEGÓ TU MOMENTO DE BRILLAR CON EL POSTRE, MAESTRO!"'
          : 'TALI: "¡DALE, TODO DULCE! ¡TIRALE MÁS GLACÉ QUE ESTAMOS AL AIRE!"'
        : isTaliTurn
          ? 'TALI: "¡OÍDO, MARCHA!"'
          : 'TALI: "¡SALIENDO MESA CUATRO!"';
      this.audio.playChefVoice(voiceKey, true);
      const nextStep = recipe.steps[this.state.recipeStepIndex];
      this.dmd.showEvent(
        `✔ ${currentStep.ingredient} (${this.state.recipeStepIndex}/${recipe.steps.length}) +${gained}`,
        `AHORA APUNTÁ A: ${nextStep.hint}`,
        isChurros ? '#ff6be6' : '#39ff5a',
        2.5,
        isChurros ? 'BOTH' : 'TALI',
        quote
      );
    } else {
      // Recipe complete! Reward cleanly without stacking multiple modes at once.
      const gained = this.addScore(recipe.bonus);
      this.state.dishesCompleted += 1;
      this.awardTrophy(this.state.dishesCompleted >= 3 ? 'master_recipes' : 'recipe_complete', {
        recipeName: recipe.name,
        showDmd: false,
      });
      this.state.recipeIndex = (this.state.recipeIndex + 1) % RECIPES.length;
      this.state.recipeStepIndex = 0;
      this.state.multiplier = Math.min(5, this.state.multiplier + 1);
      this.state.dessertRampOpen = true;

      this.audio.playSfx('recipe_complete', { volume: 0.95 });
      this.audio.playServiceBell();
      this.addShake(0.28, 0.16);
      this.haptics.celebration();

      for (const b of BUMPERS) {
        this.particles.spawnFireBurst(b.x, 0.35, b.z, 16);
        this.particles.spawnSteamPuff(b.x, 0.4, b.z, 8);
      }
      saveState('high_score', this.state.highScore);

      // Every 2 completed recipes summons Climax Boss "El Crítico de la Guía"!
      if (this.state.dishesCompleted % CRITIC_DISHES_INTERVAL === 0) {
        if (this.canStartMajorModeNow()) {
          this.startCriticBoss();
        } else {
          this.queueMajorEvent({ kind: 'critic', priority: 4 });
          this.audio.playChefVoice(recipe.voiceKey, true);
          this.dmd.showEvent(
            `🍽️ ¡SALE ${recipe.name.toUpperCase()}! +${gained.toLocaleString('es-419')}`,
            '⭐ ¡EL CRÍTICO VIENE EN CAMINO AL TERMINAR ESTE MODO!',
            '#ffd700',
            3.0,
            'BOTH',
            'TALI: "¡BIEN CHEF! ¡PREPARATE QUE YA ENTRA EL CRÍTICO VIP!"',
            'highfive',
            'high'
          );
        }
      } else {
        this.audio.playChefVoice(recipe.voiceKey, true);
        const slotTitle = `¡SALE ${recipe.name.toUpperCase()}! +${gained.toLocaleString('es-419')}`;
        if (this.slotCooldown <= 0) {
          if (this.canStartMajorModeNow()) {
            this.openInteractiveSlot(slotTitle, 'PLATO COMPLETADO');
          } else {
            // Wait for ramp POV / active mode to finish cleanly before zooming to the Slot plaque!
            this.queueMajorEvent({ kind: 'slot', priority: 1, title: slotTitle, modeTag: 'PLATO COMPLETADO' });
            this.dmd.showEvent(
              slotTitle,
              '🎰 ¡BONUS SLOT LISTO · RAMPA POSTRE ABIERTA!',
              '#ffe033',
              2.6,
              'BOTH',
              'CHARLIE: "¡PLATO LISTO! ¡AHORA A GIRAR LA RULETA!"',
              'highfive',
              'high'
            );
          }
        } else {
          // Slot on cooldown -> reward cleanly with Fever 2X (if board is free) + Dessert Ramp!
          if (!this.state.feverActive && !this.isAnyMajorModeActive()) {
            this.activateFeverMode(false);
          }
          this.dmd.showEvent(
            slotTitle,
            '🍰 ¡RAMPA POSTRE ABIERTA · MULTI ARRIBA!',
            '#ff6be6',
            2.8,
            'BOTH',
            'TALI: "¡QUÉ PINTAZA, CHARLIE! ¡UN PLATO MÁS Y LLEGA EL CRÍTICO!"',
            'highfive',
            'high'
          );
        }
      }
    }
    return true;
  }

  private pickBanterLine(context: 'bumper' | 'ramp' | 'target', offOrder: boolean): KitchenBanterLine {
    // Prioritize unplayed signature Cocina Pop lines early in the session so players
    // reliably hear them during a normal 3-ball game instead of being drowned out by generic lines.
    const nextSignature = SIGNATURE_BANTER_QUEUE.find(
      (entry) => !this.playedSignatureVoices.has(entry.voice)
    );
    if (nextSignature && (this.banterDeliveryCount < 5 || this.banterDeliveryCount % 4 !== 3)) {
      return nextSignature;
    }
    if (offOrder && (context === 'target' || Math.random() < 0.45)) {
      const line = OFF_ORDER_BANTER[this.offOrderBanterIdx % OFF_ORDER_BANTER.length];
      this.offOrderBanterIdx += 1;
      return line;
    }
    if (context === 'ramp') {
      const line = RAMP_BANTER[this.rampBanterIdx % RAMP_BANTER.length];
      this.rampBanterIdx += 1;
      return line;
    }
    const line = BUMPER_BANTER[this.bumperBanterIdx % BUMPER_BANTER.length];
    this.bumperBanterIdx += 1;
    return line;
  }

  /**
   * Schedules the second half of a two-part Charlie & Tali banter exchange
   * right after the opening line finishes so both voice and DMD punchline land cleanly.
   */
  private scheduleBanterReply(
    line: KitchenBanterLine,
    subtitle: string,
    priority: 'low' | 'normal' | 'high'
  ): void {
    if (!line.reply) {
      this.pendingBanterReply = null;
      return;
    }
    const firstDurSec = this.audio.getVoiceDurationSec(line.voice);
    const replyDurSec = this.audio.getVoiceDurationSec(line.reply.voice);
    this.pendingBanterReply = {
      delay: Math.max(1.8, firstDurSec + 0.14),
      line: line.reply,
      subtitle,
      priority,
    };
    this.audio.extendBanterCooldown((firstDurSec + replyDurSec + 1.4) * 1000);
  }

  /**
   * Pulses/flashes the warm center griddle light, radial griddle heat-glow decal,
   * and subtle colored rim light burst without adding/removing scene lights.
   */
  private triggerGriddleBurstLight(
    x: number,
    z: number,
    griddleHex: number,
    rimHex: number,
    intensity = 1.25
  ): void {
    this.griddleHeatPulse = Math.min(1.5, Math.max(this.griddleHeatPulse, intensity));
    this.griddleFlashTimer = Math.max(this.griddleFlashTimer, 0.42);
    this.griddleLightX = THREE.MathUtils.lerp(-0.26, x, 0.55);
    this.griddleLightZ = THREE.MathUtils.lerp(-1.40, z, 0.55);
    this.upperFlasherColor.setHex(griddleHex);
    this.upperFlasherPulse = Math.max(this.upperFlasherPulse, intensity * 0.9);
    this.rimBurstColor.setHex(rimHex);
    this.rimBurstPulse = Math.min(1.4, Math.max(this.rimBurstPulse, intensity * 0.8));
  }

  private triggerGriddleBanterFx(speaker: 'CHARLIE' | 'TALI' | 'BOTH', accentHexStr?: string): void {
    const griddleHex = speaker === 'CHARLIE' ? 0xff6b00 : speaker === 'TALI' ? 0x00f5d4 : 0xffae00;
    let rimHex = speaker === 'CHARLIE' ? 0xff7b1a : speaker === 'TALI' ? 0xff2e93 : 0xffe033;
    if (accentHexStr && accentHexStr.startsWith('#')) {
      const parsed = Number.parseInt(accentHexStr.slice(1), 16);
      if (Number.isFinite(parsed)) rimHex = parsed;
    }
    this.triggerGriddleBurstLight(-0.28, -1.42, griddleHex, rimHex, 1.1);
    this.particles.spawnBanterSparks(-0.28, 0.44, -1.42, speaker, 16);
  }

  /**
   * Triggers a throttled, phase-aware Charlie or Tali Rioplatense voice line synced with a
   * matching DMD reaction banner, dynamic griddle/rim lighting, and griddle sparks.
   */
  private triggerKitchenBanter(
    context: 'bumper' | 'ramp' | 'target',
    offOrder: boolean,
    subtitle: string,
    cooldownMs = 4500
  ): boolean {
    if (
      this.dmd.activeChoice ||
      this.dmd.activeSlot ||
      this.state.introActive ||
      this.state.criticActive ||
      this.state.tvMenuActive ||
      this.state.expressOrdersActive ||
      this.state.futureChefActive
    ) {
      return false;
    }
    if (!this.audio.canPlayBanterVoice()) return false;
    const phase = this.getKitchenPhase();
    const effectiveCooldown = Math.max(cooldownMs, phase === 'early' ? 4600 : 4200);
    const line = this.pickBanterLine(context, offOrder);
    if (!this.audio.playBanterVoice(line.voice, effectiveCooldown)) {
      return false;
    }
    this.banterDeliveryCount += 1;
    if (SIGNATURE_BANTER_QUEUE.some((entry) => entry.voice === line.voice)) {
      this.playedSignatureVoices.add(line.voice);
    }
    if (line.extraSfx) {
      this.audio.playSfx(line.extraSfx, { volume: 0.72, rate: 1.15 });
    }
    this.triggerGriddleBanterFx(line.speaker, line.accent);
    const phaseTag =
      phase === 'climax'
        ? '🔥 RECTA FINAL'
        : phase === 'rush'
          ? '⚡ HORA PICO'
          : '🍳 ARRANCANDO';
    const taggedSubtitle = `${phaseTag} · ${subtitle}`;
    const priority: 'low' | 'normal' = offOrder ? 'normal' : 'low';
    if (!this.state.serviceModeActive) {
      const durSec = line.reply ? Math.max(2.2, this.audio.getVoiceDurationSec(line.voice)) : 2.6;
      this.dmd.showEvent(
        line.title,
        taggedSubtitle,
        line.accent,
        durSec,
        line.speaker,
        line.quote,
        line.mood ?? 'normal',
        priority
      );
    }
    this.scheduleBanterReply(line, taggedSubtitle, priority);
    return true;
  }

  private handleFlipperHit(side: 'left' | 'right', x: number, z: number): void {
    if (side === 'left') this.leftFlipperFlash = 1.4;
    else this.rightFlipperFlash = 1.4;
    this.lowerFlasherPulse = 0.7;
    this.lowerFlasherColor.setHex(0x00f5d4);
    this.particles.spawnNeonSparks(x, 0.22, z, 0x00f5d4, 8);
    this.haptics.flipperImpact();
  }

  private handleSideLanePass(side: 'left' | 'right', laneType: 'upper' | 'inlane', x: number, z: number): void {
    this.addScore(laneType === 'inlane' ? 120 : 100);
    if (side === 'left') this.leftLaneFlash = 1.5;
    else this.rightLaneFlash = 1.5;
    const sparkColor = side === 'left' ? 0x00f5d4 : 0xff2e93;
    this.lowerFlasherPulse = Math.max(this.lowerFlasherPulse, 1.05);
    this.lowerFlasherColor.setHex(sparkColor);
    this.audio.playSfx('target_hit', { volume: 0.42, rate: side === 'left' ? 1.25 : 1.38, minGapMs: 120 });
    this.particles.spawnNeonSparks(x, 0.22, z, sparkColor, 12);
    this.particles.spawnSteamPuff(x, 0.24, z, 6);
  }

  private handleBumperHit(id: string, x: number, z: number, pts: number): void {
    const gained = this.addScore(pts);
    this.registerComboHit();
    this.addShake(0.11, 0.07);
    this.haptics.bumperHit();

    const vis = this.table.bumperVisuals.get(id);
    if (vis) {
      vis.flash = 1.0;
      vis.spinVel = vis.propKind === 'pizza' ? 18.0 : 9.0;
      this.triggerGriddleBurstLight(x, z, 0xff7b1a, vis.baseEmissive.getHex(), this.state.feverActive ? 1.35 : 1.1);
    } else {
      this.triggerGriddleBurstLight(x, z, 0xff7b1a, 0xffae00, 1.1);
    }
    this.audio.playBumperKitchenSfx(vis?.propKind);

    // Rising soft white/light-gray cooking steam + warm orange/amber/red heat embers + extra griddle sparks
    this.particles.spawnGriddleBurst(x, 0.44, z, this.state.feverActive ? 1.4 : 1.0);
    this.particles.spawnBanterSparks(-0.28, 0.42, -1.42, 'BOTH', 10);

    // Accumulate bumper hits to trigger "Lluvia de ingredientes" or charge "Charlie del Futuro"
    let triggeredRain = false;
    if (!this.ingredientRain.active && this.rainCooldown <= 0 && this.queuedMajorEvent?.kind !== 'rain') {
      this.bumperRainHits += 1;
      if (this.bumperRainHits >= BUMPER_RAIN_THRESHOLD) {
        this.bumperRainHits = 0;
        if (this.canStartMajorModeNow()) {
          this.activateIngredientRain(true);
          triggeredRain = true;
        } else {
          this.queueMajorEvent({ kind: 'rain', priority: 2 });
        }
      }
    } else if (!this.state.futureChefActive && this.futureCooldown <= 0 && this.queuedMajorEvent?.kind !== 'future') {
      this.futureChargeHits += 1;
      if (this.futureChargeHits >= 8) {
        this.futureChargeHits = 0;
        if (this.canStartMajorModeNow()) {
          this.startFutureChef();
          triggeredRain = true;
        } else {
          this.queueMajorEvent({ kind: 'future', priority: 3 });
        }
      }
    }

    const matchedRecipe = this.checkRecipeProgress('bumpers');
    if (!matchedRecipe && !triggeredRain) {
      const recipe = RECIPES[this.state.recipeIndex % RECIPES.length];
      const nextStep = recipe.steps[this.state.recipeStepIndex];
      const sub = nextStep
        ? `+${gained.toLocaleString('es-419')} PTS · TOCA: ${nextStep.hint}`
        : `+${gained.toLocaleString('es-419')} PTS · ¡COCINA EN LLAMAS!`;
      this.triggerKitchenBanter('bumper', true, sub, 4600);
    }
  }

  private handleSlingshotHit(id: string, x: number, z: number): void {
    this.addScore(150);
    this.registerComboHit();
    this.addShake(0.08, 0.055);
    this.audio.playSfx('slingshot', { volume: 0.78, jitter: 0.08 });
    this.haptics.slingshotHit();

    const vis = this.table.slingVisuals.get(id);
    if (vis) vis.flash = 1.0;
    this.lowerFlasherPulse = 1.15;
    this.lowerFlasherColor.setHex(0xff2288);
    this.particles.spawnNeonSparks(x, 0.22, z, 0xff4da6, 10);
  }

  private handleTargetHit(id: string, zone: TargetZoneId, x: number, z: number): void {
    const gained = this.addScore(300);
    this.registerComboHit();
    this.audio.playSfx('target_hit', { volume: 0.8, jitter: 0.08 });
    this.haptics.targetHit();
    const vis = this.table.targetVisuals.get(id);
    if (vis) {
      vis.flash = 1.0;
      vis.wobble = 1.0;
      this.upperFlasherColor.copy(vis.baseColor);
      this.upperFlasherPulse = 0.9;
    }
    this.particles.spawnNeonSparks(x, 0.25, z, 0xffe033, 12);
    const matchedRecipe = this.checkRecipeProgress(zone);

    // Accumulate standup target hits to summon "Menú Secreto de la Tele" without overlapping active modes!
    let triggeredTv = false;
    if (!this.state.tvMenuActive && this.tvMenuCooldown <= 0 && this.queuedMajorEvent?.kind !== 'tv_menu') {
      this.standupTvHits += 1;
      if (this.standupTvHits >= TV_TARGET_THRESHOLD) {
        this.standupTvHits = 0;
        if (this.canStartMajorModeNow()) {
          this.startTvSecretMenu();
          triggeredTv = true;
        } else {
          this.queueMajorEvent({ kind: 'tv_menu', priority: 3 });
        }
      }
    }

    if (!matchedRecipe && !triggeredTv) {
      const recipe = RECIPES[this.state.recipeIndex % RECIPES.length];
      const nextStep = recipe.steps[this.state.recipeStepIndex];
      const sub = nextStep
        ? `+${gained.toLocaleString('es-419')} PTS · FALTA: ${nextStep.ingredient}`
        : `+${gained.toLocaleString('es-419')} PTS`;
      this.triggerKitchenBanter('target', true, sub, 4600);
    }
  }

  private handleRolloverHit(id: string, x: number, z: number): void {
    // Check Tiro de Precisión inicial (Skill Shot)!
    const activeSkillLane = TOP_ROLLOVERS[this.state.skillShotLaneIndex];
    if (this.state.skillShotActive && activeSkillLane && activeSkillLane.id === id) {
      this.state.skillShotActive = false;
      this.state.skillShotTimeLeft = 0;
      this.state.score += SKILL_SHOT_BONUS;
      this.awardTrophy('skill_shot', { showDmd: false });
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
      }
      this.audio.playSkillShotFanfare();
      this.audio.playServiceBell();
      this.audio.playChefVoice('tali_che_genio', true);
      this.haptics.celebration();
      this.addShake(0.24, 0.13);
      this.triggerGriddleBurstLight(x, z, 0xffe033, 0x00f5ff, 1.5);
      this.particles.spawnNeonSparks(x, 0.32, z, 0xffe033, 24);
      this.particles.spawnNeonSparks(x, 0.32, z, 0x00f5ff, 18);
      this.dmd.showEvent(
        '🎯 ¡TIRO DE PRECISIÓN!',
        `BONO DIRECTO +${SKILL_SHOT_BONUS.toLocaleString('es-419')} PTS`,
        '#ffe033',
        3.2,
        'BOTH',
        'TALI: "¡EPA, MIRÁ QUÉ TIRO CLAVASTE, BOLUDO! ¡AL FIN HACÉS UNA BIEN!"',
        'highfive',
        'high'
      );
      saveState('high_score', this.state.highScore);
      this.hud.sync(this.state);
    }

    this.addScore(250);
    this.state.dessertProgress += 1;
    this.audio.playSfx('target_hit', { volume: 0.65, rate: 1.3 });
    this.haptics.targetHit();
    this.particles.spawnNeonSparks(x, 0.15, z, 0x00f5d4, 8);
    if (this.state.dessertProgress >= 3 && !this.state.dessertRampOpen) {
      this.state.dessertRampOpen = true;
      this.state.dessertProgress = 0;
      const useTodoDulce = this.dessertTodoDulceToggle % 2 === 0;
      this.dessertTodoDulceToggle += 1;
      this.audio.playChefVoice(useTodoDulce ? 'tali_todo_dulce_postre' : 'tali_dame_apurate', true);
      this.dmd.showEvent(
        useTodoDulce ? '🍰 ¡HORA DE TODO DULCE!' : '¡TÚNEL DE POSTRES!',
        '¡RAMPA SECRETA IZQUIERDA ABIERTA!',
        '#ff4df0',
        2.8,
        useTodoDulce ? 'BOTH' : 'TALI',
        useTodoDulce
          ? 'TALI: "¡CHE, TODO DULCE! ¡LLEGÓ TU MOMENTO DE BRILLAR CON EL POSTRE, MAESTRO!"'
          : 'TALI: "¡DAME, APÚRATE!"'
      );
    }
    this.checkRecipeProgress('top_orbit');
    if (!this.state.futureChefActive && this.futureCooldown <= 0 && this.queuedMajorEvent?.kind !== 'future') {
      this.futureChargeHits += 2;
      if (this.futureChargeHits >= 8) {
        this.futureChargeHits = 0;
        if (this.canStartMajorModeNow()) {
          this.startFutureChef();
        } else {
          this.queueMajorEvent({ kind: 'future', priority: 3 });
        }
      }
    }
  }

  private handleRampEnter(id: 'left_ramp' | 'right_ramp', speedNorm = 0.75): void {
    const s = Math.max(0.25, Math.min(1.0, speedNorm));
    this.audio.playRampKitchenSfx(id);
    this.registerComboHit();
    this.haptics.rampEnter(s);
    this.rampFlashSpeed = s;
    this.rampFlashPulse = Math.max(this.rampFlashPulse, 0.95 + s * 0.95);
    this.rampSparkTimer = 0;

    // Accumulate ramp shots to trigger Modo Delivery Nocturno (3X) or Pedidos Express with exclusivity!
    let triggeredNight = false;
    if (!this.state.nightDeliveryActive && this.nightCooldown <= 0 && this.queuedMajorEvent?.kind !== 'night') {
      this.rampDeliveryCount += 1;
      if (this.rampDeliveryCount >= RAMP_DELIVERY_THRESHOLD) {
        this.rampDeliveryCount = 0;
        if (this.canStartMajorModeNow()) {
          this.activateNightDelivery(true);
          triggeredNight = true;
        } else {
          this.queueMajorEvent({ kind: 'night', priority: 2 });
        }
      }
    } else if (!this.state.expressOrdersActive && this.expressCooldown <= 0 && this.queuedMajorEvent?.kind !== 'express') {
      this.rampExpressHits += 1;
      if (this.rampExpressHits >= 4) {
        this.rampExpressHits = 0;
        if (this.canStartMajorModeNow()) {
          this.startExpressOrders();
          triggeredNight = true;
        } else {
          this.queueMajorEvent({ kind: 'express', priority: 3 });
        }
      }
    }

    const isLeft = id === 'left_ramp';
    const entryX = isLeft ? -1.96 : 1.42;
    const entryZ = -2.45;
    const flashHex = s >= 0.72 ? 0xfff0b3 : isLeft ? 0x39ff6a : 0xffaa00;
    this.upperFlasherPulse = Math.max(this.upperFlasherPulse, 1.05 + s * 0.95);
    this.upperFlasherColor.setHex(flashHex);
    this.rimBurstColor.setHex(0xffe8a3);
    this.rimBurstPulse = Math.max(this.rimBurstPulse, 0.65 + s * 0.85);
    if (s >= 0.7) {
      this.addShake(0.10, 0.045 + s * 0.045);
    }

    // Immediate burst of bright metallic sparks spraying off the steel ramp entry rails!
    this.particles.spawnMetallicRampSparks(entryX, 0.28, entryZ, isLeft ? -0.18 : 0.18, 0.35, -0.92, s, Math.round(10 + s * 16));

    if (id === 'left_ramp' && this.state.dessertRampOpen) {
      this.state.dessertRampOpen = false;
      const gained = this.addScore(4000);
      this.awardTrophy('dessert_ramp', { showDmd: false });
      this.audio.playSfx('extra_ball', { volume: 0.95 });
      this.audio.playServiceBell();
      const useTodoDulce = this.dessertTodoDulceToggle % 2 === 0;
      this.dessertTodoDulceToggle += 1;
      this.audio.playChefVoice(useTodoDulce ? 'tali_dale_todo_dulce' : 'charlie_voy_caliente', true);
      this.haptics.celebration();
      this.upperFlasherColor.setHex(0xff77cc);
      const gotExtraBall = this.state.ballsLeft < 5;
      if (gotExtraBall) {
        this.state.ballsLeft += 1;
        this.state.lives = this.state.ballsLeft;
      }
      this.particles.spawnNeonSparks(-1.96, 0.4, -2.45, 0xff77cc, 22);
      this.checkRecipeProgress(id);
      // Celebrate Dessert VIP cleanly without interrupting the ramp POV with a Slot zoom!
      this.dmd.showEvent(
        gotExtraBall ? '🍰 ¡POSTRE VIP + BOLA EXTRA!' : '🍰 ¡POSTRE VIP COMPLETADO!',
        `+${gained.toLocaleString('es-419')} PTS · ¡SEGUÍ EL TURNO!`,
        '#ff6be6',
        3.0,
        'BOTH',
        useTodoDulce
          ? 'TALI: "¡DALE, TODO DULCE! ¡TIRALE MÁS GLACÉ QUE ESTAMOS AL AIRE!"'
          : 'TALI: "¡QUÉ POSTRE, CHARLIE! ¡BOLA EXTRA PARA EL CHEF!"',
        'highfive',
        'high'
      );
      return;
    }

    const gained = this.addScore(750);
    this.particles.spawnNeonSparks(entryX, 0.35, entryZ, 0x6dff6b, 14);
    this.particles.spawnSteamPuff(entryX, 0.45, entryZ, 9);

    const matchedRecipe = this.checkRecipeProgress(id);
    if (!matchedRecipe && !triggeredNight) {
      const recipe = RECIPES[this.state.recipeIndex % RECIPES.length];
      const nextStep = recipe.steps[this.state.recipeStepIndex];
      const label = isLeft ? '¡RIEL EXPRESS IZQ!' : '¡RIEL EXPRESS DER!';
      const sub = `+${gained.toLocaleString('es-419')} PTS · ${nextStep ? `APUNTÁ A: ${nextStep.hint}` : '¡PEDIDO EXPRESS!'}`;
      const spoke = this.triggerKitchenBanter('ramp', true, sub, 3800);
      if (!spoke && !this.state.serviceModeActive) {
        this.dmd.showEvent(
          label,
          `¡PEDIDO EXPRESS! +${gained.toLocaleString('es-419')} PTS`,
          '#6dff6b',
          2.2,
          isLeft ? 'CHARLIE' : 'TALI',
          isLeft ? 'TALI: "¡OÍDO, MARCHA!"' : 'TALI: "¡SALIENDO MESA CUATRO!"'
        );
      }
    }
  }

  private handleCartHit(x: number, z: number): void {
    const gained = this.addScore(600);
    this.registerComboHit();
    this.awardTrophy('food_cart', { showDmd: true });
    this.addShake(0.14, 0.09);
    this.haptics.cartHit();
    this.cartHitBounce = 1.0;
    this.audio.playSfx('cart_hit', { volume: 0.88, jitter: 0.05 });
    this.audio.playServiceBell();
    const charlieSpeaks = Math.random() < 0.5;
    this.audio.playChefVoice(charlieSpeaks ? 'charlie_voy_caliente' : 'tali_saliendo_mesa_cuatro');
    this.particles.spawnSteamPuff(x, 0.55, z, 12);
    this.particles.spawnNeonSparks(x, 0.35, z, 0xff6bd6, 14);

    if (!this.state.expressOrdersActive && this.expressCooldown <= 0 && this.queuedMajorEvent?.kind !== 'express') {
      if (this.canStartMajorModeNow()) {
        this.startExpressOrders();
        return;
      }
      this.queueMajorEvent({ kind: 'express', priority: 3 });
    }

    this.dmd.showEvent(
      '¡PEDIDO EXPRESS!',
      `CARRITO BONO · +${gained.toLocaleString('es-419')} PTS`,
      '#ff6bd6',
      2.2,
      charlieSpeaks ? 'CHARLIE' : 'TALI',
      charlieSpeaks ? 'CHARLIE: "¡VOY CALIENTE!"' : 'TALI: "¡SALIENDO MESA CUATRO!"'
    );
  }

  private handleScoopEnter(fromId: ScoopHoleId, toId: ScoopHoleId, _ballIndex: number): void {
    const fromHole = SCOOP_HOLES.find((h) => h.id === fromId)!;
    const toHole = SCOOP_HOLES.find((h) => h.id === toId)!;
    this.audio.playScoopWarp(false);
    this.audio.playSfx('power_up', { volume: 0.52, rate: 1.35 });
    this.haptics.scoopEnter();

    const vis = this.table.scoopVisuals.get(fromId);
    if (vis) vis.flash = 1.4;
    this.lowerFlasherPulse = 1.15;
    this.lowerFlasherColor.setHex(fromHole.color);
    this.particles.spawnNeonSparks(fromHole.x, 0.25, fromHole.z, fromHole.color, 18);
    this.particles.spawnSteamPuff(fromHole.x, 0.28, fromHole.z, 6);

    if (!this.state.serviceModeActive) {
      this.dmd.showEvent(
        `${fromHole.name}`,
        `TELEPORT ▶ ${toHole.name}`,
        '#00f5d4',
        1.5,
        'TALI',
        'TALI: "¡OÍDO, MARCHA!"'
      );
    }
  }

  private handleScoopEject(toId: ScoopHoleId, _ballIndex: number): void {
    const toHole = SCOOP_HOLES.find((h) => h.id === toId)!;
    this.audio.playScoopWarp(true);
    this.addShake(0.14, 0.09);
    this.haptics.scoopEject();

    const vis = this.table.scoopVisuals.get(toId);
    if (vis) vis.flash = 1.5;
    for (const pot of this.table.sizzlePots) pot.rattle = 1.0;

    this.particles.spawnFireBurst(toHole.x, 0.25, toHole.z, 14);
    this.particles.spawnNeonSparks(toHole.x, 0.28, toHole.z, toHole.color, 18);

    const gained = this.addScore(800);
    this.registerComboHit();

    if (
      !this.state.serviceModeActive &&
      this.state.activeBalls === 1 &&
      this.multiballCooldown <= 0 &&
      this.scoopServiceCooldown <= 0
    ) {
      this.scoopServiceCooldown = SCOOP_SERVICE_COOLDOWN;
      this.state.serviceProgress = Math.min(SERVICE_TARGET_HITS, this.state.serviceProgress + 1);
      if (this.state.serviceProgress >= SERVICE_TARGET_HITS) {
        if (this.canStartMajorModeNow()) {
          this.activateServiceMode(true);
        } else {
          this.queueMajorEvent({ kind: 'service', priority: 3 });
          this.audio.playChefVoice('charlie_voy_caliente');
          this.dmd.showEvent(
            '⚡ ¡SERVICIO 3/3 LISTO!',
            'MULTIBALL EN COLA · TERMINÁ ESTA JUGADA',
            '#38e8ff',
            2.4,
            'BOTH',
            'CHARLIE: "¡SE VIENE EL MULTIBALL EN UN SEGUNDO!"',
            'highfive',
            'high'
          );
        }
      } else {
        this.audio.playChefVoice('charlie_voy_caliente');
        const left = SERVICE_TARGET_HITS - this.state.serviceProgress;
        this.dmd.showEvent(
          `¡SALIDA ${toHole.name}!`,
          `+${gained.toLocaleString('es-419')} PTS · ¡FALTA${left === 1 ? '' : 'N'} ${left} PARA MULTIBALL!`,
          '#38e8ff',
          2.2,
          'CHARLIE',
          'CHARLIE: "¡VOY CALIENTE!"'
        );
      }
    }
  }

  private handleBallLockCapture(lockedCount: number, isFull: boolean): void {
    this.state.lockedBalls = lockedCount;
    this.state.lockEjecting = isFull;
    this.awardTrophy('pressure_pot_lock', { showDmd: false });
    this.lockCaptureRattleTimer = isFull ? 1.25 : 0.95;
    const gained = this.addScore(isFull ? 3500 : 1500);
    this.registerComboHit();
    this.audio.playPressureHiss(isFull);
    this.audio.playServiceBell();
    this.haptics.celebration();
    this.addShake(isFull ? 0.35 : 0.18, isFull ? 0.16 : 0.09);
    this.triggerGriddleBurstLight(BALL_LOCK_POS.x, BALL_LOCK_POS.z, 0xff7b00, 0x00f5ff, isFull ? 1.5 : 1.25);
    this.particles.spawnSteamPuff(BALL_LOCK_POS.x, 0.48, BALL_LOCK_POS.z, isFull ? 22 : 14);
    this.particles.spawnNeonSparks(BALL_LOCK_POS.x, 0.38, BALL_LOCK_POS.z, isFull ? 0xff3b00 : 0x39ff5a, isFull ? 28 : 20);

    if (isFull) {
      this.lockCameraCueTimer = 0.85;
      this.audio.playChefVoice('tali_olla_multiball', true);
      this.dmd.showEvent(
        '💥 ¡OLLA A PRESIÓN 3/3!',
        `¡EXPLOTA EL MULTIBALL! +${gained.toLocaleString('es-419')} PTS`,
        '#ff3b00',
        2.8,
        'BOTH',
        'TALI: "¡SE LLENÓ LA OLLA A PRESIÓN, CHARLIE! ¡AGARRATE QUE EXPLOTA EL MULTIBALL!"',
        'highfive',
        'high'
      );
    } else {
      // Unmistakable visual cue: brief camera focus toward Olla + bright sparks at shooter lane where the new ball is served!
      this.lockCameraCueTimer = 0.65;
      this.state.inShooterLane = true;
      this.particles.spawnNeonSparks(SHOOTER_CENTER_X, 0.28, 4.38, 0x00f5ff, 18);
      this.particles.spawnSteamPuff(SHOOTER_CENTER_X, 0.25, 4.38, 8);
      this.lowerFlasherPulse = 1.35;
      this.lowerFlasherColor.setHex(0x39ff5a);
      this.audio.playChefVoice(lockedCount === 1 ? 'tali_oido_marcha' : 'charlie_voy_caliente', true);
      this.dmd.showEvent(
        `🔒 ¡OLLA ${lockedCount}/3 GUARDADA!`,
        `NUEVA BOLA EN LANZADOR · ¡LANZÁ! (+${gained.toLocaleString('es-419')} PTS)`,
        '#39ff5a',
        3.0,
        lockedCount === 1 ? 'TALI' : 'CHARLIE',
        lockedCount === 1
          ? 'TALI: "¡GUARDADA 1/3 EN LA OLLA! ¡YA TENÉS OTRA BOLA EN EL LANZADOR!"'
          : 'CHARLIE: "¡2/3 EN LA OLLA A PRESIÓN! ¡LANZÁ LA NUEVA BOLA, FALTA UNA PARA MULTIBALL!"',
        'normal',
        'high'
      );
    }
    this.hud.sync(this.state);
  }

  private handleBallLockMultiballEject(): void {
    this.state.lockedBalls = 0;
    this.state.lockEjecting = false;
    this.lockCameraCueTimer = 0;
    // Clear overlapping board modes so Multiball + Valla Protectora owns the spotlight cleanly
    this.clearConflictingBoardModesForMultiball();
    const gained = this.addScore(5000);
    this.audio.playSlotWin();
    this.audio.playPressureHiss(true);
    this.audio.playChefVoice('charlie_multiball_caos', true);
    this.addShake(0.40, 0.20);
    this.haptics.celebration();
    this.upperFlasherPulse = 1.65;
    this.lowerFlasherPulse = 1.5;
    this.upperFlasherColor.setHex(0xff5500);
    this.lowerFlasherColor.setHex(0x00f5ff);
    this.particles.spawnFireBurst(BALL_LOCK_POS.x, 0.45, BALL_LOCK_POS.z, 26);
    this.particles.spawnSteamPuff(BALL_LOCK_POS.x, 0.52, BALL_LOCK_POS.z, 18);
    this.particles.spawnNeonSparks(BALL_LOCK_POS.x, 0.42, BALL_LOCK_POS.z, 0xffe033, 28);
    for (const pot of this.table.sizzlePots) pot.rattle = 1.6;
    // Flip DMD to Charlie & Tali Modo Servicio without hijacking the wide Multiball camera!
    this.state.serviceModeActive = true;
    this.state.dmdFlipped = true;
    this.serviceChatterTimer = 4.2;
    this.audio.setServiceMode(true);
    this.audio.playPanelFlip();
    // Epic Multiball perk: raise temporary Valla Protectora at the drain!
    this.activateDrainBarrier(12.0, false);
    this.dmd.showEvent(
      '🔥 ¡MULTIBALL + 🛡️ VALLA ACTIVA!',
      `¡3 BOLAS Y VALLA 12S! +${gained.toLocaleString('es-419')} PTS`,
      '#ffe033',
      3.2,
      'BOTH',
      'CHARLIE: "¡TRES BOLAS Y VALLA PROTECTORA ARRIBA, TALI! ¡QUE REBOTEN TODAS!"',
      'highfive',
      'high'
    );
    this.hud.sync(this.state);
  }

  private activateDrainBarrier(duration = 12.0, showDmd = false): void {
    this.physics.activateDrainBarrier(duration);
    this.state.drainBarrierActive = true;
    this.state.drainBarrierTimeLeft = this.physics.drainBarrierTimeLeft;
    this.drainBarrierFlash = 1.0;
    this.audio.playBarrierActivate();
    this.haptics.celebration();
    this.lowerFlasherPulse = 1.65;
    this.lowerFlasherColor.setHex(0x00f5ff);
    for (const dx of [-0.42, 0, 0.42]) {
      this.particles.spawnNeonSparks(DRAIN_BARRIER_POS.x + dx, 0.28, DRAIN_BARRIER_POS.z, 0x00f5ff, 12);
      this.particles.spawnSteamPuff(DRAIN_BARRIER_POS.x + dx, 0.22, DRAIN_BARRIER_POS.z, 5);
    }
    if (showDmd) {
      this.dmd.showEvent(
        '🛡️ ¡VALLA PROTECTORA ÉPICA!',
        `¡SALIDA PROTEGIDA POR ${Math.round(duration)}S! ¡REBOTAN TODAS!`,
        '#00f5ff',
        2.6,
        'BOTH',
        'TALI: "¡ARRIBA LA VALLA PROTECTORA! ¡NO SE ESCAPA NI UNA BOLA!"',
        'highfive',
        'high'
      );
    }
  }

  private handleDrainBarrierHit(x: number, z: number): void {
    const gained = this.addScore(500);
    this.drainBarrierFlash = 1.0;
    this.audio.playBarrierBounce();
    this.haptics.bumperHit();
    this.addShake(0.12, 0.07);
    this.lowerFlasherPulse = Math.max(this.lowerFlasherPulse, 1.5);
    this.lowerFlasherColor.setHex(0xffe033);
    this.particles.spawnNeonSparks(x, 0.26, z, 0x00f5ff, 18);
    this.particles.spawnFireBurst(x, 0.24, z, 10);
    if (!this.state.serviceModeActive) {
      this.dmd.showEvent(
        '🛡️ ¡SALVADA ÉPICA!',
        `VALLA PROTECTORA +${gained.toLocaleString('es-419')} PTS`,
        '#00f5ff',
        1.5,
        'TALI',
        'TALI: "¡REBOTÓ EN LA VALLA! ¡SEGUÍ DÁNDOLE!"',
        'highfive',
        'low'
      );
    }
  }

  private handleDrainBarrierEnd(): void {
    this.state.drainBarrierActive = false;
    this.state.drainBarrierTimeLeft = 0;
    this.audio.playSfx('cook_pan_clang', { volume: 0.45, rate: 0.72 });
    this.hud.sync(this.state);
  }

  private handleBallLockJackpot(x: number, z: number): void {
    const gained = this.addScore(1500);
    this.audio.playPressureHiss(false);
    this.audio.playSfx('cook_bell_ding', { volume: 0.8, rate: 1.2 });
    this.haptics.bumperHit();
    this.addShake(0.14, 0.08);
    this.particles.spawnFireBurst(x, 0.36, z, 14);
    this.particles.spawnSteamPuff(x, 0.44, z, 8);
    if (!this.state.serviceModeActive) {
      this.dmd.showEvent(
        '💥 ¡PRESIÓN AL MÁXIMO!',
        `+${gained.toLocaleString('es-419')} PTS · OLLA ${this.state.lockedBalls}/3`,
        '#ff9500',
        1.8,
        'TALI',
        'TALI: "¡BIEN AHÍ, SEGUÍ METIENDO PRESIÓN!"',
        'normal',
        'low'
      );
    }
  }

  private handleSkilletPhaseChange(phase: SkilletPhase): void {
    this.state.skilletPhase = phase;
    this.state.skilletActive = phase !== 'hidden';
    if (phase === 'rising') {
      this.audio.playSkilletToss(false);
      this.audio.playSfx('cook_pan_clang', { volume: 0.72, rate: 0.95 });
      this.audio.playChefVoice('charlie_sarten_pop', false);
      this.particles.spawnSteamPuff(SKILLET_POP_POS.x, 0.28, SKILLET_POP_POS.z, 12);
      this.particles.spawnHeatEmbers(SKILLET_POP_POS.x, 0.24, SKILLET_POP_POS.z, 16, 0.45);
      this.triggerGriddleBurstLight(SKILLET_POP_POS.x, SKILLET_POP_POS.z, 0xff6b00, 0xffe033, 1.25);
      if (!this.state.serviceModeActive) {
        this.dmd.showEvent(
          '🍳 ¡SARTÉN POP ACTIVA!',
          '¡METÉ LAS BOLAS AL CENTRO PARA COCINAR LA RECETA!',
          '#ff9500',
          2.6,
          'CHARLIE',
          'CHARLIE: "¡ARRIBA LA SARTÉN POP! ¡METÉ LAS BOLAS QUE SALTEAMOS LA RECETA!"',
          'normal',
          'normal'
        );
      }
    } else if (phase === 'lowering') {
      this.audio.playSfx('cook_pan_clang', { volume: 0.45, rate: 0.8 });
    } else if (phase === 'hidden') {
      this.skilletCooldown = SKILLET_COOLDOWN;
    }
    this.hud.sync(this.state);
  }

  private handleSkilletBallCapture(ballCount: number): void {
    this.state.skilletBallsInside = ballCount;
    this.awardTrophy('skillet_pop', { showDmd: false });
    this.audio.playSfx('sizzle', { volume: 0.85, rate: 1.05 });
    this.audio.playSfx('cook_fryer_pop', { volume: 0.72 });
    this.audio.playChefVoice('tali_sarten_locura', true);
    this.haptics.scoopEnter();
    this.addShake(0.14, 0.08);
    this.particles.spawnFireBurst(SKILLET_POP_POS.x, 0.30, SKILLET_POP_POS.z, 16);
    this.particles.spawnNeonSparks(SKILLET_POP_POS.x, 0.28, SKILLET_POP_POS.z, 0xffe066, 16);
    this.particles.spawnNeonSparks(SKILLET_POP_POS.x, 0.14, SKILLET_POP_POS.z, 0x18c4ff, 12);
    this.particles.spawnSteamPuff(SKILLET_POP_POS.x, 0.34, SKILLET_POP_POS.z, 10);
    this.triggerGriddleBurstLight(SKILLET_POP_POS.x, SKILLET_POP_POS.z, 0x18c4ff, 0xffaa00, 1.35);
    if (!this.state.serviceModeActive) {
      this.dmd.showEvent(
        '🔥 ¡COCINANDO RECETA!',
        `SARTÉN POP A FUEGO FULL · ${ballCount} ${ballCount === 1 ? 'BOLA' : 'BOLAS'} SALTEANDO`,
        '#ff5500',
        2.5,
        'BOTH',
        'TALI: "¡SALTEÁ ESA SARTÉN COMO LA GENTE QUE CASI LE SACÁS UN OJO A LA MESA TRES!"',
        'argue',
        'high'
      );
    }
    this.hud.sync(this.state);
  }

  private handleSkilletCookTick(ballCount: number, x: number, z: number): void {
    this.addScore(350 * ballCount);
    this.audio.playSfx('cook_fryer_pop', { volume: 0.55, jitter: 0.14, minGapMs: 80 });
    this.audio.playSfx('sizzle', { volume: 0.42, jitter: 0.1, minGapMs: 140 });
    this.particles.spawnHeatEmbers(x, 0.28, z, 14, 0.42);
    this.particles.spawnNeonSparks(x, 0.30, z, 0xffd84d, 10);
    this.particles.spawnNeonSparks(SKILLET_POP_POS.x, 0.12, SKILLET_POP_POS.z, 0x18c4ff, 6);
    this.particles.spawnFireBurst(x, 0.26, z, 6);
    this.particles.spawnSteamPuff(x, 0.36, z, 4, 0.38);
    this.triggerGriddleBurstLight(x, z, 0x18c4ff, 0xffe033, 1.25);
    this.haptics.pulse(18);
  }

  private handleSkilletEject(ballCount: number): void {
    this.state.skilletBallsInside = 0;
    this.skilletPopTimer = 0.45;
    const gained = this.addScore(2500 * ballCount);
    this.registerComboHit();
    this.audio.playSkilletToss(true);
    this.audio.playSfx('cook_pan_clang', { volume: 0.88, rate: 1.18 });
    this.audio.playServiceBell();
    this.audio.playChefVoice('tali_somos_cracks', false);
    this.addShake(0.28, 0.15);
    this.haptics.celebration();
    this.particles.spawnFireBurst(SKILLET_POP_POS.x, 0.38, SKILLET_POP_POS.z, 24);
    this.particles.spawnNeonSparks(SKILLET_POP_POS.x, 0.36, SKILLET_POP_POS.z, 0xffe033, 26);
    this.particles.spawnNeonSparks(SKILLET_POP_POS.x, 0.16, SKILLET_POP_POS.z, 0x18c4ff, 18);
    this.particles.spawnSteamPuff(SKILLET_POP_POS.x, 0.44, SKILLET_POP_POS.z, 14);
    this.triggerGriddleBurstLight(SKILLET_POP_POS.x, SKILLET_POP_POS.z, 0xffe033, 0x18c4ff, 1.5);
    if (!this.state.serviceModeActive) {
      this.dmd.showEvent(
        '🍳 ¡RECETA SALTEADA!',
        `+${gained.toLocaleString('es-419')} PTS · ¡LA SARTÉN LAS LANZÓ CON TODO!`,
        '#ffe033',
        2.4,
        'BOTH',
        'TALI: "¡QUÉ PINTAZA, CHARLIE! ¡SOMOS UNOS CRACKS!"',
        'highfive',
        'high'
      );
    }
    this.hud.sync(this.state);
  }

  private clearConflictingBoardModesForMultiball(): void {
    if (this.state.nightDeliveryActive) {
      this.state.nightDeliveryActive = false;
      this.state.nightDeliveryTimeLeft = 0;
      this.nightCooldown = NIGHT_COOLDOWN;
    }
    if (this.ingredientRain.active) {
      this.ingredientRain.reset();
      this.state.ingredientRainActive = false;
      this.state.ingredientRainTimeLeft = 0;
      this.state.ingredientRainCombo = 0;
      this.rainCooldown = RAIN_COOLDOWN;
    }
    if (this.state.tvMenuActive) {
      this.failTvSecretMenu(true);
    }
    if (this.state.expressOrdersActive) {
      this.failExpressOrders(true);
    }
    if (this.state.futureChefActive || this.futureChef.active) {
      this.endFutureChef(true);
    }
  }

  private activateServiceMode(skipSlot = true): void {
    if (this.state.serviceModeActive) return;
    if (!skipSlot) {
      this.pendingServiceAfterSlot = true;
      this.openInteractiveSlot('¡MODO SERVICIO 3X!', 'MULTIBALL LISTO');
      return;
    }
    this.clearConflictingBoardModesForMultiball();
    this.state.serviceModeActive = true;
    this.state.serviceProgress = SERVICE_TARGET_HITS;
    this.state.dmdFlipped = true;
    this.awardTrophy('service_multiball', { showDmd: false });
    this.dmd.clearChoice();
    this.dmd.clearSlotBonus();
    this.state.dmdChoiceActive = false;
    this.state.slotActive = false;

    this.serviceFlipShowcaseTimer = 0.78;
    this.serviceChatterTimer = 3.8;
    this.audio.setServiceMode(true);
    this.audio.playPanelFlip();
    this.audio.playServiceBell();
    this.audio.playChefVoice('tali_fuego_cocina', true);
    this.addShake(0.35, 0.16);
    this.haptics.celebration();

    this.upperFlasherPulse = 1.5;
    this.lowerFlasherPulse = 1.5;
    this.upperFlasherColor.setHex(0x00f5ff);
    this.lowerFlasherColor.setHex(0xff14d4);

    for (const b of BUMPERS) {
      this.particles.spawnFireBurst(b.x, 0.42, b.z, 18);
      this.particles.spawnSteamPuff(b.x, 0.48, b.z, 8);
    }
    for (const pot of this.table.sizzlePots) pot.rattle = 1.5;

    // Launch 3-ball Multiball from the illuminated Scoop Holes + raise temporary Valla Protectora!
    this.physics.spawnMultiball();
    this.activateDrainBarrier(12.0, false);
    this.state.activeBalls = Math.max(this.physics.getActiveBallCount(), 3);
    this.hud.sync(this.state);
  }

  private endServiceMode(): void {
    if (!this.state.serviceModeActive) return;
    this.state.serviceModeActive = false;
    this.state.serviceProgress = 0;
    this.state.dmdFlipped = false;
    this.serviceFlipShowcaseTimer = 0;
    this.multiballCooldown = MULTIBALL_COOLDOWN;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
    this.audio.setServiceMode(false);
    this.audio.playPanelFlip();
    this.dmd.showEvent(
      '¡SERVICIO COMPLETADO!',
      'GRAN TURNO EN LA COCINA',
      '#ffe033',
      2.4,
      'BOTH',
      'CHARLIE & TALI: ¡SEGUIMOS SACANDO PEDIDOS!',
      'highfive'
    );
  }

  private handleBallDrain(_ballIndex: number, remainingActive: number): void {
    // During Multiball, losing an extra ball keeps the round alive!
    if (remainingActive > 0) {
      this.audio.playSfx('drain', { volume: 0.48, rate: 1.2 });
      this.haptics.pulse(35);
      this.state.activeBalls = remainingActive;
      if (this.state.serviceModeActive && remainingActive <= 1) {
        this.endServiceMode();
      }
      this.hud.sync(this.state);
      return;
    }

    // Last active ball drained -> lose 1 player ball & Charlie/Tali yell a spicy Rioplatense kitchen fail line!
    if (this.state.serviceModeActive) {
      this.endServiceMode();
    }
    if (this.state.criticActive) {
      this.failCriticBoss(true);
    }
    if (this.state.tvMenuActive) {
      this.failTvSecretMenu(true);
    }
    if (this.state.expressOrdersActive) {
      this.failExpressOrders(true);
    }
    if (this.state.futureChefActive || this.futureChef.active) {
      this.endFutureChef(true);
    }
    const failLine = FAIL_DRAIN_BANTER[this.failDrainBanterIdx % FAIL_DRAIN_BANTER.length];

    this.audio.playSfx('drain', { volume: 0.85 });
    const failVoicePlayed = this.audio.playChefVoice(failLine.voice, true);
    if (failVoicePlayed) {
      this.failDrainBanterIdx += 1;
      if (SIGNATURE_BANTER_QUEUE.some((entry) => entry.voice === failLine.voice)) {
        this.playedSignatureVoices.add(failLine.voice);
      }
    }
    this.triggerGriddleBanterFx(failLine.speaker, failLine.accent);
    this.haptics.ballDrain();
    this.state.ballsLeft -= 1;
    this.state.lives = this.state.ballsLeft;
    this.state.activeBalls = 1;
    this.state.combo = 0;
    this.state.feverActive = false;
    this.state.feverTimeLeft = 0;
    this.state.nightDeliveryActive = false;
    this.state.nightDeliveryTimeLeft = 0;
    this.state.skillShotActive = false;
    this.state.skillShotTimeLeft = 0;
    this.feverFlashTimer = 0;
    this.plungerHeld = false;
    this.state.plungerPower = 0;
    this.state.inRamp = false;
    this.state.inScoop = false;
    this.dmd.clearChoice();
    this.dmd.clearSlotBonus();
    this.state.dmdChoiceActive = false;
    this.state.slotActive = false;
    this.state.slotReelsLocked = 0;
    this.pendingServiceAfterSlot = false;
    this.pendingSlotPrizeAction = null;
    this.pendingBallBonusTitle = null;
    this.pendingBallBonusDelay = 0;
    this.slotQueueDelay = 0;
    this.armedLaunchBarrier = 0;
    this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, 2.5);
    // Preserve an earned Critic Boss climax for the next ball, clear minor queued events
    if (this.queuedMajorEvent && this.queuedMajorEvent.kind !== 'critic') {
      this.queuedMajorEvent = null;
    }

    if (this.state.ballsLeft <= 0) {
      this.state.screen = 'gameover';
      this.pendingBanterReply = null;
      this.queuedMajorEvent = null;
      this.clearAllFlipperInputs();
      this.ingredientRain.reset();
      this.state.ingredientRainActive = false;
      this.state.ingredientRainTimeLeft = 0;
      this.state.ingredientRainCombo = 0;
      const qualRank = this.getQualifyingLeaderboardRank(this.state.score);
      if (qualRank >= 0) {
        this.state.dmdFlipped = false;
        this.state.serviceModeActive = false;
        this.state.highScoreEntryActive = true;
        this.state.highScoreRank = qualRank;
        this.dmd.openHighScoreEntry(this.state.score, this.state.dishesCompleted, qualRank);
      } else {
        this.state.highScoreEntryActive = false;
        this.state.highScoreRank = -1;
        this.gameoverInputGuardUntil = performance.now() + 900;
        this.dmd.showEvent(
          failLine.title,
          'FIN DEL TURNO EN COCINA',
          failLine.accent,
          2.6,
          failLine.speaker,
          failLine.quote,
          failLine.mood ?? 'argue',
          'high'
        );
      }
      saveState('high_score', this.state.highScore);
    } else {
      this.physics.resetBallToShooter();
      const ballNum = 4 - Math.min(3, this.state.ballsLeft);
      const drainSub = `BOLA ${ballNum} EN CAMINO`;
      const firstDur = failLine.reply ? Math.max(2.2, this.audio.getVoiceDurationSec(failLine.voice)) : 2.3;
      this.dmd.showEvent(
        failLine.title,
        drainSub,
        failLine.accent,
        firstDur,
        failLine.speaker,
        failLine.quote,
        failLine.mood ?? 'argue',
        'high'
      );
      this.scheduleBanterReply(failLine, drainSub, 'high');
      // Wait so the player reads Charlie & Tali's reaction (and reply if any) on the DMD before opening the bonus choice!
      this.pendingBallBonusTitle = `BOLA ${ballNum} · COMANDA BONUS`;
      this.pendingBallBonusDelay = failLine.reply
        ? Math.min(5.2, firstDur + this.audio.getVoiceDurationSec(failLine.reply.voice) + 0.35)
        : 2.15;
    }
    this.hud.sync(this.state);
  }

  private addShake(duration: number, mag: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  private fixedUpdate(dt: number): void {
    this.elapsed += dt;
    if (this.feverFlashTimer > 0) {
      this.feverFlashTimer = Math.max(0, this.feverFlashTimer - dt);
    }

    // Keep dynamic music theme synchronized with active challenge/mode
    this.syncMusicMode();

    // Tick Coin-Insert Intro if active
    if (this.state.screen === 'playing' && this.state.introActive) {
      this.updateIntro(dt);
    }

    // Tick 180° DMD Panel Flip Showcase timer
    if (this.serviceFlipShowcaseTimer > 0) {
      this.serviceFlipShowcaseTimer = Math.max(0, this.serviceFlipShowcaseTimer - dt);
    }

    // Always tick the Backbox DMD (front, interactive slot plaque, high score entry, and Charlie & Tali service canvas)
    const dmdEvents = this.dmd.update(dt, this.state);
    this.state.dmdChoiceActive = this.dmd.activeChoice !== null;
    this.state.dmdChoiceIndex = this.dmd.activeChoice?.selectedIndex ?? 0;
    this.state.slotActive = this.dmd.activeSlot !== null;
    this.state.slotReelsLocked = this.dmd.activeSlot?.reelsLocked ?? 0;
    this.state.highScoreEntryActive = this.dmd.activeHighScoreEntry !== null;
    if (dmdEvents.autoConfirmed) {
      this.applyDmdBonus(dmdEvents.autoConfirmed);
    }
    if (dmdEvents.slotTick >= 0) {
      this.audio.playSlotTick(dmdEvents.slotTick);
    }
    if (dmdEvents.slotLockedReel >= 0) {
      this.audio.playSlotLock(dmdEvents.slotLockedReel);
      this.triggerGriddleBurstLight(-0.28, -1.42, 0x38d8ff, 0xffe033, 1.0);
    }
    if (dmdEvents.slotResult) {
      this.applySlotPrize(dmdEvents.slotResult);
    }
    if (dmdEvents.slotFinished) {
      this.finishInteractiveSlot();
    }

    if (this.state.screen !== 'playing' || this.state.introActive) {
      this.particles.update(dt);
      this.hud.update(dt);
      return;
    }

    this.pollHardwareGamepad();

    // Pause ball physics cleanly while interactive Backbox DMD choice or slot-machine bonus is open
    if (this.dmd.activeChoice || this.dmd.activeSlot) {
      this.particles.update(dt);
      return;
    }

    // Open deferred ball-drain bonus choice after the fail reaction finishes showing on the DMD
    if (this.pendingBallBonusTitle) {
      this.pendingBallBonusDelay -= dt;
      if (this.pendingBallBonusDelay <= 0) {
        const title = this.pendingBallBonusTitle;
        this.pendingBallBonusTitle = null;
        this.pendingBallBonusDelay = 0;
        if (this.physics.isBallInShooterLane()) {
          this.openBallBonusChoice(title);
          return;
        }
      }
    }

    // Tick pacing director cooldowns while in active play
    if (this.modeBreathingCooldown > 0) this.modeBreathingCooldown = Math.max(0, this.modeBreathingCooldown - dt);
    if (this.slotCooldown > 0) this.slotCooldown = Math.max(0, this.slotCooldown - dt);
    if (this.rainCooldown > 0) this.rainCooldown = Math.max(0, this.rainCooldown - dt);
    if (this.nightCooldown > 0) this.nightCooldown = Math.max(0, this.nightCooldown - dt);
    if (this.tvMenuCooldown > 0) this.tvMenuCooldown = Math.max(0, this.tvMenuCooldown - dt);
    if (this.expressCooldown > 0) this.expressCooldown = Math.max(0, this.expressCooldown - dt);
    if (this.futureCooldown > 0) this.futureCooldown = Math.max(0, this.futureCooldown - dt);
    if (this.skilletCooldown > 0) this.skilletCooldown = Math.max(0, this.skilletCooldown - dt);
    if (this.scoopServiceCooldown > 0) this.scoopServiceCooldown = Math.max(0, this.scoopServiceCooldown - dt);
    if (this.multiballCooldown > 0) this.multiballCooldown = Math.max(0, this.multiballCooldown - dt);
    if (this.slotQueueDelay > 0 && !this.state.inRamp && !this.state.inScoop) {
      this.slotQueueDelay = Math.max(0, this.slotQueueDelay - dt);
    }

    // Dispatch queued major event cleanly once active modes, camera cutscenes, and breathing room clear
    if (this.queuedMajorEvent) {
      this.processQueuedMajorEvent();
      if (this.dmd.activeSlot || this.dmd.activeChoice) {
        this.particles.update(dt);
        return;
      }
    }

    // Charge plunger spring while held
    if (this.plungerHeld && this.physics.isBallInShooterLane()) {
      this.state.plungerPower = Math.min(1.0, this.state.plungerPower + dt * 1.1);
    } else if (!this.plungerHeld) {
      this.state.plungerPower = Math.max(0, this.state.plungerPower - dt * 4.0);
    }

    // Tiro de Precisión (Skill Shot) timer
    if (this.state.skillShotActive) {
      this.state.skillShotTimeLeft -= dt;
      if (this.state.skillShotTimeLeft <= 0) {
        this.state.skillShotActive = false;
        this.state.skillShotTimeLeft = 0;
      }
    }

    // Evento "Menú Secreto de la Tele" timer & periodic ruthless Judge critiques + Charlie/Tali TV debate
    if (this.state.tvMenuActive) {
      this.state.tvMenuTimeLeft -= dt;
      this.tvCritiqueTimer -= dt;
      if (this.tvCritiqueTimer <= 0 && this.state.tvMenuTimeLeft > 3.0) {
        this.tvCritiqueTimer = 7.4;
        this.triggerTvJudgeCritique(false);
      }
      if (this.state.tvMenuTimeLeft <= 0) {
        this.failTvSecretMenu(false);
      }
    }

    // Evento "Pedidos Express" frantic countdown & Tali rushing Charlie before closing time
    if (this.state.expressOrdersActive) {
      this.state.expressOrdersTimeLeft -= dt;
      this.expressRushTimer -= dt;
      if (this.expressRushTimer <= 0 && this.state.expressOrdersTimeLeft > 2.8) {
        this.expressRushTimer = 6.2;
        this.audio.playExpressAlarm();
        const rushVoice: ChefVoiceKey =
          this.state.expressOrdersTimeLeft < 9.0 ? 'tali_mas_rapido' : 'tali_dame_apurate';
        this.audio.playChefVoice(rushVoice, false);
        this.dmd.showEvent(
          `⏱️ ¡QUEDAN ${Math.ceil(this.state.expressOrdersTimeLeft)}S PARA EL CIERRE!`,
          `PEDIDOS EXPRESS: ${this.state.expressOrdersCompleted}/${this.state.expressOrdersTotal}`,
          '#ff5500',
          2.0,
          'TALI',
          'TALI: "¡APURATE CHARLIE QUE BAJAN LA PERSIANA! ¡DALE!"',
          'argue',
          'normal'
        );
      }
      if (this.state.expressOrdersTimeLeft <= 0) {
        this.failExpressOrders(false);
      }
    }

    // Jefe Final "El Crítico de la Guía" timer & Charlie/Tali panic banter
    if (this.state.criticActive) {
      this.state.criticTimeLeft -= dt;
      this.criticPanicTimer -= dt;
      if (this.criticPanicTimer <= 0 && this.state.criticTimeLeft > 2.5) {
        this.criticPanicTimer = 8.5;
        const panic = CRITIC_PANIC_BANTER[this.criticPanicIdx % CRITIC_PANIC_BANTER.length];
        this.criticPanicIdx += 1;
        this.audio.playChefVoice(panic.voice, false);
        this.triggerGriddleBanterFx(panic.speaker, panic.accent);
        this.dmd.showEvent(
          panic.title,
          `QUEDAN ${Math.ceil(this.state.criticTimeLeft)}S · ¡APURATE!`,
          panic.accent,
          2.3,
          panic.speaker,
          panic.quote,
          panic.mood ?? 'argue',
          'normal'
        );
      }
      if (this.state.criticTimeLeft <= 0) {
        this.failCriticBoss(false);
      }
    }

    // Modo Delivery Nocturno (3X) timer & banter
    if (this.state.nightDeliveryActive) {
      this.state.nightDeliveryTimeLeft -= dt;
      this.nightBanterTimer -= dt;
      if (this.nightBanterTimer <= 0 && this.state.nightDeliveryTimeLeft > 3.5) {
        this.nightBanterTimer = 9.5;
        const line = NIGHT_DELIVERY_BANTER[0];
        this.audio.playBanterVoice(line.voice, 4500);
        this.triggerGriddleBanterFx(line.speaker, line.accent);
      }
      if (this.state.nightDeliveryTimeLeft <= 0) {
        this.state.nightDeliveryActive = false;
        this.state.nightDeliveryTimeLeft = 0;
        this.nightCooldown = NIGHT_COOLDOWN;
        this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
      }
    }

    // Combo & Fever timers
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.state.combo = 0;
    }
    if (this.state.feverActive) {
      this.state.feverTimeLeft -= dt;
      this.feverParticleTimer -= dt;
      if (this.feverParticleTimer <= 0) {
        this.feverParticleTimer = 0.14;
        const b = BUMPERS[Math.floor(Math.random() * BUMPERS.length)];
        this.particles.spawnFireBurst(b.x, 0.44, b.z, 5);
        this.particles.spawnSteamPuff(b.x, 0.52, b.z, 2);
      }
      if (this.state.feverTimeLeft <= 0) {
        this.state.feverActive = false;
        this.state.feverTimeLeft = 0;
      }
    }

    // Live Playfield Ambient Kitchen Steam & Sizzle from pots & skillet/burger bumpers!
    this.ambientSteamTimer -= dt;
    if (this.ambientSteamTimer <= 0) {
      this.ambientSteamTimer = this.state.serviceModeActive ? 0.14 : this.state.feverActive ? 0.22 : 0.46;
      const pot = this.table.sizzlePots[Math.floor(Math.random() * this.table.sizzlePots.length)];
      if (pot) {
        this.particles.spawnSteamPuff(pot.x, 0.34, pot.z, this.state.serviceModeActive ? 4 : 2);
      }
      const skillet = BUMPERS[0];
      this.particles.spawnSteamPuff(skillet.x, 0.58, skillet.z, 2);
      if (this.state.serviceModeActive) {
        const randB = BUMPERS[Math.floor(Math.random() * BUMPERS.length)];
        this.particles.spawnHeatEmbers(randB.x, 0.48, randB.z, 6);
      }
    }

    // Tick HUD auto-minimize timer for the compact missions/recipes badge
    this.hud.update(dt);

    // Tick plunger snap, Launch POV chase camera, and Sartén Pop camera pop timers
    if (this.plungerSnapTimer > 0) {
      this.plungerSnapTimer = Math.max(0, this.plungerSnapTimer - dt);
    }
    if (this.skilletPopTimer > 0) {
      this.skilletPopTimer = Math.max(0, this.skilletPopTimer - dt);
    }
    if (this.launchPovTimer > 0) {
      this.launchPovTimer = Math.max(0, this.launchPovTimer - dt);
      // Smoothly return to main table view once ball clears the upper arch into the bumpers
      if (this.launchPovTimer < 0.62 && this.state.player.x < 1.15 && this.state.player.z > -3.1) {
        this.launchPovTimer = 0;
      }
    }

    // Deliver scheduled second line of two-part Charlie & Tali banter exchanges
    if (this.pendingBanterReply) {
      this.pendingBanterReply.delay -= dt;
      if (this.pendingBanterReply.delay <= 0) {
        const pending = this.pendingBanterReply;
        this.pendingBanterReply = null;
        if (
          this.state.screen === 'playing' &&
          !this.dmd.activeChoice &&
          !this.dmd.activeSlot &&
          !this.state.introActive &&
          !this.state.criticActive
        ) {
          const reply = pending.line;
          this.audio.playChefVoice(reply.voice, true);
          this.triggerGriddleBanterFx(reply.speaker, reply.accent);
          if (!this.state.serviceModeActive) {
            const replyDur = Math.max(2.6, this.audio.getVoiceDurationSec(reply.voice));
            this.dmd.showEvent(
              reply.title,
              pending.subtitle,
              reply.accent,
              replyDur,
              reply.speaker,
              reply.quote,
              reply.mood ?? 'argue',
              pending.priority
            );
          }
        }
      }
    }

    // Charlie & Tali rapid service callouts & kitchen bell dings during Modo Servicio!
    if (this.state.serviceModeActive) {
      this.serviceChatterTimer -= dt;
      if (this.serviceChatterTimer <= 0) {
        this.serviceChatterTimer = 4.6 + Math.random() * 1.6;
        const voices: readonly ChefVoiceKey[] = [
          'tali_oido_marcha',
          'tali_fuego_cocina',
          'tali_saliendo_mesa_cuatro',
          'tali_limpia_plancha',
          'tali_puta_madre_charlie',
          'tali_que_mierda_hiciste',
          'tali_carajo_quemaste',
          'charlie_no_rompas_pelotas',
          'charlie_que_cagada',
          'charlie_queme_todo',
          'charlie_resbale_aceite',
          'tali_cruzaste_pedidos',
          'tali_donde_papas',
          'charlie_choca_cinco',
          'charlie_sal_azucar',
          'tali_corta_cebolla',
          'charlie_mate_plancha',
          'tali_mesa_ocho_espera',
          'charlie_pimienta_achis',
          'tali_somos_cracks',
          'tali_falta_lechuga',
          'charlie_me_corte',
          'charlie_voy_caliente',
          'tali_chiste_carbon',
          'tali_chiste_teflon',
          'tali_chiste_microondas',
          'tali_chiste_huevo',
          'tali_chiste_ceniza',
          'tali_chiste_colador',
          'tali_insulto_salame',
          'charlie_cagada_pedo_tali',
          'tali_insulto_papa_frita',
          'charlie_insulto_sargento',
          'tali_sarten_locura',
          'charlie_multiball_caos',
          'tali_insulto_churro',
          'charlie_disparate_raton',
          'tali_fuiste_mi_profesor',
          'tali_todo_dulce_cupcake',
          'charlie_pasteleria_tele',
          'tali_facu_merengue',
          'charlie_salia_en_tele',
          'tali_profe_todo_dulce',
          'tali_dale_todo_dulce',
          'charlie_reprobada_facu',
          'tali_maestro_siete_fuegos',
          'tali_lava_platos',
          'tali_carne_cruda',
          'tali_mucho_aceite',
          'tali_tomo_cocina',
          'charlie_fuego_artistico',
        ];
        const v = voices[Math.floor(Math.random() * voices.length)];
        const speaker: 'CHARLIE' | 'TALI' = v.startsWith('tali_') ? 'TALI' : 'CHARLIE';
        this.audio.playServiceBell();
        if (v === 'charlie_me_corte') {
          this.audio.playSfx('cook_knife_chop', { volume: 0.7, rate: 1.15 });
        }
        this.audio.playChefVoice(v);
        this.triggerGriddleBanterFx(speaker);
      }
    }

    // Step Rapier multiball physics
    this.physics.step(dt, this.table.rampCurves);

    // Continuous rattling steam & sparks while Olla a Presión builds up to Multiball explosion!
    if (this.physics.lockEjecting) {
      this.lockEjectSteamTimer -= dt;
      if (this.lockEjectSteamTimer <= 0) {
        this.lockEjectSteamTimer = 0.08;
        this.particles.spawnSteamPuff(BALL_LOCK_POS.x + 0.06, 0.56, BALL_LOCK_POS.z - 0.08, 4, 0.52);
        this.particles.spawnHeatEmbers(BALL_LOCK_POS.x + 0.06, 0.52, BALL_LOCK_POS.z - 0.08, 8, 0.28);
        this.addShake(0.08, 0.055);
      }
    } else {
      this.lockEjectSteamTimer = 0;
    }

    // Speed-scaled bright metallic sparks & travelling light flashes while balls streak across kitchen ramps!
    let anyBallOnRamp = false;
    for (const ball of this.physics.balls) {
      if (!ball.active || !ball.activeRamp) continue;
      anyBallOnRamp = true;
      const ramp = ball.activeRamp;
      const curve = this.table.rampCurves.get(ramp.id);
      if (curve) {
        const s = ramp.speedNorm;
        this.rampFlashSpeed = Math.max(this.rampFlashSpeed, s);
        this.rampFlashPulse = Math.max(this.rampFlashPulse, 0.45 + s * 0.85);
        this.rampSparkTimer -= dt;
        const interval = 0.068 - s * 0.042; // ~0.058s slow -> ~0.026s blazing fast
        if (this.rampSparkTimer <= 0) {
          this.rampSparkTimer = interval;
          const t0 = THREE.MathUtils.clamp(ramp.t, 0.0, 0.985);
          const t1 = THREE.MathUtils.clamp(t0 + 0.03, 0.01, 1.0);
          this.tmpPt.copy(curve.getPoint(t0));
          this.tmpPtNext.copy(curve.getPoint(t1));
          this.tmpTang.subVectors(this.tmpPtNext, this.tmpPt);
          if (this.tmpTang.lengthSq() > 1e-6) this.tmpTang.normalize();
          else this.tmpTang.set(0, 0, -1);

          this.particles.spawnMetallicRampSparks(
            this.tmpPt.x,
            this.tmpPt.y,
            this.tmpPt.z,
            this.tmpTang.x,
            this.tmpTang.y,
            this.tmpTang.z,
            s
          );
          if (ramp.id === 'right_ramp') {
            // Extra wild neon & flame trail on the Crazy Corkscrew Spiral Ramp!
            const neonColors = [0xff2e93, 0x00f5ff, 0xffe033, 0x39ff5a];
            const nc = neonColors[Math.floor(this.elapsed * 18) % neonColors.length];
            this.particles.spawnNeonSparks(this.tmpPt.x, this.tmpPt.y, this.tmpPt.z, nc, 6);
            if (t0 > 0.2 && t0 < 0.55) {
              this.particles.spawnFireBurst(this.tmpPt.x, this.tmpPt.y, this.tmpPt.z, 4);
            }
          }
          // Travelling light flash pulse along the upper playfield & rim
          this.upperFlasherPulse = Math.max(this.upperFlasherPulse, 0.55 + s * 0.85);
          this.upperFlasherColor.setHex(ramp.id === 'right_ramp' ? 0xff2e93 : s >= 0.72 ? 0xfff0b8 : 0xffcc44);
          this.rimBurstColor.setHex(ramp.id === 'right_ramp' ? 0x00f5ff : 0xffe8a3);
          this.rimBurstPulse = Math.max(this.rimBurstPulse, 0.35 + s * 0.55);
        }
      }
    }
    if (!anyBallOnRamp) {
      this.rampSparkTimer = 0;
    }

    // Update "Lluvia de ingredientes" glowing drops & ball pickup detection
    const ballSnapshots = this.physics.balls
      .filter((b) => b.active)
      .map((b) => {
        const p = b.body.translation();
        return { x: p.x, z: p.z, canCollect: !b.activeRamp && !b.activeScoop && !b.activeLock && !b.activeSkillet };
      });
    const rainRes = this.ingredientRain.update(dt, ballSnapshots);
    this.state.ingredientRainActive = this.ingredientRain.active;
    this.state.ingredientRainTimeLeft = this.ingredientRain.timeLeft;
    this.state.ingredientRainCombo = this.ingredientRain.combo;
    if (rainRes.ended) {
      this.rainCooldown = RAIN_COOLDOWN;
      this.modeBreathingCooldown = Math.max(this.modeBreathingCooldown, MODE_BREATHING_COOLDOWN);
    }

    // Update "Charlie del Futuro" 3D holograms, lasers & portal hit detection
    const futureRes = this.futureChef.update(dt, ballSnapshots);
    if (this.futureChef.active) {
      this.state.futureChefActive = true;
      this.state.futureChefTimeLeft = this.futureChef.timeLeft;
      this.state.futureChefHits = this.futureChef.hits;
      this.futureBanterTimer -= dt;
      if (this.futureBanterTimer <= 0 && this.futureChef.timeLeft > 3.2) {
        this.futureBanterTimer = 6.8;
        const futureVoice: ChefVoiceKey =
          this.futureChef.timeLeft < 9.0 ? 'tali_futuro_milanesa' : 'charlie_futuro_espuma';
        this.audio.playChefVoice(futureVoice, false);
      }
    }
    for (const hit of futureRes.hits) {
      this.handleFutureHoloHit(hit);
    }
    if (futureRes.ended) {
      this.endFutureChef(false);
    }

    for (const ev of rainRes.collected) {
      const gained = this.addScore(350 * ev.combo);
      this.registerComboHit();
      this.haptics.ingredientPickup(ev.combo);
      this.audio.playSfx('cook_bell_ding', {
        volume: 0.72,
        rate: Math.min(1.5, 0.98 + ev.combo * 0.08),
        minGapMs: 40,
      });
      this.audio.playSfx('cook_fryer_pop', { volume: 0.54, jitter: 0.1, minGapMs: 60 });
      this.particles.spawnIngredientBurst(ev.x, 0.28, ev.z, ev.color, ev.combo);
      this.triggerGriddleBurstLight(ev.x, ev.z, ev.color, 0xffe033, 1.2);
      this.addShake(0.08, 0.05);

      if (ev.combo >= 3) {
        this.audio.playBanterVoice(ev.combo % 2 === 0 ? 'tali_somos_cracks' : 'charlie_choca_cinco', 2800);
      }
      if (!this.state.serviceModeActive) {
        const speaker = ev.combo % 2 === 0 ? 'TALI' : 'CHARLIE';
        const quote =
          ev.combo >= 3
            ? 'CHARLIE & TALI: "¡LLUVIA DE COMBOS! ¡QUÉ VELOCIDAD, CHEF!"'
            : speaker === 'TALI'
              ? 'TALI: "¡BIEN AHÍ! ¡SEGUÍ ATRAPANDO INGREDIENTES!"'
              : 'CHARLIE: "¡ADENTRO LA OLLA! ¡OTRO INGREDIENTE EXTRA!"';
        this.dmd.showEvent(
          `✨ ¡${ev.name.toUpperCase()}! x${ev.combo}`,
          `+${gained.toLocaleString('es-419')} PTS · LLUVIA DE INGREDIENTES`,
          '#39ff5a',
          2.1,
          ev.combo >= 3 ? 'BOTH' : speaker,
          quote,
          ev.combo >= 3 ? 'highfive' : 'normal',
          'low'
        );
      }
    }

    if (this.lockCaptureRattleTimer > 0) {
      this.lockCaptureRattleTimer = Math.max(0, this.lockCaptureRattleTimer - dt);
      if (Math.random() < dt * 8.5) {
        this.particles.spawnSteamPuff(BALL_LOCK_POS.x + 0.06, 0.62, BALL_LOCK_POS.z - 0.08, 2);
      }
    }
    if (this.lockCameraCueTimer > 0) {
      this.lockCameraCueTimer = Math.max(0, this.lockCameraCueTimer - dt);
    }
    if (this.drainBarrierFlash > 0) {
      this.drainBarrierFlash = Math.max(0, this.drainBarrierFlash - dt * 3.8);
    }

    // Sync state snapshot for HUD & window.game
    const pos = this.physics.ballBody.translation();
    const vel = this.physics.ballBody.linvel();
    this.state.inShooterLane = this.physics.isBallInShooterLane();
    this.state.cartActive = this.physics.cartActive;
    this.state.inRamp = this.physics.activeRamp !== null;
    this.state.inScoop = this.physics.activeScoop !== null;
    this.state.activeBalls = this.physics.getActiveBallCount();
    this.state.lockedBalls = this.physics.lockedBalls;
    this.state.lockEjecting = this.physics.lockEjecting;
    this.state.skilletPhase = this.physics.skilletPhase;
    this.state.skilletActive = this.physics.skilletPhase !== 'hidden';
    this.state.skilletBallsInside = this.physics.getSkilletBallCount();
    this.state.drainBarrierActive = this.physics.drainBarrierActive;
    this.state.drainBarrierTimeLeft = this.physics.drainBarrierTimeLeft;
    this.state.player.x = pos.x;
    this.state.player.y = pos.y;
    this.state.player.z = pos.z;
    this.state.player.vx = vel.x;
    this.state.player.vz = vel.z;

    this.particles.update(dt);
  }

  private syncVisuals(dt: number): void {
    // Update camera (coin intro / 180° flip showcase / front-facing DMD / scoop POV / rail POV / multiball / follow)
    this.updateCamera(dt);

    // Smooth 180° 3D Rotation of the Backbox DMD Panel (0 = normal, PI = Charlie & Tali Modo Servicio!)
    const targetFlip = this.state.dmdFlipped ? Math.PI : 0;
    const flipSpeed = 5.4;
    if (dt <= 0) {
      this.dmdFlipAngle = targetFlip;
    } else {
      const diff = targetFlip - this.dmdFlipAngle;
      if (Math.abs(diff) < 0.005) {
        this.dmdFlipAngle = targetFlip;
      } else {
        this.dmdFlipAngle += diff * (1 - Math.exp(-flipSpeed * dt));
      }
    }
    this.table.dmdPivotGroup.rotation.x = this.dmdFlipAngle;

    // Keep the zoomed-in front-facing High Score Initials DMD 100% unobstructed by upper wireform ramps
    const hideRampsForDmdZoom = this.dmd.activeHighScoreEntry !== null;
    for (let i = 0; i < this.table.rampRailGroups.length; i++) {
      this.table.rampRailGroups[i].visible = !hideRampsForDmdZoom;
    }

    // Sync all 3 Multiball chrome spheres & contact shadows
    for (let i = 0; i < this.physics.balls.length; i++) {
      const b = this.physics.balls[i];
      const mesh = this.table.ballMeshes[i];
      const shadow = this.table.ballShadows[i];
      if (!mesh || !shadow) continue;
      mesh.visible = b.active;
      if (b.active) {
        const p = b.body.translation();
        const q = b.body.rotation();
        mesh.position.set(p.x, p.y, p.z);
        mesh.quaternion.set(q.x, q.y, q.z, q.w);
        shadow.position.set(p.x, 0.012, p.z);
        shadow.visible = p.y > 0.02 && p.y < 0.45;
      } else {
        shadow.visible = false;
      }
    }

    // Active Visual Mode determination: Slot/HighScore > Night Delivery (3X) > Future > TV Menu > Express > Critic Boss > Service > Fever > Rain > Dessert > Normal
    const isSlotView =
      this.dmd.activeSlot !== null ||
      this.dmd.activeChoice !== null ||
      this.dmd.activeHighScoreEntry !== null;
    const isNight = this.state.nightDeliveryActive;
    const isFuture = !isNight && this.state.futureChefActive;
    const isTvMenu = !isNight && !isFuture && this.state.tvMenuActive;
    const isExpress = !isNight && !isFuture && !isTvMenu && this.state.expressOrdersActive;
    const isCritic = !isNight && !isFuture && !isTvMenu && !isExpress && this.state.criticActive;
    const isService = !isNight && !isFuture && !isTvMenu && !isExpress && !isCritic && this.state.serviceModeActive;
    const isFever = !isNight && !isFuture && !isTvMenu && !isExpress && !isCritic && !isService && this.state.feverActive;
    const isRain = !isNight && !isFuture && !isTvMenu && !isExpress && !isCritic && !isService && !isFever && this.state.ingredientRainActive;
    const isDessert = !isNight && !isFuture && !isTvMenu && !isExpress && !isCritic && !isService && !isFever && !isRain && this.state.dessertRampOpen;
    const chaos = isService || isFever || isCritic || isNight || isTvMenu || isExpress || isFuture;
    const modeLerp = dt > 0 ? Math.min(1, dt * 4.5) : 1.0;

    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 9.5);
    const feverWave = 0.5 + 0.5 * Math.sin(this.elapsed * 8.5);
    const feverEntryFlare = this.feverFlashTimer > 0 ? Math.min(1, this.feverFlashTimer / 1.15) : 0;
    const discoBeat = Math.sin(this.elapsed * (isExpress ? 18.0 : 14.0)) > 0;
    const dessertWave = 0.5 + 0.5 * Math.sin(this.elapsed * 5.2);

    // Regulated per-mode color grading
    const targetSat = isSlotView ? 1.02 : isNight ? 1.24 : isFuture ? 1.20 : isTvMenu ? 1.14 : isExpress ? 1.16 : isCritic ? 1.14 : isService ? 1.12 : isFever ? 1.13 : isRain ? 1.11 : isDessert ? 1.08 : 1.08;
    const targetCon = isSlotView ? 1.03 : isNight ? 1.14 : isFuture ? 1.10 : isTvMenu ? 1.06 : isExpress ? 1.07 : isCritic ? 1.06 : isService ? 1.05 : isFever ? 1.05 : isRain ? 1.05 : isDessert ? 1.03 : 1.04;
    const targetBri = isSlotView ? 0.98 : isNight ? 0.86 : isFuture ? 0.94 : isTvMenu ? 1.03 : isExpress ? 1.02 : isCritic ? 1.02 : isService ? 1.03 : isFever ? 1.02 : isRain ? 1.04 : isDessert ? 1.04 : 1.02;
    const targetBloom = isSlotView ? 0.10 : isNight ? 0.34 : isFuture ? 0.28 : isTvMenu ? 0.21 : isExpress ? 0.21 : isCritic ? 0.22 : isService ? 0.18 : isFever ? 0.17 : 0.15;
    const targetExposure = isSlotView ? 0.87 : isNight ? 0.78 : isFuture ? 0.84 : isTvMenu ? 0.88 : isExpress ? 0.88 : isCritic ? 0.88 : isService ? 0.88 : isFever ? 0.88 : 0.90;

    this.colorGradePass.uniforms.uSaturation.value = THREE.MathUtils.lerp(
      this.colorGradePass.uniforms.uSaturation.value as number,
      targetSat,
      modeLerp
    );
    this.colorGradePass.uniforms.uContrast.value = THREE.MathUtils.lerp(
      this.colorGradePass.uniforms.uContrast.value as number,
      targetCon,
      modeLerp
    );
    this.colorGradePass.uniforms.uBrightness.value = THREE.MathUtils.lerp(
      this.colorGradePass.uniforms.uBrightness.value as number,
      targetBri,
      modeLerp
    );
    this.bloomPass.strength = THREE.MathUtils.lerp(this.bloomPass.strength, targetBloom, modeLerp);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(this.renderer.toneMappingExposure, targetExposure, modeLerp);

    // Dramatic room/table ambient light dimming during Delivery Nocturno & cyber-hologram dimming for Charlie del Futuro!
    const targetHemiInt = isNight ? 0.09 : isFuture ? 0.22 : 0.44;
    const targetKeyInt = isNight ? 0.16 : isFuture ? 0.48 : 1.08;
    const targetEnvInt = isNight ? 0.14 : isFuture ? 0.26 : 0.42;
    this.table.hemiLight.intensity = THREE.MathUtils.lerp(this.table.hemiLight.intensity, targetHemiInt, modeLerp);
    this.table.keyLight.intensity = THREE.MathUtils.lerp(this.table.keyLight.intensity, targetKeyInt, modeLerp);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(this.scene.environmentIntensity, targetEnvInt, modeLerp);

    // Make the chrome pinballs glow vividly during Delivery Nocturno or Charlie del Futuro!
    for (let i = 0; i < this.table.ballMats.length; i++) {
      const bm = this.table.ballMats[i];
      if (isNight || isFuture) {
        bm.emissive.lerp(
          this.tmpColorA.setHex(
            isFuture ? (i === 0 ? 0x00f5ff : 0xb44dff) : i === 0 ? 0x00f5ff : i === 1 ? 0xffe033 : 0xff4dff
          ),
          modeLerp
        );
        bm.emissiveIntensity = THREE.MathUtils.lerp(bm.emissiveIntensity, (isFuture ? 1.15 : 1.35) + pulse * 0.35, modeLerp);
      } else {
        const baseHex = i === 0 ? 0x000000 : i === 1 ? 0xff9500 : 0x00d0ff;
        const baseInt = i === 0 ? 0.0 : 0.16;
        bm.emissive.lerp(this.tmpColorA.setHex(baseHex), modeLerp);
        bm.emissiveIntensity = THREE.MathUtils.lerp(bm.emissiveIntensity, baseInt, modeLerp);
      }
    }

    // Mode-specific palette values
    const targetDeckTint = isNight
      ? 0x363058
      : isFuture
        ? 0x72d8ff
        : isTvMenu
          ? 0xfff0f5
          : isExpress
            ? 0xffe6d8
            : isCritic
              ? 0xffe8e0
              : isService
                ? 0xdff4ff
                : isFever
                  ? 0xffeae0
                  : isRain
                    ? 0xe8ffef
                    : isDessert
                      ? 0xffeaf6
                      : 0xffffff;
    const targetGradeTint = isSlotView
      ? 0xffffff
      : isNight
        ? 0xdcd4ff
        : isFuture
          ? 0xdcfaff
          : isTvMenu
            ? 0xfff5fa
            : isExpress
              ? 0xfff2e8
              : isCritic
                ? 0xfff6e8
                : isService
                  ? 0xf0f8ff
                  : isFever
                    ? 0xfff5f0
                    : isRain
                      ? 0xf2fff6
                      : isDessert
                        ? 0xfff5fb
                        : 0xffffff;
    const targetHemiSky = isNight
      ? 0x1b1240
      : isFuture
        ? 0x4de8ff
        : isTvMenu
          ? 0xffd6ec
          : isExpress
            ? 0xffc6a8
            : isCritic
              ? 0xffe0b0
              : isService
                ? 0x9ceeff
                : isFever
                  ? 0xffd2c4
                  : isRain
                    ? 0xc8ffd8
                    : isDessert
                      ? 0xffd4ec
                      : 0xf4ecff;
    const targetKeyCol = isNight
      ? 0x5577cc
      : isFuture
        ? 0xa8f5ff
        : isTvMenu
          ? 0xfff2e0
          : isExpress
            ? 0xffebd6
            : isCritic
              ? 0xfff0d0
              : isService
                ? 0xe4f7ff
                : isFever
                  ? 0xfff0e6
                  : isRain
                    ? 0xeffff4
                    : isDessert
                      ? 0xfff4fa
                      : 0xfff6ec;
    const targetRimBase = isNight
      ? 0xa855ff
      : isFuture
        ? (discoBeat ? 0x00f5ff : 0xb44dff)
        : isTvMenu
          ? (discoBeat ? 0xffe033 : 0xff2e93)
          : isExpress
            ? (discoBeat ? 0xff3b00 : 0xffe033)
            : isCritic
              ? (discoBeat ? 0xffd700 : 0xff1e56)
              : isService
                ? (discoBeat ? 0xff3b9a : 0x38e8ff)
                : isFever
                  ? (feverEntryFlare > 0.2 ? 0xff8c38 : 0xff3b7f)
                  : isRain
                    ? 0x39ff5a
                    : isDessert
                      ? 0x72ffd8
                      : 0x38d8ff;
    const targetSlingHex = isNight
      ? 0x00f5ff
      : isFuture
        ? 0x00f5ff
        : isTvMenu
          ? 0xff2e93
          : isExpress
            ? 0xff5500
            : isCritic
              ? 0xffd700
              : isService
                ? (discoBeat ? 0x00e5ff : 0xff3b9a)
                : isFever
                  ? 0xff3b7f
                  : isRain
                    ? 0x39ff5a
                    : isDessert
                      ? 0xff80cc
                      : 0xff2e88;
    const targetFlipperHex = isNight
      ? 0x00f5ff
      : isFuture
        ? 0x00f5ff
        : isTvMenu
          ? 0xffe033
          : isExpress
            ? 0xff3b00
            : isCritic
              ? 0xffd700
              : isService
                ? 0x38e8ff
                : isFever
                  ? 0xff3b7f
                  : isRain
                    ? 0x39ff5a
                    : isDessert
                      ? 0xff80cc
                      : 0xff2e63;
    const targetLeftRampHex = isNight
      ? 0x00f5ff
      : isFuture
        ? 0x00f5ff
        : isTvMenu
          ? 0xffe033
          : isExpress
            ? 0xff5500
            : isCritic
              ? 0xffd700
              : isService
                ? 0x38e8ff
                : isFever
                  ? 0xff3b7f
                  : isRain
                    ? 0x39ff5a
                    : isDessert
                      ? 0xff77cc
                      : 0x39ff6a;
    const targetRightRampHex = isNight
      ? 0xc055ff
      : isFuture
        ? 0xb44dff
        : isTvMenu
          ? 0xff2e93
          : isExpress
            ? 0xffe033
            : isCritic
              ? 0xff1e56
              : isService
                ? 0xff3b9a
                : isFever
                  ? 0xffe066
                  : isRain
                    ? 0xffe033
                    : isDessert
                      ? 0x72ffd8
                      : 0x38d8ff;

    this.table.deckMat.color.lerp(this.tmpColorA.setHex(targetDeckTint), modeLerp);
    (this.colorGradePass.uniforms.uTint.value as THREE.Color).lerp(this.tmpColorA.setHex(targetGradeTint), modeLerp);
    this.table.hemiLight.color.lerp(this.tmpColorA.setHex(targetHemiSky), modeLerp);
    this.table.keyLight.color.lerp(this.tmpColorA.setHex(targetKeyCol), modeLerp);

    // Determine active objective zone (Critic VIP / TV Secret Menu / Pedidos Express override standard recipe aim guides!)
    const recipe = RECIPES[this.state.recipeIndex % RECIPES.length];
    const criticSeq = CRITIC_VIP_SEQUENCES[this.state.criticDefeatedCount % CRITIC_VIP_SEQUENCES.length];
    const tvRecipe = TV_SECRET_RECIPES[this.state.tvMenuRecipeIndex % TV_SECRET_RECIPES.length];
    const expressIdx = this.state.expressOrdersTargetIndices[this.state.expressOrdersCompleted];
    const activeTarget: TargetZoneId | undefined = this.state.criticActive
      ? criticSeq[this.state.criticStepIndex]?.target
      : this.state.tvMenuActive
        ? tvRecipe.steps[this.state.tvMenuStepIndex]?.target
        : this.state.expressOrdersActive && typeof expressIdx === 'number'
          ? EXPRESS_ORDER_POOL[expressIdx % EXPRESS_ORDER_POOL.length]?.target
          : recipe.steps[this.state.recipeStepIndex]?.target;

    // Flippers + mode-matched neon accent pulse (lower + upper mini-flippers synced!)
    this.table.leftFlipperPivot.rotation.y = this.physics.leftFlipperAngle;
    this.table.rightFlipperPivot.rotation.y = this.physics.rightFlipperAngle;
    this.table.upperLeftFlipperPivot.rotation.y = this.physics.leftFlipperAngle;
    this.table.upperRightFlipperPivot.rotation.y = this.physics.rightFlipperAngle;
    this.hud.setFlipperPressedVisual(
      this.physics.isLeftFlipperActive(),
      this.physics.isRightFlipperActive(),
      this.plungerHeld
    );
    if (this.leftFlipperFlash > 0) this.leftFlipperFlash = Math.max(0, this.leftFlipperFlash - dt * 6.5);
    if (this.rightFlipperFlash > 0) this.rightFlipperFlash = Math.max(0, this.rightFlipperFlash - dt * 6.5);
    if (this.leftLaneFlash > 0) this.leftLaneFlash = Math.max(0, this.leftLaneFlash - dt * 3.4);
    if (this.rightLaneFlash > 0) this.rightLaneFlash = Math.max(0, this.rightLaneFlash - dt * 3.4);

    const nightEmissiveBoost = isNight ? 0.85 : 0;
    const leftGlow = (this.physics.isLeftFlipperActive() ? 1.1 : 0.55) + this.leftFlipperFlash * 1.1 + nightEmissiveBoost;
    const rightGlow = (this.physics.isRightFlipperActive() ? 1.1 : 0.55) + this.rightFlipperFlash * 1.1 + nightEmissiveBoost;
    for (const m of this.table.leftFlipperAccentMats) {
      m.emissive.lerp(this.tmpColorA.setHex(targetFlipperHex), modeLerp);
      m.emissiveIntensity = leftGlow;
    }
    for (const m of this.table.rightFlipperAccentMats) {
      m.emissive.lerp(this.tmpColorA.setHex(targetFlipperHex), modeLerp);
      m.emissiveIntensity = rightGlow;
    }

    // Kitchen Rolling-Pin plunger pullback, spring compression & damped forward launch snap
    const introPlungerBounce =
      this.state.introActive && this.introElapsed >= 6.10
        ? Math.sin(Math.min(1, (this.introElapsed - 6.10) / 0.45) * Math.PI) * 0.22
        : 0;
    const snapNorm = this.plungerSnapTimer / 0.28;
    const snapOffset =
      this.plungerSnapTimer > 0
        ? -Math.sin((1 - snapNorm) * Math.PI * 2.5) * snapNorm * 0.20
        : 0;
    const pullOffset = this.state.plungerPower * 0.56 + introPlungerBounce + snapOffset;
    this.table.plungerMesh.position.z = 4.72 + pullOffset;
    this.table.plungerSpring.scale.z = THREE.MathUtils.clamp(1.0 - (pullOffset / 0.74), 0.22, 1.24);

    // Express upper food cart + bouncing chef hat animation
    this.table.foodCartGroup.visible = this.physics.cartActive;
    if (this.physics.cartActive) {
      this.table.foodCartGroup.position.set(this.physics.cartX, 0.02, CART_TRACK_Z);
      if (this.cartHitBounce > 0) this.cartHitBounce = Math.max(0, this.cartHitBounce - dt * 3.2);
      const hatHop = Math.abs(Math.sin(this.elapsed * 7.5)) * 0.045 + this.cartHitBounce * 0.22;
      this.table.cartChefHat.position.y = 0.42 + hatHop;
      this.table.cartChefHat.rotation.z = Math.sin(this.elapsed * 6.0) * 0.14 + Math.sin(this.cartHitBounce * 18) * 0.35;
      this.table.cartChefHat.rotation.y += (1.2 + this.cartHitBounce * 14.0) * dt;
    }

    // Wild animated kitchen bumper toppers + dynamic mode-shifted bumper dome colors!
    let bIdx = 0;
    const feverBumperPalette = [0xff3b7f, 0xffe066, 0xff5c99];
    const serviceBumperPalette = [0x38e8ff, 0xff3b9a, 0x9b5de5];
    const rainBumperPalette = [0x39ff5a, 0xffe033, 0x38e8ff];
    const dessertBumperPalette = [0xff85c8, 0x72ffd8, 0xffe066];
    const bumpersAreTarget = activeTarget === 'bumpers';
    for (const vis of this.table.bumperVisuals.values()) {
      vis.bouncePhase += dt * (isService ? 12.5 : isFever ? 9.5 : 4.2);
      if (vis.flash > 0) {
        vis.flash = Math.max(0, vis.flash - dt * 5.8);
      }
      if (vis.spinVel > 1.6) {
        vis.spinVel = Math.max(1.6, vis.spinVel - dt * 10.5);
      } else {
        vis.spinVel = 1.6;
      }

      const s = 1.0 + vis.flash * 0.15;
      vis.group.scale.set(s, 1.0 + vis.flash * 0.09, s);

      if (vis.propKind === 'skillet') {
        vis.topper.position.y = 0.44 + vis.flash * 0.18 + Math.sin(vis.bouncePhase * 1.4) * 0.022;
        vis.topper.rotation.z = Math.sin(vis.bouncePhase * 2.2) * (0.09 + vis.flash * 0.38);
        vis.topper.rotation.x = Math.cos(vis.bouncePhase * 1.8) * (0.07 + vis.flash * 0.28);
      } else if (vis.propKind === 'pizza') {
        vis.topper.rotation.y += (vis.spinVel + (isService ? 4.0 : 0)) * dt;
        vis.topper.rotation.x = 0.14 + Math.sin(vis.bouncePhase) * 0.07;
        vis.topper.position.y = 0.44 + vis.flash * 0.16;
      } else {
        const squash = 1.0 + Math.sin(vis.flash * Math.PI * 2) * 0.28;
        vis.topper.scale.set(1.0 + vis.flash * 0.14, squash, 1.0 + vis.flash * 0.14);
        vis.topper.position.y = 0.44 + vis.flash * 0.14 + Math.abs(Math.sin(vis.bouncePhase)) * 0.03;
        vis.topper.rotation.y += (0.8 + vis.flash * 5.0 + (isService ? 2.5 : 0)) * dt;
      }

      const modeColHex = isService
        ? serviceBumperPalette[(bIdx + (discoBeat ? 1 : 0)) % 3]
        : isFever
          ? feverBumperPalette[bIdx % 3]
          : isRain
            ? rainBumperPalette[bIdx % 3]
            : isDessert
              ? dessertBumperPalette[bIdx % 3]
              : null;
      const modePulse = chaos ? 0.28 + Math.sin(this.elapsed * 12 + bIdx) * 0.2 : isDessert || isRain ? 0.18 + dessertWave * 0.15 : 0;
      const targetBoost = bumpersAreTarget ? 0.45 + pulse * 0.55 : 0;
      for (const m of vis.domeMats) {
        if (modeColHex !== null) {
          this.tmpColorA.setHex(modeColHex);
          m.color.lerp(this.tmpColorA, modeLerp);
          m.emissive.lerp(this.tmpColorA, modeLerp);
        } else {
          m.color.lerp(vis.baseColor, modeLerp);
          m.emissive.lerp(vis.baseEmissive, modeLerp);
        }
        m.emissiveIntensity = 0.68 + vis.flash * 1.35 + modePulse + targetBoost;
      }
      bIdx++;
    }

    // Slingshots flash, mode color shift & recoil
    for (const vis of this.table.slingVisuals.values()) {
      if (vis.flash > 0) vis.flash = Math.max(0, vis.flash - dt * 6.5);
      this.tmpColorA.setHex(targetSlingHex);
      vis.mat.color.lerp(this.tmpColorA, modeLerp);
      vis.mat.emissive.lerp(this.tmpColorA, modeLerp);
      vis.mat.emissiveIntensity = 0.54 + vis.flash * 1.3;
      vis.mesh.position.y = 0.02 + vis.flash * 0.045;
    }

    // Varied standup targets with damped spring wobble & bright beacon pulse when active recipe target!
    for (const tDef of STANDUP_TARGETS) {
      const vis = this.table.targetVisuals.get(tDef.id);
      if (!vis) continue;
      if (vis.flash > 0) vis.flash = Math.max(0, vis.flash - dt * 5.5);
      if (vis.wobble > 0) vis.wobble = Math.max(0, vis.wobble - dt * 2.6);
      const isTargetZone = tDef.zone === activeTarget;
      vis.mat.emissiveIntensity = (isTargetZone ? 1.15 + pulse * 0.85 : 0.45) + vis.flash * 1.35;
      const sway = Math.sin(this.elapsed * 22) * vis.wobble * 0.45;
      vis.propGroup.rotation.z = sway;
      vis.propGroup.rotation.y += (1.2 + vis.wobble * 8.5 + (isTargetZone ? 2.4 : 0) + (chaos ? 1.8 : 0)) * dt;
      vis.propGroup.position.y =
        0.18 + Math.abs(Math.sin(this.elapsed * (isTargetZone ? 9.5 : chaos ? 8.0 : 3.5))) * (isTargetZone ? 0.065 : 0.028) + vis.wobble * 0.14;
    }

    // Illuminated Scoop Holes spinning vortexes + extra beacon glow when 1 shot away from Modo Servicio Multiball!
    const serviceAlmostReady = !isService && this.state.serviceProgress >= SERVICE_TARGET_HITS - 1;
    for (const sc of this.table.scoopVisuals.values()) {
      if (sc.flash > 0) sc.flash = Math.max(0, sc.flash - dt * 3.8);
      const vSpeed = (this.state.inScoop ? 12.0 : serviceAlmostReady ? 8.5 : chaos ? 6.5 : 2.8) + sc.flash * 9.0;
      sc.vortexRing.rotation.z += vSpeed * dt;
      sc.outerRingMat.emissiveIntensity =
        (serviceAlmostReady ? 1.45 + pulse * 0.85 : 0.88 + Math.sin(this.elapsed * 7.0) * 0.2) + sc.flash * 1.25;
      sc.vortexMat.emissiveIntensity = (serviceAlmostReady ? 1.55 + pulse * 0.7 : 1.0) + sc.flash * 1.4;
    }
    this.table.scoopTunnelMat.emissiveIntensity = this.state.inScoop
      ? 1.65 + Math.sin(this.elapsed * 24) * 0.45
      : isService || serviceAlmostReady
        ? 1.15 + Math.sin(this.elapsed * 14) * 0.35
        : 0.34 + Math.sin(this.elapsed * 3.5) * 0.12;

    // 3 Service Mode Progress Indicator Lamps on playfield (cascade sequentially during startup intro!)
    const introLightShow = this.state.introActive && this.introElapsed >= 1.15;
    for (let i = 0; i < this.table.serviceLampMats.length; i++) {
      const introLit = introLightShow && this.introElapsed >= 1.48 + i * 0.14;
      const lit = isService || introLit || i < this.state.serviceProgress;
      const strobe =
        isService || introLit ? (Math.sin(this.elapsed * 18 + i * 2) > 0 ? 1.85 : 0.75) : 1.3;
      this.table.serviceLampMats[i].emissiveIntensity = lit ? strobe : 0.20;
      this.table.serviceLampMats[i].emissive.setHex(isService || introLit ? 0x38e8ff : 0xffe033);
    }

    // Rattling Sizzling Kitchen Pots & Bouncing Neon Signs!
    for (const pot of this.table.sizzlePots) {
      pot.phase += dt * (chaos ? 15.0 : 7.5);
      if (pot.rattle > 0) pot.rattle = Math.max(0, pot.rattle - dt * 2.2);
      const amp = (chaos ? 0.04 : 0.016) + pot.rattle * 0.055;
      pot.lid.position.y = 0.27 + Math.abs(Math.sin(pot.phase)) * amp;
      pot.lid.rotation.z = Math.sin(pot.phase * 1.4) * (0.14 + pot.rattle * 0.35);
      pot.lid.rotation.x = Math.cos(pot.phase * 1.1) * (0.10 + pot.rattle * 0.25);
    }
    for (let i = 0; i < this.table.bouncingSigns.length; i++) {
      const sg = this.table.bouncingSigns[i];
      const beat = Math.abs(Math.sin(this.elapsed * (chaos ? 10.5 : 4.6) + i * Math.PI * 0.5));
      sg.position.y = 0.48 + beat * (chaos ? 0.14 : 0.07);
      sg.rotation.y += (chaos ? 4.8 : 1.8) * dt;
      const sc = 1.0 + beat * (chaos ? 0.22 : 0.10);
      sg.scale.setScalar(sc);
    }

    // Animated Lower Playfield Life: chasing neon inlane/side-lane bulbs + intro wave + lane pass flashes!
    const bulbRate = introLightShow ? 18 : isService ? 20 : isFever ? 14 : 7;
    const bulbPhase = Math.floor(this.elapsed * bulbRate);
    for (let i = 0; i < this.table.chaserBulbs.length; i++) {
      const isLeftBulb = i < 5;
      const laneBoost = isLeftBulb ? this.leftLaneFlash : this.rightLaneFlash;
      const introBulbOn = introLightShow && (i % 5) <= Math.floor((this.introElapsed - 1.15) * 9);
      const lit = (i % 5) === (bulbPhase % 5) || chaos || introBulbOn || laneBoost > 0.15;
      const bulbHex = isService
        ? (i % 2 === 0 ? 0x38e8ff : 0xff3b9a)
        : isFever
          ? (i % 2 === 0 ? 0xff3b7f : 0xffe066)
          : isRain
            ? (i % 2 === 0 ? 0x39ff5a : 0xffe033)
            : isDessert
              ? (i % 2 === 0 ? 0xff85c8 : 0x72ffd8)
              : (i % 3 === 0 ? 0xff2a85 : i % 3 === 1 ? 0xffd000 : 0x38e8ff);
      this.table.chaserBulbs[i].color.setHex(bulbHex);
      this.table.chaserBulbs[i].emissive.setHex(bulbHex);
      this.table.chaserBulbs[i].emissiveIntensity = (lit ? (introLightShow ? 1.75 : 1.25) : 0.26) + laneBoost * 1.35;
    }

    // === 3D AIMING & TARGET GUIDANCE: 3-CHEVRON RUNWAY CHASE + FLOATING TARGET BEACON ===
    const chevronWaveIdx = Math.floor(this.elapsed * (introLightShow ? 14.0 : 7.5)) % 3;
    for (const [zone, mats] of this.table.insertChevronGroups.entries()) {
      const isTarget = (zone === activeTarget && this.state.screen === 'playing') || introLightShow;
      for (let i = 0; i < mats.length; i++) {
        if (isTarget) {
          const isLead = i === chevronWaveIdx;
          mats[i].emissiveIntensity = isLead ? 2.25 : 0.95 + pulse * 0.45;
          mats[i].opacity = isLead ? 1.0 : 0.82;
        } else {
          mats[i].emissiveIntensity = 0.14;
          mats[i].opacity = 0.35;
        }
      }
    }

    // Position and animate the 3D Active Target Halo & Floating Downward Pointer!
    if (activeTarget && this.state.screen === 'playing' && !isSlotView) {
      const anchor = TARGET_BEACONS[activeTarget];
      const beaconColor = isCritic ? (discoBeat ? 0xffd700 : 0xff1e56) : anchor.color;
      this.table.targetBeaconGroup.visible = true;
      this.table.targetBeaconGroup.position.set(anchor.x, 0.02, anchor.z);
      const ringScale = (anchor.radius / 0.62) * (0.96 + pulse * 0.10);
      this.table.targetBeaconRing.scale.set(ringScale, ringScale, 1);
      this.table.targetBeaconRingMat.color.setHex(beaconColor);
      this.table.targetBeaconRingMat.emissive.setHex(beaconColor);
      this.table.targetBeaconRingMat.emissiveIntensity = 1.35 + pulse * 0.95 + nightEmissiveBoost;

      this.table.targetBeaconArrow.position.y = 0.82 + Math.sin(this.elapsed * 8.5) * 0.16;
      this.table.targetBeaconArrow.rotation.y += dt * 3.2;
      this.table.targetBeaconArrowMat.emissive.setHex(beaconColor);
      this.table.targetBeaconArrowMat.emissiveIntensity = 1.65 + pulse * 0.85 + nightEmissiveBoost;
    } else {
      this.table.targetBeaconGroup.visible = false;
    }

    // 3D Pulsing Skill Shot Beacon on the active top rollover lane right after plunger launch!
    const showSkillBeacon = this.state.skillShotActive && this.state.screen === 'playing' && !isSlotView;
    this.table.skillShotBeaconGroup.visible = showSkillBeacon;
    if (showSkillBeacon) {
      const lane = TOP_ROLLOVERS[this.state.skillShotLaneIndex] ?? TOP_ROLLOVERS[1];
      this.table.skillShotBeaconGroup.position.set(lane.x, 0.02, lane.z);
      const sPulse = 0.9 + Math.sin(this.elapsed * 16) * 0.16;
      this.table.skillShotBeaconGroup.scale.set(sPulse, 1, sPulse);
      this.table.skillShotBeaconGroup.rotation.y += dt * 5.2;
      this.table.skillShotRingMat.emissive.setHex(discoBeat ? 0xffe033 : 0x00f5ff);
      this.table.skillShotRingMat.emissiveIntensity = 1.85 + pulse * 1.1;
      this.table.skillShotPillarMat.opacity = 0.28 + pulse * 0.28;
      this.table.skillShotPillarMat.emissiveIntensity = 1.6 + pulse * 0.9;
    }

    // Secondary Dessert Ramp Open 3D Beacon
    const showDessertBeacon = this.state.dessertRampOpen && this.state.screen === 'playing' && !isSlotView;
    this.table.dessertBeaconGroup.visible = showDessertBeacon;
    if (showDessertBeacon) {
      const dPulse = 0.92 + pulse * 0.14;
      this.table.dessertBeaconGroup.scale.set(dPulse, 1, dPulse);
      this.table.dessertBeaconGroup.rotation.y += dt * 2.6;
      this.table.dessertBeaconMat.emissiveIntensity = 1.45 + pulse * 0.85;
    }

    // Secret Dessert Ramp, Ramp Gate Arches, Ribbons & Sequential Chasing Neon Ramp Hoops!
    if (this.state.dessertRampOpen) {
      this.table.dessertGateMat.emissive.setHex(0xff80cc);
      this.table.dessertGateMat.emissiveIntensity = 1.2 + pulse * 0.85;
      this.table.dessertRailMat.emissive.setHex(0x72ffd8);
      this.table.dessertRailMat.emissiveIntensity = 1.0 + pulse * 0.65;
    } else {
      this.table.dessertGateMat.emissiveIntensity = 0.16;
      this.table.dessertRailMat.emissiveIntensity = 0.16;
    }
    if (this.rampFlashPulse > 0) this.rampFlashPulse = Math.max(0, this.rampFlashPulse - dt * 2.8);
    const hoopPhase = this.elapsed * (this.state.inRamp ? 14 + this.rampFlashSpeed * 10 : chaos ? 11 : 6);
    const rampBoost = (this.state.inRamp ? 0.65 : 0.0) + this.rampFlashPulse * (0.65 + this.rampFlashSpeed * 0.95) + nightEmissiveBoost;
    const flashBlend = Math.min(0.85, this.rampFlashPulse * this.rampFlashSpeed * 0.65);
    const leftRampTargetBoost = activeTarget === 'left_ramp' ? 0.55 + pulse * 0.55 : 0;
    const rightRampTargetBoost = activeTarget === 'right_ramp' ? 0.55 + pulse * 0.55 : 0;
    for (let i = 0; i < this.table.leftRampHoopMats.length; i++) {
      const wave = 0.5 + 0.5 * Math.sin(hoopPhase - i * 0.95);
      this.tmpColorA.setHex(targetLeftRampHex).lerp(this.tmpColorB.setHex(0xfff5cc), flashBlend);
      this.table.leftRampHoopMats[i].color.copy(this.tmpColorA);
      this.table.leftRampHoopMats[i].emissive.copy(this.tmpColorA);
      this.table.leftRampHoopMats[i].emissiveIntensity = 0.42 + wave * 0.85 + rampBoost + leftRampTargetBoost * 0.5;
    }
    const crazyHoopPalette = [0xff2e93, 0x00f5ff, 0xffe033, 0x39ff5a, 0xff7b00];
    for (let i = 0; i < this.table.rightRampHoopMats.length; i++) {
      const wave = 0.5 + 0.5 * Math.sin(hoopPhase * 1.25 - i * 0.72);
      const baseHex = crazyHoopPalette[(i + Math.floor(this.elapsed * (this.state.inRamp ? 6 : 2))) % crazyHoopPalette.length];
      this.tmpColorA.setHex(baseHex).lerp(this.tmpColorB.setHex(0xffffff), flashBlend * 0.55);
      this.table.rightRampHoopMats[i].color.copy(this.tmpColorA);
      this.table.rightRampHoopMats[i].emissive.copy(this.tmpColorA);
      this.table.rightRampHoopMats[i].emissiveIntensity = 0.65 + wave * 1.15 + rampBoost + rightRampTargetBoost * 0.55;
    }
    if (this.table.crazyRampSpiralMat) {
      const spiralHex = crazyHoopPalette[Math.floor(this.elapsed * 3.5) % crazyHoopPalette.length];
      this.table.crazyRampSpiralMat.color.lerp(this.tmpColorA.setHex(spiralHex), dt > 0 ? Math.min(1, dt * 6) : 1);
      this.table.crazyRampSpiralMat.emissive.copy(this.table.crazyRampSpiralMat.color);
      this.table.crazyRampSpiralMat.emissiveIntensity = 1.05 + pulse * 0.65 + rampBoost * 0.8;
    }
    if (this.table.crazyRampSignMat) {
      this.table.crazyRampSignMat.emissiveIntensity = 0.78 + pulse * 0.32 + rampBoost * 0.4;
    }
    for (let i = 0; i < this.table.crazyRampSpinners.length; i++) {
      const sp = this.table.crazyRampSpinners[i];
      sp.rotation.y += (this.state.inRamp ? 9.5 : 3.2) * dt;
      sp.position.y += Math.sin(this.elapsed * 7 + i * 2) * 0.0008;
    }
    for (let i = 0; i < this.table.crazyRampPennants.length; i++) {
      this.table.crazyRampPennants[i].rotation.x = Math.sin(this.elapsed * 8.5 + i * 0.9) * 0.24;
    }
    if (this.table.rampGateArchMats[0]) {
      this.tmpColorA.setHex(targetLeftRampHex).lerp(this.tmpColorB.setHex(0xfff5cc), flashBlend);
      this.table.rampGateArchMats[0].color.copy(this.tmpColorA);
      this.table.rampGateArchMats[0].emissive.copy(this.tmpColorA);
      this.table.rampGateArchMats[0].emissiveIntensity = 0.85 + rampBoost * 0.9 + leftRampTargetBoost;
    }
    if (this.table.rampGateArchMats[1]) {
      this.tmpColorA.setHex(targetRightRampHex).lerp(this.tmpColorB.setHex(0xfff5cc), flashBlend);
      this.table.rampGateArchMats[1].color.copy(this.tmpColorA);
      this.table.rampGateArchMats[1].emissive.copy(this.tmpColorA);
      this.table.rampGateArchMats[1].emissiveIntensity = 0.85 + rampBoost * 0.9 + rightRampTargetBoost;
    }
    if (this.table.rampRibbonMats[0]) {
      this.table.rampRibbonMats[0].color.setHex(targetLeftRampHex);
    }
    if (this.table.rampRibbonMats[1]) {
      this.table.rampRibbonMats[1].color.setHex(targetRightRampHex);
    }

    // === OLLA A PRESIÓN (BALL LOCK) VISUALS ===
    const bl = this.table.ballLockVisual;
    const lockedCount = this.physics.lockedBalls;
    const lockFull = this.physics.lockEjecting;
    const introPotActive = this.state.introActive && this.introPotPreview > 0.05;
    const lockStatusKey = `${lockedCount}:${lockFull ? 1 : 0}`;
    if (bl.lastStatusKey !== lockStatusKey) {
      bl.lastStatusKey = lockStatusKey;
      drawBallLockStatusPlaque(bl.statusCtx, lockedCount, lockFull);
      bl.statusTex.needsUpdate = true;
    }
    bl.statusMat.emissiveIntensity =
      lockFull || introPotActive ? 1.55 + pulse * 0.45 : lockedCount > 0 ? 1.15 + pulse * 0.25 : 0.72;
    bl.storedBallsGroup.rotation.y += (lockFull ? 14.0 : introPotActive ? 9.0 : 2.2 + lockedCount * 1.4) * dt;
    for (let i = 0; i < bl.storedBallMeshes.length; i++) {
      bl.storedBallMeshes[i].visible = i < lockedCount || lockFull;
    }
    for (let i = 0; i < bl.ledMats.length; i++) {
      const introLedLit = introPotActive && i <= Math.floor(((this.introElapsed - 2.35) / 0.35) % 3);
      const lit = lockFull || introLedLit || i < lockedCount;
      const ledHex = lockFull ? (discoBeat ? 0xff2244 : 0xffe033) : lit ? 0x39ff5a : 0xff6b00;
      bl.ledMats[i].color.setHex(ledHex);
      bl.ledMats[i].emissive.setHex(ledHex);
      bl.ledMats[i].emissiveIntensity = lockFull ? 2.2 : lit ? 1.65 + pulse * 0.45 : 0.2;
    }
    const lockRattling = lockFull || this.lockCaptureRattleTimer > 0 || introPotActive;
    bl.ringMat.emissive.setHex(
      lockFull ? 0xff2244 : introPotActive ? 0x00f5d4 : this.lockCaptureRattleTimer > 0 ? 0x39ff5a : lockedCount === 2 ? 0xffe033 : 0xff6b00
    );
    bl.ringMat.emissiveIntensity =
      (lockFull ? 2.2 : introPotActive ? 2.0 + pulse * 0.5 : this.lockCaptureRattleTimer > 0 ? 1.95 : lockedCount === 2 ? 1.55 + pulse * 0.75 : 0.95 + pulse * 0.35) +
      nightEmissiveBoost;
    bl.bandMat.emissiveIntensity = lockRattling ? 2.0 : 0.7 + lockedCount * 0.35;
    if (lockFull) {
      bl.potBodyGroup.position.set(
        0.06 + (Math.random() - 0.5) * 0.09,
        0.02 + Math.abs(Math.sin(this.elapsed * 42)) * 0.08,
        -0.08 + (Math.random() - 0.5) * 0.09
      );
      bl.valveMesh.position.y = 0.64 + Math.abs(Math.sin(this.elapsed * 55)) * 0.12;
      bl.valveMesh.rotation.z = Math.sin(this.elapsed * 48) * 0.45;
    } else if (this.lockCaptureRattleTimer > 0 || introPotActive) {
      const rAmp = introPotActive ? 0.75 * this.introPotPreview : Math.min(1, this.lockCaptureRattleTimer / 0.75);
      bl.potBodyGroup.position.set(
        0.06 + Math.sin(this.elapsed * 52) * 0.045 * rAmp,
        0.02 + Math.abs(Math.sin(this.elapsed * 34)) * 0.055 * rAmp,
        -0.08 + Math.cos(this.elapsed * 47) * 0.045 * rAmp
      );
      bl.valveMesh.position.y = 0.64 + Math.abs(Math.sin(this.elapsed * 44)) * 0.09 * rAmp;
      bl.valveMesh.rotation.z = Math.sin(this.elapsed * 38) * 0.32 * rAmp;
    } else {
      const idleRattle = lockedCount > 0 ? Math.abs(Math.sin(this.elapsed * (8 + lockedCount * 5))) * 0.025 * lockedCount : 0;
      bl.potBodyGroup.position.set(0.06, 0.02, -0.08);
      bl.valveMesh.position.y = 0.64 + idleRattle;
      bl.valveMesh.rotation.z = Math.sin(this.elapsed * 12) * idleRattle * 3.5;
    }

    // === SARTÉN POP (RETRACTABLE CENTER FRYING PAN) VISUALS ===
    const sk = this.table.skilletVisual;
    const skH = Math.max(this.physics.skilletHeightNorm, this.introSkilletPreview);
    const skPhase = this.physics.skilletPhase;
    const skIntroHot = this.state.introActive && this.introSkilletPreview > 0.35;
    const skVisible = skH > 0.01;
    sk.panGroup.visible = skVisible;
    if (skVisible) {
      const easeH = 1 - Math.pow(1 - skH, 3);
      let panY = THREE.MathUtils.lerp(-0.85, 0.03, easeH);
      let panTiltX = 0;
      if (skPhase === 'cooking' || skIntroHot) {
        panY += Math.sin(this.elapsed * 24) * 0.018;
        panTiltX = Math.sin(this.elapsed * 16) * 0.06;
      } else if (skPhase === 'ejecting') {
        // Dramatic upward chef-toss flip!
        const ejectProg = 1 - Math.max(0, Math.min(1, this.physics.skilletTimer / 0.38));
        const tossArc = Math.sin(ejectProg * Math.PI);
        panY += tossArc * 0.22;
        panTiltX = -tossArc * 0.42;
      }
      sk.panGroup.position.y = panY;
      sk.panGroup.rotation.x = panTiltX;
    }
    const skHot = skPhase === 'cooking' || skPhase === 'ejecting' || skIntroHot;
    sk.gasFlameGroup.visible = skVisible;
    if (skVisible) {
      const flamePulse = 0.88 + 0.22 * Math.sin(this.elapsed * (skHot ? 34 : 14));
      const flameScale = (skHot ? 1.16 : 0.84) * flamePulse;
      sk.gasFlameGroup.scale.set(flameScale, skHot ? 1.25 * flamePulse : 0.72, flameScale);
      sk.gasFlameGroup.rotation.y += dt * (skHot ? 4.2 : 1.4);
      sk.gasFlameMat.color.setHex(skPhase === 'ejecting' ? 0x72f2ff : skHot ? 0x18c4ff : 0x0088ff);
      sk.gasFlameMat.opacity = skHot ? 0.92 : 0.45 + pulse * 0.2;
    }
    sk.hatchMat.emissive.setHex(skHot ? 0x18c4ff : skVisible ? 0x00a8ff : 0xff5500);
    sk.hatchMat.emissiveIntensity = skHot ? 2.1 + pulse * 0.65 : skVisible ? 1.25 + pulse * 0.4 : 0.16;
    sk.oilMat.emissive.setHex(skHot ? 0xff4500 : 0xff8800);
    sk.oilMat.emissiveIntensity = skHot ? 1.75 + Math.sin(this.elapsed * 26) * 0.45 : 0.78 + pulse * 0.28;
    sk.rimMat.emissiveIntensity = skHot ? 1.65 : 0.85 + pulse * 0.3;

    // === VALLA PROTECTORA ÉPICA (TEMPORARY MULTIBALL DRAIN BARRIER) VISUALS ===
    const db = this.table.drainBarrierVisual;
    const dbH = this.physics.drainBarrierHeightNorm;
    const dbVisible = dbH > 0.01;
    db.barrierGroup.visible = dbVisible;
    if (dbVisible) {
      const easeDb = 1 - Math.pow(1 - dbH, 3);
      db.barrierGroup.position.y = THREE.MathUtils.lerp(-0.55, 0.02, easeDb);
      const expiringSoon = this.physics.drainBarrierActive && this.physics.drainBarrierTimeLeft < 3.0;
      const warnBlink = expiringSoon ? (Math.sin(this.elapsed * 24) > 0 ? 1.0 : 0.22) : 1.0;
      const flashBoost = this.drainBarrierFlash * 1.6;
      const beamHex = this.drainBarrierFlash > 0.2 ? 0xffe033 : expiringSoon ? 0xff5500 : 0x00f5ff;
      db.beamMat.color.setHex(beamHex);
      db.beamMat.emissive.setHex(beamHex);
      db.beamMat.emissiveIntensity = (1.45 + pulse * 0.45) * warnBlink + flashBoost;
      db.shieldMat.emissive.setHex(beamHex);
      db.shieldMat.opacity = Math.min(0.85, (0.44 + pulse * 0.16) * warnBlink + this.drainBarrierFlash * 0.35);
      for (const cm of db.capMats) {
        cm.emissive.setHex(expiringSoon ? 0xff2244 : 0xffe033);
        cm.emissiveIntensity = (1.4 + pulse * 0.5) * warnBlink + flashBoost;
      }
    }
    db.slotMat.emissiveIntensity = dbVisible ? 1.7 + pulse * 0.4 : 0.14;

    // Dynamic colored arcade flasher PointLights, pulsing warm griddle light & subtle colored rim bursts!
    if (this.upperFlasherPulse > 0) this.upperFlasherPulse = Math.max(0, this.upperFlasherPulse - dt * 4.5);
    if (this.lowerFlasherPulse > 0) this.lowerFlasherPulse = Math.max(0, this.lowerFlasherPulse - dt * 4.8);
    if (this.griddleHeatPulse > 0) this.griddleHeatPulse = Math.max(0, this.griddleHeatPulse - dt * 2.8);
    if (this.griddleFlashTimer > 0) this.griddleFlashTimer = Math.max(0, this.griddleFlashTimer - dt);
    if (this.rimBurstPulse > 0) this.rimBurstPulse = Math.max(0, this.rimBurstPulse - dt * 3.8);

    // Smoothly return griddle PointLight center back toward center griddle (-0.26, -1.40)
    const lightReturnAlpha = dt > 0 ? 1 - Math.exp(-5.0 * dt) : 1;
    this.griddleLightX = THREE.MathUtils.lerp(this.griddleLightX, -0.26, lightReturnAlpha);
    this.griddleLightZ = THREE.MathUtils.lerp(this.griddleLightZ, -1.40, lightReturnAlpha);
    this.table.bumperGlowLight.position.set(this.griddleLightX, 1.95, this.griddleLightZ);

    const powerFactor = this.state.introActive && this.introElapsed < 1.10 ? 0.22 : 1.0;
    const sizzleFlicker =
      this.griddleFlashTimer > 0
        ? 0.80 + 0.22 * Math.sin(this.elapsed * 26.0)
        : 0.95 + 0.05 * Math.sin(this.elapsed * 6.5);

    if (isNight) {
      // Modo Delivery Nocturno (3X): Deep neon violet & electric cyan spotlight glow over dark table
      this.tmpColorA.setHex(0xa855ff).lerp(this.tmpColorB.setHex(0x00f5ff), dessertWave);
      this.table.bumperGlowLight.color.lerp(this.tmpColorA, 0.25);
      this.table.bumperGlowLight.intensity = (1.55 + this.upperFlasherPulse * 1.1) * powerFactor;
    } else if (isFuture) {
      // Charlie del Futuro: Cyber cyan & electric violet holographic glow
      this.tmpColorA.setHex(0x00f5ff).lerp(this.tmpColorB.setHex(0xb44dff), dessertWave);
      this.table.bumperGlowLight.color.lerp(this.tmpColorA, 0.28);
      this.table.bumperGlowLight.intensity = (1.65 + this.upperFlasherPulse * 1.15) * powerFactor;
    } else if (isTvMenu) {
      // Menú Secreto de la Tele: TV Studio golden spotlight & hot magenta flash
      this.table.bumperGlowLight.color.setHex(discoBeat ? 0xffe033 : 0xff2e93);
      this.table.bumperGlowLight.intensity = (1.6 + this.upperFlasherPulse * 1.1) * powerFactor;
    } else if (isExpress) {
      // Pedidos Express: Frantic crimson & amber kitchen-closing strobe
      this.table.bumperGlowLight.color.setHex(discoBeat ? 0xff3b00 : 0xffe033);
      this.table.bumperGlowLight.intensity = (1.7 + this.upperFlasherPulse * 1.15) * powerFactor;
    } else if (isCritic) {
      // Jefe Final "El Crítico de la Guía": Royal gold & tense crimson strobe
      this.table.bumperGlowLight.color.setHex(discoBeat ? 0xffd700 : 0xff1e56);
      this.table.bumperGlowLight.intensity = (1.65 + this.upperFlasherPulse * 1.15) * powerFactor;
    } else if (isService) {
      // Modo Servicio (Multiball): Electric cyan & neon magenta disco-kitchen strobe
      this.table.bumperGlowLight.color.setHex(discoBeat ? 0x38e8ff : 0xff3b9a);
      this.table.bumperGlowLight.intensity =
        (1.65 + this.upperFlasherPulse * 1.1 + this.griddleHeatPulse * 0.7 * sizzleFlicker + (discoBeat ? 0.35 : 0.1)) *
        powerFactor;
    } else if (isFever) {
      // Modo Fiebre (2X): Brief amber entry flare -> settles cleanly into vibrant crimson-rose & warm gold
      const feverBaseHex = feverEntryFlare > 0.25 ? 0xff8c38 : 0xff3b7f;
      this.tmpColorA.setHex(feverBaseHex).lerp(this.tmpColorB.setHex(0xffe066), feverWave * 0.75);
      this.table.bumperGlowLight.color.lerp(this.tmpColorA, 0.22);
      this.table.bumperGlowLight.intensity =
        (1.55 + this.upperFlasherPulse * 1.1 + this.griddleHeatPulse * 0.75 * sizzleFlicker + feverWave * 0.35) *
        powerFactor;
    } else if (isRain) {
      // Lluvia de Ingredientes: Fresh emerald & gold glow
      this.tmpColorA.setHex(0x39ff5a).lerp(this.tmpColorB.setHex(0xffe066), dessertWave);
      this.table.bumperGlowLight.color.lerp(this.tmpColorA, 0.22);
      this.table.bumperGlowLight.intensity = (1.45 + this.upperFlasherPulse * 1.0) * powerFactor;
    } else if (isDessert) {
      // Rampa de Postres / Bonus: Sweet pastel pink/mint/gold glow
      this.tmpColorA.setHex(0xff77cc).lerp(this.tmpColorB.setHex(0x72ffd8), dessertWave);
      this.table.bumperGlowLight.color.lerp(this.tmpColorA, 0.22);
      this.table.bumperGlowLight.intensity =
        (1.4 + this.upperFlasherPulse * 1.0 + dessertWave * 0.28) * powerFactor;
    } else {
      // Normal mode: balanced neutral-warm arcade lighting (zero lingering orange!)
      const targetUpper = this.griddleHeatPulse > 0.35 ? this.griddleWarmColor : this.tmpColorB.setHex(0xfff0d8);
      this.table.bumperGlowLight.color.lerp(targetUpper, 0.18);
      this.table.bumperGlowLight.intensity =
        (1.2 + this.upperFlasherPulse * 1.05 + this.griddleHeatPulse * 0.8 * sizzleFlicker) * powerFactor;
    }

    // Update radial center griddle heat-glow decal shader uniforms (restrained to avoid orange mud!)
    const baseGriddleHeat = isNight ? 0.24 : isCritic ? 0.22 : isService ? 0.20 : isFever ? 0.16 : isRain ? 0.14 : isDessert ? 0.12 : 0.06;
    const dynamicGriddleHeat = baseGriddleHeat + this.griddleHeatPulse * 0.12 * sizzleFlicker;
    this.table.griddleGlowMat.uniforms.uHeat.value = Math.min(0.28, dynamicGriddleHeat) * powerFactor;
    this.table.griddleGlowMat.uniforms.uTime.value = this.elapsed;
    const griddleTargetHex = isNight ? 0xa855ff : isCritic ? 0xffd700 : isService ? 0x38e8ff : isFever ? 0xff3b7f : isRain ? 0x39ff5a : isDessert ? 0xff80cc : 0xffb866;
    (this.table.griddleGlowMat.uniforms.uColor.value as THREE.Color).lerp(
      this.tmpColorA.setHex(griddleTargetHex),
      0.22
    );

    // Subtle colored rim DirectionalLight bursts on mode shifts, banter & center bumper hits
    const rimLerp = Math.min(1, this.rimBurstPulse * 0.5);
    this.tmpColorA.setHex(targetRimBase);
    this.table.rimLight.color.copy(this.tmpColorA).lerp(this.rimBurstColor, rimLerp);
    this.table.rimLight.intensity = ((isNight ? 0.58 : 0.44) + this.rimBurstPulse * 0.26) * powerFactor;

    if (this.state.introActive && this.introElapsed < 1.22) {
      // Balanced warm key light on the coin door & realistic sculpted 3D hand (no highlight clipping)
      this.table.lowerGlowLight.position.set(0.55, 0.05, 7.15);
      this.table.lowerGlowLight.color.setHex(0xffd6a5);
      this.table.lowerGlowLight.intensity = 2.6;
    } else if (isNight) {
      this.table.lowerGlowLight.position.set(-0.28, 2.1, 2.75);
      this.table.lowerGlowLight.color.setHex(0x00f5ff);
      this.table.lowerGlowLight.intensity = (1.25 + this.lowerFlasherPulse * 1.1) * powerFactor;
    } else if (isCritic) {
      this.table.lowerGlowLight.position.set(-0.28, 2.1, 2.75);
      this.table.lowerGlowLight.color.setHex(discoBeat ? 0xff1e56 : 0xffd700);
      this.table.lowerGlowLight.intensity = (1.35 + this.lowerFlasherPulse * 1.0) * powerFactor;
    } else if (isService) {
      this.table.lowerGlowLight.position.set(-0.28, 2.1, 2.75);
      this.table.lowerGlowLight.color.setHex(discoBeat ? 0xff3b9a : 0x38e8ff);
      this.table.lowerGlowLight.intensity = (1.35 + this.lowerFlasherPulse * 1.0 + (!discoBeat ? 0.35 : 0.1)) * powerFactor;
    } else if (isFever) {
      this.table.lowerGlowLight.position.set(-0.28, 2.1, 2.75);
      this.tmpColorA.setHex(0xff3b7f).lerp(this.tmpColorB.setHex(0xffe066), 1 - feverWave);
      this.table.lowerGlowLight.color.lerp(this.tmpColorA, 0.22);
      this.table.lowerGlowLight.intensity = (1.2 + this.lowerFlasherPulse * 1.0 + feverWave * 0.3) * powerFactor;
    } else if (isRain) {
      this.table.lowerGlowLight.position.set(-0.28, 2.1, 2.75);
      this.table.lowerGlowLight.color.lerp(this.tmpColorA.setHex(0x39ff5a), 0.22);
      this.table.lowerGlowLight.intensity = (1.15 + this.lowerFlasherPulse * 0.95) * powerFactor;
    } else if (isDessert) {
      this.table.lowerGlowLight.position.set(-0.28, 2.1, 2.75);
      this.tmpColorA.setHex(0x72ffd8).lerp(this.tmpColorB.setHex(0xffe066), dessertWave);
      this.table.lowerGlowLight.color.lerp(this.tmpColorA, 0.22);
      this.table.lowerGlowLight.intensity = (1.1 + this.lowerFlasherPulse * 0.95) * powerFactor;
    } else {
      this.table.lowerGlowLight.position.set(-0.28, 2.1, 2.75);
      this.table.lowerGlowLight.color.lerp(this.lowerFlasherColor, 0.18);
      this.table.lowerGlowLight.intensity = (0.9 + this.lowerFlasherPulse * 1.0) * powerFactor;
    }

    // Cabinet LED neon pulse + crisp translite & DMD brightness (regulated per mode, razor-sharp when zoomed)
    this.table.transliteMat.emissiveIntensity = (isSlotView ? 0.50 : isNight ? 0.32 : isService ? 0.72 : isFever ? 0.68 : 0.60) * powerFactor;
    this.table.dmdMat.emissiveIntensity =
      this.state.introActive && this.introElapsed < 0.88 ? 0.15 : isSlotView ? 0.88 : 0.96;
    this.table.serviceDmdMat.emissiveIntensity = 0.96 + (discoBeat ? 0.06 : 0.0);

    const laneFlashBoost = Math.max(this.leftLaneFlash, this.rightLaneFlash) * 0.65;
    const ledIntensity =
      (isNight
        ? 2.1 + Math.sin(this.elapsed * 10) * 0.35
        : isCritic
          ? 1.55 + (discoBeat ? 0.35 : -0.1)
          : isService
            ? 1.35 + (discoBeat ? 0.35 : -0.1)
            : isFever
              ? 1.25 + Math.sin(this.elapsed * 12) * 0.32
              : isRain
                ? 1.2 + dessertWave * 0.28
                : isDessert
                  ? 1.1 + dessertWave * 0.28
                  : 0.9 + Math.sin(this.elapsed * 3.2) * 0.14) *
        powerFactor +
      laneFlashBoost;
    for (let i = 0; i < this.table.cabinetLedMats.length; i++) {
      const m = this.table.cabinetLedMats[i];
      m.emissiveIntensity = ledIntensity;
      if (isNight) {
        const hex = i % 2 === 0 ? 0x00f5ff : 0xa855ff;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isFuture) {
        const hex = (discoBeat ? i % 2 === 0 : i % 2 !== 0) ? 0x00f5ff : 0xb44dff;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isTvMenu) {
        const hex = (discoBeat ? i % 2 === 0 : i % 2 !== 0) ? 0xffe033 : 0xff2e93;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isExpress) {
        const hex = (discoBeat ? i % 2 === 0 : i % 2 !== 0) ? 0xff3b00 : 0xffe033;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isCritic) {
        const hex = (discoBeat ? i % 2 === 0 : i % 2 !== 0) ? 0xffd700 : 0xff1e56;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isService) {
        const hex = (discoBeat ? i % 2 === 0 : i % 2 !== 0) ? 0x38e8ff : 0xff3b9a;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isFever) {
        const hex = Math.sin(this.elapsed * 10 + i) > 0 ? 0xff3b7f : 0xffe066;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isRain) {
        const hex = i % 2 === 0 ? 0x39ff5a : 0xffe066;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else if (isDessert) {
        const hex = i % 2 === 0 ? 0xff77cc : 0x72ffd8;
        m.color.setHex(hex);
        m.emissive.setHex(hex);
      } else {
        m.color.setHex(0xff268c);
        m.emissive.setHex(0xff1678);
      }
    }

    // Coin slot pulse decay
    if (!this.state.introActive) {
      this.table.coinSlotMat.emissive.setHex(0xff3300);
      this.table.coinSlotMat.emissiveIntensity = 0.95 + Math.sin(this.elapsed * 4) * 0.22;
    }

    // Camera micro-shake on impacts / nudges
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amt = this.shakeMag * (this.shakeTime / 0.25);
      this.table.cabinetGroup.position.set(
        (Math.random() - 0.5) * amt,
        0,
        (Math.random() - 0.5) * amt
      );
    } else {
      this.table.cabinetGroup.position.set(0, 0, 0);
    }

    // Subtle idle cabinet sway on title screen only
    if (this.state.screen === 'title') {
      this.table.cabinetGroup.rotation.y = Math.sin(this.elapsed * 0.45) * 0.055;
    } else {
      this.table.cabinetGroup.rotation.y *= 0.88;
    }
    this.table.playfieldRoot.rotation.x = TABLE_TILT_RAD;
  }

  private loop(time: number): void {
    requestAnimationFrame((t) => this.loop(t));
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);

    if (!this.paused) {
      this.accumulator += dt;
      const fixedStep = 1 / 60;
      // Guarantee zero frame-skip latency whenever a flipper is pressed or released
      if (this.flipperInputDirty && this.accumulator < fixedStep) {
        this.accumulator = fixedStep;
      }
      this.flipperInputDirty = false;
      while (this.accumulator >= fixedStep - 0.001) {
        this.fixedUpdate(fixedStep);
        this.accumulator = Math.max(0, this.accumulator - fixedStep);
      }
      this.syncVisuals(dt);
      this.hud.sync(this.state);
    }

    this.composer.render();
  }
}

const game = new CocinaPopPinballGame();
game.boot().catch((err) => {
  console.error('Failed to boot Cocina Pop X:', err);
});

export { PLAYFIELD_CENTER_X };
