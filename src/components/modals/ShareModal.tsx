import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Globe,
  Link2,
  Lock,
  Copy,
  Check,
  Share2,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  QrCode,
  ShieldCheck,
  KeyRound,
} from 'lucide-react';
import { Flipbook, Visibility } from '../../types/flipbook';
import { checkNetlifyApi } from '../../lib/repository';
import { generateSlug } from '../../lib/utils';

export interface ShareSettingsPatch {
  visibility: Visibility;
  published: boolean;
  share_slug: string;
  newPassword?: string;
  removePassword?: boolean;
}

interface ShareModalProps {
  open: boolean;
  book: Flipbook;
  onClose: () => void;
  onSaveShareSettings: (patch: ShareSettingsPatch) => Promise<void>;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  book,
  onClose,
  onSaveShareSettings,
}) => {
  const [visibility, setVisibility] = useState<Visibility>(book.visibility);
  const [published, setPublished] = useState<boolean>(book.published);
  const [newPassword, setNewPassword] = useState<string>('');
  const [removePassword, setRemovePassword] = useState<boolean>(false);
  const [slug, setSlug] = useState<string>(book.share_slug);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [netlifyLive, setNetlifyLive] = useState<boolean | null>(null);

  const hasPasswordCurrently = Boolean(book.has_password || book.password) && !removePassword;

  useEffect(() => {
    if (open) {
      setVisibility(book.visibility);
      setPublished(book.published);
      setSlug(book.share_slug);
      setNewPassword('');
      setRemovePassword(false);
      setError(null);
      checkNetlifyApi().then(setNetlifyLive);
    }
  }, [open, book]);

  const shareUrl = `${window.location.origin}/book/${slug}`;

  const handleSave = async (
    nextPublished = published,
    nextVisibility = visibility,
    nextSlug = slug,
    shouldClose = false
  ) => {
    setSaving(true);
    setError(null);
    try {
      await onSaveShareSettings({
        visibility: nextVisibility,
        published: nextPublished,
        share_slug: nextSlug,
        newPassword: newPassword.trim() || undefined,
        removePassword: !newPassword.trim() && removePassword,
      });
      if (newPassword.trim()) {
        setNewPassword('');
        setRemovePassword(false);
      }
      if (shouldClose) onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update share settings');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: book.title,
          text: book.description || 'Check out my private flipbook on Flipora',
          url: shareUrl,
        });
      } catch {
        // user cancelled
      }
    } else {
      handleCopy();
    }
  };

  const handleRegenerateSlug = async () => {
    const fresh = generateSlug(book.title);
    setSlug(fresh);
    await handleSave(published, visibility, fresh, false);
  };

  const visibilityOptions: Array<{
    id: Visibility;
    label: string;
    desc: string;
    badge?: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'unlisted',
      label: 'Private Shareable Link',
      badge: 'Recommended',
      desc: 'Hidden from everyone else. Viewers need your unique link (and password if set).',
      icon: <Link2 className="h-4 w-4" />,
    },
    {
      id: 'private',
      label: 'Only Me (Locked)',
      desc: 'Nobody else can open the link — only you can view and edit.',
      icon: <Lock className="h-4 w-4" />,
    },
    {
      id: 'public',
      label: 'Public Link',
      desc: 'Anyone with the link can open it without signing in (password optional).',
      icon: <Globe className="h-4 w-4" />,
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1B1815]/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-[#E6DDD0] bg-[#FAF7F2] shadow-[0_28px_80px_rgba(24,20,16,0.28)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E6DDD0] px-6 py-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#221F1B]">Private Share & Password</h2>
                <p className="text-xs text-[#6C655D]">Only you (the creator) can set or change the password.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6C655D] transition hover:bg-[#EFEAE0] hover:text-[#221F1B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5">
              {netlifyLive === false && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#C9A96E]/40 bg-[#FBF4E7] p-3.5 text-xs leading-relaxed text-[#7A5B2C]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <strong className="font-semibold">Local Dev Preview:</strong> You’re running plain <code className="rounded bg-black/5 px-1">npm run dev</code> (saved in IndexedDB). Once deployed on <strong>Netlify</strong>, links & passwords automatically sync via <strong>Netlify Blobs</strong> across all devices with zero database setup.
                  </div>
                </div>
              )}

              {/* Publish toggle */}
              <div className="flex items-center justify-between rounded-2xl border border-[#E6DDD0] bg-white p-4">
                <div>
                  <p className="text-sm font-medium text-[#221F1B]">
                    {published ? 'Share link enabled' : 'Link disabled (Draft)'}
                  </p>
                  <p className="text-xs text-[#6C655D]">
                    {published
                      ? 'Your link is active according to the privacy settings below.'
                      : 'Turn on to activate your private shareable link.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !published;
                    const nextVis = next && visibility === 'private' ? 'unlisted' : visibility;
                    setPublished(next);
                    setVisibility(nextVis);
                    handleSave(next, nextVis, slug, false);
                  }}
                  disabled={saving}
                  className={`relative h-7 w-12 rounded-full transition-colors ${
                    published ? 'bg-[#7A8B76]' : 'bg-[#D8CFC2]'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      published ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Visibility */}
              <div className="space-y-2">
                <label className="text-xs font-medium tracking-wider text-[#6C655D] uppercase">
                  Who can access the link
                </label>
                <div className="grid gap-2">
                  {visibilityOptions.map((opt) => {
                    const active = visibility === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVisibility(opt.id)}
                        className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition ${
                          active
                            ? 'border-[#221F1B] bg-white shadow-sm'
                            : 'border-[#E6DDD0] bg-white/50 hover:bg-white'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            active ? 'bg-[#221F1B] text-white' : 'bg-[#F1ECE3] text-[#6C655D]'
                          }`}
                        >
                          {opt.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-[#221F1B]">{opt.label}</span>
                            {opt.badge && (
                              <span className="rounded-full bg-[#EDF2EC] px-2 py-0.5 text-[10px] font-medium text-[#4C5C49]">
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#6C655D]">{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Creator-only Password Protection */}
              {visibility !== 'private' && (
                <div className="space-y-2.5 rounded-2xl border border-[#E6DDD0] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#221F1B] uppercase">
                      <KeyRound className="h-3.5 w-3.5 text-[#B97A56]" />
                      Viewer Password
                    </label>
                    {hasPasswordCurrently ? (
                      <span className="flex items-center gap-1 rounded-full bg-[#EDF2EC] px-2 py-0.5 text-[10px] font-medium text-[#4C5C49]">
                        <ShieldCheck className="h-3 w-3" /> Protected
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#FBF4E7] px-2 py-0.5 text-[10px] font-medium text-[#8B6A37]">
                        No password set
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] leading-relaxed text-[#6C655D]">
                    {hasPasswordCurrently
                      ? 'Password is encrypted (SHA-256) and verified server-side. Enter a new password below to replace it.'
                      : 'Set a password so viewers must enter it before any flipbook pages are revealed.'}
                  </p>

                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (e.target.value) setRemovePassword(false);
                    }}
                    placeholder={hasPasswordCurrently ? 'Enter new password to change…' : 'Create a password for viewers…'}
                    className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#221F1B] placeholder:text-[#968E84] focus:border-[#221F1B] focus:outline-none"
                  />

                  {hasPasswordCurrently && (
                    <button
                      type="button"
                      onClick={() => {
                        setRemovePassword(true);
                        setNewPassword('');
                      }}
                      className="text-[11px] text-red-600 hover:underline"
                    >
                      Remove password protection
                    </button>
                  )}
                  {removePassword && (
                    <p className="text-[11px] text-[#B97A56]">
                      Password will be removed when you click Save Settings.
                    </p>
                  )}
                </div>
              )}

              {/* Share link */}
              {published && visibility !== 'private' && (
                <div className="space-y-2.5 rounded-2xl border border-[#E6DDD0] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#6C655D]">Private Shareable Link</span>
                    <button
                      type="button"
                      onClick={handleRegenerateSlug}
                      className="flex items-center gap-1 text-[11px] text-[#B97A56] hover:underline"
                      title="Revoke old link and generate a new URL"
                    >
                      <RefreshCw className="h-3 w-3" /> Revoke & regenerate
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={shareUrl}
                      className="min-w-0 flex-1 rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3 py-2 text-xs text-[#221F1B]"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex items-center gap-1.5 rounded-xl bg-[#221F1B] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#3A342E]"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleNativeShare}
                      className="flex items-center gap-1.5 rounded-full border border-[#E6DDD0] px-3 py-1.5 text-xs font-medium text-[#221F1B] hover:bg-[#FAF7F2]"
                    >
                      <Share2 className="h-3.5 w-3.5" /> Share
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQr((s) => !s)}
                      className="flex items-center gap-1.5 rounded-full border border-[#E6DDD0] px-3 py-1.5 text-xs font-medium text-[#221F1B] hover:bg-[#FAF7F2]"
                    >
                      <QrCode className="h-3.5 w-3.5" /> {showQr ? 'Hide QR' : 'QR Code'}
                    </button>
                    <a
                      href={`/book/${slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 rounded-full border border-[#E6DDD0] px-3 py-1.5 text-xs font-medium text-[#221F1B] hover:bg-[#FAF7F2]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open Viewer
                    </a>
                  </div>

                  {showQr && (
                    <div className="flex flex-col items-center justify-center rounded-2xl bg-[#FAF7F2] p-4 pt-5">
                      <QRCodeSVG value={shareUrl} size={136} fgColor="#221F1B" bgColor="#FAF7F2" />
                      <span className="mt-2 text-[11px] text-[#6C655D]">Scan to open flipbook</span>
                    </div>
                  )}
                </div>
              )}

              {error && <p className="text-xs text-red-600">{error}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E6DDD0] px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-xs font-medium text-[#6C655D] hover:bg-[#EFEAE0]"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(published, visibility, slug, true)}
                className="rounded-full bg-[#221F1B] px-5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#3A342E] disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Settings'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
