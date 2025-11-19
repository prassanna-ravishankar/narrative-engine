import React from 'react';
import { ShieldAlert, X, Send } from 'lucide-react';

export default function IntelHub({
    show,
    onClose,
    script,
    currentTime,
    duration,
    chatHistory,
    onChatSubmit,
    onJump,
    isChatting,
    chatInput,
    setChatInput
}) {
    return (
        <div className={`absolute top-0 right-0 bottom-0 w-96 bg-black/90 backdrop-blur-xl border-l border-zinc-800 p-6 transform transition-transform duration-300 z-30 ${show ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-800">
                <h2 className="text-lg font-bold flex items-center gap-2 text-indigo-500">
                    <ShieldAlert className="w-5 h-5" /> INTEL HUB
                </h2>
                <button onClick={onClose}><X className="w-5 h-5 text-zinc-500 hover:text-white" /></button>
            </div>

            {/* Intensity */}
            <div className="mb-8">
                <div className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Narrative Intensity</div>
                <div className={`text-2xl font-black uppercase ${script?.intelligence?.intensity === 'HIGH' ? 'text-red-600 animate-pulse' : 'text-emerald-500'}`}>
                    {script?.intelligence?.intensity || "ANALYZING..."}
                </div>
            </div>

            {/* Summary */}
            <div className="mb-8">
                <div className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Briefing</div>
                <p className="text-sm text-zinc-300 leading-relaxed">{script?.intelligence?.summary || "No intelligence data available."}</p>
            </div>

            {/* Topics */}
            <div className="mb-8">
                <div className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Detected Entities</div>
                <div className="flex flex-wrap gap-2">
                    {script?.intelligence?.topics?.map((t, i) => (
                        <span key={i} className="px-2 py-1 bg-zinc-800 text-xs rounded border border-zinc-700 text-zinc-300">{t}</span>
                    ))}
                </div>
            </div>

            {/* ✨ Mission Timeline (Acts) */}
            <div className="mb-8">
                <div className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Mission Timeline</div>
                <div className="space-y-1">
                    {script?.acts?.map((act, i) => {
                        const pct = (currentTime / duration) || 0;
                        const isCurrent = pct >= act.startPercent && (i === script.acts.length - 1 || pct < script.acts[i + 1].startPercent);

                        return (
                            <button
                                key={i}
                                onClick={() => onJump(act.startPercent)}
                                className={`w-full text-left px-3 py-2 rounded text-xs font-mono flex justify-between items-center transition-all ${isCurrent ? 'bg-indigo-900/50 border border-indigo-500/50 text-white' : 'hover:bg-zinc-800 text-zinc-400'}`}
                            >
                                <span className="truncate">{i + 1}. {act.name}</span>
                                <span className="opacity-50">{Math.floor(act.startPercent * 100)}%</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ✨ Sonic Oracle Chat */}
            <div className="flex flex-col h-64 border border-zinc-800 rounded-lg bg-zinc-900/50 overflow-hidden">
                <div className="flex-1 p-3 overflow-y-auto space-y-3 text-xs">
                    {chatHistory.map((msg, i) => (
                        <div key={i} className={`${msg.role === 'user' ? 'text-right text-white' : 'text-indigo-400'}`}>
                            <span className={`inline-block px-2 py-1 rounded ${msg.role === 'user' ? 'bg-zinc-800' : 'bg-indigo-900/20'}`}>
                                {msg.text}
                            </span>
                        </div>
                    ))}
                    {isChatting && <div className="text-zinc-500 italic">Typing...</div>}
                </div>
                <form onSubmit={onChatSubmit} className="p-2 border-t border-zinc-800 flex gap-2">
                    <input
                        value={chatInput}
                        onChange={e => setChatInput(e.target.value)}
                        placeholder="Ask the Archives..."
                        className="flex-1 bg-transparent text-xs focus:outline-none text-white placeholder:text-zinc-600"
                    />
                    <button type="submit" disabled={isChatting}>
                        <Send className="w-4 h-4 text-zinc-400 hover:text-white" />
                    </button>
                </form>
            </div>
        </div>
    );
}
