import * as THREE from 'three';

export interface RainCollectEvent {
  name: string;
  color: number;
  x: number;
  z: number;
  combo: number;
}

interface IngredientKindDef {
  id: string;
  name: string;
  color: number;
  emissive: number;
  buildMesh: () => THREE.Group;
}

interface ActiveIngredient {
  slotIdx: number;
  kindIdx: number;
  spotIdx: number;
  group: THREE.Group;
  modelRoot: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  beamMesh: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  x: number;
  z: number;
  age: number;
  maxAge: number;
  fallDuration: number;
  active: boolean;
}

const MAX_ACTIVE_ITEMS = 5;
const ITEM_LIFETIME = 6.8;
const PICKUP_RADIUS = 0.50;

// Open playfield landing coordinates clear of bumpers, slingshots, scoop holes, flippers, and shooter lane
const RAIN_SPOTS: readonly { x: number; z: number }[] = [
  { x: -1.48, z: 0.42 },
  { x: -0.28, z: 0.78 },
  { x: 0.88, z: 0.42 },
  { x: -1.52, z: -0.92 },
  { x: 1.02, z: -0.92 },
  { x: -0.28, z: -2.62 },
  { x: -1.06, z: 1.88 },
  { x: 0.54, z: 1.88 },
  { x: -0.28, z: 2.38 },
  { x: 0.34, z: -0.18 },
];

function createIngredientKinds(): IngredientKindDef[] {
  const cheeseGeo = new THREE.CylinderGeometry(0.18, 0.21, 0.14, 3);
  const tomatoGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.08, 16);
  const chiliGeo = new THREE.CapsuleGeometry(0.085, 0.20, 6, 10);
  const donutGeo = new THREE.TorusGeometry(0.15, 0.068, 10, 18);
  const fryGeo = new THREE.BoxGeometry(0.065, 0.26, 0.065);
  const pepGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.07, 16);
  const dotGeo = new THREE.SphereGeometry(0.032, 6, 6);

  const whiteDotMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d4,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x22cc44,
    emissive: 0x18aa33,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });

  return [
    {
      id: 'queso',
      name: 'Queso Fundido',
      color: 0xffd000,
      emissive: 0xffaa00,
      buildMesh: () => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0xffd833,
          emissive: 0xff9d00,
          emissiveIntensity: 0.75,
          roughness: 0.28,
          metalness: 0.1,
        });
        const m = new THREE.Mesh(cheeseGeo, mat);
        m.rotation.z = 0.22;
        g.add(m);
        return g;
      },
    },
    {
      id: 'tomate',
      name: 'Tomate Fresco',
      color: 0xff2e4c,
      emissive: 0xff1133,
      buildMesh: () => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0xff3048,
          emissive: 0xff1430,
          emissiveIntensity: 0.72,
          roughness: 0.25,
          metalness: 0.08,
        });
        const disc = new THREE.Mesh(tomatoGeo, mat);
        disc.rotation.x = 0.35;
        g.add(disc);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const seed = new THREE.Mesh(dotGeo, whiteDotMat);
          seed.position.set(Math.cos(a) * 0.09, 0.045, Math.sin(a) * 0.09);
          disc.add(seed);
        }
        return g;
      },
    },
    {
      id: 'aji',
      name: 'Ají Picante',
      color: 0x39ff5a,
      emissive: 0x18e03c,
      buildMesh: () => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0x3dff66,
          emissive: 0x12d83a,
          emissiveIntensity: 0.78,
          roughness: 0.22,
          metalness: 0.1,
        });
        const body = new THREE.Mesh(chiliGeo, mat);
        body.rotation.z = 0.52;
        g.add(body);
        const stem = new THREE.Mesh(dotGeo, stemMat);
        stem.position.set(-0.09, 0.14, 0);
        g.add(stem);
        return g;
      },
    },
    {
      id: 'dona',
      name: 'Dona Pop',
      color: 0xff4df0,
      emissive: 0xff1ad4,
      buildMesh: () => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0xff5ef2,
          emissive: 0xff1ac6,
          emissiveIntensity: 0.78,
          roughness: 0.22,
          metalness: 0.12,
        });
        const torus = new THREE.Mesh(donutGeo, mat);
        torus.rotation.x = Math.PI * 0.35;
        g.add(torus);
        return g;
      },
    },
    {
      id: 'papas',
      name: 'Papas Doradas',
      color: 0xffb703,
      emissive: 0xff8800,
      buildMesh: () => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0xffcc33,
          emissive: 0xff8c00,
          emissiveIntensity: 0.75,
          roughness: 0.32,
          metalness: 0.08,
        });
        for (let i = -1; i <= 1; i++) {
          const f = new THREE.Mesh(fryGeo, mat);
          f.position.set(i * 0.075, 0, i * 0.02);
          f.rotation.z = -i * 0.18;
          g.add(f);
        }
        return g;
      },
    },
    {
      id: 'pepperoni',
      name: 'Pepperoni Dorado',
      color: 0xff5500,
      emissive: 0xff2a00,
      buildMesh: () => {
        const g = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0xff4d1a,
          emissive: 0xff2200,
          emissiveIntensity: 0.75,
          roughness: 0.28,
          metalness: 0.1,
        });
        const disc = new THREE.Mesh(pepGeo, mat);
        disc.rotation.x = 0.35;
        g.add(disc);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.4;
          const dot = new THREE.Mesh(dotGeo, whiteDotMat);
          dot.position.set(Math.cos(a) * 0.08, 0.04, Math.sin(a) * 0.08);
          disc.add(dot);
        }
        return g;
      },
    },
  ];
}

/**
 * Manages the special "Lluvia de ingredientes" mode:
 * Glowing 3D ingredients rain down onto the playfield for several seconds;
 * hitting them quickly with the pinball awards bonus points and rapid combos!
 */
export class IngredientRainManager {
  public readonly group = new THREE.Group();
  public active = false;
  public timeLeft = 0;
  public combo = 0;

  private readonly kinds: IngredientKindDef[];
  private readonly items: ActiveIngredient[] = [];
  private readonly kindGroupsPerSlot: THREE.Group[][] = [];
  private spawnTimer = 0;
  private elapsed = 0;

  constructor() {
    this.kinds = createIngredientKinds();

    const ringGeo = new THREE.RingGeometry(0.24, 0.37, 24);
    ringGeo.rotateX(-Math.PI * 0.5);
    const beamGeo = new THREE.CylinderGeometry(0.20, 0.28, 1.45, 14, 1, true);

    for (let i = 0; i < MAX_ACTIVE_ITEMS; i++) {
      const root = new THREE.Group();
      root.visible = false;

      const modelRoot = new THREE.Group();
      const slotKindGroups: THREE.Group[] = [];
      for (const k of this.kinds) {
        const kg = k.buildMesh();
        kg.visible = false;
        modelRoot.add(kg);
        slotKindGroups.push(kg);
      }
      this.kindGroupsPerSlot.push(slotKindGroups);
      root.add(modelRoot);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffd000,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.y = 0.032;
      root.add(ringMesh);

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffd000,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 0.75;
      root.add(beamMesh);

      this.group.add(root);
      this.items.push({
        slotIdx: i,
        kindIdx: 0,
        spotIdx: -1,
        group: root,
        modelRoot,
        ringMesh,
        ringMat,
        beamMesh,
        beamMat,
        x: 0,
        z: 0,
        age: 0,
        maxAge: ITEM_LIFETIME,
        fallDuration: 0.48,
        active: false,
      });
    }
  }

  public activate(durationSec = 12.0): void {
    const wasActive = this.active;
    this.active = true;
    this.timeLeft = Math.max(this.timeLeft, durationSec);
    if (!wasActive) {
      this.combo = 0;
    }
    this.spawnTimer = 0.15;

    // Immediately drop 3 glowing ingredients onto distinct open playfield spots
    const initialCount = 3;
    for (let i = 0; i < initialCount; i++) {
      this.spawnOne(i * 0.12);
    }
  }

  public reset(): void {
    this.active = false;
    this.timeLeft = 0;
    this.combo = 0;
    this.spawnTimer = 0;
    for (const item of this.items) {
      item.active = false;
      item.spotIdx = -1;
      item.group.visible = false;
    }
  }

  public getActivePositions(): { x: number; z: number }[] {
    const out: { x: number; z: number }[] = [];
    for (const item of this.items) {
      if (item.active) out.push({ x: item.x, z: item.z });
    }
    return out;
  }

  private spawnOne(delayOffset = 0): boolean {
    const slot = this.items.find((it) => !it.active);
    if (!slot) return false;

    const usedSpots = new Set<number>();
    for (const it of this.items) {
      if (it.active && it.spotIdx >= 0) usedSpots.add(it.spotIdx);
    }

    const freeSpots: number[] = [];
    for (let i = 0; i < RAIN_SPOTS.length; i++) {
      if (!usedSpots.has(i)) freeSpots.push(i);
    }
    if (freeSpots.length === 0) return false;

    const spotIdx = freeSpots[Math.floor(Math.random() * freeSpots.length)];
    const spot = RAIN_SPOTS[spotIdx];
    const kindIdx = Math.floor(Math.random() * this.kinds.length);
    const kind = this.kinds[kindIdx];

    slot.active = true;
    slot.kindIdx = kindIdx;
    slot.spotIdx = spotIdx;
    slot.x = spot.x;
    slot.z = spot.z;
    slot.age = -delayOffset;
    slot.maxAge = ITEM_LIFETIME;
    slot.fallDuration = 0.45 + Math.random() * 0.15;

    const slotMeshes = this.kindGroupsPerSlot[slot.slotIdx];
    for (let k = 0; k < slotMeshes.length; k++) {
      slotMeshes[k].visible = k === kindIdx;
    }

    slot.ringMat.color.setHex(kind.color);
    slot.beamMat.color.setHex(kind.color);
    slot.group.position.set(spot.x, 0, spot.z);
    slot.group.visible = true;
    slot.modelRoot.position.y = 2.6;
    slot.modelRoot.scale.setScalar(1.0);
    return true;
  }

  public update(
    dt: number,
    balls: readonly { x: number; z: number; canCollect: boolean }[]
  ): { collected: RainCollectEvent[]; ended: boolean } {
    this.elapsed += dt;
    const collected: RainCollectEvent[] = [];
    let ended = false;

    if (this.active) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.active = false;
        this.timeLeft = 0;
        ended = true;
      } else {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnTimer = 1.65;
          this.spawnOne(0);
        }
      }
    }

    for (const item of this.items) {
      if (!item.active) continue;
      item.age += dt;
      if (item.age < 0) {
        item.group.visible = false;
        continue;
      }
      item.group.visible = true;

      if (item.age >= item.maxAge) {
        item.active = false;
        item.spotIdx = -1;
        item.group.visible = false;
        continue;
      }

      // Falling descent with crisp arcade bounce onto playfield
      const fallT = Math.min(1, item.age / item.fallDuration);
      let y: number;
      if (fallT < 1) {
        const easeOut = 1 - Math.pow(1 - fallT, 3);
        const bounce = fallT > 0.72 ? Math.sin(((fallT - 0.72) / 0.28) * Math.PI) * 0.16 : 0;
        y = 2.55 * (1 - easeOut) + 0.26 + bounce;
      } else {
        y = 0.26 + Math.sin(this.elapsed * 6.4 + item.slotIdx * 1.3) * 0.065;
      }

      item.modelRoot.position.y = y;
      item.modelRoot.rotation.y = this.elapsed * 2.8 + item.slotIdx * 0.9;

      // Pulsing ground beacon ring & fading arrival light beam
      const lifeLeft = item.maxAge - item.age;
      const urgentBlink = lifeLeft < 1.5 ? (Math.sin(this.elapsed * 26) > 0 ? 1.0 : 0.22) : 1.0;
      const ringPulse = 0.88 + 0.20 * Math.sin(this.elapsed * 9.0 + item.slotIdx);
      item.ringMesh.scale.setScalar(ringPulse);
      item.ringMat.opacity = (0.68 + 0.24 * Math.sin(this.elapsed * 8.0)) * urgentBlink;

      const beamFade = fallT < 1 ? 0.34 * (1 - fallT * 0.45) : Math.max(0.06, 0.18 * (lifeLeft / item.maxAge));
      item.beamMat.opacity = beamFade * urgentBlink;
      item.beamMesh.scale.set(0.85 + (1 - fallT) * 0.45, 1, 0.85 + (1 - fallT) * 0.45);
      item.modelRoot.scale.setScalar(lifeLeft < 0.35 ? Math.max(0.2, lifeLeft / 0.35) : 1.0);

      // Ball pickup check once ingredient has descended close to playfield
      if (y <= 0.78) {
        for (const b of balls) {
          if (!b.canCollect) continue;
          const dist = Math.hypot(b.x - item.x, b.z - item.z);
          if (dist < PICKUP_RADIUS) {
            const kind = this.kinds[item.kindIdx];
            this.combo += 1;
            item.active = false;
            item.spotIdx = -1;
            item.group.visible = false;
            collected.push({
              name: kind.name,
              color: kind.color,
              x: item.x,
              z: item.z,
              combo: this.combo,
            });
            break;
          }
        }
      }
    }

    return { collected, ended };
  }
}
