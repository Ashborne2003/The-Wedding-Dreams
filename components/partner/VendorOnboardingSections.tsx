'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileSignature,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';

export interface VendorCategoryGroup {
  parent: string;
  items: readonly string[];
}

export const VENDOR_CATEGORY_GROUPS: readonly VendorCategoryGroup[] = [
  {
    parent: 'Decor, Lighting & Production',
    items: [
      'Wedding Decorator',
      'Haldi / Mehndi Decorator',
      'Cocktail / Ring Ceremony Decorator',
      'Theme Decor Specialist',
      'House Decor',
      'Glasshouse Vendor',
      'Chandeliers Vendor',
      'Designer Wedding Furniture',
      'Premium Light Vendors',
      'Fabricator',
    ],
  },
  {
    parent: 'Catering, Bar & Hospitality',
    items: [
      'Full Wedding Caterer',
      'Special Live Counters',
      'Premium International Fruit & Chaat Counter',
      'Mithai Counter',
      'Dry Catering',
      'Ice / Mineral Water Supplier',
      'Service Staff Provider',
      'Bar / Molecular Bar',
      'Liquor License Provider',
    ],
  },
  {
    parent: 'Entertainment, Music & Artists',
    items: [
      'DJ Setup / Artist',
      'LED Screen Vendor',
      'Live Band',
      'Premium Band',
      'Sufi Band',
      'Singer',
      'Dhol Players',
      'Anchor',
      'Choreographer',
      'Sound Engineer',
      'Folk Performers',
      'Bridal Entry Performers',
      'Barat Theme Performers',
      'International Artists',
    ],
  },
  {
    parent: 'Photography, Cinema & Technical',
    items: [
      'Photographer',
      'Cinematographer',
      'Drone Operator',
      'Candid Team',
      'Pre-Wedding Shoot Team',
      'Reel Creator (Instagram Edits)',
      'Same Day Edit Team',
      'Live Streaming Team',
      'LED Screen Operators',
      'Sound Console',
      'Backup Microphones',
      'Walkie-Talkies for Team',
    ],
  },
  {
    parent: 'Beauty, Bridal & Styling',
    items: [
      'Makeup Artist',
      'Hair Stylist',
      'Mehndi Artist',
      'Nail Technician',
      'Draping Artist',
      'Bridal Stylist',
      'Jewellery Rental',
    ],
  },
  {
    parent: 'Gifting, Stationery & Logistics',
    items: [
      'Hamper Curator',
      'Return Gift Supplier',
      'Packaging Vendor',
      'Calligrapher',
      'Wax Seal Supplier',
      'Welcome / Thank You Notes',
      'Tags / Key Jackets',
      'Guest Pickup Cars',
      'Luxury Car Rental (Bride/Groom Entry)',
      'Vintage Car Rental',
      'Bus Rental',
      'Valet Service',
    ],
  },
  {
    parent: 'Experiential, Safety & Infrastructure',
    items: [
      'Tattoo Artist (for Mehndi Event Vibe)',
      'Tarot Reader / Fun Zones',
      'Security Agency',
      'Bouncers',
      'Police Permissions',
      'Event License',
      'Fire Safety Team',
      'Private Fire Trucks',
      'Ambulance on Standby',
      'Electrician on Standby',
      'Plumber on Standby',
      'Genset',
      'Event Insurance Provider',
    ],
  },
];

export const VENDOR_SERVICEABLE_CITIES = [
  'Delhi NCR',
  'Udaipur',
  'Jaipur',
  'Jodhpur',
  'Jim Corbett',
  'Mussoorie',
  'Dehradun',
  'Pan-India / Destination Weddings',
] as const;

export const VENDOR_PACKAGE_PRICE_RANGES = [
  'Under ₹25,000',
  '₹25,000 – ₹75,000',
  '₹75,000 – ₹2,00,000',
  '₹2,00,000 – ₹5,00,000',
  '₹5,00,000+ (Ultra-Luxury)',
  'Custom / On Request',
] as const;

export interface VendorFormFieldsState {
  brandName: string;
  selectedSubcategories: string[];
  otherSubcategoryChecked: boolean;
  customSubcategory: string;
  serviceableCities: string[];
  customCityInput: string;
  address: string;
  priceRange: string;
  packageNote: string;
  contactName: string;
  designation: string;
  phone: string;
  email: string;
  portfolioLink: string;
}

export const INITIAL_VENDOR_FORM_FIELDS: VendorFormFieldsState = {
  brandName: '',
  selectedSubcategories: [],
  otherSubcategoryChecked: false,
  customSubcategory: '',
  serviceableCities: ['Delhi NCR'],
  customCityInput: '',
  address: '',
  priceRange: '₹75,000 – ₹2,00,000',
  packageNote: '',
  contactName: '',
  designation: '',
  phone: '',
  email: '',
  portfolioLink: '',
};

export function mapVendorStartingPriceINR(
  priceRange: string,
  packageNote: string
): number {
  const noteDigits = packageNote.replace(/[^0-9]/g, '');
  const parsedNote = Number(noteDigits);
  if (Number.isFinite(parsedNote) && parsedNote >= 1000) {
    return parsedNote;
  }
  if (priceRange.startsWith('Under')) return 20000;
  if (priceRange.includes('25,000')) return 25000;
  if (priceRange.includes('75,000')) return 75000;
  if (priceRange.includes('2,00,000')) return 200000;
  if (priceRange.includes('5,00,000+')) return 500000;
  return 100000;
}

export function deriveVendorPrimaryCategories(
  selectedSubcategories: string[]
): string[] {
  const parents: string[] = [];
  for (const group of VENDOR_CATEGORY_GROUPS) {
    if (group.items.some((item) => selectedSubcategories.includes(item))) {
      parents.push(group.parent);
    }
  }
  return parents.length > 0 ? parents : ['Custom Wedding Craft'];
}

export function VendorOnboardingPrimarySections({
  vendorForm,
  setVendorForm,
}: {
  vendorForm: VendorFormFieldsState;
  setVendorForm: React.Dispatch<React.SetStateAction<VendorFormFieldsState>>;
}) {
  const [subSearch, setSubSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'Decor, Lighting & Production': true,
    'Catering, Bar & Hospitality': true,
  });

  const toggleGroup = (parent: string) => {
    setExpandedGroups((prev) => ({ ...prev, [parent]: !prev[parent] }));
  };

  const toggleSubcategory = (sub: string) => {
    setVendorForm((prev) => {
      const exists = prev.selectedSubcategories.includes(sub);
      return {
        ...prev,
        selectedSubcategories: exists
          ? prev.selectedSubcategories.filter((s) => s !== sub)
          : [...prev.selectedSubcategories, sub],
      };
    });
  };

  const toggleCity = (city: string) => {
    setVendorForm((prev) => {
      const exists = prev.serviceableCities.includes(city);
      return {
        ...prev,
        serviceableCities: exists
          ? prev.serviceableCities.filter((c) => c !== city)
          : [...prev.serviceableCities, city],
      };
    });
  };

  const handleAddCustomCity = () => {
    const clean = vendorForm.customCityInput.trim();
    if (!clean) return;
    if (!vendorForm.serviceableCities.includes(clean)) {
      setVendorForm((p) => ({
        ...p,
        serviceableCities: [...p.serviceableCities, clean],
        customCityInput: '',
      }));
    } else {
      setVendorForm((p) => ({ ...p, customCityInput: '' }));
    }
  };

  const filteredGroups = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return VENDOR_CATEGORY_GROUPS;
    return VENDOR_CATEGORY_GROUPS.map((group) => ({
      parent: group.parent,
      items: group.items.filter(
        (item) =>
          item.toLowerCase().includes(q) ||
          group.parent.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [subSearch]);

  return (
    <>
      {/* SECTION 1: Brand Identity & Multi-Select Vendor Categories */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            01 · Brand Identity &amp; Multi-Select Vendor Categories
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Studio Brand &amp; Services Offered
          </h2>
        </div>

        <div>
          <label
            htmlFor="vendor-brand-name"
            className="block text-xs font-medium text-[#1E1614] mb-1.5"
          >
            Brand Name / Business Name *
          </label>
          <input
            id="vendor-brand-name"
            type="text"
            required
            value={vendorForm.brandName}
            onChange={(e) =>
              setVendorForm((p) => ({ ...p, brandName: e.target.value }))
            }
            placeholder="e.g., Zari & Marigold Couture Decor"
            className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
          />
        </div>

        {/* Searchable Grouped Subcategories */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#1E1614]">
              Primary Vendor Category &amp; Subcategories (Select all that apply) *
            </span>
            <span className="text-[11px] text-[#9E1B24] font-medium tabular-nums">
              {vendorForm.selectedSubcategories.length +
                (vendorForm.otherSubcategoryChecked &&
                vendorForm.customSubcategory.trim()
                  ? 1
                  : 0)}{' '}
              selected
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#C59B27] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={subSearch}
              onChange={(e) => setSubSearch(e.target.value)}
              placeholder="Quick search any service (e.g., Choreographer, Sufi Band, Photographer, Makeup)..."
              className="w-full h-10 pl-10 pr-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs sm:text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div className="space-y-2.5">
            {filteredGroups.map((group) => {
              const isOpen =
                Boolean(subSearch.trim()) ||
                Boolean(expandedGroups[group.parent]);
              const selectedInGroup = group.items.filter((i) =>
                vendorForm.selectedSubcategories.includes(i)
              ).length;

              return (
                <div
                  key={group.parent}
                  className="border border-[#C59B27]/35 bg-[#FBF7F0]/70 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.parent)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F3EBE0]/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-serif text-base sm:text-lg text-[#1E1614] font-medium truncate">
                        {group.parent}
                      </span>
                      {selectedInGroup > 0 && (
                        <span className="px-2 py-0.5 bg-[#9E1B24] text-[#FFFDF9] text-[10px] font-medium rounded-full tabular-nums">
                          {selectedInGroup}
                        </span>
                      )}
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#5C4F47] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#5C4F47] shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 flex flex-wrap gap-2 border-t border-[#C59B27]/20">
                      {group.items.map((item) => {
                        const active =
                          vendorForm.selectedSubcategories.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleSubcategory(item)}
                            className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                              active
                                ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                                : 'bg-[#FFFDF9] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                            }`}
                          >
                            {active && (
                              <Check className="w-3 h-3 text-[#F3DF99]" />
                            )}
                            <span>{item}</span>
                          </button>
                        );
                      })}
                      {group.parent ===
                        'Experiential, Safety & Infrastructure' && (
                        <button
                          type="button"
                          onClick={() =>
                            setVendorForm((p) => ({
                              ...p,
                              otherSubcategoryChecked:
                                !p.otherSubcategoryChecked,
                            }))
                          }
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                            vendorForm.otherSubcategoryChecked
                              ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                              : 'border-dashed border-[#C59B27] bg-[#FFFDF9] text-[#7A1620] hover:bg-[#F3EBE0]'
                          }`}
                        >
                          {vendorForm.otherSubcategoryChecked && (
                            <Check className="w-3 h-3 text-[#F3DF99]" />
                          )}
                          <span>Other</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {vendorForm.otherSubcategoryChecked && (
            <input
              type="text"
              value={vendorForm.customSubcategory}
              onChange={(e) =>
                setVendorForm((p) => ({
                  ...p,
                  customSubcategory: e.target.value,
                }))
              }
              placeholder="Specify custom vendor service / category..."
              className="w-full max-w-md h-10 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          )}
        </div>
      </div>

      {/* SECTION 2: Serviceable Locations, Address & Package Pricing */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            02 · Serviceable Locations, Address &amp; Package Pricing
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Cities Covered, Studio Address &amp; Tariff
          </h2>
        </div>

        {/* Serviceable Locations Multi-Select */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Serviceable Locations / Cities *
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              ...VENDOR_SERVICEABLE_CITIES,
              ...vendorForm.serviceableCities.filter(
                (c) =>
                  !(VENDOR_SERVICEABLE_CITIES as readonly string[]).includes(c)
              ),
            ].map((city) => {
              const active = vendorForm.serviceableCities.includes(city);
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => toggleCity(city)}
                  className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                    active
                      ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                      : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                  }`}
                >
                  {active ? (
                    <Check className="w-3 h-3 text-[#F3DF99]" />
                  ) : (
                    <MapPin className="w-3 h-3 text-[#C59B27]" />
                  )}
                  <span>{city}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 pt-1 max-w-md">
            <input
              type="text"
              value={vendorForm.customCityInput}
              onChange={(e) =>
                setVendorForm((p) => ({ ...p, customCityInput: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomCity();
                }
              }}
              placeholder="Add another city (e.g., Goa, Mumbai, Chandigarh)..."
              className="flex-1 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
            <button
              type="button"
              onClick={handleAddCustomCity}
              className="px-3.5 h-9 rounded-xl bg-[#7A1620] text-[#FFFDF9] text-xs font-medium hover:bg-[#5F1018] cursor-pointer"
            >
              Add City
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="vendor-address"
            className="block text-xs font-medium text-[#1E1614] mb-1.5"
          >
            Complete Business / Studio Address *
          </label>
          <textarea
            id="vendor-address"
            rows={3}
            required
            value={vendorForm.address}
            onChange={(e) =>
              setVendorForm((p) => ({ ...p, address: e.target.value }))
            }
            placeholder="Studio / office number, street, locality, city, pin code..."
            className="w-full p-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
          />
        </div>

        {/* Starting Package / Price Estimate */}
        <div className="space-y-3">
          <span className="block text-xs font-medium text-[#1E1614]">
            Starting Package / Price Estimate *
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {VENDOR_PACKAGE_PRICE_RANGES.map((opt) => {
              const active = vendorForm.priceRange === opt;
              return (
                <label
                  key={opt}
                  className={`flex items-center gap-2.5 p-3 border text-xs cursor-pointer transition-colors rounded-xl ${
                    active
                      ? 'bg-[#9E1B24]/8 border-[#9E1B24] text-[#1E1614] font-medium'
                      : 'bg-[#FBF7F0] border-[#C59B27]/35 text-[#5C4F47] hover:border-[#C59B27]'
                  }`}
                >
                  <input
                    type="radio"
                    name="vendor-package-price"
                    checked={active}
                    onChange={() =>
                      setVendorForm((p) => ({ ...p, priceRange: opt }))
                    }
                    className="accent-[#9E1B24] shrink-0"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>

          <input
            type="text"
            value={vendorForm.packageNote}
            onChange={(e) =>
              setVendorForm((p) => ({ ...p, packageNote: e.target.value }))
            }
            placeholder="Exact Starting Price or Package Note (Optional, e.g. ₹45,000 per event)"
            className="w-full max-w-xl h-10 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs sm:text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
          />
        </div>
      </div>

      {/* SECTION 3: Authorized Contact & Portfolio Links */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            03 · Authorized Contact &amp; Portfolio Links
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Direct Lead Contact &amp; Digital Presence
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="vendor-contact-name"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Authorized Contact Person Full Name *
            </label>
            <input
              id="vendor-contact-name"
              type="text"
              required
              value={vendorForm.contactName}
              onChange={(e) =>
                setVendorForm((p) => ({ ...p, contactName: e.target.value }))
              }
              placeholder="Full name"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="vendor-designation"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Designation *
            </label>
            <input
              id="vendor-designation"
              type="text"
              required
              value={vendorForm.designation}
              onChange={(e) =>
                setVendorForm((p) => ({ ...p, designation: e.target.value }))
              }
              placeholder="e.g., Founder / Proprietor / Partner / Creative Director"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="vendor-phone"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Official Mobile / WhatsApp Number (For Direct Client Leads) *
            </label>
            <input
              id="vendor-phone"
              type="tel"
              required
              value={vendorForm.phone}
              onChange={(e) =>
                setVendorForm((p) => ({ ...p, phone: e.target.value }))
              }
              placeholder="98712 XXXXX"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="vendor-email"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Official Email ID *
            </label>
            <input
              id="vendor-email"
              type="email"
              required
              value={vendorForm.email}
              onChange={(e) =>
                setVendorForm((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="studio@yourbrand.in"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="vendor-portfolio-link"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Instagram Handle / Website / Portfolio Link (Optional)
            </label>
            <input
              id="vendor-portfolio-link"
              type="text"
              value={vendorForm.portfolioLink}
              onChange={(e) =>
                setVendorForm((p) => ({ ...p, portfolioLink: e.target.value }))
              }
              placeholder="https://instagram.com/yourstudio or https://..."
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>
        </div>
      </div>
    </>
  );
}

export function VendorOnboardingConsentBox({
  consentAccepted,
  onConsentChange,
  digitalSignature,
  onSignatureChange,
  brandName,
}: {
  consentAccepted: boolean;
  onConsentChange: (checked: boolean) => void;
  digitalSignature: string;
  onSignatureChange: (value: string) => void;
  brandName: string;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 border border-[#C59B27]/60 bg-[#FFFDF9] flex items-center justify-center shrink-0 rounded-xl">
          <FileSignature className="w-5 h-5 text-[#9E1B24]" strokeWidth={1.6} />
        </div>
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            05 · Vendor Terms &amp; Conditions + Digital Consent
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Official Vendor Listing &amp; Legal Consent
          </h2>
        </div>
      </div>

      {/* Exact 8-Clause Scrollable Legal Box (No Scroll Trap) */}
      <div
        onWheel={(e) => {
          const el = e.currentTarget;
          const atTop = el.scrollTop <= 0;
          const atBottom =
            el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
          if ((e.deltaY > 0 && !atBottom) || (e.deltaY < 0 && !atTop)) {
            e.stopPropagation();
          }
        }}
        className="max-h-72 overflow-y-auto bg-[#FBF7F0] border border-[#7A1620]/20 rounded-xl p-5 text-sm leading-relaxed text-[#1E1614] space-y-3"
      >
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#7A1620] font-semibold">
          <ShieldCheck className="w-4 h-4 text-[#C59B27]" />
          <span>Terms &amp; Conditions for Vendor Onboarding</span>
        </div>
        <ol className="space-y-2.5 list-decimal pl-5">
          <li>
            <strong>Express Consent for Listing &amp; Business Facilitation:</strong>{' '}
            The Vendor voluntarily grants explicit permission to &ldquo;The
            Wedding Dreams&rdquo; to list, display, and promote the Vendor&apos;s
            brand name, service categories, and portfolio on its website and
            mobile applications, and to facilitate business inquiries from
            prospective wedding clients.
          </li>
          <li>
            <strong>Portfolio Ownership &amp; Intellectual Property Rights:</strong>{' '}
            The Vendor retains 100% ownership of their brand name, logo, and
            creative works. By sharing portfolio photographs, videos, or reels,
            the Vendor grants &ldquo;The Wedding Dreams®&rdquo; a non-exclusive,
            royalty-free, revocable license to showcase these assets on its
            platform. The Vendor warrants that all submitted media is original
            and free from third-party copyright claims.
          </li>
          <li>
            <strong>Accuracy of Packages, Pricing &amp; Availability:</strong>{' '}
            The Vendor shall ensure that all starting prices, rental terms,
            service inclusions, and city availability shared for listing are
            accurate and honest.
          </li>
          <li>
            <strong>
              Independent Service Provider &amp; Direct Client Contracts:
            </strong>{' '}
            The Vendor operates strictly as an independent business entity and
            not as an employee, agent, or sub-contractor of &ldquo;The Wedding
            Dreams&rdquo;. All service bookings, advance payments, GST/tax
            compliance, and contract executions occur directly between the
            Vendor and the end client.
          </li>
          <li>
            <strong>
              Service Quality, Product/Rental Liability &amp; Indemnification:
            </strong>{' '}
            The Vendor is solely responsible for the quality, hygiene, safety,
            timely delivery, and performance of their services or products
            (including photography deliverables, makeup/skin safety, catering
            food standards, bridal/groom wear fittings, rental deposits, and
            event-day punctuality). The Vendor agrees to indemnify and hold
            harmless &ldquo;The Wedding Dreams®&rdquo;, its founders, and
            developers against any client complaints, damages, copyright
            disputes, or legal claims arising out of the Vendor&apos;s services
            or conduct.
          </li>
          <li>
            <strong>
              Full Vendor Control — Right to Edit, Suspend, or Delist:
            </strong>{' '}
            The Vendor retains full authority over their listing and may request
            profile updates or permanent removal at any time via written notice
            to The Wedding Dreams® (+91 98712 11995), which will be processed
            within 7 working days.
          </li>
          <li>
            <strong>Lead Confidentiality &amp; Data Privacy:</strong> Client
            contact details and wedding inquiries shared through &ldquo;The
            Wedding Dreams&rdquo; shall be used strictly for legitimate wedding
            business proposals under Indian data protection laws.
          </li>
          <li>
            <strong>Governing Law &amp; Exclusive Jurisdiction:</strong> This
            Agreement shall be governed by the laws of India, with exclusive
            jurisdiction of the courts in New Delhi, India.
          </li>
        </ol>
      </div>

      {/* Consent Checkbox */}
      <label className="flex items-start gap-3 bg-[#FFFDF9] border border-[#C59B27]/45 p-4 rounded-xl cursor-pointer select-none">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(e) => onConsentChange(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-[#9E1B24] cursor-pointer shrink-0"
        />
        <span className="text-xs sm:text-sm font-medium text-[#1E1614] leading-relaxed">
          I have read and agree to the Vendor Terms &amp; Conditions and
          authorize The Wedding Dreams® to list and showcase our brand. *
        </span>
      </label>

      {/* Authorized Signatory Full Legal Name + Calligraphic Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 space-y-2">
          <label
            htmlFor="vendor-digital-signature"
            className="block text-xs font-medium text-[#1E1614]"
          >
            Authorized Signatory Full Legal Name (Digital Signature) *
          </label>
          <input
            id="vendor-digital-signature"
            type="text"
            required
            value={digitalSignature}
            onChange={(e) => onSignatureChange(e.target.value)}
            placeholder="Type your Full Legal Name to sign..."
            className="w-full h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
          />
          <p className="text-[11px] text-[#5C4F47] leading-relaxed">
            Typing your full legal name executes a binding electronic signature
            for {brandName.trim() || 'your studio'}.
          </p>
        </div>

        <div className="lg:col-span-6 bg-[#FFFDF9] border border-[#C59B27]/55 p-4 flex flex-col justify-between min-h-[116px] rounded-2xl">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#5C4F47]">
            <span>Calligraphic Signature Preview</span>
            <span className="text-[#C59B27]">
              {new Date().toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>
          <div className="py-2 border-b border-[#C59B27]/35 min-h-[52px] flex items-end">
            {digitalSignature.trim() ? (
              <span className="font-signature text-4xl text-[#1E1614] leading-none break-all">
                {digitalSignature}
              </span>
            ) : (
              <span className="font-serif italic text-base text-[#5C4F47]/55">
                Your digital signature will appear here...
              </span>
            )}
          </div>
          <p className="text-[10px] text-[#5C4F47] pt-1.5">
            Authorized Signatory · {brandName.trim() || 'Vendor Partner'}
          </p>
        </div>
      </div>
    </div>
  );
}
