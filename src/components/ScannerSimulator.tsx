/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Camera, Scan, Sparkles, CheckCircle2, RefreshCw, AlertCircle } from 'lucide-react';
import { Teacher } from '../types';

interface ScannerSimulatorProps {
  teachers: Teacher[];
  onScanSuccess: (teacherId: string) => void;
  onClose: () => void;
}

export default function ScannerSimulator({ teachers, onScanSuccess, onClose }: ScannerSimulatorProps) {
  const [useRealCamera, setUseRealCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(true);
  const [laserPosition, setLaserPosition] = useState(0);
  const [selectedSimTeacher, setSelectedSimTeacher] = useState<string>('');
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Laser animation helper
  useEffect(() => {
    let interval: any;
    if (scanning) {
      interval = setInterval(() => {
        setLaserPosition((prev) => (prev >= 90 ? 5 : prev + 3));
      }, 50);
    }
    return () => clearInterval(interval);
  }, [scanning]);

  // Video stream initialization
  useEffect(() => {
    if (useRealCamera) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        .then((stream) => {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setCameraError(null);
        })
        .catch((err) => {
          console.error("Camera access failed", err);
          setCameraError("Camera permission denied or unavailable. Let's use the High-Fidelity Badge Scanner simulator instead.");
          setUseRealCamera(false);
        });
    } else {
      stopCamera();
    }

    return () => stopCamera();
  }, [useRealCamera]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleSimulateScan = (teacherId: string) => {
    if (!scanning) return;
    setScanning(false);
    
    const teacher = teachers.find(t => t.teacher_id === teacherId);
    if (!teacher) return;

    // Simulate beep audio using simple Web Audio API synthesis
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(1046.5, audioCtx.currentTime); // C6 note (classic scanner beep)
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.12);
    } catch (e) {
      console.log('Audio Context suppressed or unavailable');
    }

    setScanFeedback(`ID Badge Detected: ${teacher.teacher_name} (${teacher.teacher_id})`);
    
    setTimeout(() => {
      onScanSuccess(teacherId);
      setScanning(true);
      setScanFeedback(null);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm" id="scanner-modal">
      <div className="bg-slate-900 border border-slate-700 text-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
          <div className="flex items-center space-x-2">
            <Scan className="h-5 w-5 text-indigo-400 animate-pulse" />
            <h3 className="font-semibold text-sm tracking-wide text-zinc-100 font-sans">
              DEVICE SCAN TERMINAL
            </h3>
          </div>
          <button
            onClick={() => { stopCamera(); onClose(); }}
            className="text-slate-400 hover:text-white transition-colors text-xs font-mono bg-slate-850 px-2 py-1 rounded"
          >
            [Close]
          </button>
        </div>

        {/* Viewfinder Sandbox */}
        <div className="relative bg-black h-64 flex items-center justify-center overflow-hidden">
          {useRealCamera ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-x-0 bottom-0 top-0 bg-gradient-to-b from-slate-950 to-slate-900 flex flex-col items-center justify-center p-4" id="simulated-viewfinder">
              <Camera className="h-10 w-10 text-slate-600 mb-2" />
              <p className="text-xs text-slate-400 font-mono text-center max-w-xs">
                Scanning Active: Aim at school barcode ID cards or tap a badge below to simulate camera recognition.
              </p>
            </div>
          )}

          {/* Laser guideline */}
          {scanning && (
            <div
              className="absolute left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_10px_#ef4444]"
              style={{ top: `${laserPosition}%`, transition: 'top 0.05s linear' }}
            />
          )}

          {/* Crosshair Bracket Corners */}
          <div className="absolute w-60 h-40 border-2 border-dashed border-indigo-400/40 rounded-xl flex items-center justify-center">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-indigo-400" />
            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-indigo-400" />
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-indigo-400" />
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-indigo-400" />
            
            {scanFeedback ? (
              <div className="bg-emerald-950/90 border border-emerald-500 rounded-lg p-3 text-center space-y-1.5 max-w-[85%] shadow-lg animate-bounce" id="detector-feedback">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 mx-auto" />
                <p className="text-[11px] font-mono font-medium text-emerald-300">{scanFeedback}</p>
              </div>
            ) : (
              <div className="text-center font-mono text-[9px] text-zinc-400 tracking-wider">
                PLACE TEACHER BARCODE HERE
              </div>
            )}
          </div>
        </div>

        {/* Info panel */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 bg-slate-950/40 font-mono">
          
          {/* Hardware Camera Switcher */}
          <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800">
            <div className="space-y-0.5">
              <span className="text-xs font-semibold text-indigo-400">CAMERA ACCESS</span>
              <p className="text-[9px] text-slate-400">Toggle live device physical camera</p>
            </div>
            <button
              onClick={() => {
                setUseRealCamera(!useRealCamera);
                setCameraError(null);
              }}
              className={`text-[10px] px-3 py-1 rounded-md font-bold transition ${
                useRealCamera 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-slate-800 text-indigo-300 hover:bg-slate-700'
              }`}
            >
              {useRealCamera ? 'RUNNING' : 'ACTIVATE'}
            </button>
          </div>

          {cameraError && (
            <div className="flex items-start space-x-2 bg-amber-950/20 border border-amber-900/60 p-2.5 rounded text-[10px] text-amber-300" id="camera-error-shield">
              <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Quick Simulate Buttons (Teacher Badge list) */}
          <div className="space-y-2">
            <span className="text-xs text-indigo-400 font-bold tracking-wider">
              TAP OR CLICK DIRECTLY TO SIMULATE BARCODE SCAN
            </span>
            
            <div className="grid grid-cols-2 gap-2" id="simulated-badges">
              {teachers.map((t) => (
                <button
                  key={t.teacher_id}
                  disabled={!scanning}
                  onClick={() => handleSimulateScan(t.teacher_id)}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 p-2.5 rounded-xl text-left hover:bg-slate-850 transition flex flex-col justify-between items-stretch dark:disabled:opacity-50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200 uppercase truncate">
                      {t.teacher_name}
                    </span>
                    <span className="text-[9px] font-mono text-zinc-500 font-semibold">
                      {t.teacher_id}
                    </span>
                  </div>
                  
                  {/* Decorative Mini Barcode Representation */}
                  <div className="mt-2 flex space-x-0.5 h-4 items-stretch opacity-60">
                    <div className="w-1.5 bg-zinc-300" />
                    <div className="w-0.5 bg-zinc-600" />
                    <div className="w-1 bg-zinc-300" />
                    <div className="w-2 bg-zinc-300" />
                    <div className="w-0.5 bg-zinc-600" />
                    <div className="w-1 bg-zinc-300" />
                    <div className="w-1 bg-zinc-300" />
                    <div className="w-0.5 bg-zinc-600" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 text-[10px] text-slate-500 text-center font-mono bg-slate-950">
          Teacher Attendance Identification System • Barcode V3.5-L
        </div>

      </div>
    </div>
  );
}
