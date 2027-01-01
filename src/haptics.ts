const HAPTICS_STORAGE_KEY = 'cocina_pop_x_haptics';

/**
 * Safe mobile haptic vibration controller using `navigator.vibrate`.
 * Gracefully no-ops on desktop or unsupported browsers without ever throwing.
 */
export class PinballHaptics {
  private enabled: boolean;
  private lastVibrateMs = 0;

  constructor() {
    this.enabled = this.loadPreference();
  }

  private loadPreference(): boolean {
    try {
      const saved = window.localStorage?.getItem(HAPTICS_STORAGE_KEY);
      if (saved === '0' || saved === 'false') return false;
      if (saved === '1' || saved === 'true') return true;
    } catch {
      // Ignore storage access errors (private browsing / iframe restrictions)
    }
    // Enabled by default on mobile (and safely ignored on desktop where vibrate is absent)
    return true;
  }

  private savePreference(): void {
    try {
      window.localStorage?.setItem(HAPTICS_STORAGE_KEY, this.enabled ? '1' : '0');
    } catch {
      // Ignore storage access errors
    }
  }

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): boolean {
    this.enabled = Boolean(enabled);
    this.savePreference();
    if (this.enabled) {
      this.pulse(15, true);
    } else {
      this.stop();
    }
    return this.enabled;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.enabled);
  }

  public stop(): void {
    if (!this.isSupported()) return;
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore blocked vibration calls
    }
  }

  public pulse(pattern: number | number[], priority = false): boolean {
    if (!this.enabled || !this.isSupported()) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!priority && now - this.lastVibrateMs < 24) return false;
    this.lastVibrateMs = now;
    try {
      return Boolean(navigator.vibrate(pattern));
    } catch {
      return false;
    }
  }

  /** Crisp, very short flipper actuation pulse (14 ms) */
  public flipperPress(): void {
    this.pulse(14);
  }

  /** Short dry impact when flipper strikes the ball (16 ms) */
  public flipperImpact(): void {
    this.pulse(16);
  }

  /** Medium punchy bounce on pop bumpers (30 ms) */
  public bumperHit(): void {
    this.pulse(30);
  }

  /** Snappy medium kick on slingshots (26 ms) */
  public slingshotHit(): void {
    this.pulse(26);
  }

  /** Standup target / rollover click (18 ms) */
  public targetHit(): void {
    this.pulse(18);
  }

  /** Plunger ball launch double kick */
  public plungerLaunch(): void {
    this.pulse([18, 22, 26], true);
  }

  /** High-speed kitchen ramp entry double pulse */
  public rampEnter(speedNorm = 0.7): void {
    const strong = speedNorm >= 0.65;
    this.pulse(strong ? [18, 18, 28] : [15, 20, 18], true);
  }

  /** Scoop hole / tunnel warp enter */
  public scoopEnter(): void {
    this.pulse([16, 24, 18], true);
  }

  /** Scoop hole / tunnel eject */
  public scoopEject(): void {
    this.pulse([20, 18, 28], true);
  }

  /** Express food cart deflection */
  public cartHit(): void {
    this.pulse(28);
  }

  /** Glowing ingredient pickup during "Lluvia de ingredientes" */
  public ingredientPickup(combo = 1): void {
    this.pulse(combo >= 3 ? [18, 16, 28] : 22, true);
  }

  /** Festive celebration pattern: recipe complete, Fever, Service Multiball, DMD slot win, Lluvia de ingredientes */
  public celebration(): void {
    this.pulse([40, 30, 60], true);
  }

  /** Distinct table nudge shake pulse */
  public nudge(): void {
    this.pulse([22, 18, 22], true);
  }

  /** Distinct heavy ball drain pulse */
  public ballDrain(): void {
    this.pulse([60, 35, 90], true);
  }
}
