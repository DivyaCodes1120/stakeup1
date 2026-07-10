import React from 'react';
import { Shield, Award, Calendar } from 'lucide-react';

export default function ProfileCard({ student }) {
  if (!student) return null;

  return (
    <div className="tactile-panel border-cyber-border rounded-xl p-6 overflow-hidden scanner-bar relative flex flex-col md:flex-row items-center gap-6 shadow-2xl">
      {/* Accent Corner LED Decors */}
      <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-cyber-mint animate-pulse" />
      <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyber-border" />
      
      {/* Avatar with cyber frame */}
      <div className="relative group">
        <div className="absolute -inset-1.5 bg-gradient-to-r from-cyber-mint to-cyber-border rounded-lg blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
        <div className="relative bg-cyber-panel border-2 border-cyber-border rounded-lg p-2 w-24 h-24 flex items-center justify-center">
          <img 
            src={student.avatar} 
            alt={student.name} 
            className="w-full h-full object-contain rounded-md"
          />
        </div>
      </div>

      {/* Profile Details */}
      <div className="flex-1 text-center md:text-left space-y-2 z-10 w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-tech text-cyber-mint tracking-widest uppercase bg-cyber-mint/10 border border-cyber-mint/30 px-2 py-0.5 rounded">
              SECURE ACCOUNT
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-cyber-text-bright mt-1">{student.name}</h2>
          </div>
          <div className="bg-cyber-card border border-cyber-border px-3 py-1.5 rounded-lg flex items-center justify-center gap-2 self-start md:self-center">
            <Shield className="w-4 h-4 text-cyber-mint" />
            <span className="text-xs font-tech text-cyber-text-bright">SYS_ID: {student.id}</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-cyber-border/40">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-cyber-mint" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-cyber-text-dim">Baseline Attendance</p>
              <p className="text-lg font-display text-cyber-text-bright leading-none">{student.baselineAttendance}%</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-cyber-amber" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-cyber-text-dim">Accountability Status</p>
              <p className="text-lg font-display text-cyber-amber leading-none">ACTIVE</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
