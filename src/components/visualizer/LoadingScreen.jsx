import React from 'react';
import { Mic, Palette } from 'lucide-react';

export default function LoadingScreen({ mode, statusLog }) {
    return (
        <div className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center">
            <div className="w-64 h-64 relative mb-8">
                <div className="absolute inset-0 border-4 border-zinc-800 rounded-full animate-ping opacity-20"></div>
                <div className="absolute inset-4 border-4 border-zinc-800 rounded-full animate-pulse opacity-40"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                    {mode === 'INGESTING' ? <Mic className="w-12 h-12 text-indigo-500 animate-bounce" /> : <Palette className="w-12 h-12 text-purple-500 animate-spin" />}
                </div>
            </div>
            <h2 className="text-2xl font-bold tracking-tighter uppercase mb-2 animate-pulse">{mode === 'INGESTING' ? 'LISTENING...' : 'DREAMING...'}</h2>
            <p className="text-zinc-500 font-mono text-xs">{statusLog}</p>
        </div>
    );
}
