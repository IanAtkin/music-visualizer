document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('xaphoonCanvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const saveButton = document.getElementById('saveButton');
    const resetButton = document.getElementById('resetButton');
    const playButton = document.getElementById('playButton');
    const WIDTH = 100;
    const HEIGHT = 315;
    canvas.height = HEIGHT;
    const NUM_FRONT_HOLES = 9;
    const HOLE_RADIUS = 10;
    const X_CENTER = WIDTH / 2;
    const OFFSET_AMOUNT = 21;
    const HOLE_X_POSITIONS = [X_CENTER, X_CENTER + OFFSET_AMOUNT, X_CENTER, X_CENTER, X_CENTER, X_CENTER, X_CENTER, X_CENTER, X_CENTER];
    const HOLE_Y_POSITIONS = [15, 48, 85, 119, 152, 196, 230, 264, 296];
    // High register frequencies (C5 to C6 range) + D6 for all-open
    const HOLE_FREQUENCIES = [1046.50, 987.77, 880.00, 783.99, 698.46, 659.25, 587.33, 523.25, 466.16];
    const ALL_OPEN_FREQ = 1174.66; // D6
    const FINGERING_CYCLE = 4;
    let holeStates = new Array(NUM_FRONT_HOLES).fill(0);
    let audioCtx = null;

    // Half-hole pitch bend: ~half semitone higher (≈50 cents)
    const HALF_HOLE_BEND = Math.pow(2, 1/24); // ≈1.0293 multiplier

    function createSaxVoice(freq, state, startTime, isAllOpen = false) {
        if (!isAllOpen && state === 0) return; // skip open holes unless all-open note

        // Main reed oscillator – sawtooth for rich, bright harmonics (sax-like)
        const reedOsc = audioCtx.createOscillator();
        reedOsc.type = 'sawtooth';
        reedOsc.frequency.setValueAtTime(freq, startTime);

        // Subtle square wave for extra bite
        const biteOsc = audioCtx.createOscillator();
        biteOsc.type = 'square';
        biteOsc.frequency.setValueAtTime(freq, startTime);

        const biteGain = audioCtx.createGain();
        biteGain.gain.setValueAtTime(0.15, startTime);
        biteOsc.connect(biteGain);

        // Breath noise
        const bufferSize = audioCtx.sampleRate * 2;
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

        const noiseSource = audioCtx.createBufferSource();
        noiseSource.buffer = noiseBuffer;
        noiseSource.loop = true;

        const noiseGain = audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.04, startTime);

        // Sax formant filters (bandpass for characteristic "honk")
        const formant1 = audioCtx.createBiquadFilter();
        formant1.type = 'bandpass';
        formant1.frequency.setValueAtTime(500, startTime);
        formant1.Q.setValueAtTime(8, startTime);

        const formant2 = audioCtx.createBiquadFilter();
        formant2.type = 'bandpass';
        formant2.frequency.setValueAtTime(1200, startTime);
        formant2.Q.setValueAtTime(10, startTime);

        // Vibrato LFO – classic saxophone vibrato
        const vLFO = audioCtx.createOscillator();
        vLFO.frequency.setValueAtTime(5.5, startTime);
        const vGain = audioCtx.createGain();
        vGain.gain.setValueAtTime(freq * 0.008, startTime); // depth
        vLFO.connect(vGain);
        vGain.connect(reedOsc.frequency);
        vLFO.start(startTime);

        // Volume envelope – longer attack and sustain for natural sax feel
        const mainGain = audioCtx.createGain();
        const attack = 0.15, decay = 0.3, sustain = 0.7, release = 0.5, duration = 1.2;
        let maxVol = isAllOpen ? 5 : 4;

        mainGain.gain.setValueAtTime(0, startTime);
        mainGain.gain.linearRampToValueAtTime(maxVol, startTime + attack);
        mainGain.gain.exponentialRampToValueAtTime(maxVol * sustain, startTime + attack + decay);
        mainGain.gain.setValueAtTime(maxVol * sustain, startTime + duration);
        mainGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration + release);

        // Routing
        reedOsc.connect(formant1);
        biteGain.connect(formant1);
        noiseSource.connect(noiseGain);
        noiseGain.connect(formant1);

        formant1.connect(formant2);
        formant2.connect(mainGain);
        mainGain.connect(audioCtx.destination);

        // Start and stop
        reedOsc.start(startTime);
        biteOsc.start(startTime);
        noiseSource.start(startTime);

        const stopTime = startTime + duration + release;
        reedOsc.stop(stopTime);
        biteOsc.stop(stopTime);
        noiseSource.stop(stopTime);
        vLFO.stop(stopTime);
    }

    function playXaphoon() {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const now = audioCtx.currentTime;

        const anyHolesClosed = holeStates.some(s => s > 0);
        if (!anyHolesClosed) {
            createSaxVoice(ALL_OPEN_FREQ, 0, now, true);
        } else {
            holeStates.forEach((state, i) => {
                if (state === 0) return; // skip open holes

                let freq = HOLE_FREQUENCIES[i];

                // Half-holes (state 2 or 3): raise pitch by ~half semitone
                if (state === 2 || state === 3) {
                    freq *= HALF_HOLE_BEND;
                }

                createSaxVoice(freq, state, now);
            });
        }
    }

    function drawHole(cx, cy, state) {
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.fillStyle = 'white';

        // Base white circle
        ctx.beginPath();
        ctx.arc(cx, cy, HOLE_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (state === 1) {
            // Full closed (black)
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(cx, cy, HOLE_RADIUS, 0, Math.PI * 2);
            ctx.fill();
        } else if (state === 2 || state === 3) {
            // Half-hole: right (2) or left (3)
            ctx.fillStyle = 'black';
            ctx.beginPath();
            if (state === 2) {
                ctx.arc(cx, cy, HOLE_RADIUS, -Math.PI/2, Math.PI/2, false);
            } else {
                ctx.arc(cx, cy, HOLE_RADIUS, -Math.PI/2, Math.PI/2, true);
            }
            ctx.closePath();
            ctx.fill();

            // Sharp vertical line for clean half-hole look
            ctx.beginPath();
            ctx.moveTo(cx, cy - HOLE_RADIUS);
            ctx.lineTo(cx, cy + HOLE_RADIUS);
            ctx.stroke();
        }
    }

    function draw() {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        holeStates.forEach((state, i) => drawHole(HOLE_X_POSITIONS[i], HOLE_Y_POSITIONS[i], state));
    }

    canvas.addEventListener('click', (e) => {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        holeStates.forEach((s, i) => {
            if ((x - HOLE_X_POSITIONS[i])**2 + (y - HOLE_Y_POSITIONS[i])**2 <= HOLE_RADIUS**2) {
                holeStates[i] = (holeStates[i] + 1) % FINGERING_CYCLE;
                draw();
            }
        });
    });

    playButton.addEventListener('click', playXaphoon);

    resetButton.addEventListener('click', () => {
    holeStates = new Array(NUM_FRONT_HOLES).fill(0); // Reset all holes to open (state 0)
    draw(); // Redraw the canvas to show all holes open
});

    saveButton.addEventListener('click', () => {
        canvas.toBlob(b => {
            if (b && navigator.clipboard?.write) {
                navigator.clipboard.write([new ClipboardItem({'image/png': b})]).then(() => alert('Copied!'));
            }
        }, 'image/png');
    });

    draw();
});
