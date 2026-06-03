/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { Trash2, Upload, Paintbrush, RotateCcw } from 'lucide-react';

interface SignaturePadProps {
  onCapture: (signatureDataUrl: string) => void;
  onClear: () => void;
}

export default function SignaturePad({ onCapture, onClear }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const [hasContent, setHasContent] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  // High-density scaling for displays
  useEffect(() => {
    if (mode === 'draw') {
      const initCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear previous state
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#1e293b'; // Slate 200/800 balance
        ctx.lineWidth = 2.5;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setHasContent(false);
      };
      // Delay initialization slightly to let DOM mount and container settle
      setTimeout(initCanvas, 50);
    }
  }, [mode]);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      if (e.touches.length === 0) return { x: 0, y: 0 };
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    // Account for canvas scaling
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
    setHasContent(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const coords = getCoordinates(e);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();

    // Debounced or direct callback to save state
    const dataUrl = canvas.toDataURL('image/png');
    onCapture(dataUrl);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasContent(false);
    onClear();
  };

  // Scanned Signature Uploader
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setUploadedFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result && typeof event.target.result === 'string') {
        onCapture(event.target.result);
        setHasContent(true);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col space-y-4" id="signature-pad-container">
      {/* Tab Selectors */}
      <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg self-center" id="signature-modes">
        <button
          type="button"
          id="btn-mode-draw"
          onClick={() => { setMode('draw'); clearCanvas(); }}
          className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            mode === 'draw'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Paintbrush className="h-3.5 w-3.5" />
          <span>Draw Signature</span>
        </button>
        <button
          type="button"
          id="btn-mode-upload"
          onClick={() => { setMode('upload'); clearCanvas(); setUploadedFileName(null); }}
          className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
            mode === 'upload'
              ? 'bg-white text-slate-800 shadow-sm'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Image</span>
        </button>
      </div>

      {mode === 'draw' ? (
        <div className="flex flex-col" id="signature-canvas-wrapper">
          <div className="relative border-2 border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg overflow-hidden h-44">
            <canvas
              ref={canvasRef}
              width={500}
              height={176}
              id="signature-canvas"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="w-full h-full cursor-crosshair touch-none"
            />
            
            {!hasContent && (
              <div 
                className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 space-y-1"
                id="signature-placeholder"
              >
                <p className="text-xs font-medium">Draw your digital signature inside this box</p>
                <div className="w-1/2 border-b border-dashed border-slate-300 mt-6" />
                <p className="text-[10px] text-slate-400">Sign above the line</p>
              </div>
            )}
          </div>

          <div className="flex justify-between items-center mt-2" id="canvas-actions">
            <p className="text-[11px] text-slate-500 italic">
              *Touch screens and pen styluses are supported.
            </p>
            <button
              type="button"
              id="btn-clear-canvas"
              onClick={clearCanvas}
              disabled={!hasContent}
              className={`flex items-center space-x-1 px-2.5 py-1 text-xs font-medium rounded border transition ${
                hasContent
                  ? 'border-rose-100 hover:bg-rose-50 text-rose-600 cursor-pointer'
                  : 'border-slate-100 text-slate-300 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col" id="signature-upload-wrapper">
          <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-lg p-6 text-center flex flex-col items-center justify-center min-h-[176px]">
            <Upload className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {uploadedFileName ? 'New signature uploaded!' : 'Upload physical signature photo'}
            </p>
            <p className="text-[10px] text-slate-400 mb-3">
              Supports JPEG, PNG or SVG scanned images
            </p>
            
            <label className="cursor-pointer bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium px-4 py-2 rounded-md transition-colors shadow-sm">
              <span>Choose Picture</span>
              <input
                type="file"
                id="signature-file-input"
                className="hidden"
                accept="image/*"
                onChange={handleImageUpload}
              />
            </label>

            {uploadedFileName && (
              <span className="text-xs font-mono text-emerald-600 mt-3 flex items-center space-x-1">
                <span>✓</span>
                <span className="truncate max-w-[200px]">{uploadedFileName}</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
