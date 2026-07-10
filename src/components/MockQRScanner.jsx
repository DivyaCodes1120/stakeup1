import React, { useState } from 'react';
import { X, QrCode, Sparkles } from 'lucide-react';

export default function MockQRScanner({ quest, onClose, onScanSuccess }) {
  const [scanning, setScanning] = useState(false);

  const handleSimulateScan = () => {
    setScanning(true);
    setTimeout(() => {
      onScanSuccess(quest.id, "MOCK_QR_CODE_EVENT_ATTENDANCE_SUCCESS_2026");
      setScanning(false);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cyber-bg/90 backdrop-blur-md scanlines">
      {/* Scanner Panel */}
      <div className="tactile-panel border-cyber-mint rounded-xl max-w-md w-full bg-cyber-panel p-6 shadow-[0_0_30px_rgba(0,255,102,0.15)] relative overflow-hidden">
        <div className="absolute inset-0 grid-mesh opacity-10 pointer-events-none" />

        {/* LED Corner Decors */}
        <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-cyber-mint animate-pulse" />
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyber-border" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-cyber-border/40 pb-4 mb-5">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-cyber-mint animate-pulse" />
            <h3 className="text-sm font-tech text-cyber-mint tracking-wider uppercase">
              QR_SCANNER_MODULE_07
            </h3>
          </div>
          <button 
            onClick={onClose}
            className="text-cyber-text-dim hover:text-cyber-text-bright border border-cyber-border/40 hover:border-cyber-border rounded p-1 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Simulation Camera Screen */}
        <div className="relative aspect-square rounded-lg border-2 border-dashed border-cyber-mint/40 bg-cyber-bg overflow-hidden flex flex-col items-center justify-center p-4">
          
          {/* Moving Scanline */}
          <div className="absolute left-0 right-0 h-1 bg-cyber-mint/80 shadow-[0_0_10px_#00FF66] animate-[scanline-move_2.5s_linear_infinite]" />
          
          {/* Target Box corners */}
          <div className="absolute top-8 left-8 w-6 h-6 border-t-2 border-l-2 border-cyber-mint" />
          <div className="absolute top-8 right-8 w-6 h-6 border-t-2 border-r-2 border-cyber-mint" />
          <div className="absolute bottom-8 left-8 w-6 h-6 border-b-2 border-l-2 border-cyber-mint" />
          <div className="absolute bottom-8 right-8 w-6 h-6 border-b-2 border-r-2 border-cyber-mint" />

          {/* Camera content */}
          {scanning ? (
            <div className="text-center space-y-3 z-10">
              <div className="w-10 h-10 border-4 border-t-transparent border-cyber-mint rounded-full animate-spin mx-auto" />
              <p className="font-tech text-xs text-cyber-mint uppercase tracking-wider animate-pulse">
                DECRYPTING QR DATA CORE...
              </p>
            </div>
          ) : (
            <div className="text-center space-y-4 z-10">
              <QrCode className="w-16 h-16 text-cyber-mint/30 mx-auto animate-pulse" />
              <div className="space-y-1 text-center">
                <p className="text-xs font-bold text-cyber-text-bright tracking-tight">CAMERA STAGE ACTIVE</p>
                <p className="text-[10px] font-tech text-cyber-text-dim uppercase max-w-[200px] mx-auto mt-1">
                  Align workshop attendee QR code in boundaries
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="mt-6 flex flex-col gap-2">
          <button
            onClick={handleSimulateScan}
            disabled={scanning}
            className="w-full py-3 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-[0_0_15px_rgba(0,255,102,0.1)] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            Capture QR Code
          </button>
          
          <button 
            onClick={onClose}
            disabled={scanning}
            className="w-full py-2.5 border border-cyber-border rounded font-tech text-xs uppercase tracking-wider text-cyber-text-dim hover:text-cyber-text-bright hover:border-cyber-border transition-colors cursor-pointer"
          >
            Cancel scan
          </button>
        </div>
      </div>
    </div>
  );
}
