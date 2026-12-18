import { MediaGalleryItem } from '@/lib/twd-types';

export interface PrioritizedMediaSlide {
  id: string;
  type: 'video' | 'image';
  url: string;
  mobileUrl?: string;
  posterUrl?: string;
  caption?: string;
  fileName?: string;
}

const VIDEO_EXT_PATTERN = /\.(mp4|webm|mov|m4v|ogv|ogg)(\?.*|#.*)?$/i;

/**
 * Detects whether a URL points to a video stream (including Cloudinary `/video/upload/`
 * URLs or standard MP4/WebM/MOV extensions).
 */
export function isVideoMediaUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.includes('/video/upload/')) return true;
  return VIDEO_EXT_PATTERN.test(trimmed);
}

/**
 * Builds a clean, deduplicated, video-first media slide list for Venues, Vendors,
 * Real Weddings, and Scenography items.
 *
 * Unified priority rule:
 * 1. If ONLY video(s) exist -> returns ONLY video slide(s).
 * 2. If ONLY photo(s) exist -> returns photo slide(s).
 * 3. If BOTH video(s) and photo(s) exist -> Slide 1+ are ALWAYS the Video(s),
 *    followed by all unique Photos on subsequent slides.
 */
export function buildPrioritizedMediaSlides(params: {
  coverImage?: string;
  videoUrl?: string;
  mediaGallery?: MediaGalleryItem[];
  legacyGalleryImages?: string[];
}): PrioritizedMediaSlide[] {
  const { coverImage, videoUrl, mediaGallery, legacyGalleryImages } = params;

  const videos: PrioritizedMediaSlide[] = [];
  const photos: PrioritizedMediaSlide[] = [];
  const seenUrls = new Set<string>();

  const pushUniqueVideo = (slide: Omit<PrioritizedMediaSlide, 'type'>) => {
    const cleanUrl = slide.url.trim();
    if (!cleanUrl || seenUrls.has(cleanUrl)) return;
    seenUrls.add(cleanUrl);
    videos.push({
      ...slide,
      url: cleanUrl,
      type: 'video',
    });
  };

  const pushUniquePhoto = (slide: Omit<PrioritizedMediaSlide, 'type'>) => {
    const cleanUrl = slide.url.trim();
    if (!cleanUrl || seenUrls.has(cleanUrl)) return;
    seenUrls.add(cleanUrl);
    photos.push({
      ...slide,
      url: cleanUrl,
      type: 'image',
    });
  };

  // 1. Collect explicit videoUrl first if provided
  if (videoUrl && videoUrl.trim()) {
    pushUniqueVideo({
      id: 'primary-video',
      url: videoUrl,
      posterUrl:
        coverImage && !isVideoMediaUrl(coverImage) ? coverImage : undefined,
      caption: 'Highlight Film',
    });
  }

  // 2. If coverImage itself is a video URL, treat it as a video slide
  if (coverImage && coverImage.trim() && isVideoMediaUrl(coverImage)) {
    pushUniqueVideo({
      id: 'cover-video',
      url: coverImage,
      caption: 'Highlight Film',
    });
  }

  // 3. Collect all videos from mediaGallery FIRST
  if (Array.isArray(mediaGallery) && mediaGallery.length > 0) {
    mediaGallery.forEach((item, idx) => {
      if (!item?.url || !item.url.trim()) return;
      if (item.type === 'video' || isVideoMediaUrl(item.url)) {
        pushUniqueVideo({
          id: item.id || `gallery-video-${idx}`,
          url: item.url,
          mobileUrl: item.mobileUrl,
          posterUrl: item.posterUrl,
          caption: item.caption,
          fileName: item.fileName,
        });
      }
    });
  }

  // 4. Collect cover photo (only if it is a real image URL and not a video)
  if (coverImage && coverImage.trim() && !isVideoMediaUrl(coverImage)) {
    pushUniquePhoto({
      id: 'cover-primary',
      url: coverImage,
      caption: 'Cover',
    });
  }

  // 5. Collect remaining unique photo items from mediaGallery
  if (Array.isArray(mediaGallery) && mediaGallery.length > 0) {
    mediaGallery.forEach((item, idx) => {
      if (!item?.url || !item.url.trim()) return;
      if (item.type !== 'video' && !isVideoMediaUrl(item.url)) {
        pushUniquePhoto({
          id: item.id || `gallery-photo-${idx}`,
          url: item.url,
          caption: item.caption,
          fileName: item.fileName,
        });
      }
    });
  }

  // 6. Collect legacy gallery images (e.g., Real Weddings) if not already seen
  if (Array.isArray(legacyGalleryImages) && legacyGalleryImages.length > 0) {
    legacyGalleryImages.forEach((url, idx) => {
      if (!url || !url.trim()) return;
      if (isVideoMediaUrl(url)) {
        pushUniqueVideo({
          id: `legacy-video-${idx}`,
          url,
          caption: `Film 0${idx + 1}`,
        });
      } else {
        pushUniquePhoto({
          id: `legacy-photo-${idx}`,
          url,
          caption: `Frame 0${idx + 1}`,
        });
      }
    });
  }

  // Attach first available photo as native <video poster> fallback for smooth loading
  const fallbackPoster = photos[0]?.url;
  const finalizedVideos = videos.map((v) => ({
    ...v,
    posterUrl: v.posterUrl && !isVideoMediaUrl(v.posterUrl)
      ? v.posterUrl
      : fallbackPoster,
  }));

  return [...finalizedVideos, ...photos];
}
