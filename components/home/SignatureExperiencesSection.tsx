'use client';

import React, { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import {
  AccordionGallery,
  AccordionGalleryItem,
} from '@/components/AccordionGallery';
import { FadeContent } from '@/components/FadeContent';
import { useTWDData } from '@/context/TWDDataContext';
import { DEFAULT_SIGNATURE_EXPERIENCES } from '@/lib/twd-seed';

export function SignatureExperiencesSection() {
  const { data } = useTWDData();

  const items = useMemo<AccordionGalleryItem[]>(() => {
    const saved = data.siteContent.signatureExperiences;
    if (!Array.isArray(saved) || saved.length === 0) {
      return DEFAULT_SIGNATURE_EXPERIENCES;
    }
    return saved.map((panel, idx) => {
      const fallback =
        DEFAULT_SIGNATURE_EXPERIENCES[idx] || DEFAULT_SIGNATURE_EXPERIENCES[0];
      return {
        label: panel.label?.trim() || fallback.label,
        subtitle: panel.subtitle?.trim() || fallback.subtitle,
        link: panel.link?.trim() || fallback.link,
        image: panel.image?.trim() || fallback.image,
      };
    });
  }, [data.siteContent.signatureExperiences]);

  return (
    <section
      aria-labelledby="signature-experiences-heading"
      className="bg-[#FBF7F0] text-[#1E1614] py-16 md:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        <FadeContent
          effect="mist"
          duration={0.9}
          ease="power2.out"
          threshold={0.1}
          once={true}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4"
        >
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#C59B27] font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" strokeWidth={1.6} />
              <span>THE ATELIER CRAFT</span>
            </div>
            <h2
              id="signature-experiences-heading"
              className="font-serif text-[clamp(2.2rem,3.8vw,3.35rem)] leading-[1.08] font-normal text-[#1E1614]"
            >
              Signature Wedding{' '}
              <span className="italic text-[#7A1620]">Experiences</span>
            </h2>
          </div>

          <p className="text-sm text-[#5C4F47] max-w-md leading-relaxed">
            Six pillars of bespoke celebration design—from destination palaces
            and architectural decor to hospitality and production.
          </p>
        </FadeContent>

        <AccordionGallery
          items={items}
          defaultIndex={2}
          expandRatio={0.52}
          trigger="hover"
          accentColor="#C59B27"
          overlayColor="#1A0D0E"
          textColor="#FBF7F0"
          grayscale={false}
          showLabels={true}
          duration={0.6}
          ease="power3.out"
          parallax={0.45}
          tilt={0}
          stagger={0.06}
          height={460}
          gap={12}
          radius={20}
          orientation="horizontal"
        />
      </div>
    </section>
  );
}
