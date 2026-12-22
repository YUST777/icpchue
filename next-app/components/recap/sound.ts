import type { Recap } from '@/lib/recap/recap';
import type { SceneName } from './scenes';

/** How full the music is under each scene: 0 a soft pad, 1 bass, 2 a running melody, 3 drums, 4 everything. It pulls back before the big moments. */
const LEVEL: Record<SceneName, number> = { opening: 0, months: 2, time: 2, days: 3, hours: 1, verdicts: 1, code: 3, climb: 2, crowd: 3, ending: 4 };

const STEP = 60 / 100 / 4;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** A minor, F, C and G, a bar each: the bass note, then the chord over it. */
const CHORDS = [[33, 57, 60, 64, 71], [29, 57, 60, 65, 69], [36, 55, 60, 64, 67], [31, 55, 59, 62, 67]];
const TUNE = [76, 0, 0, 74, 72, 0, 74, 0, 76, 0, 79, 0, 76, 0, 0, 0, 72, 0, 0, 74, 76, 0, 72, 0, 69, 0, 0, 0, 0, 0, 71, 0, 72, 0, 0, 74, 76, 0, 79, 0, 81, 0, 79, 0, 76, 0, 0, 0, 74, 0, 0, 76, 74, 0, 71, 0, 67, 0, 0, 0, 71, 0, 74, 0];
/** Notes that fit over every chord, low to high. */
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93];

/** The recap's music and effects, made of plain waves, so there is no file to load and no song to pay for. */
export function createScore(ac: BaseAudioContext) {
    const out = ac.createGain(), limit = ac.createDynamicsCompressor(), music = ac.createGain(), room = ac.createConvolver(), wet = ac.createGain(), echo = ac.createDelay(1), again = ac.createGain();
    out.gain.value = 1.15; music.gain.value = 0.75; wet.gain.value = 0.34; echo.delayTime.value = STEP * 3; again.gain.value = 0.36;
    limit.threshold.value = -12; limit.ratio.value = 20; limit.attack.value = 0.001; limit.release.value = 0.12;
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), hall = ac.createBuffer(2, ac.sampleRate * 2, ac.sampleRate);
    noise.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
    for (const side of [0, 1]) hall.getChannelData(side).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3; });
    room.buffer = hall;
    music.connect(out); room.connect(wet).connect(out); echo.connect(again).connect(echo); echo.connect(out); echo.connect(room);
    const safe = ac.createGain();
    safe.gain.value = 0.8;
    out.connect(limit).connect(safe).connect(ac.destination);

    /** One sound: up fast (or in `rise` seconds), then away. */
    const shape = (at: number, long: number, loud: number, rise = 0.006) => {
        const gain = ac.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(loud, at + rise);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
        return gain;
    };
    const tone = (at: number, midi: number, long: number, loud: number, o: { type?: OscillatorType; cut?: number; rise?: number; to?: number; bend?: number; into?: AudioNode; hall?: boolean; delay?: boolean } = {}) => {
        const osc = ac.createOscillator(), gain = shape(at, long, loud, o.rise), into = o.into ?? out;
        osc.type = o.type ?? 'triangle'; osc.detune.value = o.bend ?? 0;
        osc.frequency.setValueAtTime(hz(midi), at);
        if (o.to) osc.frequency.exponentialRampToValueAtTime(hz(o.to), at + long);
        if (o.cut) { const low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = o.cut; osc.connect(low).connect(gain); } else osc.connect(gain);
        gain.connect(into);
        if (o.hall) gain.connect(room);
        if (o.delay) gain.connect(echo);
        osc.start(at); osc.stop(at + long + 0.05);
    };
    const hiss = (at: number, long: number, loud: number, type: BiquadFilterType, from: number, to = from, rise = 0.004, into: AudioNode = out, hallToo = false) => {
        const src = ac.createBufferSource(), pass = ac.createBiquadFilter(), gain = shape(at, long, loud, rise);
        src.buffer = noise; pass.type = type; pass.Q.value = type === 'bandpass' ? 1.4 : 0.7;
        pass.frequency.setValueAtTime(from, at); pass.frequency.exponentialRampToValueAtTime(to, at + long);
        src.connect(pass).connect(gain).connect(into);
        if (hallToo) gain.connect(room);
        src.start(at, Math.random()); src.stop(at + long + 0.05);
    };
    const boom = (at: number, loud = 0.7) => { tone(at, 45, 1.1, loud, { type: 'sine', to: 21 }); hiss(at, 0.5, loud * 0.35, 'lowpass', 900, 90, 0.004, out, true); };
    const fanfare = (at: number, loud: number) => {
        [57, 64, 69, 72, 76].forEach((n, i) => { for (const bend of [-7, 7]) tone(at + i * 0.07, n, 2.4, loud, { type: 'sawtooth', cut: 2600, bend, rise: 0.02, hall: true }); });
        [81, 84, 88, 93].forEach((n, i) => tone(at + 0.4 + i * 0.09, n, 1.6, loud * 0.7, { hall: true, delay: true }));
    };

    /** One sixteenth of the music. */
    const beat = (step: number, at: number, level: number) => {
        const chord = CHORDS[Math.floor(step / 16) % 4], s = step % 16;
        if (s === 0) for (const n of chord.slice(1)) for (const bend of [-9, 9]) tone(at, n, STEP * 18, level ? 0.045 : 0.085, { type: 'sawtooth', cut: 800 + level * 350, bend, rise: 0.5, into: music, hall: true });
        if (level === 0 && s % 8 === 0) tone(at, chord[3] + 12, 2, 0.14, { into: music, hall: true, delay: true });
        if (level >= 1 && s % 2 === 0) tone(at, chord[0] + (s === 14 ? 12 : 0), STEP * 1.9, 0.3, { type: 'sawtooth', cut: 260 + level * 70, into: music });
        if (level >= 2) tone(at, chord[1 + [0, 2, 1, 3, 2, 1, 3, 2][s % 8]] + (s % 4 === 3 ? 24 : 12), 0.22, s % 4 ? 0.05 : 0.075, { type: 'square', cut: 1500 + level * 500, into: music, delay: s % 4 === 0 });
        if (level >= 3) {
            if (s % 4 === 0) { tone(at, 52, 0.28, 0.75, { type: 'sine', to: 26, into: music }); hiss(at, 0.02, 0.15, 'highpass', 3000, 3000, 0.002, music); }
            if (s % 8 === 4) hiss(at, 0.2, 0.34, 'bandpass', 1900, 1500, 0.003, music, true);
            if (s % 4 === 2) hiss(at, 0.07, 0.16, 'highpass', 7500, 7500, 0.002, music);
            else if (s % 2) hiss(at, 0.03, 0.06, 'highpass', 9000, 9000, 0.002, music);
        }
        const note = level === 4 && TUNE[step % 64];
        if (note) for (const bend of [-5, 5]) tone(at, note, 0.5, 0.075, { type: 'sawtooth', cut: 3400, bend, into: music, hall: true, delay: true });
    };

    /** The effects of a scene, timed to what it draws. With `reveal`, a build-up of that many seconds before the number shows. */
    const enter = (scene: SceneName, r: Recap, at: number, forward: boolean, reveal = 0) => {
        hiss(at, 0.6, 0.3, 'bandpass', forward ? 350 : 4200, forward ? 4200 : 350, 0.3, out, true);
        if (!forward) return;
        const hit = at + 0.5;
        if (reveal > 0.6) {
            const long = reveal - 0.5;
            hiss(hit, long + 0.05, 0.2, 'bandpass', 300, 5200, long, out, true);
            tone(hit, 45, long + 0.05, 0.13, { type: 'sawtooth', cut: 900, to: 69, rise: long, hall: true });
            // Knocks that come faster and louder
            for (let i = 0; i < 18; i++) { const x = 1 - (1 - i / 18) ** 1.8; tone(hit + x * long, 57, 0.09, 0.06 + x * 0.16, { type: 'square', cut: 900 }); }
            boom(at + reveal, 0.6);
            [69, 76, 81, 84].forEach((n) => tone(at + reveal, n, 1.8, 0.08, { hall: true, delay: true }));
        }
        if (scene === 'months') r.months.forEach((n, i) => tone(at + 0.35 + i * 0.06, SCALE[2 + i], 0.5, n ? 0.16 : 0.05, { hall: true }));
        else if (scene === 'time') for (let i = 0; i < 26; i++) hiss(at + 0.25 + 3 * (1 - (1 - i / 26) ** (1 / 3)), 0.03, 0.4 - i * 0.008, 'bandpass', i % 2 ? 2300 : 3100);
        else if (scene === 'days') { const days = r.days.filter((_, i) => i % Math.ceil(r.days.length / 40) === 0); days.forEach((d, i) => tone(at + 2 * (1 - (1 - Math.min(1, d / 366)) ** (1 / 3)), SCALE[4 + (i % 12)], 0.35, 0.09, { type: 'sine', hall: true })); }
        else if (scene === 'hours') { tone(at + 0.1, 52, 1.8, 0.16, { type: 'sine', to: 76, rise: 0.9, hall: true }); tone(at + 1.3, 88, 2.2, 0.12, { type: 'sine', hall: true, delay: true }); }
        else if (scene === 'verdicts') { for (let i = 0; i < 9; i++) tone(at + 0.3 + i * 0.17, 40 - (i % 3), 0.2, 0.2, { type: 'square', cut: 700 }); tone(hit + 1.7, 76, 0.9, 0.16, { hall: true }); tone(hit + 1.84, 81, 1.5, 0.18, { hall: true, delay: true }); }
        else if (scene === 'code') for (let i = 0; i < 34; i++) hiss(at + 0.25 + i * 0.085 + (i % 3) * 0.013, 0.035, i % 9 === 8 ? 0.42 : 0.24, 'bandpass', i % 9 === 8 ? 1100 : 2400 + (i % 5) * 330);
        else if (scene === 'climb') {
            const steps = Math.min(12, r.toughest?.tries ?? 1);
            for (let i = 1; i < steps; i++) tone(at + 0.5 + (i * 3) / steps, SCALE[i + 2], 0.3, 0.17, { hall: true });
            const top = at + 0.55 + (3 * (steps - 1)) / steps;
            if (!reveal) boom(top, 0.6);
            fanfare(reveal ? at + reveal : top, 0.055);
        } else if (scene === 'crowd') { hiss(at + 0.1, 3.4, 0.2, 'bandpass', 700, 1300, 1.3, out, true); if (!reveal) boom(at + 1.45, 0.5); [69, 76, 81].forEach((n) => tone(at + 1.45, n, 1.8, 0.11, { hall: true })); }
        else if (scene === 'ending') { boom(hit, 0.85); hiss(hit, 2.4, 0.22, 'highpass', 5000, 7000, 0.004, out, true); fanfare(hit, 0.075); }
        if (!reveal && (scene === 'months' || scene === 'time' || scene === 'days' || scene === 'code')) boom(hit, 0.5);
    };

    return { out, beat, enter };
}

/** Plays the score live. It only starts after a click or a key, browsers allow nothing else. */
export function playRecap(first: { scene: SceneName; recap: Recap }) {
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return null;
    const ac = new Context(), score = createScore(ac);
    let scene = first.scene, step = 0, next = ac.currentTime + 0.1, drop = 0;
    const timer = setInterval(() => {
        if (ac.state !== 'running') return;
        // After a pause it goes on from now, not from where it should have been
        if (next < ac.currentTime) next = ac.currentTime + 0.05;
        for (; next < ac.currentTime + 0.3; next += STEP) score.beat(step++, next, next < drop ? Math.min(1, LEVEL[scene]) : LEVEL[scene]);
    }, 60);
    // Quiet while the tab is away
    const away = () => { void (document.hidden ? ac.suspend() : ac.resume()); };
    document.addEventListener('visibilitychange', away);
    void ac.resume();
    return {
        /** The music holds back until the number shows. */
        show(to: SceneName, recap: Recap, forward: boolean, reveal = 0) { scene = to; drop = ac.currentTime + reveal; score.enter(to, recap, ac.currentTime + 0.02, forward, reveal); },
        stop() {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', away);
            score.out.gain.setTargetAtTime(0, ac.currentTime, 0.12);
            setTimeout(() => { void ac.close(); }, 700);
        },
    };
}
