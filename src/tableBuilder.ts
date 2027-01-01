import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  BALL_LOCK_POS,
  BALL_RADIUS,
  BUMPERS,
  CART_TRACK_Z,
  DRAIN_BARRIER_POS,
  FLIPPER_LEFT_PIVOT,
  FLIPPER_RIGHT_PIVOT,
  INSERT_ARROWS,
  PLAYFIELD_CENTER_X,
  PLAYFIELD_LEFT,
  PLAYFIELD_POTS,
  PLAYFIELD_RIGHT,
  RAMP_ENTRIES,
  SCOOP_HOLES,
  SERVICE_LAMPS,
  SHOOTER_CENTER_X,
  SHOOTER_DIVIDER_X,
  SKILLET_POP_POS,
  SLINGSHOTS,
  STANDUP_TARGETS,
  TABLE_LENGTH,
  TABLE_TILT_RAD,
  TABLE_WIDTH,
  TOP_ROLLOVERS,
  UPPER_FLIPPER_LEFT_PIVOT,
  UPPER_FLIPPER_RIGHT_PIVOT,
} from './layout';
import type { ScoopHoleId, TargetZoneId } from './types';

export interface BumperVisual {
  group: THREE.Group;
  topper: THREE.Group;
  propKind: 'skillet' | 'pizza' | 'burger';
  domeMats: THREE.MeshStandardMaterial[];
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  flash: number;
  spinVel: number;
  bouncePhase: number;
}

export interface TargetVisual {
  mat: THREE.MeshStandardMaterial;
  mesh: THREE.Mesh;
  propGroup: THREE.Group;
  flash: number;
  wobble: number;
  baseColor: THREE.Color;
}

export interface ScoopVisual {
  id: ScoopHoleId;
  outerRingMat: THREE.MeshStandardMaterial;
  vortexRing: THREE.Mesh;
  vortexMat: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  flash: number;
}

export interface SizzlePotVisual {
  group: THREE.Group;
  lid: THREE.Mesh;
  x: number;
  z: number;
  phase: number;
  rattle: number;
}

export interface BallLockVisual {
  group: THREE.Group;
  potBodyGroup: THREE.Group;
  valveMesh: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  bandMat: THREE.MeshStandardMaterial;
  ledMats: THREE.MeshStandardMaterial[];
  storedBallMeshes: THREE.Mesh[];
  storedBallsGroup: THREE.Group;
  statusCanvas: HTMLCanvasElement;
  statusCtx: CanvasRenderingContext2D;
  statusTex: THREE.CanvasTexture;
  statusMat: THREE.MeshStandardMaterial;
  lastStatusKey: string;
}

export interface SkilletPopVisual {
  group: THREE.Group;
  panGroup: THREE.Group;
  hatchMat: THREE.MeshStandardMaterial;
  oilMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  gasFlameGroup: THREE.Group;
  gasFlameMat: THREE.MeshBasicMaterial;
}

export interface DrainBarrierVisual {
  group: THREE.Group;
  barrierGroup: THREE.Group;
  slotMat: THREE.MeshStandardMaterial;
  beamMat: THREE.MeshStandardMaterial;
  shieldMat: THREE.MeshStandardMaterial;
  capMats: THREE.MeshStandardMaterial[];
}

export interface BuiltTable {
  cabinetGroup: THREE.Group;
  playfieldRoot: THREE.Group;
  deckMat: THREE.MeshPhysicalMaterial;
  ballMeshes: THREE.Mesh[];
  ballMats: THREE.MeshStandardMaterial[];
  ballShadows: THREE.Mesh[];
  leftFlipperPivot: THREE.Group;
  rightFlipperPivot: THREE.Group;
  upperLeftFlipperPivot: THREE.Group;
  upperRightFlipperPivot: THREE.Group;
  leftFlipperAccentMats: THREE.MeshStandardMaterial[];
  rightFlipperAccentMats: THREE.MeshStandardMaterial[];
  plungerMesh: THREE.Group;
  plungerSpring: THREE.Mesh;
  foodCartGroup: THREE.Group;
  cartChefHat: THREE.Group;
  bumperVisuals: Map<string, BumperVisual>;
  slingVisuals: Map<string, { mat: THREE.MeshStandardMaterial; mesh: THREE.Mesh; flash: number }>;
  targetVisuals: Map<string, TargetVisual>;
  scoopVisuals: Map<ScoopHoleId, ScoopVisual>;
  scoopTunnelMat: THREE.MeshStandardMaterial;
  serviceLampMats: THREE.MeshStandardMaterial[];
  sizzlePots: SizzlePotVisual[];
  bouncingSigns: THREE.Group[];
  insertVisuals: Map<TargetZoneId, THREE.MeshStandardMaterial>;
  insertChevronGroups: Map<TargetZoneId, THREE.MeshStandardMaterial[]>;
  targetBeaconGroup: THREE.Group;
  targetBeaconRing: THREE.Mesh;
  targetBeaconRingMat: THREE.MeshStandardMaterial;
  targetBeaconArrow: THREE.Group;
  targetBeaconArrowMat: THREE.MeshStandardMaterial;
  skillShotBeaconGroup: THREE.Group;
  skillShotRingMat: THREE.MeshStandardMaterial;
  skillShotPillarMat: THREE.MeshStandardMaterial;
  dessertBeaconGroup: THREE.Group;
  dessertBeaconMat: THREE.MeshStandardMaterial;
  dessertGateMat: THREE.MeshStandardMaterial;
  dessertRailMat: THREE.MeshStandardMaterial;
  leftRampHoopMats: THREE.MeshStandardMaterial[];
  rightRampHoopMats: THREE.MeshStandardMaterial[];
  crazyRampSpinners: THREE.Group[];
  crazyRampPennants: THREE.Mesh[];
  crazyRampSignMat: THREE.MeshStandardMaterial;
  crazyRampSpiralMat: THREE.MeshStandardMaterial;
  rampGateArchMats: THREE.MeshStandardMaterial[];
  rampRibbonMats: THREE.MeshPhysicalMaterial[];
  ballLockVisual: BallLockVisual;
  skilletVisual: SkilletPopVisual;
  drainBarrierVisual: DrainBarrierVisual;
  cabinetLedMats: THREE.MeshStandardMaterial[];
  chaserBulbs: THREE.MeshStandardMaterial[];
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  bumperGlowLight: THREE.PointLight;
  lowerGlowLight: THREE.PointLight;
  rimLight: THREE.DirectionalLight;
  griddleGlowMat: THREE.ShaderMaterial;
  transliteMat: THREE.MeshStandardMaterial;
  dmdPivotGroup: THREE.Group;
  dmdMat: THREE.MeshStandardMaterial;
  serviceDmdMat: THREE.MeshStandardMaterial;
  dmdWorldCenter: THREE.Vector3;
  coinIntroGroup: THREE.Group;
  introHandGroup: THREE.Group;
  introCoinMesh: THREE.Group;
  coinSlotMat: THREE.MeshStandardMaterial;
  texturesToWarm: THREE.Texture[];
  rampCurves: Map<'left_ramp' | 'right_ramp', THREE.CatmullRomCurve3>;
  rampRailGroups: THREE.Group[];
}

function createContactShadowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: { uOpacity: { value: 0.58 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float alpha = (1.0 - smoothstep(0.15, 1.0, d)) * uOpacity;
        gl_FragColor = vec4(0.01, 0.01, 0.03, alpha);
      }
    `,
  });
}

function createGlassSheenMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        // Subtle crisp diagonal arcade glass reflections — zero milky wash or glare
        float diag1 = abs((vUv.x * 0.85 + vUv.y * 0.52) - 0.82);
        float streak1 = smoothstep(0.09, 0.0, diag1) * 0.042;
        float diag2 = abs((vUv.x * 0.85 + vUv.y * 0.52) - 0.44);
        float streak2 = smoothstep(0.045, 0.0, diag2) * 0.022;
        // Subtle edge bevel sheen
        float edgeX = smoothstep(0.44, 0.5, abs(vUv.x - 0.5));
        float edgeY = smoothstep(0.45, 0.5, abs(vUv.y - 0.5));
        float rim = max(edgeX, edgeY) * 0.04;
        float alpha = clamp(streak1 + streak2 + rim, 0.0, 0.075);
        gl_FragColor = vec4(0.86, 0.94, 1.0, alpha);
      }
    `,
  });
}

function createGriddleGlowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    uniforms: {
      uHeat: { value: 0.16 },
      uTime: { value: 0.0 },
      uColor: { value: new THREE.Color(0xff6b1a) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uHeat;
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        if (d > 1.0) discard;
        // Soft pulsing warm griddle glow with subtle concentric heat shimmer rings
        float shimmer = 0.92 + 0.08 * sin(d * 14.0 - uTime * 9.0);
        float core = pow(1.0 - smoothstep(0.0, 1.0, d), 2.1);
        float alpha = clamp(core * uHeat * shimmer, 0.0, 0.62);
        vec3 col = mix(uColor, vec3(1.0, 0.88, 0.45), core * 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function buildBumperTopper(kind: 'skillet' | 'pizza' | 'burger'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'skillet') {
    // Cast-iron sizzling frying pan + sunny-side-up egg
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e2028, metalness: 0.78, roughness: 0.35 });
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.08, 20), ironMat);
    pan.position.y = 0.05;
    pan.castShadow = true;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.34), ironMat);
    handle.position.set(0, 0.07, 0.42);
    handle.rotation.x = -0.18;
    const eggWhite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.22, 0.025, 16),
      new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.28 })
    );
    eggWhite.position.set(0.02, 0.095, -0.02);
    const eggYolk = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffa800,
        emissive: 0xff6a00,
        emissiveIntensity: 0.35,
        roughness: 0.15,
      })
    );
    eggYolk.scale.set(1, 0.55, 1);
    eggYolk.position.set(0.02, 0.125, -0.02);
    g.add(pan, handle, eggWhite, eggYolk);
  } else if (kind === 'pizza') {
    // Spinning pepperoni pizza topper
    const crust = new THREE.Mesh(
      new THREE.TorusGeometry(0.30, 0.055, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xd98a38, roughness: 0.6 })
    );
    crust.rotation.x = Math.PI / 2;
    crust.position.y = 0.06;
    const cheese = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.04, 22),
      new THREE.MeshStandardMaterial({ color: 0xffcf33, emissive: 0xff9900, emissiveIntensity: 0.22, roughness: 0.35 })
    );
    cheese.position.y = 0.05;
    g.add(crust, cheese);
    const pepMat = new THREE.MeshStandardMaterial({ color: 0xcc1828, roughness: 0.32 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = i % 2 === 0 ? 0.17 : 0.10;
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10), pepMat);
      pep.position.set(Math.cos(a) * r, 0.078, Math.sin(a) * r);
      g.add(pep);
    }
  } else {
    // Bouncing mega burger topper
    const bunMat = new THREE.MeshStandardMaterial({ color: 0xe69438, roughness: 0.52 });
    const pattyMat = new THREE.MeshStandardMaterial({ color: 0x4d2212, roughness: 0.72 });
    const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xffcc00, emissive: 0xff9900, emissiveIntensity: 0.2, roughness: 0.3 });
    const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x2de056, roughness: 0.45 });

    const botBun = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.06, 18), bunMat);
    botBun.position.y = 0.03;
    const patty = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.075, 18), pattyMat);
    patty.position.y = 0.095;
    const cheese = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.42), cheeseMat);
    cheese.position.y = 0.145;
    cheese.rotation.y = Math.PI / 4;
    const lettuce = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.035, 12), lettuceMat);
    lettuce.position.y = 0.17;
    const topBun = new THREE.Mesh(new THREE.SphereGeometry(0.265, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), bunMat);
    topBun.scale.set(1, 0.65, 1);
    topBun.position.y = 0.18;
    g.add(botBun, patty, cheese, lettuce, topBun);
  }
  return g;
}

function buildTargetProp(kind: 'ketchup' | 'mustard' | 'chili' | 'slice' | 'donut' | 'cheese'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'ketchup' || kind === 'mustard') {
    const col = kind === 'ketchup' ? 0xe6192e : 0xffc800;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.085, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.28 })
    );
    body.position.y = 0.12;
    const nozzle = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 })
    );
    nozzle.position.y = 0.29;
    g.add(body, nozzle);
  } else if (kind === 'chili') {
    const pepper = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.30, 10),
      new THREE.MeshStandardMaterial({ color: 0x25e64d, emissive: 0x10b830, emissiveIntensity: 0.35, roughness: 0.25 })
    );
    pepper.position.y = 0.16;
    pepper.rotation.z = 0.28;
    g.add(pepper);
  } else if (kind === 'slice') {
    const wedge = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.26, 3),
      new THREE.MeshStandardMaterial({ color: 0xffb703, emissive: 0xff7700, emissiveIntensity: 0.3, roughness: 0.32 })
    );
    wedge.position.y = 0.15;
    wedge.rotation.x = Math.PI;
    g.add(wedge);
  } else if (kind === 'donut') {
    const donut = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.055, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0xff4da6, emissive: 0xff1a8c, emissiveIntensity: 0.38, roughness: 0.25 })
    );
    donut.position.y = 0.16;
    g.add(donut);
  } else {
    const cheese = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.16, 3),
      new THREE.MeshStandardMaterial({ color: 0xffd60a, emissive: 0xffaa00, emissiveIntensity: 0.28, roughness: 0.32 })
    );
    cheese.position.y = 0.12;
    g.add(cheese);
  }
  return g;
}

function buildCoinIntroRig(handModel: THREE.Group): {
  coinIntroGroup: THREE.Group;
  introHandGroup: THREE.Group;
  introCoinMesh: THREE.Group;
} {
  const coinIntroGroup = new THREE.Group();
  coinIntroGroup.visible = false;

  // Realistic sculpted 3D hand + forearm + arcade jacket sleeve loaded from Blender GLB
  const introHandGroup = new THREE.Group();
  const handClone = handModel.clone();
  handClone.scale.setScalar(1.08);
  handClone.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  introHandGroup.add(handClone);
  coinIntroGroup.add(introHandGroup);

  // Detailed beveled golden arcade token with inner rim & embossed center emblem
  const introCoinMesh = new THREE.Group();
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xffd54f,
    emissive: 0xff9f00,
    emissiveIntensity: 0.38,
    metalness: 0.96,
    roughness: 0.14,
  });
  const coinRimMat = new THREE.MeshStandardMaterial({
    color: 0xffe985,
    emissive: 0xffb300,
    emissiveIntensity: 0.52,
    metalness: 0.98,
    roughness: 0.1,
  });
  const coinBody = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.032, 28), coinMat);
  coinBody.rotation.z = Math.PI * 0.5;
  const coinRim = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.014, 10, 28), coinRimMat);
  coinRim.rotation.y = Math.PI * 0.5;
  const coinEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.038, 6), coinRimMat);
  coinEmblem.rotation.z = Math.PI * 0.5;
  introCoinMesh.add(coinBody, coinRim, coinEmblem);
  coinIntroGroup.add(introCoinMesh);

  return { coinIntroGroup, introHandGroup, introCoinMesh };
}

function buildWireformRail(
  curve: THREE.CatmullRomCurve3,
  material: THREE.Material,
  baseColor: number,
  baseEmissive: number,
  radius = 0.026
): { group: THREE.Group; hoopMats: THREE.MeshStandardMaterial[]; ribbonMat: THREE.MeshPhysicalMaterial } {
  const group = new THREE.Group();
  const hoopMats: THREE.MeshStandardMaterial[] = [];
  const offset = 0.145;
  const ptsL: THREE.Vector3[] = [];
  const ptsR: THREE.Vector3[] = [];
  const samples = 40;
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const side = new THREE.Vector3().crossVectors(tang, up).normalize();
    ptsL.push(p.clone().addScaledVector(side, -offset));
    ptsR.push(p.clone().addScaledVector(side, offset));
  }

  const leftCurve = new THREE.CatmullRomCurve3(ptsL);
  const rightCurve = new THREE.CatmullRomCurve3(ptsR);
  const geoL = new THREE.TubeGeometry(leftCurve, 48, radius, 8, false);
  const geoR = new THREE.TubeGeometry(rightCurve, 48, radius, 8, false);
  const mL = new THREE.Mesh(geoL, material);
  const mR = new THREE.Mesh(geoR, material);
  group.add(mL, mR);

  // Periodic wireform cross-ties
  const tieGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, offset * 2.05, 6);
  for (let i = 2; i < samples; i += 4) {
    const mid = ptsL[i].clone().add(ptsR[i]).multiplyScalar(0.5);
    const dir = ptsR[i].clone().sub(ptsL[i]).normalize();
    const tie = new THREE.Mesh(tieGeo, material);
    tie.position.copy(mid);
    tie.position.y -= 0.07;
    tie.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    group.add(tie);
  }

  // Individual glowing overhead tunnel hoops for sequential chase light waves!
  const hoopGeo = new THREE.TorusGeometry(0.24, 0.02, 8, 18, Math.PI);
  for (const t of [0.16, 0.30, 0.44, 0.58, 0.72, 0.86]) {
    const hoopMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseEmissive,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.45,
    });
    hoopMats.push(hoopMat);
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const hoop = new THREE.Mesh(hoopGeo, hoopMat);
    hoop.position.copy(p);
    hoop.position.y += 0.04;
    const lookTarget = p.clone().add(tang);
    hoop.lookAt(lookTarget);
    group.add(hoop);
  }

  // Translucent tinted acrylic floor ribbon beneath rails
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0x55e8ff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.14,
    metalness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorPts = curve.getPoints(32).map((p) => new THREE.Vector3(p.x, p.y - 0.10, p.z));
  const floorGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(floorPts), 36, 0.11, 6, false);
  floorGeo.scale(1, 0.12, 1);
  const floorMesh = new THREE.Mesh(floorGeo, ribbonMat);
  group.add(floorMesh);

  return { group, hoopMats, ribbonMat };
}

function createPopArtSignTexture(text: string, subtext: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  // Vibrant pop-art comic sunburst background
  const grad = ctx.createLinearGradient(0, 0, 512, 160);
  grad.addColorStop(0, '#ff1e7a');
  grad.addColorStop(0.5, '#ff7b00');
  grad.addColorStop(1, '#ffe033');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 160);

  // Halftone pop-art dots along edges
  ctx.fillStyle = 'rgba(20, 8, 36, 0.25)';
  for (let x = 14; x < 512; x += 22) {
    for (let y = 14; y < 160; y += 22) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Thick dark comic border + neon inner trim
  ctx.strokeStyle = '#140824';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 146);
  ctx.strokeStyle = '#00f5ff';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 480, 128);

  // Bold main title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px "ChakraPetch", sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#140824';
  ctx.strokeText(text, 256, 66);
  ctx.fillStyle = '#fff9d6';
  ctx.fillText(text, 256, 66);

  // Crisp subtext
  ctx.font = '900 28px "ChakraPetch", sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeText(subtext, 256, 118);
  ctx.fillStyle = '#00f5ff';
  ctx.fillText(subtext, 256, 118);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crazy corkscrew + serpentine Pop-Art Kitchen Ramp with intertwined neon spiral rail,
 * 10 pulsing multi-color neon rings, pop-art overhead sign arch, festoon pennants & spinning emblems!
 */
function buildCrazyWireformRail(
  curve: THREE.CatmullRomCurve3,
  material: THREE.Material
): {
  group: THREE.Group;
  hoopMats: THREE.MeshStandardMaterial[];
  ribbonMat: THREE.MeshPhysicalMaterial;
  spinners: THREE.Group[];
  pennants: THREE.Mesh[];
  signMat: THREE.MeshStandardMaterial;
  spiralMat: THREE.MeshStandardMaterial;
  signTex: THREE.CanvasTexture;
} {
  const group = new THREE.Group();
  const hoopMats: THREE.MeshStandardMaterial[] = [];
  const spinners: THREE.Group[] = [];
  const pennants: THREE.Mesh[] = [];
  const offset = 0.148;
  const ptsL: THREE.Vector3[] = [];
  const ptsR: THREE.Vector3[] = [];
  const spiralPts: THREE.Vector3[] = [];
  const samples = 76;
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const side = new THREE.Vector3().crossVectors(tang, up);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    else side.normalize();
    const localUp = new THREE.Vector3().crossVectors(side, tang).normalize();

    ptsL.push(p.clone().addScaledVector(side, -offset));
    ptsR.push(p.clone().addScaledVector(side, offset));

    // Wild corkscrew neon energy ribbon spiraling around the outside of the rails!
    const spiralAng = t * Math.PI * 10;
    const sPt = p
      .clone()
      .addScaledVector(side, Math.cos(spiralAng) * 0.24)
      .addScaledVector(localUp, Math.sin(spiralAng) * 0.18 + 0.08);
    spiralPts.push(sPt);
  }

  const leftCurve = new THREE.CatmullRomCurve3(ptsL);
  const rightCurve = new THREE.CatmullRomCurve3(ptsR);
  const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);

  const mL = new THREE.Mesh(new THREE.TubeGeometry(leftCurve, 96, 0.028, 8, false), material);
  const mR = new THREE.Mesh(new THREE.TubeGeometry(rightCurve, 96, 0.028, 8, false), material);
  group.add(mL, mR);

  const spiralMat = new THREE.MeshStandardMaterial({
    color: 0xff2e93,
    emissive: 0xff1a8c,
    emissiveIntensity: 1.35,
    roughness: 0.18,
    metalness: 0.35,
  });
  const spiralMesh = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 110, 0.015, 6, false), spiralMat);
  group.add(spiralMesh);

  // Tighter stainless cross-ties along the corkscrew & serpentine
  const tieGeo = new THREE.CylinderGeometry(0.019, 0.019, offset * 2.08, 6);
  for (let i = 2; i < samples; i += 4) {
    const mid = ptsL[i].clone().add(ptsR[i]).multiplyScalar(0.5);
    const dir = ptsR[i].clone().sub(ptsL[i]).normalize();
    const tie = new THREE.Mesh(tieGeo, material);
    tie.position.copy(mid);
    tie.position.y -= 0.072;
    tie.quaternion.setFromUnitVectors(up, dir);
    group.add(tie);
  }

  // 10 vibrant multi-color pulsing neon hoops wrapping the crazy ramp
  const crazyHoopPalette = [0xff2e93, 0x00f5ff, 0xffe033, 0x39ff5a, 0xff7b00];
  const hoopGeo = new THREE.TorusGeometry(0.255, 0.023, 8, 22, Math.PI * 1.35);
  const hoopTs = [0.09, 0.18, 0.27, 0.36, 0.45, 0.54, 0.63, 0.72, 0.81, 0.90];
  hoopTs.forEach((t, idx) => {
    const col = crazyHoopPalette[idx % crazyHoopPalette.length];
    const hoopMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.4,
    });
    hoopMats.push(hoopMat);
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const hoop = new THREE.Mesh(hoopGeo, hoopMat);
    hoop.position.copy(p);
    hoop.position.y += 0.05;
    hoop.lookAt(p.clone().add(tang));
    hoop.rotateZ(-Math.PI * 0.175);
    group.add(hoop);
  });

  // Pop-Art Kitchen Festoon Pennants (banderines) fluttering along the upper helix & S-curve!
  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(-0.085, 0);
  pennantShape.lineTo(0.085, 0);
  pennantShape.lineTo(0, -0.20);
  pennantShape.closePath();
  const pennantGeo = new THREE.ShapeGeometry(pennantShape);
  const pennantColors = [0xff2e93, 0xffe033, 0x00f5ff, 0x39ff5a, 0xff6b00, 0xaa44ff];
  for (let i = 0; i < 12; i++) {
    const t = 0.14 + (i / 11) * 0.74;
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t).normalize();
    const side = new THREE.Vector3().crossVectors(tang, up).normalize();
    const col = pennantColors[i % pennantColors.length];
    const pMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const flag = new THREE.Mesh(pennantGeo, pMat);
    const sideSign = i % 2 === 0 ? 1 : -1;
    flag.position.copy(p).addScaledVector(side, sideSign * 0.22);
    flag.position.y += 0.20;
    flag.lookAt(p.clone().add(tang));
    group.add(flag);
    pennants.push(flag);
  }

  // Spinning Pop-Art Neon Star/Chili Emblems perched on the corkscrew apex & S-curve!
  for (const [st, scol] of [
    [0.32, 0xffe033],
    [0.66, 0xff2e93],
  ] as const) {
    const p = curve.getPoint(st);
    const sg = new THREE.Group();
    sg.position.set(p.x, p.y + 0.38, p.z);
    const sMat = new THREE.MeshStandardMaterial({
      color: scol,
      emissive: scol,
      emissiveIntensity: 1.35,
      roughness: 0.18,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sMat);
    core.scale.set(1.0, 1.3, 0.55);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.02, 8, 18), sMat);
    sg.add(core, ring);
    group.add(sg);
    spinners.push(sg);
  }

  // Pop-Art Overhead Sign Arch at the entrance ("★ RAMPA LOCA ★ / TURBO COCINA")
  const signTex = createPopArtSignTexture('★ RAMPA LOCA ★', 'TURBO ESPIRAL');
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.1,
  });
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.30, 0.045), signMat);
  signBoard.position.set(1.42, 0.68, -2.52);
  signBoard.rotation.y = -0.22;
  group.add(signBoard);

  // Chrome struts holding the pop-art sign
  const strutGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8);
  for (const sx of [-0.42, 0.42]) {
    const strut = new THREE.Mesh(strutGeo, material);
    strut.position.set(1.42 + sx * Math.cos(-0.22), 0.34, -2.52 - sx * Math.sin(-0.22));
    group.add(strut);
  }

  // Vibrant translucent neon-cyan/magenta acrylic floor ribbon beneath rails
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xff4df0,
    transparent: true,
    opacity: 0.20,
    roughness: 0.14,
    metalness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorPts = curve.getPoints(56).map((p) => new THREE.Vector3(p.x, p.y - 0.10, p.z));
  const floorGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(floorPts), 64, 0.115, 6, false);
  floorGeo.scale(1, 0.12, 1);
  const floorMesh = new THREE.Mesh(floorGeo, ribbonMat);
  group.add(floorMesh);

  return { group, hoopMats, ribbonMat, spinners, pennants, signMat, spiralMat, signTex };
}

/**
 * Physical 3D "Olla a Presión" Ball Lock device with glass viewing dome, rattling pressure valve,
 * 3 visible stored steel balls inside, and 3 bright playfield charge LED pods (1/3 -> 2/3 -> 3/3 MULTIBALL!).
 */
function buildBallLockDevice(chromeMat: THREE.Material, darkMetalMat: THREE.Material): BallLockVisual {
  const group = new THREE.Group();
  group.position.set(BALL_LOCK_POS.x, 0.01, BALL_LOCK_POS.z);

  // Glowing intake halo ring flush on the deck
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xff9500,
    emissive: 0xff6b00,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.35,
  });
  const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(BALL_LOCK_POS.radius * 1.12, 0.036, 10, 28), ringMat);
  intakeRing.rotation.x = Math.PI / 2;
  intakeRing.position.y = 0.022;
  group.add(intakeRing);

  // Dark recessed capture socket
  const pit = new THREE.Mesh(
    new THREE.CylinderGeometry(BALL_LOCK_POS.radius * 0.92, BALL_LOCK_POS.radius * 0.85, 0.03, 22),
    new THREE.MeshStandardMaterial({ color: 0x09050f, roughness: 0.85 })
  );
  pit.position.y = 0.005;
  group.add(pit);

  // Pot body (positioned slightly back-right so balls enter cleanly into the open front-left mouth!)
  const potBodyGroup = new THREE.Group();
  potBodyGroup.position.set(0.06, 0.02, -0.08);
  group.add(potBodyGroup);

  const potShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.25, 0.34, 24, 1, false, -Math.PI * 0.2, Math.PI * 1.65),
    chromeMat
  );
  potShell.position.y = 0.17;
  potShell.rotation.y = 0.55;
  potShell.castShadow = true;
  potBodyGroup.add(potShell);

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xff5500,
    emissive: 0xff3b00,
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.5,
  });
  const pressureBand = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.024, 8, 24), bandMat);
  pressureBand.rotation.x = Math.PI / 2;
  pressureBand.position.y = 0.34;
  potBodyGroup.add(pressureBand);

  // Heavy side pressure-cooker handles
  for (const side of [-1, 1]) {
    const hMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.075), darkMetalMat);
    hMesh.position.set(side * 0.32, 0.26, 0);
    potBodyGroup.add(hMesh);
  }

  // Clear tinted glass dome lid so players see the locked balls glowing inside!
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0x88f4ff,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    glassDomeMat
  );
  dome.position.y = 0.34;
  potBodyGroup.add(dome);

  // Rattling top pressure whistle valve
  const valveMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.065, 0.11, 14),
    new THREE.MeshStandardMaterial({
      color: 0xff2244,
      emissive: 0xff1133,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.24,
    })
  );
  valveMesh.position.y = 0.64;
  potBodyGroup.add(valveMesh);

  // 3 visible stored chrome balls inside the glass dome (toggle visible as 1/3, 2/3, 3/3 lock!)
  const storedBallsGroup = new THREE.Group();
  storedBallsGroup.position.y = 0.41;
  potBodyGroup.add(storedBallsGroup);

  const storedBallMeshes: THREE.Mesh[] = [];
  const miniBallGeo = new THREE.SphereGeometry(0.082, 16, 12);
  const storedColors = [0xf0f6ff, 0xffe066, 0x38e8ff];
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2;
    const sbMat = new THREE.MeshStandardMaterial({
      color: storedColors[i],
      emissive: storedColors[i],
      emissiveIntensity: 0.45,
      metalness: 0.94,
      roughness: 0.1,
    });
    const sb = new THREE.Mesh(miniBallGeo, sbMat);
    sb.position.set(Math.cos(ang) * 0.11, 0, Math.sin(ang) * 0.11);
    sb.visible = false;
    storedBallsGroup.add(sb);
    storedBallMeshes.push(sb);
  }

  // 3 bright physical charge LED indicator pods arranged in a clear arc in front of the pot
  const ledMats: THREE.MeshStandardMaterial[] = [];
  const ledGeo = new THREE.CylinderGeometry(0.092, 0.10, 0.032, 16);
  const ledTrimGeo = new THREE.TorusGeometry(0.098, 0.015, 8, 16);
  const ledAngles = [Math.PI * 0.56, Math.PI * 0.78, Math.PI * 1.0];
  for (let i = 0; i < 3; i++) {
    const a = ledAngles[i];
    const lx = Math.cos(a) * 0.49;
    const lz = Math.sin(a) * 0.49;
    const lMat = new THREE.MeshStandardMaterial({
      color: 0xffaa00,
      emissive: 0xff6b00,
      emissiveIntensity: 0.22,
      roughness: 0.18,
    });
    ledMats.push(lMat);
    const pod = new THREE.Mesh(ledGeo, lMat);
    pod.position.set(lx, 0.018, lz);
    const trim = new THREE.Mesh(ledTrimGeo, chromeMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(lx, 0.032, lz);
    group.add(pod, trim);
  }

  // Crisp 3D glowing neon pressure-cooker status plaque ("OLLA 0/3" -> "🔒 1/3" -> "🔒 2/3" -> "💥 3/3!")
  const statusCanvas = document.createElement('canvas');
  statusCanvas.width = 256;
  statusCanvas.height = 96;
  const statusCtx = statusCanvas.getContext('2d')!;
  const statusTex = new THREE.CanvasTexture(statusCanvas);
  statusTex.colorSpace = THREE.SRGBColorSpace;
  drawBallLockStatusPlaque(statusCtx, 0, false);
  statusTex.needsUpdate = true;

  const statusMat = new THREE.MeshStandardMaterial({
    map: statusTex,
    emissiveMap: statusTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.12,
  });
  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.04), darkMetalMat);
  plaqueFrame.position.set(0.06, 0.88, -0.22);
  plaqueFrame.rotation.x = -0.35;
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(0.71, 0.24), statusMat);
  plaqueFace.position.set(0.06, 0.88, -0.198);
  plaqueFace.rotation.x = -0.35;
  const plaquePost = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), chromeMat);
  plaquePost.position.set(0.06, 0.68, -0.24);
  group.add(plaqueFrame, plaqueFace, plaquePost);

  return {
    group,
    potBodyGroup,
    valveMesh,
    ringMat,
    bandMat,
    ledMats,
    storedBallMeshes,
    storedBallsGroup,
    statusCanvas,
    statusCtx,
    statusTex,
    statusMat,
    lastStatusKey: '0:0',
  };
}

export function drawBallLockStatusPlaque(
  ctx: CanvasRenderingContext2D,
  lockedCount: number,
  isFull: boolean
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Dark high-contrast arcade bezel
  ctx.fillStyle = isFull ? '#3b0918' : lockedCount > 0 ? '#0b1d26' : '#160d24';
  ctx.fillRect(0, 0, w, h);

  const borderCol = isFull ? '#ff3b5c' : lockedCount === 2 ? '#ffe033' : lockedCount === 1 ? '#39ff5a' : '#ff8c1a';
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Title text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 28px "ChakraPetch", sans-serif';
  ctx.fillStyle = isFull ? '#ffe033' : '#ffffff';
  const label = isFull ? '💥 ¡MULTIBALL!' : `OLLA ${lockedCount}/3`;
  ctx.fillText(label, w * 0.5, 34);

  // 3 glowing lock slot pips
  const slotW = 56;
  const slotH = 18;
  const gap = 14;
  const startX = (w - (slotW * 3 + gap * 2)) * 0.5;
  for (let i = 0; i < 3; i++) {
    const lit = isFull || i < lockedCount;
    const sx = startX + i * (slotW + gap);
    ctx.fillStyle = lit ? (isFull ? '#ff3b5c' : lockedCount === 2 ? '#ffe033' : '#39ff5a') : '#2a2238';
    ctx.fillRect(sx, 62, slotW, slotH);
    ctx.strokeStyle = lit ? '#ffffff' : '#65567a';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, 62, slotW, slotH);
  }
}

/**
 * Retractable 3D Center Frying Pan ("Sartén Pop") that rises from beneath the playfield,
 * swirls & sizzles balls inside while cooking a recipe, tosses them out, and retracts back under the deck!
 */
function buildSkilletPopRig(chromeMat: THREE.Material): SkilletPopVisual {
  const group = new THREE.Group();
  group.position.set(SKILLET_POP_POS.x, 0, SKILLET_POP_POS.z);

  // Recessed glowing deck hatch ring (always flush on the playfield surface)
  const hatchMat = new THREE.MeshStandardMaterial({
    color: 0xff6b00,
    emissive: 0xff4500,
    emissiveIntensity: 0.22,
    roughness: 0.25,
    metalness: 0.45,
  });
  const hatchRing = new THREE.Mesh(new THREE.TorusGeometry(SKILLET_POP_POS.radius + 0.08, 0.032, 10, 32), hatchMat);
  hatchRing.rotation.x = Math.PI / 2;
  hatchRing.position.y = 0.012;
  group.add(hatchRing);

  // Rising/lowering 3D frying pan assembly (starts hidden below the deck at y = -0.85)
  const panGroup = new THREE.Group();
  panGroup.position.y = -0.85;
  panGroup.visible = false;
  group.add(panGroup);

  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c24,
    metalness: 0.82,
    roughness: 0.32,
  });

  // Sloped cast-iron skillet wall (open cylinder bowl)
  const panWall = new THREE.Mesh(
    new THREE.CylinderGeometry(SKILLET_POP_POS.radius + 0.06, SKILLET_POP_POS.radius - 0.06, 0.22, 32, 1, true),
    castIronMat
  );
  panWall.position.y = 0.11;
  panWall.castShadow = true;
  panGroup.add(panWall);

  // Solid skillet base
  const panBase = new THREE.Mesh(
    new THREE.CylinderGeometry(SKILLET_POP_POS.radius - 0.06, SKILLET_POP_POS.radius - 0.08, 0.05, 28),
    castIronMat
  );
  panBase.position.y = 0.025;
  panGroup.add(panBase);

  // Glowing sizzling oil / hot griddle cooking surface inside the pan
  const oilMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff5500,
    emissiveIntensity: 0.95,
    roughness: 0.14,
    metalness: 0.25,
  });
  const oilDisc = new THREE.Mesh(new THREE.CylinderGeometry(SKILLET_POP_POS.radius - 0.07, SKILLET_POP_POS.radius - 0.07, 0.018, 28), oilMat);
  oilDisc.position.y = 0.056;
  panGroup.add(oilDisc);

  // Polished glowing copper/neon top rim of the skillet
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xff9f38,
    emissive: 0xff6b00,
    emissiveIntensity: 0.9,
    metalness: 0.85,
    roughness: 0.18,
  });
  const panRim = new THREE.Mesh(new THREE.TorusGeometry(SKILLET_POP_POS.radius + 0.06, 0.032, 10, 32), rimMat);
  panRim.rotation.x = Math.PI / 2;
  panRim.position.y = 0.22;
  panGroup.add(panRim);

  // Angled metallic skillet handle with heat-resistant pop-red silicone grip
  const handleGroup = new THREE.Group();
  handleGroup.position.set(-SKILLET_POP_POS.radius - 0.02, 0.22, 0.18);
  handleGroup.rotation.y = 0.35;
  handleGroup.rotation.z = -0.32;
  const handleNeck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.10), chromeMat);
  handleNeck.position.x = -0.14;
  const handleGrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.075, 0.13),
    new THREE.MeshStandardMaterial({
      color: 0xff1e56,
      emissive: 0xff0a45,
      emissiveIntensity: 0.45,
      roughness: 0.38,
    })
  );
  handleGrip.position.x = -0.48;
  handleGroup.add(handleNeck, handleGrip);
  panGroup.add(handleGroup);

  // Commercial kitchen blue gas burner flame ring glowing underneath the Sartén Pop
  const gasFlameGroup = new THREE.Group();
  gasFlameGroup.position.y = 0.022;
  gasFlameGroup.visible = false;
  const gasFlameMat = new THREE.MeshBasicMaterial({
    color: 0x18c4ff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const gasRing = new THREE.Mesh(
    new THREE.TorusGeometry(SKILLET_POP_POS.radius - 0.02, 0.048, 10, 32),
    gasFlameMat
  );
  gasRing.rotation.x = Math.PI / 2;
  gasFlameGroup.add(gasRing);

  const flameTipGeo = new THREE.ConeGeometry(0.052, 0.17, 7);
  const flameCount = 14;
  for (let i = 0; i < flameCount; i++) {
    const ang = (i / flameCount) * Math.PI * 2;
    const tip = new THREE.Mesh(flameTipGeo, gasFlameMat);
    const r = SKILLET_POP_POS.radius + 0.01;
    tip.position.set(Math.cos(ang) * r, 0.03, Math.sin(ang) * r);
    tip.rotation.z = -Math.cos(ang) * 0.65;
    tip.rotation.x = Math.sin(ang) * 0.65;
    gasFlameGroup.add(tip);
  }
  group.add(gasFlameGroup);

  return { group, panGroup, hatchMat, oilMat, rimMat, gasFlameGroup, gasFlameMat };
}

/**
 * Epic temporary pop-up Neon Kitchen Drain Barrier ("Valla Protectora") between/below the flippers
 * that rises during huge Multiball moments to bounce draining balls back into play!
 */
function buildDrainBarrierRig(chromeMat: THREE.Material, darkMetalMat: THREE.Material): DrainBarrierVisual {
  const group = new THREE.Group();
  group.position.set(DRAIN_BARRIER_POS.x, 0, DRAIN_BARRIER_POS.z);

  const w = DRAIN_BARRIER_POS.halfWidth * 2;

  // Flush recessed deck slot plate (always subtly visible below the flippers)
  const slotMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 0.15,
    roughness: 0.25,
    metalness: 0.6,
  });
  const slotPlate = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.02, 0.14), darkMetalMat);
  slotPlate.position.y = 0.008;
  const slotGlow = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.024, 0.045), slotMat);
  slotGlow.position.y = 0.012;
  group.add(slotPlate, slotGlow);

  // Rising/lowering epic barrier assembly
  const barrierGroup = new THREE.Group();
  barrierGroup.position.y = -0.55;
  barrierGroup.visible = false;
  group.add(barrierGroup);

  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 1.55,
    roughness: 0.16,
    metalness: 0.35,
  });

  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0xffe033,
    emissive: 0x00f5ff,
    emissiveIntensity: 1.15,
    transparent: true,
    opacity: 0.52,
    roughness: 0.12,
    metalness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const capMats: THREE.MeshStandardMaterial[] = [];

  // Two chrome hydraulic side posts with glowing beacon caps
  for (const side of [-1, 1]) {
    const px = side * (DRAIN_BARRIER_POS.halfWidth - 0.03);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.38, 16), chromeMat);
    post.position.set(px, 0.19, 0);
    post.castShadow = true;

    const capMat = new THREE.MeshStandardMaterial({
      color: 0xffe033,
      emissive: 0xffaa00,
      emissiveIntensity: 1.6,
      roughness: 0.18,
    });
    capMats.push(capMat);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), capMat);
    cap.position.set(px, 0.40, 0);
    barrierGroup.add(post, cap);
  }

  // Twin glowing neon bumper rails + central energy shield wall
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, w - 0.06, 14), beamMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.y = 0.32;

  const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, w - 0.06, 14), beamMat);
  midRail.rotation.z = Math.PI / 2;
  midRail.position.y = 0.14;

  const shieldWall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.24, 0.035), shieldMat);
  shieldWall.position.y = 0.23;

  // Gold center shield emblem
  const emblem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.09, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffe033,
      emissive: 0xff9500,
      emissiveIntensity: 1.45,
      metalness: 0.8,
      roughness: 0.18,
    })
  );
  emblem.scale.set(1.2, 1.0, 0.45);
  emblem.position.set(0, 0.24, 0);

  barrierGroup.add(topRail, midRail, shieldWall, emblem);

  return { group, barrierGroup, slotMat, beamMat, shieldMat, capMats };
}

export async function buildPinballScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  dmdTexture: THREE.Texture,
  serviceDmdTexture: THREE.Texture
): Promise<BuiltTable> {
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();

  const [
    playfieldTex,
    transliteTex,
    envTex,
    flipperGltf,
    bumperGltf,
    cartGltf,
    coinDoorGltf,
    introHandGltf,
  ] = await Promise.all([
    texLoader.loadAsync('assets/textures/playfield_art.jpg'),
    texLoader.loadAsync('assets/textures/translite.jpg'),
    texLoader.loadAsync('assets/textures/arcade_env.jpg'),
    gltfLoader.loadAsync('assets/models/flipper.glb'),
    gltfLoader.loadAsync('assets/models/pop_bumper.glb'),
    gltfLoader.loadAsync('assets/models/food_cart.glb'),
    gltfLoader.loadAsync('assets/models/coin_door.glb'),
    gltfLoader.loadAsync('assets/models/intro_hand.glb'),
  ]);

  playfieldTex.colorSpace = THREE.SRGBColorSpace;
  playfieldTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  transliteTex.colorSpace = THREE.SRGBColorSpace;
  transliteTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  // Equirectangular arcade environment map for crisp chrome & steel reflections (balanced to avoid glare)
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(envTex);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  scene.background = new THREE.Color(0x090512);
  scene.fog = new THREE.FogExp2(0x090512, 0.024);

  // === ARCADE ROOM BACKDROP ===
  const roomFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({
      color: 0x120d1c,
      roughness: 0.32,
      metalness: 0.3,
    })
  );
  roomFloor.rotation.x = -Math.PI / 2;
  roomFloor.position.y = -4.2;
  roomFloor.receiveShadow = true;
  scene.add(roomFloor);

  // Silhouette arcade cabinets deep in the dark room
  const cabShellMat = new THREE.MeshStandardMaterial({ color: 0x0d0917, roughness: 0.65, metalness: 0.25 });
  const sideScreenColors = [0xff1e78, 0x00c2ff, 0xff8c14, 0x8338ec];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const cab = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.2, 2.2), cabShellMat);
      body.position.y = 2.6;
      cab.add(body);
      const screenCol = sideScreenColors[(side > 0 ? 2 : 0) + i];
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, 0.95),
        new THREE.MeshStandardMaterial({
          color: 0x181024,
          emissive: screenCol,
          emissiveIntensity: 0.42,
          roughness: 0.3,
        })
      );
      screen.position.set(0, 3.25, 1.12);
      cab.add(screen);
      const marquee = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 0.34),
        new THREE.MeshStandardMaterial({
          color: 0x20142e,
          emissive: screenCol,
          emissiveIntensity: 0.62,
        })
      );
      marquee.position.set(0, 4.82, 1.12);
      cab.add(marquee);
      cab.position.set(side * (9.2 + i * 3.1), -4.2, -7.8 + i * 3.8);
      cab.rotation.y = side * -0.52;
      scene.add(cab);
    }
  }

  // === PHYSICAL PINBALL CABINET ===
  const cabinetGroup = new THREE.Group();
  scene.add(cabinetGroup);

  // Richer metallic & chrome materials
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd4dde9,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.1,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x12101a,
    metalness: 0.72,
    roughness: 0.34,
  });
  const sideArtMat = new THREE.MeshStandardMaterial({
    map: transliteTex,
    roughness: 0.38,
    metalness: 0.1,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf0f6ff,
    metalness: 0.96,
    roughness: 0.10,
    envMapIntensity: 1.25,
  });
  const cabinetLedMats: THREE.MeshStandardMaterial[] = [];

  // Playfield root tilted 6.5° toward the player (+Z slopes downward)
  const playfieldRoot = new THREE.Group();
  playfieldRoot.rotation.x = TABLE_TILT_RAD;
  cabinetGroup.add(playfieldRoot);

  // Crisp lacquered wood deck (vivid pop-art graphics without specular white-out glare)
  const deckGeo = new THREE.BoxGeometry(TABLE_WIDTH, 0.32, TABLE_LENGTH);
  const deckMat = new THREE.MeshPhysicalMaterial({
    map: playfieldTex,
    color: 0xffffff,
    roughness: 0.44,
    metalness: 0.03,
    clearcoat: 0.18,
    clearcoatRoughness: 0.22,
    envMapIntensity: 0.22,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, -0.16, 0);
  deckMesh.receiveShadow = true;
  playfieldRoot.add(deckMesh);

  // Dynamic center griddle heat-glow decal beneath the 3 center bumpers (zero extra PointLights!)
  const griddleGlowMat = createGriddleGlowMaterial();
  const griddleGlowGeo = new THREE.PlaneGeometry(3.2, 2.8);
  griddleGlowGeo.rotateX(-Math.PI / 2);
  const griddleGlowMesh = new THREE.Mesh(griddleGlowGeo, griddleGlowMat);
  griddleGlowMesh.position.set(-0.28, 0.016, -1.42);
  griddleGlowMesh.renderOrder = 1;
  playfieldRoot.add(griddleGlowMesh);

  // Cabinet wooden/metal side walls
  const wallH = 1.65;
  const wallT = 0.24;
  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallT, wallH, TABLE_LENGTH + 0.5),
      [sideArtMat, sideArtMat, brushedSteelMat, darkMetalMat, darkMetalMat, darkMetalMat]
    );
    sideWall.position.set(side * (TABLE_WIDTH * 0.5 + wallT * 0.5), -0.22, 0.05);
    sideWall.castShadow = true;
    sideWall.receiveShadow = true;
    playfieldRoot.add(sideWall);

    // Polished steel top side rail
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(wallT + 0.07, 0.11, TABLE_LENGTH + 0.55),
      brushedSteelMat
    );
    rail.position.set(side * (TABLE_WIDTH * 0.5 + wallT * 0.5), 0.65, 0.05);
    playfieldRoot.add(rail);

    // Inner neon cabinet LED trim strip
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xff268c,
      emissive: 0xff1678,
      emissiveIntensity: 1.45,
      roughness: 0.18,
    });
    cabinetLedMats.push(ledMat);
    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.055, TABLE_LENGTH - 0.3),
      ledMat
    );
    ledStrip.position.set(side * (TABLE_WIDTH * 0.5 - 0.02), 0.44, 0);
    playfieldRoot.add(ledStrip);
  }

  // Front lockdown bar (polished brushed steel with chrome lip)
  const lockdownBar = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_WIDTH + wallT * 2 + 0.14, 0.24, 0.46),
    brushedSteelMat
  );
  lockdownBar.position.set(0, 0.56, TABLE_LENGTH * 0.5 + 0.24);
  playfieldRoot.add(lockdownBar);

  // Front cabinet face + Coin Door GLB + glowing coin slot indicator
  const frontFace = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_WIDTH + wallT * 2, 1.95, 0.24),
    darkMetalMat
  );
  frontFace.position.set(0, -0.52, TABLE_LENGTH * 0.5 + 0.18);
  playfieldRoot.add(frontFace);

  const coinDoor = coinDoorGltf.scene.clone();
  coinDoor.position.set(-0.2, -1.32, TABLE_LENGTH * 0.5 + 0.32);
  coinDoor.scale.setScalar(0.92);
  playfieldRoot.add(coinDoor);

  const coinSlotMat = new THREE.MeshStandardMaterial({
    color: 0xff4400,
    emissive: 0xff3300,
    emissiveIntensity: 1.5,
    roughness: 0.22,
  });
  const coinSlotBezel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.05), chromeMat);
  coinSlotBezel.position.set(-0.36, -0.78, TABLE_LENGTH * 0.5 + 0.34);
  playfieldRoot.add(coinSlotBezel);

  const coinSlotLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.06), coinSlotMat);
  coinSlotLight.position.set(-0.36, -0.78, TABLE_LENGTH * 0.5 + 0.36);
  playfieldRoot.add(coinSlotLight);

  // 3D Coin-Insert Realistic Hand + Golden Token rig attached to playfieldRoot in front of the coin door
  const { coinIntroGroup, introHandGroup, introCoinMesh } = buildCoinIntroRig(introHandGltf.scene);
  coinIntroGroup.position.set(-0.36, -0.78, TABLE_LENGTH * 0.5 + 0.42);
  playfieldRoot.add(coinIntroGroup);

  // 4 Steel Pinball Legs
  const legGeo = new THREE.CylinderGeometry(0.09, 0.075, 4.1, 12);
  const legCoords: [number, number][] = [
    [-TABLE_WIDTH * 0.5 - 0.14, -TABLE_LENGTH * 0.5 + 0.3],
    [TABLE_WIDTH * 0.5 + 0.14, -TABLE_LENGTH * 0.5 + 0.3],
    [-TABLE_WIDTH * 0.5 - 0.14, TABLE_LENGTH * 0.5 - 0.2],
    [TABLE_WIDTH * 0.5 + 0.14, TABLE_LENGTH * 0.5 - 0.2],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, brushedSteelMat);
    leg.position.set(lx, -2.15, lz);
    cabinetGroup.add(leg);
  }

  // === BACKBOX / TRANSLITE + 180° ROTATING PRO DMD PANEL ===
  const backboxGroup = new THREE.Group();
  backboxGroup.position.set(0, 1.52, -TABLE_LENGTH * 0.5 - 0.52);
  cabinetGroup.add(backboxGroup);

  const backboxFrame = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_WIDTH + 0.72, 4.82, 1.15),
    darkMetalMat
  );
  backboxFrame.position.y = 2.4;
  backboxGroup.add(backboxFrame);

  // Glowing COCINA POP X Translite glass art
  const transliteMat = new THREE.MeshStandardMaterial({
    map: transliteTex,
    emissiveMap: transliteTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.76,
    roughness: 0.16,
    metalness: 0.05,
  });
  const transliteMesh = new THREE.Mesh(new THREE.PlaneGeometry(TABLE_WIDTH + 0.25, 3.30), transliteMat);
  transliteMesh.position.set(0, 2.95, 0.59);
  backboxGroup.add(transliteMesh);

  // Taller speaker panel below translite with neon-pink speaker rings + rotating DMD cavity
  const speakerPanel = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_WIDTH + 0.25, 1.12, 0.08),
    darkMetalMat
  );
  speakerPanel.position.set(0, 0.60, 0.54);
  backboxGroup.add(speakerPanel);

  const speakerRingMat = new THREE.MeshStandardMaterial({
    color: 0xff30aa,
    emissive: 0xff1e92,
    emissiveIntensity: 1.75,
    roughness: 0.2,
  });
  cabinetLedMats.push(speakerRingMat);
  for (const sx of [-2.32, 2.32]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.038, 12, 28), speakerRingMat);
    ring.position.set(sx, 0.60, 0.60);
    backboxGroup.add(ring);
  }

  // Side chrome hinge brackets holding the 180° rotating DMD panel
  const hingeGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.14, 12);
  hingeGeo.rotateZ(Math.PI * 0.5);
  for (const hx of [-1.86, 1.86]) {
    const hinge = new THREE.Mesh(hingeGeo, chromeMat);
    hinge.position.set(hx, 0.60, 0.64);
    backboxGroup.add(hinge);
  }

  // Rotating 3D DMD Pivot Group: front face (rotX = 0) = normal DMD, back face (rotX = PI) = Charlie & Tali Modo Servicio!
  const dmdPivotGroup = new THREE.Group();
  dmdPivotGroup.position.set(0, 0.60, 0.64);
  backboxGroup.add(dmdPivotGroup);

  const dmdBezel = new THREE.Mesh(
    new THREE.BoxGeometry(3.64, 1.06, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0x0b0712,
      metalness: 0.85,
      roughness: 0.22,
    })
  );
  dmdPivotGroup.add(dmdBezel);

  // Sleek electric cyan/gold back trim visible when flipped to Modo Servicio
  const serviceTrimMat = new THREE.MeshStandardMaterial({
    color: 0x38e8ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  const backTrimTop = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.05, 0.03), serviceTrimMat);
  backTrimTop.position.set(0, 0.52, -0.042);
  const backTrimBot = new THREE.Mesh(new THREE.BoxGeometry(3.66, 0.05, 0.03), serviceTrimMat);
  backTrimBot.position.set(0, -0.52, -0.042);
  dmdPivotGroup.add(backTrimTop, backTrimBot);

  // Front face: Normal Arcade DMD
  const dmdMat = new THREE.MeshStandardMaterial({
    map: dmdTexture,
    emissiveMap: dmdTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.96,
    roughness: 0.16,
    metalness: 0.04,
  });
  const dmdMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.48, 0.98), dmdMat);
  dmdMesh.position.set(0, 0, 0.044);
  dmdPivotGroup.add(dmdMesh);

  // Back face: Charlie & Tali "MODO SERVICIO" animated display (rotated PI around X so it's right-side-up when flipped!)
  const serviceDmdMat = new THREE.MeshStandardMaterial({
    map: serviceDmdTexture,
    emissiveMap: serviceDmdTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.0,
    roughness: 0.16,
    metalness: 0.04,
  });
  const serviceDmdMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.48, 0.98), serviceDmdMat);
  serviceDmdMesh.position.set(0, 0, -0.044);
  serviceDmdMesh.rotation.x = Math.PI;
  dmdPivotGroup.add(serviceDmdMesh);

  const dmdWorldCenter = new THREE.Vector3(0, 1.52 + 0.60, -TABLE_LENGTH * 0.5 - 0.52 + 0.68);

  // Subtle specular glass sheen over playfield (crystal-clear center, realistic diagonal reflection streaks)
  const glassMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(TABLE_WIDTH + 0.05, TABLE_LENGTH + 0.05),
    createGlassSheenMaterial()
  );
  glassMesh.rotation.x = -Math.PI / 2;
  glassMesh.position.set(0, 0.66, 0);
  playfieldRoot.add(glassMesh);

  // === PLAYFIELD WALLS, SHOOTER LANE & GUIDES ===
  const metalWallMat = new THREE.MeshStandardMaterial({
    color: 0xd5dfec,
    metalness: 0.92,
    roughness: 0.16,
    envMapIntensity: 1.4,
  });

  // Shooter lane divider wall
  const dividerLen = 8.6;
  const dividerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.34, dividerLen),
    metalWallMat
  );
  dividerMesh.position.set(SHOOTER_DIVIDER_X, 0.17, 0.85);
  dividerMesh.castShadow = true;
  playfieldRoot.add(dividerMesh);

  // Top curved stainless arch wall
  const archPts: THREE.Vector3[] = [];
  const archSegs = 28;
  for (let i = 0; i <= archSegs; i++) {
    const t = i / archSegs;
    const ang = t * Math.PI;
    const x = Math.cos(ang) * 2.70;
    const z = -3.45 - Math.sin(ang) * 1.72;
    archPts.push(new THREE.Vector3(x, 0.22, z));
  }
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  const archMesh = new THREE.Mesh(
    new THREE.TubeGeometry(archCurve, 36, 0.08, 10, false),
    chromeMat
  );
  playfieldRoot.add(archMesh);

  // Bottom apron angled guide rails feeding into flippers
  const addWallSegment = (x1: number, z1: number, x2: number, z2: number, h = 0.28, thick = 0.09, mat: THREE.Material = metalWallMat) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, h, thick), mat);
    mesh.position.set((x1 + x2) * 0.5, h * 0.5, (z1 + z2) * 0.5);
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.castShadow = true;
    playfieldRoot.add(mesh);
  };

  addWallSegment(PLAYFIELD_LEFT, 3.04, FLIPPER_LEFT_PIVOT.x - 0.11, FLIPPER_LEFT_PIVOT.z + 0.04, 0.30, 0.11);
  addWallSegment(PLAYFIELD_RIGHT, 3.04, FLIPPER_RIGHT_PIVOT.x + 0.11, FLIPPER_RIGHT_PIVOT.z + 0.04, 0.30, 0.11);

  addWallSegment(PLAYFIELD_LEFT + 0.04, 1.85, PLAYFIELD_LEFT + 0.04, 3.04, 0.22, 0.05, chromeMat);
  addWallSegment(PLAYFIELD_LEFT + 0.04, 3.04, FLIPPER_LEFT_PIVOT.x - 0.11, FLIPPER_LEFT_PIVOT.z + 0.04, 0.22, 0.05, chromeMat);
  addWallSegment(PLAYFIELD_RIGHT - 0.04, 1.85, PLAYFIELD_RIGHT - 0.04, 3.04, 0.22, 0.05, chromeMat);
  addWallSegment(PLAYFIELD_RIGHT - 0.04, 3.04, FLIPPER_RIGHT_PIVOT.x + 0.11, FLIPPER_RIGHT_PIVOT.z + 0.04, 0.22, 0.05, chromeMat);

  // === ANIMATED LOWER PLAYFIELD LIFE: CHASER BULBS ===
  const chaserBulbs: THREE.MeshStandardMaterial[] = [];
  const bulbGeo = new THREE.SphereGeometry(0.052, 10, 8);
  const chaserCoords: [number, number, number][] = [
    [PLAYFIELD_LEFT + 0.16, 2.05, 0xff2a85],
    [PLAYFIELD_LEFT + 0.16, 2.48, 0xffd000],
    [PLAYFIELD_LEFT + 0.16, 2.90, 0x00f5d4],
    [PLAYFIELD_LEFT + 0.50, 3.24, 0xff2a85],
    [PLAYFIELD_LEFT + 0.90, 3.55, 0xffd000],
    [PLAYFIELD_RIGHT - 0.16, 2.05, 0xff2a85],
    [PLAYFIELD_RIGHT - 0.16, 2.48, 0xffd000],
    [PLAYFIELD_RIGHT - 0.16, 2.90, 0x00f5d4],
    [PLAYFIELD_RIGHT - 0.50, 3.24, 0xff2a85],
    [PLAYFIELD_RIGHT - 0.90, 3.55, 0xffd000],
  ];
  for (const [cx, cz, hex] of chaserCoords) {
    const bMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    chaserBulbs.push(bMat);
    const bulb = new THREE.Mesh(bulbGeo, bMat);
    bulb.position.set(cx, 0.035, cz);
    playfieldRoot.add(bulb);
  }

  // Top P-O-P rollover lane dividers
  const dividerXs = [-1.42, -0.66, 0.10, 0.86];
  for (const dx of dividerXs) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.72), chromeMat);
    fin.position.set(dx, 0.14, -4.15);
    playfieldRoot.add(fin);
  }
  for (const lane of TOP_ROLLOVERS) {
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.02, 18),
      new THREE.MeshStandardMaterial({
        color: 0x00f5d4,
        emissive: 0x00e5ff,
        emissiveIntensity: 1.2,
        roughness: 0.2,
      })
    );
    glow.position.set(lane.x, 0.015, lane.z);
    playfieldRoot.add(glow);
  }

  // === SLINGSHOTS ===
  const slingVisuals = new Map<string, { mat: THREE.MeshStandardMaterial; mesh: THREE.Mesh; flash: number }>();
  for (const s of SLINGSHOTS) {
    const shape = new THREE.Shape();
    shape.moveTo(s.ax, -s.az);
    shape.lineTo(s.bx, -s.bz);
    shape.lineTo(s.cx, -s.cz);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    extrude.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff2288,
      emissive: 0xff1476,
      emissiveIntensity: 0.78,
      roughness: 0.22,
      metalness: 0.15,
    });
    const mesh = new THREE.Mesh(extrude, mat);
    mesh.position.y = 0.02;
    mesh.castShadow = true;
    playfieldRoot.add(mesh);

    for (const [px, pz] of [[s.ax, s.az], [s.bx, s.bz], [s.cx, s.cz]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 12), chromeMat);
      post.position.set(px, 0.17, pz);
      playfieldRoot.add(post);
    }
    slingVisuals.set(s.id, { mat, mesh, flash: 0 });
  }

  // === 3 WILD ANIMATED KITCHEN POP BUMPERS (GLB + CUSTOM ANIMATED TOPPERS) ===
  const bumperVisuals = new Map<string, BumperVisual>();
  for (const b of BUMPERS) {
    const inst = bumperGltf.scene.clone();
    inst.position.set(b.x, 0, b.z);
    const domeMats: THREE.MeshStandardMaterial[] = [];
    const baseColor = new THREE.Color(b.color);
    const baseEmissive = new THREE.Color(b.emissive);
    inst.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const m = obj.material as THREE.MeshStandardMaterial;
        if (m && m.name === 'BumperDome') {
          const cloned = m.clone();
          cloned.color.copy(baseColor);
          cloned.emissive.copy(baseEmissive);
          cloned.emissiveIntensity = 0.72;
          obj.material = cloned;
          domeMats.push(cloned);
        }
      }
    });

    // Attach distinct animated kitchen prop topper on top of each bumper!
    const topper = buildBumperTopper(b.propKind);
    topper.position.set(0, 0.44, 0);
    inst.add(topper);

    playfieldRoot.add(inst);
    bumperVisuals.set(b.id, {
      group: inst,
      topper,
      propKind: b.propKind,
      domeMats,
      baseColor,
      baseEmissive,
      flash: 0,
      spinVel: 0,
      bouncePhase: Math.random() * Math.PI * 2,
    });
  }

  // === VARIED ANIMATED STANDUP RECIPE TARGETS ===
  const targetVisuals = new Map<string, TargetVisual>();
  for (const t of STANDUP_TARGETS) {
    const baseColor = new THREE.Color(t.color);
    const mat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 0.62,
      roughness: 0.24,
      metalness: 0.2,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.44), mat);
    mesh.position.set(t.x, 0.17, t.z);
    mesh.rotation.y = t.angle;
    mesh.castShadow = true;

    // Animated wobbling kitchen prop mounted right above the standup target
    const propGroup = buildTargetProp(t.propKind);
    propGroup.position.set(0, 0.18, 0);
    mesh.add(propGroup);

    playfieldRoot.add(mesh);
    targetVisuals.set(t.id, { mat, mesh, propGroup, flash: 0, wobble: 0, baseColor });
  }

  // === 3D WIREFORM RAMPS & SECRET DESSERT TUNNEL (with crazy corkscrew right ramp!) ===
  const rampCurves = new Map<'left_ramp' | 'right_ramp', THREE.CatmullRomCurve3>();
  const rampRailGroups: THREE.Group[] = [];
  const leftRampHoopMats: THREE.MeshStandardMaterial[] = [];
  const rightRampHoopMats: THREE.MeshStandardMaterial[] = [];
  const crazyRampSpinners: THREE.Group[] = [];
  const crazyRampPennants: THREE.Mesh[] = [];
  let crazyRampSignMat!: THREE.MeshStandardMaterial;
  let crazyRampSpiralMat!: THREE.MeshStandardMaterial;
  let crazyRampSignTex: THREE.CanvasTexture | null = null;
  const rampGateArchMats: THREE.MeshStandardMaterial[] = [];
  const rampRibbonMats: THREE.MeshPhysicalMaterial[] = [];
  for (const r of RAMP_ENTRIES) {
    const curve = new THREE.CatmullRomCurve3(r.points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    rampCurves.set(r.id, curve);

    if (r.id === 'left_ramp') {
      const { group: railGroup, hoopMats, ribbonMat } = buildWireformRail(curve, chromeMat, 0x39ff6a, 0x22dd55, 0.028);
      leftRampHoopMats.push(...hoopMats);
      rampRibbonMats.push(ribbonMat);
      rampRailGroups.push(railGroup);
      playfieldRoot.add(railGroup);
    } else {
      const crazy = buildCrazyWireformRail(curve, chromeMat);
      rightRampHoopMats.push(...crazy.hoopMats);
      rampRibbonMats.push(crazy.ribbonMat);
      crazyRampSpinners.push(...crazy.spinners);
      crazyRampPennants.push(...crazy.pennants);
      crazyRampSignMat = crazy.signMat;
      crazyRampSpiralMat = crazy.spiralMat;
      crazyRampSignTex = crazy.signTex;
      rampRailGroups.push(crazy.group);
      playfieldRoot.add(crazy.group);
    }

    const archMat = new THREE.MeshStandardMaterial({
      color: r.id === 'left_ramp' ? 0x52ff78 : 0xff2e93,
      emissive: r.id === 'left_ramp' ? 0x28ee44 : 0xff1e78,
      emissiveIntensity: 0.95,
      roughness: 0.22,
    });
    rampGateArchMats.push(archMat);
    const gateArch = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 10, 20, Math.PI), archMat);
    gateArch.position.set(r.x, 0.12, r.z);
    playfieldRoot.add(gateArch);
  }

  // === DISPOSITIVO GUARDA-BOLAS ("OLLA A PRESIÓN LOCK") + SARTÉN CENTRAL RETRÁCTIL ("SARTÉN POP") ===
  const ballLockVisual = buildBallLockDevice(chromeMat, darkMetalMat);
  playfieldRoot.add(ballLockVisual.group);

  const skilletVisual = buildSkilletPopRig(chromeMat);
  playfieldRoot.add(skilletVisual.group);

  const drainBarrierVisual = buildDrainBarrierRig(chromeMat, darkMetalMat);
  playfieldRoot.add(drainBarrierVisual.group);

  // Secret Dessert Ramp glowing neon accent rail & diverter arch
  const dessertRailMat = new THREE.MeshStandardMaterial({
    color: 0xff3be8,
    emissive: 0xff1ed4,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.6,
  });
  const dessertGateMat = new THREE.MeshStandardMaterial({
    color: 0xffe44d,
    emissive: 0xffcc00,
    emissiveIntensity: 0.18,
    roughness: 0.2,
  });
  const dessertRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 10, 24, Math.PI), dessertGateMat);
  dessertRing.position.set(-1.96, 0.16, -2.55);
  playfieldRoot.add(dessertRing);

  // === ILLUMINATED SCOOP HOLES / TELETRANSPORTERS ("PASA-PLATOS" & "TUBO DE PEDIDOS") ===
  const scoopVisuals = new Map<ScoopHoleId, ScoopVisual>();
  const pitMat = new THREE.MeshStandardMaterial({ color: 0x050208, roughness: 0.9, metalness: 0.1 });
  for (const h of SCOOP_HOLES) {
    const scoopGroup = new THREE.Group();
    scoopGroup.position.set(h.x, 0.01, h.z);

    // Dark recessed pit disc
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(h.radius * 0.92, h.radius * 0.85, 0.03, 24), pitMat);
    pit.position.y = 0.002;
    scoopGroup.add(pit);

    // Glowing neon outer bezel ring
    const baseColor = new THREE.Color(h.color);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: h.color,
      emissive: h.emissive,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.35,
    });
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(h.radius * 1.04, 0.038, 10, 28), outerRingMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.022;
    scoopGroup.add(outerRing);

    // Spinning inner energy vortex ring
    const vortexMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: h.color,
      emissiveIntensity: 1.1,
      roughness: 0.22,
      transparent: true,
      opacity: 0.88,
    });
    const vortexRing = new THREE.Mesh(
      new THREE.RingGeometry(h.radius * 0.38, h.radius * 0.68, 6, 1, 0, Math.PI * 1.45),
      vortexMat
    );
    vortexRing.rotation.x = -Math.PI / 2;
    vortexRing.position.y = 0.024;
    scoopGroup.add(vortexRing);

    // Chrome curved rear scoop hood so it reads as an authentic pinball scoop trap!
    const hood = new THREE.Mesh(
      new THREE.CylinderGeometry(h.radius * 1.08, h.radius * 1.12, 0.22, 18, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      chromeMat
    );
    hood.position.y = 0.11;
    hood.rotation.y = h.id === 'pasa_platos' ? -0.35 : 0.35;
    scoopGroup.add(hood);

    playfieldRoot.add(scoopGroup);
    scoopVisuals.set(h.id, {
      id: h.id,
      outerRingMat,
      vortexRing,
      vortexMat,
      baseColor,
      flash: 0,
    });
  }

  // Glowing translucent energy conduit line across deck linking the two scoop holes
  const scoopTunnelMat = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x00e5ff,
    emissiveIntensity: 0.38,
    roughness: 0.22,
    transparent: true,
    opacity: 0.48,
  });
  const tunnelSpan = Math.abs(SCOOP_HOLES[1].x - SCOOP_HOLES[0].x) - 0.52;
  const tunnelMidX = (SCOOP_HOLES[0].x + SCOOP_HOLES[1].x) * 0.5;
  const tunnelBar = new THREE.Mesh(new THREE.BoxGeometry(tunnelSpan, 0.008, 0.055), scoopTunnelMat);
  tunnelBar.position.set(tunnelMidX, 0.008, SCOOP_HOLES[0].z);
  tunnelBar.visible = false;
  playfieldRoot.add(tunnelBar);

  // === 3 SERVICE MODE PROGRESS INDICATOR LAMPS ===
  const serviceLampMats: THREE.MeshStandardMaterial[] = [];
  for (const lamp of SERVICE_LAMPS) {
    const lMat = new THREE.MeshStandardMaterial({
      color: 0xffaa00,
      emissive: 0xff6b00,
      emissiveIntensity: 0.28,
      roughness: 0.2,
    });
    serviceLampMats.push(lMat);
    const lDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.02, 16), lMat);
    lDisc.position.set(lamp.x, 0.015, lamp.z);
    const lTrim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 8, 18), chromeMat);
    lTrim.rotation.x = Math.PI / 2;
    lTrim.position.set(lamp.x, 0.025, lamp.z);
    playfieldRoot.add(lDisc, lTrim);
  }

  // === LIVE ANIMATED KITCHEN PROPS: SIZZLING STEAMING POTS + BOUNCING NEON SIGNS ===
  const sizzlePots: SizzlePotVisual[] = [];
  for (let i = 0; i < PLAYFIELD_POTS.length; i++) {
    const p = PLAYFIELD_POTS[i];
    const potGroup = new THREE.Group();
    potGroup.position.set(p.x, 0.02, p.z);

    const potMat = new THREE.MeshStandardMaterial({
      color: p.color,
      emissive: p.color,
      emissiveIntensity: 0.25,
      metalness: 0.65,
      roughness: 0.28,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.24, 18), potMat);
    body.position.y = 0.12;
    body.castShadow = true;
    potGroup.add(body);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 20), chromeMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.24;
    potGroup.add(rim);

    // Rattling lid that hops as steam escapes!
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.08, 18), chromeMat);
    lid.position.y = 0.27;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), potMat);
    knob.position.y = 0.05;
    lid.add(knob);
    potGroup.add(lid);

    playfieldRoot.add(potGroup);
    sizzlePots.push({ group: potGroup, lid, x: p.x, z: p.z, phase: i * 1.9, rattle: 0 });
  }

  // Bouncing neon kitchen star/flame signs along upper deck rails
  const bouncingSigns: THREE.Group[] = [];
  const signConfigs: { x: number; z: number; col: number }[] = [
    { x: -2.44, z: -1.92, col: 0xffd000 },
    { x: 1.90, z: -1.92, col: 0xff2e93 },
  ];
  for (const sc of signConfigs) {
    const sg = new THREE.Group();
    sg.position.set(sc.x, 0.48, sc.z);
    const sMat = new THREE.MeshStandardMaterial({
      color: sc.col,
      emissive: sc.col,
      emissiveIntensity: 0.88,
      roughness: 0.24,
    });
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), sMat);
    badge.scale.set(1.0, 1.15, 0.55);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 8, 18), sMat);
    sg.add(badge, halo);
    playfieldRoot.add(sg);
    bouncingSigns.push(sg);
  }

  // === PLAYFIELD GLOWING 3-CHEVRON DIRECTIONAL LANE GUIDES + 3D TARGET BEACONS ===
  const insertVisuals = new Map<TargetZoneId, THREE.MeshStandardMaterial>();
  const insertChevronGroups = new Map<TargetZoneId, THREE.MeshStandardMaterial[]>();
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(0, 0.25);
  chevronShape.lineTo(0.24, -0.10);
  chevronShape.lineTo(0.14, -0.16);
  chevronShape.lineTo(0, 0.04);
  chevronShape.lineTo(-0.14, -0.16);
  chevronShape.lineTo(-0.24, -0.10);
  chevronShape.closePath();
  const chevronGeo = new THREE.ShapeGeometry(chevronShape);
  chevronGeo.rotateX(-Math.PI / 2);

  for (const ins of INSERT_ARROWS) {
    const mats: THREE.MeshStandardMaterial[] = [];
    const group = new THREE.Group();
    group.position.set(ins.x, 0.016, ins.z);
    group.rotation.y = ins.rotY;
    // 3 spaced chevrons forming a clear directional runway pointing toward the target (-Z local)
    const offsets = [0.46, 0.0, -0.46];
    for (let i = 0; i < offsets.length; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: ins.color,
        emissive: ins.color,
        emissiveIntensity: 0.28,
        roughness: 0.2,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(chevronGeo, mat);
      mesh.position.set(0, 0, offsets[i]);
      const sc = 0.84 + i * 0.12;
      mesh.scale.set(sc, 1, sc);
      group.add(mesh);
      mats.push(mat);
    }
    playfieldRoot.add(group);
    insertVisuals.set(ins.zone, mats[1]);
    insertChevronGroups.set(ins.zone, mats);
  }

  // Dynamic 3D Active Target Halo + Floating Downward Aim Pointer
  const targetBeaconGroup = new THREE.Group();
  const targetBeaconRingMat = new THREE.MeshStandardMaterial({
    color: 0xffe033,
    emissive: 0xffe033,
    emissiveIntensity: 1.5,
    roughness: 0.18,
    transparent: true,
    opacity: 0.86,
  });
  const targetBeaconRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.036, 10, 32), targetBeaconRingMat);
  targetBeaconRing.rotation.x = Math.PI / 2;
  targetBeaconRing.position.y = 0.035;
  targetBeaconGroup.add(targetBeaconRing);

  const targetBeaconArrow = new THREE.Group();
  const targetBeaconArrowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffe033,
    emissiveIntensity: 1.85,
    roughness: 0.16,
  });
  const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), targetBeaconArrowMat);
  arrowCone.rotation.x = Math.PI;
  arrowCone.position.y = 0.0;
  const arrowStem = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 0.10), targetBeaconArrowMat);
  arrowStem.position.y = 0.24;
  targetBeaconArrow.add(arrowCone, arrowStem);
  targetBeaconArrow.position.y = 0.78;
  targetBeaconGroup.add(targetBeaconArrow);
  playfieldRoot.add(targetBeaconGroup);

  // Dedicated 3D Skill Shot Pulsing Beacon for top rollover lanes (initially hidden)
  const skillShotBeaconGroup = new THREE.Group();
  skillShotBeaconGroup.visible = false;
  const skillShotRingMat = new THREE.MeshStandardMaterial({
    color: 0xffe033,
    emissive: 0x00f5ff,
    emissiveIntensity: 2.0,
    roughness: 0.15,
    transparent: true,
    opacity: 0.92,
  });
  const skillShotRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 10, 28), skillShotRingMat);
  skillShotRing.rotation.x = Math.PI / 2;
  skillShotRing.position.y = 0.04;
  const skillShotPillarMat = new THREE.MeshStandardMaterial({
    color: 0xffe033,
    emissive: 0xffe033,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const skillShotPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 16, 1, true), skillShotPillarMat);
  skillShotPillar.position.y = 0.70;
  const skillShotDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), skillShotRingMat);
  skillShotDiamond.position.y = 1.15;
  skillShotBeaconGroup.add(skillShotRing, skillShotPillar, skillShotDiamond);
  playfieldRoot.add(skillShotBeaconGroup);

  // Secondary Dessert Ramp Open Beacon (at Left Ramp Entrance -1.96, -2.45)
  const dessertBeaconGroup = new THREE.Group();
  dessertBeaconGroup.position.set(-1.96, 0.03, -2.45);
  dessertBeaconGroup.visible = false;
  const dessertBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff77cc,
    emissive: 0xff4df0,
    emissiveIntensity: 1.65,
    roughness: 0.18,
    transparent: true,
    opacity: 0.88,
  });
  const dessertHalo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 10, 28), dessertBeaconMat);
  dessertHalo.rotation.x = Math.PI / 2;
  const dessertArrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.30, 4), dessertBeaconMat);
  dessertArrow.rotation.x = Math.PI;
  dessertArrow.position.y = 0.86;
  dessertBeaconGroup.add(dessertHalo, dessertArrow);
  playfieldRoot.add(dessertBeaconGroup);

  // === FLIPPERS (GLB) + RECESSED DECK PIVOT BUSHINGS (LOWER + SMALLER UPPER MINI-FLIPPERS) ===
  const leftFlipperAccentMats: THREE.MeshStandardMaterial[] = [];
  const rightFlipperAccentMats: THREE.MeshStandardMaterial[] = [];

  const mountFlipper = (
    pivotPos: { x: number; z: number },
    accentBucket: THREE.MeshStandardMaterial[],
    modelScale = 0.84,
    bushingScale = 1.0
  ): THREE.Group => {
    const bushing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * bushingScale, 0.20 * bushingScale, 0.025, 24),
      darkMetalMat
    );
    bushing.position.set(pivotPos.x, 0.012, pivotPos.z);
    playfieldRoot.add(bushing);

    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18 * bushingScale, 0.014 * bushingScale, 10, 24),
      chromeMat
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.set(pivotPos.x, 0.024, pivotPos.z);
    playfieldRoot.add(trimRing);

    const pivot = new THREE.Group();
    pivot.position.set(pivotPos.x, 0.02, pivotPos.z);
    const model = flipperGltf.scene.clone();
    model.scale.setScalar(modelScale);
    model.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        const mat = o.material as THREE.MeshStandardMaterial;
        if (mat && mat.name === 'FlipperAccent') {
          const cloned = mat.clone();
          o.material = cloned;
          accentBucket.push(cloned);
        }
      }
    });
    pivot.add(model);
    playfieldRoot.add(pivot);
    return pivot;
  };

  const leftFlipperPivot = mountFlipper(FLIPPER_LEFT_PIVOT, leftFlipperAccentMats, 0.84, 1.0);
  const rightFlipperPivot = mountFlipper(FLIPPER_RIGHT_PIVOT, rightFlipperAccentMats, 0.84, 1.0);
  const upperLeftFlipperPivot = mountFlipper(UPPER_FLIPPER_LEFT_PIVOT, leftFlipperAccentMats, 0.56, 0.78);
  const upperRightFlipperPivot = mountFlipper(UPPER_FLIPPER_RIGHT_PIVOT, rightFlipperAccentMats, 0.56, 0.78);

  // Compact chrome mini-guide rails feeding wall-hugging balls cleanly onto the upper mini-flippers
  const addUpperFeedRail = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ang = -Math.atan2(dz, dx);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.24, 0.065), chromeMat);
    rail.position.set((x1 + x2) * 0.5, 0.13, (z1 + z2) * 0.5);
    rail.rotation.y = ang;
    rail.castShadow = true;
    playfieldRoot.add(rail);
  };
  addUpperFeedRail(PLAYFIELD_LEFT, -0.02, UPPER_FLIPPER_LEFT_PIVOT.x - 0.06, UPPER_FLIPPER_LEFT_PIVOT.z + 0.02);
  addUpperFeedRail(PLAYFIELD_RIGHT, -0.02, UPPER_FLIPPER_RIGHT_PIVOT.x + 0.06, UPPER_FLIPPER_RIGHT_PIVOT.z + 0.02);

  // === KITCHEN ROLLING-PIN PLUNGER ASSEMBLY (RODILLO DE AMASAR + RESORTE) ===
  const plungerMesh = new THREE.Group();
  const woodBarrelMat = new THREE.MeshStandardMaterial({
    color: 0xd99b52,
    roughness: 0.44,
    metalness: 0.06,
  });
  const woodHandleMat = new THREE.MeshStandardMaterial({
    color: 0xb67432,
    roughness: 0.5,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf7c948,
    roughness: 0.24,
    metalness: 0.86,
  });
  const siliconeTipMat = new THREE.MeshStandardMaterial({
    color: 0xff2454,
    emissive: 0x550818,
    emissiveIntensity: 0.35,
    roughness: 0.34,
  });

  // Front red silicone pastry bumper tip that strikes the ball
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.128, 0.12, 18), siliconeTipMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.set(0, 0.16, 0);

  // Front brass ferrule collar
  const frontCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.05, 18), brassMat);
  frontCollar.rotation.x = Math.PI / 2;
  frontCollar.position.set(0, 0.16, 0.085);

  // Sculpted wooden rolling-pin barrel
  const rollingBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.56, 20), woodBarrelMat);
  rollingBarrel.rotation.x = Math.PI / 2;
  rollingBarrel.position.set(0, 0.16, 0.39);
  rollingBarrel.castShadow = true;

  // Rear brass collar & tapered neck
  const rearCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.088, 0.06, 18), brassMat);
  rearCollar.rotation.x = Math.PI / 2;
  rearCollar.position.set(0, 0.16, 0.70);

  // Chrome plunger shaft running through the compression spring
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.82, 14), chromeMat);
  rod.rotation.x = Math.PI / 2;
  rod.position.set(0, 0.16, 1.06);

  // Turned wooden rolling-pin rear pull handle + red end pommel
  const handleGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.086, 0.28, 16), woodHandleMat);
  handleGrip.rotation.x = Math.PI / 2;
  handleGrip.position.set(0, 0.16, 1.44);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 14), siliconeTipMat);
  knob.position.set(0, 0.16, 1.60);

  plungerMesh.add(tip, frontCollar, rollingBarrel, rearCollar, rod, handleGrip, knob);
  plungerMesh.position.set(SHOOTER_CENTER_X, 0, 4.72);
  playfieldRoot.add(plungerMesh);

  // Visible helical stainless-steel compression spring anchored at rear shooter housing (z = 5.46)
  const springPts: THREE.Vector3[] = [];
  const springTurns = 7;
  const springSamples = 56;
  const springLen = 0.74;
  for (let i = 0; i <= springSamples; i++) {
    const u = i / springSamples;
    const ang = u * springTurns * Math.PI * 2;
    const r = 0.088;
    springPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.16 + Math.sin(ang) * r, -u * springLen));
  }
  const springCurve = new THREE.CatmullRomCurve3(springPts);
  const plungerSpring = new THREE.Mesh(new THREE.TubeGeometry(springCurve, 64, 0.015, 7, false), chromeMat);
  plungerSpring.position.set(SHOOTER_CENTER_X, 0, 5.46);
  playfieldRoot.add(plungerSpring);

  // === EXPRESS FOOD CART BONUS TARGET (GLB) + POP-UP CHEF HAT ===
  const foodCartGroup = new THREE.Group();
  const cartModel = cartGltf.scene.clone();
  cartModel.scale.setScalar(0.68);
  cartModel.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  foodCartGroup.add(cartModel);

  const cartChefHat = new THREE.Group();
  const toqueMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe8c0, emissiveIntensity: 0.12, roughness: 0.38 });
  const toqueBand = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.10, 14), toqueMat);
  toqueBand.position.y = 0.05;
  const toquePuff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), toqueMat);
  toquePuff.scale.set(1.15, 0.78, 1.05);
  toquePuff.position.y = 0.15;
  const redBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.025, 14),
    new THREE.MeshStandardMaterial({ color: 0xff1e56, emissive: 0xff1e56, emissiveIntensity: 0.38 })
  );
  redBand.position.y = 0.025;
  cartChefHat.add(toqueBand, toquePuff, redBand);
  cartChefHat.position.set(0, 0.42, 0);
  foodCartGroup.add(cartChefHat);

  foodCartGroup.position.set(PLAYFIELD_CENTER_X, 0.02, CART_TRACK_Z);
  foodCartGroup.visible = false;
  playfieldRoot.add(foodCartGroup);

  const cartTrack = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.012, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xff4dd2,
      emissive: 0xff1fb4,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    })
  );
  cartTrack.position.set(PLAYFIELD_CENTER_X, 0.008, CART_TRACK_Z);
  playfieldRoot.add(cartTrack);

  // === 3 PRE-ALLOCATED CHROME STEEL PINBALLS (for 3-Ball Multiball!) ===
  const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 28, 24);
  const ballMats = [
    new THREE.MeshStandardMaterial({ color: 0xf4f8ff, metalness: 0.98, roughness: 0.06, envMapIntensity: 1.55 }),
    new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xff9500, emissiveIntensity: 0.16, metalness: 0.95, roughness: 0.08, envMapIntensity: 1.5 }),
    new THREE.MeshStandardMaterial({ color: 0xc8f4ff, emissive: 0x00d0ff, emissiveIntensity: 0.16, metalness: 0.95, roughness: 0.08, envMapIntensity: 1.5 }),
  ];
  const shadowGeo = new THREE.PlaneGeometry(BALL_RADIUS * 2.5, BALL_RADIUS * 2.5);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = createContactShadowMaterial();

  const ballMeshes: THREE.Mesh[] = [];
  const ballShadows: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const bm = new THREE.Mesh(ballGeo, ballMats[i]);
    bm.castShadow = true;
    bm.visible = i === 0;
    bm.position.set(SHOOTER_CENTER_X, i === 0 ? BALL_RADIUS : -10, 4.38);
    playfieldRoot.add(bm);
    ballMeshes.push(bm);

    const bs = new THREE.Mesh(shadowGeo, shadowMat);
    bs.visible = i === 0;
    bs.position.set(SHOOTER_CENTER_X, 0.012, 4.38);
    playfieldRoot.add(bs);
    ballShadows.push(bs);
  }

  // === CRISP, HIGH-CONTRAST ARCADE LIGHTING RIG (constant light count, zero glare!) ===
  const hemiLight = new THREE.HemisphereLight(0xffe8d6, 0x160a24, 0.44);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff0dc, 1.08);
  keyLight.position.set(4.2, 12.2, 3.8);
  keyLight.castShadow = true;
  const shadowSize = window.innerWidth < 700 ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 7.5;
  keyLight.shadow.camera.bottom = -7.5;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38d8ff, 0.46);
  rimLight.position.set(-5.5, 6.0, -7.0);
  scene.add(rimLight);

  // 2 pooled playfield dynamic arcade flasher PointLights (always visible=true, animated via color/intensity!)
  const bumperGlowLight = new THREE.PointLight(0xff7a2e, 1.45, 9.0, 1.8);
  bumperGlowLight.position.set(-0.26, 2.0, -1.4);
  playfieldRoot.add(bumperGlowLight);

  const lowerGlowLight = new THREE.PointLight(0xffb800, 0.95, 8.0, 1.8);
  lowerGlowLight.position.set(-0.28, 2.1, 2.75);
  playfieldRoot.add(lowerGlowLight);

  return {
    cabinetGroup,
    playfieldRoot,
    deckMat,
    ballMeshes,
    ballMats,
    ballShadows,
    leftFlipperPivot,
    rightFlipperPivot,
    upperLeftFlipperPivot,
    upperRightFlipperPivot,
    leftFlipperAccentMats,
    rightFlipperAccentMats,
    plungerMesh,
    plungerSpring,
    foodCartGroup,
    cartChefHat,
    bumperVisuals,
    slingVisuals,
    targetVisuals,
    scoopVisuals,
    scoopTunnelMat,
    serviceLampMats,
    sizzlePots,
    bouncingSigns,
    insertVisuals,
    insertChevronGroups,
    targetBeaconGroup,
    targetBeaconRing,
    targetBeaconRingMat,
    targetBeaconArrow,
    targetBeaconArrowMat,
    skillShotBeaconGroup,
    skillShotRingMat,
    skillShotPillarMat,
    dessertBeaconGroup,
    dessertBeaconMat,
    dessertGateMat,
    dessertRailMat,
    leftRampHoopMats,
    rightRampHoopMats,
    crazyRampSpinners,
    crazyRampPennants,
    crazyRampSignMat,
    crazyRampSpiralMat,
    rampGateArchMats,
    rampRibbonMats,
    ballLockVisual,
    skilletVisual,
    drainBarrierVisual,
    cabinetLedMats,
    chaserBulbs,
    hemiLight,
    keyLight,
    bumperGlowLight,
    lowerGlowLight,
    rimLight,
    griddleGlowMat,
    transliteMat,
    dmdPivotGroup,
    dmdMat,
    serviceDmdMat,
    dmdWorldCenter,
    coinIntroGroup,
    introHandGroup,
    introCoinMesh,
    coinSlotMat,
    texturesToWarm: [
      playfieldTex,
      transliteTex,
      dmdTexture,
      serviceDmdTexture,
      ballLockVisual.statusTex,
      ...(crazyRampSignTex ? [crazyRampSignTex] : []),
    ],
    rampCurves,
    rampRailGroups,
  };
}
