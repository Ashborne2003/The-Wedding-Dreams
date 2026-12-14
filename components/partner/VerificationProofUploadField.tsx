'use client';

import React, { useRef, useState } from 'react';
import { Loader2, Shield, Trash2, Upload } from 'lucide-react';
import { uploadImageToCloud, uploadResumeToCloud } from '@/lib/cloud-media';

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

export function VerificationProofUploadField({
  proofUrl,
  proofName,
  onChange,
}: {
  proofUrl: string;
  proofName: string;
  onChange: (url: string, name: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    setError(null);

    const lower = file.name.trim().toLowerCase();
    const isPdf = lower.endsWith('.pdf');
    const isImage =
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png');

    if (!isPdf && !isImage) {
      setError('Please upload a PDF, JPG, or PNG file.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (file.size > MAX_PROOF_BYTES) {
      setError('Verification proof must be 5 MB or smaller (Max 1 file).');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setUploading(true);
    try {
      if (isPdf) {
        const res = await uploadResumeToCloud(file, {
          maxBytes: MAX_PROOF_BYTES,
          folder: 'verification-proofs',
        });
        onChange(res.url, res.fileName);
      } else {
        const res = await uploadImageToCloud(file, {
          folder: 'images/verification-proofs',
        });
        onChange(res.url, file.name);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to upload verification proof.'
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="bg-[#FBF7F0] border border-[#C59B27]/45 p-4 sm:p-5 rounded-2xl space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#1E1614] flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-[#9E1B24] shrink-0" />
            <span>
              Business Ownership / Identity Proof (Private — Admin Verification
              Only)
            </span>
          </p>
          <p className="text-[11px] text-[#5C4F47] mt-0.5 leading-relaxed">
            Upload GST Certificate, Visiting Card, Company Letterhead, or
            Authorized ID (PDF, JPG, PNG — Max 5 MB). Strictly confidential;
            never displayed publicly.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={(e) => void handleFile(e.target.files?.[0])}
          className="hidden"
        />

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="px-3.5 py-2 bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 rounded-xl cursor-pointer disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9E1B24]" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-[#9E1B24]" />
            )}
            <span>
              {uploading
                ? 'Uploading...'
                : proofUrl
                ? 'Replace Proof'
                : 'Upload Proof'}
            </span>
          </button>

          {proofUrl && (
            <button
              type="button"
              onClick={() => onChange('', '')}
              aria-label="Remove verification proof"
              className="p-2 border border-[#9E1B24]/35 text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] rounded-xl cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {proofUrl && (
        <p className="text-xs text-[#1E1614] bg-[#FFFDF9] border border-[#C59B27]/35 px-3 py-2 rounded-xl flex items-center justify-between gap-2">
          <span className="truncate font-medium">
            Attached (Confidential): {proofName || 'verification-proof'}
          </span>
          <a
            href={proofUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#9E1B24] hover:underline shrink-0"
          >
            Preview
          </a>
        </p>
      )}

      {error && <p className="text-xs text-[#9E1B24] font-medium">{error}</p>}
    </div>
  );
}
