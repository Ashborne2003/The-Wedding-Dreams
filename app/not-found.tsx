import Link from 'next/link';
import { ArrowRight, Handshake } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#FBF7F0] text-[#1E1614] flex items-center justify-center px-5 py-24">
      <div className="max-w-xl w-full bg-[#FFFDF9] border border-[#C59B27]/50 p-8 sm:p-12 text-center space-y-6 shadow-[0_24px_60px_-30px_rgba(30,22,20,0.2)] rounded-2xl">
        <p className="text-xs uppercase tracking-[0.16em] text-[#9E1B24] font-medium">
          The Wedding Dreams®
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#1E1614] leading-tight">
          Destination Page Not Found
        </h1>
        <p className="text-sm text-[#5C4F47] leading-relaxed">
          The page you are looking for may have moved or is currently private.
          Explore our curated venues, master wedding artisans, or apply to join
          our partner atelier.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Return to Homepage</span>
            <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
          </Link>
          <Link
            href="/partner"
            className="w-full sm:w-auto px-6 py-3 border border-[#C59B27]/55 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Handshake className="w-4 h-4 text-[#C59B27]" />
            <span>Become a Partner</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
