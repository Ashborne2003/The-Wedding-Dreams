'use client';

import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  CalendarDays,
  Layers,
  MapPin,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  BudgetPricingConfig,
  BudgetVendorPricing,
  computeBudgetEstimate,
  DEFAULT_BUDGET_CONFIG,
  formatBudgetLakhsOrCrores,
  normalizeBudgetPricingConfig,
} from '@/lib/budgetPricingConfig';

interface BudgetPricingEngineTabProps {
  onNotify: (msg: string) => void;
}

type EditorTab = 'destinations' | 'venues-seasons' | 'decor' | 'functions-vendors';

const VENDOR_FIELD_META: {
  key: keyof BudgetVendorPricing;
  label: string;
  unit: string;
  step: number;
}[] = [
  { key: 'cinemaBaseLakhs', label: 'Photography & Cinema Base', unit: '₹ Lakhs', step: 0.1 },
  { key: 'cinemaPerFunctionLakhs', label: 'Cinema Per Function', unit: '₹ Lakhs', step: 0.05 },
  { key: 'entertainmentBaseLakhs', label: 'Entertainment Base', unit: '₹ Lakhs', step: 0.1 },
  { key: 'entertainmentSangeetLakhs', label: 'Sangeet Headliner Uplift', unit: '₹ Lakhs', step: 0.1 },
  { key: 'entertainmentReceptionLakhs', label: 'Reception Artist Uplift', unit: '₹ Lakhs', step: 0.1 },
  { key: 'entertainmentPerFunctionLakhs', label: 'Entertainment Per Function', unit: '₹ Lakhs', step: 0.05 },
  { key: 'makeupBaseLakhs', label: 'Bridal Makeup & Styling Base', unit: '₹ Lakhs', step: 0.1 },
  { key: 'hospitalityBaseLakhs', label: 'Guest Hospitality Desk Base', unit: '₹ Lakhs', step: 0.1 },
  { key: 'hospitalityPerGuestNightINR', label: 'Hospitality Per Guest / Night', unit: '₹ INR', step: 10 },
  { key: 'hospitalityFallbackLakhs', label: 'Logistics Fallback (Unselected)', unit: '₹ Lakhs', step: 0.1 },
  { key: 'decorUnselectedFactor', label: 'Decor Unselected Multiplier', unit: '× Factor', step: 0.05 },
  { key: 'cateringUnselectedFactor', label: 'Catering Unselected Multiplier', unit: '× Factor', step: 0.05 },
];

export function BudgetPricingEngineTab({ onNotify }: BudgetPricingEngineTabProps) {
  const { data, updateBudgetPricingConfig } = useTWDData();

  const [editorTab, setEditorTab] = useState<EditorTab>('destinations');
  const [draft, setDraft] = useState<BudgetPricingConfig>(() =>
    normalizeBudgetPricingConfig(data.siteContent.budgetPricingConfig)
  );

  // Live Test Estimate Preview Controls
  const [testDest, setTestDest] = useState<string>(
    draft.destinations[0]?.label || 'Udaipur Rajasthan'
  );
  const [testVenueType, setTestVenueType] = useState<string>(
    draft.venueTypes[0]?.id || 'Heritage Palace'
  );
  const [testDecorTier, setTestDecorTier] = useState<string>(
    draft.decorTiers[1]?.id || draft.decorTiers[0]?.id || 'Royal'
  );
  const [testSeason, setTestSeason] = useState<string>(
    draft.seasons[0]?.id || 'Oct – Dec (Peak Winter)'
  );
  const [testNights, setTestNights] = useState<number>(2);
  const [testGuests, setTestGuests] = useState<number>(300);

  const testEstimate = useMemo(
    () =>
      computeBudgetEstimate(draft, {
        destination: testDest,
        venueTypeId: testVenueType,
        decorTierId: testDecorTier,
        seasonId: testSeason,
        nights: testNights,
        guestCount: testGuests,
        selectedFunctions: draft.functions.slice(0, 4).map((f) => f.id),
        vendorsNeeded: [
          'Decor',
          'Photography & Cinema',
          'Catering & Bar',
          'Entertainment & DJ',
          'Guest Hospitality',
        ],
      }),
    [draft, testDest, testVenueType, testDecorTier, testSeason, testNights, testGuests]
  );

  const handleSave = () => {
    const normalized = normalizeBudgetPricingConfig(draft);
    setDraft(normalized);
    updateBudgetPricingConfig(normalized);
    onNotify(
      'Budget Pricing Engine saved live — Homepage Calculator & PDF Blueprint now use these rates.'
    );
  };

  const handleReset = () => {
    setDraft(DEFAULT_BUDGET_CONFIG);
    updateBudgetPricingConfig(DEFAULT_BUDGET_CONFIG);
    onNotify('Budget Pricing Engine reset to default luxury rates.');
  };

  const subTabs: { id: EditorTab; label: string; icon: React.ElementType }[] = [
    { id: 'destinations', label: 'Destinations', icon: MapPin },
    { id: 'venues-seasons', label: 'Venue Types & Seasons', icon: Building2 },
    { id: 'decor', label: 'Decor Tiers & Weights', icon: Sparkles },
    { id: 'functions-vendors', label: 'Functions & Vendors', icon: Layers },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#C59B27]/30 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium inline-flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Single Source of Truth · Calculator + Branded PDF</span>
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Budget Pricing Engine
          </h2>
          <p className="text-xs sm:text-sm text-[#5C4F47] mt-1">
            Any multiplier or INR (₹) rate change updates both the live Homepage
            Budget Calculator and the downloaded Branded PDF Blueprint.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="h-10 px-4 rounded-xl border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#7A1620]" />
            <span>Reset to Default Rates</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-10 px-5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-[#F3DF99]" />
            <span>Save Pricing Engine</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Tabbed Configuration Editors */}
        <div className="xl:col-span-8 space-y-5">
          <div className="flex flex-wrap gap-2">
            {subTabs.map((tab) => {
              const Icon = tab.icon;
              const active = editorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium border inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#9E1B24] text-[#FFFDF9] border-[#9E1B24]'
                      : 'bg-[#FFFDF9] text-[#1E1614] border-[#C59B27]/40 hover:border-[#9E1B24]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Destinations */}
          {editorTab === 'destinations' && (
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#C59B27]/20">
                <h3 className="font-serif text-2xl text-[#1E1614]">
                  Destination Multipliers ({draft.destinations.length} Cities)
                </h3>
                <span className="text-[11px] text-[#5C4F47]">
                  Multiplier (e.g., 1.15 = +15%) &amp; optional base venue offset (₹ Lakhs)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
                {draft.destinations.map((dest, idx) => (
                  <div
                    key={dest.id}
                    className="p-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 space-y-2"
                  >
                    <p className="text-xs font-semibold text-[#1E1614] truncate">
                      {dest.label}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47] mb-0.5">
                          Multiplier (×)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.1"
                          value={dest.multiplier}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              destinations: prev.destinations.map((item, i) =>
                                i === idx
                                  ? { ...item, multiplier: Number(e.target.value) }
                                  : item
                              ),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47] mb-0.5">
                          Base Offset (₹L)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={dest.baseVenueOffsetLakhs ?? 0}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              destinations: prev.destinations.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      baseVenueOffsetLakhs: Number(e.target.value),
                                    }
                                  : item
                              ),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 2: Venue Types & Seasons */}
          {editorTab === 'venues-seasons' && (
            <div className="space-y-5">
              <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="font-serif text-2xl text-[#1E1614] pb-3 border-b border-[#C59B27]/20">
                  Venue Types &amp; Room-Block Rates
                </h3>
                <div className="space-y-3">
                  {draft.venueTypes.map((vt, idx) => (
                    <div
                      key={vt.id}
                      className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#1E1614]">{vt.label}</p>
                        <p className="text-[10px] text-[#5C4F47]">Base &amp; Stay Pricing</p>
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47] mb-0.5">
                          Base / Night (₹L)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={vt.baseNightLakhs}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              venueTypes: prev.venueTypes.map((item, i) =>
                                i === idx
                                  ? { ...item, baseNightLakhs: Number(e.target.value) }
                                  : item
                              ),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47] mb-0.5">
                          Stay / Guest / Night (₹)
                        </label>
                        <input
                          type="number"
                          step="50"
                          min="0"
                          value={vt.stayPerGuestNightINR}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              venueTypes: prev.venueTypes.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      stayPerGuestNightINR: Number(e.target.value),
                                    }
                                  : item
                              ),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47] mb-0.5">
                          Catering Multiplier (×)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.1"
                          value={vt.multiplier}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              venueTypes: prev.venueTypes.map((item, i) =>
                                i === idx
                                  ? { ...item, multiplier: Number(e.target.value) }
                                  : item
                              ),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="pb-3 border-b border-[#C59B27]/20">
                  <h3 className="font-serif text-2xl text-[#1E1614] inline-flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-[#C59B27]" />
                    <span>Seasonal Modifiers (% Adjustment)</span>
                  </h3>
                  <p className="text-xs text-[#5C4F47] mt-0.5">
                    Use positive values for Peak Winter surcharge (e.g., <code>12</code>) or
                    negative values for Monsoon savings (e.g., <code>-10</code>).
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {draft.seasons.map((s, idx) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 flex items-center justify-between gap-3"
                    >
                      <span className="text-xs font-medium text-[#1E1614]">{s.label}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <input
                          type="number"
                          step="1"
                          value={s.modifierPercent}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              seasons: prev.seasons.map((item, i) =>
                                i === idx
                                  ? { ...item, modifierPercent: Number(e.target.value) }
                                  : item
                              ),
                            }))
                          }
                          className="w-20 h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs text-right tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                        <span className="text-xs text-[#5C4F47]">%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Decor Tiers & Category Split Weights */}
          {editorTab === 'decor' && (
            <div className="space-y-5">
              <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="font-serif text-2xl text-[#1E1614] pb-3 border-b border-[#C59B27]/20">
                  Decor Tiers &amp; Contingency Buffer
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {draft.decorTiers.map((tier, idx) => (
                    <div
                      key={tier.id}
                      className="p-4 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 space-y-2"
                    >
                      <p className="font-serif text-xl text-[#1E1614]">{tier.label}</p>
                      <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47]">
                        Tier Multiplier (×)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.1"
                        value={tier.multiplier}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            decorTiers: prev.decorTiers.map((item, i) =>
                              i === idx
                                ? { ...item, multiplier: Number(e.target.value) }
                                : item
                            ),
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#9E1B24] font-semibold focus:outline-none focus:border-[#7A1620]"
                      />
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#C59B27]/20 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#1E1614]">
                      Contingency Buffer (%)
                    </p>
                    <p className="text-[11px] text-[#5C4F47]">
                      Applied on top of subtotal in both the calculator &amp; Branded PDF.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max="30"
                      value={draft.contingencyPercent}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          contingencyPercent: Number(e.target.value),
                        }))
                      }
                      className="w-20 h-10 px-3 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-right tabular-nums text-[#9E1B24] font-semibold focus:outline-none focus:border-[#7A1620]"
                    />
                    <span className="text-xs font-medium text-[#5C4F47]">%</span>
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="pb-3 border-b border-[#C59B27]/20">
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    Category Split Weights (%)
                  </h3>
                  <p className="text-xs text-[#5C4F47] mt-0.5">
                    Keep at <code>100%</code> for baseline rates, or scale individual
                    categories up/down for allocation bars &amp; the PDF table.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {(
                    [
                      ['venueStay', 'Venue & Stay'],
                      ['decor', 'Floral & Mandap Decor'],
                      ['catering', 'Culinary & Bar'],
                      ['cinema', 'Cinema & Photography'],
                      ['entertainment', 'Entertainment & Artists'],
                      ['hospitality', 'Hospitality & Logistics'],
                    ] as const
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="p-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 space-y-1.5"
                    >
                      <p className="text-xs font-medium text-[#1E1614]">{label}</p>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="1"
                          min="0"
                          max="300"
                          value={draft.categorySplitWeights[key]}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              categorySplitWeights: {
                                ...prev.categorySplitWeights,
                                [key]: Number(e.target.value),
                              },
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                        <span className="text-xs text-[#5C4F47]">%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Functions & Vendors */}
          {editorTab === 'functions-vendors' && (
            <div className="space-y-5">
              <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="font-serif text-2xl text-[#1E1614] pb-3 border-b border-[#C59B27]/20">
                  Ceremonies &amp; Function Base Rates
                </h3>
                <div className="space-y-3">
                  {draft.functions.map((fn, idx) => (
                    <div
                      key={fn.id}
                      className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                    >
                      <p className="text-xs font-semibold text-[#1E1614] pb-2">
                        {fn.label}
                      </p>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47] mb-0.5">
                          Decor Base (₹ Lakhs)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={fn.decorLakhs}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              functions: prev.functions.map((item, i) =>
                                i === idx
                                  ? { ...item, decorLakhs: Number(e.target.value) }
                                  : item
                              ),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-wider text-[#5C4F47] mb-0.5">
                          Catering / Guest (₹ INR)
                        </label>
                        <input
                          type="number"
                          step="25"
                          min="0"
                          value={fn.cateringPerGuestINR}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              functions: prev.functions.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      cateringPerGuestINR: Number(e.target.value),
                                    }
                                  : item
                              ),
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4">
                <h3 className="font-serif text-2xl text-[#1E1614] pb-3 border-b border-[#C59B27]/20">
                  Vendor &amp; Discipline Base Pricing
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {VENDOR_FIELD_META.map((meta) => (
                    <div
                      key={meta.key}
                      className="p-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/30 space-y-1.5"
                    >
                      <label className="block text-[11px] font-medium text-[#1E1614]">
                        {meta.label}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step={meta.step}
                          min="0"
                          value={draft.vendors[meta.key]}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              vendors: {
                                ...prev.vendors,
                                [meta.key]: Number(e.target.value),
                              },
                            }))
                          }
                          className="w-full h-9 px-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                        <span className="text-[10px] text-[#5C4F47] whitespace-nowrap">
                          {meta.unit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Live Test Estimate Preview Card */}
        <div className="xl:col-span-4 xl:sticky xl:top-24 bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_14px_38px_-26px_rgba(30,22,20,0.2)]">
          <div className="pb-3 border-b border-[#C59B27]/25">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
              Instant Live Preview
            </p>
            <h3 className="font-serif text-2xl text-[#1E1614]">
              Test Estimate Preview
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={testDest}
              onChange={(e) => setTestDest(e.target.value)}
              aria-label="Test destination"
              className="col-span-2 h-9 px-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614]"
            >
              {draft.destinations.map((d) => (
                <option key={d.id} value={d.label}>
                  {d.label}
                </option>
              ))}
            </select>
            <select
              value={testVenueType}
              onChange={(e) => setTestVenueType(e.target.value)}
              aria-label="Test venue type"
              className="h-9 px-2 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614]"
            >
              {draft.venueTypes.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            <select
              value={testDecorTier}
              onChange={(e) => setTestDecorTier(e.target.value)}
              aria-label="Test decor tier"
              className="h-9 px-2 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614]"
            >
              {draft.decorTiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              value={testSeason}
              onChange={(e) => setTestSeason(e.target.value)}
              aria-label="Test season"
              className="col-span-2 h-9 px-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614]"
            >
              {draft.seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.modifierPercent >= 0 ? `+${s.modifierPercent}` : s.modifierPercent}%)
                </option>
              ))}
            </select>
            <div>
              <label className="block text-[10px] text-[#5C4F47] mb-0.5">Guests</label>
              <input
                type="number"
                min={50}
                max={1000}
                step={10}
                value={testGuests}
                onChange={(e) => setTestGuests(Math.max(50, Number(e.target.value)))}
                className="w-full h-9 px-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[#5C4F47] mb-0.5">Nights</label>
              <input
                type="number"
                min={1}
                max={5}
                value={testNights}
                onChange={(e) => setTestNights(Math.max(1, Number(e.target.value)))}
                className="w-full h-9 px-2.5 rounded-lg bg-[#FBF7F0] border border-[#C59B27]/40 text-xs tabular-nums text-[#1E1614]"
              />
            </div>
          </div>

          <div className="bg-[#F3EBE0] border border-[#C59B27]/45 p-4 rounded-xl flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#9E1B24] font-semibold">
                Tentative Total
              </p>
              <p className="text-[11px] text-[#5C4F47]">
                {testGuests} guests · {testNights}N · incl. {testEstimate.contingencyPercent}% buffer
              </p>
            </div>
            <p className="font-serif text-3xl text-[#9E1B24] font-medium tabular-nums">
              {formatBudgetLakhsOrCrores(testEstimate.totalLakhs)}
            </p>
          </div>

          <div className="space-y-2.5">
            {testEstimate.categories.map((cat) => (
              <div key={cat.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[#1E1614] truncate">{cat.label}</span>
                  <span className="tabular-nums text-[#5C4F47] shrink-0">
                    <strong className="text-[#1E1614]">
                      {formatBudgetLakhsOrCrores(cat.amountLakhs)}
                    </strong>{' '}
                    ({cat.sharePercent}%)
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#F3EBE0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#C59B27] rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(4, cat.sharePercent * 2.1))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
