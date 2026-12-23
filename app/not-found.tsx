import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#FBF7F0] text-[#1E1614] flex items-center justify-center px-6 py-20">
      <div className="max-w-lg w-full text-center space-y-6 rounded-3xl border border-[#C59B27]/45 bg-[#FFFDF9] p-10 sm:p-12 shadow-[0_24px_60px_-28px_rgba(30,22,20,0.18)]">
        <div className="flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/elephant-logo.png"
            alt="The Wedding Dreams® Royal Crest"
            width={96}
            height={96}
            className="w-20 h-20 sm:w-24 sm:h-24 object-contain"
          />
        </div>

        <p className="text-[11px] uppercase tracking-[0.22em] text-[#C59B27] font-medium">
          404 · Page Not Found
        </p>

        <h1 className="font-serif text-3xl sm:text-4xl text-[#1E1614] leading-tight">
          This Courtyard Doesn&apos;t Exist
        </h1>

        <p className="text-sm text-[#5C4F47] leading-relaxed">
          The page you are looking for may have moved or been archived. Return
          to our main atelier to explore curated venues, artisans, and bespoke
          wedding celebrations.
        </p>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] px-7 py-3 text-xs uppercase tracking-[0.14em] font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#F3DF99]" />
            <span>Return to Home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
