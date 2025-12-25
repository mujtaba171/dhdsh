
import React, { useState } from 'react';
import { Play, Sparkles, Video, FileText, CheckCircle2, ChevronRight, Loader2, AlertCircle, ExternalLink, Send } from 'lucide-react';
import { generateStoryScript, generateVeoVideo } from './services/geminiService';
import { Script, GenerationStatus } from './types';

// Properly augment the global window object to match existing AIStudio type definitions.
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    // FIX: Removed 'readonly' modifier to ensure compatibility with other declarations of 'aistudio'.
    aistudio: AIStudio;
  }
}

export default function App() {
  const [script, setScript] = useState<Script | null>(null);
  const [status, setStatus] = useState<GenerationStatus>({ status: 'idle' });
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'script' | 'video'>('script');
  
  // Default prompt based on user's incomplete request
  const [userPrompt, setUserPrompt] = useState(
    "A short video about a small puppy that cannot afford to buy a ball, and his wealthy dog friends who laugh at him. The puppy finds a creative way to play (maybe a found object) and earns their respect."
  );

  const handleGenerateScript = async () => {
    if (!userPrompt.trim()) return;
    
    try {
      setStatus({ status: 'scripting', message: 'Gemini is drafting your masterpiece...' });
      const refinedPrompt = `Write a detailed script for a YouTube Short based on this idea: "${userPrompt}". 
      Include 4 clear scenes with visual prompts and optional dialogue. Focus on emotional impact and a satisfying ending.`;
      
      const result = await generateStoryScript(refinedPrompt);
      setScript(result);
      setStatus({ status: 'idle' });
      setActiveTab('script');
      setVideoUrl(null); // Reset video for new script
    } catch (error) {
      setStatus({ status: 'error', message: 'Failed to generate script. Please check your connection.' });
    }
  };

  const handleGenerateVideo = async () => {
    if (!script) return;

    try {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      if (!hasKey) {
        setStatus({ status: 'key-check', message: 'Please select a paid API Key for Veo.' });
        await window.aistudio.openSelectKey();
      }

      setStatus({ status: 'generating', message: 'Initializing Veo AI Video Engine...' });
      
      // Combine scene descriptions for a cohesive visual direction
      const visualPrompt = `Cinematic 3D animation, expressive characters, high-end Pixar style lighting. ${script.scenes.map(s => s.visualPrompt).join(". ")}`;
      
      const resultUrl = await generateVeoVideo(
        visualPrompt, 
        undefined,
        (msg) => setStatus(prev => ({ ...prev, message: msg }))
      );

      setVideoUrl(resultUrl);
      setStatus({ status: 'completed' });
      setActiveTab('video');
    } catch (error: any) {
      if (error.message?.includes("Requested entity was not found")) {
         setStatus({ status: 'error', message: 'Key error. Please re-select your API key.' });
         await window.aistudio.openSelectKey();
      } else {
         setStatus({ status: 'error', message: error.message || 'Video generation failed.' });
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Navigation Header */}
      <header className="border-b border-white/5 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="text-white w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight leading-none">CATTOO <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">PRODUCTIONS</span></h1>
              <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-500 mt-1">AI Cinematography Studio</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handleGenerateVideo}
              disabled={!script || status.status !== 'idle' && status.status !== 'completed' && status.status !== 'error'}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 transition-all rounded-full text-sm font-bold flex items-center gap-2 shadow-xl shadow-indigo-900/40 disabled:opacity-50 disabled:grayscale"
            >
              <Video className="w-4 h-4" /> Render with Veo
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Sidebar: Inputs & Pipeline */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900/50 rounded-3xl border border-white/5 p-6 backdrop-blur-sm shadow-2xl">
            <h2 className="text-xs font-black uppercase tracking-[0.15em] text-indigo-400 mb-6 flex items-center gap-2">
              <FileText className="w-4 h-4" /> Story Concept
            </h2>
            <textarea
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Describe your story idea here..."
              className="w-full h-40 bg-slate-950 border border-white/10 rounded-2xl p-4 text-sm text-slate-200 placeholder:text-slate-600 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none mb-4"
            />
            <button 
              onClick={handleGenerateScript}
              disabled={status.status !== 'idle' && status.status !== 'error'}
              className="w-full py-4 bg-white text-slate-950 hover:bg-slate-200 transition-all rounded-2xl text-sm font-black flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> GENERATE SCRIPT
            </button>
          </div>

          <div className="bg-slate-900/30 rounded-3xl border border-white/5 p-6">
            <h2 className="text-xs font-black uppercase tracking-[0.15em] text-slate-500 mb-6">Workflow Status</h2>
            <div className="space-y-3">
              <Step icon={<FileText />} title="Scripting" active={status.status === 'scripting'} done={!!script} />
              <Step icon={<Video />} title="AI Rendering" active={status.status === 'generating'} done={!!videoUrl} />
              <Step icon={<CheckCircle2 />} title="Final Export" active={status.status === 'completed'} done={status.status === 'completed'} />
            </div>
          </div>

          {status.status !== 'idle' && status.status !== 'completed' && (
            <div className="bg-indigo-600/10 rounded-3xl border border-indigo-500/20 p-6 flex flex-col items-center text-center animate-pulse">
              <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-4" />
              <p className="text-sm font-medium text-indigo-100">{status.message}</p>
            </div>
          )}

          {status.status === 'error' && (
            <div className="bg-red-500/10 rounded-3xl border border-red-500/20 p-6 text-center">
              <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-4" />
              <p className="text-sm font-medium text-red-200 mb-4">{status.message}</p>
              <button onClick={() => setStatus({ status: 'idle' })} className="text-xs font-bold text-red-400 underline uppercase tracking-widest">Retry</button>
            </div>
          )}
        </aside>

        {/* Right Content Area */}
        <section className="lg:col-span-8 space-y-6">
          <div className="flex gap-2 p-1 bg-slate-900/50 border border-white/5 rounded-2xl w-fit">
            <button 
              onClick={() => setActiveTab('script')}
              className={`px-8 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${activeTab === 'script' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
            >
              Storyboard
            </button>
            <button 
              onClick={() => setActiveTab('video')}
              disabled={!videoUrl}
              className={`px-8 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-all ${!videoUrl ? 'opacity-30 cursor-not-allowed' : 'hover:text-slate-300'} ${activeTab === 'video' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500'}`}
            >
              Cinematic Preview
            </button>
          </div>

          <div className="min-h-[650px]">
            {activeTab === 'script' ? (
              <div className="space-y-6">
                {!script ? (
                  <div className="flex flex-col items-center justify-center py-32 text-center opacity-20 select-none">
                    <FileText className="w-24 h-24 mb-6" />
                    <h3 className="text-2xl font-black uppercase tracking-tighter">Drafting Room</h3>
                    <p className="text-sm max-w-xs mx-auto mt-2 font-medium">Describe your vision in the sidebar to start.</p>
                  </div>
                ) : (
                  <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="bg-gradient-to-r from-indigo-600/20 to-purple-600/20 p-10 rounded-[3rem] border border-white/10 shadow-2xl mb-8 relative overflow-hidden group">
                      <div className="relative z-10">
                        <h2 className="text-4xl font-black text-white mb-4 tracking-tighter">{script.title}</h2>
                        <div className="flex items-center gap-3">
                          <span className="px-4 py-1.5 bg-indigo-500 text-white text-[10px] font-black rounded-full uppercase tracking-widest shadow-lg shadow-indigo-500/20">
                            MORAL: {script.moral}
                          </span>
                        </div>
                      </div>
                      <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-110 transition-transform duration-700">
                        <Sparkles className="w-32 h-32" />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {script.scenes.map((scene) => (
                        <div key={scene.id} className="bg-slate-900/40 rounded-[2rem] border border-white/5 p-8 space-y-4 hover:border-indigo-500/30 transition-all group relative overflow-hidden">
                          <div className="flex items-center justify-between relative z-10">
                             <span className="text-[10px] font-black text-indigo-400 bg-indigo-400/10 px-3 py-1 rounded-full uppercase tracking-widest">ACT {scene.id}</span>
                          </div>
                          <p className="text-base text-slate-100 font-medium leading-relaxed relative z-10">{scene.description}</p>
                          <div className="pt-6 border-t border-white/5 relative z-10">
                            <h4 className="text-[10px] uppercase font-black text-slate-500 mb-2 tracking-[0.2em]">Director's Notes</h4>
                            <p className="text-xs text-slate-400 leading-relaxed italic">{scene.visualPrompt}</p>
                          </div>
                          {scene.dialogue && (
                             <div className="pt-2 relative z-10">
                                <h4 className="text-[10px] uppercase font-black text-indigo-400 mb-2 tracking-[0.2em]">Dialogue</h4>
                                <p className="text-sm font-bold text-indigo-100 bg-indigo-500/5 p-3 rounded-xl border border-indigo-500/10 italic">“{scene.dialogue}”</p>
                             </div>
                          )}
                          <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-950 rounded-[3rem] border border-white/10 overflow-hidden shadow-[0_0_50px_-12px_rgba(79,70,229,0.3)] animate-in fade-in zoom-in duration-700">
                {videoUrl ? (
                  <div className="aspect-video bg-black flex flex-col relative group">
                    <video 
                      src={videoUrl} 
                      controls 
                      autoPlay 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-6 left-6 flex gap-2">
                       <span className="px-3 py-1 bg-black/60 backdrop-blur-md border border-white/10 rounded-full text-[10px] font-bold text-white uppercase tracking-widest">Veo 3.1 Render</span>
                       <span className="px-3 py-1 bg-indigo-600/80 backdrop-blur-md border border-white/10 rounded-full text-[10px] font-bold text-white uppercase tracking-widest">720P HD</span>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video bg-slate-900/20 flex flex-col items-center justify-center text-center p-20 border-4 border-dashed border-white/5 rounded-[3rem]">
                    <div className="w-24 h-24 bg-slate-900 rounded-full flex items-center justify-center mb-6 border border-white/10 shadow-inner group overflow-hidden">
                       <Video className="w-10 h-10 text-slate-700 group-hover:scale-125 transition-transform" />
                    </div>
                    <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-600">Production Engine Ready</h3>
                    <p className="text-sm text-slate-500 max-w-sm mt-3 font-medium">Render the current script to see your creation come to life.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer Info */}
      <footer className="border-t border-white/5 bg-slate-900/50 p-6 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Engineered with <span className="text-indigo-400">Google Gemini 3 Pro</span> & <span className="text-purple-400">Veo 3.1</span>
          </p>
          <div className="flex gap-8">
             <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-400 transition-colors flex items-center gap-1">
               Billing Support <ExternalLink className="w-3 h-3" />
             </a>
             <button className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-400 transition-colors">Privacy Policy</button>
             <button className="text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-indigo-400 transition-colors">Documentation</button>
          </div>
        </div>
      </footer>
    </div>
  );
}

interface StepProps {
  // FIX: Changed from ReactNode to ReactElement to satisfy cloneElement requirements.
  icon: React.ReactElement;
  title: string;
  active: boolean;
  done: boolean;
}

function Step({ icon, title, active, done }: StepProps) {
  return (
    <div className={`flex items-center gap-4 p-4 rounded-2xl transition-all ${active ? 'bg-indigo-600/10 border border-indigo-500/30' : 'border border-transparent opacity-60'}`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
        done ? 'bg-green-500/20 text-green-400 border border-green-500/20' : 
        active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/40' : 'bg-slate-800 text-slate-500'
      }`}>
        {/* FIX: Cast icon to satisfy cloneElement prop requirements for Lucide icons */}
        {done ? <CheckCircle2 className="w-5 h-5" /> : React.cloneElement(icon as React.ReactElement<any>, { className: 'w-5 h-5' })}
      </div>
      <div className="flex-1">
        <h4 className={`text-[10px] font-black uppercase tracking-widest ${active ? 'text-indigo-100' : done ? 'text-slate-200' : 'text-slate-500'}`}>
          {title}
        </h4>
        <p className="text-[9px] font-bold text-slate-600 uppercase mt-0.5">{done ? 'Completed' : active ? 'Processing...' : 'Pending'}</p>
      </div>
      {active && <ChevronRight className="w-4 h-4 text-indigo-500 animate-pulse" />}
    </div>
  );
}
