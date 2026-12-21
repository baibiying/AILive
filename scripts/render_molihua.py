#!/usr/bin/env python3
"""Render a full traditional 茉莉花 test song: accompaniment, sweet persona vocals, lyrics.

The sung melody follows the widely circulated Jiangsu folk tune and the three
traditional verses. Vocals are Microsoft neural voices Xiaoyi / Xiaoxiao, pitched
onto that melody with TD-PSOLA. This is a local sing-along sample, not a
commercial master and not Douyin catalog audio.

Web search note: openly licensed full instrumentals found online did not match
this sung melody closely enough to put a vocal on top, and karaoke masters
without a clear license were not used.
"""

from __future__ import annotations

import json
import math
import os
import subprocess
import wave

import numpy as np

SR = 22050
BPM = 68
BEAT = 60.0 / BPM
TONIC = 67  # 1 = G4
INTRO_BEATS = 8
INTERLUDE_BEATS = 8
OUTRO_BEATS = 6

# degree, beats. Lyric placement is assigned per verse.
TUNE: list[tuple[int, float]] = [
    (3, 0.5),
    (3, 0.5),
    (5, 0.5),
    (6, 0.5),
    (5, 0.5),
    (6, 0.5),
    (8, 0.5),
    (6, 0.5),
    (5, 0.75),
    (6, 0.25),
    (5, 0.5),
    (3, 0.5),
    (2, 0.5),
    (3, 0.5),
    (5, 1.0),
    (3, 0.5),
    (3, 0.5),
    (5, 0.5),
    (6, 0.5),
    (5, 0.5),
    (6, 0.5),
    (8, 0.5),
    (6, 0.5),
    (5, 0.5),
    (5, 0.5),
    (3, 0.5),
    (2, 0.5),
    (1, 1.0),
    (3, 0.75),
    (5, 0.25),
    (3, 0.5),
    (2, 0.5),
    (1, 0.5),
    (-6, 0.5),
    (1, 1.0),
    (3, 0.5),
    (5, 0.5),
    (3, 0.5),
    (2, 0.5),
    (1, 0.5),
    (-6, 0.5),
    (1, 0.5),
    (1, 1.0),
]

# Note index where each lyric line begins, matching the original phrase cuts.
LINE_BREAKS = [0, 8, 15, 28, 35]

VERSES = [
    [
        "好一朵茉莉花",
        "好一朵茉莉花",
        "满园花开香也香不过它",
        "我有心采一朵戴",
        "又怕看花的人儿骂",
    ],
    [
        "好一朵茉莉花",
        "好一朵茉莉花",
        "茉莉花开雪也白不过它",
        "我有心采一朵戴",
        "又怕旁人笑话",
    ],
    [
        "好一朵茉莉花",
        "好一朵茉莉花",
        "满园花开比也比不过它",
        "我有心采一朵戴",
        "又怕来年不发芽",
    ],
]

DEGREE_SEMITONE = {1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12, 9: 14}

VOICES = {
    "voice-clear-a": {
        "voice": "zh-CN-XiaoyiNeural",
        "rate": "-6%",
        "pitch": "+8Hz",
    },
    "voice-warm-b": {
        "voice": "zh-CN-XiaoxiaoNeural",
        "rate": "-10%",
        "pitch": "+2Hz",
    },
    "voice-soft-c": {
        "voice": "zh-CN-XiaoyiNeural",
        "rate": "-14%",
        "pitch": "+3Hz",
    },
}


def midi_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def degree_midi(degree: int) -> int:
    if degree < 0:
        return TONIC - 12 + DEGREE_SEMITONE[-degree]
    return TONIC + DEGREE_SEMITONE[degree]


def read_wav(path: str) -> np.ndarray:
    with wave.open(path, "r") as wf:
        ch = wf.getnchannels()
        sr = wf.getframerate()
        raw = wf.readframes(wf.getnframes())
        width = wf.getsampwidth()
    if width != 2:
        raise RuntimeError(f"unsupported wav width {width}")
    samples = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32767.0
    if ch == 2:
        samples = samples.reshape(-1, 2).mean(axis=1)
    if sr != SR:
        n = int(round(len(samples) * SR / sr))
        samples = np.interp(np.linspace(0, len(samples) - 1, n), np.arange(len(samples)), samples)
    return samples


def write_wav(path: str, samples: np.ndarray) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    clipped = np.clip(samples, -1.0, 1.0)
    pcm = (clipped * 32767.0).astype("<i2")
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def trim_silence(x: np.ndarray, thresh: float = 0.018) -> np.ndarray:
    if x.size == 0:
        return x
    mag = np.abs(x)
    idx = np.where(mag >= thresh)[0]
    if idx.size == 0:
        return x
    pad = int(0.012 * SR)
    start = max(0, int(idx[0]) - pad)
    end = min(len(x), int(idx[-1]) + pad)
    return x[start:end]


def estimate_f0(x: np.ndarray) -> float:
    if x.size < int(0.08 * SR):
        return 220.0
    start = min(int(0.05 * SR), max(0, len(x) // 5))
    seg = x[start : start + int(0.2 * SR)]
    if seg.size < 200:
        seg = x
    seg = seg - np.mean(seg)
    min_lag = int(SR / 420)
    max_lag = int(SR / 90)
    best = -1.0
    best_lag = 0
    for lag in range(min_lag, max_lag):
        s = float(np.dot(seg[:-lag], seg[lag:]))
        if s > best:
            best = s
            best_lag = lag
    return SR / best_lag if best_lag else 220.0


def hann(n: int) -> np.ndarray:
    if n <= 1:
        return np.ones(max(1, n))
    return 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(n) / (n - 1))


def pitch_marks(x: np.ndarray, f0: float) -> np.ndarray:
    period = max(8, int(round(SR / max(80.0, f0))))
    if len(x) < period * 2:
        return np.array([len(x) // 2], dtype=int)
    start = int(np.argmax(np.abs(x[: period * 2])))
    marks = []
    i = start
    while i < len(x) - 2:
        lo = max(0, i - period // 4)
        hi = min(len(x), i + period // 4 + 1)
        peak = lo + int(np.argmax(np.abs(x[lo:hi])))
        marks.append(peak)
        i = peak + period
    return np.array(marks, dtype=int)


def psola(
    x: np.ndarray,
    src_f0: float,
    out_len: int,
    target_hz: float,
    prev_hz: float | None = None,
) -> np.ndarray:
    if out_len <= 0:
        return np.zeros(0)
    if x.size < 16:
        return np.zeros(out_len)
    src_f0 = float(np.clip(src_f0, 90.0, 420.0))
    marks = pitch_marks(x, src_f0)
    if marks.size == 0:
        return np.zeros(out_len)

    out = np.zeros(out_len + SR, dtype=np.float64)
    norm = np.zeros_like(out)
    syn = 0.0
    t = 0
    while syn < out_len:
        sec = syn / SR
        hz = target_hz
        if prev_hz and t < int(0.045 * SR):
            g = t / max(1, int(0.045 * SR))
            hz = prev_hz + (target_hz - prev_hz) * g
        if sec > 0.09:
            hz *= 1.0 + 0.011 * math.sin(2 * math.pi * 5.3 * sec)
        src_pos = (syn / out_len) * (len(x) - 1)
        nearest = int(marks[np.argmin(np.abs(marks - src_pos))])
        src_period = max(8, int(round(SR / src_f0)))
        half = src_period
        a = nearest - half
        b = nearest + half
        grain_src = np.zeros(2 * half)
        src_a = max(0, a)
        src_b = min(len(x), b)
        dst_a = src_a - a
        grain_src[dst_a : dst_a + (src_b - src_a)] = x[src_a:src_b]
        window = hann(len(grain_src))
        grain = grain_src * window
        center = int(round(syn))
        oa = center - half
        ob = oa + len(grain)
        src_a = 0
        dst_a = oa
        dst_b = ob
        if dst_a < 0:
            src_a = -dst_a
            dst_a = 0
        if dst_b > len(out):
            dst_b = len(out)
        if dst_b > dst_a:
            sl = slice(dst_a, dst_b)
            out[sl] += grain[src_a : src_a + (dst_b - dst_a)]
            norm[sl] += window[src_a : src_a + (dst_b - dst_a)]
        syn += SR / max(80.0, hz)
        t += 1

    voiced = np.divide(out, np.maximum(norm, 1e-4))[:out_len]
    fade_n = min(out_len // 5, int(0.018 * SR))
    if fade_n > 1:
        ramp = np.linspace(0, 1, fade_n)
        voiced[:fade_n] *= ramp
        voiced[-fade_n:] *= ramp[::-1]
    peak = np.max(np.abs(voiced)) or 1.0
    return voiced * (0.72 / peak)


def edge_bin(root: str) -> str:
    path = os.path.join(root, "scripts", ".venv", "bin", "edge-tts")
    if not os.path.exists(path):
        raise SystemExit("missing scripts/.venv edge-tts; install it before rendering")
    return path


def synth_syllable(text: str, voice_id: str, cache_dir: str, edge: str) -> np.ndarray:
    os.makedirs(cache_dir, exist_ok=True)
    spec = VOICES[voice_id]
    stem = f"{voice_id}-{spec['voice']}-{spec['rate']}-{spec['pitch']}-{text}"
    wav_path = os.path.join(cache_dir, f"{stem}.wav")
    mp3_path = os.path.join(cache_dir, f"{stem}.mp3")
    if not os.path.exists(wav_path) or os.path.getsize(wav_path) < 100:
        subprocess.check_call(
            [
                edge,
                "--voice",
                spec["voice"],
                f"--rate={spec['rate']}",
                f"--pitch={spec['pitch']}",
                "--text",
                text,
                "--write-media",
                mp3_path,
            ]
        )
        subprocess.check_call(
            ["afconvert", "-f", "WAVE", "-d", "LEI16@22050", "-c", "1", mp3_path, wav_path]
        )
    return trim_silence(read_wav(wav_path))


def pluck(freq: float, dur: float, gain: float, rng: np.random.Generator) -> np.ndarray:
    n = max(1, int(dur * SR))
    period = max(2, int(round(SR / max(40.0, freq))))
    buf = rng.uniform(-1.0, 1.0, period)
    out = np.zeros(n, dtype=np.float64)
    idx = 0
    decay = 0.996
    for i in range(n):
        out[i] = buf[idx]
        nxt = (idx + 1) % period
        buf[idx] = decay * 0.5 * (buf[idx] + buf[nxt])
        idx = nxt
    attack = min(n, max(1, int(0.004 * SR)))
    out[:attack] *= np.linspace(0.0, 1.0, attack)
    return out * gain


def tone(freq: float, dur: float, gain: float, decay: float = 2.4) -> np.ndarray:
    n = max(1, int(dur * SR))
    t = np.arange(n) / SR
    env = np.exp(-decay * t) * np.minimum(1.0, np.arange(n) / (0.012 * SR))
    wave_ = (
        np.sin(2 * np.pi * freq * t)
        + 0.28 * np.sin(4 * np.pi * freq * t)
        + 0.08 * np.sin(6 * np.pi * freq * t)
    )
    return wave_ * env * gain


def mix_at(dst: np.ndarray, src: np.ndarray, start: int) -> None:
    end = min(len(dst), start + len(src))
    if start >= len(dst) or end <= start:
        return
    dst[start:end] += src[: end - start]


def phrase_lyrics(lines: list[str]) -> list[str | None]:
    """Place one hanzi on successive notes; leftover notes hold the previous vowel."""
    lyrics: list[str | None] = [None] * len(TUNE)
    ends = LINE_BREAKS[1:] + [len(TUNE)]
    for line, start, end in zip(lines, LINE_BREAKS, ends):
        chars = list(line)
        note_count = end - start
        if len(chars) > note_count:
            raise RuntimeError(f"line too long for phrase: {line}")
        # Keep the original habit of holding the last note of short phrases.
        sung_slots = list(range(start, start + len(chars)))
        if len(chars) < note_count and note_count - len(chars) >= 1:
            # Prefer holding the final note, then earlier notes from the end.
            sung_slots = list(range(start, end - (note_count - len(chars))))
        for slot, ch in zip(sung_slots, chars):
            lyrics[slot] = ch
    return lyrics


def build_events() -> tuple[list[tuple[float, int, float, str | None, str]], list[dict[str, float | str]]]:
    """Return timed note events and lyric cues.

    Event: (start_beat, degree, beats, lyric or None, section)
    """
    events: list[tuple[float, int, float, str | None, str]] = []
    cues: list[dict[str, float | str]] = []
    beat = float(INTRO_BEATS)

    def add_tune(lines: list[str] | None, section: str) -> None:
        nonlocal beat
        placed = phrase_lyrics(lines) if lines else [None] * len(TUNE)
        line_starts = []
        cursor_beat = beat
        line_idx = 0
        for i, ((degree, beats), lyric) in enumerate(zip(TUNE, placed)):
            if lines and i in LINE_BREAKS:
                line_starts.append(cursor_beat)
            events.append((cursor_beat, degree, beats, lyric, section))
            cursor_beat += beats
        if lines:
            ends = line_starts[1:] + [cursor_beat]
            for text, start_beat, end_beat in zip(lines, line_starts, ends):
                cues.append(
                    {
                        "start": round(start_beat * BEAT, 3),
                        "end": round(end_beat * BEAT, 3),
                        "text": text,
                    }
                )
        beat = cursor_beat

    for verse_i, lines in enumerate(VERSES):
        add_tune(lines, "verse")
        if verse_i < len(VERSES) - 1:
            # Short instrumental answer of the opening phrase.
            inter_start = beat
            for degree, beats in TUNE[:8]:
                events.append((beat, degree, beats, None, "interlude"))
                beat += beats
            # Pad to INTERLUDE_BEATS if the phrase is shorter.
            phrase_beats = sum(b for _d, b in TUNE[:8])
            if phrase_beats < INTERLUDE_BEATS:
                beat += INTERLUDE_BEATS - phrase_beats
            cues.append(
                {
                    "start": round(inter_start * BEAT, 3),
                    "end": round(beat * BEAT, 3),
                    "text": "间奏",
                }
            )
    # Outro rest is represented by advancing the clock only.
    total_beats = beat + OUTRO_BEATS
    return events, cues, total_beats


def render_accomp(events: list[tuple[float, int, float, str | None, str]], total_samples: int) -> np.ndarray:
    rng = np.random.default_rng(7)
    accomp = np.zeros(total_samples, dtype=np.float64)

    intro_notes = [67, 71, 74, 79, 74, 71, 67, 62, 67, 74, 79, 83, 79, 74, 71, 67]
    step = (INTRO_BEATS * BEAT) / len(intro_notes)
    for i, midi in enumerate(intro_notes):
        start = int(i * step * SR)
        mix_at(accomp, pluck(midi_hz(midi), step * 1.8, 0.11, rng), start)
        mix_at(accomp, tone(midi_hz(midi - 24), step * 1.6, 0.05, 1.8), start)

    for start_beat, degree, beats, lyric, section in events:
        start = int(start_beat * BEAT * SR)
        dur = beats * BEAT
        midi = degree_midi(degree)
        bass = midi - 24
        mix_at(accomp, tone(midi_hz(bass), dur * 1.15, 0.07, 1.7), start)
        mix_at(accomp, tone(midi_hz(midi - 17), dur * 1.05, 0.035, 2.0), start)
        guide = 0.045 if section == "verse" else 0.09
        mix_at(accomp, pluck(midi_hz(midi), dur * 1.15, guide, rng), start)
        if section != "verse":
            mix_at(accomp, pluck(midi_hz(midi - 12), dur * 1.05, 0.04, rng), start)

    # Soft outro cadence.
    outro_start = int((events[-1][0] + events[-1][2]) * BEAT * SR)
    for i, midi in enumerate([67, 64, 62, 67]):
        start = outro_start + int(i * (OUTRO_BEATS * BEAT / 4) * SR)
        mix_at(accomp, pluck(midi_hz(midi), BEAT * 1.4, 0.08, rng), start)
        mix_at(accomp, tone(midi_hz(midi - 24), BEAT * 1.5, 0.05, 1.6), start)

    # Gentle room: one quiet delayed copy.
    delay = int(0.09 * SR)
    wet = np.zeros_like(accomp)
    wet[delay:] = accomp[:-delay] * 0.18
    accomp = accomp + wet
    peak = np.max(np.abs(accomp)) or 1.0
    return accomp * (0.78 / peak)


def render_vocal(
    voice_id: str,
    edge: str,
    cache: str,
    events: list[tuple[float, int, float, str | None, str]],
    total_samples: int,
) -> np.ndarray:
    vocal = np.zeros(total_samples, dtype=np.float64)
    last: np.ndarray | None = None
    last_f0 = 220.0
    prev_hz: float | None = None
    for start_beat, degree, beats, lyric, section in events:
        if section != "verse":
            prev_hz = None
            continue
        start = int(start_beat * BEAT * SR)
        n = max(1, int(beats * BEAT * SR * 0.94))
        target = midi_hz(degree_midi(degree))
        if lyric:
            raw = synth_syllable(lyric, voice_id, cache, edge)
            src_f0 = estimate_f0(raw)
            note = psola(raw, src_f0, n, target, prev_hz)
            last = raw
            last_f0 = src_f0
        else:
            hold = last if last is not None else np.zeros(n)
            note = psola(hold, last_f0, n, target, prev_hz)
        mix_at(vocal, note, start)
        prev_hz = target
    # Small room so the neural syllable is less dry.
    delay = int(0.07 * SR)
    wet = np.zeros_like(vocal)
    wet[delay:] = vocal[:-delay] * 0.12
    vocal = vocal + wet
    peak = np.max(np.abs(vocal)) or 1.0
    return vocal * (0.9 / peak)


def main() -> None:
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    edge = edge_bin(root)
    cache = os.path.join(root, "scripts", ".molihua-syl")
    songs = os.path.join(root, "public", "songs")
    if os.path.isdir(cache):
        for name in os.listdir(cache):
            os.remove(os.path.join(cache, name))

    events, cues, total_beats = build_events()
    total = int(total_beats * BEAT * SR)
    accomp = render_accomp(events, total)
    write_wav(os.path.join(songs, "molihua-accomp.wav"), accomp)

    default_vocal = None
    for voice_id in VOICES:
        print(f"rendering vocal {voice_id}")
        vocal = render_vocal(voice_id, edge, cache, events, total)
        write_wav(os.path.join(songs, f"molihua-vocal-{voice_id}.wav"), vocal)
        if voice_id == "voice-clear-a":
            default_vocal = vocal

    assert default_vocal is not None
    mixed = default_vocal * 0.92 + accomp * 0.48
    peak = np.max(np.abs(mixed)) or 1.0
    mixed = mixed * (0.9 / peak)
    write_wav(os.path.join(songs, "molihua-pregen.wav"), mixed)

    duration = total / SR
    meta = {
        "title": "茉莉花",
        "durationSec": round(duration, 3),
        "introSec": round(INTRO_BEATS * BEAT, 3),
        "lyrics": cues,
        "verses": 3,
    }
    with open(os.path.join(songs, "molihua-lyrics.json"), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)
    print(f"wrote assets duration={duration:.2f}s cues={len(cues)}")


if __name__ == "__main__":
    main()
