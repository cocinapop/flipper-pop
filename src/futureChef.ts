import * as THREE from 'three';

export interface FutureHoloHitEvent {
  name: string;
  color: number;
  x: number;
  z: number;
  hits: number;
}

interface HoloTargetSlot {
  slotIdx: number;
  spotIdx: number;
  name: string;
  color: number;
  accent: number;
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  coreMesh: THREE.Mesh;
  beamMesh: THREE.Mesh;
  scanRing: THREE.Mesh;
  padMesh: THREE.Mesh;
  pulseRing: THREE.Mesh;
  orbA: THREE.Mesh;
  orbB: THREE.Mesh;
  outerMat: THREE.MeshStandardMaterial;
  innerMat: THREE.MeshStandardMaterial;
  coreMat: THREE.MeshStandardMaterial;
  beamMat: THREE.MeshBasicMaterial;
  scanMat: THREE.MeshBasicMaterial;
  padMat: THREE.MeshBasicMaterial;
  pulseMat: THREE.MeshBasicMaterial;
  orbMat: THREE.MeshBasicMaterial;
  x: number;
  z: number;
  age: number;
  respawnDelay: number;
  active: boolean;
}

interface HoloParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  swirlAngle: number;
  swirlSpeed: number;
  swirlRadius: number;
  centerX: number;
  centerZ: number;
  isOrbit: boolean;
  age: number;
  maxAge: number;
  size: number;
  r: number;
  g: number;
  b: number;
  seed: number;
}

interface HoloShockwave {
  active: boolean;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
}

const MAX_HOLO_TARGETS = 4;
const HOLO_PICKUP_RADIUS = 0.56;
const MAX_HOLO_PARTICLES = 200;
const MAX_SHOCKWAVES = 6;

const HOLO_SPOTS: readonly { x: number; z: number }[] = [
  { x: -1.48, z: 0.35 },
  { x: -0.28, z: 0.85 },
  { x: 0.92, z: 0.35 },
  { x: -1.42, z: -0.95 },
  { x: 0.98, z: -0.95 },
  { x: -0.28, z: -2.45 },
  { x: -1.04, z: 1.85 },
  { x: 0.52, z: 1.85 },
  { x: -0.28, z: 2.32 },
];

const HOLO_PRESETS: readonly { name: string; color: number; accent: number }[] = [
  { name: 'Portal Cuántico', color: 0x00f5ff, accent: 0x66ffff },
  { name: 'Diana Láser 3000', color: 0xd946ff, accent: 0xff66e5 },
  { name: 'Espuma Holográfica', color: 0x00ffa8, accent: 0x55ffd0 },
  { name: 'Núcleo Criogénico', color: 0x38c6ff, accent: 0xc066ff },
];

const ENERGY_PAD_COORDS: readonly { x: number; z: number; scale: number }[] = [
  { x: -0.28, z: 0.15, scale: 1.08 },
  { x: -1.18, z: 1.48, scale: 0.86 },
  { x: 0.62, z: 1.48, scale: 0.86 },
];

/**
 * Manages the 3D holographic playfield tech for the "Charlie del Futuro" mini-game:
 * - 4 rotating neon cyan/magenta/mint holographic portals with rising scan rings,
 *   orbiting energy satellites, expanding ground ripples, and glowing light columns
 * - 2 sweeping dual-core neon laser scan beams across the playfield deck
 * - 3 glowing hexagonal energy platforms on the playfield surface
 * - Pooled additive neon particle system (continuous rising holo-motes + impact bursts)
 *   and expanding neon shockwave rings on hologram impacts
 *
 * All meshes, geometries, and shaders are pooled up front for zero mid-game recompiles.
 */
export class FutureChefManager {
  public readonly group = new THREE.Group();
  public active = false;
  public timeLeft = 0;
  public hits = 0;
  public readonly goal = 5;

  private readonly targets: HoloTargetSlot[] = [];
  private readonly laserGroup = new THREE.Group();
  private readonly lasers: {
    group: THREE.Group;
    mat: THREE.MeshBasicMaterial;
    coreMat: THREE.MeshBasicMaterial;
    phase: number;
    color: number;
  }[] = [];
  private readonly energyPads: {
    mesh: THREE.Mesh;
    ring: THREE.Mesh;
    outerRing: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    ringMat: THREE.MeshBasicMaterial;
    outerRingMat: THREE.MeshBasicMaterial;
    phase: number;
    x: number;
    z: number;
    color: number;
  }[] = [];

  // Pooled neon hologram particles (rising digital motes + radial shatter bursts)
  private readonly holoParticles: HoloParticle[] = [];
  private readonly pPositions = new Float32Array(MAX_HOLO_PARTICLES * 3);
  private readonly pColors = new Float32Array(MAX_HOLO_PARTICLES * 3);
  private readonly pSizes = new Float32Array(MAX_HOLO_PARTICLES);
  private readonly pAlphas = new Float32Array(MAX_HOLO_PARTICLES);
  private readonly pGeometry: THREE.BufferGeometry;
  private readonly pMaterial: THREE.ShaderMaterial;
  private readonly pPoints: THREE.Points;
  private pCursor = 0;
  private ambientEmitAccum = 0;

  // Pooled neon shockwave rings on hologram hit / spawn
  private readonly shockwaves: HoloShockwave[] = [];
  private shockwaveCursor = 0;

  private readonly tmpColor = new THREE.Color();
  private elapsed = 0;
  private presetCursor = 0;

  constructor() {
    this.group.name = 'FutureChefHoloGroup';

    const outerTorusGeo = new THREE.TorusGeometry(0.40, 0.036, 10, 28);
    const innerTorusGeo = new THREE.TorusGeometry(0.26, 0.026, 8, 22);
    const coreGeo = new THREE.OctahedronGeometry(0.16, 0);
    const beamGeo = new THREE.CylinderGeometry(0.30, 0.44, 1.65, 18, 1, true);
    const scanRingGeo = new THREE.TorusGeometry(0.38, 0.022, 8, 24);
    scanRingGeo.rotateX(Math.PI * 0.5);
    const padGeo = new THREE.RingGeometry(0.24, 0.46, 6);
    padGeo.rotateX(-Math.PI * 0.5);
    const pulseRingGeo = new THREE.RingGeometry(0.40, 0.48, 24);
    pulseRingGeo.rotateX(-Math.PI * 0.5);
    const orbGeo = new THREE.OctahedronGeometry(0.068, 0);

    for (let i = 0; i < MAX_HOLO_TARGETS; i++) {
      const preset = HOLO_PRESETS[i % HOLO_PRESETS.length];
      const root = new THREE.Group();
      root.visible = false;

      const outerMat = new THREE.MeshStandardMaterial({
        color: preset.color,
        emissive: preset.color,
        emissiveIntensity: 2.5,
        roughness: 0.12,
        metalness: 0.35,
        transparent: true,
        opacity: 0.96,
      });
      const outerRing = new THREE.Mesh(outerTorusGeo, outerMat);
      outerRing.position.y = 0.42;
      root.add(outerRing);

      const innerMat = new THREE.MeshStandardMaterial({
        color: preset.accent,
        emissive: preset.accent,
        emissiveIntensity: 2.8,
        roughness: 0.1,
        metalness: 0.45,
        transparent: true,
        opacity: 0.96,
      });
      const innerRing = new THREE.Mesh(innerTorusGeo, innerMat);
      innerRing.position.y = 0.42;
      root.add(innerRing);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: preset.color,
        emissiveIntensity: 3.1,
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.95,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.y = 0.42;
      root.add(coreMesh);

      const beamMat = new THREE.MeshBasicMaterial({
        color: preset.color,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 0.84;
      root.add(beamMesh);

      const scanMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const scanRing = new THREE.Mesh(scanRingGeo, scanMat);
      scanRing.position.y = 0.25;
      root.add(scanRing);

      const padMat = new THREE.MeshBasicMaterial({
        color: preset.color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.position.y = 0.038;
      root.add(padMesh);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: preset.accent,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const pulseRing = new THREE.Mesh(pulseRingGeo, pulseMat);
      pulseRing.position.y = 0.042;
      root.add(pulseRing);

      const orbMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const orbA = new THREE.Mesh(orbGeo, orbMat);
      const orbB = new THREE.Mesh(orbGeo, orbMat);
      root.add(orbA, orbB);

      this.group.add(root);
      this.targets.push({
        slotIdx: i,
        spotIdx: -1,
        name: preset.name,
        color: preset.color,
        accent: preset.accent,
        group: root,
        outerRing,
        innerRing,
        coreMesh,
        beamMesh,
        scanRing,
        padMesh,
        pulseRing,
        orbA,
        orbB,
        outerMat,
        innerMat,
        coreMat,
        beamMat,
        scanMat,
        padMat,
        pulseMat,
        orbMat,
        x: 0,
        z: 0,
        age: 0,
        respawnDelay: 0,
        active: false,
      });
    }

    // 2 Sweeping dual-core neon holographic laser beams across the playfield
    const laserHaloGeo = new THREE.CylinderGeometry(0.052, 0.052, 3.65, 10);
    laserHaloGeo.rotateZ(Math.PI * 0.5);
    const laserCoreGeo = new THREE.CylinderGeometry(0.018, 0.018, 3.65, 8);
    laserCoreGeo.rotateZ(Math.PI * 0.5);
    const emitterGeo = new THREE.SphereGeometry(0.095, 10, 10);
    for (let i = 0; i < 2; i++) {
      const lg = new THREE.Group();
      const col = i === 0 ? 0x00f5ff : 0xe046ff;
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beamHalo = new THREE.Mesh(laserHaloGeo, mat);
      const beamCore = new THREE.Mesh(laserCoreGeo, coreMat);
      lg.add(beamHalo, beamCore);
      const emL = new THREE.Mesh(emitterGeo, mat);
      emL.position.x = -1.82;
      lg.add(emL);
      const emR = new THREE.Mesh(emitterGeo, mat);
      emR.position.x = 1.82;
      lg.add(emR);
      lg.position.set(-0.28, 0.26 + i * 0.17, 0);
      this.laserGroup.add(lg);
      this.lasers.push({ group: lg, mat, coreMat, phase: i * Math.PI, color: col });
    }
    this.laserGroup.visible = false;
    this.group.add(this.laserGroup);

    // 3 Glowing dual-ring hexagonal energy platforms on the playfield deck
    const hexDiscGeo = new THREE.CircleGeometry(0.56, 6);
    hexDiscGeo.rotateX(-Math.PI * 0.5);
    const hexRingGeo = new THREE.RingGeometry(0.50, 0.63, 6);
    hexRingGeo.rotateX(-Math.PI * 0.5);
    const hexOuterRingGeo = new THREE.RingGeometry(0.68, 0.74, 6);
    hexOuterRingGeo.rotateX(-Math.PI * 0.5);

    for (let i = 0; i < ENERGY_PAD_COORDS.length; i++) {
      const cfg = ENERGY_PAD_COORDS[i];
      const padColor = i === 0 ? 0x00f5ff : 0xc055ff;
      const ringColor = i === 0 ? 0x48f0ff : 0x00ffa8;
      const mat = new THREE.MeshBasicMaterial({
        color: padColor,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: padColor,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(hexDiscGeo, mat);
      mesh.position.set(cfg.x, 0.028, cfg.z);
      mesh.scale.setScalar(cfg.scale);
      mesh.visible = false;
      this.group.add(mesh);

      const ring = new THREE.Mesh(hexRingGeo, ringMat);
      ring.position.set(cfg.x, 0.032, cfg.z);
      ring.scale.setScalar(cfg.scale);
      ring.visible = false;
      this.group.add(ring);

      const outerRing = new THREE.Mesh(hexOuterRingGeo, outerRingMat);
      outerRing.position.set(cfg.x, 0.035, cfg.z);
      outerRing.scale.setScalar(cfg.scale);
      outerRing.visible = false;
      this.group.add(outerRing);

      this.energyPads.push({
        mesh,
        ring,
        outerRing,
        mat,
        ringMat,
        outerRingMat,
        phase: i * 1.4,
        x: cfg.x,
        z: cfg.z,
        color: ringColor,
      });
    }

    // Pooled neon impact shockwave rings
    const shockGeo = new THREE.RingGeometry(0.32, 0.48, 28);
    shockGeo.rotateX(-Math.PI * 0.5);
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00f5ff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(shockGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.shockwaves.push({
        active: false,
        mesh,
        mat,
        age: 0,
        maxAge: 0.55,
      });
    }

    // Pooled additive holographic neon particle cloud (diamond-star digital motes & sparks)
    for (let i = 0; i < MAX_HOLO_PARTICLES; i++) {
      this.holoParticles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        swirlAngle: 0,
        swirlSpeed: 0,
        swirlRadius: 0,
        centerX: 0,
        centerZ: 0,
        isOrbit: false,
        age: 0,
        maxAge: 1,
        size: 0,
        r: 0,
        g: 1,
        b: 1,
        seed: 0,
      });
      this.pPositions[i * 3 + 1] = -10;
    }

    this.pGeometry = new THREE.BufferGeometry();
    this.pGeometry.setAttribute('position', new THREE.BufferAttribute(this.pPositions, 3));
    this.pGeometry.setAttribute('color', new THREE.BufferAttribute(this.pColors, 3));
    this.pGeometry.setAttribute('aSize', new THREE.BufferAttribute(this.pSizes, 1));
    this.pGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.pAlphas, 1));

    this.pMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = color;
          vAlpha = aAlpha;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (420.0 / max(-mvPos.z, 1.0)), 2.5, 54.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5 || vAlpha <= 0.005) discard;
          // Crisp holographic diamond-star core + wide electric neon halo
          float diamond = abs(uv.x) + abs(uv.y);
          float star = smoothstep(0.42, 0.04, diamond);
          float halo = pow(max(0.0, 1.0 - d * 2.0), 1.8);
          float alpha = clamp((star * 0.85 + halo * 0.65) * vAlpha, 0.0, 1.0);
          vec3 col = vColor + vec3(star * 0.45);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.pPoints = new THREE.Points(this.pGeometry, this.pMaterial);
    this.pPoints.frustumCulled = false;
    this.pPoints.renderOrder = 4;
    this.pPoints.visible = false;
    this.group.add(this.pPoints);
  }

  private allocParticle(): HoloParticle {
    const p = this.holoParticles[this.pCursor];
    this.pCursor = (this.pCursor + 1) % MAX_HOLO_PARTICLES;
    return p;
  }

  private spawnShockwave(x: number, z: number, colorHex: number, maxAge = 0.52): void {
    const sw = this.shockwaves[this.shockwaveCursor];
    this.shockwaveCursor = (this.shockwaveCursor + 1) % MAX_SHOCKWAVES;
    sw.active = true;
    sw.age = 0;
    sw.maxAge = maxAge;
    sw.mat.color.setHex(colorHex);
    sw.mat.opacity = 0.95;
    sw.mesh.position.set(x, 0.06, z);
    sw.mesh.scale.setScalar(0.35);
    sw.mesh.visible = true;
  }

  private spawnHoloOrbitMote(x: number, z: number, colorHex: number): void {
    const p = this.allocParticle();
    this.tmpColor.setHex(colorHex);
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.24 + Math.random() * 0.24;
    p.active = true;
    p.isOrbit = true;
    p.centerX = x;
    p.centerZ = z;
    p.swirlAngle = angle;
    p.swirlSpeed = (Math.random() < 0.5 ? 1 : -1) * (2.8 + Math.random() * 2.6);
    p.swirlRadius = radius;
    p.x = x + Math.cos(angle) * radius;
    p.y = 0.08 + Math.random() * 0.25;
    p.z = z + Math.sin(angle) * radius;
    p.vx = 0;
    p.vy = 0.95 + Math.random() * 0.85;
    p.vz = 0;
    p.age = 0;
    p.maxAge = 0.72 + Math.random() * 0.48;
    p.size = 0.16 + Math.random() * 0.14;
    p.r = this.tmpColor.r;
    p.g = this.tmpColor.g;
    p.b = this.tmpColor.b;
    p.seed = Math.random();
  }

  private spawnHoloBurst(x: number, z: number, colorHex: number, accentHex: number, count = 24): void {
    for (let i = 0; i < count; i++) {
      const p = this.allocParticle();
      this.tmpColor.setHex(i % 3 === 0 ? 0xffffff : i % 2 === 0 ? colorHex : accentHex);
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 1.2 + Math.random() * 2.8;
      p.active = true;
      p.isOrbit = false;
      p.x = x + (Math.random() - 0.5) * 0.18;
      p.y = 0.34 + (Math.random() - 0.5) * 0.18;
      p.z = z + (Math.random() - 0.5) * 0.18;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.4 + Math.random() * 2.4;
      p.vz = Math.sin(ang) * spd;
      p.age = 0;
      p.maxAge = 0.45 + Math.random() * 0.38;
      p.size = 0.22 + Math.random() * 0.18;
      p.r = this.tmpColor.r;
      p.g = this.tmpColor.g;
      p.b = this.tmpColor.b;
      p.seed = Math.random();
    }
  }

  public activate(durationSec = 18.0): void {
    this.active = true;
    this.timeLeft = durationSec;
    this.hits = 0;
    this.ambientEmitAccum = 0;
    this.laserGroup.visible = true;
    this.pPoints.visible = true;
    for (const pad of this.energyPads) {
      pad.mesh.visible = true;
      pad.ring.visible = true;
      pad.outerRing.visible = true;
    }
    for (let i = 0; i < this.targets.length; i++) {
      this.targets[i].active = false;
      this.targets[i].spotIdx = -1;
      this.targets[i].respawnDelay = 0;
      this.spawnTarget(this.targets[i]);
    }
  }

  public reset(): void {
    this.active = false;
    this.timeLeft = 0;
    this.hits = 0;
    this.laserGroup.visible = false;
    this.pPoints.visible = false;
    for (const pad of this.energyPads) {
      pad.mesh.visible = false;
      pad.ring.visible = false;
      pad.outerRing.visible = false;
    }
    for (const t of this.targets) {
      t.active = false;
      t.spotIdx = -1;
      t.respawnDelay = 0;
      t.group.visible = false;
    }
    for (const sw of this.shockwaves) {
      sw.active = false;
      sw.mesh.visible = false;
    }
    for (let i = 0; i < MAX_HOLO_PARTICLES; i++) {
      this.holoParticles[i].active = false;
      this.pPositions[i * 3 + 1] = -10;
      this.pSizes[i] = 0;
      this.pAlphas[i] = 0;
    }
    this.syncParticleBuffers();
  }

  public getActivePositions(): { x: number; z: number; color: number }[] {
    const out: { x: number; z: number; color: number }[] = [];
    for (const t of this.targets) {
      if (t.active) out.push({ x: t.x, z: t.z, color: t.color });
    }
    return out;
  }

  /** Deterministic helper for automated tests to trigger a holo-target hit immediately. */
  public forceHitOne(): FutureHoloHitEvent | null {
    if (!this.active) return null;
    const slot = this.targets.find((t) => t.active);
    if (!slot) return null;
    return this.collectSlot(slot);
  }

  private spawnTarget(slot: HoloTargetSlot): boolean {
    const used = new Set<number>();
    for (const t of this.targets) {
      if (t.active && t.spotIdx >= 0) used.add(t.spotIdx);
    }
    const free: number[] = [];
    for (let i = 0; i < HOLO_SPOTS.length; i++) {
      if (!used.has(i)) free.push(i);
    }
    if (free.length === 0) return false;

    const spotIdx = free[Math.floor(Math.random() * free.length)];
    const spot = HOLO_SPOTS[spotIdx];
    const preset = HOLO_PRESETS[this.presetCursor % HOLO_PRESETS.length];
    this.presetCursor += 1;

    slot.active = true;
    slot.spotIdx = spotIdx;
    slot.name = preset.name;
    slot.color = preset.color;
    slot.accent = preset.accent;
    slot.x = spot.x;
    slot.z = spot.z;
    slot.age = 0;
    slot.respawnDelay = 0;

    slot.outerMat.color.setHex(preset.color);
    slot.outerMat.emissive.setHex(preset.color);
    slot.innerMat.color.setHex(preset.accent);
    slot.innerMat.emissive.setHex(preset.accent);
    slot.coreMat.emissive.setHex(preset.color);
    slot.beamMat.color.setHex(preset.color);
    slot.scanMat.color.setHex(preset.accent);
    slot.padMat.color.setHex(preset.color);
    slot.pulseMat.color.setHex(preset.accent);
    slot.orbMat.color.setHex(preset.accent);

    slot.group.position.set(spot.x, 0, spot.z);
    slot.group.scale.setScalar(0.01);
    slot.group.visible = true;

    this.spawnShockwave(spot.x, spot.z, preset.color, 0.45);
    this.spawnHoloBurst(spot.x, spot.z, preset.color, preset.accent, 12);
    return true;
  }

  private collectSlot(slot: HoloTargetSlot): FutureHoloHitEvent {
    this.hits += 1;
    const ev: FutureHoloHitEvent = {
      name: slot.name,
      color: slot.color,
      x: slot.x,
      z: slot.z,
      hits: this.hits,
    };
    this.spawnShockwave(slot.x, slot.z, slot.color, 0.56);
    this.spawnShockwave(slot.x, slot.z, 0xffffff, 0.34);
    this.spawnHoloBurst(slot.x, slot.z, slot.color, slot.accent, 28);

    slot.active = false;
    slot.spotIdx = -1;
    slot.group.visible = false;
    slot.respawnDelay = 0.85;
    return ev;
  }

  private syncParticleBuffers(): void {
    (this.pGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.pGeometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    (this.pGeometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.pGeometry.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
  }

  public update(
    dt: number,
    balls: readonly { x: number; z: number; canCollect: boolean }[]
  ): { hits: FutureHoloHitEvent[]; ended: boolean } {
    this.elapsed += dt;
    const hits: FutureHoloHitEvent[] = [];
    let ended = false;

    if (!this.active) {
      return { hits, ended };
    }

    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.reset();
      return { hits, ended: true };
    }

    // Animate sweeping dual-core holographic lasers
    for (let i = 0; i < this.lasers.length; i++) {
      const l = this.lasers[i];
      const sweepZ = Math.sin(this.elapsed * (1.7 + i * 0.55) + l.phase) * 2.55 - 0.35;
      l.group.position.z = sweepZ;
      l.group.rotation.y = Math.sin(this.elapsed * 2.1 + l.phase) * 0.14;
      const flicker = 0.55 + 0.35 * Math.abs(Math.sin(this.elapsed * 10.0 + l.phase));
      l.mat.opacity = flicker;
      l.coreMat.opacity = Math.min(1, flicker + 0.25);
    }

    // Animate dual-ring hexagonal energy platforms
    for (const pad of this.energyPads) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 7.2 + pad.phase);
      pad.ring.rotation.y += dt * 1.65;
      pad.outerRing.rotation.y -= dt * 1.25;
      pad.mat.opacity = 0.20 + pulse * 0.22;
      pad.ringMat.opacity = 0.68 + pulse * 0.30;
      pad.outerRingMat.opacity = 0.35 + (1 - pulse) * 0.45;
    }

    // Animate and check collision on holographic target portals
    for (const slot of this.targets) {
      if (!slot.active) {
        if (slot.respawnDelay > 0) {
          slot.respawnDelay -= dt;
          if (slot.respawnDelay <= 0 && this.timeLeft > 1.5) {
            this.spawnTarget(slot);
          }
        }
        continue;
      }

      slot.age += dt;
      const popScale = slot.age < 0.25 ? Math.min(1, slot.age / 0.25) : 1.0;
      const hoverY = 0.42 + Math.sin(this.elapsed * 5.6 + slot.slotIdx * 1.7) * 0.08;
      // Subtle sci-fi holographic flicker
      const holoFlicker = 0.88 + 0.12 * Math.sin(this.elapsed * 28 + slot.slotIdx * 5.3);

      slot.group.scale.setScalar(popScale);
      slot.outerRing.position.y = hoverY;
      slot.outerRing.rotation.x = this.elapsed * 2.4 + slot.slotIdx;
      slot.outerRing.rotation.y = this.elapsed * 2.0;
      slot.outerMat.emissiveIntensity = 2.35 * holoFlicker;

      slot.innerRing.position.y = hoverY;
      slot.innerRing.rotation.x = -this.elapsed * 3.1;
      slot.innerRing.rotation.z = this.elapsed * 2.6 + slot.slotIdx;
      slot.innerMat.emissiveIntensity = 2.7 * holoFlicker;

      slot.coreMesh.position.y = hoverY;
      slot.coreMesh.rotation.y += dt * 4.8;
      slot.coreMesh.rotation.x += dt * 2.8;
      const corePulse = 1.0 + Math.sin(this.elapsed * 9.0 + slot.slotIdx) * 0.12;
      slot.coreMesh.scale.setScalar(corePulse);

      // Rising holographic scan ring sweeping up the light beam
      const scanCycle = (this.elapsed * 1.15 + slot.slotIdx * 0.37) % 1;
      slot.scanRing.position.y = 0.08 + scanCycle * 1.48;
      const scanScale = 1.0 - scanCycle * 0.22;
      slot.scanRing.scale.setScalar(scanScale);
      slot.scanMat.opacity = Math.sin(scanCycle * Math.PI) * 0.92;

      // Orbiting neon energy satellites
      const orbAng = this.elapsed * 3.8 + slot.slotIdx * 1.9;
      const orbRad = 0.48;
      slot.orbA.position.set(Math.cos(orbAng) * orbRad, hoverY + Math.sin(orbAng * 2) * 0.12, Math.sin(orbAng) * orbRad);
      slot.orbB.position.set(
        Math.cos(orbAng + Math.PI) * orbRad,
        hoverY - Math.sin(orbAng * 2) * 0.12,
        Math.sin(orbAng + Math.PI) * orbRad
      );
      slot.orbA.rotation.y += dt * 5.0;
      slot.orbB.rotation.x += dt * 5.0;

      // Expanding neon ground ripple ring + rotating hex pad
      slot.padMesh.rotation.y -= dt * 2.6;
      const rippleCycle = (this.elapsed * 1.3 + slot.slotIdx * 0.25) % 1;
      slot.pulseRing.scale.setScalar(0.72 + rippleCycle * 1.28);
      slot.pulseMat.opacity = (1 - rippleCycle) * 0.85;

      const p = 0.5 + 0.5 * Math.sin(this.elapsed * 11 + slot.slotIdx * 2);
      slot.beamMat.opacity = (0.24 + p * 0.20) * holoFlicker;
      slot.padMat.opacity = 0.78 + p * 0.22;

      if (slot.age >= 0.15) {
        for (const ball of balls) {
          if (!ball.canCollect) continue;
          const dx = ball.x - slot.x;
          const dz = ball.z - slot.z;
          if (dx * dx + dz * dz <= HOLO_PICKUP_RADIUS * HOLO_PICKUP_RADIUS) {
            hits.push(this.collectSlot(slot));
            break;
          }
        }
      }
    }

    // Continuous rising holographic neon motes from active portals & energy pads
    this.ambientEmitAccum += dt;
    while (this.ambientEmitAccum >= 0.045) {
      this.ambientEmitAccum -= 0.045;
      for (const slot of this.targets) {
        if (!slot.active) continue;
        this.spawnHoloOrbitMote(slot.x, slot.z, Math.random() < 0.65 ? slot.color : slot.accent);
      }
      // Subtle ambient mote from one energy pad per tick
      const pad = this.energyPads[Math.floor(Math.random() * this.energyPads.length)];
      if (pad) {
        this.spawnHoloOrbitMote(pad.x, pad.z, pad.color);
      }
    }

    // Update expanding shockwave rings
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.age += dt;
      const t = sw.age / sw.maxAge;
      if (t >= 1) {
        sw.active = false;
        sw.mesh.visible = false;
      } else {
        const easeOut = 1 - (1 - t) * (1 - t);
        sw.mesh.scale.setScalar(0.45 + easeOut * 2.45);
        sw.mat.opacity = (1 - t) * 0.92;
      }
    }

    // Update pooled holographic neon particles
    for (let i = 0; i < MAX_HOLO_PARTICLES; i++) {
      const p = this.holoParticles[i];
      const i3 = i * 3;
      if (!p.active) {
        this.pPositions[i3 + 1] = -10;
        this.pSizes[i] = 0;
        this.pAlphas[i] = 0;
        continue;
      }
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        this.pPositions[i3 + 1] = -10;
        this.pSizes[i] = 0;
        this.pAlphas[i] = 0;
        continue;
      }

      const life = p.age / p.maxAge;
      if (p.isOrbit) {
        p.swirlAngle += p.swirlSpeed * dt;
        const rad = p.swirlRadius * (1.0 - life * 0.32);
        p.x = p.centerX + Math.cos(p.swirlAngle) * rad;
        p.z = p.centerZ + Math.sin(p.swirlAngle) * rad;
        p.y += p.vy * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vx *= 0.96;
        p.vz *= 0.96;
        p.vy -= 2.2 * dt;
      }

      const fade = life < 0.15 ? life / 0.15 : 1.0 - (life - 0.15) / 0.85;
      this.pPositions[i3] = p.x;
      this.pPositions[i3 + 1] = p.y;
      this.pPositions[i3 + 2] = p.z;
      this.pColors[i3] = p.r;
      this.pColors[i3 + 1] = p.g;
      this.pColors[i3 + 2] = p.b;
      this.pSizes[i] = p.size * (0.75 + 0.45 * fade);
      this.pAlphas[i] = Math.max(0, fade);
    }
    this.syncParticleBuffers();

    return { hits, ended };
  }
}
