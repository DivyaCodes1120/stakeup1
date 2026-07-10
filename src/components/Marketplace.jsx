import React, { useState } from 'react';
import * as Lucide from 'lucide-react';

const PerkIcon = ({ name, className }) => {
  const IconComponent = Lucide[name] || Lucide.Gift;
  return <IconComponent className={className} />;
};

const BarcodeVoucher = ({ redemption, perk }) => {
  // Generate random heights/widths for zebra barcode lines
  const lines = Array.from({ length: 34 }).map((_, i) => (
    <div 
      key={i} 
      className="h-10 bg-cyber-bg" 
      style={{ 
        width: `${[1, 2, 3.5, 2][(i * 3 + 7) % 4]}px`,
        opacity: (i % 6 === 0 || i % 9 === 0) ? 0 : 1 
      }} 
    />
  ));

  return (
    <div className="bg-white text-cyber-bg p-4 rounded-lg flex flex-col items-center gap-2 shadow-inner border border-cyber-bg/10 max-w-xs mx-auto select-none">
      <p className="text-[9px] font-tech font-bold uppercase tracking-widest text-cyber-bg/50">
        STKUP_VAULT_VOUCHER
      </p>
      
      {/* Visual barcode strips */}
      <div className="flex items-center justify-center gap-0.5 bg-white py-1 px-4 border-y border-dashed border-cyber-bg/15 w-full">
        {lines}
      </div>

      <p className="font-tech text-xs tracking-widest font-bold">
        {redemption.redemptionCode}
      </p>
      
      <div className="text-center pt-1.5 border-t border-cyber-bg/10 w-full text-[8px] font-bold text-cyber-bg/70 uppercase font-mono">
        {perk ? perk.title : 'COLLEGE PERK'} // {redemption.status.toUpperCase()}
      </div>
    </div>
  );
};

export default function Marketplace({ 
  perks, 
  redemptions, 
  student, 
  onRedeemPerk, 
  systemConfig,
  attendanceBoosts = []
}) {
  // Only show active perks in student marketplace
  const activePerks = perks.filter(p => p.isActive);

  // Read caps config
  const minBaselineRequired = systemConfig ? systemConfig.minBaselineAttendanceRequired : 70;
  const maxBoostAllowed = systemConfig ? systemConfig.maxAttendanceBoostPerSemester : 5;

  // Retrieve student cumulative boosts
  const studentBoost = attendanceBoosts.find(b => b.studentId === student.id && b.semesterId === 'semester-2026');
  const totalBoostUsed = studentBoost ? studentBoost.totalBoostUsed : 0;

  const getCategoryConfig = (category) => {
    switch (category) {
      case 'attendance':
        return {
          label: 'ATTENDANCE_UP',
          badgeClass: 'text-fuchsia-400 border-fuchsia-400/30 bg-fuchsia-400/5',
          color: '#D600FF'
        };
      case 'food':
        return {
          label: 'FOOD_CANTEEN',
          badgeClass: 'text-cyber-mint border-cyber-mint/30 bg-cyber-mint/5',
          color: '#00FF66'
        };
      case 'fees':
        return {
          label: 'FEES_FINANCE',
          badgeClass: 'text-cyber-amber border-cyber-amber/30 bg-cyber-amber/5',
          color: '#FFB800'
        };
      case 'merch':
        return {
          label: 'CAMPUS_MERCH',
          badgeClass: 'text-cyan-400 border-cyan-400/30 bg-cyan-400/5',
          color: '#00F5FF'
        };
      default:
        return {
          label: 'COLLEGE_PERK',
          badgeClass: 'text-slate-400 border-slate-400/30 bg-slate-400/5',
          color: '#A0A6C0'
        };
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).toUpperCase();
  };

  return (
    <div className="space-y-8 text-left">
      {/* Available Perks Section */}
      <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-6">
          <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyber-mint animate-pulse" />
            CAMPUS_STORE_REWARDS
          </h3>
          <div className="flex items-center gap-3">
            {totalBoostUsed > 0 && (
              <span className="text-[10px] font-tech text-cyber-amber bg-cyber-amber/10 border border-cyber-amber/30 px-2 py-0.5 rounded uppercase">
                ATTENDANCE_BOOSTS_USED: {totalBoostUsed}% / {maxBoostAllowed}%
              </span>
            )}
            <span className="text-[10px] font-tech text-cyber-text-dim">
              ACTIVE_PERKS: {activePerks.length}
            </span>
          </div>
        </div>

        {/* Perks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activePerks.map((perk) => {
            const config = getCategoryConfig(perk.category);
            const canAfford = student.rewardCreditsBalance >= perk.creditCost;
            
            // Baseline check
            const attendanceGateFailed = student.baselineAttendance < minBaselineRequired;
            
            // Semester boost cumulative cap check
            const boostIncrement = perk.boostValue || 5;
            const boostCapExceeded = perk.category === 'attendance' && (totalBoostUsed + boostIncrement > maxBoostAllowed);
            
            const isOutOfStock = perk.stock !== 'unlimited' && perk.stock <= 0;
            const canRedeem = canAfford && !attendanceGateFailed && !boostCapExceeded && !isOutOfStock;

            return (
              <div 
                key={perk.id}
                className={`tactile-panel border-cyber-border rounded-lg p-5 flex flex-col justify-between transition-all duration-200 group bg-cyber-card/30 ${
                  canRedeem ? 'hover:border-cyber-border/80' : 'opacity-65'
                }`}
              >
                <div className="space-y-3">
                  {/* Category and Stock */}
                  <div className="flex items-center justify-between">
                    <span className={`text-[8px] font-tech px-2 py-0.5 rounded border tracking-wider ${config.badgeClass}`}>
                      {config.label}
                    </span>
                    <span className="text-[9px] font-tech text-cyber-text-dim">
                      {perk.stock === 'unlimited' ? 'UNLIMITED' : `STOCK: ${perk.stock}`}
                    </span>
                  </div>

                  {/* Title and Icon */}
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-sm font-bold text-cyber-text-bright tracking-tight mt-0.5 group-hover:text-cyber-mint transition-colors">
                      {perk.title}
                    </h4>
                    <div 
                      className="p-2 rounded border border-cyber-border/60 text-cyber-text-dim shrink-0 bg-cyber-panel/40"
                      style={{ color: config.color, borderColor: `${config.color}20` }}
                    >
                      <PerkIcon name={perk.icon} className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-[11px] text-cyber-text-dim leading-relaxed h-12 overflow-y-auto pr-1">
                    {perk.description}
                  </p>
                </div>

                {/* Bottom Action Area */}
                <div className="mt-6 pt-4 border-t border-cyber-border/20 flex flex-col gap-3">
                  {/* Credit cost */}
                  <div className="flex items-baseline gap-1 justify-between">
                    <span className="text-[10px] font-tech text-cyber-text-dim uppercase">COST:</span>
                    <span className="text-lg font-display text-cyber-amber tracking-wider">{perk.creditCost} CRD</span>
                  </div>

                  {/* Errors / Warnings */}
                  {attendanceGateFailed && (
                    <div className="flex items-start gap-1 p-2 rounded bg-rose-950/10 border border-rose-900/30 text-rose-400 text-[9px] leading-relaxed">
                      <Lucide.AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>MIN ATTENDANCE GATE FAILED (Requires ≥ {minBaselineRequired}%. Current: {student.baselineAttendance}%)</span>
                    </div>
                  )}

                  {!attendanceGateFailed && boostCapExceeded && (
                    <div className="flex items-start gap-1 p-2 rounded bg-rose-950/10 border border-rose-900/30 text-rose-400 text-[9px] leading-relaxed">
                      <Lucide.AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>SEMESTER BOOST LIMIT EXCEEDED (Boost used: {totalBoostUsed}% / Max: {maxBoostAllowed}%)</span>
                    </div>
                  )}

                  {!attendanceGateFailed && !boostCapExceeded && !canAfford && (
                    <div className="flex items-start gap-1 p-1 rounded text-rose-400 text-[9px]">
                      <Lucide.AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                      <span>NEED {perk.creditCost - student.rewardCreditsBalance} MORE CREDITS</span>
                    </div>
                  )}

                  {isOutOfStock && (
                    <div className="flex items-start gap-1 p-1 rounded text-rose-400 text-[9px] uppercase font-tech justify-center bg-rose-950/15 border border-rose-900/20">
                      <span>OUT OF STOCK</span>
                    </div>
                  )}

                  {/* Redeem Button */}
                  <button
                    onClick={() => onRedeemPerk(perk)}
                    disabled={!canRedeem}
                    className={`w-full py-2 border font-tech text-xs font-bold rounded uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                      canRedeem
                        ? 'border-cyber-mint hover:bg-cyber-mint/10 text-cyber-mint hover:shadow-[0_0_15px_rgba(0,255,102,0.1)]'
                        : 'border-cyber-border text-cyber-text-dim bg-cyber-panel/40 cursor-not-allowed'
                    }`}
                  >
                    Redeem Perk
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* My Redemptions Vault Section */}
      <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-6">
          <h3 className="text-sm font-tech text-cyber-amber tracking-wider uppercase flex items-center gap-2">
            <Lucide.Ticket className="w-4 h-4 text-cyber-amber animate-pulse" />
            REDEEMED_VOUCHERS_LEDGER
          </h3>
          <span className="text-[10px] font-tech text-cyber-amber bg-cyber-amber/10 border border-cyber-amber/30 px-2 py-0.5 rounded">
            TOTAL_REDEMPTIONS: {redemptions.length}
          </span>
        </div>

        {/* List of redemptions */}
        {redemptions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center border border-cyber-border/30 rounded-lg grid-mesh p-6">
            <Lucide.Inbox className="w-8 h-8 text-cyber-text-dim/40 mb-3" />
            <h4 className="text-xs font-tech text-cyber-text-dim uppercase tracking-widest">
              NO REDEMPTIONS LOGGED
            </h4>
            <p className="text-[10px] text-cyber-text-dim mt-1.5 max-w-sm mx-auto">
              Your redeemed perks ledger is empty. Spend earned Reward Credits on campus perks to generate ticket vouchers.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {redemptions.map((red) => {
              const perk = perks.find(p => p.id === red.perkId);
              const config = getCategoryConfig(perk?.category || 'other');
              return (
                <div 
                  key={red.id}
                  className="tactile-panel border-cyber-border rounded-lg p-5 bg-cyber-card/40 flex flex-col sm:flex-row gap-5 items-center justify-between relative overflow-hidden"
                >
                  <div className="absolute inset-0 grid-mesh opacity-5 pointer-events-none" />
                  
                  {/* Left Side Details */}
                  <div className="space-y-2 flex-1 text-left w-full">
                    <div className="flex items-center gap-2">
                      <span className="text-[8px] font-tech text-cyber-text-dim bg-cyber-panel border border-cyber-border/30 px-1.5 py-0.5 rounded uppercase">
                        VOUCHER_CODE
                      </span>
                      <span className="text-[8px] font-tech text-cyber-mint bg-cyber-mint/15 border border-cyber-mint/30 px-1.5 py-0.5 rounded uppercase font-mono">
                        {red.status}
                      </span>
                    </div>
                    
                    <h4 className="text-sm font-bold text-cyber-text-bright tracking-tight">
                      {perk ? perk.title : 'Discontinued Perk'}
                    </h4>

                    <p className="text-[10px] font-tech text-cyber-text-dim uppercase">
                      Redeemed: {formatDate(red.redeemedAt)}
                    </p>
                    <p className="text-[10px] font-tech text-cyber-text-dim uppercase">
                      Credits Spent: <span className="text-cyber-amber font-display">{red.creditsSpent} CRD</span>
                    </p>
                  </div>

                  {/* Right Side Barcode Voucher */}
                  <div className="shrink-0 w-full sm:w-auto">
                    <BarcodeVoucher redemption={red} perk={perk} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
