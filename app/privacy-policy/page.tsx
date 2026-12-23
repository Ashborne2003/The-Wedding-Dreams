import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy | The Wedding Dreams®',
  description:
    'Privacy Policy for The Wedding Dreams® — how we collect, protect, and use your wedding consultation and inquiry details.',
};

export default function PrivacyPolicyPage() {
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
            Legal &amp; Client Confidentiality
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#1E1614]">
            Privacy Policy
          </h1>
          <p className="text-xs text-[#5C4F47]">
            Effective Date: January 1, 2026 · The Wedding Dreams® — A Complete
            Event Solution
          </p>
        </header>

        <article className="space-y-7 text-sm sm:text-base text-[#4A3F39] leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              1. Information We Collect
            </h2>
            <p>
              When you submit a consultation request, Wedding Budget Calculator
              blueprint, Wedding Style Quiz, Shortlist inquiry, Partner
              Onboarding application, or Careers application, we collect the
              contact and event details you voluntarily provide—such as your
              name, email address, phone/WhatsApp number, preferred destination,
              celebration dates, guest count, and budget preferences.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              2. How We Use Your Information
            </h2>
            <p>
              Your details are used strictly to prepare personalized wedding
              proposals, check venue and artisan availability, coordinate
              private consultations with our planners, and evaluate partner or
              career applications. We never sell, rent, or trade your personal
              information to third-party data brokers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              3. Data Security &amp; Local Preferences
            </h2>
            <p>
              All inquiry submissions are transmitted over HTTPS and stored in
              access-controlled databases protected by Row-Level Security (RLS).
              Your saved Shortlist selections are stored locally in your
              browser&apos;s storage for convenience until you clear them or
              submit a consultation request.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#1E1614]">
              4. Contact &amp; Data Requests
            </h2>
            <p>
              To update or request deletion of your inquiry records, please
              contact our Delhi Cantt studio at{' '}
              <a
                href="mailto:theweddingdreams2004@gmail.com"
                className="text-[#7A1620] underline underline-offset-4"
              >
                theweddingdreams2004@gmail.com
              </a>{' '}
              or call +91 98712 11995.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
