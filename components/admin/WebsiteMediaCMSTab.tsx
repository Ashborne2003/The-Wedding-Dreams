'use client';

import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Compass,
  Film,
  Flower2,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  AtelierShowcaseSettings,
  CELEBRATION_THEMES,
  CMS_LIMITS,
  FooterDestinationLink,
  FooterSocialLink,
  FounderContent,
  HeroSlideItem,
  MediaGalleryItem,
  ProcessStageMediaType,
  ProcessTimelineStageItem,
  QuizSelectionMode,
  QuizStepItem,
  ScenographyItem,
  SignatureExperienceItem,
  TeamMember,
  TimelineLineStyle,
  TrendingLocationItem,
  WhyChooseCardItem,
} from '@/lib/twd-types';
import {
  DEFAULT_ATELIER_SHOWCASE,
  DEFAULT_PROCESS_STAGES,
  DEFAULT_QUIZ_STEPS,
  DEFAULT_SIGNATURE_EXPERIENCES,
  DEFAULT_TIMELINE_LINE_STYLE,
  DEFAULT_TRENDING_LOCATIONS,
  DEFAULT_WHY_CHOOSE_CARDS,
} from '@/lib/twd-seed';
import { isSafeExternalHttpUrl, uploadImageToCloud } from '@/lib/cloud-media';
import { formatBytesHuman } from '@/lib/mediaDB';
import {
  DEFAULT_CONCIERGE_WHATSAPP,
  normalizeWhatsAppPhone,
} from '@/lib/whatsapp-utils';
import { ImagePickerField } from '@/components/admin/ImagePickerField';
import { VideoUploadField } from '@/components/admin/VideoUploadField';
import { MediaGalleryManager } from '@/components/admin/MediaGalleryManager';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { AdminCardGridSkeleton } from '@/components/ui/LuxurySkeletons';

interface WebsiteMediaCMSTabProps {
  onNotify: (msg: string) => void;
}

type MediaSubSection =
  | 'logo'
  | 'hero'
  | 'scenography'
  | 'founder'
  | 'sections'
  | 'process'
  | 'quiz';

interface HeroFormState {
  category: string;
  subtitle: string;
  locationNote: string;
  defaultTheme: string;
  posterUrl: string;
  videoUrl: string;
  videoSizeBytes?: number;
  videoDurationSec?: number;
  videoFileName?: string;
  videoPublicId?: string;
}

const EMPTY_HERO_FORM: HeroFormState = {
  category: '',
  subtitle: '',
  locationNote: 'Udaipur · Jaipur · Delhi NCR',
  defaultTheme: 'Royal Heritage',
  posterUrl: '/images/hero-destination-palace.jpg',
  videoUrl: '',
  videoSizeBytes: undefined,
  videoDurationSec: undefined,
  videoFileName: undefined,
  videoPublicId: undefined,
};

interface ScenoFormState {
  title: string;
  discipline: string;
  region: string;
  themeSuggestion: string;
  summary: string;
  engineeringNote: string;
  materialsText: string;
  imageUrl: string;
  mediaGallery: MediaGalleryItem[];
}

const EMPTY_SCENO_FORM: ScenoFormState = {
  title: '',
  discipline: 'Architectural Scenography',
  region: 'Udaipur · Jaipur',
  themeSuggestion: 'Royal Heritage',
  summary: '',
  engineeringNote: '',
  materialsText: 'Hand-carved teakwood, Antique brass, Heirloom rajnigandha',
  imageUrl: '/images/scenography-mandap.jpg',
  mediaGallery: [],
};

interface TeamMemberFormState {
  name: string;
  role: string;
  description: string;
  photoUrl: string;
  isFounder: boolean;
}

const EMPTY_TEAM_FORM: TeamMemberFormState = {
  name: '',
  role: '',
  description: '',
  photoUrl: '/images/team-creative-director.jpg',
  isFounder: false,
};

export function WebsiteMediaCMSTab({ onNotify }: WebsiteMediaCMSTabProps) {
  const {
    data,
    cloudStatus,
    updateBrandLogo,
    updateBrandSettings,
    addHeroSlide,
    updateHeroSlide,
    deleteHeroSlide,
    addScenographyItem,
    updateScenographyItem,
    deleteScenographyItem,
    updateFounderContent,
    updateAtelierShowcase,
    updateSignatureExperiences,
    updateTrendingLocations,
    updateWhyChooseCards,
    updateProcessTimeline,
    updateQuizSteps,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';

  const heroAtLimit =
    data.siteContent.heroSlides.length >= CMS_LIMITS.HERO_SLIDES;
  const scenoAtLimit =
    data.siteContent.scenographyItems.length >= CMS_LIMITS.SCENOGRAPHY_ITEMS;
  const teamMembers = data.siteContent.teamMembers || [];
  const teamAtLimit = teamMembers.length >= CMS_LIMITS.TEAM_MEMBERS;

  const [section, setSection] = useState<MediaSubSection>('logo');

  // --- Atelier Showcase (ScrollExpand) & Signature Experiences (AccordionGallery) drafts ---
  const [atelierDraft, setAtelierDraft] = useState<AtelierShowcaseSettings>(
    () => data.siteContent.atelierShowcase || DEFAULT_ATELIER_SHOWCASE
  );
  const [experiencesDraft, setExperiencesDraft] = useState<
    SignatureExperienceItem[]
  >(
    () =>
      (data.siteContent.signatureExperiences &&
      data.siteContent.signatureExperiences.length > 0
        ? data.siteContent.signatureExperiences
        : DEFAULT_SIGNATURE_EXPERIENCES)
  );
  const [trendingDraft, setTrendingDraft] = useState<TrendingLocationItem[]>(
    () =>
      data.siteContent.trendingLocations &&
      data.siteContent.trendingLocations.length > 0
        ? data.siteContent.trendingLocations
        : DEFAULT_TRENDING_LOCATIONS
  );
  const [whyChooseDraft, setWhyChooseDraft] = useState<WhyChooseCardItem[]>(
    () =>
      data.siteContent.whyChooseCards &&
      data.siteContent.whyChooseCards.length > 0
        ? data.siteContent.whyChooseCards.slice(0, 4)
        : DEFAULT_WHY_CHOOSE_CARDS
  );

  const handleSaveTrendingLocations = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trendingDraft
      .map((item, idx) => {
        const label = item.label.trim();
        const query = item.locationQuery.trim() || label;
        return {
          id: item.id || `loc-${Date.now()}-${idx}`,
          label,
          meta: item.meta.trim() || 'Signature Region',
          locationQuery: query,
          image: item.image.trim() || '/images/hero-destination-palace.jpg',
        };
      })
      .filter((item) => item.label.length > 0);

    if (cleaned.length === 0) {
      onNotify('Please keep at least one trending location.');
      return;
    }

    setTrendingDraft(cleaned);
    updateTrendingLocations(cleaned);
    onNotify(
      `Trending Locations (${cleaned.length} seasonal regions) saved live to Home.`
    );
  };

  const handleAddTrendingLocation = () => {
    setTrendingDraft((prev) => [
      ...prev,
      {
        id: `loc-${Date.now()}`,
        label: '',
        meta: '',
        locationQuery: '',
        image: '/images/hero-destination-palace.jpg',
      },
    ]);
  };

  const handleRemoveTrendingLocation = (index: number) => {
    setTrendingDraft((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)
    );
  };

  const handleMoveTrendingLocation = (index: number, direction: -1 | 1) => {
    setTrendingDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSaveWhyChooseCards = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = DEFAULT_WHY_CHOOSE_CARDS.map((fallback, idx) => {
      const item = whyChooseDraft[idx] || fallback;
      return {
        id: item.id || fallback.id,
        index: String(idx + 1).padStart(2, '0'),
        stat: item.stat.trim() || fallback.stat,
        title: item.title.trim() || fallback.title,
        description: item.description.trim() || fallback.description,
        imageUrl: item.imageUrl.trim() || fallback.imageUrl,
        imageAlt: item.imageAlt?.trim() || item.title.trim() || fallback.imageAlt,
      };
    });
    setWhyChooseDraft(cleaned);
    updateWhyChooseCards(cleaned);
    onNotify('Why Choose Us (4 cards) saved live to Home.');
  };

  // --- Process Timeline CMS state ---
  const [timelineLineStyleDraft, setTimelineLineStyleDraft] =
    useState<TimelineLineStyle>(
      () => data.siteContent.timelineLineStyle || DEFAULT_TIMELINE_LINE_STYLE
    );
  const [processStagesDraft, setProcessStagesDraft] = useState<
    ProcessTimelineStageItem[]
  >(() =>
    data.siteContent.processStages && data.siteContent.processStages.length > 0
      ? data.siteContent.processStages
      : DEFAULT_PROCESS_STAGES
  );

  const TIMELINE_LINE_OPTIONS: {
    id: TimelineLineStyle;
    label: string;
    desc: string;
  }[] = [
    {
      id: 'royal-thread',
      label: 'Royal Thread',
      desc: 'Ornate animated golden vine & lotus blossom nodes',
    },
    {
      id: 'minimal-gold',
      label: 'Minimal Gold',
      desc: 'Clean vertical gold hairline with crisp milestone dots',
    },
    {
      id: 'dotted-heritage',
      label: 'Dotted Heritage',
      desc: 'Delicate gold dashed line with diamond markers',
    },
    {
      id: 'glowing-track',
      label: 'Glowing Track',
      desc: 'Maroon-to-gold gradient progress track with soft glow',
    },
  ];

  const handleAddProcessStage = () => {
    setProcessStagesDraft((prev) => {
      const nextNum = String(prev.length + 1).padStart(2, '0');
      return [
        ...prev,
        {
          id: `stage-${Date.now()}`,
          number: nextNum,
          badge: `Stage ${nextNum}`,
          title: '',
          description: '',
          deliverable: '',
          mediaType: 'none',
          mediaUrl: '',
        },
      ];
    });
  };

  const handleRemoveProcessStage = (index: number) => {
    setProcessStagesDraft((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)
    );
  };

  const handleMoveProcessStage = (index: number, direction: -1 | 1) => {
    setProcessStagesDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSaveProcessTimeline = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = processStagesDraft
      .map((stage, idx) => {
        const number =
          stage.number.trim().replace(/\.$/, '') || String(idx + 1).padStart(2, '0');
        return {
          id: stage.id || `stage-${Date.now()}-${idx}`,
          number,
          badge: stage.badge?.trim() || `Stage ${number}`,
          title: stage.title.trim(),
          description: stage.description.trim(),
          deliverable: stage.deliverable.trim(),
          mediaType: stage.mediaType || 'none',
          mediaUrl: stage.mediaType === 'none' ? '' : (stage.mediaUrl || '').trim(),
        };
      })
      .filter((stage) => stage.title.length > 0);

    if (cleaned.length === 0) {
      onNotify('Please keep at least one process stage with a title.');
      return;
    }

    setProcessStagesDraft(cleaned);
    updateProcessTimeline(timelineLineStyleDraft, cleaned);
    onNotify(
      `Process Timeline (${cleaned.length} stages · ${timelineLineStyleDraft}) saved live to Home.`
    );
  };

  // --- Wedding Quiz Builder CMS state ---
  const [quizStepsDraft, setQuizStepsDraft] = useState<QuizStepItem[]>(() =>
    data.siteContent.quizSteps && data.siteContent.quizSteps.length > 0
      ? data.siteContent.quizSteps
      : DEFAULT_QUIZ_STEPS
  );
  const [expandedQuizStepIdx, setExpandedQuizStepIdx] = useState<number>(0);

  const handleAddQuizStep = () => {
    const newId = `custom-${Date.now()}`;
    setQuizStepsDraft((prev) => {
      const nextIdx = prev.length;
      setExpandedQuizStepIdx(nextIdx);
      return [
        ...prev,
        {
          id: newId,
          tabLabel: `Step ${nextIdx + 1}`,
          questionTitle: 'New Discovery Question',
          questionSubtitle: 'Select your preferred choice for this celebration.',
          selectionMode: 'single',
          options: [
            {
              id: `opt-${Date.now()}-1`,
              label: 'Option 1',
              description: 'Describe this curated preference.',
              imageUrl: '',
              tag: '',
            },
          ],
        },
      ];
    });
  };

  const handleRemoveQuizStep = (index: number) => {
    setQuizStepsDraft((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((_, i) => i !== index);
      setExpandedQuizStepIdx((cur) => Math.min(cur, next.length - 1));
      return next;
    });
  };

  const handleMoveQuizStep = (index: number, direction: -1 | 1) => {
    setQuizStepsDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      setExpandedQuizStepIdx(target);
      return next;
    });
  };

  const handleAddQuizOption = (stepIdx: number) => {
    setQuizStepsDraft((prev) =>
      prev.map((s, i) =>
        i === stepIdx
          ? {
              ...s,
              options: [
                ...s.options,
                {
                  id: `opt-${Date.now()}-${s.options.length + 1}`,
                  label: `Option ${s.options.length + 1}`,
                  description: '',
                  imageUrl: '',
                  tag: '',
                },
              ],
            }
          : s
      )
    );
  };

  const handleRemoveQuizOption = (stepIdx: number, optIdx: number) => {
    setQuizStepsDraft((prev) =>
      prev.map((s, i) =>
        i === stepIdx && s.options.length > 1
          ? { ...s, options: s.options.filter((_, oi) => oi !== optIdx) }
          : s
      )
    );
  };

  const handleSaveQuizBuilder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: QuizStepItem[] = quizStepsDraft
      .map((s, si) => ({
        ...s,
        id: s.id || `step-${Date.now()}-${si}`,
        tabLabel: s.tabLabel.trim() || `Step ${si + 1}`,
        questionTitle: s.questionTitle.trim() || `Question ${si + 1}`,
        questionSubtitle: s.questionSubtitle.trim(),
        selectionMode: (s.selectionMode === 'multiple'
          ? 'multiple'
          : 'single') as QuizSelectionMode,
        options: s.options
          .map((o, oi) => ({
            ...o,
            id: o.id || `opt-${Date.now()}-${si}-${oi}`,
            label: o.label.trim(),
            description: o.description.trim(),
            imageUrl: (o.imageUrl || '').trim(),
            tag: (o.tag || '').trim(),
          }))
          .filter((o) => o.label.length > 0),
      }))
      .filter((s) => s.options.length > 0);

    if (cleaned.length === 0) {
      onNotify('Please keep at least one quiz step with at least one option.');
      return;
    }

    setQuizStepsDraft(cleaned);
    updateQuizSteps(cleaned);
    onNotify(`Wedding Quiz Builder (${cleaned.length} steps) saved live to Home.`);
  };

  const handleSaveAtelierShowcase = (e: React.FormEvent) => {
    e.preventDefault();
    updateAtelierShowcase({
      ...atelierDraft,
      mediaUrl:
        atelierDraft.mediaUrl.trim() || DEFAULT_ATELIER_SHOWCASE.mediaUrl,
      posterUrl:
        atelierDraft.posterUrl?.trim() || DEFAULT_ATELIER_SHOWCASE.posterUrl,
      initialTitle:
        atelierDraft.initialTitle.trim() ||
        DEFAULT_ATELIER_SHOWCASE.initialTitle,
      overlayHeading:
        atelierDraft.overlayHeading.trim() ||
        DEFAULT_ATELIER_SHOWCASE.overlayHeading,
      overlayDescription:
        atelierDraft.overlayDescription.trim() ||
        DEFAULT_ATELIER_SHOWCASE.overlayDescription,
    });
    onNotify('Atelier Showcase (ScrollExpand) saved live to Home.');
  };

  const handleSaveExperiences = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = experiencesDraft.map((item, idx) => {
      const fallback =
        DEFAULT_SIGNATURE_EXPERIENCES[idx] || DEFAULT_SIGNATURE_EXPERIENCES[0];
      return {
        ...item,
        label: item.label.trim() || fallback.label,
        subtitle: item.subtitle.trim() || fallback.subtitle,
        link: item.link.trim() || fallback.link,
        image: item.image.trim() || fallback.image,
      };
    });
    updateSignatureExperiences(cleaned);
    onNotify('Signature Wedding Experiences (5 panels) saved live to Home.');
  };

  // --- Brand Logo Manager state ---
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoMeta, setLogoMeta] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [whatsappDraft, setWhatsappDraft] = useState<string | null>(null);
  const [primaryPhoneDraft, setPrimaryPhoneDraft] = useState<string | null>(null);
  const [secondaryPhoneDraft, setSecondaryPhoneDraft] = useState<string | null>(null);
  const [conciergeEmailDraft, setConciergeEmailDraft] = useState<string | null>(null);
  const [footerBioDraft, setFooterBioDraft] = useState<string | null>(null);
  const [officeAddressDraft, setOfficeAddressDraft] = useState<string | null>(null);
  const [businessTimingsDraft, setBusinessTimingsDraft] = useState<string | null>(null);
  const [socialLinksDraft, setSocialLinksDraft] = useState<FooterSocialLink[] | null>(null);
  const [destinationsDraft, setDestinationsDraft] = useState<FooterDestinationLink[] | null>(null);

  const DEFAULT_FOOTER_BIO =
    'Born from the 1982 legacy of Dhami Tent House at Delhi Cantt, we craft luxury Indian destination weddings, bespoke ambience design, and turnkey celebration hospitality across Delhi NCR, Udaipur, Dehradun, and Nainital.';
  const DEFAULT_OFFICE_ADDRESS =
    '1/202/35, Sadar Bazar Road, Near Gurudwara, Delhi Cantt, New Delhi – 110010';
  const DEFAULT_BUSINESS_TIMINGS = '10:00 AM – 6:00 PM (Mon – Sun)';
  const DEFAULT_SOCIAL_PLATFORMS: FooterSocialLink[] = [
    {
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://www.instagram.com/theweddingdreamsbyvarunrathor?utm_source=ig_web_button_share_sheet&knvt=ZDNlZDc0MzIxNw==',
    },
    {
      platform: 'youtube',
      label: 'YouTube',
      url: 'https://youtu.be/s6Rl-T_6oSg?si=zVw84mCWywPDJLnj',
    },
    { platform: 'linkedin', label: 'LinkedIn', url: '' },
    { platform: 'facebook', label: 'Facebook', url: '' },
  ];
  const DEFAULT_SIGNATURE_DESTINATIONS: FooterDestinationLink[] = [
    { label: 'Udaipur Rajasthan', location: 'Udaipur Rajasthan' },
    { label: 'Jaipur Rajasthan', location: 'Jaipur Rajasthan' },
    { label: 'Chattarpur Delhi', location: 'Chattarpur Delhi' },
    { label: 'South Delhi', location: 'South Delhi' },
    { label: 'Jim Corbett Uttarakhand', location: 'Jim Corbett Uttarakhand' },
    { label: 'Mussoorie Uttarakhand', location: 'Mussoorie Uttarakhand' },
    { label: 'Jodhpur Rajasthan', location: 'Jodhpur Rajasthan' },
    { label: 'Aerocity Delhi', location: 'Aerocity Delhi' },
  ];

  const effectivePrimaryPhoneDraft =
    primaryPhoneDraft ?? data.brand.primaryPhone ?? '+91 98712 11995';
  const effectiveSecondaryPhoneDraft =
    secondaryPhoneDraft ?? data.brand.secondaryPhone ?? '+91 98104 69958';
  const effectiveWhatsappDraft =
    whatsappDraft ?? data.brand.whatsappNumber ?? DEFAULT_CONCIERGE_WHATSAPP;
  const effectiveConciergeEmailDraft =
    conciergeEmailDraft ??
    data.brand.conciergeEmail ??
    'theweddingdreams2004@gmail.com';
  const normalizedWhatsappPreview = normalizeWhatsAppPhone(effectiveWhatsappDraft);

  const effectiveFooterBio =
    footerBioDraft ?? data.brand.footerBio ?? DEFAULT_FOOTER_BIO;
  const effectiveOfficeAddress =
    officeAddressDraft ?? data.brand.officeAddress ?? DEFAULT_OFFICE_ADDRESS;
  const effectiveBusinessTimings =
    businessTimingsDraft ?? data.brand.businessTimings ?? DEFAULT_BUSINESS_TIMINGS;
  const effectiveSocialLinks: FooterSocialLink[] = (() => {
    if (socialLinksDraft) return socialLinksDraft;
    const saved = data.brand.socialLinks;
    return DEFAULT_SOCIAL_PLATFORMS.map((def) => {
      const match = saved?.find((item) => item.platform === def.platform);
      return match
        ? { ...def, label: match.label || def.label, url: match.url ?? '' }
        : saved && saved.length > 0
          ? { ...def, url: '' }
          : def;
    });
  })();
  const effectiveDestinations: FooterDestinationLink[] =
    destinationsDraft ??
    (data.brand.signatureDestinations && data.brand.signatureDestinations.length > 0
      ? data.brand.signatureDestinations
      : DEFAULT_SIGNATURE_DESTINATIONS);

  const handleSocialLinkChange = (
    platform: FooterSocialLink['platform'],
    url: string,
  ) => {
    setSocialLinksDraft(
      effectiveSocialLinks.map((item) =>
        item.platform === platform ? { ...item, url } : item,
      ),
    );
  };

  const handleDestinationChange = (
    index: number,
    field: 'label' | 'location',
    value: string,
  ) => {
    setDestinationsDraft(
      effectiveDestinations.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleAddDestination = () => {
    setDestinationsDraft([
      ...effectiveDestinations,
      { label: '', location: '' },
    ]);
  };

  const handleRemoveDestination = (index: number) => {
    setDestinationsDraft(
      effectiveDestinations.filter((_, idx) => idx !== index),
    );
  };

  const handleSaveFooterContent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedBio = effectiveFooterBio.trim();
    const cleanedAddress = effectiveOfficeAddress.trim();
    const cleanedTimings = effectiveBusinessTimings.trim();

    if (!cleanedBio) {
      onNotify('Footer Brand Bio cannot be empty.');
      return;
    }
    if (!cleanedAddress) {
      onNotify('Office Address cannot be empty.');
      return;
    }

    for (const item of effectiveSocialLinks) {
      const trimmedUrl = item.url.trim();
      if (trimmedUrl && !isSafeExternalHttpUrl(trimmedUrl)) {
        onNotify(`Please enter a valid http(s) URL for ${item.label}.`);
        return;
      }
    }

    const cleanedSocials: FooterSocialLink[] = effectiveSocialLinks.map((item) => ({
      ...item,
      url: item.url.trim(),
    }));

    const cleanedDestinations: FooterDestinationLink[] = effectiveDestinations
      .map((item) => {
        const label = item.label.trim();
        const rawLoc = item.location.trim();
        const cleanLoc = rawLoc.replace(/^\/venues\?location=/i, '').trim();
        return {
          label: label || cleanLoc,
          location: cleanLoc || label,
        };
      })
      .filter((item) => item.label.length > 0 && item.location.length > 0);

    updateBrandSettings({
      footerBio: cleanedBio,
      officeAddress: cleanedAddress,
      businessTimings: cleanedTimings || DEFAULT_BUSINESS_TIMINGS,
      socialLinks: cleanedSocials,
      signatureDestinations:
        cleanedDestinations.length > 0
          ? cleanedDestinations
          : DEFAULT_SIGNATURE_DESTINATIONS,
    });

    setFooterBioDraft(null);
    setOfficeAddressDraft(null);
    setBusinessTimingsDraft(null);
    setSocialLinksDraft(null);
    setDestinationsDraft(null);
    onNotify('Updated Dynamic Footer Content (Bio, Address, Timings, Socials & Destinations).');
  };

  const handleSaveWhatsAppNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedWa = normalizeWhatsAppPhone(effectiveWhatsappDraft);
    const cleanedPrimary = effectivePrimaryPhoneDraft.trim();
    const cleanedSecondary = effectiveSecondaryPhoneDraft.trim();
    const cleanedEmail = effectiveConciergeEmailDraft.trim();

    if (cleanedWa.length < 10) {
      onNotify('Please enter a valid 10+ digit WhatsApp number with country code.');
      return;
    }
    if (!cleanedPrimary) {
      onNotify('Primary Phone Number cannot be empty.');
      return;
    }
    updateBrandSettings({
      primaryPhone: cleanedPrimary,
      secondaryPhone: cleanedSecondary,
      whatsappNumber: cleanedWa,
      conciergeEmail: cleanedEmail || 'theweddingdreams2004@gmail.com',
    });
    setPrimaryPhoneDraft(null);
    setSecondaryPhoneDraft(null);
    setWhatsappDraft(null);
    setConciergeEmailDraft(null);
    onNotify('Updated public phones, WhatsApp & concierge email in site_settings.');
  };

  const handleLogoFile = async (file: File | undefined) => {
    if (!file) return;
    setLogoError(null);
    setLogoMeta(null);
    setLogoUploading(true);
    try {
      const uploaded = await uploadImageToCloud(file, {
        folder: 'images/logo',
        optimizeOptions: {
          maxWidth: 800,
          maxHeight: 320,
          quality: 0.9,
          preserveTransparency: true,
          maxOutputChars: 240 * 1024,
        },
      });
      updateBrandLogo(uploaded.url, file.name);
      setLogoMeta(uploaded.statusMessage);
      onNotify(
        uploaded.storage === 'supabase'
          ? 'Brand logo uploaded to Supabase Storage and published live.'
          : 'Brand logo updated live across the header and footer.'
      );
    } catch (err) {
      setLogoError(
        err instanceof Error
          ? err.message
          : 'Could not upload logo file. Please use PNG, SVG, or WebP.'
      );
    } finally {
      setLogoUploading(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  // --- Hero Carousel Manager state ---
  const [heroDrawerOpen, setHeroDrawerOpen] = useState(false);
  const [editingHeroId, setEditingHeroId] = useState<string | null>(null);
  const [heroForm, setHeroForm] = useState<HeroFormState>(EMPTY_HERO_FORM);
  const [pendingDeleteHero, setPendingDeleteHero] =
    useState<HeroSlideItem | null>(null);

  const openCreateHero = () => {
    if (heroAtLimit) return;
    setEditingHeroId(null);
    setHeroForm(EMPTY_HERO_FORM);
    setHeroDrawerOpen(true);
  };

  const openEditHero = (slide: HeroSlideItem) => {
    setEditingHeroId(slide.id);
    setHeroForm({
      category: slide.category,
      subtitle: slide.subtitle,
      locationNote: slide.locationNote,
      defaultTheme: slide.defaultTheme,
      posterUrl: slide.posterUrl,
      videoUrl: slide.videoUrl,
      videoSizeBytes: slide.videoSizeBytes,
      videoDurationSec: slide.videoDurationSec,
      videoFileName: slide.videoFileName,
      videoPublicId: slide.videoPublicId,
    });
    setHeroDrawerOpen(true);
  };

  const handleSaveHero = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroForm.category.trim()) return;
    const payload = {
      indexLabel: '',
      category: heroForm.category.trim(),
      subtitle:
        heroForm.subtitle.trim() ||
        'Bespoke multi-day wedding celebrations across India.',
      locationNote: heroForm.locationNote.trim() || 'Delhi NCR · Rajasthan',
      defaultTheme: heroForm.defaultTheme || 'Royal Heritage',
      posterUrl:
        heroForm.posterUrl.trim() || '/images/hero-destination-palace.jpg',
      videoUrl: heroForm.videoUrl.trim(),
      videoSizeBytes: heroForm.videoSizeBytes,
      videoDurationSec: heroForm.videoDurationSec,
      videoFileName: heroForm.videoFileName,
      videoPublicId: heroForm.videoPublicId,
    };

    if (editingHeroId) {
      const existing = data.siteContent.heroSlides.find(
        (s) => s.id === editingHeroId
      );
      updateHeroSlide(editingHeroId, {
        ...payload,
        indexLabel: existing?.indexLabel || '01',
      });
      onNotify(`Updated Hero Slide "${payload.category}".`);
    } else {
      const ok = addHeroSlide(payload);
      if (ok) {
        onNotify(`Added new Hero Slide "${payload.category}" to Home.`);
      }
    }
    setHeroDrawerOpen(false);
  };

  // --- Architectural Scenography Manager state ---
  const [scenoDrawerOpen, setScenoDrawerOpen] = useState(false);
  const [editingScenoId, setEditingScenoId] = useState<string | null>(null);
  const [scenoForm, setScenoForm] = useState<ScenoFormState>(EMPTY_SCENO_FORM);
  const [pendingDeleteSceno, setPendingDeleteSceno] =
    useState<ScenographyItem | null>(null);

  const openCreateSceno = () => {
    if (scenoAtLimit) return;
    setEditingScenoId(null);
    setScenoForm(EMPTY_SCENO_FORM);
    setScenoDrawerOpen(true);
  };

  const openEditSceno = (item: ScenographyItem) => {
    setEditingScenoId(item.id);
    setScenoForm({
      title: item.title,
      discipline: item.discipline,
      region: item.region,
      themeSuggestion: item.themeSuggestion,
      summary: item.summary,
      engineeringNote: item.engineeringNote,
      materialsText: item.materials.join(', '),
      imageUrl: item.imageUrl,
      mediaGallery: item.mediaGallery ? [...item.mediaGallery] : [],
    });
    setScenoDrawerOpen(true);
  };

  const handleSaveSceno = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenoForm.title.trim()) return;
    const materials = scenoForm.materialsText
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    const payload = {
      index: '',
      title: scenoForm.title.trim(),
      discipline: scenoForm.discipline.trim() || 'Architectural Scenography',
      region: scenoForm.region.trim() || 'Delhi NCR · Rajasthan',
      themeSuggestion: scenoForm.themeSuggestion || 'Royal Heritage',
      summary:
        scenoForm.summary.trim() ||
        'Bespoke floral architecture and sculptural wedding production.',
      engineeringNote:
        scenoForm.engineeringNote.trim() ||
        'Custom structural fabrication with climate-tested floral rigging.',
      materials:
        materials.length > 0
          ? materials
          : ['Carved Teakwood', 'Heirloom Florals', 'Antique Brass'],
      imageUrl: scenoForm.imageUrl.trim() || '/images/scenography-mandap.jpg',
      mediaGallery: scenoForm.mediaGallery,
      spanClass: '',
      aspectClass: '',
    };

    if (editingScenoId) {
      const existing = data.siteContent.scenographyItems.find(
        (i) => i.id === editingScenoId
      );
      updateScenographyItem(editingScenoId, {
        ...payload,
        index: existing?.index || '01',
        spanClass: existing?.spanClass || 'lg:col-span-7',
        aspectClass: existing?.aspectClass || 'aspect-[4/3] lg:aspect-[16/10]',
      });
      onNotify(`Updated decor piece "${payload.title}".`);
    } else {
      const ok = addScenographyItem(payload);
      if (ok) {
        onNotify(`Added "${payload.title}" to Architectural Scenography.`);
      }
    }
    setScenoDrawerOpen(false);
  };

  // --- Founder & Team Manager state (Max 4 Members) ---
  const [teamDrawerOpen, setTeamDrawerOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [teamForm, setTeamForm] =
    useState<TeamMemberFormState>(EMPTY_TEAM_FORM);
  const [pendingDeleteTeam, setPendingDeleteTeam] =
    useState<TeamMember | null>(null);

  const openCreateTeam = () => {
    if (teamAtLimit) return;
    setEditingTeamId(null);
    setTeamForm(EMPTY_TEAM_FORM);
    setTeamDrawerOpen(true);
  };

  const openEditTeam = (member: TeamMember) => {
    setEditingTeamId(member.id);
    setTeamForm({
      name: member.name,
      role: member.role,
      description: member.description,
      photoUrl: member.photoUrl,
      isFounder: Boolean(member.isFounder),
    });
    setTeamDrawerOpen(true);
  };

  const handleSaveTeamMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamForm.name.trim() || !teamForm.role.trim()) return;

    const payload: Omit<TeamMember, 'id'> = {
      name: teamForm.name.trim(),
      role: teamForm.role.trim(),
      description:
        teamForm.description.trim() ||
        'Senior leadership partner orchestrating bespoke luxury celebrations across India.',
      photoUrl: teamForm.photoUrl.trim() || '/images/team-creative-director.jpg',
      isFounder: teamForm.isFounder,
    };

    if (editingTeamId) {
      updateTeamMember(editingTeamId, payload);
      if (payload.isFounder) {
        setFounderDraft((prev) => ({
          ...prev,
          name: payload.name,
          role: payload.role,
          portraitUrl: payload.photoUrl,
        }));
      }
      onNotify(`Updated team profile for "${payload.name}".`);
    } else {
      const ok = addTeamMember(payload);
      if (ok) {
        if (payload.isFounder) {
          setFounderDraft((prev) => ({
            ...prev,
            name: payload.name,
            role: payload.role,
            portraitUrl: payload.photoUrl,
          }));
        }
        onNotify(`Added "${payload.name}" to the Founder & Team showcase.`);
      }
    }
    setTeamDrawerOpen(false);
  };

  // --- About the Founder Manager state ---
  const [founderDraft, setFounderDraft] = useState<
    Omit<FounderContent, 'bioParagraphs'> & { bioText: string }
  >(() => ({
    name: data.siteContent.founder.name,
    role: data.siteContent.founder.role,
    kicker: data.siteContent.founder.kicker,
    headlinePrimary: data.siteContent.founder.headlinePrimary,
    headlineItalic: data.siteContent.founder.headlineItalic,
    regionsLabel: data.siteContent.founder.regionsLabel,
    statWeddings: data.siteContent.founder.statWeddings,
    statDestinations: data.siteContent.founder.statDestinations,
    statYears: data.siteContent.founder.statYears,
    partnerNote: data.siteContent.founder.partnerNote,
    portraitUrl: data.siteContent.founder.portraitUrl,
    bioText: data.siteContent.founder.bioParagraphs.join('\n\n'),
  }));

  const handleSaveFounder = (e: React.FormEvent) => {
    e.preventDefault();
    const paragraphs = founderDraft.bioText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    updateFounderContent({
      name: founderDraft.name.trim() || 'Raghavendra Singhania',
      role: founderDraft.role.trim() || 'Founder & Principal Wedding Architect',
      kicker: founderDraft.kicker.trim() || 'About the Founder',
      headlinePrimary: founderDraft.headlinePrimary.trim() || 'A lineage of',
      headlineItalic: founderDraft.headlineItalic.trim() || 'ceremonial precision.',
      regionsLabel: founderDraft.regionsLabel.trim() || 'New Delhi · Jaipur · Udaipur',
      statWeddings: founderDraft.statWeddings.trim() || '140+',
      statDestinations: founderDraft.statDestinations.trim() || '22',
      statYears: founderDraft.statYears.trim() || '16 Yrs',
      partnerNote:
        founderDraft.partnerNote.trim() ||
        'Every celebration is led personally by our senior partners.',
      portraitUrl:
        founderDraft.portraitUrl.trim() || '/images/founder-portrait.jpg',
      bioParagraphs:
        paragraphs.length > 0
          ? paragraphs
          : data.siteContent.founder.bioParagraphs,
    });
    onNotify('Founder bio, credentials, and portrait saved live on Home.');
  };

  const subTabs: {
    id: MediaSubSection;
    label: string;
    countLabel?: string;
    icon: React.ElementType;
  }[] = [
    { id: 'logo', label: 'Brand Logo', icon: ImageIcon },
    {
      id: 'hero',
      label: 'Hero Carousel',
      countLabel: `${data.siteContent.heroSlides.length} / ${CMS_LIMITS.HERO_SLIDES}`,
      icon: Film,
    },
    {
      id: 'scenography',
      label: 'Decor & Scenography',
      countLabel: `${data.siteContent.scenographyItems.length} / ${CMS_LIMITS.SCENOGRAPHY_ITEMS}`,
      icon: Layers,
    },
    {
      id: 'founder',
      label: 'Founder & Team',
      countLabel: `${teamMembers.length} / ${CMS_LIMITS.TEAM_MEMBERS}`,
      icon: Users,
    },
    {
      id: 'sections',
      label: 'Home Sections',
      countLabel: '4 Sections',
      icon: Sparkles,
    },
    {
      id: 'process',
      label: 'Process Timeline',
      countLabel: `${processStagesDraft.length} Stages`,
      icon: GitBranch,
    },
    {
      id: 'quiz',
      label: 'Wedding Quiz Builder',
      countLabel: `${quizStepsDraft.length} Steps`,
      icon: ClipboardList,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-[#C59B27]/30 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Live Storefront Media Studio
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Website Media &amp; Content CMS
          </h2>
          <p className="text-xs sm:text-sm text-[#5C4F47] mt-1">
            All updates publish instantaneously to the live Home page, sticky
            header, and editorial footer.
          </p>
        </div>
      </div>

      {/* Sub-Section Switcher */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = section === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`px-4 py-2.5 text-xs font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#9E1B24] text-[#FFFDF9] border-[#9E1B24]'
                  : 'bg-[#FFFDF9] text-[#1E1614] border-[#C59B27]/40 hover:border-[#9E1B24]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {t.countLabel && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? 'bg-[#FFFDF9]/20 text-[#FFFDF9]'
                      : 'bg-[#F3EBE0] text-[#5C4F47]'
                  }`}
                >
                  {t.countLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 1. BRAND LOGO MANAGER */}
      {section === 'logo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#FFFDF9] border border-[#C59B27]/35 p-6 space-y-5">
            <div className="space-y-1.5">
              <h3 className="font-serif text-2xl text-[#1E1614]">
                Brand Logo Manager
              </h3>
              <p className="text-xs text-[#5C4F47] leading-relaxed">
                Upload a transparent PNG, SVG, or WebP logo up to 10 MB. Our
                browser canvas automatically preserves transparency and
                optimizes resolution for crisp Retina rendering.
              </p>
            </div>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleLogoFile(e.target.files?.[0])}
              className="hidden"
            />

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={logoUploading}
                onClick={() => logoInputRef.current?.click()}
                className="w-full h-11 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {logoUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 text-[#F3DF99]" />
                )}
                <span>
                  {logoUploading
                    ? 'Optimizing Logo...'
                    : data.brand.logoDataUrl
                    ? 'Replace Brand Logo (Up to 10 MB)'
                    : 'Upload Brand Logo (Up to 10 MB)'}
                </span>
              </button>
            </div>

            {data.brand.logoFileName && (
              <p className="text-xs text-[#1E1614] bg-[#F3EBE0]/70 border border-[#C59B27]/30 px-3 py-2">
                Active file:{' '}
                <span className="font-medium">{data.brand.logoFileName}</span>
              </p>
            )}
            {logoMeta && (
              <p className="text-xs text-[#1E1614] font-medium flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#9E1B24]" />
                <span>{logoMeta}</span>
              </p>
            )}
            {logoError && (
              <p className="text-xs text-[#9E1B24] font-medium">{logoError}</p>
            )}

            {/* Public Contact & Concierge Settings (persisted to Supabase site_settings) */}
            <form
              onSubmit={handleSaveWhatsAppNumber}
              className="pt-5 border-t border-[#C59B27]/30 space-y-3"
            >
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Public Contact &amp; Concierge Settings</span>
                </p>
                <p className="text-xs text-[#5C4F47] leading-relaxed">
                  Synced dynamically across Footer, Contact Us page, Floating
                  WhatsApp button, and Mobile Menu. Saved to{' '}
                  <code className="text-[11px] text-[#1E1614]">site_settings</code>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="cms-primary-phone"
                    className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                  >
                    Primary Phone Number
                  </label>
                  <input
                    id="cms-primary-phone"
                    type="text"
                    value={effectivePrimaryPhoneDraft}
                    onChange={(e) => setPrimaryPhoneDraft(e.target.value)}
                    placeholder="+91 98732 12595"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="cms-secondary-phone"
                    className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                  >
                    Secondary Phone Number
                  </label>
                  <input
                    id="cms-secondary-phone"
                    type="text"
                    value={effectiveSecondaryPhoneDraft}
                    onChange={(e) => setSecondaryPhoneDraft(e.target.value)}
                    placeholder="+91 98104 64958"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="cms-whatsapp-number"
                    className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                  >
                    Public WhatsApp Number
                  </label>
                  <input
                    id="cms-whatsapp-number"
                    type="text"
                    value={effectiveWhatsappDraft}
                    onChange={(e) => setWhatsappDraft(e.target.value)}
                    placeholder="919871211995"
                    aria-label="Concierge WhatsApp Number"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="cms-concierge-email"
                    className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                  >
                    Concierge Email
                  </label>
                  <input
                    id="cms-concierge-email"
                    type="email"
                    value={effectiveConciergeEmailDraft}
                    onChange={(e) => setConciergeEmailDraft(e.target.value)}
                    placeholder="theweddingdreams2004@gmail.com"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-[#5C4F47] tabular-nums">
                  Active WhatsApp:{' '}
                  <span className="font-medium text-[#1E1614]">
                    {normalizedWhatsappPreview
                      ? `https://wa.me/${normalizedWhatsappPreview}`
                      : `https://wa.me/${DEFAULT_CONCIERGE_WHATSAPP}`}
                  </span>
                </p>
                <button
                  type="submit"
                  className="h-10 px-4 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Save className="w-3.5 h-3.5 text-[#F3DF99]" />
                  <span>Save Contact Details</span>
                </button>
              </div>
            </form>

            {/* Dynamic Footer Content (persisted to Supabase site_settings) */}
            <form
              onSubmit={handleSaveFooterContent}
              className="pt-5 border-t border-[#C59B27]/30 space-y-4"
            >
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Dynamic Footer Content</span>
                </p>
                <p className="text-xs text-[#5C4F47] leading-relaxed">
                  Customize the Footer brand bio, studio address, timings,
                  social links, and signature destinations. Navigation links
                  remain protected in code.
                </p>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="cms-footer-bio"
                  className="block text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                >
                  Footer Brand Bio
                </label>
                <textarea
                  id="cms-footer-bio"
                  rows={3}
                  value={effectiveFooterBio}
                  onChange={(e) => setFooterBioDraft(e.target.value)}
                  placeholder="Short legacy paragraph displayed under the logo..."
                  className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#9E1B24]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="cms-office-address"
                  className="flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                >
                  <MapPin className="w-3 h-3 text-[#C59B27]" />
                  <span>Office Address</span>
                </label>
                <textarea
                  id="cms-office-address"
                  rows={2}
                  value={effectiveOfficeAddress}
                  onChange={(e) => setOfficeAddressDraft(e.target.value)}
                  placeholder="1/202/35, Sadar Bazar Road, Delhi Cantt, New Delhi – 110010"
                  className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#9E1B24]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="cms-business-timings"
                  className="flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                >
                  <Clock className="w-3 h-3 text-[#C59B27]" />
                  <span>Business Timings</span>
                </label>
                <input
                  id="cms-business-timings"
                  type="text"
                  value={effectiveBusinessTimings}
                  onChange={(e) => setBusinessTimingsDraft(e.target.value)}
                  placeholder="10:00 AM – 6:00 PM (Mon – Sun)"
                  className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                />
              </div>

              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium">
                  Social Links (Leave blank to hide icon)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {effectiveSocialLinks.map((social) => (
                    <div key={social.platform} className="space-y-1">
                      <label
                        htmlFor={`cms-social-${social.platform}`}
                        className="block text-[10px] text-[#5C4F47] font-medium"
                      >
                        {social.label} URL
                      </label>
                      <input
                        id={`cms-social-${social.platform}`}
                        type="url"
                        value={social.url}
                        onChange={(e) =>
                          handleSocialLinkChange(social.platform, e.target.value)
                        }
                        placeholder={`https://${social.platform}.com/...`}
                        className="w-full h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium">
                    Signature Destinations ({effectiveDestinations.length})
                  </p>
                  <button
                    type="button"
                    onClick={handleAddDestination}
                    className="px-2.5 py-1 border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#9E1B24] text-[10px] font-medium text-[#1E1614] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3 h-3 text-[#9E1B24]" />
                    <span>Add Destination</span>
                  </button>
                </div>
                <p className="text-[10px] text-[#5C4F47]">
                  Each entry links to{' '}
                  <code className="text-[#1E1614]">/venues?location=...</code>.
                </p>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {effectiveDestinations.map((dest, idx) => (
                    <div
                      key={`dest-row-${idx}`}
                      className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center bg-[#FBF7F0]/60 border border-[#C59B27]/25 p-2"
                    >
                      <input
                        type="text"
                        value={dest.label}
                        onChange={(e) =>
                          handleDestinationChange(idx, 'label', e.target.value)
                        }
                        placeholder="Display Label (e.g. Udaipur Rajasthan)"
                        aria-label={`Destination ${idx + 1} label`}
                        className="h-9 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                      <input
                        type="text"
                        value={dest.location}
                        onChange={(e) =>
                          handleDestinationChange(idx, 'location', e.target.value)
                        }
                        placeholder="Filter Location (e.g. Udaipur Rajasthan)"
                        aria-label={`Destination ${idx + 1} filter location`}
                        className="h-9 px-2.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDestination(idx)}
                        disabled={effectiveDestinations.length <= 1}
                        aria-label={`Remove destination ${dest.label || idx + 1}`}
                        className="h-9 w-9 inline-flex items-center justify-center border border-[#C59B27]/35 bg-[#FFFDF9] text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer justify-self-end"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="h-10 px-4 bg-[#7A1620] hover:bg-[#5E1118] text-[#FFFDF9] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <Save className="w-3.5 h-3.5 text-[#F3DF99]" />
                  <span>Save Footer Content</span>
                </button>
              </div>
            </form>
          </div>

          {/* Live Header & Footer Preview Surfaces */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-6 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                Live Sticky Ivory Header Preview
              </p>
              <div className="bg-[#FBF7F0] border border-[#C59B27]/35 px-5 py-4 flex items-center justify-between gap-4">
                {data.brand.logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <div className="relative inline-flex items-center pr-2.5"><img
                    src={data.brand.logoDataUrl}
                    alt="Brand Logo Header Preview"
                    className="h-14 w-auto max-w-[220px] object-contain"
                  /><span aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-0 text-[10px] font-serif font-semibold leading-none text-[#C59B27]">®</span></div>
                ) : (
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 border border-[#C59B27] bg-[#FFFDF9] flex items-center justify-center font-serif text-lg text-[#9E1B24]">
                      WD
                    </div>
                    <div>
                      <p className="font-serif text-xl text-[#1E1614] leading-none">
                        The Wedding Dreams®
                      </p>
                      <p className="text-[10px] tracking-[0.1em] text-[#5C4F47] mt-1">
                        A complete event solution
                      </p>
                    </div>
                  </div>
                )}
                <div className="hidden sm:flex items-center gap-4 text-[11px] text-[#5C4F47]">
                  <span>Home</span>
                  <span>Venues</span>
                  <span>Vendors</span>
                  <span>Contact</span>
                </div>
              </div>
            </div>

            <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-6 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                Live Champagne Footer Preview
              </p>
              <div className="bg-[#F3EBE0] border border-[#C59B27]/35 px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {data.brand.logoDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <div className="relative inline-flex items-center pr-2.5"><img
                    src={data.brand.logoDataUrl}
                    alt="Brand Logo Footer Preview"
                    className="h-16 w-auto max-w-[240px] object-contain"
                  /><span aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-0 text-[10px] font-serif font-semibold leading-none text-[#C59B27]">®</span></div>
                ) : (
                  <div>
                    <p className="font-serif text-2xl text-[#1E1614]">
                      The Wedding Dreams®
                    </p>
                    <p className="text-xs text-[#5C4F47] mt-0.5">
                      A complete event solution · New Delhi · Udaipur · Jaipur
                    </p>
                  </div>
                )}
                <span className="text-xs text-[#5C4F47]">
                  © 2026 The Wedding Dreams®
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. HERO CAROUSEL MANAGER */}
      {section === 'hero' && (
        <div className="space-y-5">
          <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    Homepage Hero Carousel Slides
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-medium border tabular-nums ${
                      heroAtLimit
                        ? 'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24]'
                        : 'border-[#C59B27]/50 bg-[#F3EBE0] text-[#1E1614]'
                    }`}
                  >
                    {data.siteContent.heroSlides.length} /{' '}
                    {CMS_LIMITS.HERO_SLIDES} Slides Used
                  </span>
                </div>
                <p className="text-xs text-[#5C4F47] mt-0.5">
                  Edit headlines, location notes, poster imagery, or background
                  MP4 video streams.
                </p>
              </div>
              <button
                type="button"
                disabled={heroAtLimit}
                onClick={openCreateHero}
                className="px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Slide</span>
              </button>
            </div>
            {heroAtLimit && (
              <div className="flex items-center gap-2 px-3.5 py-2 bg-[#F3EBE0] border border-[#C59B27]/45 text-xs text-[#1E1614]">
                <AlertCircle className="w-4 h-4 text-[#9E1B24] shrink-0" />
                <span>
                  Maximum {CMS_LIMITS.HERO_SLIDES} Hero Carousel slides reached
                  to preserve fast loading and homepage balance. Please edit or
                  remove an existing slide before adding a new one.
                </span>
              </div>
            )}
          </div>

          {isFetchingCloud ? (
            <AdminCardGridSkeleton
              count={3}
              colsClass="grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
              variant="media"
              label="Loading hero carousel slides"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {data.siteContent.heroSlides.map((slide) => (
              <div
                key={slide.id}
                className="bg-[#FFFDF9] border border-[#C59B27]/35 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-[#F3EBE0] border-b border-[#C59B27]/25 overflow-hidden">
                    {slide.videoUrl && !slide.videoUrl.startsWith('idb://') ? (
                      <video
                        key={slide.videoUrl}
                        src={slide.videoUrl}
                        poster={slide.posterUrl || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={slide.posterUrl}
                        alt={slide.category}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#FBF7F0]/92 border border-[#C59B27]/45 text-[11px] font-medium text-[#1E1614] tabular-nums">
                      Slide {slide.indexLabel}
                    </span>
                    {slide.videoUrl && (
                      <span className="absolute bottom-3 left-3 px-2 py-0.5 bg-[#1E1614]/82 text-[#F3DF99] text-[10px] tabular-nums inline-flex items-center gap-1">
                        <Film className="w-3 h-3" />
                        <span>
                          {slide.videoSizeBytes
                            ? `${formatBytesHuman(slide.videoSizeBytes)}${
                                slide.videoDurationSec
                                  ? ` · ${Math.round(slide.videoDurationSec)}s`
                                  : ''
                              }`
                            : 'HD Film Linked'}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <p className="text-[11px] text-[#9E1B24] uppercase tracking-[0.1em] font-medium">
                      {slide.locationNote}
                    </p>
                    <h4 className="font-serif text-2xl text-[#1E1614] leading-snug">
                      {slide.category}
                    </h4>
                    <p className="text-xs text-[#5C4F47] line-clamp-2 leading-relaxed">
                      {slide.subtitle}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-[#C59B27]/25 bg-[#FBF7F0]/60 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEditHero(slide)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Slide</span>
                  </button>
                  <button
                    type="button"
                    disabled={data.siteContent.heroSlides.length <= 1}
                    onClick={() => setPendingDeleteHero(slide)}
                    className="inline-flex items-center gap-1 text-xs text-[#9E1B24] hover:text-[#1E1614] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
            </div>
          )}
        </div>
      )}

      {/* 3. ARCHITECTURAL DECOR & SCENOGRAPHY MANAGER */}
      {section === 'scenography' && (
        <div className="space-y-5">
          <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    Architectural Decor &amp; Scenography Gallery
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-medium border tabular-nums ${
                      scenoAtLimit
                        ? 'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24]'
                        : 'border-[#C59B27]/50 bg-[#F3EBE0] text-[#1E1614]'
                    }`}
                  >
                    {data.siteContent.scenographyItems.length} /{' '}
                    {CMS_LIMITS.SCENOGRAPHY_ITEMS} Items Used
                  </span>
                </div>
                <p className="text-xs text-[#5C4F47] mt-0.5">
                  Curate the signature mandaps, floral ceilings, and dining
                  installations featured on Home.
                </p>
              </div>
              <button
                type="button"
                disabled={scenoAtLimit}
                onClick={openCreateSceno}
                className="px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Decor Piece</span>
              </button>
            </div>
            {scenoAtLimit && (
              <div className="flex items-center gap-2 px-3.5 py-2 bg-[#F3EBE0] border border-[#C59B27]/45 text-xs text-[#1E1614]">
                <AlertCircle className="w-4 h-4 text-[#9E1B24] shrink-0" />
                <span>
                  Maximum {CMS_LIMITS.SCENOGRAPHY_ITEMS} Decor &amp; Scenography
                  items reached to protect editorial grid rhythm. Edit or delete
                  an existing installation to add a new one.
                </span>
              </div>
            )}
          </div>

          {isFetchingCloud ? (
            <AdminCardGridSkeleton
              count={4}
              colsClass="grid-cols-1 md:grid-cols-2 gap-5"
              variant="media"
              label="Loading scenography installations"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.siteContent.scenographyItems.map((item) => (
              <div
                key={item.id}
                className="bg-[#FFFDF9] border border-[#C59B27]/35 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/10] bg-[#F3EBE0] border-b border-[#C59B27]/25 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#FBF7F0]/92 border border-[#C59B27]/45 text-[11px] font-medium text-[#1E1614] tabular-nums">
                      {item.index} · {item.discipline}
                    </span>
                    {item.mediaGallery &&
                      item.mediaGallery.some((m) => m.type === 'video') && (
                        <span className="absolute bottom-3 right-3 px-2 py-0.5 bg-[#9E1B24] text-[#FFFDF9] text-[10px] font-medium inline-flex items-center gap-1">
                          <Film className="w-3 h-3" />
                          <span>Video</span>
                        </span>
                      )}
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-serif text-2xl text-[#1E1614]">
                        {item.title}
                      </h4>
                      <span className="text-[11px] text-[#9E1B24] shrink-0">
                        {item.region}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C4F47] leading-relaxed">
                      {item.summary}
                    </p>
                    <p className="text-[11px] text-[#5C4F47]/90">
                      <span className="font-medium text-[#1E1614]">
                        Materials:
                      </span>{' '}
                      {item.materials.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-[#C59B27]/25 bg-[#FBF7F0]/60 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEditSceno(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Installation</span>
                  </button>
                  <button
                    type="button"
                    disabled={data.siteContent.scenographyItems.length <= 1}
                    onClick={() => setPendingDeleteSceno(item)}
                    className="inline-flex items-center gap-1 text-xs text-[#9E1B24] hover:text-[#1E1614] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
            </div>
          )}
        </div>
      )}

      {/* 4. FOUNDER & TEAM MANAGER (MAX 4 MEMBERS) */}
      {section === 'founder' && (
        <div className="space-y-6">
          {/* Leadership Roster Manager (Strict Max 4 Members) */}
          <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#C59B27]/25">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                    Founder &amp; Core Team Roster
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-medium border tabular-nums ${
                      teamAtLimit
                        ? 'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24]'
                        : 'border-[#C59B27]/50 bg-[#F3EBE0] text-[#1E1614]'
                    }`}
                  >
                    {teamMembers.length} / {CMS_LIMITS.TEAM_MEMBERS} Members
                    Used
                  </span>
                </div>
                <p className="text-xs text-[#5C4F47] mt-0.5">
                  Manage up to 4 studio leaders (Founder Spotlight + up to 3
                  core directors) displayed live on the Home page.
                </p>
              </div>
              <button
                type="button"
                disabled={teamAtLimit}
                onClick={openCreateTeam}
                className="px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5 text-[#F3DF99]" />
                <span>Add Team Member</span>
              </button>
            </div>

            {teamAtLimit && (
              <div className="flex items-center gap-2 px-3.5 py-2 bg-[#F3EBE0] border border-[#C59B27]/45 text-xs text-[#1E1614]">
                <AlertCircle className="w-4 h-4 text-[#9E1B24] shrink-0" />
                <span>
                  Maximum {CMS_LIMITS.TEAM_MEMBERS} team members reached (1
                  Founder + 3 Core Leaders). Edit or remove a profile to add
                  someone new.
                </span>
              </div>
            )}

            {isFetchingCloud ? (
              <AdminCardGridSkeleton
                count={4}
                colsClass="grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"
                variant="team"
                label="Loading founder and team roster"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {teamMembers.map((member) => (
                <article
                  key={member.id}
                  className="bg-[#FBF7F0] border border-[#C59B27]/35 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[4/4.2] bg-[#F3EBE0] border-b border-[#C59B27]/25 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                      {member.isFounder && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#9E1B24] text-[#FFFDF9] text-[10px] font-medium inline-flex items-center gap-1">
                          <Award className="w-3 h-3 text-[#F3DF99]" />
                          <span>Founder</span>
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <p className="text-[10px] uppercase tracking-[0.1em] text-[#9E1B24] font-medium">
                        {member.role}
                      </p>
                      <h4 className="font-serif text-xl text-[#1E1614] leading-snug">
                        {member.name}
                      </h4>
                      <p className="text-xs text-[#5C4F47] line-clamp-3 leading-relaxed">
                        {member.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-[#C59B27]/25 bg-[#FFFDF9] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openEditTeam(member)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={teamMembers.length <= 1}
                      onClick={() => setPendingDeleteTeam(member)}
                      className="inline-flex items-center gap-1 text-xs text-[#9E1B24] hover:text-[#1E1614] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </article>
              ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSaveFounder}
            className="bg-[#FFFDF9] border border-[#C59B27]/35 p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#C59B27]/25">
              <div>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                  Founder Editorial Story &amp; Studio Credentials
                </h3>
                <p className="text-xs text-[#5C4F47] mt-0.5">
                  Bio paragraphs below directly feed the word-by-word scroll
                  reveal in the About the Founder &amp; Team section.
                </p>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5 text-[#F3DF99]" />
                <span>Save Founder Story</span>
              </button>
            </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 space-y-4">
              <ImagePickerField
                label="Founder Portrait Photograph"
                value={founderDraft.portraitUrl}
                onChange={(url) =>
                  setFounderDraft((prev) => ({ ...prev, portraitUrl: url }))
                }
                fallbackImage="/images/founder-portrait.jpg"
                aspectClass="aspect-[3/4]"
                helperText="Recommended vertical 3:4 editorial portrait (paste URL or upload up to 10 MB)."
              />
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Founder Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={founderDraft.name}
                    onChange={(e) =>
                      setFounderDraft((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Title / Credentials
                  </label>
                  <input
                    type="text"
                    required
                    value={founderDraft.role}
                    onChange={(e) =>
                      setFounderDraft((p) => ({ ...p, role: e.target.value }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Section Kicker
                  </label>
                  <input
                    type="text"
                    value={founderDraft.kicker}
                    onChange={(e) =>
                      setFounderDraft((p) => ({ ...p, kicker: e.target.value }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Headline (Primary)
                  </label>
                  <input
                    type="text"
                    value={founderDraft.headlinePrimary}
                    onChange={(e) =>
                      setFounderDraft((p) => ({
                        ...p,
                        headlinePrimary: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Headline (Italic Crimson)
                  </label>
                  <input
                    type="text"
                    value={founderDraft.headlineItalic}
                    onChange={(e) =>
                      setFounderDraft((p) => ({
                        ...p,
                        headlineItalic: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Weddings Stat
                  </label>
                  <input
                    type="text"
                    value={founderDraft.statWeddings}
                    onChange={(e) =>
                      setFounderDraft((p) => ({
                        ...p,
                        statWeddings: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Destinations Stat
                  </label>
                  <input
                    type="text"
                    value={founderDraft.statDestinations}
                    onChange={(e) =>
                      setFounderDraft((p) => ({
                        ...p,
                        statDestinations: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Legacy Years
                  </label>
                  <input
                    type="text"
                    value={founderDraft.statYears}
                    onChange={(e) =>
                      setFounderDraft((p) => ({
                        ...p,
                        statYears: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] tabular-nums focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Studio Regions
                  </label>
                  <input
                    type="text"
                    value={founderDraft.regionsLabel}
                    onChange={(e) =>
                      setFounderDraft((p) => ({
                        ...p,
                        regionsLabel: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1E1614] mb-1">
                  Founder Bio Paragraphs (Separate paragraphs with a blank line)
                </label>
                <textarea
                  rows={8}
                  value={founderDraft.bioText}
                  onChange={(e) =>
                    setFounderDraft((p) => ({ ...p, bioText: e.target.value }))
                  }
                  className="w-full p-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#9E1B24]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1E1614] mb-1">
                  Signature Footnote / Partner Guarantee
                </label>
                <input
                  type="text"
                  value={founderDraft.partnerNote}
                  onChange={(e) =>
                    setFounderDraft((p) => ({
                      ...p,
                      partnerNote: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                />
              </div>
            </div>
          </div>
        </form>
        </div>
      )}

      {/* 5. ATELIER SHOWCASE & SIGNATURE EXPERIENCES */}
      {section === 'sections' && (
        <div className="space-y-8">
          {/* Card A: Atelier Showcase (ScrollExpand Section) */}
          <form
            onSubmit={handleSaveAtelierShowcase}
            className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C59B27]/25">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium">
                  Card A · Homepage ScrollExpand
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                  Atelier Showcase
                </h3>
                <p className="text-xs text-[#5C4F47] mt-1">
                  Controls the expanding full-bleed showcase between Curated
                  Venues and Destinations.
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-medium tracking-wide cursor-pointer shrink-0"
              >
                <Save className="w-4 h-4 text-[#F3DF99]" />
                <span>Save Atelier Showcase</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-4">
                <div>
                  <span className="block text-xs font-medium text-[#1E1614] mb-1.5">
                    Media Type
                  </span>
                  <div className="inline-flex rounded-xl border border-[#C59B27]/45 bg-[#FBF7F0] p-1">
                    {(['image', 'video'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          setAtelierDraft((prev) => ({
                            ...prev,
                            mediaType: mode,
                          }))
                        }
                        className={`px-4 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer ${
                          atelierDraft.mediaType === mode
                            ? 'bg-[#7A1620] text-[#FBF7F0]'
                            : 'text-[#5C4F47] hover:text-[#1E1614]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {atelierDraft.mediaType === 'image' ? (
                  <ImagePickerField
                    label="Showcase Image (wedding-media or URL)"
                    value={atelierDraft.mediaUrl}
                    onChange={(url) =>
                      setAtelierDraft((prev) => ({ ...prev, mediaUrl: url }))
                    }
                    fallbackImage={DEFAULT_ATELIER_SHOWCASE.mediaUrl}
                  />
                ) : (
                  <div className="space-y-4">
                    <VideoUploadField
                      label="Showcase Video"
                      videoUrl={atelierDraft.mediaUrl}
                      posterUrl={atelierDraft.posterUrl}
                      onChange={({ videoUrl }) =>
                        setAtelierDraft((prev) => ({
                          ...prev,
                          mediaUrl: videoUrl,
                        }))
                      }
                    />
                    <ImagePickerField
                      label="Video Poster Fallback Image"
                      value={atelierDraft.posterUrl || ''}
                      onChange={(url) =>
                        setAtelierDraft((prev) => ({ ...prev, posterUrl: url }))
                      }
                      fallbackImage={DEFAULT_ATELIER_SHOWCASE.mediaUrl}
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Initial Centered Title
                  </label>
                  <input
                    type="text"
                    value={atelierDraft.initialTitle}
                    onChange={(e) =>
                      setAtelierDraft((prev) => ({
                        ...prev,
                        initialTitle: e.target.value,
                      }))
                    }
                    placeholder={DEFAULT_ATELIER_SHOWCASE.initialTitle}
                    className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Revealed Overlay Heading
                  </label>
                  <input
                    type="text"
                    value={atelierDraft.overlayHeading}
                    onChange={(e) =>
                      setAtelierDraft((prev) => ({
                        ...prev,
                        overlayHeading: e.target.value,
                      }))
                    }
                    placeholder={DEFAULT_ATELIER_SHOWCASE.overlayHeading}
                    className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Revealed Overlay Description
                  </label>
                  <textarea
                    rows={4}
                    value={atelierDraft.overlayDescription}
                    onChange={(e) =>
                      setAtelierDraft((prev) => ({
                        ...prev,
                        overlayDescription: e.target.value,
                      }))
                    }
                    placeholder={DEFAULT_ATELIER_SHOWCASE.overlayDescription}
                    className="w-full p-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#7A1620]"
                  />
                </div>
              </div>
            </div>
          </form>

          {/* Card B: Signature Wedding Experiences (AccordionGallery — 5 Panels) */}
          <form
            onSubmit={handleSaveExperiences}
            className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C59B27]/25">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium">
                  Card B · Homepage AccordionGallery
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                  Signature Wedding Experiences (5 Panels)
                </h3>
                <p className="text-xs text-[#5C4F47] mt-1">
                  Customize each expanding experience panel&apos;s photography,
                  title, subtitle, and destination route.
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-medium tracking-wide cursor-pointer shrink-0"
              >
                <Save className="w-4 h-4 text-[#F3DF99]" />
                <span>Save All 5 Panels</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5">
              {experiencesDraft.map((panel, idx) => (
                <div
                  key={panel.id || idx}
                  className="rounded-2xl border border-[#C59B27]/35 bg-[#FBF7F0] p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
                >
                  <div className="lg:col-span-5">
                    <ImagePickerField
                      label={`Panel 0${idx + 1} Image`}
                      value={panel.image}
                      onChange={(url) =>
                        setExperiencesDraft((prev) =>
                          prev.map((p, i) =>
                            i === idx ? { ...p, image: url } : p
                          )
                        )
                      }
                      fallbackImage={
                        DEFAULT_SIGNATURE_EXPERIENCES[idx]?.image ||
                        '/images/hero-destination-palace.jpg'
                      }
                    />
                  </div>

                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#1E1614] mb-1">
                          Panel 0{idx + 1} Label
                        </label>
                        <input
                          type="text"
                          value={panel.label}
                          onChange={(e) =>
                            setExperiencesDraft((prev) =>
                              prev.map((p, i) =>
                                i === idx ? { ...p, label: e.target.value } : p
                              )
                            )
                          }
                          className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#1E1614] mb-1">
                          Destination Link
                        </label>
                        <input
                          type="text"
                          value={panel.link}
                          onChange={(e) =>
                            setExperiencesDraft((prev) =>
                              prev.map((p, i) =>
                                i === idx ? { ...p, link: e.target.value } : p
                              )
                            )
                          }
                          placeholder="/venues"
                          className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1E1614] mb-1">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={panel.subtitle}
                        onChange={(e) =>
                          setExperiencesDraft((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, subtitle: e.target.value } : p
                            )
                          )
                        }
                        className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </form>

          {/* Card C: Trending Locations (Seasonal Marquee) */}
          <form
            onSubmit={handleSaveTrendingLocations}
            className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C59B27]/25">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Card C · Homepage Hover Marquee</span>
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                  Trending Locations (Seasonal)
                </h3>
                <p className="text-xs text-[#5C4F47] mt-1">
                  Manage the seasonal marquee regions, hover thumbnail images
                  (auto-compressed to WebP), order, and venue filter queries.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleAddTrendingLocation}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] text-xs font-medium cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#7A1620]" />
                  <span>Add Location</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-medium tracking-wide cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#F3DF99]" />
                  <span>Save Locations</span>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {trendingDraft.map((loc, idx) => (
                <div
                  key={loc.id || `loc-${idx}`}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 rounded-2xl bg-[#FBF7F0]/75 border border-[#C59B27]/30 items-start"
                >
                  <div className="lg:col-span-5">
                    <ImagePickerField
                      label={`Location 0${idx + 1} Marquee Thumbnail`}
                      value={loc.image}
                      storageFolder="trending-locations"
                      onChange={(url) =>
                        setTrendingDraft((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, image: url } : item
                          )
                        )
                      }
                      fallbackImage={
                        DEFAULT_TRENDING_LOCATIONS[idx]?.image ||
                        '/images/hero-destination-palace.jpg'
                      }
                    />
                  </div>

                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-semibold tabular-nums">
                        Region {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMoveTrendingLocation(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${loc.label || `location ${idx + 1}`} up`}
                          className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveTrendingLocation(idx, 1)}
                          disabled={idx === trendingDraft.length - 1}
                          aria-label={`Move ${loc.label || `location ${idx + 1}`} down`}
                          className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveTrendingLocation(idx)}
                          disabled={trendingDraft.length <= 1}
                          aria-label={`Remove ${loc.label || `location ${idx + 1}`}`}
                          className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FFFDF9] hover:bg-[#9E1B24] hover:text-[#FFFDF9] text-[#9E1B24] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#1E1614] mb-1">
                          City / Region Name
                        </label>
                        <input
                          type="text"
                          value={loc.label}
                          onChange={(e) =>
                            setTrendingDraft((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, label: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="e.g., Udaipur"
                          className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#1E1614] mb-1">
                          Subtitle / Tag
                        </label>
                        <input
                          type="text"
                          value={loc.meta}
                          onChange={(e) =>
                            setTrendingDraft((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, meta: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="e.g., Lake Palaces"
                          className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1E1614] mb-1">
                        Target Filter Query
                      </label>
                      <input
                        type="text"
                        value={loc.locationQuery}
                        onChange={(e) =>
                          setTrendingDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, locationQuery: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="e.g., Udaipur Rajasthan"
                        className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                      />
                      <p className="text-[11px] text-[#5C4F47] mt-1">
                        Links to{' '}
                        <code className="text-[#1E1614]">
                          /venues?location=
                          {encodeURIComponent(
                            loc.locationQuery.trim() || loc.label.trim() || 'City'
                          )}
                        </code>
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </form>

          {/* Card D: Why Choose Us (4 Pillars) */}
          <form
            onSubmit={handleSaveWhyChooseCards}
            className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C59B27]/25">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <Flower2 className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Card D · The Atelier Standard</span>
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                  Why Choose Us Cards (4 Pillars)
                </h3>
                <p className="text-xs text-[#5C4F47] mt-1">
                  Customize each pillar&apos;s photo (auto-compressed to WebP),
                  big stat (supports <code>15+</code>, <code>100%</code>,{' '}
                  <code>Max 12</code>, <code>24×7</code>), title, and copy.
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-medium tracking-wide cursor-pointer shrink-0"
              >
                <Save className="w-4 h-4 text-[#F3DF99]" />
                <span>Save Why Choose Us</span>
              </button>
            </div>

            <div className="space-y-4">
              {whyChooseDraft.map((card, idx) => (
                <div
                  key={card.id || `why-${idx}`}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 rounded-2xl bg-[#FBF7F0]/75 border border-[#C59B27]/30 items-start"
                >
                  <div className="lg:col-span-5">
                    <ImagePickerField
                      label={`Card 0${idx + 1} Photo`}
                      value={card.imageUrl}
                      aspectClass="aspect-[4/3]"
                      storageFolder="why-choose-us"
                      onChange={(url) =>
                        setWhyChooseDraft((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, imageUrl: url } : item
                          )
                        )
                      }
                      fallbackImage={
                        DEFAULT_WHY_CHOOSE_CARDS[idx]?.imageUrl ||
                        '/images/why-heritage-experience.jpg'
                      }
                    />
                  </div>

                  <div className="lg:col-span-7 space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#1E1614] mb-1">
                          Big Stat / Number
                        </label>
                        <input
                          type="text"
                          value={card.stat}
                          onChange={(e) =>
                            setWhyChooseDraft((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, stat: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder={DEFAULT_WHY_CHOOSE_CARDS[idx]?.stat}
                          className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#9E1B24] font-semibold focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#1E1614] mb-1">
                          Card 0{idx + 1} Title
                        </label>
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) =>
                            setWhyChooseDraft((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, title: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder={DEFAULT_WHY_CHOOSE_CARDS[idx]?.title}
                          className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1E1614] mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        value={card.description}
                        onChange={(e) =>
                          setWhyChooseDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, description: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder={DEFAULT_WHY_CHOOSE_CARDS[idx]?.description}
                        className="w-full p-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#7A1620]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </form>
        </div>
      )}

      {/* 6. PROCESS TIMELINE (5-STAGE BLUEPRINT) */}
      {section === 'process' && (
        <form onSubmit={handleSaveProcessTimeline} className="space-y-6">
          {/* Header & Save Bar */}
          <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#C59B27]/25">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Homepage · How We Orchestrate Your Celebration</span>
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                  Process Timeline &amp; Center Line Style
                </h3>
                <p className="text-xs text-[#5C4F47] mt-1">
                  Customize the vertical connector style, reorder or add stages,
                  and attach optional WebP photos or short (&le;10s) muted
                  looping videos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleAddProcessStage}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] text-xs font-medium cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#7A1620]" />
                  <span>Add Stage</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-medium tracking-wide cursor-pointer"
                >
                  <Save className="w-4 h-4 text-[#F3DF99]" />
                  <span>Save Timeline</span>
                </button>
              </div>
            </div>

            {/* Center Line Style Switcher */}
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#1E1614]">
                Center Line Style
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {TIMELINE_LINE_OPTIONS.map((opt) => {
                  const active = timelineLineStyleDraft === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTimelineLineStyleDraft(opt.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                        active
                          ? 'bg-[#7A1620]/6 border-[#7A1620] ring-1 ring-[#7A1620]/30'
                          : 'bg-[#FBF7F0] border-[#C59B27]/35 hover:border-[#7A1620]/60'
                      }`}
                    >
                      {/* Miniature Live Line Preview */}
                      <span
                        aria-hidden="true"
                        className="relative h-12 w-6 shrink-0 flex items-center justify-center"
                      >
                        {opt.id === 'royal-thread' && (
                          <svg viewBox="0 0 24 48" className="w-6 h-12" fill="none">
                            <path
                              d="M12 2 C 7 14, 17 34, 12 46"
                              stroke="#C59B27"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle cx="12" cy="24" r="5" fill="#F3EBE0" stroke="#C59B27" strokeWidth="1.4" />
                            <circle cx="12" cy="24" r="2" fill="#9E1B24" />
                          </svg>
                        )}
                        {opt.id === 'minimal-gold' && (
                          <>
                            <span className="h-full w-[1.5px] bg-[#C59B27]" />
                            <span className="absolute w-3 h-3 rounded-full bg-[#F3EBE0] border-2 border-[#C59B27] flex items-center justify-center">
                              <span className="w-1 h-1 rounded-full bg-[#7A1620]" />
                            </span>
                          </>
                        )}
                        {opt.id === 'dotted-heritage' && (
                          <>
                            <span className="h-full border-l-2 border-dashed border-[#C59B27]" />
                            <span className="absolute w-3 h-3 rotate-45 bg-[#F3EBE0] border border-[#C59B27] flex items-center justify-center">
                              <span className="w-1 h-1 bg-[#9E1B24]" />
                            </span>
                          </>
                        )}
                        {opt.id === 'glowing-track' && (
                          <>
                            <span className="h-full w-[3px] rounded-full bg-gradient-to-b from-[#7A1620] via-[#9E1B24] to-[#C59B27]" />
                            <span className="absolute w-3.5 h-3.5 rounded-full bg-gradient-to-br from-[#9E1B24] to-[#C59B27] shadow-[0_0_8px_rgba(197,155,39,0.75)] flex items-center justify-center">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#FFFDF9]" />
                            </span>
                          </>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#1E1614]">
                          {opt.label}
                        </span>
                        <span className="block text-[10px] text-[#5C4F47] leading-snug mt-0.5">
                          {opt.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Stage Editors */}
          <div className="space-y-4">
            {processStagesDraft.map((stage, idx) => (
              <div
                key={stage.id || `stage-${idx}`}
                className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C59B27]/20">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-lg bg-[#7A1620]/10 text-[#7A1620] text-xs font-semibold tabular-nums">
                      {stage.number || String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-serif text-xl text-[#1E1614]">
                      {stage.title.trim() || `New Stage ${idx + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveProcessStage(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move stage ${idx + 1} up`}
                      className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveProcessStage(idx, 1)}
                      disabled={idx === processStagesDraft.length - 1}
                      aria-label={`Move stage ${idx + 1} down`}
                      className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveProcessStage(idx)}
                      disabled={processStagesDraft.length <= 1}
                      aria-label={`Delete stage ${idx + 1}`}
                      className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FBF7F0] hover:bg-[#9E1B24] hover:text-[#FFFDF9] text-[#9E1B24] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Stage #
                    </label>
                    <input
                      type="text"
                      value={stage.number}
                      onChange={(e) =>
                        setProcessStagesDraft((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, number: e.target.value } : s
                          )
                        )
                      }
                      placeholder="01"
                      className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] tabular-nums focus:outline-none focus:border-[#7A1620]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Badge Label
                    </label>
                    <input
                      type="text"
                      value={stage.badge || ''}
                      onChange={(e) =>
                        setProcessStagesDraft((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, badge: e.target.value } : s
                          )
                        )
                      }
                      placeholder="STAGE 01"
                      className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Stage Title
                    </label>
                    <input
                      type="text"
                      value={stage.title}
                      onChange={(e) =>
                        setProcessStagesDraft((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, title: e.target.value } : s
                          )
                        )
                      }
                      placeholder="e.g., Private Family Consultation"
                      className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      value={stage.description}
                      onChange={(e) =>
                        setProcessStagesDraft((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, description: e.target.value } : s
                          )
                        )
                      }
                      placeholder="Short editorial description of this planning phase..."
                      className="w-full p-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#7A1620]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Key Deliverable
                    </label>
                    <textarea
                      rows={3}
                      value={stage.deliverable}
                      onChange={(e) =>
                        setProcessStagesDraft((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, deliverable: e.target.value } : s
                          )
                        )
                      }
                      placeholder="e.g., Bespoke Celebration Brief & Family Ritual Calendar"
                      className="w-full p-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#7A1620]"
                    />
                  </div>
                </div>

                {/* Media Type Selector + Conditional Uploader */}
                <div className="pt-3 border-t border-[#C59B27]/20 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#1E1614]">
                      Optional Stage Media
                    </span>
                    <div className="inline-flex rounded-xl border border-[#C59B27]/45 bg-[#FBF7F0] p-1">
                      {(
                        [
                          { id: 'none', label: 'No Media' },
                          { id: 'image', label: 'Photo' },
                          { id: 'video', label: '10s Video' },
                        ] as { id: ProcessStageMediaType; label: string }[]
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            setProcessStagesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? {
                                      ...s,
                                      mediaType: mode.id,
                                      mediaUrl:
                                        mode.id === 'none'
                                          ? ''
                                          : s.mediaType === mode.id
                                            ? s.mediaUrl
                                            : '',
                                    }
                                  : s
                              )
                            )
                          }
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            stage.mediaType === mode.id
                              ? 'bg-[#7A1620] text-[#FBF7F0]'
                              : 'text-[#5C4F47] hover:text-[#1E1614]'
                          }`}
                        >
                          {mode.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {stage.mediaType === 'image' && (
                    <div className="max-w-lg">
                      <ImagePickerField
                        label="Stage Editorial Photo (16:9 · auto-compressed to WebP)"
                        value={stage.mediaUrl || ''}
                        aspectClass="aspect-[16/9]"
                        storageFolder="process-timeline"
                        onChange={(url) =>
                          setProcessStagesDraft((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, mediaUrl: url } : s
                            )
                          )
                        }
                        fallbackImage="/images/scenography-mandap.jpg"
                      />
                    </div>
                  )}

                  {stage.mediaType === 'video' && (
                    <div className="max-w-xl">
                      <VideoUploadField
                        label="Short Stage Video (16:9 muted looping film)"
                        videoUrl={stage.mediaUrl || ''}
                        recommendedLabel="Recommended: short <=10s compressed MP4/WebM (muted autoplay loop, preload metadata)"
                        softDurationWarnSec={12}
                        cloudFolder="the-wedding-dreams/process-timeline"
                        onChange={({ videoUrl }) =>
                          setProcessStagesDraft((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, mediaUrl: videoUrl } : s
                            )
                          )
                        }
                        onNotify={onNotify}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </form>
      )}

      {/* 7. WEDDING QUIZ BUILDER */}
      {section === 'quiz' && (
        <form onSubmit={handleSaveQuizBuilder} className="space-y-6">
          <div className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-[#C59B27]" />
                <span>Homepage · Interactive Discovery Quiz</span>
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                Wedding Quiz Builder ({quizStepsDraft.length} Steps)
              </h3>
              <p className="text-xs text-[#5C4F47] mt-1">
                Add, remove, or reorder quiz steps (e.g., add a 6th tab for
                seasonal trends). Options with a photo render rich photo cards;
                options without one render clean luxury cards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleAddQuizStep}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-[#1E1614] text-xs font-medium cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#7A1620]" />
                <span>Add Step</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-medium tracking-wide cursor-pointer"
              >
                <Save className="w-4 h-4 text-[#F3DF99]" />
                <span>Save Quiz</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {quizStepsDraft.map((quizStep, sIdx) => {
              const isExpanded = expandedQuizStepIdx === sIdx;
              return (
                <div
                  key={quizStep.id || `quiz-step-${sIdx}`}
                  className="bg-[#FFFDF9] border border-[#C59B27]/40 rounded-2xl overflow-hidden"
                >
                  {/* Step Accordion Header */}
                  <div className="p-4 sm:p-5 bg-[#FBF7F0]/75 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedQuizStepIdx(isExpanded ? -1 : sIdx)
                      }
                      className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <span className="px-2.5 py-1 rounded-lg bg-[#7A1620]/10 text-[#7A1620] text-xs font-semibold tabular-nums shrink-0">
                        {String(sIdx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className="font-serif text-xl text-[#1E1614] truncate">
                          {quizStep.tabLabel || `Step ${sIdx + 1}`}
                        </p>
                        <p className="text-[11px] text-[#5C4F47] truncate">
                          {quizStep.options.length} options ·{' '}
                          {quizStep.selectionMode === 'multiple'
                            ? 'Multi-Select'
                            : 'Single Select'}
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-[#7A1620] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#5C4F47] shrink-0" />
                      )}
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveQuizStep(sIdx, -1)}
                        disabled={sIdx === 0}
                        aria-label={`Move step ${sIdx + 1} up`}
                        className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveQuizStep(sIdx, 1)}
                        disabled={sIdx === quizStepsDraft.length - 1}
                        aria-label={`Move step ${sIdx + 1} down`}
                        className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FFFDF9] hover:border-[#7A1620] text-[#1E1614] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuizStep(sIdx)}
                        disabled={quizStepsDraft.length <= 1}
                        aria-label={`Delete step ${sIdx + 1}`}
                        className="h-8 w-8 rounded-lg border border-[#C59B27]/40 bg-[#FFFDF9] hover:bg-[#9E1B24] hover:text-[#FFFDF9] text-[#9E1B24] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Step Editor Body */}
                  {isExpanded && (
                    <div className="p-5 sm:p-6 space-y-5 border-t border-[#C59B27]/25">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                        <div className="sm:col-span-4">
                          <label className="block text-xs font-medium text-[#1E1614] mb-1">
                            Tab Label
                          </label>
                          <input
                            type="text"
                            value={quizStep.tabLabel}
                            onChange={(e) =>
                              setQuizStepsDraft((prev) =>
                                prev.map((s, i) =>
                                  i === sIdx
                                    ? { ...s, tabLabel: e.target.value }
                                    : s
                                )
                              )
                            }
                            placeholder="e.g., Seasonal Trends"
                            className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-xs font-medium text-[#1E1614] mb-1">
                            Selection Mode
                          </label>
                          <select
                            value={quizStep.selectionMode}
                            onChange={(e) =>
                              setQuizStepsDraft((prev) =>
                                prev.map((s, i) =>
                                  i === sIdx
                                    ? {
                                        ...s,
                                        selectionMode: e.target
                                          .value as QuizSelectionMode,
                                      }
                                    : s
                                )
                              )
                            }
                            className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                          >
                            <option value="single">Single Select</option>
                            <option value="multiple">Multi-Select</option>
                          </select>
                        </div>
                        <div className="sm:col-span-5">
                          <label className="block text-xs font-medium text-[#1E1614] mb-1">
                            Question Title
                          </label>
                          <input
                            type="text"
                            value={quizStep.questionTitle}
                            onChange={(e) =>
                              setQuizStepsDraft((prev) =>
                                prev.map((s, i) =>
                                  i === sIdx
                                    ? { ...s, questionTitle: e.target.value }
                                    : s
                                )
                              )
                            }
                            className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#1E1614] mb-1">
                          Question Subtitle
                        </label>
                        <input
                          type="text"
                          value={quizStep.questionSubtitle}
                          onChange={(e) =>
                            setQuizStepsDraft((prev) =>
                              prev.map((s, i) =>
                                i === sIdx
                                  ? { ...s, questionSubtitle: e.target.value }
                                  : s
                              )
                            )
                          }
                          className="w-full h-10 px-3 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 text-xs sm:text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                        />
                      </div>

                      {/* Options Editor */}
                      <div className="pt-3 border-t border-[#C59B27]/20 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#9E1B24]">
                            Options ({quizStep.options.length})
                          </p>
                          <button
                            type="button"
                            onClick={() => handleAddQuizOption(sIdx)}
                            className="px-3 py-1.5 rounded-lg border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3 text-[#7A1620]" />
                            <span>Add Option</span>
                          </button>
                        </div>

                        <div className="space-y-3">
                          {quizStep.options.map((opt, oIdx) => (
                            <div
                              key={opt.id || `opt-${sIdx}-${oIdx}`}
                              className="p-4 rounded-xl bg-[#FBF7F0]/75 border border-[#C59B27]/30 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
                            >
                              <div className="lg:col-span-4">
                                <ImagePickerField
                                  label="Optional Photo (auto-compressed WebP)"
                                  value={opt.imageUrl || ''}
                                  aspectClass="aspect-[4/3]"
                                  storageFolder="quiz-options"
                                  fallbackImage=""
                                  onChange={(url) =>
                                    setQuizStepsDraft((prev) =>
                                      prev.map((s, i) =>
                                        i === sIdx
                                          ? {
                                              ...s,
                                              options: s.options.map((o, oi) =>
                                                oi === oIdx
                                                  ? { ...o, imageUrl: url }
                                                  : o
                                              ),
                                            }
                                          : s
                                      )
                                    )
                                  }
                                />
                              </div>

                              <div className="lg:col-span-8 space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                                    <div>
                                      <label className="block text-[11px] font-medium text-[#1E1614] mb-1">
                                        Option Label
                                      </label>
                                      <input
                                        type="text"
                                        value={opt.label}
                                        onChange={(e) =>
                                          setQuizStepsDraft((prev) =>
                                            prev.map((s, i) =>
                                              i === sIdx
                                                ? {
                                                    ...s,
                                                    options: s.options.map((o, oi) =>
                                                      oi === oIdx
                                                        ? {
                                                            ...o,
                                                            label: e.target.value,
                                                          }
                                                        : o
                                                    ),
                                                  }
                                                : s
                                            )
                                          )
                                        }
                                        className="w-full h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-medium text-[#1E1614] mb-1">
                                        Tag / Theme (optional)
                                      </label>
                                      <input
                                        type="text"
                                        value={opt.tag || ''}
                                        onChange={(e) =>
                                          setQuizStepsDraft((prev) =>
                                            prev.map((s, i) =>
                                              i === sIdx
                                                ? {
                                                    ...s,
                                                    options: s.options.map((o, oi) =>
                                                      oi === oIdx
                                                        ? {
                                                            ...o,
                                                            tag: e.target.value,
                                                          }
                                                        : o
                                                    ),
                                                  }
                                                : s
                                            )
                                          )
                                        }
                                        placeholder="e.g., Royal Heritage"
                                        className="w-full h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                                      />
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleRemoveQuizOption(sIdx, oIdx)
                                    }
                                    disabled={quizStep.options.length <= 1}
                                    aria-label={`Remove option ${opt.label || oIdx + 1}`}
                                    className="mt-5 h-9 w-9 rounded-lg border border-[#C59B27]/35 bg-[#FFFDF9] hover:bg-[#9E1B24] hover:text-[#FFFDF9] text-[#9E1B24] inline-flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-medium text-[#1E1614] mb-1">
                                    Description
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={opt.description}
                                    onChange={(e) =>
                                      setQuizStepsDraft((prev) =>
                                        prev.map((s, i) =>
                                          i === sIdx
                                            ? {
                                                ...s,
                                                options: s.options.map((o, oi) =>
                                                  oi === oIdx
                                                    ? {
                                                        ...o,
                                                        description:
                                                          e.target.value,
                                                      }
                                                    : o
                                                ),
                                              }
                                            : s
                                        )
                                      )
                                    }
                                    className="w-full p-2.5 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/35 text-xs text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#7A1620]"
                                  />
                                </div>

                                <div className="max-w-[160px]">
                                  <label className="block text-[11px] font-medium text-[#1E1614] mb-1">
                                    Weight (optional)
                                  </label>
                                  <input
                                    type="number"
                                    value={opt.weight ?? ''}
                                    onChange={(e) =>
                                      setQuizStepsDraft((prev) =>
                                        prev.map((s, i) =>
                                          i === sIdx
                                            ? {
                                                ...s,
                                                options: s.options.map((o, oi) =>
                                                  oi === oIdx
                                                    ? {
                                                        ...o,
                                                        weight:
                                                          e.target.value === ''
                                                            ? undefined
                                                            : Number(
                                                                e.target.value
                                                              ),
                                                      }
                                                    : o
                                                ),
                                              }
                                            : s
                                        )
                                      )
                                    }
                                    placeholder="e.g., 450"
                                    className="w-full h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/35 text-xs tabular-nums text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </form>
      )}

      {/* Hero Slide Create/Edit Slide-Over Drawer */}
      <AnimatePresence>
        {heroDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHeroDrawerOpen(false)}
            className="fixed inset-0 z-[65] bg-[#1E1614]/45 backdrop-blur-sm flex justify-end"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl h-full bg-[#FFFDF9] border-l border-[#C59B27]/45 overflow-y-auto p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <form
                id="hero-slide-form"
                onSubmit={handleSaveHero}
                className="space-y-5"
              >
                <div className="flex items-start justify-between pb-4 border-b border-[#C59B27]/25">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24]">
                      Hero Carousel CMS
                    </p>
                    <h3 className="font-serif text-3xl text-[#1E1614]">
                      {editingHeroId ? 'Edit Hero Slide' : 'Add New Hero Slide'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHeroDrawerOpen(false)}
                    className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Slide Headline *
                  </label>
                  <input
                    type="text"
                    required
                    value={heroForm.category}
                    onChange={(e) =>
                      setHeroForm((p) => ({ ...p, category: e.target.value }))
                    }
                    placeholder="e.g., Royal Palace & Destination Weddings"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Editorial Subtitle
                  </label>
                  <textarea
                    rows={3}
                    value={heroForm.subtitle}
                    onChange={(e) =>
                      setHeroForm((p) => ({ ...p, subtitle: e.target.value }))
                    }
                    placeholder="Describe the wedding experience in one luminous sentence..."
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Eyebrow / Location Caption
                    </label>
                    <input
                      type="text"
                      value={heroForm.locationNote}
                      onChange={(e) =>
                        setHeroForm((p) => ({
                          ...p,
                          locationNote: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Linked Celebration Theme
                    </label>
                    <select
                      value={heroForm.defaultTheme}
                      onChange={(e) =>
                        setHeroForm((p) => ({
                          ...p,
                          defaultTheme: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    >
                      {CELEBRATION_THEMES.map((theme) => (
                        <option key={theme} value={theme}>
                          {theme}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <ImagePickerField
                  label="Hero Poster / Background Image *"
                  value={heroForm.posterUrl}
                  onChange={(url) =>
                    setHeroForm((p) => ({ ...p, posterUrl: url }))
                  }
                  fallbackImage="/images/hero-destination-palace.jpg"
                  storageFolder="images/hero"
                />

                <VideoUploadField
                  label="Hero Background Film (Up to 500 MB)"
                  videoUrl={heroForm.videoUrl}
                  posterUrl={heroForm.posterUrl}
                  videoSizeBytes={heroForm.videoSizeBytes}
                  videoDurationSec={heroForm.videoDurationSec}
                  videoFileName={heroForm.videoFileName}
                  videoPublicId={heroForm.videoPublicId}
                  onChange={(next) =>
                    setHeroForm((p) => ({
                      ...p,
                      videoUrl: next.videoUrl,
                      videoSizeBytes: next.videoSizeBytes,
                      videoDurationSec: next.videoDurationSec,
                      videoFileName: next.videoFileName,
                      videoPublicId: next.videoPublicId,
                    }))
                  }
                  onNotify={onNotify}
                />
              </form>

              <div className="pt-4 border-t border-[#C59B27]/25 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setHeroDrawerOpen(false)}
                  className="px-4 py-2.5 border border-[#C59B27]/40 bg-[#FBF7F0] text-xs font-medium text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="hero-slide-form"
                  className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium cursor-pointer"
                >
                  {editingHeroId ? 'Save Slide Changes' : 'Publish Hero Slide'}
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scenography Create/Edit Slide-Over Drawer */}
      <AnimatePresence>
        {scenoDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setScenoDrawerOpen(false)}
            className="fixed inset-0 z-[65] bg-[#1E1614]/45 backdrop-blur-sm flex justify-end"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl h-full bg-[#FFFDF9] border-l border-[#C59B27]/45 overflow-y-auto p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <form
                id="sceno-form"
                onSubmit={handleSaveSceno}
                className="space-y-5"
              >
                <div className="flex items-start justify-between pb-4 border-b border-[#C59B27]/25">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24]">
                      Architectural Scenography CMS
                    </p>
                    <h3 className="font-serif text-3xl text-[#1E1614]">
                      {editingScenoId
                        ? 'Edit Decor Installation'
                        : 'Add New Decor Piece'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScenoDrawerOpen(false)}
                    className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Installation Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={scenoForm.title}
                    onChange={(e) =>
                      setScenoForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="e.g., Floating Lotus Pavilion"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Design Discipline
                    </label>
                    <input
                      type="text"
                      value={scenoForm.discipline}
                      onChange={(e) =>
                        setScenoForm((p) => ({
                          ...p,
                          discipline: e.target.value,
                        }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1E1614] mb-1">
                      Region / Cities
                    </label>
                    <input
                      type="text"
                      value={scenoForm.region}
                      onChange={(e) =>
                        setScenoForm((p) => ({ ...p, region: e.target.value }))
                      }
                      className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Suggested Theme
                  </label>
                  <select
                    value={scenoForm.themeSuggestion}
                    onChange={(e) =>
                      setScenoForm((p) => ({
                        ...p,
                        themeSuggestion: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  >
                    {CELEBRATION_THEMES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Editorial Description
                  </label>
                  <textarea
                    rows={3}
                    value={scenoForm.summary}
                    onChange={(e) =>
                      setScenoForm((p) => ({ ...p, summary: e.target.value }))
                    }
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Production &amp; Engineering Note
                  </label>
                  <textarea
                    rows={2}
                    value={scenoForm.engineeringNote}
                    onChange={(e) =>
                      setScenoForm((p) => ({
                        ...p,
                        engineeringNote: e.target.value,
                      }))
                    }
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Signature Materials (Comma separated)
                  </label>
                  <input
                    type="text"
                    value={scenoForm.materialsText}
                    onChange={(e) =>
                      setScenoForm((p) => ({
                        ...p,
                        materialsText: e.target.value,
                      }))
                    }
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <ImagePickerField
                  label="Installation Cover Photography *"
                  value={scenoForm.imageUrl}
                  onChange={(url) =>
                    setScenoForm((p) => ({ ...p, imageUrl: url }))
                  }
                  fallbackImage="/images/scenography-mandap.jpg"
                />

                <MediaGalleryManager
                  label="Scenography Photo & Video Gallery"
                  items={scenoForm.mediaGallery}
                  onChange={(next) =>
                    setScenoForm((p) => ({ ...p, mediaGallery: next }))
                  }
                  fallbackPoster={
                    scenoForm.imageUrl || '/images/scenography-mandap.jpg'
                  }
                  onNotify={onNotify}
                />
              </form>

              <div className="pt-4 border-t border-[#C59B27]/25 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setScenoDrawerOpen(false)}
                  className="px-4 py-2.5 border border-[#C59B27]/40 bg-[#FBF7F0] text-xs font-medium text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="sceno-form"
                  className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium cursor-pointer"
                >
                  {editingScenoId ? 'Save Decor Changes' : 'Publish Decor Piece'}
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={Boolean(pendingDeleteHero)}
        title="Delete Hero Slide?"
        description={`Remove "${pendingDeleteHero?.category ?? ''}" from the live homepage carousel?`}
        confirmLabel="Delete Slide"
        onCancel={() => setPendingDeleteHero(null)}
        onConfirm={() => {
          if (pendingDeleteHero) {
            deleteHeroSlide(pendingDeleteHero.id);
            onNotify(`Deleted hero slide "${pendingDeleteHero.category}".`);
          }
          setPendingDeleteHero(null);
        }}
      />

      {/* Team Member Create/Edit Slide-Over Drawer */}
      <AnimatePresence>
        {teamDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTeamDrawerOpen(false)}
            className="fixed inset-0 z-[65] bg-[#1E1614]/45 backdrop-blur-sm flex justify-end"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl h-full bg-[#FFFDF9] border-l border-[#C59B27]/45 overflow-y-auto p-6 sm:p-8 flex flex-col justify-between gap-6"
            >
              <form
                id="team-member-form"
                onSubmit={handleSaveTeamMember}
                className="space-y-5"
              >
                <div className="flex items-start justify-between pb-4 border-b border-[#C59B27]/25">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24]">
                      Founder &amp; Team CMS (Max {CMS_LIMITS.TEAM_MEMBERS})
                    </p>
                    <h3 className="font-serif text-3xl text-[#1E1614]">
                      {editingTeamId
                        ? 'Edit Team Member'
                        : 'Add Studio Leader'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTeamDrawerOpen(false)}
                    className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <ImagePickerField
                  label="Portrait Photograph *"
                  value={teamForm.photoUrl}
                  onChange={(url) =>
                    setTeamForm((p) => ({ ...p, photoUrl: url }))
                  }
                  fallbackImage="/images/team-creative-director.jpg"
                  aspectClass="aspect-[3/4]"
                  storageFolder="images/team"
                  helperText="Vertical portrait recommended (uploads to Supabase Storage with local fallback)."
                />

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={teamForm.name}
                    onChange={(e) =>
                      setTeamForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g., Nandini Deshmukh"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Role / Designation *
                  </label>
                  <input
                    type="text"
                    required
                    value={teamForm.role}
                    onChange={(e) =>
                      setTeamForm((p) => ({ ...p, role: e.target.value }))
                    }
                    placeholder="e.g., Director of Floral & Spatial Scenography"
                    className="w-full h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1E1614] mb-1">
                    Editorial Description *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={teamForm.description}
                    onChange={(e) =>
                      setTeamForm((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Summarize their creative leadership, wedding specialties, and studio contribution..."
                    className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] leading-relaxed focus:outline-none focus:border-[#9E1B24]"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3.5 bg-[#FBF7F0] border border-[#C59B27]/35 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={teamForm.isFounder}
                    onChange={(e) =>
                      setTeamForm((p) => ({
                        ...p,
                        isFounder: e.target.checked,
                      }))
                    }
                    className="mt-0.5 w-4 h-4 accent-[#9E1B24] cursor-pointer"
                  />
                  <span className="text-xs text-[#1E1614]">
                    <span className="font-medium block">
                      Feature as Primary Founder Spotlight
                    </span>
                    <span className="text-[11px] text-[#5C4F47]">
                      Syncs this member&apos;s portrait, name, and role to the
                      sticky Founder Spotlight on Home.
                    </span>
                  </span>
                </label>
              </form>

              <div className="pt-4 border-t border-[#C59B27]/25 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTeamDrawerOpen(false)}
                  className="px-4 py-2.5 border border-[#C59B27]/40 bg-[#FBF7F0] text-xs font-medium text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="team-member-form"
                  className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium cursor-pointer"
                >
                  {editingTeamId ? 'Save Member Profile' : 'Add to Team'}
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(pendingDeleteSceno)}
        title="Delete Decor Installation?"
        description={`Remove "${pendingDeleteSceno?.title ?? ''}" from the Architectural Scenography section?`}
        confirmLabel="Delete Installation"
        onCancel={() => setPendingDeleteSceno(null)}
        onConfirm={() => {
          if (pendingDeleteSceno) {
            deleteScenographyItem(pendingDeleteSceno.id);
            onNotify(`Removed "${pendingDeleteSceno.title}" from Scenography.`);
          }
          setPendingDeleteSceno(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteTeam)}
        title="Remove Team Member?"
        description={`Remove "${pendingDeleteTeam?.name ?? ''}" from the About the Founder & Team section on Home?`}
        confirmLabel="Remove Member"
        onCancel={() => setPendingDeleteTeam(null)}
        onConfirm={() => {
          if (pendingDeleteTeam) {
            deleteTeamMember(pendingDeleteTeam.id);
            onNotify(`Removed "${pendingDeleteTeam.name}" from the team.`);
          }
          setPendingDeleteTeam(null);
        }}
      />
    </div>
  );
}
