import React, { useState, useRef, useEffect } from 'react';
import { analyzeAudioNarrative, remixVisuals, chatWithArchive } from '../../services/gemini';
import SetupScreen from './SetupScreen';
import LoadingScreen from './LoadingScreen';
import VisualizerCanvas from './VisualizerCanvas';
import HUD from './HUD';
import IntelHub from './IntelHub';
import Controls from './Controls';

// --- Constants ---
const FFT_SIZE = 256;

// --- Fallback Script ---
const FALLBACK_SCRIPT = {
    title: "Signal Lost",
    vibe: "Static Void",
    aesthetic: "cyber_noir",
    acts: [
        { name: "Interference", startPercent: 0, palette: { sky: '#1a1a1a', ground: '#000', sun: '#ff0000', hero: '#fff', accent: '#f00', mountains: '#333' } },
    ],
    intelligence: {
        summary: "Unable to analyze audio stream. Defaulting to standard visual protocol.",
        intensity: "UNKNOWN",
        topics: ["Connection Error", "Offline Mode"]
    }
};

export default function NarrativeVisualizer() {
    // --- State ---
    const [mode, setMode] = useState('SETUP'); // SETUP, INGESTING, DREAMING, PLAYING
    const [audioSrc, setAudioSrc] = useState(null);
    const [audioFile, setAudioFile] = useState(null);
    const [script, setScript] = useState(null);
    const [statusLog, setStatusLog] = useState("");
    const [showInsightDeck, setShowInsightDeck] = useState(false);

    // Chat State
    const [chatInput, setChatInput] = useState("");
    const [chatHistory, setChatHistory] = useState([{ role: 'ai', text: 'Narrative Engine online. Ask me about this story.' }]);
    const [isChatting, setIsChatting] = useState(false);

    // Remix State
    const [isRemixing, setIsRemixing] = useState(false);

    // Audio State
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);

    // Refs
    const audioRef = useRef(null);
    const canvasRef = useRef(null);
    const analyserRef = useRef(null);
    const dataArrayRef = useRef(null);
    const audioContextRef = useRef(null);
    const sourceRef = useRef(null);
    const currentTimeRef = useRef(0);

    const animState = useRef({
        time: 0,
        lastTime: 0,
        currentActIndex: -1,
        currentPalette: { sky: '#000', ground: '#000', sun: '#000', hero: '#fff', accent: '#fff', mountains: '#333' },
        targetPalette: { sky: '#000', ground: '#000', sun: '#000', hero: '#fff', accent: '#fff', mountains: '#333' },
        paletteTransition: 1,
        smoothedBass: 0,
        smoothedTreble: 0,
        evolutionStage: 'GENESIS',
        environment: 'VOID',
        chaosLevel: 0,
        thoughtStream: "",
        particles: []
    });

    // --- Audio Engine ---
    const initAudioContext = () => {
        if (!audioContextRef.current) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioContextRef.current = new AudioContext();
            analyserRef.current = audioContextRef.current.createAnalyser();
            analyserRef.current.fftSize = FFT_SIZE;
            dataArrayRef.current = new Uint8Array(analyserRef.current.frequencyBinCount);

            if (audioRef.current) {
                sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
                sourceRef.current.connect(analyserRef.current);
                analyserRef.current.connect(audioContextRef.current.destination);
            }
        }
        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }
    };

    useEffect(() => {
        if (mode === 'PLAYING') {
            initAudioContext();
        }
    }, [mode]);

    // --- Handlers ---
    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setAudioFile(file);
            setAudioSrc(URL.createObjectURL(file));
        }
    };

    const handleGenerate = async () => {
        if (!audioFile) return;

        // Initialize Audio Context immediately on user gesture
        initAudioContext();

        setMode('INGESTING');
        setStatusLog("Uploading audio to Gemini...");

        try {
            // 1. Upload & Analyze
            const analysis = await analyzeAudioNarrative(audioFile);
            setStatusLog("Dreaming up visuals...");

            // 2. Set Script & Mode
            setScript(analysis);
            setMode('PLAYING');

            // 3. Start Audio
            if (audioRef.current) {
                audioRef.current.play();
                setIsPlaying(true);
            }
        } catch (err) {
            console.error(err);
            setStatusLog("Error: " + err.message);
            // Fallback
            setScript(FALLBACK_SCRIPT);
            setMode('PLAYING');
            if (audioRef.current) {
                audioRef.current.play();
                setIsPlaying(true);
            }
        }
    };

    const handleChatSubmit = async (e) => {
        e.preventDefault();
        if (!chatInput.trim() || isChatting) return;

        const userMsg = chatInput;
        setChatInput("");
        setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
        setIsChatting(true);

        try {
            const response = await chatWithArchive(userMsg, script);
            setChatHistory(prev => [...prev, { role: 'ai', text: response }]);
        } catch (err) {
            setChatHistory(prev => [...prev, { role: 'ai', text: "The archives are silent." }]);
        } finally {
            setIsChatting(false);
        }
    };

    const handleRemix = async () => {
        if (isRemixing || !script) return;
        setIsRemixing(true);
        try {
            const newPalette = await remixVisuals(script);
            // Update current act's palette
            const s = animState.current;
            if (script.acts[s.currentActIndex]) {
                script.acts[s.currentActIndex].palette = newPalette;
                s.targetPalette = newPalette;
                s.paletteTransition = 0;
            }
        } catch (err) {
            console.error("Remix failed", err);
        } finally {
            setIsRemixing(false);
        }
    };

    const handlePlayPause = () => {
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
    };

    const handleScrub = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (audioRef.current) {
            const newTime = ((e.clientX - r.left) / r.width) * duration;
            audioRef.current.currentTime = newTime;
            animState.current.paletteTransition = 1.0;
            animState.current.lastTime = newTime;
        }
    };

    const handleJump = (startPercent) => {
        if (audioRef.current) {
            const time = startPercent * duration;
            audioRef.current.currentTime = time;
            currentTimeRef.current = time;
            setCurrentTime(time);
            animState.current.paletteTransition = 1.0;
            animState.current.lastTime = time;
        }
    };

    useEffect(() => {
        const a = audioRef.current; if (!a) return;
        const u = () => {
            setCurrentTime(a.currentTime);
            currentTimeRef.current = a.currentTime; // Sync Ref
        };
        const l = () => setDuration(a.duration);
        const e = () => setIsPlaying(false);
        const p = () => setIsPlaying(true);
        const pa = () => setIsPlaying(false);

        a.addEventListener('timeupdate', u);
        a.addEventListener('loadedmetadata', l);
        a.addEventListener('ended', e);
        a.addEventListener('play', p);
        a.addEventListener('pause', pa);

        return () => {
            a.removeEventListener('timeupdate', u);
            a.removeEventListener('loadedmetadata', l);
            a.removeEventListener('ended', e);
            a.removeEventListener('play', p);
            a.removeEventListener('pause', pa);
        }
    }, [audioSrc]); // Re-bind when audioSrc changes

    return (
        <div className="flex flex-col h-screen w-full bg-black text-white font-sans overflow-hidden select-none">

            {mode === 'SETUP' && (
                <SetupScreen
                    audioFile={audioFile}
                    onFileSelect={handleFileSelect}
                    onGenerate={handleGenerate}
                />
            )}

            {(mode === 'INGESTING' || mode === 'DREAMING') && (
                <LoadingScreen mode={mode} statusLog={statusLog} />
            )}

            <div className={`flex-1 relative w-full h-full transition-opacity duration-1000 ${mode === 'PLAYING' ? 'opacity-100' : 'opacity-0'}`}>
                <VisualizerCanvas
                    canvasRef={canvasRef}
                    analyserRef={analyserRef}
                    dataArrayRef={dataArrayRef}
                    animState={animState}
                    script={script}
                    currentTimeRef={currentTimeRef}
                    duration={duration}
                />

                <HUD
                    script={script}
                    currentActIndex={animState.current.currentActIndex}
                />

                <IntelHub
                    show={showInsightDeck}
                    onClose={() => setShowInsightDeck(false)}
                    script={script}
                    currentTime={currentTime}
                    duration={duration}
                    chatHistory={chatHistory}
                    onChatSubmit={handleChatSubmit}
                    onJump={handleJump}
                    isChatting={isChatting}
                    chatInput={chatInput}
                    setChatInput={setChatInput}
                />
            </div>

            <Controls
                isPlaying={isPlaying}
                onPlayPause={handlePlayPause}
                currentTime={currentTime}
                duration={duration}
                script={script}
                onScrub={handleScrub}
                mode={mode}
                onRemix={handleRemix}
                isRemixing={isRemixing}
                onToggleIntel={() => setShowInsightDeck(prev => !prev)}
                showInsightDeck={showInsightDeck}
                audioRef={audioRef}
                audioSrc={audioSrc}
            />
        </div>
    );
}
