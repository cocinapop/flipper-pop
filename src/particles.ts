import * as THREE from 'three';

type AdditiveKind = 'fire' | 'heat' | 'spark';

interface AdditiveParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  r: number;
  g: number;
  b: number;
  seed: number;
  kind: AdditiveKind;
}

interface SteamParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  r: number;
  g: number;
  b: number;
  maxAlpha: number;
  seed: number;
}

const MAX_ADDITIVE = 360;
const MAX_STEAM = 140;

// Center of the 3-bumper griddle cluster on the playfield
const GRIDDLE_CENTER_X = -0.28;
const GRIDDLE_CENTER_Z = -1.42;

export class KitchenParticles {
  public readonly group: THREE.Group;
  public readonly points: THREE.Points;
  public readonly steamPoints: THREE.Points;

  private readonly addParticles: AdditiveParticle[] = [];
  private readonly addPositions: Float32Array;
  private readonly addColors: Float32Array;
  private readonly addSizes: Float32Array;
  private readonly addSeeds: Float32Array;
  private readonly addGeometry: THREE.BufferGeometry;
  private readonly addMaterial: THREE.ShaderMaterial;
  private addCursor = 0;

  private readonly steamParticles: SteamParticle[] = [];
  private readonly steamPositions: Float32Array;
  private readonly steamColors: Float32Array;
  private readonly steamSizes: Float32Array;
  private readonly steamAlphas: Float32Array;
  private readonly steamSeeds: Float32Array;
  private readonly steamGeometry: THREE.BufferGeometry;
  private readonly steamMaterial: THREE.ShaderMaterial;
  private steamCursor = 0;

  private readonly tmpColor = new THREE.Color();

  constructor() {
    this.group = new THREE.Group();

    // === 1. Additive Heat / Ember / Fire / Spark Pool ===
    this.addPositions = new Float32Array(MAX_ADDITIVE * 3);
    this.addColors = new Float32Array(MAX_ADDITIVE * 3);
    this.addSizes = new Float32Array(MAX_ADDITIVE);
    this.addSeeds = new Float32Array(MAX_ADDITIVE);

    for (let i = 0; i < MAX_ADDITIVE; i++) {
      this.addParticles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 1,
        size: 0,
        r: 1,
        g: 1,
        b: 1,
        seed: 0,
        kind: 'spark',
      });
      this.addPositions[i * 3 + 1] = -10;
    }

    this.addGeometry = new THREE.BufferGeometry();
    this.addGeometry.setAttribute('position', new THREE.BufferAttribute(this.addPositions, 3));
    this.addGeometry.setAttribute('color', new THREE.BufferAttribute(this.addColors, 3));
    this.addGeometry.setAttribute('aSize', new THREE.BufferAttribute(this.addSizes, 1));
    this.addGeometry.setAttribute('aSeed', new THREE.BufferAttribute(this.addSeeds, 1));

    this.addMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: `
        attribute float aSize;
        attribute float aSeed;
        varying vec3 vColor;
        varying float vSeed;
        void main() {
          vColor = color;
          vSeed = aSeed;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (380.0 / max(-mvPos.z, 1.0)), 2.5, 48.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vSeed;
        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;
          // Crisp hot core + soft warm halo for sizzle heat embers and sparks
          float core = smoothstep(0.32, 0.0, d);
          float halo = pow(1.0 - d * 2.0, 2.0);
          float alpha = clamp(core * 0.72 + halo * 0.58, 0.0, 1.0);
          vec3 col = vColor + vec3(core * 0.28);
          gl_FragColor = vec4(col, alpha * 0.94);
        }
      `,
    });

    this.points = new THREE.Points(this.addGeometry, this.addMaterial);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;

    // === 2. Soft Alpha-Blended Cooking Steam Pool ===
    this.steamPositions = new Float32Array(MAX_STEAM * 3);
    this.steamColors = new Float32Array(MAX_STEAM * 3);
    this.steamSizes = new Float32Array(MAX_STEAM);
    this.steamAlphas = new Float32Array(MAX_STEAM);
    this.steamSeeds = new Float32Array(MAX_STEAM);

    for (let i = 0; i < MAX_STEAM; i++) {
      this.steamParticles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        maxAge: 1,
        size: 0,
        r: 0.94,
        g: 0.95,
        b: 0.97,
        maxAlpha: 0.46,
        seed: 0,
      });
      this.steamPositions[i * 3 + 1] = -10;
    }

    this.steamGeometry = new THREE.BufferGeometry();
    this.steamGeometry.setAttribute('position', new THREE.BufferAttribute(this.steamPositions, 3));
    this.steamGeometry.setAttribute('color', new THREE.BufferAttribute(this.steamColors, 3));
    this.steamGeometry.setAttribute('aSize', new THREE.BufferAttribute(this.steamSizes, 1));
    this.steamGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.steamAlphas, 1));
    this.steamGeometry.setAttribute('aSeed', new THREE.BufferAttribute(this.steamSeeds, 1));

    this.steamMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexColors: true,
      vertexShader: `
        attribute float aSize;
        attribute float aAlpha;
        attribute float aSeed;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSeed;
        void main() {
          vColor = color;
          vAlpha = aAlpha;
          vSeed = aSeed;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * (420.0 / max(-mvPos.z, 1.0)), 3.0, 86.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSeed;
        void main() {
          vec2 p = gl_PointCoord - vec2(0.5);
          float ang = vSeed * 6.28318;
          float c = cos(ang);
          float s = sin(ang);
          vec2 rp = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
          // Organic billowy 3-lobe steam puff silhouette
          float d1 = length(rp - vec2(0.06, -0.04));
          float d2 = length(rp - vec2(-0.08, 0.05));
          float d3 = length(rp);
          float d = min(min(d1, d2) * 1.15, d3);
          if (d > 0.48) discard;
          float soft = 1.0 - smoothstep(0.05, 0.48, d);
          float alpha = pow(soft, 1.45) * vAlpha;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
    });

    this.steamPoints = new THREE.Points(this.steamGeometry, this.steamMaterial);
    this.steamPoints.frustumCulled = false;
    this.steamPoints.renderOrder = 2;

    this.group.add(this.steamPoints, this.points);
  }

  private allocAdditive(): AdditiveParticle {
    const p = this.addParticles[this.addCursor];
    this.addCursor = (this.addCursor + 1) % MAX_ADDITIVE;
    return p;
  }

  private allocSteam(): SteamParticle {
    const p = this.steamParticles[this.steamCursor];
    this.steamCursor = (this.steamCursor + 1) % MAX_STEAM;
    return p;
  }

  spawnFireBurst(x: number, y: number, z: number, count = 14): void {
    for (let i = 0; i < count; i++) {
      const p = this.allocAdditive();
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.55 + Math.random() * 2.1;
      p.active = true;
      p.kind = 'fire';
      p.x = x + (Math.random() - 0.5) * 0.24;
      p.y = y + 0.16 + Math.random() * 0.14;
      p.z = z + (Math.random() - 0.5) * 0.24;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.5 + Math.random() * 2.2;
      p.vz = Math.sin(ang) * spd;
      p.age = 0;
      p.maxAge = 0.28 + Math.random() * 0.28;
      p.size = 0.40 + Math.random() * 0.38;
      p.seed = Math.random();
      const hot = Math.random();
      p.r = 1.0;
      p.g = 0.35 + hot * 0.55;
      p.b = 0.06 + hot * 0.14;
    }
  }

  /**
   * Soft, rising, semi-transparent white/light-gray cooking steam puffs.
   * Uses alpha blending (NormalBlending) so steam stays atmospheric without obscuring the ball.
   */
  spawnSteamPuff(x: number, y: number, z: number, count = 8, maxAlpha = 0.46): void {
    for (let i = 0; i < count; i++) {
      const p = this.allocSteam();
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.18 + Math.random() * 0.52;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.34;
      p.y = y + 0.22 + Math.random() * 0.16;
      p.z = z + (Math.random() - 0.5) * 0.34;
      p.vx = Math.cos(ang) * spd;
      p.vy = 0.92 + Math.random() * 0.98;
      p.vz = Math.sin(ang) * spd - 0.16;
      p.age = 0;
      p.maxAge = 0.62 + Math.random() * 0.54;
      p.size = 0.85 + Math.random() * 0.68;
      p.seed = Math.random();
      p.maxAlpha = maxAlpha * (0.80 + Math.random() * 0.30);
      // Warm white to soft light-gray steam tint
      const shade = 0.86 + Math.random() * 0.13;
      p.r = Math.min(1, shade + 0.02);
      p.g = shade;
      p.b = Math.min(1, shade + 0.01);
    }
  }

  /**
   * Small crisp warm orange/amber/red heat & sizzle ember particles rising over the griddle.
   */
  spawnHeatEmbers(x: number, y: number, z: number, count = 14, spread = 0.34): void {
    for (let i = 0; i < count; i++) {
      const p = this.allocAdditive();
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * spread;
      const spd = 0.55 + Math.random() * 1.75;
      p.active = true;
      p.kind = 'heat';
      p.x = x + Math.cos(ang) * rad;
      p.y = y + 0.16 + Math.random() * 0.18;
      p.z = z + Math.sin(ang) * rad;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.55 + Math.random() * 2.25;
      p.vz = Math.sin(ang) * spd;
      p.age = 0;
      p.maxAge = 0.36 + Math.random() * 0.38;
      p.size = 0.26 + Math.random() * 0.28;
      p.seed = Math.random();
      const tone = Math.random();
      if (tone < 0.38) {
        // Warm bright amber-gold
        p.r = 1.0;
        p.g = 0.68 + Math.random() * 0.2;
        p.b = 0.12;
      } else if (tone < 0.78) {
        // Hot sizzle orange
        p.r = 1.0;
        p.g = 0.38 + Math.random() * 0.18;
        p.b = 0.04;
      } else {
        // Glowing ember red-orange
        p.r = 1.0;
        p.g = 0.18 + Math.random() * 0.12;
        p.b = 0.04;
      }
    }
  }

  /**
   * Combined griddle sizzle burst triggered on center bumper hits:
   * - Rising soft white/light-gray steam puffs directly above the hit bumper
   * - Crisp warm orange/amber/red heat/ember sizzle particles above the hit bumper
   * - Subtle secondary steam wisps & heat sparks across the center griddle zone
   */
  spawnGriddleBurst(x: number, y: number, z: number, intensity = 1.0): void {
    const scale = Math.max(0.6, Math.min(1.6, intensity));
    const steamCount = Math.round(8 * scale);
    const heatCount = Math.round(14 * scale);

    // Direct burst above hit center bumper
    this.spawnSteamPuff(x, y + 0.08, z, steamCount, 0.38);
    this.spawnHeatEmbers(x, y + 0.04, z, heatCount, 0.32);

    // Subtle atmospheric sizzle across the broader center griddle area
    const griddleSteam = Math.max(3, Math.round(4 * scale));
    const griddleEmbers = Math.max(5, Math.round(7 * scale));
    for (let i = 0; i < griddleSteam; i++) {
      const gx = GRIDDLE_CENTER_X + (Math.random() - 0.5) * 1.55;
      const gz = GRIDDLE_CENTER_Z + (Math.random() - 0.5) * 1.35;
      this.spawnSteamPuff(gx, y, gz, 1, 0.28);
    }
    this.spawnHeatEmbers(GRIDDLE_CENTER_X, y + 0.02, GRIDDLE_CENTER_Z, griddleEmbers, 0.85);
  }

  /**
   * Extra lively sparks & warm griddle sizzle triggered whenever Charlie and Tali banter/argue!
   */
  spawnBanterSparks(
    x: number,
    y: number,
    z: number,
    speaker: 'CHARLIE' | 'TALI' | 'BOTH',
    count = 16
  ): void {
    const palette =
      speaker === 'CHARLIE'
        ? [0xff7b00, 0xffd000, 0xff3b00]
        : speaker === 'TALI'
          ? [0x00f5d4, 0xff2e93, 0xffae00]
          : [0xff7b00, 0x00f5d4, 0xffe033, 0xff2e93];

    for (let i = 0; i < count; i++) {
      const p = this.allocAdditive();
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * 0.78;
      const spd = 1.15 + Math.random() * 2.65;
      const hex = palette[i % palette.length];
      this.tmpColor.setHex(hex);
      p.active = true;
      p.kind = 'spark';
      p.x = x + Math.cos(ang) * rad;
      p.y = y + 0.14 + Math.random() * 0.12;
      p.z = z + Math.sin(ang) * rad;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.65 + Math.random() * 2.35;
      p.vz = Math.sin(ang) * spd;
      p.age = 0;
      p.maxAge = 0.26 + Math.random() * 0.26;
      p.size = 0.22 + Math.random() * 0.22;
      p.seed = Math.random();
      p.r = Math.min(1, this.tmpColor.r * 1.18);
      p.g = Math.min(1, this.tmpColor.g * 1.18);
      p.b = Math.min(1, this.tmpColor.b * 1.18);
    }

    // Light atmospheric steam & ember accent across the center griddle
    this.spawnSteamPuff(x, y + 0.06, z, 3, 0.28);
    this.spawnHeatEmbers(x, y + 0.04, z, 6, 0.65);
  }

  spawnNeonSparks(x: number, y: number, z: number, hexColor: number, count = 12): void {
    this.tmpColor.setHex(hexColor);
    const cr = Math.min(1, this.tmpColor.r * 1.25);
    const cg = Math.min(1, this.tmpColor.g * 1.25);
    const cb = Math.min(1, this.tmpColor.b * 1.25);
    for (let i = 0; i < count; i++) {
      const p = this.allocAdditive();
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 2.8;
      p.active = true;
      p.kind = 'spark';
      p.x = x;
      p.y = y + 0.18;
      p.z = z;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.2 + Math.random() * 2.0;
      p.vz = Math.sin(ang) * spd;
      p.age = 0;
      p.maxAge = 0.24 + Math.random() * 0.24;
      p.size = 0.30 + Math.random() * 0.28;
      p.seed = Math.random();
      p.r = cr;
      p.g = cg;
      p.b = cb;
    }
  }

  /**
   * Bright metallic rail sparks (incandescent white-gold, chrome-silver, electric amber)
   * spraying tangentially off the steel kitchen ramps, scaled by ball speed!
   */
  spawnMetallicRampSparks(
    x: number,
    y: number,
    z: number,
    tangX: number,
    tangY: number,
    tangZ: number,
    speedNorm: number,
    count?: number
  ): void {
    const s = Math.max(0.25, Math.min(1.0, speedNorm));
    const n = count ?? Math.round(5 + s * 11);
    const velScale = 1.35 + s * 2.35;

    for (let i = 0; i < n; i++) {
      const p = this.allocAdditive();
      const sideAng = Math.random() * Math.PI * 2;
      const spread = (0.38 + Math.random() * 0.95) * (0.75 + s * 0.65);
      const backSpd = (1.1 + Math.random() * 2.2) * velScale;

      p.active = true;
      p.kind = 'spark';
      p.x = x + (Math.random() - 0.5) * 0.12;
      p.y = y + 0.04 + Math.random() * 0.08;
      p.z = z + (Math.random() - 0.5) * 0.12;
      // Spray opposite the ramp travel tangent with lively outward scatter & upward kick
      p.vx = -tangX * backSpd + Math.cos(sideAng) * spread;
      p.vy = Math.max(0.7, -tangY * backSpd * 0.35 + 1.05 + Math.random() * (1.45 + s * 1.1));
      p.vz = -tangZ * backSpd + Math.sin(sideAng) * spread;
      p.age = 0;
      p.maxAge = 0.22 + Math.random() * (0.20 + s * 0.16);
      p.size = (0.24 + Math.random() * 0.26) * (0.85 + s * 0.45);
      p.seed = Math.random();

      const tone = Math.random();
      if (tone < 0.42) {
        // Hot incandescent white-gold metallic core spark
        p.r = 1.0;
        p.g = 0.95 + Math.random() * 0.05;
        p.b = 0.72 + Math.random() * 0.25;
      } else if (tone < 0.74) {
        // Brilliant chrome-silver / cyan-white steel flash
        p.r = 0.88 + Math.random() * 0.12;
        p.g = 0.94 + Math.random() * 0.06;
        p.b = 1.0;
      } else {
        // Bright electric gold-amber friction spark
        p.r = 1.0;
        p.g = 0.72 + Math.random() * 0.22;
        p.b = 0.18 + Math.random() * 0.18;
      }
    }
  }

  /**
   * Festive multi-sparkle burst when collecting a glowing ingredient during "Lluvia de ingredientes".
   */
  spawnIngredientBurst(x: number, y: number, z: number, hexColor: number, combo = 1): void {
    const count = Math.min(28, 14 + combo * 3);
    this.spawnNeonSparks(x, y, z, hexColor, count);
    this.spawnNeonSparks(x, y + 0.08, z, 0xfff4a8, Math.min(14, 6 + combo * 2));
  }

  update(dt: number): void {
    // 1. Update additive heat/ember/fire/spark pool
    let addDirty = false;
    for (let i = 0; i < MAX_ADDITIVE; i++) {
      const p = this.addParticles[i];
      if (!p.active) continue;
      addDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        this.addPositions[i * 3 + 1] = -10;
        this.addSizes[i] = 0;
        continue;
      }
      const t = p.age / p.maxAge;
      if (p.kind === 'spark') {
        p.vy -= 5.8 * dt;
        p.vx *= 0.985;
        p.vz *= 0.985;
      } else if (p.kind === 'heat') {
        // Rising heat embers flutter gently as they float up and cool
        p.vy -= 1.85 * dt;
        p.vx += Math.sin(p.age * 16.0 + p.seed * 6.28) * 0.65 * dt;
        p.vz += Math.cos(p.age * 14.0 + p.seed * 6.28) * 0.65 * dt;
        p.vx *= 0.96;
        p.vz *= 0.96;
      } else {
        p.vy -= 1.2 * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const fade = 1.0 - t;
      const flicker = p.kind === 'heat' || p.kind === 'spark'
        ? 0.82 + 0.18 * Math.sin(p.age * 38.0 + p.seed * 12.0)
        : 1.0;
      const intensity = fade * flicker;

      this.addPositions[i * 3] = p.x;
      this.addPositions[i * 3 + 1] = p.y;
      this.addPositions[i * 3 + 2] = p.z;
      this.addColors[i * 3] = p.r * intensity;
      this.addColors[i * 3 + 1] = p.g * intensity;
      this.addColors[i * 3 + 2] = p.b * intensity;
      this.addSizes[i] = p.size * (p.kind === 'heat' ? 0.55 + fade * 0.65 : fade);
      this.addSeeds[i] = p.seed;
    }

    if (addDirty) {
      this.addGeometry.attributes.position.needsUpdate = true;
      this.addGeometry.attributes.color.needsUpdate = true;
      this.addGeometry.attributes.aSize.needsUpdate = true;
      this.addGeometry.attributes.aSeed.needsUpdate = true;
    }

    // 2. Update soft alpha-blended cooking steam pool
    let steamDirty = false;
    for (let i = 0; i < MAX_STEAM; i++) {
      const p = this.steamParticles[i];
      if (!p.active) continue;
      steamDirty = true;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        this.steamPositions[i * 3 + 1] = -10;
        this.steamSizes[i] = 0;
        this.steamAlphas[i] = 0;
        continue;
      }
      const t = p.age / p.maxAge;
      // Gentle rising thermal curl & drag
      p.vx += Math.sin(p.age * 4.5 + p.seed * 6.28) * 0.35 * dt;
      p.vz += Math.cos(p.age * 4.0 + p.seed * 6.28) * 0.35 * dt;
      p.vx *= 0.965;
      p.vz *= 0.965;
      p.vy *= 0.988;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      // Smooth fade-in (first 16%) then graceful dissipation
      const fadeIn = Math.min(1.0, t / 0.16);
      const fadeOut = Math.pow(1.0 - t, 1.35);
      const alpha = p.maxAlpha * fadeIn * fadeOut;

      this.steamPositions[i * 3] = p.x;
      this.steamPositions[i * 3 + 1] = p.y;
      this.steamPositions[i * 3 + 2] = p.z;
      this.steamColors[i * 3] = p.r;
      this.steamColors[i * 3 + 1] = p.g;
      this.steamColors[i * 3 + 2] = p.b;
      this.steamSizes[i] = p.size * (0.62 + t * 1.18);
      this.steamAlphas[i] = alpha;
      this.steamSeeds[i] = p.seed;
    }

    if (steamDirty) {
      this.steamGeometry.attributes.position.needsUpdate = true;
      this.steamGeometry.attributes.color.needsUpdate = true;
      this.steamGeometry.attributes.aSize.needsUpdate = true;
      this.steamGeometry.attributes.aAlpha.needsUpdate = true;
      this.steamGeometry.attributes.aSeed.needsUpdate = true;
    }
  }

  dispose(): void {
    this.addGeometry.dispose();
    this.addMaterial.dispose();
    this.steamGeometry.dispose();
    this.steamMaterial.dispose();
  }
}
