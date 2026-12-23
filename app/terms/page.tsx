import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions | The Wedding Dreams®',
  description:
    'Terms & Conditions governing consultations, venue/artisan curation, and website usage for The Wedding Dreams®.',
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#FBF7F0] text-[#1E1614] py-16 sm:py-24 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#7A1620] hover:text-[#1E1614] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>

        <header className="space-y-3 pb-6 border-b border-[#C59B27]/35">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#C59B27] font-medium">
            Atelier Guidelines
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#1E1614]">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs text-[#5C4F47]">
            Effective Date: January 1, 2026 · The Wedding Dreams® — A Complete
            Event Solution
          </p>
        </header>

        <article className="space-y-7 text-sm sm:text-base text-[#4A3F39] leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              1. Scope of Services &amp; Estimates
            </h2>
            <p>
              All venue pricing, artisan rates, and Wedding Budget Calculator
              blueprints displayed on this website are indicative estimates for
              planning guidance. Final production quotes, venue buyouts, and
              event schedules are confirmed exclusively through a written
              proposal and signed service agreement with The Wedding Dreams®.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              2. Availability &amp; Bookings
            </h2>
            <p>
              Submitting an inquiry, shortlist consultation, or WhatsApp message
              does not constitute a confirmed date hold or booking. Venue and
              artisan availability are subject to formal confirmation and
              booking retainers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              3. Intellectual Property
            </h2>
            <p>
              All editorial photography, scenography concepts, brand marks, and
              written content on this site belong to The Wedding Dreams® or its
              licensed partners and may not be reproduced commercially without
              prior written permission.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              4. Governing Law
            </h2>
            <p>
              These terms are governed by the laws of India, with jurisdiction
              in New Delhi. For questions, reach us at{' '}
              <a
                href="mailto:theweddingdreams2004@gmail.com"
                className="text-[#7A1620] underline underline-offset-4"
              >
                theweddingdreams2004@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
