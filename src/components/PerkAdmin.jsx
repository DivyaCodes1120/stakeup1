import React, { useState } from 'react';
import { Plus, Save, ShieldCheck } from 'lucide-react';

export default function PerkAdmin({ perks, onAddPerk, onUpdatePerk }) {
  // Add perk state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('food');
  const [creditCost, setCreditCost] = useState(300);
  const [icon, setIcon] = useState('Coffee');
  const [stock, setStock] = useState('unlimited');
  const [maxRedemptions, setMaxRedemptions] = useState(1);

  // Edit states map
  const [editCosts, setEditCosts] = useState({});
  const [editStocks, setEditStocks] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || creditCost <= 0) return;
    
    onAddPerk({
      title,
      description,
      category,
      creditCost: Number(creditCost),
      icon,
      stock,
      maxRedemptionsPerStudent: Number(maxRedemptions)
    });

    // Reset Form
    setTitle('');
    setDescription('');
    setCategory('food');
    setCreditCost(300);
    setIcon('Coffee');
    setStock('unlimited');
    setMaxRedemptions(1);
  };

  const handleUpdate = (perkId) => {
    const cost = editCosts[perkId];
    const stk = editStocks[perkId];
    
    onUpdatePerk(perkId, {
      creditCost: cost !== undefined ? Number(cost) : undefined,
      stock: stk !== undefined ? stk : undefined
    });

    // Clear local edit buffers
    setEditCosts(prev => {
      const copy = { ...prev };
      delete copy[perkId];
      return copy;
    });
    setEditStocks(prev => {
      const copy = { ...prev };
      delete copy[perkId];
      return copy;
    });
  };

  return (
    <div className="space-y-8 text-left">
      {/* Table grid of all perks */}
      <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40">
        <div className="flex items-center justify-between pb-4 border-b border-cyber-border/40 mb-6">
          <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyber-mint animate-pulse" />
            MARKETPLACE_STOCK_MANAGER
          </h3>
          <span className="text-[10px] font-tech text-cyber-text-dim">
            TOTAL_PERKS: {perks.length}
          </span>
        </div>

        {/* Table representation */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-cyber-border/60 text-cyber-text-dim uppercase tracking-wider font-tech text-[10px]">
                <th className="pb-3 pr-2">Title / Category</th>
                <th className="pb-3 px-2">Cost (Credits)</th>
                <th className="pb-3 px-2">Stock (Qty)</th>
                <th className="pb-3 px-2 text-center">Status</th>
                <th className="pb-3 pl-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/20">
              {perks.map((perk) => {
                const draftCost = editCosts[perk.id] !== undefined ? editCosts[perk.id] : perk.creditCost;
                const draftStock = editStocks[perk.id] !== undefined ? editStocks[perk.id] : perk.stock;
                
                const hasChanges = editCosts[perk.id] !== undefined || editStocks[perk.id] !== undefined;

                return (
                  <tr key={perk.id} className="hover:bg-cyber-card/10 transition-colors">
                    {/* Title */}
                    <td className="py-4 pr-2">
                      <p className="font-bold text-cyber-text-bright">{perk.title}</p>
                      <span className="text-[9px] font-tech text-cyber-mint uppercase bg-cyber-mint/5 px-1.5 py-0.5 rounded border border-cyber-mint/10 mt-1 inline-block">
                        {perk.category}
                      </span>
                    </td>
                    
                    {/* Cost Input */}
                    <td className="py-4 px-2">
                      <input 
                        type="number"
                        value={draftCost}
                        onChange={(e) => setEditCosts(prev => ({ ...prev, [perk.id]: e.target.value }))}
                        className="w-20 bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-2 py-1 font-tech focus:border-cyber-mint focus:outline-none"
                      />
                    </td>

                    {/* Stock Input */}
                    <td className="py-4 px-2">
                      <input 
                        type="text"
                        value={draftStock}
                        onChange={(e) => setEditStocks(prev => ({ ...prev, [perk.id]: e.target.value }))}
                        className="w-24 bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-2 py-1 font-tech focus:border-cyber-mint focus:outline-none"
                        placeholder="'unlimited' or quantity"
                      />
                    </td>

                    {/* Status Toggle Switch */}
                    <td className="py-4 px-2 text-center">
                      <button
                        onClick={() => onUpdatePerk(perk.id, { isActive: !perk.isActive })}
                        className="text-cyber-text-bright focus:outline-none cursor-pointer"
                        title="Toggle active status"
                      >
                        {perk.isActive ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-tech text-cyber-mint bg-cyber-mint/10 border border-cyber-mint/30 px-2 py-0.5 rounded uppercase">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[9px] font-tech text-rose-400 bg-rose-950/20 border border-rose-900/40 px-2 py-0.5 rounded uppercase">
                            Inactive
                          </span>
                        )}
                      </button>
                    </td>

                    {/* Save Button */}
                    <td className="py-4 pl-2 text-right">
                      {hasChanges && (
                        <button
                          onClick={() => handleUpdate(perk.id)}
                          className="px-2.5 py-1 bg-cyber-mint text-cyber-bg font-tech font-bold uppercase rounded hover:bg-cyber-mint/90 flex items-center gap-1 ml-auto cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" /> Save
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New Perk Form */}
      <div className="tactile-panel border-cyber-border rounded-xl p-6 bg-cyber-panel/40">
        <h3 className="text-sm font-tech text-cyber-text-bright tracking-wider uppercase border-b border-cyber-border/40 pb-3 mb-6 flex items-center gap-2">
          <Plus className="w-4 h-4 text-cyber-mint" />
          PROVISION_NEW_MARKETPLACE_PERK
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Title field */}
            <div className="space-y-1">
              <label className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider block">Perk Title</label>
              <input 
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Free Coffee Voucher"
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none"
              />
            </div>

            {/* Category selection */}
            <div className="space-y-1">
              <label className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider block">Perk Category</label>
              <select 
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none"
              >
                <option value="attendance">attendance (Attendance gate)</option>
                <option value="food">food (Meals/Snacks)</option>
                <option value="fees">fees (Waivers/Late fees)</option>
                <option value="merch">merch (Clothing/Items)</option>
                <option value="other">other (General perks)</option>
              </select>
            </div>

            {/* Credit Cost */}
            <div className="space-y-1">
              <label className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider block">Credit Cost (CRD)</label>
              <input 
                type="number"
                required
                min={1}
                value={creditCost}
                onChange={(e) => setCreditCost(e.target.value)}
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none"
              />
            </div>

            {/* Stock amount */}
            <div className="space-y-1">
              <label className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider block">Initial Stock</label>
              <input 
                type="text"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="'unlimited' or a quantity (e.g. 50)"
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none"
              />
            </div>

            {/* Icon selection */}
            <div className="space-y-1">
              <label className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider block">Icon Blueprint</label>
              <select 
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none"
              >
                <option value="Coffee">Coffee cup (Food)</option>
                <option value="TrendingUp">Trending Up arrow (Attendance)</option>
                <option value="FileText">Document page (Fees)</option>
                <option value="Shirt">Collegiate Shirt (Merch)</option>
                <option value="Car">Car outline (Parking)</option>
                <option value="BookOpen">Open Book (Library)</option>
                <option value="Gift">General Gift wrap (Other)</option>
              </select>
            </div>

            {/* Max redemptions per student */}
            <div className="space-y-1">
              <label className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider block">Max Redeems Per Student</label>
              <input 
                type="number"
                required
                min={1}
                value={maxRedemptions}
                onChange={(e) => setMaxRedemptions(e.target.value)}
                className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none"
              />
            </div>

          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-[10px] font-tech text-cyber-text-dim uppercase tracking-wider block">Perk Description</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide information on how the student can claim this perk..."
              rows={3}
              className="w-full bg-cyber-bg border border-cyber-border text-cyber-text-bright rounded px-3 py-2 text-xs focus:border-cyber-mint focus:outline-none resize-none"
            />
          </div>

          <button 
            type="submit"
            className="px-6 py-2.5 border border-cyber-mint bg-cyber-mint/10 hover:bg-cyber-mint/20 text-cyber-mint rounded font-tech text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-[0_0_15px_rgba(0,255,102,0.1)] cursor-pointer"
          >
            Provision Perk
          </button>
        </form>
      </div>
    </div>
  );
}
