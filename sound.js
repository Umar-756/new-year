const Sound = (() => {
    let ac = null, master = null, nbuf = null, last = null, on = false;
    const EV = [];
    const at = (t, f) => EV.push({ t, f });


    function tone(f, d, type = 'sine', v = 0.15, to = null, dly = 0) {
        const t0 = ac.currentTime + dly, o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t0);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(v, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + d + 0.05);
    }
    function noise(d, v, kind, f, q = 1, dly = 0) {
        const t0 = ac.currentTime + dly, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = nbuf; fl.type = kind; fl.frequency.value = f; fl.Q.value = q;
        g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        s.connect(fl); fl.connect(g); g.connect(master); s.start(t0); s.stop(t0 + d + 0.05);
    }

    // ---- tayyor ovozlar
    const twinkle = () => tone(1400 + Math.random() * 2200, 0.25, 'sine', 0.045);
    const chime = () => { tone(523, 0.9, 'sine', 0.09); tone(784, 0.9, 'sine', 0.06, null, 0.08); };
    const boing = (v = 0.16) => tone(220, 0.25, 'sine', v, 540);
    const tap = (v = 0.12) => noise(0.05, v, 'lowpass', 500);
    const squeak = () => tone(1500, 0.12, 'sine', 0.07, 2300);
    const meow = () => { tone(500, 0.2, 'triangle', 0.1, 850); tone(850, 0.3, 'triangle', 0.1, 420, 0.2); };
    const grr = () => { tone(75, 0.6, 'sawtooth', 0.1, 60); tone(150, 0.6, 'square', 0.035, 110); };
    const hoho = () => { for (let k = 0; k < 3; k++) { tone(120, 0.28, 'sawtooth', 0.09, 95, k * 0.4); tone(240, 0.28, 'triangle', 0.05, 190, k * 0.4); } };
    const jingle = () => { const f = [3520, 4700, 5900][(Math.random() * 3) | 0]; tone(f, 0.18, 'sine', 0.035); tone(f * 1.5, 0.12, 'sine', 0.018); };
    const whistle = d => tone(500, d, 'sine', 0.035, 1800);
    const boom = () => { noise(0.6, 0.45, 'lowpass', 250); tone(70, 0.4, 'sine', 0.28, 40); };
    const crackle = () => noise(0.03, 0.12, 'highpass', 3000);
    const pop = () => { noise(0.08, 0.35, 'bandpass', 1500, 2); tone(300, 0.08, 'sine', 0.18, 100); };
    const sparkle = () => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.35, 'sine', 0.07, null, i * 0.08));
    const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, null, i * 0.12));
    const cheer = () => [523, 659, 784].forEach(f => tone(f, 0.9, 'triangle', 0.07));

    for (let t = T.IN; t < T.OUT; t += 0.14) at(t, twinkle);
    at(T.OUT, chime);
    at(T.WAKE, () => boing());
    at(T.GRR, grr);
    at(T.HOP, () => boing());
    for (let t = T.TX0; t < T.TX1; t += 0.12) at(t, twinkle);
    at(T.STAR, sparkle);
    for (let k = 1; k <= 6; k++) at(T.ENT_B + (k / 6) * 1.9, () => { tap(0.15); boing(0.05); });
    for (let k = 1; k <= 9; k++) at(T.ENT_C + (k / 9) * 1.7, () => tap(0.07));
    at(T.ENT_B + 2.3, squeak);
    at(T.ENT_C + 1.8, meow);
    for (let t = T.SANTA0; t < T.SANTA1; t += 0.07) at(t, jingle);
    at(T.SANTA0 + 1.6, hoho);
    FW.forEach(f => {
        at(f.t0, () => whistle(f.rise));
        at(f.t0 + f.rise, boom);
        for (let k = 0; k < 10; k++) at(f.t0 + f.rise + 0.1 + k * 0.09 + Math.random() * 0.05, crackle);
    });
    [T.HAT0, T.HAT1, T.HAT2].forEach(h => at(h + 0.45, pop));
    at(T.HAT2 + 0.7, fanfare);
    at(T.PARTY, cheer);
    for (let k = 0; k < 3; k++) at(T.PARTY + k * 1.5, () => boing(0.07));


    {
        const N = { E: 659.3, G: 784, C: 523.3, D: 587.3, F: 698.5 }, beat = 0.43;
        const m = [['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
        ['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5],
        ['E', 1], ['D', 1], ['D', 1], ['E', 1], ['D', 2], ['G', 2]];
        let t = T.STAR;
        for (const [n, b] of m) {
            const f = N[n];
            at(t, () => { tone(f, 0.55, 'sine', 0.1); tone(f * 2, 0.3, 'sine', 0.025); });
            t += b * beat;
        }
    }
    EV.sort((a, b) => a.t - b.t);

    function enable() {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0.7;
        const comp = ac.createDynamicsCompressor();
        master.connect(comp); comp.connect(ac.destination);
        nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = nbuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const btn = document.getElementById('snd');
    function label() { btn.textContent = on ? '🔊 Ovoz yoqilgan' : '🔇 Ovozni yoqish'; }
    btn.addEventListener('click', e => {
        e.stopPropagation();
        if (!ac) enable();
        on = !on;
        if (ac.state === 'suspended') ac.resume();
        label();
    });
    label();

    function update(t) {
        if (last === null) last = t;
        if (t < last) last = -0.01;
        if (on) for (const e of EV) if (e.t > last && e.t <= t) e.f();
        last = t;
    }
    return { update };
})();