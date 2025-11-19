import React, { useEffect, useRef } from 'react';

// --- Helper Functions ---
const lerp = (start, end, t) => start * (1 - t) + end * t;
const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) } : { r: 0, g: 0, b: 0 };
};
const rgbString = (r, g, b) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;

export default function VisualizerCanvas({
    canvasRef,
    analyserRef,
    dataArrayRef,
    animState,
    script,
    currentTimeRef,
    duration
}) {
    const requestRef = useRef(null);

    // --- RENDER ENGINE ---
    const updateState = (bass, treble) => {
        const s = animState.current;
        const now = currentTimeRef.current;

        // Audio Smoothing
        s.smoothedBass = lerp(s.smoothedBass || 0, bass, 0.1);
        s.smoothedTreble = lerp(s.smoothedTreble || 0, treble, 0.1);

        // Time & Scrubbing Logic
        if (Math.abs(now - (s.lastTime || 0)) > 1.0) {
            s.paletteTransition = 1.0;
        }
        s.lastTime = now;

        // Chaos Level Modulation (Base speed + chaos)
        const chaos = s.chaosLevel || 0;
        s.time += 0.005 + (s.smoothedTreble * 0.01) + (chaos * 0.02);

        if (script) {
            let actIdx = 0;
            const pct = (now / duration) || 0;
            script.acts.forEach((act, i) => { if (pct >= act.startPercent) actIdx = i; });

            if (actIdx !== s.currentActIndex) {
                s.currentActIndex = actIdx;
                s.currentPalette = { ...s.targetPalette };
                s.targetPalette = script.acts[actIdx].palette;
                s.paletteTransition = 0;

                // Update Semantic State
                s.evolutionStage = script.acts[actIdx].evolution_stage || 'GENESIS';
                s.environment = script.acts[actIdx].environment || 'VOID';
                s.chaosLevel = script.acts[actIdx].chaos_level || 0;
                s.thoughtStream = script.acts[actIdx].thought_stream || "";
            }
            if (s.paletteTransition < 1) {
                s.paletteTransition += 0.05;
                if (s.paletteTransition > 1) s.paletteTransition = 1;
            }

            // --- Particle System Logic ---
            if (!s.particles) s.particles = [];

            // Spawn
            if (treble > 0.6 && Math.random() < (0.2 + chaos * 0.5)) {
                s.particles.push({
                    x: Math.random() * window.innerWidth,
                    y: window.innerHeight,
                    vx: (Math.random() - 0.5) * 2,
                    vy: -(Math.random() * 5 + 2),
                    life: 1.0,
                    color: Math.random() > 0.5 ? s.currentPalette.accent : s.currentPalette.hero
                });
            }

            // Update
            for (let i = s.particles.length - 1; i >= 0; i--) {
                const p = s.particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.life -= 0.01 + (chaos * 0.01);
                if (p.life <= 0) s.particles.splice(i, 1);
            }
        }
    };

    const getBlendedColors = () => {
        const s = animState.current;
        const blend = (c1, c2) => {
            if (!c1 || !c2) return '#000000';
            const rgb1 = hexToRgb(c1); const rgb2 = hexToRgb(c2);
            const t = s.paletteTransition;
            return rgbString(lerp(rgb1.r, rgb2.r, t), lerp(rgb1.g, rgb2.g, t), lerp(rgb1.b, rgb2.b, t));
        };
        const p1 = s.currentPalette; const p2 = s.targetPalette;
        return {
            sky: blend(p1.sky, p2.sky), ground: blend(p1.ground, p2.ground),
            sun: blend(p1.sun, p2.sun), hero: blend(p1.hero, p2.hero),
            accent: blend(p1.accent, p2.accent), mountains: blend(p1.mountains, p2.mountains)
        };
    };

    const drawAtmosphere = (ctx, width, height, colors, bass) => {
        const s = animState.current;
        const env = s.environment || 'VOID';
        const chaos = s.chaosLevel || 0;

        // Base Sky
        const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
        skyGrad.addColorStop(0, colors.sky);
        skyGrad.addColorStop(1, colors.ground);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        // Environment Specifics
        if (env === 'STORM') {
            // Lightning / Inversion
            if (Math.random() < (0.01 + chaos * 0.05) && bass > 0.6) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, width, height);
            }
            // Heavy Fog
            const fog = ctx.createLinearGradient(0, 0, 0, height);
            fog.addColorStop(0, 'transparent');
            fog.addColorStop(0.8, colors.accent);
            ctx.globalAlpha = 0.2 + (bass * 0.3);
            ctx.fillStyle = fog;
            ctx.fillRect(0, 0, width, height);
            ctx.globalAlpha = 1.0;
        } else if (env === 'DIGITAL_ARCHITECT') {
            // Grid Lines
            ctx.strokeStyle = colors.accent;
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.1;
            const gridSize = 50;
            const offset = (s.time * 50) % gridSize;

            ctx.beginPath();
            for (let x = 0; x < width; x += gridSize) { ctx.moveTo(x, 0); ctx.lineTo(x, height); }
            for (let y = 0; y < height; y += gridSize) { ctx.moveTo(0, y + offset); ctx.lineTo(width, y + offset); }
            ctx.stroke();
            ctx.globalAlpha = 1.0;
        }
    };

    const drawTerrain = (ctx, width, height, colors, bass, time) => {
        const s = animState.current;
        const env = s.environment || 'VOID';

        if (env === 'VOID') return; // No terrain in Void

        ctx.fillStyle = colors.mountains;
        const layers = env === 'DIGITAL_ARCHITECT' ? 1 : 3;

        for (let l = 0; l < layers; l++) {
            ctx.beginPath();
            const yBase = height * (0.6 + (l * 0.15));
            ctx.moveTo(0, height);
            ctx.lineTo(0, yBase);

            const amplitude = env === 'DIGITAL_ARCHITECT' ? 10 : 30 + (l * 20) + (bass * 50);
            const frequency = env === 'DIGITAL_ARCHITECT' ? 50 : 200 + (l * 100);
            const speed = (l + 1) * 0.5;

            for (let x = 0; x <= width; x += 20) {
                let y = yBase;
                if (env === 'DIGITAL_ARCHITECT') {
                    // Square waves
                    y = yBase - (Math.sin((x / frequency) + (time * speed)) > 0 ? amplitude : -amplitude);
                } else {
                    // Organic sine waves
                    y = yBase - Math.sin((x / frequency) + (time * speed)) * amplitude
                        - Math.sin((x / (frequency * 0.5)) - (time * speed * 0.5)) * (amplitude * 0.5);
                }
                ctx.lineTo(x, y);
            }
            ctx.lineTo(width, height);
            ctx.closePath();
            ctx.globalAlpha = 0.3 + (l * 0.2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    };

    const drawShapeShiftingCore = (ctx, width, height, colors, bass, treble) => {
        const s = animState.current;
        const stage = s.evolutionStage || 'GENESIS';
        const chaos = s.chaosLevel || 0;

        const cx = width * 0.5;
        const cy = height * 0.5;
        const baseSize = height * 0.15;
        const pulse = baseSize + (bass * 40);

        // Bloom
        const glow = ctx.createRadialGradient(cx, cy, pulse * 0.5, cx, cy, pulse * 3);
        glow.addColorStop(0, colors.hero);
        glow.addColorStop(0.5, 'transparent');
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.4 + (bass * 0.2);
        ctx.beginPath(); ctx.arc(cx, cy, pulse * 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1.0;

        // Secondary Halo (Aura)
        ctx.beginPath();
        ctx.arc(cx, cy, pulse * 4 + (Math.sin(s.time * 2) * 20), 0, Math.PI * 2);
        ctx.strokeStyle = colors.hero;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.2 + (bass * 0.3);
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        ctx.fillStyle = colors.sun;
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 3;

        ctx.save();
        ctx.translate(cx, cy);

        // Chaos Shake
        if (chaos > 0) {
            ctx.translate((Math.random() - 0.5) * chaos * 20, (Math.random() - 0.5) * chaos * 20);
        }

        ctx.rotate(s.time * 0.2);
        ctx.beginPath();

        // EVOLUTION LOGIC
        if (stage === 'GENESIS') {
            // Simple Seed
            ctx.arc(0, 0, pulse * 0.5, 0, Math.PI * 2);
        }
        else if (stage === 'GROWTH') {
            // Flower / Mandala
            const petals = 6;
            for (let i = 0; i < Math.PI * 2; i += 0.1) {
                const r = pulse + Math.sin(i * petals) * 20;
                ctx.lineTo(Math.cos(i) * r, Math.sin(i) * r);
            }
        }
        else if (stage === 'CONFLICT' || stage === 'CHAOS') {
            // Spikes / Fracture
            const spikes = 12 + (chaos * 20);
            for (let i = 0; i < spikes * 2; i++) {
                const angle = (Math.PI * 2 * i) / (spikes * 2);
                const r = (i % 2 === 0) ? pulse : pulse * (0.4 + (treble * 0.8));
                ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
            }
        }
        else if (stage === 'RESOLUTION') {
            // Perfect Ring
            ctx.arc(0, 0, pulse, 0, Math.PI * 2);
            ctx.moveTo(pulse * 1.2, 0);
            ctx.arc(0, 0, pulse * 1.2, 0, Math.PI * 2);
        }
        else {
            // Fallback
            ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        }

        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    };

    const drawThoughts = (ctx, width, height, colors) => {
        const s = animState.current;
        if (!s.thoughtStream) return;

        ctx.font = "12px monospace";
        ctx.fillStyle = colors.accent;
        ctx.textAlign = "center";
        ctx.globalAlpha = 0.7;
        ctx.fillText(s.thoughtStream.toUpperCase(), width / 2, height * 0.85);
        ctx.globalAlpha = 1.0;
    };

    const drawParticles = (ctx, width, height) => {
        const s = animState.current;
        if (!s.particles) return;

        s.particles.forEach(p => {
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1.0;
    };

    const renderFrame = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;

        // Clear canvas
        ctx.clearRect(0, 0, width, height);

        // Audio analysis
        if (analyserRef.current && dataArrayRef.current) {
            analyserRef.current.getByteFrequencyData(dataArrayRef.current);
            const dataArray = dataArrayRef.current;
            const bass = (dataArray[2] + dataArray[3] + dataArray[4]) / (3 * 255); // Frequencies 20-80Hz
            const treble = (dataArray[30] + dataArray[31] + dataArray[32]) / (3 * 255); // Frequencies 5kHz-10kHz

            updateState(bass, treble);

            const colors = getBlendedColors();
            const s = animState.current;

            const smoothBass = s.smoothBass || bass;
            const smoothTreble = s.smoothTreble || treble;

            drawAtmosphere(ctx, width, height, colors, smoothBass);
            drawTerrain(ctx, width, height, colors, smoothBass, s.time);
            drawShapeShiftingCore(ctx, width, height, colors, smoothBass, smoothTreble);
            drawParticles(ctx, width, height);
            drawThoughts(ctx, width, height, colors);
        } else {
            // Fallback
            updateState(0, 0);
            const colors = getBlendedColors();
            drawAtmosphere(ctx, width, height, colors, 0);
            drawTerrain(ctx, width, height, colors, 0, animState.current.time);
            drawShapeShiftingCore(ctx, width, height, colors, 0, 0);
            drawParticles(ctx, width, height);
            drawThoughts(ctx, width, height, colors);
        }

        requestRef.current = requestAnimationFrame(renderFrame);
    };

    useEffect(() => {
        requestRef.current = requestAnimationFrame(renderFrame);
        return () => cancelAnimationFrame(requestRef.current);
    }, []);

    return <canvas ref={canvasRef} className="block w-full h-full" />;
}
