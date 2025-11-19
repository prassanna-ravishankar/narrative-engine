import React from 'react';
import { Activity, Eye } from 'lucide-react';

export default function HUD({ script, currentActIndex }) {
    return (
        <div className="absolute top-0 left-0 w-full p-8 flex justify-between pointer-events-none mix-blend-difference text-white z-10">
            <div>
                <h1 className="text-4xl font-black uppercase leading-none mb-2">{script?.title}</h1>
                <div className="flex gap-4 text-xs tracking-widest uppercase opacity-70 font-mono">
                    <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> {script?.vibe}</span>
                    <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {script?.aesthetic}</span>
                </div>
            </div>
            <div className="text-right">
                <div className="text-5xl font-black opacity-20">{(currentActIndex + 1).toString().padStart(2, '0')}</div>
                <div className="text-sm uppercase tracking-widest">{script?.acts[currentActIndex]?.name}</div>
            </div>
        </div>
    );
}
