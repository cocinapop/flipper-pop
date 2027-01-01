import math
import os
import struct
import wave
import numpy as np

OUT_DIR = "assets/audio"
os.makedirs(OUT_DIR, exist_ok=True)
SR = 44100


def save_wav(name: str, samples: np.ndarray) -> None:
    peak = np.max(np.abs(samples))
    if peak > 0.96:
        samples = samples * (0.96 / peak)
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)
    path = os.path.join(OUT_DIR, name)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def env_exp(t: np.ndarray, tau: float) -> np.ndarray:
    return np.exp(-t / max(tau, 1e-5))


def gen_flipper_up():
    # Crisp solenoid thwack + mechanical clack
    dur = 0.09
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    thump = np.sin(2 * np.pi * (140 * np.exp(-t * 28) + 65) * t) * env_exp(t, 0.022)
    click = np.sin(2 * np.pi * 1650 * t) * env_exp(t, 0.005) * 0.55
    rng = np.random.default_rng(1)
    noise = rng.normal(0, 1, len(t)) * env_exp(t, 0.008) * 0.35
    save_wav("flipper_up.wav", 0.7 * thump + click + noise)


def gen_flipper_down():
    dur = 0.07
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    thump = np.sin(2 * np.pi * 95 * t) * env_exp(t, 0.015) * 0.5
    click = np.sin(2 * np.pi * 920 * t) * env_exp(t, 0.004) * 0.35
    save_wav("flipper_down.wav", thump + click)


def gen_bumper_hit():
    # Punchy arcade pop bumper solenoid + bright bell chime + sizzle
    dur = 0.22
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    kick = np.sin(2 * np.pi * (240 * np.exp(-t * 30) + 75) * t) * env_exp(t, 0.035)
    ring = (
        np.sin(2 * np.pi * 880 * t) * 0.35
        + np.sin(2 * np.pi * 1320 * t) * 0.25
        + np.sin(2 * np.pi * 1760 * t) * 0.15
    ) * env_exp(t, 0.07)
    rng = np.random.default_rng(2)
    snap = rng.normal(0, 1, len(t)) * env_exp(t, 0.012) * 0.35
    save_wav("bumper_hit.wav", 0.65 * kick + ring + snap)


def gen_slingshot():
    dur = 0.14
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    kick = np.sin(2 * np.pi * (310 * np.exp(-t * 38) + 90) * t) * env_exp(t, 0.025)
    twang = np.sin(2 * np.pi * 520 * t) * env_exp(t, 0.04) * 0.4
    rng = np.random.default_rng(3)
    snap = rng.normal(0, 1, len(t)) * env_exp(t, 0.01) * 0.4
    save_wav("slingshot.wav", 0.7 * kick + twang + snap)


def gen_plunger_launch():
    # Spring release twang + steel ball rolling kick
    dur = 0.32
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    spring = np.sin(2 * np.pi * (180 + 260 * np.exp(-t * 14)) * t) * env_exp(t, 0.09)
    rng = np.random.default_rng(4)
    clack = rng.normal(0, 1, len(t)) * env_exp(t, 0.015) * 0.45
    woosh = rng.normal(0, 1, len(t)) * np.exp(-((t - 0.06) ** 2) / 0.004) * 0.25
    save_wav("plunger_launch.wav", 0.65 * spring + clack + woosh)


def gen_target_hit():
    # Crisp arcade target ding + kitchen bell ping
    dur = 0.28
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    bell = (
        np.sin(2 * np.pi * 1046.5 * t) * 0.5
        + np.sin(2 * np.pi * 1568.0 * t) * 0.35
        + np.sin(2 * np.pi * 2093.0 * t) * 0.2
    ) * env_exp(t, 0.09)
    hit = np.sin(2 * np.pi * 220 * t) * env_exp(t, 0.018) * 0.4
    save_wav("target_hit.wav", bell + hit)


def gen_ramp_roll():
    # Metallic wireform whoosh + ascending chime
    dur = 0.65
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 420 + 680 * (t / dur)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    chime = np.sin(phase) * 0.35 * np.sin(np.pi * t / dur)
    rng = np.random.default_rng(5)
    roll = rng.normal(0, 1, len(t)) * (0.2 + 0.15 * np.sin(2 * np.pi * 18 * t)) * np.sin(np.pi * t / dur)
    # Simple moving average lowpass on noise
    kernel = np.ones(12) / 12.0
    roll = np.convolve(roll, kernel, mode="same")
    save_wav("ramp_roll.wav", chime + roll * 0.8)


def gen_cart_hit():
    # Comedic food truck double horn honk + metallic bounce
    dur = 0.36
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    honk1 = ((t < 0.13).astype(float)) * (
        np.sin(2 * np.pi * 440 * t) + 0.6 * np.sin(2 * np.pi * 554 * t) + 0.3 * np.sin(2 * np.pi * 880 * t)
    )
    honk2 = (((t > 0.17) & (t < 0.33)).astype(float)) * (
        np.sin(2 * np.pi * 494 * t) + 0.6 * np.sin(2 * np.pi * 622 * t) + 0.3 * np.sin(2 * np.pi * 988 * t)
    )
    thud = np.sin(2 * np.pi * 120 * t) * env_exp(t, 0.03) * 0.6
    save_wav("cart_hit.wav", 0.38 * (honk1 + honk2) + thud)


def gen_sizzle():
    # Short kitchen pan sizzle
    dur = 0.45
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(6)
    n = rng.normal(0, 1, len(t))
    # High-pass via first difference
    hp = np.diff(n, prepend=0)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6 * env_exp(t, 0.25)
    save_wav("sizzle.wav", hp * env * 0.45)


def gen_recipe_complete():
    # Celebratory 4-note major arpeggio fanfare + kitchen service bell
    dur = 0.72
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    notes = [(0.0, 523.25), (0.11, 659.25), (0.22, 783.99), (0.34, 1046.5)]
    out = np.zeros_like(t)
    for start, f in notes:
        dt = t - start
        mask = dt >= 0
        dt_pos = np.maximum(dt, 0)
        tone = (np.sin(2 * np.pi * f * dt_pos) + 0.4 * np.sin(2 * np.pi * 2 * f * dt_pos)) * env_exp(dt_pos, 0.18)
        out += mask * tone * 0.45
    save_wav("recipe_complete.wav", out)


def gen_drain():
    # Descending arcade lose-ball tone
    dur = 0.55
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = 440 * np.exp(-t * 2.8) + 90
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = (np.sin(phase) + 0.3 * np.sin(2 * phase)) * env_exp(t, 0.22)
    save_wav("drain.wav", tone * 0.6)


def gen_extra_ball():
    # Super exciting ascending sparkle fanfare
    dur = 0.85
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freqs = [587.33, 739.99, 880.0, 1174.66, 1479.98]
    out = np.zeros_like(t)
    for i, f in enumerate(freqs):
        start = i * 0.09
        dt = t - start
        mask = dt >= 0
        dt_pos = np.maximum(dt, 0)
        out += mask * (np.sin(2 * np.pi * f * dt_pos) + 0.35 * np.sin(2 * np.pi * 2 * f * dt_pos)) * env_exp(dt_pos, 0.2) * 0.4
    save_wav("extra_ball.wav", out)


def gen_cook_pan_clang():
    # Cast-iron skillet / steel pan clang with bright inharmonic metallic overtones
    dur = 0.34
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    modes = [(412.0, 0.55, 0.08), (748.0, 0.45, 0.075), (1215.0, 0.38, 0.06), (1940.0, 0.28, 0.045), (2890.0, 0.18, 0.03)]
    out = np.zeros_like(t)
    for freq, amp, tau in modes:
        out += np.sin(2 * np.pi * freq * t) * amp * env_exp(t, tau)
    rng = np.random.default_rng(11)
    impact = rng.normal(0, 1, len(t)) * env_exp(t, 0.008) * 0.55
    save_wav("cook_pan_clang.wav", out * 0.65 + impact)


def gen_cook_knife_chop():
    # Brisk double chef-knife chop on a wooden cutting board
    dur = 0.24
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(12)
    out = np.zeros_like(t)
    for start, scale in [(0.0, 1.0), (0.095, 0.85)]:
        dt = t - start
        mask = dt >= 0
        dt_pos = np.maximum(dt, 0)
        wood = np.sin(2 * np.pi * (310 * np.exp(-dt_pos * 45) + 140) * dt_pos) * env_exp(dt_pos, 0.016)
        blade = np.sin(2 * np.pi * 2450 * dt_pos) * env_exp(dt_pos, 0.009) * 0.32
        crisp = rng.normal(0, 1, len(t)) * env_exp(dt_pos, 0.007) * 0.48
        out += mask * scale * (0.72 * wood + blade + crisp)
    save_wav("cook_knife_chop.wav", out)


def gen_cook_fryer_pop():
    # Hot oil deep-fryer bubbly pops + crisp sizzle tail
    dur = 0.38
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(13)
    n = rng.normal(0, 1, len(t))
    hp = np.diff(n, prepend=0)
    sizzle = hp * env_exp(t, 0.16) * 0.32
    pops = np.zeros_like(t)
    for start, f0, f1 in [(0.01, 220, 760), (0.075, 290, 940), (0.15, 250, 820), (0.23, 340, 1050)]:
        dt = t - start
        mask = dt >= 0
        dt_pos = np.maximum(dt, 0)
        freq = f0 + (f1 - f0) * (1 - np.exp(-dt_pos * 90))
        phase = 2 * np.pi * np.cumsum(freq) / SR
        pops += mask * np.sin(phase) * env_exp(dt_pos, 0.018) * 0.42
    save_wav("cook_fryer_pop.wav", sizzle + pops)


def gen_cook_bell_ding():
    # Crisp brass kitchen service bell ding!
    dur = 0.48
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    bell = (
        np.sin(2 * np.pi * 1568.0 * t) * 0.55
        + np.sin(2 * np.pi * 3136.0 * t) * 0.32
        + np.sin(2 * np.pi * 4720.0 * t) * 0.16
        + np.sin(2 * np.pi * 2349.0 * t) * 0.12
    ) * env_exp(t, 0.14)
    strike = np.sin(2 * np.pi * 6200.0 * t) * env_exp(t, 0.004) * 0.35
    save_wav("cook_bell_ding.wav", bell + strike)


def gen_ramp_steam_whoosh():
    # Pressurized kitchen steam hiss + swooping filter sweep
    dur = 0.72
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(14)
    n = rng.normal(0, 1, len(t))
    hp = np.diff(n, prepend=0)
    # Envelope with brisk attack and airy decay
    env = (1 - np.exp(-t * 28)) * env_exp(t, 0.28)
    whoosh_mod = 0.65 + 0.35 * np.sin(np.pi * np.clip(t / dur, 0, 1))
    # Subtle pressurized whistle overtone
    whistle_f = 950 + 520 * np.sin(np.pi * t / dur)
    whistle = np.sin(2 * np.pi * np.cumsum(whistle_f) / SR) * env * 0.14
    save_wav("ramp_steam_whoosh.wav", hp * env * whoosh_mod * 0.52 + whistle)


def gen_ramp_rail_clatter():
    # Rapid steel-ball metallic wireform rail clatter with ascending zing
    dur = 0.75
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(15)
    out = np.zeros_like(t)
    # Rapid metallic taps along the wireform hoops
    for i in range(11):
        start = 0.02 + i * 0.062
        dt = t - start
        mask = dt >= 0
        dt_pos = np.maximum(dt, 0)
        f = 780 + i * 65
        tap = (np.sin(2 * np.pi * f * dt_pos) + 0.45 * np.sin(2 * np.pi * f * 1.62 * dt_pos)) * env_exp(dt_pos, 0.026)
        out += mask * tap * 0.28
    # Metallic roll bed
    roll = rng.normal(0, 1, len(t)) * np.sin(np.pi * np.clip(t / dur, 0, 1)) * 0.18
    kernel = np.ones(8) / 8.0
    roll = np.convolve(roll, kernel, mode="same")
    save_wav("ramp_rail_clatter.wav", out + roll)


def gen_ramp_pan_slide():
    # Sizzling hot pan slide whoosh (metallic glide + high-heat sizzle sweep)
    dur = 0.68
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(16)
    n = rng.normal(0, 1, len(t))
    hp = np.diff(n, prepend=0)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.75
    glide_f = 340 + 620 * (t / dur) ** 1.2
    glide = (np.sin(2 * np.pi * np.cumsum(glide_f) / SR) + 0.35 * np.sin(2 * np.pi * np.cumsum(glide_f * 1.98) / SR)) * env * 0.32
    sizzle = hp * env * 0.42
    save_wav("ramp_pan_slide.wav", glide + sizzle)


if __name__ == "__main__":
    gen_flipper_up()
    gen_flipper_down()
    gen_bumper_hit()
    gen_slingshot()
    gen_plunger_launch()
    gen_target_hit()
    gen_ramp_roll()
    gen_cart_hit()
    gen_sizzle()
    gen_recipe_complete()
    gen_drain()
    gen_extra_ball()
    gen_cook_pan_clang()
    gen_cook_knife_chop()
    gen_cook_fryer_pop()
    gen_cook_bell_ding()
    gen_ramp_steam_whoosh()
    gen_ramp_rail_clatter()
    gen_ramp_pan_slide()
    print("Generated 19 layered WAV SFX in", OUT_DIR)
