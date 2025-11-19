import React from 'react';
import { Play, Pause, Sparkles, MessageSquare } from 'lucide-react';

export default function Controls({
    isPlaying,
    onPlayPause,
    currentTime,
    duration,
    script,
    onScrub,
    mode,
    onRemix,
    isRemixing,
    onToggleIntel,
    showInsightDeck,
    audioRef,
    audioSrc
}) {
    const formatTime = (t) => { const m = Math.floor(t / 60); const s = Math.floor(t % 60); return `${m}:${s < 10 ? '0' + s : s}`; };

    return (
        <div className="h-20 bg-zinc-900/50 backdrop-blur border-t border-white/10 flex items-center px-8 gap-6 relative z-20">
            <audio ref={audioRef} src={audioSrc} crossOrigin="anonymous" />

            <button onClick={onPlayPause} className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform">
                {isPlaying ? <Pause className="fill-current w-5 h-5" /> : <Play className="fill-current w-5 h-5 ml-1" />}
            </button>

            {/* ✨ NEW BUTTONS: Remix & Insight */}
            {mode === 'PLAYING' && (
                <>
                    <button
                        onClick={onRemix}
                        disabled={isRemixing}
                        className="flex flex-col items-center gap-1 text-[10px] uppercase tracking-widest text-zinc-400 hover:text-white transition-colors"
                        title="Ask Gemini to Hallucinate a New Style"
                    >
                        <Sparkles className={`w-5 h-5 ${isRemixing ? 'animate-spin text-purple-500' : ''}`} />
                        Remix
                    </button>

                    <button
                        onClick={onToggleIntel}
                        className={`flex flex-col items-center gap-1 text-[10px] uppercase tracking-widest hover:text-white transition-colors ${showInsightDeck ? 'text-indigo-500' : 'text-zinc-400'}`}
                        title="View AI Analysis"
                    >
                        <MessageSquare className="w-5 h-5" />
                        Intel
                    </button>
                </>
            )}

            <div className="flex-1 h-12 flex items-center group cursor-pointer"
                onClick={onScrub}>
                <div className="w-full h-1 bg-white/20 relative overflow-hidden rounded-full">
                    <div className="h-full bg-white absolute left-0 top-0" style={{ width: `${(currentTime / duration) * 100}%` }} />
                    {script && script.acts.map((act, i) => (
                        <div key={i} className="absolute top-0 h-full w-0.5 bg-indigo-500 z-10" style={{ left: `${act.startPercent * 100}%` }} />
                    ))}
                </div>
            </div>

            <div className="text-xs font-mono text-zinc-400 w-20 text-right">
                {formatTime(currentTime)}
            </div>
        </div>
    );
}
