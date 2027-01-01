export type TrophyId =
  | 'ajo_blanco'
  | 'croissant_cheddar'
  | 'hamburguesa_chef'
  | 'truck_rosa_pop'
  | 'burger_alada'
  | 'pizza_llamas'
  | 'porcion_infernal'
  | 'pancho_fuego'
  | 'food_truck'
  | 'icono_pop_art'
  | 'diva_pop_x'
  | 'aji_picante'
  | 'chef_pulgar'
  | 'trio_pop';

export type TrophyTriggerKind =
  | 'skill_shot'
  | 'combo_streak'
  | 'recipe_complete'
  | 'master_recipes'
  | 'dessert_ramp'
  | 'fever_mode'
  | 'skillet_pop'
  | 'future_chef'
  | 'tv_secret_menu'
  | 'express_orders'
  | 'critic_boss'
  | 'night_delivery'
  | 'food_cart'
  | 'service_multiball'
  | 'pressure_pot_lock'
  | 'ingredient_rain'
  | 'high_score_record'
  | 'grand_champion';

export interface TrophyContext {
  score: number;
  dishesCompleted: number;
  combo: number;
  multiplier: number;
  highScoreRank: number;
  unlockedCount: number;
  recipeName?: string;
}

export interface TrophyDynamicAward {
  id: TrophyId;
  imagePath: string;
  downloadFilename: string;
  accent: string;
  prestige: number;
  triggerKind: TrophyTriggerKind;
  name: string;
  badge: string;
  description: string;
  rewardPoints: number;
  rewardLabel: string;
}

export interface TrophyDefinition {
  id: TrophyId;
  baseName: string;
  imagePath: string;
  downloadFilename: string;
  accent: string;
  prestige: number;
  lockedBadge: string;
  lockedHint: string;
  triggers: readonly TrophyTriggerKind[];
  resolveDynamic: (trigger: TrophyTriggerKind, ctx: TrophyContext) => {
    name: string;
    badge: string;
    description: string;
    rewardPoints: number;
    rewardLabel: string;
  };
}

export const TROPHY_DEFINITIONS: readonly TrophyDefinition[] = [
  {
    id: 'ajo_blanco',
    baseName: 'Trofeo Ajo Blanco',
    imagePath: 'assets/trophies/trophy_garlic.png',
    downloadFilename: 'cocina-pop-x-trofeo-ajo-blanco.png',
    accent: '#e0d6ff',
    prestige: 1,
    lockedBadge: 'TIRO DE PRECISIÓN',
    lockedHint: 'Clavá un Tiro de Precisión en el carril iluminado justo al lanzar la bola.',
    triggers: ['skill_shot'],
    resolveDynamic: () => {
      const bonus = 5000;
      return {
        name: 'Ajo Blanco · Tiro de Precisión',
        badge: '🎯 SKILL SHOT',
        description: 'Clavaste el carril iluminado justo al salir del lanzador con puntería quirúrgica.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Precisión`,
      };
    },
  },
  {
    id: 'croissant_cheddar',
    baseName: 'Croissant Cheddar',
    imagePath: 'assets/trophies/trophy_croissant_cheddar.png',
    downloadFilename: 'cocina-pop-x-trofeo-croissant-cheddar.png',
    accent: '#ffb703',
    prestige: 2,
    lockedBadge: 'RACHA CALIENTE X4',
    lockedHint: 'Encadená una racha caliente de 4 impactos seguidos sin perder el ritmo.',
    triggers: ['combo_streak'],
    resolveDynamic: (_trigger, ctx) => {
      const streak = Math.max(4, ctx.combo);
      const bonus = 4500;
      return {
        name: `Croissant Cheddar · Racha x${streak}`,
        badge: '🥐 RACHA DERRETIDA',
        description: `Encadenaste ${streak} impactos consecutivos derritiendo el tablero a puro cheddar.`,
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Cheddar`,
      };
    },
  },
  {
    id: 'hamburguesa_chef',
    baseName: 'Trofeo Hamburguesa Chef',
    imagePath: 'assets/trophies/trophy_burger_chef.png',
    downloadFilename: 'cocina-pop-x-trofeo-hamburguesa-chef.png',
    accent: '#ffae00',
    prestige: 3,
    lockedBadge: 'RECETA COMPLETADA',
    lockedHint: 'Completá una receta en orden exacto para sacar tu primer plato de la cocina.',
    triggers: ['recipe_complete'],
    resolveDynamic: (_trigger, ctx) => {
      const dishLabel = ctx.recipeName ? ` (${ctx.recipeName})` : '';
      const bonus = 6000;
      return {
        name: 'Hamburguesa Chef · Comanda Lista',
        badge: '🍔 RECETA COMPLETADA',
        description: `Completaste tu receta en orden exacto${dishLabel} y abriste la Rampa de Postres.`,
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Receta`,
      };
    },
  },
  {
    id: 'truck_rosa_pop',
    baseName: 'Truck Rosa Pop X',
    imagePath: 'assets/trophies/trophy_pink_food_truck.png',
    downloadFilename: 'cocina-pop-x-trofeo-truck-rosa-pop-x.png',
    accent: '#ff66c4',
    prestige: 4,
    lockedBadge: 'CARRITO DE COMIDA',
    lockedHint: 'Interceptá el Carrito de Comida móvil cuando cruce a toda velocidad por el tablero.',
    triggers: ['food_cart'],
    resolveDynamic: () => {
      const bonus = 6500;
      return {
        name: 'Truck Rosa Pop X · Choque Callejero',
        badge: '🌮 FOOD TRUCK ROSA',
        description: 'Interceptaste el Carrito de Comida móvil en pleno cruce del tablero con estilo Pop X.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Callejero`,
      };
    },
  },
  {
    id: 'burger_alada',
    baseName: 'Burger Alada',
    imagePath: 'assets/trophies/trophy_winged_burger.png',
    downloadFilename: 'cocina-pop-x-trofeo-burger-alada.png',
    accent: '#7bf1a8',
    prestige: 5,
    lockedBadge: 'RAMPA SECRETA POSTRES',
    lockedHint: 'Completá el bucle de la Rampa Secreta de Postres cuando se encienda para ganar bola extra.',
    triggers: ['dessert_ramp'],
    resolveDynamic: () => {
      const bonus = 7500;
      return {
        name: 'Burger Alada · Vuelo Postre VIP',
        badge: '🪽 RAMPA SECRETA',
        description: 'Despegaste por la Rampa Secreta de Postres y volaste directo a la gloria arcade.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Alado`,
      };
    },
  },
  {
    id: 'pizza_llamas',
    baseName: 'Trofeo Pizza en Llamas',
    imagePath: 'assets/trophies/trophy_pizza_flame.png',
    downloadFilename: 'cocina-pop-x-trofeo-pizza-en-llamas.png',
    accent: '#ff4d2e',
    prestige: 6,
    lockedBadge: 'MODO FIEBRE 2X',
    lockedHint: 'Activá el Modo Fiebre 2X para encender la cuenta regresiva de puntos dobles.',
    triggers: ['fever_mode'],
    resolveDynamic: () => {
      const bonus = 8000;
      return {
        name: 'Pizza en Llamas · Modo Fiebre 2X',
        badge: '🔥 FIEBRE 2X',
        description: 'Encendiste la cocina al máximo activando la cuenta regresiva de puntos dobles.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Fiebre 2X`,
      };
    },
  },
  {
    id: 'porcion_infernal',
    baseName: 'Porción Infernal',
    imagePath: 'assets/trophies/trophy_pizza_slice_flame.png',
    downloadFilename: 'cocina-pop-x-trofeo-porcion-infernal.png',
    accent: '#ff6b1a',
    prestige: 7,
    lockedBadge: 'SARTÉN POP AL FUEGO',
    lockedHint: 'Atrapá y salteá la bola dentro de la Sartén Pop central ardiente.',
    triggers: ['skillet_pop'],
    resolveDynamic: () => {
      const bonus = 8500;
      return {
        name: 'Porción Infernal · Sartén al Fuego',
        badge: '🍕 SARTÉN POP',
        description: 'Atrapaste la bola en la Sartén Pop ardiente y desataste un salteado a puro fuego.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Infernal`,
      };
    },
  },
  {
    id: 'pancho_fuego',
    baseName: 'Pancho de Fuego',
    imagePath: 'assets/trophies/trophy_hotdog_flame.png',
    downloadFilename: 'cocina-pop-x-trofeo-pancho-de-fuego.png',
    accent: '#ff5722',
    prestige: 8,
    lockedBadge: 'PEDIDOS EXPRESS',
    lockedHint: 'Desbloqueá la ráfaga relámpago de Pedidos Express en el cierre de cocina.',
    triggers: ['express_orders'],
    resolveDynamic: () => {
      const bonus = 11000;
      return {
        name: 'Pancho de Fuego · Pedidos Express',
        badge: '🌭 PEDIDOS EXPRESS',
        description: 'Afrontaste el cierre relámpago de cocina sacando comandas ardientes a pura velocidad.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Express`,
      };
    },
  },
  {
    id: 'food_truck',
    baseName: 'Trofeo Food Truck Popcade',
    imagePath: 'assets/trophies/trophy_food_truck.png',
    downloadFilename: 'cocina-pop-x-trofeo-food-truck-popcade.png',
    accent: '#00f5ff',
    prestige: 9,
    lockedBadge: 'DELIVERY NOCTURNO 3X',
    lockedHint: 'Activá el Delivery Nocturno 3X encendiendo el neón nocturno por las rampas.',
    triggers: ['night_delivery'],
    resolveDynamic: () => {
      const bonus = 10000;
      return {
        name: 'Food Truck Popcade · Delivery 3X',
        badge: '🌙 DELIVERY NOCTURNO 3X',
        description: 'Se cortó la luz y prendiste el neón nocturno multiplicando todo por tres.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Neón 3X`,
      };
    },
  },
  {
    id: 'icono_pop_art',
    baseName: 'Trofeo Ícono Pop Art',
    imagePath: 'assets/trophies/trophy_pop_icon.png',
    downloadFilename: 'cocina-pop-x-trofeo-icono-pop-art.png',
    accent: '#ff2e93',
    prestige: 10,
    lockedBadge: 'CHARLIE DEL FUTURO',
    lockedHint: 'Viajá al Año 3000 abriendo los portales cuánticos con Charlie del Futuro.',
    triggers: ['future_chef'],
    resolveDynamic: () => {
      const bonus = 11500;
      return {
        name: 'Ícono Pop Art · Chef Año 3000',
        badge: '🛸 CHARLIE DEL FUTURO',
        description: 'Abriste los portales holográficos del futuro y dominaste la cocina cuántica.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Cuántico`,
      };
    },
  },
  {
    id: 'diva_pop_x',
    baseName: 'Diva Pop X',
    imagePath: 'assets/trophies/trophy_diva_pop.png',
    downloadFilename: 'cocina-pop-x-trofeo-diva-pop-x.png',
    accent: '#ff4da6',
    prestige: 11,
    lockedBadge: 'MENÚ SECRETO TV',
    lockedHint: 'Salí al aire frente a la Jueza Renata activando el Menú Secreto de la Tele.',
    triggers: ['tv_secret_menu'],
    resolveDynamic: () => {
      const bonus = 12000;
      return {
        name: 'Diva Pop X · Estrella del Estudio',
        badge: '📺 MENÚ SECRETO TV',
        description: 'Brillaste bajo los reflectores frente a la Jueza Renata en el Menú Secreto de la Tele.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Estudio TV`,
      };
    },
  },
  {
    id: 'aji_picante',
    baseName: 'Trofeo Ají Picante en Llamas',
    imagePath: 'assets/trophies/trophy_chili_flame.png',
    downloadFilename: 'cocina-pop-x-trofeo-aji-picante.png',
    accent: '#ff2e63',
    prestige: 12,
    lockedBadge: 'CRÍTICO VIP / 3 PLATOS',
    lockedHint: 'Enfrentá al Crítico de la Guía VIP o despachá 3 platos completos en una partida.',
    triggers: ['critic_boss', 'master_recipes'],
    resolveDynamic: (trigger, ctx) => {
      if (trigger === 'master_recipes') {
        const dishes = Math.max(3, ctx.dishesCompleted);
        const bonus = 12000;
        return {
          name: `Ají Picante · ${dishes} Platos Maestro`,
          badge: '🌶️ MAESTRO DE RECETAS',
          description: `Despachaste ${dishes} platos completos en una sola partida siguiendo cada receta al detalle.`,
          rewardPoints: bonus,
          rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Maestro`,
        };
      }
      const bonus = 12500;
      return {
        name: 'Ají Picante · Crítico de la Guía',
        badge: '⭐ CRÍTICO VIP',
        description: 'Atendiste la mesa del Crítico de la Guía bajo máxima presión en la cocina.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono 5 Estrellas`,
      };
    },
  },
  {
    id: 'chef_pulgar',
    baseName: 'Trofeo Chef Pulgar Arriba',
    imagePath: 'assets/trophies/trophy_chef_thumbsup.png',
    downloadFilename: 'cocina-pop-x-trofeo-chef-pulgar-arriba.png',
    accent: '#ffe033',
    prestige: 13,
    lockedBadge: 'MODO SERVICIO / OLLA LOCK',
    lockedHint: 'Activá el Modo Servicio 3X Multiball o cargá bolas en la Olla a Presión.',
    triggers: ['service_multiball', 'pressure_pot_lock'],
    resolveDynamic: (trigger) => {
      if (trigger === 'pressure_pot_lock') {
        const bonus = 9500;
        return {
          name: 'Chef Pulgar Arriba · Olla a Presión',
          badge: '🍲 OLLA A PRESIÓN',
          description: 'Encerraste bolas en la Olla a Presión preparando el estallido Multiball.',
          rewardPoints: bonus,
          rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Presión`,
        };
      }
      const bonus = 14000;
      return {
        name: 'Chef Pulgar Arriba · Reina del Servicio',
        badge: '⚡ SERVICIO MULTIBALL',
        description: 'Giraste el panel 180° y desataste el caos glorioso del Modo Servicio Multiball.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Multiball`,
      };
    },
  },
  {
    id: 'trio_pop',
    baseName: 'Trofeo Trío Pop',
    imagePath: 'assets/trophies/trophy_pop_trio.png',
    downloadFilename: 'cocina-pop-x-trofeo-trio-pop.png',
    accent: '#39ff5a',
    prestige: 14,
    lockedBadge: 'GRAN CAMPEÓN / LLUVIA / RÉCORD',
    lockedHint: 'Activá Lluvia de Ingredientes, entrá al Top 5 Arcade o cumplí 3 hitos en una partida.',
    triggers: ['ingredient_rain', 'high_score_record', 'grand_champion'],
    resolveDynamic: (trigger, ctx) => {
      if (trigger === 'high_score_record') {
        const rankText = ctx.highScoreRank >= 0 ? `#${ctx.highScoreRank + 1}` : 'TOP 5';
        const bonus = 15000;
        return {
          name: `Trío Pop · Récord Arcade ${rankText}`,
          badge: `🏆 RÉCORD ${rankText}`,
          description: `Grabaste tu nombre en el puesto ${rankText} de la tabla histórica de Cocina Pop X.`,
          rewardPoints: bonus,
          rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Récord`,
        };
      }
      if (trigger === 'grand_champion') {
        const bonus = 15000;
        return {
          name: 'Trío Pop · Gran Campeón Pop',
          badge: '👑 GRAN CAMPEÓN',
          description: 'Dominaste múltiples modos de cocina en una sola partida épica.',
          rewardPoints: bonus,
          rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Campeón`,
        };
      }
      const bonus = 10500;
      return {
        name: 'Trío Pop · Lluvia de Ingredientes',
        badge: '🌧️ LLUVIA POP',
        description: 'Desataste la Lluvia de Ingredientes sobre el tablero a puro rebote de parachoques.',
        rewardPoints: bonus,
        rewardLabel: `+${bonus.toLocaleString('es-419')} PTS · Bono Lluvia`,
      };
    },
  },
];

const DEF_BY_ID = new Map<TrophyId, TrophyDefinition>(
  TROPHY_DEFINITIONS.map((def) => [def.id, def])
);

const DEF_BY_TRIGGER = new Map<TrophyTriggerKind, TrophyDefinition>();
for (const def of TROPHY_DEFINITIONS) {
  for (const trig of def.triggers) {
    DEF_BY_TRIGGER.set(trig, def);
  }
}

export function getTrophyDefinition(id: TrophyId): TrophyDefinition | undefined {
  return DEF_BY_ID.get(id);
}

export function getTrophyForTrigger(trigger: TrophyTriggerKind): TrophyDefinition | undefined {
  return DEF_BY_TRIGGER.get(trigger);
}

export function buildDynamicTrophyAward(
  trigger: TrophyTriggerKind,
  ctx: TrophyContext
): TrophyDynamicAward | null {
  const def = DEF_BY_TRIGGER.get(trigger);
  if (!def) return null;
  const resolved = def.resolveDynamic(trigger, ctx);
  return {
    id: def.id,
    imagePath: def.imagePath,
    downloadFilename: def.downloadFilename,
    accent: def.accent,
    prestige: def.prestige,
    triggerKind: trigger,
    name: resolved.name,
    badge: resolved.badge,
    description: resolved.description,
    rewardPoints: resolved.rewardPoints,
    rewardLabel: resolved.rewardLabel,
  };
}

export function sanitizeSavedTrophies(raw: unknown): TrophyDynamicAward[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<TrophyId>();
  const out: TrophyDynamicAward[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<TrophyDynamicAward>;
    if (typeof rec.id !== 'string') continue;
    const def = DEF_BY_ID.get(rec.id as TrophyId);
    if (!def || seen.has(def.id)) continue;
    seen.add(def.id);
    const triggerKind: TrophyTriggerKind =
      typeof rec.triggerKind === 'string' && def.triggers.includes(rec.triggerKind as TrophyTriggerKind)
        ? (rec.triggerKind as TrophyTriggerKind)
        : def.triggers[0];
    const fallback = def.resolveDynamic(triggerKind, {
      score: 0,
      dishesCompleted: 1,
      combo: 4,
      multiplier: 1,
      highScoreRank: -1,
      unlockedCount: out.length,
    });
    out.push({
      id: def.id,
      imagePath: def.imagePath,
      downloadFilename: def.downloadFilename,
      accent: def.accent,
      prestige: def.prestige,
      triggerKind,
      name: typeof rec.name === 'string' && rec.name.trim() ? rec.name : fallback.name,
      badge: typeof rec.badge === 'string' && rec.badge.trim() ? rec.badge : fallback.badge,
      description:
        typeof rec.description === 'string' && rec.description.trim()
          ? rec.description
          : fallback.description,
      rewardPoints:
        typeof rec.rewardPoints === 'number' && Number.isFinite(rec.rewardPoints)
          ? rec.rewardPoints
          : fallback.rewardPoints,
      rewardLabel:
        typeof rec.rewardLabel === 'string' && rec.rewardLabel.trim()
          ? rec.rewardLabel
          : fallback.rewardLabel,
    });
  }
  return out;
}

export function pickFeaturedTrophy(awards: readonly TrophyDynamicAward[]): TrophyDynamicAward | null {
  if (awards.length === 0) return null;
  let best = awards[0];
  for (let i = 1; i < awards.length; i++) {
    if (awards[i].prestige >= best.prestige) {
      best = awards[i];
    }
  }
  return best;
}
