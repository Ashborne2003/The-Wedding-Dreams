'use client';

import React, { useRef, useState } from 'react';
import {
  Check,
  FileSignature,
  FileText,
  Loader2,
  MapPin,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { uploadResumeToCloud } from '@/lib/cloud-media';

export const VENUE_ONBOARDING_CATEGORIES = [
  'Luxury Wedding Lawn',
  'Luxury Wedding Farmhouse',
  'Luxury Private Villas for Weddings',
  'Luxury Wedding Resorts',
  'Luxury 5-Star Hotels & Wedding Banquets',
  'Luxury Destination Wedding Venues',
  'Luxury Banquet Halls',
  'Small Party Halls',
] as const;

export const VENUE_ONBOARDING_CITIES = [
  'Delhi NCR',
  'South Delhi',
  'Chhatarpur, Delhi',
  'Bandh Road, Chhatarpur (Delhi)',
  'Church Road, Vasant Kunj (Delhi)',
  'Aerocity, Delhi',
  'Udaipur, Rajasthan',
  'Jaipur, Rajasthan',
  'Jodhpur, Rajasthan',
  'Neemrana, Rajasthan',
  'Jim Corbett, Uttarakhand',
  'Mussoorie, Uttarakhand',
  'Dehradun',
] as const;

export const VENUE_GUEST_CAPACITIES = [
  'Up to 150 Guests (Intimate / Small Gatherings)',
  '150 – 300 Guests',
  '300 – 600 Guests',
  '600 – 1000 Guests',
  '1000+ Guests',
] as const;

export const VENUE_EVENT_SPACES = [
  'Indoor Banquet Hall',
  'Outdoor Lush Lawn',
  'Poolside Area',
  'Terrace / Rooftop',
  'Convention / Exhibition Space',
] as const;

export const VENUE_ROOM_INVENTORIES = [
  'No Rooms Available (Event Space Only)',
  '1 – 15 Rooms (Boutique / Villa Stay)',
  '15 – 40 Rooms',
  '40 – 80 Rooms',
  '80+ Rooms (Full Residential Wedding Property)',
] as const;

export const VENUE_PER_PLATE_RANGES = [
  '₹1,500 – ₹2,500 per plate',
  '₹2,500 – ₹4,000 per plate',
  '₹4,000 – ₹6,000 per plate',
  '₹6,000+ per plate (Ultra-Luxury)',
  'Rental Only (Venue Space Without Catering)',
] as const;

export const VENUE_CATERING_POLICIES = [
  'In-House Catering Only',
  'Outside Catering Allowed',
  'Both In-House & Empaneled Caterers Available',
  'No In-House Catering (Venue Space Only)',
] as const;

export const VENUE_DECOR_ALCOHOL_POLICIES = [
  'In-House Decorators Only',
  'Outside Decorators Allowed (With Royalty/Charges)',
  'Outside Decorators Allowed (No Extra Charges)',
  'In-House Liquor License Available',
  'BYOB (Bring Your Own Booze) / Corkage Allowed',
] as const;

export const VENUE_PARKING_OPTIONS = [
  'Valet Parking Available (100+ Cars)',
  'Valet Parking Available (Up to 100 Cars)',
  'Self-Parking Space Available',
] as const;

export interface VenueFormFieldsState {
  propertyName: string;
  categories: string[];
  otherCategoryChecked: boolean;
  customCategory: string;
  city: string;
  customCity: string;
  address: string;
  googleMapsLink: string;
  contactNameAndDesignation: string;
  phone: string;
  email: string;
  socialOrWebsiteLink: string;
  guestCapacityOption: string;
  eventSpaces: string[];
  otherSpaceChecked: boolean;
  customSpace: string;
  roomInventory: string;
  perPlateOption: string;
  customPerPlatePrice: string;
  cateringPolicy: string;
  decorAndAlcoholPolicies: string[];
  parkingAndValet: string[];
  brochurePdfUrl: string;
  brochureFileName: string;
}

export const INITIAL_VENUE_FORM_FIELDS: VenueFormFieldsState = {
  propertyName: '',
  categories: ['Luxury Wedding Farmhouse'],
  otherCategoryChecked: false,
  customCategory: '',
  city: 'Delhi NCR',
  customCity: '',
  address: '',
  googleMapsLink: '',
  contactNameAndDesignation: '',
  phone: '',
  email: '',
  socialOrWebsiteLink: '',
  guestCapacityOption: '300 – 600 Guests',
  eventSpaces: ['Outdoor Lush Lawn'],
  otherSpaceChecked: false,
  customSpace: '',
  roomInventory: '15 – 40 Rooms',
  perPlateOption: '₹2,500 – ₹4,000 per plate',
  customPerPlatePrice: '',
  cateringPolicy: 'Both In-House & Empaneled Caterers Available',
  decorAndAlcoholPolicies: [],
  parkingAndValet: ['Valet Parking Available (100+ Cars)'],
  brochurePdfUrl: '',
  brochureFileName: '',
};

export function mapVenueGuestRange(option: string): { min: number; max: number } {
  if (option.startsWith('Up to 150')) return { min: 50, max: 150 };
  if (option.startsWith('150')) return { min: 150, max: 300 };
  if (option.startsWith('300')) return { min: 300, max: 600 };
  if (option.startsWith('600')) return { min: 600, max: 1000 };
  if (option.startsWith('1000+')) return { min: 1000, max: 2500 };
  return { min: 150, max: 600 };
}

export function mapVenueStartingLakhs(option: string, customText: string): number {
  if (option.includes('1,500')) return 8;
  if (option.includes('2,500')) return 14;
  if (option.includes('4,000')) return 22;
  if (option.includes('6,000+')) return 35;
  if (option.startsWith('Rental Only')) return 12;
  const digits = customText.replace(/[^0-9.]/g, '');
  const parsed = Number(digits);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed > 500 ? Math.max(1, Math.round(parsed / 100000)) : parsed;
  }
  return 15;
}

interface VenueSectionsProps {
  venueForm: VenueFormFieldsState;
  setVenueForm: React.Dispatch<React.SetStateAction<VenueFormFieldsState>>;
}

export function VenueOnboardingPrimarySections({
  venueForm,
  setVenueForm,
}: VenueSectionsProps) {
  const toggleMulti = (
    key: 'categories' | 'eventSpaces' | 'decorAndAlcoholPolicies' | 'parkingAndValet',
    val: string
  ) => {
    setVenueForm((prev) => {
      const list = prev[key];
      const exists = list.includes(val);
      return {
        ...prev,
        [key]: exists ? list.filter((i) => i !== val) : [...list, val],
      };
    });
  };

  return (
    <>
      {/* SECTION 1: Venue Identity & Location */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            01 · Venue Identity &amp; Location
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Property Name, Categories &amp; Address
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="venue-property-name"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Venue / Property Name *
            </label>
            <input
              id="venue-property-name"
              type="text"
              required
              value={venueForm.propertyName}
              onChange={(e) =>
                setVenueForm((p) => ({ ...p, propertyName: e.target.value }))
              }
              placeholder="e.g., Suryagarh Heritage Courtyard"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="venue-city-region"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              City / Region *
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-[#C59B27] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <CustomSelect
                id="venue-city-region"
                value={venueForm.city}
                onValueChange={(value) =>
                  setVenueForm((p) => ({ ...p, city: value }))
                }
                className="h-11 pl-8 text-xs sm:text-sm"
              >
                {VENUE_ONBOARDING_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
                <option value="__other__">Other (Specify)</option>
              </CustomSelect>
            </div>
            {venueForm.city === '__other__' && (
              <input
                type="text"
                value={venueForm.customCity}
                onChange={(e) =>
                  setVenueForm((p) => ({ ...p, customCity: e.target.value }))
                }
                placeholder="Specify city / destination (e.g., Goa, Mumbai, Shimla)"
                className="mt-2 w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
              />
            )}
          </div>
        </div>

        {/* Venue Category Multi-Select */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Venue Category (Select all that apply) *
          </span>
          <div className="flex flex-wrap gap-2">
            {VENUE_ONBOARDING_CATEGORIES.map((cat) => {
              const active = venueForm.categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleMulti('categories', cat)}
                  className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                    active
                      ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                      : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                  }`}
                >
                  {active && <Check className="w-3 h-3 text-[#F3DF99]" />}
                  <span>{cat}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setVenueForm((p) => ({
                  ...p,
                  otherCategoryChecked: !p.otherCategoryChecked,
                }))
              }
              className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                venueForm.otherCategoryChecked
                  ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                  : 'border-dashed border-[#C59B27] bg-[#FBF7F0] text-[#7A1620] hover:bg-[#F3EBE0]'
              }`}
            >
              {venueForm.otherCategoryChecked && (
                <Check className="w-3 h-3 text-[#F3DF99]" />
              )}
              <span>Other</span>
            </button>
          </div>
          {venueForm.otherCategoryChecked && (
            <input
              type="text"
              value={venueForm.customCategory}
              onChange={(e) =>
                setVenueForm((p) => ({ ...p, customCategory: e.target.value }))
              }
              placeholder="Specify custom venue category (e.g., Heritage Haveli)"
              className="mt-2 w-full max-w-md h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="venue-address"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Complete Venue Address *
            </label>
            <textarea
              id="venue-address"
              rows={3}
              required
              value={venueForm.address}
              onChange={(e) =>
                setVenueForm((p) => ({ ...p, address: e.target.value }))
              }
              placeholder="Plot / Estate number, street, landmark, pin code..."
              className="w-full p-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="venue-maps-link"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Google Maps Link (Optional / Recommended)
            </label>
            <input
              id="venue-maps-link"
              type="url"
              value={venueForm.googleMapsLink}
              onChange={(e) =>
                setVenueForm((p) => ({ ...p, googleMapsLink: e.target.value }))
              }
              placeholder="https://maps.google.com/..."
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
            <p className="text-[11px] text-[#5C4F47] mt-1.5">
              Helps our venue scouting team verify exact location &amp; approach road.
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 2: Contact & Digital Presence */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            02 · Contact &amp; Digital Presence
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Authorized Representative &amp; Links
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="venue-contact-person"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Contact Person Name &amp; Designation *
            </label>
            <input
              id="venue-contact-person"
              type="text"
              required
              value={venueForm.contactNameAndDesignation}
              onChange={(e) =>
                setVenueForm((p) => ({
                  ...p,
                  contactNameAndDesignation: e.target.value,
                }))
              }
              placeholder="e.g., Arjun Rathore — General Manager / Owner"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="venue-phone"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Primary Phone / WhatsApp Number (10-digit) *
            </label>
            <input
              id="venue-phone"
              type="tel"
              required
              value={venueForm.phone}
              onChange={(e) =>
                setVenueForm((p) => ({ ...p, phone: e.target.value }))
              }
              placeholder="98712 XXXXX"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="venue-email"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Official Email ID *
            </label>
            <input
              id="venue-email"
              type="email"
              required
              value={venueForm.email}
              onChange={(e) =>
                setVenueForm((p) => ({ ...p, email: e.target.value }))
              }
              placeholder="events@yourproperty.in"
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>

          <div>
            <label
              htmlFor="venue-social-web"
              className="block text-xs font-medium text-[#1E1614] mb-1.5"
            >
              Instagram / Website Link (Optional)
            </label>
            <input
              id="venue-social-web"
              type="text"
              value={venueForm.socialOrWebsiteLink}
              onChange={(e) =>
                setVenueForm((p) => ({
                  ...p,
                  socialOrWebsiteLink: e.target.value,
                }))
              }
              placeholder="https://instagram.com/yourvenue or https://..."
              className="w-full h-11 px-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* SECTION 3: Capacity, Spaces & Pricing */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-7">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            03 · Capacity, Spaces &amp; Pricing
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Gathering Size, Rooms &amp; Per-Plate Estimates
          </h2>
        </div>

        {/* 3.1 Maximum Guest Capacity (Radio Buttons) */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Maximum Guest Capacity (Floating / Gathering) *
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {VENUE_GUEST_CAPACITIES.map((opt) => {
              const active = venueForm.guestCapacityOption === opt;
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
                    name="venue-guest-capacity"
                    checked={active}
                    onChange={() =>
                      setVenueForm((p) => ({ ...p, guestCapacityOption: opt }))
                    }
                    className="accent-[#9E1B24] shrink-0"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* 3.2 Event Spaces Available (Multi-Select Checkboxes) */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Event Spaces Available at Venue *
          </span>
          <div className="flex flex-wrap gap-2">
            {VENUE_EVENT_SPACES.map((space) => {
              const active = venueForm.eventSpaces.includes(space);
              return (
                <button
                  key={space}
                  type="button"
                  onClick={() => toggleMulti('eventSpaces', space)}
                  className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                    active
                      ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                      : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                  }`}
                >
                  {active && <Check className="w-3 h-3 text-[#F3DF99]" />}
                  <span>{space}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setVenueForm((p) => ({
                  ...p,
                  otherSpaceChecked: !p.otherSpaceChecked,
                }))
              }
              className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                venueForm.otherSpaceChecked
                  ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                  : 'border-dashed border-[#C59B27] bg-[#FBF7F0] text-[#7A1620] hover:bg-[#F3EBE0]'
              }`}
            >
              {venueForm.otherSpaceChecked && (
                <Check className="w-3 h-3 text-[#F3DF99]" />
              )}
              <span>Other</span>
            </button>
          </div>
          {venueForm.otherSpaceChecked && (
            <input
              type="text"
              value={venueForm.customSpace}
              onChange={(e) =>
                setVenueForm((p) => ({ ...p, customSpace: e.target.value }))
              }
              placeholder="Specify additional event space..."
              className="mt-2 w-full max-w-md h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          )}
        </div>

        {/* 3.3 Total Rooms / Suites (Radio Buttons) */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Total Number of Rooms / Suites Available for Stay *
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {VENUE_ROOM_INVENTORIES.map((opt) => {
              const active = venueForm.roomInventory === opt;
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
                    name="venue-room-inventory"
                    checked={active}
                    onChange={() =>
                      setVenueForm((p) => ({ ...p, roomInventory: opt }))
                    }
                    className="accent-[#9E1B24] shrink-0"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* 3.4 Starting Per-Plate Price Range (Radio Buttons + Other) */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Starting Per-Plate Price Range (Veg / Non-Veg Approx.) *
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[...VENUE_PER_PLATE_RANGES, 'Other'].map((opt) => {
              const active = venueForm.perPlateOption === opt;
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
                    name="venue-per-plate"
                    checked={active}
                    onChange={() =>
                      setVenueForm((p) => ({ ...p, perPlateOption: opt }))
                    }
                    className="accent-[#9E1B24] shrink-0"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
          {venueForm.perPlateOption === 'Other' && (
            <input
              type="text"
              value={venueForm.customPerPlatePrice}
              onChange={(e) =>
                setVenueForm((p) => ({
                  ...p,
                  customPerPlatePrice: e.target.value,
                }))
              }
              placeholder="Specify custom per-plate or land/venue rental quote (e.g., ₹18 Lakhs/day rental)..."
              className="mt-2 w-full max-w-lg h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#9E1B24] rounded-xl"
            />
          )}
        </div>
      </div>

      {/* SECTION 4: Policies & Facilities */}
      <div className="p-6 sm:p-8 lg:p-10 space-y-7">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            04 · Policies &amp; Facilities
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Catering, Decor, Alcohol &amp; Parking Terms
          </h2>
        </div>

        {/* 4.1 Catering Policy (Radio Buttons) */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Catering Policy *
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VENUE_CATERING_POLICIES.map((opt) => {
              const active = venueForm.cateringPolicy === opt;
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
                    name="venue-catering-policy"
                    checked={active}
                    onChange={() =>
                      setVenueForm((p) => ({ ...p, cateringPolicy: opt }))
                    }
                    className="accent-[#9E1B24] shrink-0"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* 4.2 Decor & Alcohol Policy (Multi-Select Checkboxes) */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Decor &amp; Alcohol Policy (Select all that apply) *
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VENUE_DECOR_ALCOHOL_POLICIES.map((policy) => {
              const active = venueForm.decorAndAlcoholPolicies.includes(policy);
              return (
                <label
                  key={policy}
                  className={`flex items-center gap-2.5 p-3 border text-xs cursor-pointer transition-colors rounded-xl ${
                    active
                      ? 'bg-[#9E1B24]/8 border-[#9E1B24] text-[#1E1614] font-medium'
                      : 'bg-[#FBF7F0] border-[#C59B27]/35 text-[#5C4F47] hover:border-[#C59B27]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() =>
                      toggleMulti('decorAndAlcoholPolicies', policy)
                    }
                    className="accent-[#9E1B24] shrink-0"
                  />
                  <span>{policy}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* 4.3 Parking Capacity & Valet Service (Multi-Select Checkboxes) */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-[#1E1614]">
            Parking Capacity &amp; Valet Service *
          </span>
          <div className="flex flex-wrap gap-2.5">
            {VENUE_PARKING_OPTIONS.map((opt) => {
              const active = venueForm.parkingAndValet.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleMulti('parkingAndValet', opt)}
                  className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer inline-flex items-center gap-1.5 rounded-xl ${
                    active
                      ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                      : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                  }`}
                >
                  {active && <Check className="w-3 h-3 text-[#F3DF99]" />}
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

export function VenueBrochureUploadField({
  brochurePdfUrl,
  brochureFileName,
  onChange,
}: {
  brochurePdfUrl: string;
  brochureFileName: string;
  onChange: (url: string, fileName: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Please upload your Venue Brochure as a .pdf file.');
      return;
    }
    const maxBrochureBytes = 10 * 1024 * 1024;
    if (file.size > maxBrochureBytes) {
      setUploadError('Brochure PDF must be 10 MB or smaller (Max 1 file, up to 10 MB).');
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      const result = await uploadResumeToCloud(file, {
        maxBytes: maxBrochureBytes,
        folder: 'brochures',
      });
      onChange(result.url, result.fileName);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload PDF brochure.'
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="bg-[#FBF7F0] border border-[#C59B27]/40 p-4 rounded-2xl space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#1E1614] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#9E1B24]" />
            <span>Venue Brochure (PDF, Optional)</span>
          </p>
          <p className="text-[11px] text-[#5C4F47] mt-0.5">
            Max 1 file · up to 10 MB (.pdf) — floorplans, tariff card, or wedding fact sheet.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="hidden"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="px-3.5 py-2 bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 rounded-xl cursor-pointer disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9E1B24]" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-[#9E1B24]" />
            )}
            <span>
              {uploading
                ? 'Uploading PDF...'
                : brochurePdfUrl
                ? 'Replace PDF'
                : 'Upload PDF Brochure'}
            </span>
          </button>

          {brochurePdfUrl && (
            <button
              type="button"
              onClick={() => onChange('', '')}
              aria-label="Remove brochure PDF"
              className="p-2 border border-[#9E1B24]/35 text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] rounded-xl cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {brochurePdfUrl && (
        <p className="text-xs text-[#1E1614] bg-[#FFFDF9] border border-[#C59B27]/35 px-3 py-2 rounded-xl flex items-center justify-between gap-2">
          <span className="truncate font-medium">
            Attached: {brochureFileName || 'venue-brochure.pdf'}
          </span>
          <a
            href={brochurePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#9E1B24] hover:underline shrink-0"
          >
            View PDF
          </a>
        </p>
      )}

      {uploadError && (
        <p className="text-xs text-[#9E1B24] font-medium">{uploadError}</p>
      )}
    </div>
  );
}

export function VenueOnboardingConsentBox({
  consentAccepted,
  onConsentChange,
  digitalSignature,
  onSignatureChange,
  propertyName,
}: {
  consentAccepted: boolean;
  onConsentChange: (checked: boolean) => void;
  digitalSignature: string;
  onSignatureChange: (value: string) => void;
  propertyName: string;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 border border-[#C59B27]/60 bg-[#FFFDF9] flex items-center justify-center shrink-0 rounded-xl">
          <FileSignature className="w-5 h-5 text-[#9E1B24]" strokeWidth={1.6} />
        </div>
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
            06 · Declaration of Venue Consent &amp; Legal Acceptance
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
            Terms &amp; Conditions for Venue Onboarding
          </h2>
        </div>
      </div>

      {/* Exact 8-Clause Scrollable Legal Box (hands scroll back to page at top/bottom) */}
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
          <span>Terms &amp; Conditions for Venue Onboarding</span>
        </div>
        <p>
          To ensure complete legal clarity, transparency, and mutual
          protection, both parties agree to the following Terms &amp; Conditions
          governing the listing of your Venue / Business on The Wedding Dreams®
          platform:
        </p>
        <ol className="space-y-2.5 list-decimal pl-5">
          <li>
            <strong>EXPRESS CONSENT &amp; VOLUNTARY AUTHORIZATION:</strong> The
            Partner explicitly confirms that they are entering this listing
            arrangement voluntarily and with full consent. &ldquo;The Wedding
            Dreams&rdquo; shall publish the Partner&apos;s brand name, profile,
            and media strictly upon receiving this duly signed authorization.
            Neither party shall claim unauthorized listing or misrepresentation.
          </li>
          <li>
            <strong>INTELLECTUAL PROPERTY &amp; MEDIA USAGE LICENSE:</strong>{' '}
            The Partner grants &ldquo;The Wedding Dreams®&rdquo; a non-exclusive,
            royalty-free, revocable license to display the Partner&apos;s trade
            name, logo, photographs, videos, and promotional descriptions solely
            for showcasing their services on The Wedding Dreams® website, mobile
            apps, and official platform promotions. Ownership of all original
            brand IP remains 100% with the Partner.
          </li>
          <li>
            <strong>
              REPRESENTATIONS, WARRANTIES &amp; CONTENT ACCURACY:
            </strong>{' '}
            The Partner warrants that all business details, pricing estimates,
            licenses, and portfolio media provided are accurate, genuine, and
            free from third-party copyright infringement. The Partner holds full
            legal authority to represent the listed business/venue.
          </li>
          <li>
            <strong>INDEPENDENT CONTRACTOR &amp; NO AGENCY RELATIONSHIP:</strong>{' '}
            This agreement establishes a non-exclusive directory listing and
            referral relationship only. Nothing herein creates a joint venture,
            employment, agency, or legal partnership. The Partner is solely
            responsible for the execution, quality, taxation, and statutory
            compliance of services rendered to end clients.
          </li>
          <li>
            <strong>INDEMNIFICATION &amp; LIMITATION OF LIABILITY:</strong> The
            Partner agrees to indemnify and hold harmless &ldquo;The Wedding
            Dreams&rdquo;, its founders, developers, and affiliates against any
            claims, damages, copyright disputes, or service complaints arising
            out of inaccurate information provided by the Partner or direct
            contracts executed between the Partner and end clients. &ldquo;The
            Wedding Dreams&rdquo; acts solely as a discovery facilitator and
            bears no liability for third-party service delivery.
          </li>
          <li>
            <strong>
              RIGHT TO MODIFY, SUSPEND, OR DELIST (FULL PARTNER AUTHORITY):
            </strong>{' '}
            The Partner retains complete authority over their listing and may
            request edits or permanent removal at any time by sending a written
            request to The Wedding Dreams®, which shall be executed within 7
            working days. Similarly, &ldquo;The Wedding Dreams®&rdquo; reserves
            the right to suspend or remove listings to maintain platform quality
            standards.
          </li>
          <li>
            <strong>CONFIDENTIALITY &amp; DATA PRIVACY:</strong> Client leads
            and business details shared between both parties shall be used
            strictly for legitimate wedding inquiry fulfillment and shall comply
            with applicable Indian data protection and privacy laws.
          </li>
          <li>
            <strong>GOVERNING LAW &amp; DISPUTE RESOLUTION:</strong> This
            Agreement shall be governed by and construed in accordance with the
            laws of India. Any disputes arising out of or in connection with
            this agreement shall be subject to the exclusive jurisdiction of the
            courts in New Delhi, India.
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
          I have read and agree to the Terms &amp; Conditions for Venue
          Onboarding and authorize The Wedding Dreams® to list and showcase our
          venue. *
        </span>
      </label>

      {/* Authorized Signatory Full Legal Name + Calligraphic Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 space-y-2">
          <label
            htmlFor="venue-digital-signature"
            className="block text-xs font-medium text-[#1E1614]"
          >
            Authorized Signatory Full Legal Name (Digital Signature) *
          </label>
          <input
            id="venue-digital-signature"
            type="text"
            required
            value={digitalSignature}
            onChange={(e) => onSignatureChange(e.target.value)}
            placeholder="Type your Full Legal Name to sign..."
            className="w-full h-11 px-3.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/60 focus:outline-none focus:border-[#9E1B24] rounded-xl"
          />
          <p className="text-[11px] text-[#5C4F47] leading-relaxed">
            Typing your full legal name executes a binding electronic signature
            for {propertyName.trim() || 'your venue'}.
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
            Authorized Signatory · {propertyName.trim() || 'Venue Partner'}
          </p>
        </div>
      </div>
    </div>
  );
}
