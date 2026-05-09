/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PenTool, 
  Eraser, 
  ShieldCheck, 
  ShieldAlert, 
  Fingerprint,
  Activity,
  History,
  AlertCircle,
  HelpCircle
} from 'lucide-react';

const GRID_SIZE = 8;

export default function App() {
  const [grid, setGrid] = useState<number[]>(new Array(GRID_SIZE * GRID_SIZE).fill(0));
  const [prediction, setPrediction] = useState<{ result: string, confidence: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'online' | 'offline' | 'checking'>('checking');
  const [error, setError] = useState<string | null>(null);
  const isDrawing = useRef(false);

  useEffect(() => {
    checkHealth();
  }, []);

  const checkHealth = async () => {
    try {
      const res = await fetch('/health');
      if (res.ok) setBackendStatus('online');
      else setBackendStatus('offline');
    } catch (e) {
      setBackendStatus('offline');
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError(null);
    try {
      const pixels = grid.map(v => v * 16); // Normalize to expected training range
      
      const res = await fetch('/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pixels })
      });

      if (!res.ok) throw new Error('Verification failed. Server might be under training.');
      
      const data = await res.json();
      setPrediction({ result: data.prediction, confidence: data.confidence });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown technical error');
    } finally {
      setLoading(false);
    }
  };

  const clearCanvas = () => {
    setGrid(new Array(GRID_SIZE * GRID_SIZE).fill(0));
    setPrediction(null);
    setError(null);
  };

  const setPixel = (index: number, val: number) => {
    const next = [...grid];
    next[index] = val;
    setGrid(next);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-[#E4E4E7] font-sans selection:bg-[#3B82F6] selection:text-white">
      {/* Abstract Grid Background */}
      <div className="fixed inset-0 pointer-events-none opacity-20" 
           style={{ backgroundImage: 'linear-gradient(#1E293B 1px, transparent 1px), linear-gradient(90deg, #1E293B 1px, transparent 1px)', backgroundSize: '64px 64px' }} />
      
      <div className="max-w-5xl mx-auto px-6 py-12 relative z-10">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-blue-500 font-mono text-xs tracking-widest uppercase">
              <ShieldCheck size={14} />
              <span>Biometric Verification Protocol</span>
            </div>
            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-[#A1A1AA]">
              SignVerify <span className="font-light">AI</span>
            </h1>
            <p className="text-sm text-[#A1A1AA] max-w-md">
              Neural analysis of signature structural integrity. Identify forgeries with high-dimensional feature mapping.
            </p>
          </div>

          <div className="flex items-center gap-6">
            <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter border ${
              backendStatus === 'online' ? 'border-green-500/30 text-green-400 bg-green-500/10' : 'border-red-500/30 text-red-400 bg-red-500/10'
            }`}>
              System Status: {backendStatus}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Input Panel */}
          <section className="lg:col-span-12 xl:col-span-7 bg-[#111113] border border-[#27272A] rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-[#27272A] flex justify-between items-center bg-[#111113]/50">
              <span className="text-[10px] font-mono text-[#71717A] uppercase tracking-widest">Input Interface (8x8 Descriptor)</span>
              <div className="flex gap-2">
                <button onClick={clearCanvas} className="p-2 hover:bg-white/5 rounded-lg text-[#71717A] transition-colors">
                  <Eraser size={18} />
                </button>
              </div>
            </div>

            <div className="p-8 md:p-12">
              <div 
                className="grid grid-cols-8 gap-1.5 aspect-square max-w-[400px] mx-auto bg-[#0A0A0B] p-3 rounded-xl border border-[#27272A] cursor-crosshair touch-none"
                onMouseDown={() => { isDrawing.current = true; }}
                onMouseUp={() => { isDrawing.current = false; }}
                onMouseLeave={() => { isDrawing.current = false; }}
              >
                {grid.map((pixel, i) => (
                  <motion.div
                    key={i}
                    onMouseEnter={() => isDrawing.current && setPixel(i, 1)}
                    onMouseDown={() => setPixel(i, 1)}
                    className={`aspect-square rounded-sm border ${
                      pixel > 0 
                        ? 'bg-blue-500 border-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.3)]' 
                        : 'bg-[#18181B] border-transparent hover:border-[#3F3F46]'
                    } transition-all duration-100`}
                  />
                ))}
              </div>

              <div className="mt-12 flex gap-4 max-w-[400px] mx-auto">
                <button
                  onClick={handleVerify}
                  disabled={loading || backendStatus === 'offline'}
                  className="flex-1 bg-white text-[#0A0A0B] font-bold h-14 rounded-xl flex items-center justify-center gap-3 hover:bg-[#E4E4E7] disabled:opacity-30 transition-all active:scale-[0.98]"
                  id="verify-btn"
                >
                  {loading ? <Activity className="animate-spin" size={20} /> : <Fingerprint size={20} />}
                  Run Integrity Check
                </button>
              </div>
            </div>
          </section>

          {/* Results Panel */}
          <section className="lg:col-span-12 xl:col-span-5 space-y-6">
            <div className="bg-[#111113] border border-[#27272A] rounded-2xl p-8 min-h-[300px] flex flex-col items-center justify-center relative overflow-hidden">
              <AnimatePresence mode="wait">
                {prediction ? (
                  <motion.div 
                    key="res"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full space-y-8"
                  >
                    <div className="flex flex-col items-center gap-4">
                      <div className={`p-6 rounded-full ${prediction.result === 'Genuine' ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                        {prediction.result === 'Genuine' ? <ShieldCheck className="text-green-400" size={64} /> : <ShieldAlert className="text-red-400" size={64} />}
                      </div>
                      <h2 className={`text-4xl font-bold tracking-tighter ${prediction.result === 'Genuine' ? 'text-green-400' : 'text-red-400'}`}>
                        {prediction.result}
                      </h2>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-mono text-[#71717A] uppercase">
                        <span>Analysis Confidence</span>
                        <span>{(prediction.confidence*100).toFixed(2)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#18181B] rounded-full overflow-hidden">
                        <motion.div 
                          className={`h-full ${prediction.result === 'Genuine' ? 'bg-green-500' : 'bg-red-500'}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${prediction.confidence * 100}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                        />
                      </div>
                    </div>

                    <div className="bg-white/5 rounded-xl p-4 flex gap-4 items-center">
                      <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center text-[#71717A]">
                        <Activity size={18} />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] uppercase text-[#71717A] font-mono tracking-wider">Engine Pulse</p>
                        <p className="text-xs font-medium">Structure matches baseline profile</p>
                      </div>
                    </div>
                  </motion.div>
                ) : error ? (
                  <motion.div 
                    key="err"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center space-y-4"
                  >
                    <AlertCircle className="text-red-500 mx-auto" size={48} />
                    <p className="text-sm text-red-500/80 font-medium px-4">{error}</p>
                    <button onClick={checkHealth} className="text-xs text-blue-400 hover:underline">Restart Handshake</button>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center opacity-20"
                  >
                    <PenTool size={64} strokeWidth={1} className="mx-auto mb-6" />
                    <p className="text-xs uppercase tracking-[0.3em] font-light">Input Required</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Technical Metadata */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#111113] border border-[#27272A] p-4 rounded-xl">
                <p className="text-[9px] font-mono text-[#71717A] uppercase mb-1">Classifier</p>
                <p className="text-xs font-bold text-[#E4E4E7]">R-Forest v2</p>
              </div>
              <div className="bg-[#111113] border border-[#27272A] p-4 rounded-xl">
                <p className="text-[9px] font-mono text-[#71717A] uppercase mb-1">Sampling</p>
                <p className="text-xs font-bold text-[#E4E4E7]">64-Dim Vectors</p>
              </div>
            </div>

            <div className="bg-blue-500/5 border border-blue-500/10 p-5 rounded-xl flex gap-3">
              <HelpCircle className="text-blue-500 shrink-0" size={16} />
              <p className="text-[11px] leading-relaxed text-[#A1A1AA]">
                <strong className="text-blue-400">Notice:</strong> This system uses a synthetic diagonal baseline for genuineness. Try drawing a diagonal from top-left to bottom-right for a "Genuine" match.
              </p>
            </div>
          </section>
        </div>

        <footer className="mt-24 pt-12 border-t border-[#27272A]">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 opacity-40 grayscale group hover:grayscale-0 transition-all duration-700">
            <div className="flex items-center gap-3">
              <ShieldCheck size={20} />
              <span className="text-xs font-mono tracking-widest uppercase">Verified System</span>
            </div>
            <div className="flex gap-8 text-[10px] font-mono uppercase tracking-widest">
              <span className="flex items-center gap-2"><History size={12} /> Log: 0x482..2</span>
              <span>Cluster: AIS-NORD-1</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
