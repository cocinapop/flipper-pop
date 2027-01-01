import RAPIER from '@dimforge/rapier3d-compat';
import {
  BALL_LOCK_POS,
  BALL_RADIUS,
  BUMPERS,
  CART_MAX_X,
  CART_MIN_X,
  CART_TRACK_Z,
  DRAIN_BARRIER_POS,
  FLIPPER_LEFT_PIVOT,
  FLIPPER_LEFT_REST,
  FLIPPER_LEFT_UP,
  FLIPPER_LENGTH,
  FLIPPER_RIGHT_PIVOT,
  FLIPPER_RIGHT_REST,
  FLIPPER_RIGHT_UP,
  PLAYFIELD_CENTER_X,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  RAMP_ENTRIES,
  SCOOP_HOLES,
  SHOOTER_CENTER_X,
  SHOOTER_DIVIDER_X,
  SHOOTER_OUTER_X,
  SKILLET_POP_POS,
  SLINGSHOTS,
  STANDUP_TARGETS,
  TOP_ROLLOVERS,
  UPPER_FLIPPER_LEFT_PIVOT,
  UPPER_FLIPPER_LENGTH,
  UPPER_FLIPPER_RIGHT_PIVOT,
} from './layout';
import type { ScoopHoleId, TargetZoneId } from './types';

export const MAX_BALLS = 3;

export type SkilletPhase = 'hidden' | 'rising' | 'open' | 'cooking' | 'ejecting' | 'lowering';

export interface ActiveRampState {
  id: 'left_ramp' | 'right_ramp';
  t: number;
  duration: number;
  speedNorm: number;
}

export interface ActiveScoopState {
  fromId: ScoopHoleId;
  toId: ScoopHoleId;
  phase: 'suck' | 'tunnel';
  t: number;
  suckDuration: number;
  tunnelDuration: number;
}

export interface ActiveSkilletBallState {
  angle: number;
  radius: number;
  hopPhase: number;
}

export interface BallInstance {
  index: number;
  body: RAPIER.RigidBody;
  active: boolean;
  activeRamp: ActiveRampState | null;
  activeScoop: ActiveScoopState | null;
  activeLock: boolean;
  activeSkillet: ActiveSkilletBallState | null;
  stuckTimer: number;
  lastMovedPos: { x: number; z: number };
  cooldowns: Map<string, number>;
}

interface PendingSpawn {
  holeId: ScoopHoleId;
  delay: number;
}

interface PendingLockSpawn {
  delay: number;
  slotIndex: number;
}

export interface PhysicsCallbacks {
  onBumperHit: (id: string, x: number, z: number, points: number) => void;
  onSlingshotHit: (id: string, x: number, z: number) => void;
  onTargetHit: (id: string, zone: TargetZoneId, x: number, z: number) => void;
  onRolloverHit: (id: string, x: number, z: number) => void;
  onRampEnter: (id: 'left_ramp' | 'right_ramp', speedNorm: number) => void;
  onScoopEnter: (fromId: ScoopHoleId, toId: ScoopHoleId, ballIndex: number) => void;
  onScoopEject: (toId: ScoopHoleId, ballIndex: number) => void;
  onCartHit: (x: number, z: number) => void;
  onFlipperHit?: (side: 'left' | 'right', x: number, z: number) => void;
  onSideLanePass?: (side: 'left' | 'right', laneType: 'upper' | 'inlane', x: number, z: number) => void;
  onBallDrain: (ballIndex: number, remainingActive: number) => void;
  onBallLockCapture?: (lockedCount: number, isFull: boolean) => void;
  onBallLockMultiballEject?: () => void;
  onBallLockJackpot?: (x: number, z: number) => void;
  onSkilletPhaseChange?: (phase: SkilletPhase) => void;
  onSkilletBallCapture?: (ballCount: number) => void;
  onSkilletCookTick?: (ballCount: number, x: number, z: number) => void;
  onSkilletEject?: (ballCount: number) => void;
  onDrainBarrierHit?: (x: number, z: number) => void;
  onDrainBarrierEnd?: () => void;
}

export class PinballPhysics {
  public world!: RAPIER.World;
  public balls: BallInstance[] = [];
  public leftFlipperBody!: RAPIER.RigidBody;
  public rightFlipperBody!: RAPIER.RigidBody;
  public upperLeftFlipperBody!: RAPIER.RigidBody;
  public upperRightFlipperBody!: RAPIER.RigidBody;
  public cartBody!: RAPIER.RigidBody;
  public drainBarrierBody!: RAPIER.RigidBody;

  public leftFlipperAngle = FLIPPER_LEFT_REST;
  public rightFlipperAngle = FLIPPER_RIGHT_REST;
  public leftFlipperPressed = false;
  public rightFlipperPressed = false;
  private leftFlipperPulseTimer = 0;
  private rightFlipperPulseTimer = 0;

  public triggerLeftFlipperPulse(minDuration = 0.092): void {
    this.leftFlipperPulseTimer = Math.max(this.leftFlipperPulseTimer, minDuration);
  }

  public triggerRightFlipperPulse(minDuration = 0.092): void {
    this.rightFlipperPulseTimer = Math.max(this.rightFlipperPulseTimer, minDuration);
  }

  public isLeftFlipperActive(): boolean {
    return this.leftFlipperPressed || this.leftFlipperPulseTimer > 0;
  }

  public isRightFlipperActive(): boolean {
    return this.rightFlipperPressed || this.rightFlipperPulseTimer > 0;
  }

  public resetFlippers(): void {
    this.leftFlipperPressed = false;
    this.rightFlipperPressed = false;
    this.leftFlipperPulseTimer = 0;
    this.rightFlipperPulseTimer = 0;
  }

  public cartActive = false;
  public cartX = CART_MIN_X;
  private cartDir = 1;
  private cartCycleTimer = 3.0;

  // Olla a Presión Ball Lock state
  public lockedBalls = 0;
  public lockEjecting = false;
  public ballLockGlobalCooldown = 0;
  private lockEjectTimer = 0;
  private pendingLockSpawns: PendingLockSpawn[] = [];

  // Sartén Pop central retractable skillet state
  public skilletPhase: SkilletPhase = 'hidden';
  public skilletTimer = 0;
  public skilletHeightNorm = 0;
  private skilletCookTickTimer = 0;
  private skilletEjectSide = 1;

  // Valla protectora temporal en la salida (solo en Multiball épico)
  public drainBarrierActive = false;
  public drainBarrierTimeLeft = 0;
  public drainBarrierHeightNorm = 0;

  private pendingSpawns: PendingSpawn[] = [];
  private oneWayGateClosed = false;
  private oneWayGateCollider: RAPIER.Collider | null = null;
  private callbacks: PhysicsCallbacks;

  constructor(callbacks: PhysicsCallbacks) {
    this.callbacks = callbacks;
  }

  /** Primary active ball rigid body (for camera / telemetry). */
  public get ballBody(): RAPIER.RigidBody {
    for (const b of this.balls) {
      if (b.active) return b.body;
    }
    return this.balls[0].body;
  }

  /** First active ramp ride (used for rail POV camera). */
  public get activeRamp(): ActiveRampState | null {
    for (const b of this.balls) {
      if (b.active && b.activeRamp) return b.activeRamp;
    }
    return null;
  }

  /** First active scoop transit (used for scoop tunnel POV camera). */
  public get activeScoop(): { state: ActiveScoopState; ball: BallInstance } | null {
    for (const b of this.balls) {
      if (b.active && b.activeScoop) return { state: b.activeScoop, ball: b };
    }
    return null;
  }

  public getActiveBallCount(): number {
    let count = 0;
    for (const b of this.balls) {
      if (b.active) count++;
    }
    return count;
  }

  async init(): Promise<void> {
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0.0, y: -22.0, z: 6.15 });

    this.buildStaticTable();
    this.buildFlippers();
    this.buildCart();
    this.buildDrainBarrier();
    this.buildBalls();
  }

  private addWallBox(
    cx: number,
    cy: number,
    cz: number,
    hx: number,
    hy: number,
    hz: number,
    rotY = 0,
    restitution = 0.66,
    friction = 0.025
  ): RAPIER.Collider {
    const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setTranslation(cx, cy, cz)
      .setRestitution(restitution)
      .setFriction(friction)
      .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Average)
      .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min);
    if (rotY !== 0) {
      desc.setRotation({ x: 0, y: Math.sin(rotY * 0.5), z: 0, w: Math.cos(rotY * 0.5) });
    }
    return this.world.createCollider(desc);
  }

  private addWallSegment(
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    halfThick = 0.055,
    restitution = 0.68,
    friction = 0.022
  ): RAPIER.Collider {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = -Math.atan2(dz, dx);
    return this.addWallBox((x1 + x2) * 0.5, 0.25, (z1 + z2) * 0.5, len * 0.5, 0.35, halfThick, angle, restitution, friction);
  }

  private buildStaticTable(): void {
    // Low-friction lacquered deck floor and glass ceiling for silky-smooth fast ball glide
    this.addWallBox(0, -0.25, 0, 3.2, 0.25, 5.8, 0, 0.08, 0.02);
    this.addWallBox(0, 0.95, 0, 3.2, 0.15, 5.8, 0, 0.12, 0.018);

    // Side walls & shooter lane divider: snappy, lively arcade rebounds that keep momentum high
    this.addWallBox(PLAYFIELD_LEFT - 0.15, 0.3, 0, 0.15, 0.5, 5.6, 0, 0.86, 0.018);
    this.addWallBox(SHOOTER_OUTER_X + 0.15, 0.3, 0, 0.15, 0.5, 5.6, 0, 0.80, 0.018);
    this.addWallBox(SHOOTER_CENTER_X, 0.3, 4.92, 0.35, 0.5, 0.18, 0, 0.22, 0.04);
    this.addWallBox(SHOOTER_DIVIDER_X, 0.3, 0.85, 0.06, 0.5, 4.30, 0, 0.86, 0.018);

    // Top curved arch: fast, fluid whip into upper lanes
    const segs = 22;
    let prevX = Math.cos(0) * 2.70;
    let prevZ = -3.45 - Math.sin(0) * 1.72;
    for (let i = 1; i <= segs; i++) {
      const ang = (i / segs) * Math.PI;
      const nx = Math.cos(ang) * 2.70;
      const nz = -3.45 - Math.sin(ang) * 1.72;
      this.addWallSegment(prevX, prevZ, nx, nz, 0.08, 0.76, 0.016);
      prevX = nx;
      prevZ = nz;
    }

    // Apron guide rails feeding cleanly onto flippers (controlled bounce, low drag)
    this.addWallSegment(PLAYFIELD_LEFT, 3.04, FLIPPER_LEFT_PIVOT.x - 0.11, FLIPPER_LEFT_PIVOT.z + 0.04, 0.055, 0.42, 0.022);
    this.addWallSegment(PLAYFIELD_RIGHT, 3.04, FLIPPER_RIGHT_PIVOT.x + 0.11, FLIPPER_RIGHT_PIVOT.z + 0.04, 0.055, 0.42, 0.022);

    // Compact upper guide rails feeding wall-hugging balls cleanly onto the upper mini-flippers
    this.addWallSegment(PLAYFIELD_LEFT, -0.02, UPPER_FLIPPER_LEFT_PIVOT.x - 0.06, UPPER_FLIPPER_LEFT_PIVOT.z + 0.02, 0.042, 0.44, 0.022);
    this.addWallSegment(PLAYFIELD_RIGHT, -0.02, UPPER_FLIPPER_RIGHT_PIVOT.x + 0.06, UPPER_FLIPPER_RIGHT_PIVOT.z + 0.02, 0.042, 0.44, 0.022);

    for (const dx of [-1.42, -0.66, 0.10, 0.86]) {
      this.addWallBox(dx, 0.25, -4.15, 0.045, 0.35, 0.36, 0, 0.74, 0.022);
    }

    for (const s of SLINGSHOTS) {
      this.addWallSegment(s.ax, s.az, s.bx, s.bz, 0.05, 0.84, 0.022);
      this.addWallSegment(s.bx, s.bz, s.cx, s.cz, 0.05, 0.84, 0.022);
      this.addWallSegment(s.cx, s.cz, s.ax, s.az, 0.06, 0.94, 0.02);
    }

    for (const b of BUMPERS) {
      const col = RAPIER.ColliderDesc.cylinder(0.32, b.radius)
        .setTranslation(b.x, 0.22, b.z)
        .setRestitution(1.02)
        .setFriction(0.02);
      this.world.createCollider(col);
    }

    for (const t of STANDUP_TARGETS) {
      this.addWallBox(t.x, 0.22, t.z, 0.08, 0.32, 0.23, t.angle, 0.90, 0.022);
    }
  }

  private setOneWayGate(closed: boolean): void {
    if (this.oneWayGateClosed === closed) return;
    this.oneWayGateClosed = closed;
    if (closed) {
      this.oneWayGateCollider = this.addWallSegment(SHOOTER_DIVIDER_X, -3.45, SHOOTER_OUTER_X, -3.95, 0.06, 0.72, 0.02);
    } else if (this.oneWayGateCollider) {
      this.world.removeCollider(this.oneWayGateCollider, true);
      this.oneWayGateCollider = null;
    }
  }

  private buildFlippers(): void {
    const makeFlipper = (px: number, pz: number, angle: number, length = FLIPPER_LENGTH, capRadius = 0.095) => {
      const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(px, BALL_RADIUS, pz)
        .setRotation({ x: 0, y: Math.sin(angle * 0.5), z: 0, w: Math.cos(angle * 0.5) });
      const rb = this.world.createRigidBody(rbDesc);
      // Smooth rounded capsule along local +X (zero sharp corners to pinch balls!)
      const halfSeg = Math.max(0.05, (length - capRadius * 1.68) * 0.5);
      const col = RAPIER.ColliderDesc.capsule(halfSeg, capRadius)
        .setTranslation(length * 0.45, 0, 0)
        .setRotation({ x: 0, y: 0, z: Math.sin(Math.PI * 0.25), w: Math.cos(Math.PI * 0.25) })
        .setRestitution(0.14)
        .setFriction(0.12);
      this.world.createCollider(col, rb);
      return rb;
    };

    this.leftFlipperBody = makeFlipper(FLIPPER_LEFT_PIVOT.x, FLIPPER_LEFT_PIVOT.z, FLIPPER_LEFT_REST, FLIPPER_LENGTH, 0.095);
    this.rightFlipperBody = makeFlipper(FLIPPER_RIGHT_PIVOT.x, FLIPPER_RIGHT_PIVOT.z, FLIPPER_RIGHT_REST, FLIPPER_LENGTH, 0.095);
    this.upperLeftFlipperBody = makeFlipper(
      UPPER_FLIPPER_LEFT_PIVOT.x,
      UPPER_FLIPPER_LEFT_PIVOT.z,
      FLIPPER_LEFT_REST,
      UPPER_FLIPPER_LENGTH,
      0.078
    );
    this.upperRightFlipperBody = makeFlipper(
      UPPER_FLIPPER_RIGHT_PIVOT.x,
      UPPER_FLIPPER_RIGHT_PIVOT.z,
      FLIPPER_RIGHT_REST,
      UPPER_FLIPPER_LENGTH,
      0.078
    );
  }

  private buildCart(): void {
    const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -5, CART_TRACK_Z);
    this.cartBody = this.world.createRigidBody(rbDesc);
    const col = RAPIER.ColliderDesc.cylinder(0.28, 0.26)
      .setRestitution(1.1)
      .setFriction(0.02);
    this.world.createCollider(col, this.cartBody);
  }

  private buildDrainBarrier(): void {
    const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
      DRAIN_BARRIER_POS.x,
      -4.0,
      DRAIN_BARRIER_POS.z
    );
    this.drainBarrierBody = this.world.createRigidBody(rbDesc);
    const col = RAPIER.ColliderDesc.cuboid(
      DRAIN_BARRIER_POS.halfWidth,
      0.26,
      DRAIN_BARRIER_POS.halfThick
    )
      .setRestitution(1.12)
      .setFriction(0.02);
    this.world.createCollider(col, this.drainBarrierBody);
  }

  public activateDrainBarrier(duration = 12.0): void {
    this.drainBarrierActive = true;
    this.drainBarrierTimeLeft = Math.max(this.drainBarrierTimeLeft, duration);
  }

  public deactivateDrainBarrier(): void {
    this.drainBarrierActive = false;
    this.drainBarrierTimeLeft = 0;
  }

  private buildBalls(): void {
    this.balls = [];
    for (let i = 0; i < MAX_BALLS; i++) {
      const startX = i === 0 ? SHOOTER_CENTER_X : i * 1.2;
      const startY = i === 0 ? BALL_RADIUS : -10;
      const startZ = i === 0 ? 4.38 : 0;
      const rbDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(startX, startY, startZ)
        .setLinearDamping(0.026)
        .setAngularDamping(0.10)
        .setCcdEnabled(true);
      const body = this.world.createRigidBody(rbDesc);
      const col = RAPIER.ColliderDesc.ball(BALL_RADIUS)
        .setRestitution(0.66)
        .setFriction(0.032)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Average)
        .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
        .setDensity(2.6);
      this.world.createCollider(col, body);
      if (i > 0) {
        body.setGravityScale(0, false);
        body.sleep();
      }
      this.balls.push({
        index: i,
        body,
        active: i === 0,
        activeRamp: null,
        activeScoop: null,
        activeLock: false,
        activeSkillet: null,
        stuckTimer: 0,
        lastMovedPos: { x: startX, z: startZ },
        cooldowns: new Map<string, number>(),
      });
    }
  }

  private parkBall(ball: BallInstance): void {
    ball.active = false;
    ball.activeRamp = null;
    ball.activeScoop = null;
    ball.activeLock = false;
    ball.activeSkillet = null;
    ball.stuckTimer = 0;
    ball.cooldowns.clear();
    ball.body.setGravityScale(0, false);
    ball.body.setTranslation({ x: ball.index * 1.2, y: -10, z: 0 }, true);
    ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    ball.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    ball.body.sleep();
  }

  public getSkilletBallCount(): number {
    let c = 0;
    for (const b of this.balls) {
      if (b.active && b.activeSkillet) c++;
    }
    return c;
  }

  public resetAllMechanics(): void {
    this.lockedBalls = 0;
    this.lockEjecting = false;
    this.ballLockGlobalCooldown = 0;
    this.lockEjectTimer = 0;
    this.pendingLockSpawns = [];
    this.skilletPhase = 'hidden';
    this.skilletTimer = 0;
    this.skilletHeightNorm = 0;
    this.skilletCookTickTimer = 0;
    this.drainBarrierActive = false;
    this.drainBarrierTimeLeft = 0;
    this.drainBarrierHeightNorm = 0;
    this.drainBarrierBody?.setNextKinematicTranslation({ x: DRAIN_BARRIER_POS.x, y: -4.0, z: DRAIN_BARRIER_POS.z });
  }

  resetBallToShooter(): void {
    this.pendingSpawns = [];
    this.pendingLockSpawns = [];
    this.lockEjecting = false;
    this.lockEjectTimer = 0;
    this.drainBarrierActive = false;
    this.drainBarrierTimeLeft = 0;
    this.drainBarrierHeightNorm = 0;
    this.drainBarrierBody?.setNextKinematicTranslation({ x: DRAIN_BARRIER_POS.x, y: -4.0, z: DRAIN_BARRIER_POS.z });
    if (this.skilletPhase !== 'hidden') {
      this.skilletPhase = 'hidden';
      this.skilletTimer = 0;
      this.skilletHeightNorm = 0;
      this.skilletCookTickTimer = 0;
      this.callbacks.onSkilletPhaseChange?.('hidden');
    }
    this.setOneWayGate(false);
    for (let i = 0; i < this.balls.length; i++) {
      const b = this.balls[i];
      if (i === 0) {
        b.active = true;
        b.activeRamp = null;
        b.activeScoop = null;
        b.activeLock = false;
        b.activeSkillet = null;
        b.stuckTimer = 0;
        b.cooldowns.clear();
        b.lastMovedPos = { x: SHOOTER_CENTER_X, z: 4.38 };
        b.body.setGravityScale(1, true);
        b.body.setTranslation({ x: SHOOTER_CENTER_X, y: BALL_RADIUS, z: 4.38 }, true);
        b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        b.body.wakeUp();
      } else {
        this.parkBall(b);
      }
    }
  }

  /**
   * Captures a ball into the "Olla a Presión" Ball Lock (1/3 -> 2/3 -> 3/3 EXPLOSIVE MULTIBALL!).
   */
  public triggerBallLockEntry(ballIndex?: number, respectCooldown = false): void {
    const ball =
      (ballIndex !== undefined ? this.balls[ballIndex] : undefined) ??
      this.balls.find((b) => b.active && !b.activeRamp && !b.activeScoop && !b.activeLock && !b.activeSkillet) ??
      this.balls[0];
    if (!ball || !ball.active) return;

    // If Multiball is already active, lock is erupting, or global lock cooldown is active, kick back out as a Pressure Jackpot!
    if (this.getActiveBallCount() > 1 || this.lockEjecting || (respectCooldown && this.ballLockGlobalCooldown > 0)) {
      ball.cooldowns.set('ball_lock', 2.0);
      ball.body.setLinvel(
        {
          x: BALL_LOCK_POS.ejectVx + (Math.random() - 0.5) * 1.4,
          y: 0,
          z: BALL_LOCK_POS.ejectVz + (Math.random() - 0.5) * 1.2,
        },
        true
      );
      this.callbacks.onBallLockJackpot?.(BALL_LOCK_POS.x, BALL_LOCK_POS.z);
      return;
    }

    ball.activeRamp = null;
    ball.activeScoop = null;
    ball.activeSkillet = null;
    this.lockedBalls = Math.min(3, this.lockedBalls + 1);

    if (this.lockedBalls < 3) {
      // Visually stored in the pressure cooker; serve a fresh ball to the shooter lane (no life lost!)
      this.ballLockGlobalCooldown = 9.0;
      this.setOneWayGate(false);
      ball.activeLock = false;
      ball.stuckTimer = 0;
      ball.cooldowns.clear();
      ball.cooldowns.set('ball_lock', 2.0);
      ball.lastMovedPos = { x: SHOOTER_CENTER_X, z: 4.38 };
      ball.body.setGravityScale(1, true);
      ball.body.setTranslation({ x: SHOOTER_CENTER_X, y: BALL_RADIUS, z: 4.38 }, true);
      ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      ball.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      ball.body.wakeUp();
      this.callbacks.onBallLockCapture?.(this.lockedBalls, false);
    } else {
      // 3/3 FULL! Hold briefly while pot shakes & builds steam, then spit all 3 balls in Multiball!
      this.ballLockGlobalCooldown = 0;
      this.lockEjecting = true;
      this.lockEjectTimer = 1.15;
      ball.activeLock = true;
      ball.stuckTimer = 0;
      ball.body.setTranslation({ x: BALL_LOCK_POS.x, y: 0.34, z: BALL_LOCK_POS.z }, true);
      ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      ball.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.callbacks.onBallLockCapture?.(3, true);
    }
  }

  private ejectBallFromLock(slotIndex: number): void {
    const ball = this.balls[slotIndex] ?? this.balls.find((b) => !b.active);
    if (!ball) return;
    const fanVx = [-5.8, -3.4, -1.2][slotIndex % 3];
    const fanVz = [6.4, 7.6, 6.9][slotIndex % 3];
    ball.active = true;
    ball.activeRamp = null;
    ball.activeScoop = null;
    ball.activeLock = false;
    ball.activeSkillet = null;
    ball.stuckTimer = 0;
    ball.cooldowns.clear();
    ball.cooldowns.set('ball_lock', 2.4);
    ball.lastMovedPos = { x: BALL_LOCK_POS.x, z: BALL_LOCK_POS.z };
    ball.body.setGravityScale(1, true);
    ball.body.setTranslation({ x: BALL_LOCK_POS.x - 0.14, y: BALL_RADIUS, z: BALL_LOCK_POS.z + 0.16 }, true);
    ball.body.setLinvel(
      {
        x: fanVx + (Math.random() - 0.5) * 0.9,
        y: 0,
        z: fanVz + (Math.random() - 0.5) * 0.8,
      },
      true
    );
    ball.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    ball.body.wakeUp();
  }

  /**
   * Raises the central retractable "Sartén Pop" frying pan from underneath the playfield!
   */
  public activateSkilletPop(): void {
    if (this.skilletPhase !== 'hidden') return;
    this.skilletPhase = 'rising';
    this.skilletTimer = 0.52;
    this.skilletHeightNorm = 0;
    this.skilletCookTickTimer = 0;
    this.callbacks.onSkilletPhaseChange?.('rising');
  }

  /**
   * Captures a ball into the active central Sartén Pop to swirl, sizzle, and cook!
   */
  public captureBallInSkillet(ball?: BallInstance): void {
    const target =
      ball ??
      this.balls.find((b) => b.active && !b.activeRamp && !b.activeScoop && !b.activeLock && !b.activeSkillet);
    if (!target || !target.active) return;
    if (this.skilletPhase === 'hidden' || this.skilletPhase === 'lowering') {
      this.skilletPhase = 'cooking';
      this.skilletHeightNorm = 1;
    }
    const existingCount = this.getSkilletBallCount();
    target.activeRamp = null;
    target.activeScoop = null;
    target.activeLock = false;
    target.activeSkillet = {
      angle: existingCount * ((Math.PI * 2) / 3),
      radius: 0.22 + existingCount * 0.04,
      hopPhase: existingCount * 1.4,
    };
    target.stuckTimer = 0;
    target.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    target.body.setAngvel({ x: 0, y: 0, z: 0 }, true);

    if (this.skilletPhase !== 'cooking') {
      this.skilletPhase = 'cooking';
      this.skilletTimer = 2.65;
      this.skilletCookTickTimer = 0.16;
      this.callbacks.onSkilletPhaseChange?.('cooking');
    } else {
      // Extra ball joining in Multiball extends the sizzle slightly!
      this.skilletTimer = Math.max(this.skilletTimer, 1.35);
    }
    this.callbacks.onSkilletBallCapture?.(this.getSkilletBallCount());
  }

  /**
   * Launches extra balls out of the Scoop Holes up to MAX_BALLS (3) total for Modo Servicio Multiball!
   */
  spawnMultiball(): void {
    this.setOneWayGate(true);
    // If primary ball is still sitting in shooter lane, kick it into play automatically!
    const primary = this.balls.find((b) => b.active);
    if (primary && this.isSingleBallInShooterLane(primary)) {
      primary.body.setLinvel({ x: 0, y: 0, z: -16.5 }, true);
    }

    const needed = MAX_BALLS - this.getActiveBallCount() - this.pendingSpawns.length;
    const holes: ScoopHoleId[] = ['pasa_platos', 'tubo_pedidos'];
    for (let i = 0; i < needed; i++) {
      this.pendingSpawns.push({
        holeId: holes[i % holes.length],
        delay: 0.18 + i * 0.42,
      });
    }
  }

  private activateExtraBallFromHole(holeId: ScoopHoleId): void {
    const slot = this.balls.find((b) => !b.active);
    if (!slot) return;
    const hole = SCOOP_HOLES.find((h) => h.id === holeId) ?? SCOOP_HOLES[0];
    slot.active = true;
    slot.activeRamp = null;
    slot.activeScoop = null;
    slot.activeLock = false;
    slot.activeSkillet = null;
    slot.stuckTimer = 0;
    slot.cooldowns.clear();
    slot.cooldowns.set('scoop_all', 1.8);
    slot.lastMovedPos = { x: hole.x, z: hole.z };
    slot.body.setGravityScale(1, true);
    slot.body.setTranslation({ x: hole.x, y: BALL_RADIUS, z: hole.z }, true);
    const jitterX = (Math.random() - 0.5) * 1.4;
    const jitterZ = (Math.random() - 0.5) * 1.2;
    slot.body.setLinvel({ x: hole.ejectVx + jitterX, y: 0, z: hole.ejectVz + jitterZ }, true);
    slot.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    slot.body.wakeUp();
    this.callbacks.onScoopEject(hole.id, slot.index);
  }

  private isSingleBallInShooterLane(ball: BallInstance): boolean {
    if (!ball.active || ball.activeRamp || ball.activeScoop || ball.activeLock || ball.activeSkillet) return false;
    const t = ball.body.translation();
    return t.x > SHOOTER_DIVIDER_X && t.z > 1.5;
  }

  isBallInShooterLane(): boolean {
    return this.balls.some((b) => this.isSingleBallInShooterLane(b));
  }

  launchBall(power: number): void {
    const ball = this.balls.find((b) => this.isSingleBallInShooterLane(b));
    if (!ball) return;
    this.setOneWayGate(false);
    ball.stuckTimer = 0;
    const t = ball.body.translation();
    ball.body.setGravityScale(1, true);
    ball.body.setTranslation({ x: SHOOTER_CENTER_X, y: BALL_RADIUS, z: Math.min(t.z, 4.48) }, true);
    ball.body.wakeUp();
    const p = Math.max(0.45, Math.min(1.0, power));
    const vz = -(15.6 + p * 5.2 + (Math.random() - 0.5) * 0.35);
    ball.body.setLinvel({ x: 0, y: 0, z: vz }, true);
  }

  startRampRide(id: 'left_ramp' | 'right_ramp', speedNorm = 0.85): void {
    const ball = this.balls.find((b) => b.active && !b.activeRamp && !b.activeScoop && !b.activeLock && !b.activeSkillet) ?? this.balls[0];
    if (!ball) return;
    this.setOneWayGate(true);
    const clampedSpeed = Math.max(0.25, Math.min(1.0, speedNorm));
    const duration = id === 'right_ramp' ? 2.55 - clampedSpeed * 0.58 : 2.02 - clampedSpeed * 0.52;
    ball.activeRamp = { id, t: 0, duration, speedNorm: clampedSpeed };
    this.callbacks.onRampEnter(id, clampedSpeed);
  }

  startScoopTransit(fromId: ScoopHoleId, ballIndex?: number): void {
    const ball =
      (ballIndex !== undefined ? this.balls[ballIndex] : undefined) ??
      this.balls.find((b) => b.active && !b.activeRamp && !b.activeScoop) ??
      this.balls[0];
    if (!ball || !ball.active) return;
    const hole = SCOOP_HOLES.find((h) => h.id === fromId) ?? SCOOP_HOLES[0];
    this.setOneWayGate(true);
    ball.activeRamp = null;
    const isMulti = this.getActiveBallCount() > 1;
    ball.activeScoop = {
      fromId: hole.id,
      toId: hole.pairId,
      phase: 'suck',
      t: 0,
      suckDuration: isMulti ? 0.22 : 0.42,
      tunnelDuration: isMulti ? 0.34 : 0.62,
    };
    ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    ball.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    ball.cooldowns.set('scoop_all', 2.0);
    this.callbacks.onScoopEnter(hole.id, hole.pairId, ball.index);
  }

  nudge(dirX: number, dirZ: number): void {
    for (const ball of this.balls) {
      if (!ball.active || ball.activeRamp || ball.activeScoop || ball.activeLock || ball.activeSkillet || this.isSingleBallInShooterLane(ball)) continue;
      const v = ball.body.linvel();
      ball.body.setLinvel({ x: v.x + dirX * 1.9, y: 0, z: v.z + dirZ * 1.8 }, true);
    }
  }

  private canTrigger(ball: BallInstance, key: string, cooldownSec: number): boolean {
    const rem = ball.cooldowns.get(key) ?? 0;
    if (rem > 0) return false;
    ball.cooldowns.set(key, cooldownSec);
    return true;
  }

  step(dt: number, rampCurves: Map<'left_ramp' | 'right_ramp', { getPoint(t: number): { x: number; y: number; z: number } }>): void {
    // Process staggered multiball spawns from Scoop Holes
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      this.pendingSpawns[i].delay -= dt;
      if (this.pendingSpawns[i].delay <= 0) {
        const sp = this.pendingSpawns.splice(i, 1)[0];
        this.activateExtraBallFromHole(sp.holeId);
      }
    }

    // Process Olla a Presión Ball Lock pressure buildup -> 3-ball Multiball eruption!
    if (this.ballLockGlobalCooldown > 0) {
      this.ballLockGlobalCooldown = Math.max(0, this.ballLockGlobalCooldown - dt);
    }
    if (this.lockEjecting) {
      this.lockEjectTimer -= dt;
      if (this.lockEjectTimer <= 0) {
        this.lockEjecting = false;
        this.lockedBalls = 0;
        this.setOneWayGate(true);
        // Eject ball 0 immediately and stagger balls 1 & 2 cleanly
        this.ejectBallFromLock(0);
        this.pendingLockSpawns.push({ delay: 0.18, slotIndex: 1 }, { delay: 0.36, slotIndex: 2 });
        this.callbacks.onBallLockMultiballEject?.();
      }
    }
    for (let i = this.pendingLockSpawns.length - 1; i >= 0; i--) {
      this.pendingLockSpawns[i].delay -= dt;
      if (this.pendingLockSpawns[i].delay <= 0) {
        const sp = this.pendingLockSpawns.splice(i, 1)[0];
        this.ejectBallFromLock(sp.slotIndex);
      }
    }

    // Process Retractable Central "Sartén Pop" state machine
    if (this.skilletPhase === 'rising') {
      this.skilletTimer -= dt;
      this.skilletHeightNorm = Math.min(1, 1 - this.skilletTimer / 0.52);
      if (this.skilletTimer <= 0) {
        this.skilletPhase = 'open';
        this.skilletHeightNorm = 1;
        this.skilletTimer = 12.0;
        this.callbacks.onSkilletPhaseChange?.('open');
      }
    } else if (this.skilletPhase === 'open') {
      this.skilletTimer -= dt;
      this.skilletHeightNorm = 1;
      if (this.skilletTimer <= 0) {
        this.skilletPhase = 'lowering';
        this.skilletTimer = 0.52;
        this.callbacks.onSkilletPhaseChange?.('lowering');
      }
    } else if (this.skilletPhase === 'cooking') {
      this.skilletTimer -= dt;
      this.skilletHeightNorm = 1;
      this.skilletCookTickTimer -= dt;
      const insideCount = this.getSkilletBallCount();
      if (this.skilletCookTickTimer <= 0 && insideCount > 0) {
        this.skilletCookTickTimer = 0.24;
        this.callbacks.onSkilletCookTick?.(insideCount, SKILLET_POP_POS.x, SKILLET_POP_POS.z);
      }
      if (this.skilletTimer <= 0 || insideCount === 0) {
        // Eject all sizzling balls diagonally up-left / up-right toward upper ramps & targets (never straight down the middle!)
        let ejectedCount = 0;
        for (const ball of this.balls) {
          if (!ball.active || !ball.activeSkillet) continue;
          ball.activeSkillet = null;
          ball.cooldowns.set('skillet_cool', 2.4);
          const side = ejectedCount % 2 === 0 ? this.skilletEjectSide : -this.skilletEjectSide;
          const diagVx = side * (5.6 + Math.random() * 1.9);
          const upVz = -(11.4 + Math.random() * 2.2);
          ball.body.setTranslation(
            { x: SKILLET_POP_POS.x + side * 0.24, y: BALL_RADIUS, z: SKILLET_POP_POS.z - 0.24 },
            true
          );
          ball.body.setLinvel({ x: diagVx, y: 0, z: upVz }, true);
          ball.body.wakeUp();
          ejectedCount++;
        }
        if (ejectedCount > 0) {
          this.skilletEjectSide *= -1;
        }
        this.skilletPhase = 'ejecting';
        this.skilletTimer = 0.38;
        this.callbacks.onSkilletPhaseChange?.('ejecting');
        if (ejectedCount > 0) {
          this.callbacks.onSkilletEject?.(ejectedCount);
        }
      }
    } else if (this.skilletPhase === 'ejecting') {
      this.skilletTimer -= dt;
      this.skilletHeightNorm = 1;
      if (this.skilletTimer <= 0) {
        this.skilletPhase = 'lowering';
        this.skilletTimer = 0.52;
        this.callbacks.onSkilletPhaseChange?.('lowering');
      }
    } else if (this.skilletPhase === 'lowering') {
      this.skilletTimer -= dt;
      this.skilletHeightNorm = Math.max(0, this.skilletTimer / 0.52);
      if (this.skilletTimer <= 0) {
        this.skilletPhase = 'hidden';
        this.skilletHeightNorm = 0;
        this.skilletTimer = 0;
        this.callbacks.onSkilletPhaseChange?.('hidden');
      }
    }

    // Process temporary epic Valla Protectora drain barrier
    if (this.drainBarrierActive) {
      this.drainBarrierTimeLeft = Math.max(0, this.drainBarrierTimeLeft - dt);
      if (this.drainBarrierTimeLeft <= 0) {
        this.drainBarrierActive = false;
        this.callbacks.onDrainBarrierEnd?.();
      }
    }
    const targetBarrierH = this.drainBarrierActive ? 1 : 0;
    const barrierSpeed = dt / 0.32;
    if (this.drainBarrierHeightNorm < targetBarrierH) {
      this.drainBarrierHeightNorm = Math.min(1, this.drainBarrierHeightNorm + barrierSpeed);
    } else if (this.drainBarrierHeightNorm > targetBarrierH) {
      this.drainBarrierHeightNorm = Math.max(0, this.drainBarrierHeightNorm - barrierSpeed);
    }
    this.drainBarrierBody.setNextKinematicTranslation({
      x: DRAIN_BARRIER_POS.x,
      y: this.drainBarrierHeightNorm > 0.14 ? 0.22 : -4.0,
      z: DRAIN_BARRIER_POS.z,
    });

    // Tick per-ball cooldowns
    for (const ball of this.balls) {
      if (!ball.active) continue;
      for (const [k, v] of ball.cooldowns) {
        if (v <= dt) ball.cooldowns.delete(k);
        else ball.cooldowns.set(k, v - dt);
      }
    }

    // Update upper express food cart bonus target cycle
    this.cartCycleTimer -= dt;
    if (!this.cartActive && this.cartCycleTimer <= 0) {
      this.cartActive = true;
      this.cartX = CART_MIN_X;
      this.cartDir = 1;
      this.cartCycleTimer = 16.0;
    } else if (this.cartActive && this.cartCycleTimer <= 0) {
      this.cartActive = false;
      this.cartCycleTimer = 7.0;
    }

    if (this.cartActive) {
      this.cartX += this.cartDir * 1.18 * dt;
      if (this.cartX >= CART_MAX_X) {
        this.cartX = CART_MAX_X;
        this.cartDir = -1;
      } else if (this.cartX <= CART_MIN_X) {
        this.cartX = CART_MIN_X;
        this.cartDir = 1;
      }
      this.cartBody.setNextKinematicTranslation({ x: this.cartX, y: 0.25, z: CART_TRACK_Z });
    } else {
      this.cartBody.setNextKinematicTranslation({ x: 0, y: -5, z: CART_TRACK_Z });
    }

    // Update balls currently on kinematic ramp rides, scoop tunnels, Ball Lock, or Sartén Pop
    for (const ball of this.balls) {
      if (!ball.active) continue;

      if (ball.activeLock) {
        ball.stuckTimer = 0;
        ball.body.setTranslation({ x: BALL_LOCK_POS.x + 0.06, y: 0.36, z: BALL_LOCK_POS.z - 0.08 }, true);
        ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      } else if (ball.activeSkillet) {
        ball.stuckTimer = 0;
        const sk = ball.activeSkillet;
        sk.angle += dt * 9.5;
        sk.hopPhase += dt * 16.5;
        const sx = SKILLET_POP_POS.x + Math.cos(sk.angle) * sk.radius;
        const sz = SKILLET_POP_POS.z + Math.sin(sk.angle) * sk.radius;
        const sy = BALL_RADIUS + 0.07 + Math.abs(Math.sin(sk.hopPhase)) * 0.14;
        ball.body.setTranslation({ x: sx, y: sy, z: sz }, true);
        ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      } else if (ball.activeRamp) {
        ball.stuckTimer = 0;
        ball.activeRamp.t += dt / ball.activeRamp.duration;
        const curve = rampCurves.get(ball.activeRamp.id);
        const entry = RAMP_ENTRIES.find((r) => r.id === ball.activeRamp!.id)!;
        if (ball.activeRamp.t >= 1.0) {
          const endPt = curve
            ? curve.getPoint(1.0)
            : { x: entry.points[entry.points.length - 1][0], y: BALL_RADIUS, z: entry.points[entry.points.length - 1][2] };
          ball.activeRamp = null;
          ball.body.setTranslation({ x: endPt.x, y: BALL_RADIUS, z: endPt.z }, true);
          ball.body.setLinvel({ x: entry.exitVx, y: 0, z: entry.exitVz }, true);
        } else if (curve) {
          const pt = curve.getPoint(ball.activeRamp.t);
          ball.body.setTranslation({ x: pt.x, y: pt.y, z: pt.z }, true);
          ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        }
      } else if (ball.activeScoop) {
        ball.stuckTimer = 0;
        const sc = ball.activeScoop;
        const fromHole = SCOOP_HOLES.find((h) => h.id === sc.fromId)!;
        const toHole = SCOOP_HOLES.find((h) => h.id === sc.toId)!;

        if (sc.phase === 'suck') {
          sc.t += dt / sc.suckDuration;
          const p = Math.min(1, sc.t);
          const cur = ball.body.translation();
          const nx = cur.x + (fromHole.x - cur.x) * Math.min(1, dt * 14);
          const nz = cur.z + (fromHole.z - cur.z) * Math.min(1, dt * 14);
          const ny = BALL_RADIUS * (1 - p) - 0.24 * p;
          ball.body.setTranslation({ x: nx, y: ny, z: nz }, true);
          ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          if (sc.t >= 1.0) {
            sc.phase = 'tunnel';
            sc.t = 0;
          }
        } else {
          sc.t += dt / sc.tunnelDuration;
          const p = Math.min(1, sc.t);
          const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const tx = fromHole.x + (toHole.x - fromHole.x) * ease;
          const tz = fromHole.z + (toHole.z - fromHole.z) * ease - Math.sin(p * Math.PI) * 0.42;
          const ty = p > 0.8 ? -0.26 + ((p - 0.8) / 0.2) * (BALL_RADIUS + 0.26) : -0.26 - Math.sin(p * Math.PI) * 0.14;
          ball.body.setTranslation({ x: tx, y: ty, z: tz }, true);
          ball.body.setLinvel({ x: 0, y: 0, z: 0 }, true);

          if (sc.t >= 1.0) {
            ball.activeScoop = null;
            ball.cooldowns.set('scoop_all', 1.65);
            ball.body.setTranslation({ x: toHole.x, y: BALL_RADIUS, z: toHole.z }, true);
            const jx = (Math.random() - 0.5) * 1.1;
            const jz = (Math.random() - 0.5) * 0.8;
            ball.body.setLinvel({ x: toHole.ejectVx + jx, y: 0, z: toHole.ejectVz + jz }, true);
            this.callbacks.onScoopEject(toHole.id, ball.index);
          }
        }
      }
    }

    // 6 substeps per frame for rock-solid zero-tunneling flipper & multiball collisions
    const substeps = 6;
    const subDt = dt / substeps;
    this.world.timestep = subDt;

    for (let s = 0; s < substeps; s++) {
      const prevLeft = this.leftFlipperAngle;
      const prevRight = this.rightFlipperAngle;
      this.updateFlipperKinematics(subDt);
      const leftOmega = (this.leftFlipperAngle - prevLeft) / subDt;
      const rightOmega = (this.rightFlipperAngle - prevRight) / subDt;
      const leftSwingingUp = leftOmega > 1.5;
      const rightSwingingUp = rightOmega < -1.5;

      this.world.step();

      for (const ball of this.balls) {
        if (!ball.active || ball.activeRamp || ball.activeScoop || ball.activeLock || ball.activeSkillet) continue;

        const pos = ball.body.translation();
        const vel = ball.body.linvel();
        let vx = vel.x;
        let vz = vel.z;
        const speed = Math.hypot(vx, vz);
        const MAX_SPEED = 20.5;
        if (speed > MAX_SPEED) {
          const scale = MAX_SPEED / speed;
          vx *= scale;
          vz *= scale;
        }

        let px = pos.x;
        let pz = pos.z;

        // Swept-arc flipper strike check first so rising blades never tunnel past fast balls
        if (leftSwingingUp) {
          const boosted = this.tryFlipperBoost(
            ball,
            px,
            pz,
            FLIPPER_LEFT_PIVOT.x,
            FLIPPER_LEFT_PIVOT.z,
            prevLeft,
            this.leftFlipperAngle,
            true,
            vx,
            vz,
            FLIPPER_LENGTH,
            'flip_l_boost',
            1.0
          );
          px = boosted.x;
          pz = boosted.z;
          vx = boosted.vx;
          vz = boosted.vz;

          const uBoosted = this.tryFlipperBoost(
            ball,
            px,
            pz,
            UPPER_FLIPPER_LEFT_PIVOT.x,
            UPPER_FLIPPER_LEFT_PIVOT.z,
            prevLeft,
            this.leftFlipperAngle,
            true,
            vx,
            vz,
            UPPER_FLIPPER_LENGTH,
            'uflip_l_boost',
            0.88
          );
          px = uBoosted.x;
          pz = uBoosted.z;
          vx = uBoosted.vx;
          vz = uBoosted.vz;
        }
        if (rightSwingingUp) {
          const boosted = this.tryFlipperBoost(
            ball,
            px,
            pz,
            FLIPPER_RIGHT_PIVOT.x,
            FLIPPER_RIGHT_PIVOT.z,
            prevRight,
            this.rightFlipperAngle,
            false,
            vx,
            vz,
            FLIPPER_LENGTH,
            'flip_r_boost',
            1.0
          );
          px = boosted.x;
          pz = boosted.z;
          vx = boosted.vx;
          vz = boosted.vz;

          const uBoosted = this.tryFlipperBoost(
            ball,
            px,
            pz,
            UPPER_FLIPPER_RIGHT_PIVOT.x,
            UPPER_FLIPPER_RIGHT_PIVOT.z,
            prevRight,
            this.rightFlipperAngle,
            false,
            vx,
            vz,
            UPPER_FLIPPER_LENGTH,
            'uflip_r_boost',
            0.88
          );
          px = uBoosted.x;
          pz = uBoosted.z;
          vx = uBoosted.vx;
          vz = uBoosted.vz;
        }

        // Prevent balls from ever getting pinched/trapped inside or behind any flipper capsule
        const sepL = this.resolveFlipperOverlap(
          px,
          pz,
          vx,
          vz,
          FLIPPER_LEFT_PIVOT.x,
          FLIPPER_LEFT_PIVOT.z,
          this.leftFlipperAngle,
          leftSwingingUp,
          FLIPPER_LENGTH,
          0.095
        );
        px = sepL.x;
        pz = sepL.z;
        vx = sepL.vx;
        vz = sepL.vz;
        const sepR = this.resolveFlipperOverlap(
          px,
          pz,
          vx,
          vz,
          FLIPPER_RIGHT_PIVOT.x,
          FLIPPER_RIGHT_PIVOT.z,
          this.rightFlipperAngle,
          rightSwingingUp,
          FLIPPER_LENGTH,
          0.095
        );
        px = sepR.x;
        pz = sepR.z;
        vx = sepR.vx;
        vz = sepR.vz;
        const sepUL = this.resolveFlipperOverlap(
          px,
          pz,
          vx,
          vz,
          UPPER_FLIPPER_LEFT_PIVOT.x,
          UPPER_FLIPPER_LEFT_PIVOT.z,
          this.leftFlipperAngle,
          leftSwingingUp,
          UPPER_FLIPPER_LENGTH,
          0.078
        );
        px = sepUL.x;
        pz = sepUL.z;
        vx = sepUL.vx;
        vz = sepUL.vz;
        const sepUR = this.resolveFlipperOverlap(
          px,
          pz,
          vx,
          vz,
          UPPER_FLIPPER_RIGHT_PIVOT.x,
          UPPER_FLIPPER_RIGHT_PIVOT.z,
          this.rightFlipperAngle,
          rightSwingingUp,
          UPPER_FLIPPER_LENGTH,
          0.078
        );
        px = sepUR.x;
        pz = sepUR.z;
        vx = sepUR.vx;
        vz = sepUR.vz;

        // Realistic rubber cradle absorption when ball settles on a stationary held-up flipper
        const leftHeldUp = this.leftFlipperPressed && !leftSwingingUp && Math.abs(this.leftFlipperAngle - FLIPPER_LEFT_UP) < 0.04;
        const rightHeldUp = this.rightFlipperPressed && !rightSwingingUp && Math.abs(this.rightFlipperAngle - FLIPPER_RIGHT_UP) < 0.04;
        if (leftHeldUp) {
          const damped = this.applyFlipperCradleDamping(
            px,
            pz,
            vx,
            vz,
            FLIPPER_LEFT_PIVOT.x,
            FLIPPER_LEFT_PIVOT.z,
            this.leftFlipperAngle,
            subDt,
            FLIPPER_LENGTH
          );
          vx = damped.vx;
          vz = damped.vz;
          const uDamped = this.applyFlipperCradleDamping(
            px,
            pz,
            vx,
            vz,
            UPPER_FLIPPER_LEFT_PIVOT.x,
            UPPER_FLIPPER_LEFT_PIVOT.z,
            this.leftFlipperAngle,
            subDt,
            UPPER_FLIPPER_LENGTH
          );
          vx = uDamped.vx;
          vz = uDamped.vz;
        }
        if (rightHeldUp) {
          const damped = this.applyFlipperCradleDamping(
            px,
            pz,
            vx,
            vz,
            FLIPPER_RIGHT_PIVOT.x,
            FLIPPER_RIGHT_PIVOT.z,
            this.rightFlipperAngle,
            subDt,
            FLIPPER_LENGTH
          );
          vx = damped.vx;
          vz = damped.vz;
          const uDamped = this.applyFlipperCradleDamping(
            px,
            pz,
            vx,
            vz,
            UPPER_FLIPPER_RIGHT_PIVOT.x,
            UPPER_FLIPPER_RIGHT_PIVOT.z,
            this.rightFlipperAngle,
            subDt,
            UPPER_FLIPPER_LENGTH
          );
          vx = uDamped.vx;
          vz = uDamped.vz;
        }

        if (
          Math.abs(pos.y - BALL_RADIUS) > 0.015 ||
          Math.abs(vel.y) > 0.1 ||
          px !== pos.x ||
          pz !== pos.z ||
          vx !== vel.x ||
          vz !== vel.z
        ) {
          ball.body.setTranslation({ x: px, y: BALL_RADIUS, z: pz }, true);
          ball.body.setLinvel({ x: vx, y: 0, z: vz }, true);
        }

        if (!this.oneWayGateClosed && px < SHOOTER_DIVIDER_X - 0.25) {
          this.setOneWayGate(true);
        }

        this.checkInteractiveTriggers(ball, px, pz, vx, vz);
      }
    }

    // Per-ball anti-stuck failsafe (respects intentional cradling on held-up flippers!)
    for (const ball of this.balls) {
      if (!ball.active || ball.activeRamp || ball.activeScoop || ball.activeLock || ball.activeSkillet || this.isSingleBallInShooterLane(ball)) {
        ball.stuckTimer = 0;
        continue;
      }
      const p = ball.body.translation();
      if (this.isBallCradledOnHeldFlipper(p.x, p.z)) {
        ball.stuckTimer = 0;
        ball.lastMovedPos = { x: p.x, z: p.z };
        continue;
      }
      const v = ball.body.linvel();
      const speed = Math.hypot(v.x, v.z);
      const moved = Math.hypot(p.x - ball.lastMovedPos.x, p.z - ball.lastMovedPos.z);
      const inFlipperZone = p.z > 3.05 && p.z < 4.75;
      const threshold = inFlipperZone ? 0.62 : 1.35;
      if (speed < (inFlipperZone ? 0.42 : 0.28) && moved < 0.09) {
        ball.stuckTimer += dt;
        if (ball.stuckTimer >= threshold) {
          const toCenter = Math.sign(PLAYFIELD_CENTER_X - p.x) || 1;
          const nudgeX = Math.abs(p.x - PLAYFIELD_LEFT) < 0.42 || Math.abs(p.x - PLAYFIELD_RIGHT) < 0.42 ? toCenter * 0.08 : 0;
          const kickX = toCenter * (2.6 + Math.random() * 0.9);
          const kickZ = inFlipperZone ? -3.4 : p.z > 3.2 ? -2.2 : 2.5;
          const nudgeZ = inFlipperZone ? -0.06 : 0;
          ball.body.setTranslation({ x: p.x + nudgeX, y: BALL_RADIUS, z: p.z + nudgeZ }, true);
          ball.body.setLinvel({ x: kickX, y: 0, z: kickZ }, true);
          ball.stuckTimer = 0;
          ball.lastMovedPos = { x: p.x + nudgeX, z: p.z + nudgeZ };
        }
      } else {
        ball.stuckTimer = 0;
        ball.lastMovedPos = { x: p.x, z: p.z };
      }
    }
  }

  /**
   * Returns true when a ball is resting in the V-pocket/top-face of a held-up flipper
   * so the anti-stuck failsafe never kicks an intentionally cradled ball.
   */
  private isBallCradledOnHeldFlipper(bx: number, bz: number): boolean {
    const checkSide = (px: number, pz: number, angle: number, length = FLIPPER_LENGTH): boolean => {
      const dirX = Math.cos(angle);
      const dirZ = -Math.sin(angle);
      const relX = bx - px;
      const relZ = bz - pz;
      const proj = relX * dirX + relZ * dirZ;
      if (proj < -0.22 || proj > length + 0.06) return false;
      const rawNx = dirZ;
      const rawNz = -dirX;
      const upSign = rawNz < 0 ? 1 : -1;
      const upNx = rawNx * upSign;
      const upNz = rawNz * upSign;
      const signed = relX * upNx + relZ * upNz;
      return signed >= -0.04 && signed <= BALL_RADIUS + 0.28;
    };
    if (this.leftFlipperPressed && Math.abs(this.leftFlipperAngle - FLIPPER_LEFT_UP) < 0.08) {
      if (checkSide(FLIPPER_LEFT_PIVOT.x, FLIPPER_LEFT_PIVOT.z, this.leftFlipperAngle, FLIPPER_LENGTH)) return true;
      if (checkSide(UPPER_FLIPPER_LEFT_PIVOT.x, UPPER_FLIPPER_LEFT_PIVOT.z, this.leftFlipperAngle, UPPER_FLIPPER_LENGTH)) return true;
    }
    if (this.rightFlipperPressed && Math.abs(this.rightFlipperAngle - FLIPPER_RIGHT_UP) < 0.08) {
      if (checkSide(FLIPPER_RIGHT_PIVOT.x, FLIPPER_RIGHT_PIVOT.z, this.rightFlipperAngle, FLIPPER_LENGTH)) return true;
      if (checkSide(UPPER_FLIPPER_RIGHT_PIVOT.x, UPPER_FLIPPER_RIGHT_PIVOT.z, this.rightFlipperAngle, UPPER_FLIPPER_LENGTH)) return true;
    }
    return false;
  }

  /**
   * Gently absorbs bounce energy when a ball lands near the base of a stationary held-up flipper,
   * mimicking rubber flipper ring cradling so players can trap, aim, and release cleanly.
   */
  private applyFlipperCradleDamping(
    bx: number,
    bz: number,
    vx: number,
    vz: number,
    px: number,
    pz: number,
    angle: number,
    dt: number,
    length = FLIPPER_LENGTH
  ): { vx: number; vz: number } {
    const dirX = Math.cos(angle);
    const dirZ = -Math.sin(angle);
    const relX = bx - px;
    const relZ = bz - pz;
    const proj = relX * dirX + relZ * dirZ;
    if (proj < -0.14 || proj > length * 0.78) return { vx, vz };

    const rawNx = dirZ;
    const rawNz = -dirX;
    const upSign = rawNz < 0 ? 1 : -1;
    const upNx = rawNx * upSign;
    const upNz = rawNz * upSign;
    const signed = relX * upNx + relZ * upNz;
    if (signed < BALL_RADIUS + 0.05 || signed > BALL_RADIUS + 0.145) return { vx, vz };

    const speed = Math.hypot(vx, vz);
    if (speed > 6.5) return { vx, vz };

    const damp = Math.max(0, 1 - 6.5 * dt);
    return { vx: vx * damp, vz: vz * damp };
  }

  /**
   * Resolves any deep penetration between a ball and a kinematic flipper capsule
   * so rapid flipper swings or pivot-wall corners never trap or pinch a ball,
   * while staying silent during normal resting contact (cradling).
   */
  private resolveFlipperOverlap(
    bx: number,
    bz: number,
    vx: number,
    vz: number,
    px: number,
    pz: number,
    angle: number,
    isSwingingUp: boolean,
    length = FLIPPER_LENGTH,
    capRadius = 0.095
  ): { x: number; z: number; vx: number; vz: number } {
    const dirX = Math.cos(angle);
    const dirZ = -Math.sin(angle);
    const relX = bx - px;
    const relZ = bz - pz;
    const proj = Math.max(0.0, Math.min(length - 0.12, relX * dirX + relZ * dirZ));
    const cx = px + proj * dirX;
    const cz = pz + proj * dirZ;
    const dx = bx - cx;
    const dz = bz - cz;
    const dist = Math.hypot(dx, dz);
    const triggerDist = isSwingingUp ? BALL_RADIUS + capRadius + 0.001 : BALL_RADIUS + capRadius - 0.004;
    const targetDist = BALL_RADIUS + capRadius;
    if (dist < triggerDist) {
      // Unit upward normal pointing up-table (-Z)
      const rawNx = dirZ;
      const rawNz = -dirX;
      const upSign = rawNz < 0 ? 1 : -1;
      const upNx = rawNx * upSign;
      const upNz = rawNz * upSign;

      let nx = dist > 1e-4 ? dx / dist : upNx;
      let nz = dist > 1e-4 ? dz / dist : upNz;
      // When the flipper is swinging upward or deeply overlapped, always push cleanly onto the top face
      if (isSwingingUp || dist < targetDist * 0.78) {
        nx = upNx;
        nz = upNz;
      }
      const push = targetDist - dist + (isSwingingUp ? 0.004 : 0.001);
      const outX = bx + nx * push;
      const outZ = bz + nz * push;
      const vn = vx * nx + vz * nz;
      const bounceFactor = isSwingingUp ? 1.12 : 1.0;
      const outVx = vn < 0 ? vx - vn * nx * bounceFactor : vx;
      const outVz = vn < 0 ? vz - vn * nz * bounceFactor : vz;
      return { x: outX, z: outZ, vx: outVx, vz: outVz };
    }
    return { x: bx, z: bz, vx, vz };
  }

  private tryFlipperBoost(
    ball: BallInstance,
    bx: number,
    bz: number,
    px: number,
    pz: number,
    prevAngle: number,
    currAngle: number,
    isLeft: boolean,
    vx: number,
    vz: number,
    length = FLIPPER_LENGTH,
    cooldownKey?: string,
    powerScale = 1.0
  ): { x: number; z: number; vx: number; vz: number } {
    const dirX = Math.cos(currAngle);
    const dirZ = -Math.sin(currAngle);
    const relX = bx - px;
    const relZ = bz - pz;
    const proj = relX * dirX + relZ * dirZ;
    if (proj < -0.05 || proj > length + 0.14) return { x: bx, z: bz, vx, vz };

    // Upward unit normal (-Z) for current and previous substep blade angles
    const rawNx = dirZ;
    const rawNz = -dirX;
    const upSign = rawNz < 0 ? 1 : -1;
    const upNx = rawNx * upSign;
    const upNz = rawNz * upSign;

    const prevDirX = Math.cos(prevAngle);
    const prevDirZ = -Math.sin(prevAngle);
    const pRawNx = prevDirZ;
    const pRawNz = -prevDirX;
    const pUpSign = pRawNz < 0 ? 1 : -1;
    const prevUpNx = pRawNx * pUpSign;
    const prevUpNz = pRawNz * pUpSign;

    const currSigned = relX * upNx + relZ * upNz;
    const prevSigned = relX * prevUpNx + relZ * prevUpNz;

    // Hit either when ball is on/near the top striking face OR when the blade swept across it this substep
    const nearTopFace = currSigned >= -0.08 && currSigned <= BALL_RADIUS + 0.16;
    const sweptHit = prevSigned >= -0.06 && currSigned <= BALL_RADIUS + 0.14;
    const key = cooldownKey ?? (isLeft ? 'flip_l_boost' : 'flip_r_boost');

    if ((nearTopFace || sweptHit) && this.canTrigger(ball, key, 0.075)) {
      const t = Math.max(0.20, Math.min(1.0, proj / length));
      const power = (10.0 + t * 5.6) * powerScale;
      const minClear = BALL_RADIUS + 0.11;
      let outX = bx;
      let outZ = bz;
      if (currSigned < minClear) {
        const lift = minClear - currSigned;
        outX += upNx * lift;
        outZ += upNz * lift;
      }
      this.callbacks.onFlipperHit?.(isLeft ? 'left' : 'right', outX, outZ);
      return {
        x: outX,
        z: outZ,
        vx: vx * 0.22 + upNx * power * 0.88,
        vz: Math.min(vz * 0.12, 0) + upNz * power,
      };
    }
    return { x: bx, z: bz, vx, vz };
  }

  private updateFlipperKinematics(dt: number): void {
    // Controllable, aimable arcade solenoid timing: ~46ms full up-swing, ~78ms smooth return
    const upSpeed = 21.0;
    const downSpeed = 12.5;

    if (this.leftFlipperPulseTimer > 0) {
      this.leftFlipperPulseTimer = Math.max(0, this.leftFlipperPulseTimer - dt);
    }
    if (this.rightFlipperPulseTimer > 0) {
      this.rightFlipperPulseTimer = Math.max(0, this.rightFlipperPulseTimer - dt);
    }

    const leftActive = this.leftFlipperPressed || this.leftFlipperPulseTimer > 0;
    const rightActive = this.rightFlipperPressed || this.rightFlipperPulseTimer > 0;

    const targetL = leftActive ? FLIPPER_LEFT_UP : FLIPPER_LEFT_REST;
    const diffL = targetL - this.leftFlipperAngle;
    const stepL = (leftActive ? upSpeed : downSpeed) * dt;
    this.leftFlipperAngle += Math.abs(diffL) <= stepL ? diffL : Math.sign(diffL) * stepL;

    const targetR = rightActive ? FLIPPER_RIGHT_UP : FLIPPER_RIGHT_REST;
    const diffR = targetR - this.rightFlipperAngle;
    const stepR = (rightActive ? upSpeed : downSpeed) * dt;
    this.rightFlipperAngle += Math.abs(diffR) <= stepR ? diffR : Math.sign(diffR) * stepR;

    const leftQuat = {
      x: 0,
      y: Math.sin(this.leftFlipperAngle * 0.5),
      z: 0,
      w: Math.cos(this.leftFlipperAngle * 0.5),
    };
    const rightQuat = {
      x: 0,
      y: Math.sin(this.rightFlipperAngle * 0.5),
      z: 0,
      w: Math.cos(this.rightFlipperAngle * 0.5),
    };

    this.leftFlipperBody.setNextKinematicRotation(leftQuat);
    this.rightFlipperBody.setNextKinematicRotation(rightQuat);
    this.upperLeftFlipperBody.setNextKinematicRotation(leftQuat);
    this.upperRightFlipperBody.setNextKinematicRotation(rightQuat);
  }

  private checkInteractiveTriggers(ball: BallInstance, bx: number, bz: number, vx: number, vz: number): void {
    // 1. Pop bumpers (snappy, dynamic arcade impulse)
    for (const b of BUMPERS) {
      const dx = bx - b.x;
      const dz = bz - b.z;
      const dist = Math.hypot(dx, dz);
      if (dist < b.radius + BALL_RADIUS + 0.06 && this.canTrigger(ball, b.id, 0.095)) {
        const nx = dx / Math.max(dist, 0.001);
        const nz = dz / Math.max(dist, 0.001);
        const kick = 10.4 + Math.random() * 1.6;
        ball.body.setLinvel({ x: nx * kick, y: 0, z: nz * kick }, true);
        this.callbacks.onBumperHit(b.id, b.x, b.z, b.points);
      }
    }

    // 2. Slingshots
    for (const s of SLINGSHOTS) {
      const abx = s.cx - s.ax;
      const abz = s.cz - s.az;
      const lenSq = abx * abx + abz * abz;
      const t = Math.max(0, Math.min(1, ((bx - s.ax) * abx + (bz - s.az) * abz) / lenSq));
      const px = s.ax + t * abx;
      const pz = s.az + t * abz;
      if (Math.hypot(bx - px, bz - pz) < BALL_RADIUS + 0.10 && this.canTrigger(ball, s.id, 0.16)) {
        ball.body.setLinvel({ x: s.kickX, y: 0, z: s.kickZ }, true);
        this.callbacks.onSlingshotHit(s.id, px, pz);
      }
    }

    // 3. Standup recipe targets
    for (const t of STANDUP_TARGETS) {
      if (Math.abs(bx - t.x) < BALL_RADIUS + 0.15 && Math.abs(bz - t.z) < 0.28 + BALL_RADIUS && this.canTrigger(ball, t.id, 0.18)) {
        this.callbacks.onTargetHit(t.id, t.zone, t.x, t.z);
      }
    }

    // 4. Top P-O-P rollover lanes
    for (const lane of TOP_ROLLOVERS) {
      if (Math.abs(bx - lane.x) < 0.26 && Math.abs(bz - lane.z) < 0.28 && this.canTrigger(ball, lane.id, 0.45)) {
        this.callbacks.onRolloverHit(lane.id, lane.x, lane.z);
      }
    }

    // 5. Illuminated Scoop Holes / Teletransporters ("Pasa-Platos" & "Tubo de Pedidos")
    for (const h of SCOOP_HOLES) {
      if (Math.hypot(bx - h.x, bz - h.z) < h.radius && this.canTrigger(ball, 'scoop_all', 1.8)) {
        this.startScoopTransit(h.id, ball.index);
        return;
      }
    }

    // 5.5. Dispositivo guarda-bolas ("Olla a Presión Lock")
    if (Math.hypot(bx - BALL_LOCK_POS.x, bz - BALL_LOCK_POS.z) < BALL_LOCK_POS.radius && this.canTrigger(ball, 'ball_lock', 2.0)) {
      this.triggerBallLockEntry(ball.index, true);
      return;
    }

    // 5.6. Sartén central retráctil ("Sartén Pop")
    if (
      (this.skilletPhase === 'open' || this.skilletPhase === 'cooking') &&
      Math.hypot(bx - SKILLET_POP_POS.x, bz - SKILLET_POP_POS.z) < SKILLET_POP_POS.radius &&
      this.canTrigger(ball, 'skillet_cool', 2.4)
    ) {
      this.captureBallInSkillet(ball);
      return;
    }

    // 6. Wireform ramp entrances
    for (const r of RAMP_ENTRIES) {
      if (vz < -1.8 && Math.hypot(bx - r.x, bz - r.z) < r.radius && this.canTrigger(ball, r.id, 1.5)) {
        const entrySpeed = Math.hypot(vx, vz);
        const speedNorm = Math.max(0.25, Math.min(1.0, (entrySpeed - 2.0) / 11.5));
        const duration = r.id === 'right_ramp' ? 2.55 - speedNorm * 0.58 : 2.02 - speedNorm * 0.52;
        ball.activeRamp = { id: r.id, t: 0, duration, speedNorm };
        this.callbacks.onRampEnter(r.id, speedNorm);
        return;
      }
    }

    // 7. Express upper food cart bonus target (clean radial bounce — never traps or stalls!)
    if (this.cartActive) {
      const dx = bx - this.cartX;
      const dz = bz - CART_TRACK_Z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.28 + BALL_RADIUS + 0.08 && this.canTrigger(ball, 'food_cart', 0.22)) {
        const len = Math.max(dist, 0.01);
        const nx = dx / len;
        const nz = dz / len;
        // Lively deflection with lateral spin so ball feeds bumpers/orbit cleanly instead of dead-dropping
        const kick = 8.4;
        const latBias = (Math.abs(nx) < 0.35 ? (this.cartDir || 1) * 3.2 : 0) + this.cartDir * 1.8;
        ball.body.setLinvel(
          {
            x: nx * kick + latBias,
            y: 0,
            z: nz * kick,
          },
          true
        );
        this.callbacks.onCartHit(this.cartX, CART_TRACK_Z);
      }
    }

    // 7.5. Side lanes & inlane/outlane gutters (neon light flashes + steam particles!)
    if (bx < PLAYFIELD_LEFT + 0.56 && bz > 1.55 && bz < 3.68 && this.canTrigger(ball, 'inlane_left', 0.55)) {
      this.callbacks.onSideLanePass?.('left', 'inlane', bx, bz);
    } else if (bx > PLAYFIELD_RIGHT - 0.56 && bx < SHOOTER_DIVIDER_X - 0.04 && bz > 1.55 && bz < 3.68 && this.canTrigger(ball, 'inlane_right', 0.55)) {
      this.callbacks.onSideLanePass?.('right', 'inlane', bx, bz);
    } else if (bx < PLAYFIELD_LEFT + 0.44 && bz > -2.1 && bz <= 1.55 && this.canTrigger(ball, 'side_left', 0.65)) {
      this.callbacks.onSideLanePass?.('left', 'upper', bx, bz);
    } else if (bx > PLAYFIELD_RIGHT - 0.44 && bx < SHOOTER_DIVIDER_X - 0.04 && bz > -2.1 && bz <= 1.55 && this.canTrigger(ball, 'side_right', 0.65)) {
      this.callbacks.onSideLanePass?.('right', 'upper', bx, bz);
    }

    // 7.8. Valla Protectora temporal en la salida (rebota bolas hacia arriba durante Multiball épico!)
    if (
      this.drainBarrierActive &&
      this.drainBarrierHeightNorm > 0.35 &&
      Math.abs(bx - DRAIN_BARRIER_POS.x) <= DRAIN_BARRIER_POS.halfWidth + BALL_RADIUS + 0.08 &&
      bz >= DRAIN_BARRIER_POS.z - BALL_RADIUS - DRAIN_BARRIER_POS.halfThick - 0.10 &&
      bz <= DRAIN_BARRIER_POS.z + 0.24 &&
      vz > -0.5 &&
      this.canTrigger(ball, 'drain_barrier', 0.16)
    ) {
      const relX = bx - DRAIN_BARRIER_POS.x;
      const sideSign = Math.abs(relX) > 0.06 ? Math.sign(relX) : Math.random() < 0.5 ? -1 : 1;
      const lateralVx = sideSign * (2.6 + Math.random() * 2.4);
      const kickVz = -(11.2 + Math.random() * 2.2);
      const safeZ = Math.min(bz, DRAIN_BARRIER_POS.z - BALL_RADIUS - DRAIN_BARRIER_POS.halfThick - 0.03);
      ball.body.setTranslation({ x: bx, y: BALL_RADIUS, z: safeZ }, true);
      ball.body.setLinvel({ x: lateralVx, y: 0, z: kickVz }, true);
      this.callbacks.onDrainBarrierHit?.(bx, DRAIN_BARRIER_POS.z);
      return;
    }

    // 8. Drain detection (supports multiball!)
    if (bz > 5.05 && bx < SHOOTER_DIVIDER_X && this.canTrigger(ball, 'drain', 1.2)) {
      const activeBefore = this.getActiveBallCount();
      const remaining = Math.max(0, activeBefore - 1);
      if (remaining > 0) {
        this.parkBall(ball);
      }
      this.callbacks.onBallDrain(ball.index, remaining);
    }
  }
}
