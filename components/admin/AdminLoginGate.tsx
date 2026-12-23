'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { supabase } from '@/lib/supabaseClient';
import { withTimeout } from '@/lib/utils';
import { MagneticButton } from '@/components/ui/MagneticButton';

interface AdminLoginGateProps {
  onAuthenticated: (session: Session) => void;
}

export function AdminLoginGate({ onAuthenticated }: AdminLoginGateProps) {
  const { data } = useTWDData();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your studio email address and password.');
      return;
    }

    if (!supabase) {
      setError(
        'Supabase authentication is not configured in this environment.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data: authData, error: authError } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        }),
        8000,
        'Studio sign-in'
      );

      if (authError || !authData.session) {
        const rawMsg = (authError?.message ?? '').toLowerCase();
        if (
          rawMsg.includes('invalid login credentials') ||
          rawMsg.includes('invalid') ||
          authError?.status === 400
        ) {
          setError('Invalid email or password.');
        } else {
          setError(
            authError?.message || 'Unable to sign in. Please try again.'
          );
        }
        return;
      }

      onAuthenticated(authData.session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach authentication service. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614] px-5 sm:px-8 py-12 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md bg-[#FFFDF9] border border-[#C59B27]/50 shadow-[0_24px_64px_-32px_rgba(30,22,20,0.24)] overflow-hidden"
      >
        {/* Top Champagne Royal Crest Header */}
        <div className="bg-[#F3EBE0] border-b border-[#C59B27]/35 px-7 py-7 text-center space-y-4">
          <div className="flex justify-center">
            {data.brand.logoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <div className="relative inline-flex items-center pr-2.5">
                <img
                  src={data.brand.logoDataUrl}
                  alt="The Wedding Dreams®"
                  className="h-14 w-auto max-w-[200px] object-contain"
                />
                <span aria-hidden="true" className="pointer-events-none select-none absolute top-0 right-0 text-[11px] font-serif font-semibold leading-none text-[#C59B27]">®</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-3 text-left">
                <div className="relative w-11 h-11 border border-[#C59B27]/85 bg-[#FFFDF9] flex items-center justify-center shrink-0">
                  <div className="absolute inset-1 border border-[#C59B27]/40 pointer-events-none" />
                  <span className="font-serif text-lg font-semibold text-[#9E1B24] leading-none">
                    WD
                  </span>
                </div>
                <div>
                  <p className="font-serif text-xl text-[#1E1614] leading-none">
                    The Wedding Dreams
                    <sup className="text-[10px] font-sans font-semibold text-[#C59B27] ml-0.5">
                      ®
                    </sup>
                  </p>
                  <p className="text-[10px] text-[#5C4F47] tracking-[0.09em] mt-1">
                    {data.brand.tagline}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1 pt-1">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#C59B27] font-medium">
              Private Studio Access
            </p>
            <h1 className="font-serif text-3xl text-[#1E1614] font-normal leading-tight">
              Atelier Admin Control
            </h1>
          </div>
        </div>

        {/* Sign-In Form */}
        <div className="p-7 sm:p-8 space-y-5">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="atelier-admin-email"
                className="block text-xs font-medium text-[#1E1614] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-[#C59B27] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.7}
                />
                <input
                  id="atelier-admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  placeholder="concierge@theweddingdreams.in"
                  className="w-full h-11 pl-10 pr-3.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/55 focus:outline-none focus:border-[#9E1B24] disabled:opacity-60 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="atelier-admin-password"
                className="block text-xs font-medium text-[#1E1614] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-[#C59B27] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.7}
                />
                <input
                  id="atelier-admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  placeholder="Enter your password"
                  className="w-full h-11 pl-10 pr-11 bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] placeholder:text-[#5C4F47]/55 focus:outline-none focus:border-[#9E1B24] disabled:opacity-60 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#5C4F47] hover:text-[#9E1B24] transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.7} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.7} />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 bg-[#9E1B24]/8 border border-[#9E1B24]/30 text-xs text-[#9E1B24]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">{error}</span>
              </div>
            )}

            <div className="pt-1">
              <MagneticButton
                type="submit"
                disabled={submitting}
                wrapperClassName="w-full flex"
                className="w-full h-12 bg-[#9E1B24] hover:bg-[#82151D] disabled:opacity-70 text-[#FFFDF9] text-sm font-medium tracking-[0.04em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#F3DF99]" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </MagneticButton>
            </div>
          </form>

          <div className="pt-3 border-t border-[#C59B27]/25 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#5C4F47] hover:text-[#9E1B24] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Website</span>
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
