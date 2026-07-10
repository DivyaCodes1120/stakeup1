import React, { useState, useEffect, useRef } from 'react';
import { Search, Cpu, Coffee, Check, AlertTriangle, ShieldCheck, LogOut, Ticket } from 'lucide-react';

export default function CanteenPOS({ onLogout }) {
  const [rollQuery, setRollQuery] = useState('');
  const [currentStudent, setCurrentStudent] = useState(null);
  
  const [selectedItem, setSelectedItem] = useState(null);
  const [customCost, setCustomCost] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successInfo, setSuccessInfo] = useState(null);
  
  const scannerInputRef = useRef(null);

  // Seed item presets
  const presets = [
    { name: 'Samosa', cost: 20 },
    { name: 'Coffee', cost: 30 },
    { name: 'Meal Combo', cost: 150 },
    { name: 'Fruit Bowl', cost: 40 },
    { name: 'Soda Can', cost: 25 }
  ];

  // Auto-focus barcode scanner input field on mount and updates
  useEffect(() => {
    if (scannerInputRef.current) {
      scannerInputRef.current.focus();
    }
  }, [currentStudent, successInfo]);

  // Handle student lookup
  const handleLookup = async (e) => {
    if (e) e.preventDefault();
    if (!rollQuery) return;

    try {
      setLoading(true);
      setError(null);
      setCurrentStudent(null);
      setSuccessInfo(null);

      const token = localStorage.getItem('stakeup_token');
      const res = await fetch(`/api/student/lookup/${rollQuery.trim().toUpperCase()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Student not found.');
      }

      const studentData = await res.json();
      setCurrentStudent(studentData);
      setSelectedItem(null);
      setCustomCost('');

    } catch (err) {
      console.error(err);
      setError(err.message);
      // Automatically reset error after 3 seconds
      setTimeout(() => setError(null), 3000);
    } finally {
      setLoading(false);
      setRollQuery('');
    }
  };

  // Handle confirming debit redemption
  const handleConfirmDebit = async () => {
    if (!currentStudent) return;
    
    let cost = 0;
    let itemName = '';
    
    if (selectedItem) {
      cost = selectedItem.cost;
      itemName = selectedItem.name;
    } else {
      cost = Number(customCost);
      itemName = `Custom Food Charge`;
    }

    if (!cost || cost <= 0) {
      alert('Please select a preset item or input a custom credit amount.');
      return;
    }

    if (currentStudent.rewardCreditsBalance < cost) {
      setError(`Insufficient Credits! Student only has ${currentStudent.rewardCreditsBalance} CRD.`);
      setTimeout(() => setError(null), 4000);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('stakeup_token');
      const res = await fetch('/api/pos/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          rollNumber: currentStudent.rollNumber,
          creditCost: cost,
          itemName
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Redemption transaction failed.');
      }

      const data = await res.json();

      // Show large success overlay info
      setSuccessInfo({
        name: currentStudent.name,
        amountDeducted: cost,
        item: itemName,
        newBalance: data.student.rewardCreditsBalance
      });

      // Clear student details
      setCurrentStudent(null);
      setSelectedItem(null);
      setCustomCost('');

      // Auto-clear success banner in 3 seconds
      setTimeout(() => {
        setSuccessInfo(null);
      }, 3000);

    } catch (err) {
      console.error(err);
      setError(err.message);
      setTimeout(() => setError(null), 4000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg text-cyber-text-bright scanlines grid-mesh flex flex-col justify-between">
      
      {/* Header bar */}
      <div className="border-b border-cyber-border bg-cyber-panel/85 p-4 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded border border-cyber-amber/30 bg-cyber-amber/5 flex items-center justify-center">
              <Cpu className="w-3.5 h-3.5 text-cyber-amber animate-pulse" />
            </div>
            <h1 className="text-sm font-tech font-bold uppercase tracking-widest text-cyber-text-bright">
              STAKEUP CANTEEN POS <span className="text-cyber-amber">//</span> STAFF_TERMINAL
            </h1>
          </div>
          
          <button 
            onClick={onLogout}
            className="px-3 py-1.5 border border-rose-500/40 text-rose-400 rounded font-tech text-xs font-bold uppercase tracking-wider hover:bg-rose-500 hover:text-cyber-bg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout Terminal
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-2xl w-full mx-auto px-4 py-8 flex flex-col justify-center">
        
        {/* Success overlay state */}
        {successInfo && (
          <div className="tactile-panel border-2 border-cyber-mint rounded-xl p-8 bg-cyber-mint/5 shadow-[0_0_40px_rgba(0,255,102,0.15)] text-center space-y-4 animate-scale-up py-12">
            <div className="mx-auto w-14 h-14 rounded-full border-2 border-cyber-mint bg-cyber-mint/10 flex items-center justify-center text-cyber-mint shadow-[0_0_20px_rgba(0,255,102,0.3)] mb-4">
              <Check className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-display text-cyber-mint uppercase tracking-widest">TRANSACTION_SUCCESSFUL</h2>
            <div className="space-y-1.5 font-tech text-sm">
              <p className="text-cyber-text-dim">STUDENT: <span className="text-cyber-text-bright font-bold">{successInfo.name.toUpperCase()}</span></p>
              <p className="text-cyber-text-dim">CHARGED: <span className="text-cyber-amber font-bold">{successInfo.amountDeducted} CRD</span> ({successInfo.item})</p>
              <p className="text-cyber-text-dim">REMAINING_BALANCE: <span className="text-cyber-mint font-bold">{successInfo.newBalance} Reward Credits</span></p>
            </div>
            <p className="text-[10px] text-cyber-mint/60 font-tech animate-pulse pt-4">READY FOR NEXT SCANNER INPUT...</p>
          </div>
        )}

        {!successInfo && (
          <div className="space-y-6">
            
            {/* Student Search scanner card */}
            <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40 relative">
              <div className="absolute inset-0 grid-mesh opacity-5 pointer-events-none" />
              
              <h3 className="text-xs font-tech text-cyber-text-bright tracking-wider uppercase border-b border-cyber-border/40 pb-3 mb-5 flex items-center gap-2">
                <Ticket className="w-4 h-4 text-cyber-mint" />
                CUSTOMER_LOOKUP
              </h3>

              <form onSubmit={handleLookup} className="flex gap-3">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 text-cyber-text-dim absolute left-3 top-3.5" />
                  <input 
                    ref={scannerInputRef}
                    type="text"
                    required
                    value={rollQuery}
                    onChange={(e) => setRollQuery(e.target.value)}
                    placeholder="Scan Student Wallet ID or Type Roll Number (e.g. 21A91A0501)..."
                    className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded pl-9 pr-3 py-3 text-xs focus:border-cyber-mint focus:outline-none font-tech uppercase tracking-wider"
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-5 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shrink-0"
                >
                  Lookup
                </button>
              </form>

              {/* Error messages */}
              {error && (
                <div className="mt-4 p-3.5 bg-rose-950/20 border border-rose-900/40 text-[10px] text-rose-400 font-tech flex items-center gap-2 rounded animate-shake">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{error.toUpperCase()}</span>
                </div>
              )}
            </div>

            {/* Student Checkout panel */}
            {currentStudent && (
              <div className="tactile-panel border-2 border-cyber-amber/55 rounded-xl p-6 bg-cyber-panel/80 animate-scale-up space-y-6 text-left">
                
                {/* Profile row */}
                <div className="flex items-center gap-4 pb-4 border-b border-cyber-border/40">
                  <img 
                    src={currentStudent.avatar} 
                    alt={currentStudent.name}
                    className="w-14 h-14 rounded-lg bg-cyber-bg border border-cyber-border" 
                  />
                  <div>
                    <h3 className="text-base font-bold text-cyber-text-bright uppercase">{currentStudent.name}</h3>
                    <p className="text-xs font-tech text-cyber-text-dim uppercase font-mono">{currentStudent.rollNumber}</p>
                  </div>
                  
                  {/* Credits Balance display */}
                  <div className="ml-auto text-right">
                    <p className="text-[9px] font-tech text-cyber-text-dim uppercase">WALLET BALANCE</p>
                    <p className="text-2xl font-display text-cyber-amber tracking-wider">{currentStudent.rewardCreditsBalance} CRD</p>
                  </div>
                </div>

                {/* presets items quick selection */}
                <div className="space-y-2">
                  <p className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider">Quick-Pick presets</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {presets.map((item, index) => {
                      const isSelected = selectedItem?.name === item.name;
                      return (
                        <button
                          key={index}
                          type="button"
                          onClick={() => {
                            setSelectedItem(item);
                            setCustomCost('');
                          }}
                          className={`p-3 rounded border font-tech text-xs font-bold uppercase transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                            isSelected 
                              ? 'bg-cyber-amber/20 border-cyber-amber text-cyber-amber shadow-[0_0_12px_rgba(255,184,0,0.15)]'
                              : 'border-cyber-border text-cyber-text-dim hover:text-cyber-text-bright hover:border-cyber-border/60 bg-cyber-bg/40'
                          }`}
                        >
                          <Coffee className="w-4 h-4 text-cyber-text-dim" />
                          <span>{item.name}</span>
                          <span className="text-[10px] text-cyber-amber font-display">{item.cost} CRD</span>
                        </button>
                      );
                    })}

                    {/* Custom Cost selection */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(null);
                        setCustomCost('50');
                      }}
                      className={`p-3 rounded border font-tech text-xs font-bold uppercase transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        selectedItem === null && customCost !== ''
                          ? 'bg-cyber-amber/20 border-cyber-amber text-cyber-amber shadow-[0_0_12px_rgba(255,184,0,0.15)]'
                          : 'border-cyber-border text-cyber-text-dim hover:text-cyber-text-bright bg-cyber-bg/40'
                      }`}
                    >
                      <span>Custom Cost</span>
                      <span className="text-[9px] text-cyber-text-dim font-normal">Input custom</span>
                    </button>
                  </div>
                </div>

                {/* Custom Cost input field */}
                {selectedItem === null && customCost !== '' && (
                  <div className="space-y-1 animate-scale-up">
                    <label className="text-[9px] font-tech text-cyber-text-dim uppercase tracking-wider block">Custom Cost (Credits)</label>
                    <input 
                      type="number"
                      required
                      min={1}
                      value={customCost}
                      onChange={(e) => setCustomCost(e.target.value)}
                      className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none font-tech"
                      placeholder="Enter credits amount..."
                    />
                  </div>
                )}

                {/* Final checkout confirm */}
                <div className="pt-2 border-t border-cyber-border/40 flex items-center justify-between gap-4">
                  <div className="text-left font-tech">
                    <p className="text-[9px] text-cyber-text-dim uppercase">Amount to Deduct</p>
                    <p className="text-lg font-display text-cyber-amber">
                      {selectedItem ? selectedItem.cost : (customCost || 0)} Credits
                    </p>
                  </div>
                  
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setCurrentStudent(null);
                        setSelectedItem(null);
                        setCustomCost('');
                      }}
                      className="px-4 py-2.5 border border-cyber-border rounded font-tech text-xs uppercase text-cyber-text-dim hover:text-cyber-text-bright transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                    <button 
                      onClick={handleConfirmDebit}
                      disabled={loading}
                      className="px-6 py-2.5 border border-cyber-amber bg-cyber-amber/10 hover:bg-cyber-amber/20 text-cyber-amber rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-[0_0_15px_rgba(255,184,0,0.1)] flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" /> Confirm Payout
                    </button>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </div>

      {/* footer details */}
      <div className="p-4 border-t border-cyber-border/30 bg-cyber-bg/50">
        <p className="text-[8px] font-tech text-cyber-text-dim/50 uppercase tracking-widest text-center">
          SECURE PAYOUT TERMINAL V2.3 // NODE ACCESS LOCKED TO CASHIER
        </p>
      </div>

    </div>
  );
}
