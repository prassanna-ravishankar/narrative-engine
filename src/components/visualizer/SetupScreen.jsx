import React from 'react';
import { Eye, Upload, Cpu } from 'lucide-react';

export default function SetupScreen({ audioFile, onFileSelect, onGenerate }) {
    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-zinc-900 p-6">
            <div className="max-w-lg w-full bg-black border border-zinc-800 p-8 rounded-xl shadow-2xl">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-indigo-500/20 shadow-xl">
                        <Eye className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">Narrative Engine</h1>
                    <p className="text-zinc-500 mt-2 text-sm">Upload audio. Gemini will listen, dream, and render.</p>
                </div>
                <div className="space-y-4">
                    <div
                        onClick={() => document.getElementById('audio-upload').click()}
                        className="border-2 border-dashed border-zinc-800 hover:border-indigo-500 hover:bg-indigo-500/5 rounded-xl p-8 text-center cursor-pointer transition-all group"
                    >
                        <Upload className="w-8 h-8 text-zinc-600 group-hover:text-indigo-500 mx-auto mb-3 transition-colors" />
                        <div className="font-mono text-xs uppercase tracking-widest text-zinc-400 group-hover:text-indigo-400">
                            {audioFile ? audioFile.name : "Select Audio File"}
                        </div>
                        <input id="audio-upload" type="file" accept="audio/*" className="hidden" onChange={onFileSelect} />
                    </div>
                    <button onClick={onGenerate} disabled={!audioFile} className="w-full py-4 bg-white text-black font-bold rounded-lg hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2">
                        <Cpu className="w-4 h-4" /> GENERATE EXPERIENCE
                    </button>
                </div>
            </div>
        </div>
    );
}
