# The Wedding Dreams — A Complete Event Solution

A luxury Indian wedding and event management platform built with Next.js, Tailwind CSS, Supabase, and Cloudinary. Designed with a Royal Ivory & Champagne aesthetic, the platform combines a high-converting public showcase with a full-featured CMS, CRM lead pipeline, partner onboarding, and career portal.

## Key Features

### Public Experience

- **Video-First Hero Carousel:** Curated luxury wedding showcase with smart 30-second video playback caps and smooth transitions.
- **Venues & Vendors Directory:** Categorized listings with video-first media sliders, detailed modal views, and instant enquiry flows.
- **Global Predictive Search:** Real-time search across venues, vendors, and real wedding stories by name, location, or category.
- **Wedding Budget Estimator & PDF Proposals:** Interactive cost-allocation calculator and branded `jsPDF` proposal exports for budgets, venues, and vendors.
- **Direct WhatsApp Enquiry:** Floating WhatsApp concierge button pre-filled with the visitor's current page context.
- **Partner & Careers Portals:** Dedicated `/partner` onboarding flow with digital signature & legal consent, and `/careers` portal with resume uploads.

### Admin & Operations (`/atelier-control`)

- **Hidden & Secured Admin Portal:** Protected via Supabase Auth (Email + Password) with zero public navigation exposure.
- **Full CMS:** Real-time management for Venues, Vendors, Real Weddings, Testimonials, Hero Media, and Job Openings.
- **CRM Lead Pipeline & 1-Click WhatsApp:** Centralized lead tracking from all website forms with pre-set, personalized WhatsApp proposal and follow-up templates.
- **Cloud Media Routing:** Automated routing of images and resumes to Supabase Storage (`wedding-media`) and HD videos to Cloudinary.

## Tech Stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend & Database:** Supabase (PostgreSQL with 9 core tables, Auth, Row Level Security, Storage)
- **Video Streaming & CDN:** Cloudinary
- **Document Generation:** jsPDF
- **Deployment:** Vercel

## Architecture & Engineering Highlights

- **Database Security:** Strict Row Level Security (RLS) policies ensuring public visitors can only view published content and submit forms, while all administrative mutations require an authenticated session.
- **Media Optimization:** Hybrid storage architecture separating lightweight images/documents (Supabase Storage) from high-bandwidth HD wedding videos (Cloudinary) to maintain fast page loads.

## Getting Started (Local Development)

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
