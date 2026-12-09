'use client';

import React, { useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, X } from 'lucide-react';
import { TWDDataProvider, useTWDData } from '@/context/TWDDataContext';
import { ActiveView } from '@/lib/twd-types';
import { useLuxuryScrollAnimations } from '@/lib/gsap-animations';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { FeaturedVenuesShowcase } from '@/components/home/FeaturedVenuesShowcase';
import { AtelierScrollExpandSection } from '@/components/home/AtelierScrollExpandSection';
import { CuratedDestinationsSection } from '@/components/home/CuratedDestinationsSection';
import { SignatureExperiencesSection } from '@/components/home/SignatureExperiencesSection';
import { FeaturedVendorsStrip } from '@/components/home/FeaturedVendorsStrip';
import { ArchitecturalScenography } from '@/components/home/ArchitecturalScenography';
import { AboutFounder } from '@/components/home/AboutFounder';
import { PlanningProcessTree } from '@/components/home/PlanningProcessTree';
import { BudgetCalculator } from '@/components/home/BudgetCalculator';
import { WhyChooseUs } from '@/components/home/WhyChooseUs';
import { WeddingQuizSection } from '@/components/home/WeddingQuizSection';
import { BecomePartnerShowcase } from '@/components/home/BecomePartnerShowcase';
import { ClientTestimonialsMarquee } from '@/components/home/ClientTestimonialsMarquee';
import { JoinWithUsSection } from '@/components/home/JoinWithUsSection';
import { FloatingWhatsAppButton } from '@/components/ui/FloatingWhatsAppButton';
import { LuxuryPreloader } from '@/components/LuxuryPreloader';
import { ShortlistProvider } from '@/components/ShortlistProvider';
import { ShortlistDrawer } from '@/components/ShortlistDrawer';

const ViewFallback = () => (
  <div className="min-h-[60vh] bg-[#FBF7F0] flex items-center justify-center">
    <div className="w-8 h-8 border-2 border-[#C59B27]/35 border-t-[#9E1B24] rounded-full animate-spin" />
  </div>
);

const VenuesView = dynamic(
  () => import('@/components/views/VenuesView').then((m) => m.VenuesView),
  { loading: ViewFallback }
);
const VendorsView = dynamic(
  () => import('@/components/views/VendorsView').then((m) => m.VendorsView),
  { loading: ViewFallback }
);
const RealWeddingsView = dynamic(
  () =>
    import('@/components/views/RealWeddingsView').then(
      (m) => m.RealWeddingsView
    ),
  { loading: ViewFallback }
);
const PartnerPortalView = dynamic(
  () =>
    import('@/components/views/PartnerPortalView').then(
      (m) => m.PartnerPortalView
    ),
  { loading: ViewFallback }
);
const CareersView = dynamic(
  () => import('@/components/views/CareersView').then((m) => m.CareersView),
  { loading: ViewFallback }
);
const ContactView = dynamic(
  () => import('@/components/views/ContactView').then((m) => m.ContactView),
  { loading: ViewFallback }
);
const AdminPortalView = dynamic(
  () =>
    import('@/components/views/AdminPortalView').then((m) => m.AdminPortalView),
  { loading: ViewFallback }
);

function HomeView() {
  const homeRef = useRef<HTMLDivElement>(null);
  useLuxuryScrollAnimations(homeRef);

  return (
    <div ref={homeRef}>
      <HeroCarousel />
      <FeaturedVenuesShowcase />
      <AtelierScrollExpandSection />
      <CuratedDestinationsSection />
      <SignatureExperiencesSection />
      <FeaturedVendorsStrip />
      <ArchitecturalScenography />
      <AboutFounder />
      <PlanningProcessTree />
      <BudgetCalculator />
      <WhyChooseUs />
      <WeddingQuizSection />
      <BecomePartnerShowcase />
      <ClientTestimonialsMarquee />
      <JoinWithUsSection />
    </div>
  );
}

function ActiveViewRouter() {
  const { activeView, inquiryPrefill, globalToast, dismissToast } =
    useTWDData();

  const isAdminRoute = activeView === 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7F0] text-[#1E1614] overflow-x-clip">
      {!isAdminRoute && activeView === 'home' && <LuxuryPreloader />}
      {!isAdminRoute && <Navbar />}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeView === 'home' && <HomeView />}
            {activeView === 'venues' && <VenuesView />}
            {activeView === 'vendors' && <VendorsView />}
            {activeView === 'real-wedding' && <RealWeddingsView />}
            {activeView === 'partner' && <PartnerPortalView />}
            {activeView === 'careers' && <CareersView />}
            {activeView === 'contact' && (
              <ContactView
                key={`${inquiryPrefill?.interestedIn || 'default'}-${inquiryPrefill?.location || ''}`}
              />
            )}
            {activeView === 'admin' && <AdminPortalView />}
          </motion.div>
        </AnimatePresence>
      </main>

      {!isAdminRoute && <Footer />}
      {!isAdminRoute && (
        <ShortlistProvider>
          <ShortlistDrawer />
          <FloatingWhatsAppButton />
        </ShortlistProvider>
      )}

      {/* Refined Luxury Ivory & Antique Gold Confirmation Toast */}
      <AnimatePresence>
        {globalToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed ${isAdminRoute ? 'bottom-5' : 'bottom-20'} right-5 left-5 sm:left-auto z-[60] max-w-md bg-[#FFFDF9] border border-[#C59B27]/65 shadow-[0_18px_40px_-14px_rgba(30,22,20,0.28)] px-4 py-3.5 flex items-start gap-3`}
          >
            <CheckCircle2
              className="w-5 h-5 text-[#9E1B24] shrink-0 mt-0.5"
              strokeWidth={1.7}
            />
            <div className="flex-1 min-w-0 space-y-0.5">
              <p className="font-serif text-base font-medium text-[#1E1614] leading-snug">
                The Wedding Dreams® Concierge
              </p>
              <p className="text-xs text-[#5C4F47] leading-relaxed">
                {globalToast}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="w-7 h-7 flex items-center justify-center text-[#5C4F47] hover:text-[#9E1B24] transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppShell({ initialView = 'home' }: { initialView?: ActiveView }) {
  return (
    <TWDDataProvider initialView={initialView}>
      <ActiveViewRouter />
    </TWDDataProvider>
  );
}
