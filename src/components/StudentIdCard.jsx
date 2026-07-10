import React from 'react';
import { User, QrCode } from 'lucide-react';

export default function StudentIdCard({ student }) {
  if (!student) return null;

  // Generate unique barcode stripes from the student's roll number
  const characters = student.rollNumber.split('');
  const barcodeLines = [];
  
  // Double the characters to make the barcode wider and look more realistic
  const barcodeChars = [...characters, ...characters];
  
  barcodeChars.forEach((char, index) => {
    const code = char.charCodeAt(0);
    const thickness = (code % 3) + 1.5; // 1.5px to 3.5px width
    const isSpace = (code % 5 === 0) && index !== 0 && index !== barcodeChars.length - 1; // Prevent blank margins
    
    barcodeLines.push(
      <div 
        key={index} 
        className="h-10 bg-cyber-bg" 
        style={{ 
          width: `${thickness}px`, 
          opacity: isSpace ? 0 : 1 
        }} 
      />
    );
  });

  return (
    <div className="max-w-md w-full mx-auto relative group text-left">
      {/* Background Glow */}
      <div className="absolute inset-0 bg-gradient-to-r from-cyber-mint/5 to-cyan-500/5 rounded-xl blur-lg group-hover:opacity-100 transition-opacity opacity-75 pointer-events-none" />

      {/* Main card */}
      <div className="tactile-panel border-2 border-cyber-border rounded-xl p-5 bg-cyber-panel/90 relative overflow-hidden select-none shadow-2xl">
        {/* Holographic lines */}
        <div className="absolute inset-0 grid-mesh opacity-10 pointer-events-none" />
        
        {/* Corner chips */}
        <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-bl from-cyber-mint/20 to-transparent border-t border-r border-cyber-mint/40 rounded-tr-lg" />
        <div className="absolute bottom-0 left-0 w-8 h-8 bg-gradient-to-tr from-cyan-500/10 to-transparent border-b border-l border-cyan-500/20 rounded-bl-lg" />

        {/* Card Header */}
        <div className="flex items-center justify-between pb-3 border-b border-cyber-border/40">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded border border-cyber-mint/30 bg-cyber-mint/5 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-cyber-mint animate-pulse" />
            </div>
            <span className="text-[10px] font-tech font-bold uppercase tracking-widest text-cyber-text-bright">
              CAMPUS_WALLET_ID
            </span>
          </div>
          <span className="text-[8px] font-tech text-cyber-mint bg-cyber-mint/10 border border-cyber-mint/30 px-1.5 py-0.5 rounded uppercase">
            {student.role.toUpperCase()}_NODE
          </span>
        </div>

        {/* Card Body */}
        <div className="flex flex-col sm:flex-row gap-5 items-center my-4 py-1">
          {/* Avatar frame */}
          <div className="relative w-18 h-18 rounded-lg border-2 border-cyber-border bg-cyber-bg overflow-hidden flex items-center justify-center shrink-0">
            <img 
              src={student.avatar} 
              alt={student.name}
              className="w-full h-full object-cover" 
            />
            {/* Overlay grid lines */}
            <div className="absolute inset-0 bg-[radial-gradient(#00FF6620_1px,transparent_1px)] [background-size:8px_8px] pointer-events-none" />
          </div>

          {/* Details list */}
          <div className="space-y-1.5 flex-1 text-center sm:text-left w-full overflow-hidden">
            <h4 className="text-base font-bold text-cyber-text-bright tracking-tight truncate">
              {student.name.toUpperCase()}
            </h4>
            
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[10px] font-tech text-cyber-text-dim">
              <div>
                <p className="text-[8px] uppercase text-cyber-text-dim/60">ROLL_NO</p>
                <p className="font-bold text-cyber-text-bright uppercase font-mono">{student.rollNumber}</p>
              </div>
              <div>
                <p className="text-[8px] uppercase text-cyber-text-dim/60">ATTENDANCE</p>
                <p className="font-bold text-cyber-mint">{student.baselineAttendance}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Permanent Roll Number Barcode */}
        <div className="mt-4 pt-3.5 border-t border-cyber-border/40 flex flex-col items-center gap-1.5 bg-white/5 rounded-lg p-2.5">
          <div className="flex items-center justify-center gap-0.5 bg-white py-1 px-4 border-y border-dashed border-cyber-bg/20 w-full overflow-hidden">
            {barcodeLines}
          </div>
          <div className="flex justify-between items-center w-full px-1.5 text-[8px] font-tech text-cyber-text-dim uppercase tracking-wider font-mono">
            <span>STKUP-ID-CARD</span>
            <span className="font-bold tracking-widest text-cyber-text-bright">{student.rollNumber}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
