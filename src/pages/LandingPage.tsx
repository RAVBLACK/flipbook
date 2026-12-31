import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Layers, Share2, Sparkles, Wand2 } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { FlipbookViewer } from '../components/flipbook/FlipbookViewer';
import { createSampleFlipbook } from '../data/samples';
import { THEME_LIST } from '../data/themes';
import { ThemeId } from '../types/flipbook';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [heroTheme, setHeroTheme] = useState<ThemeId>('vintage');
  const demoBook = useMemo(() => createSampleFlipbook(heroTheme), [heroTheme]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#221F1B]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(201,169,110,0.16),_transparent_62%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-16 sm:px-6 lg:grid-cols-12 lg:pt-16 lg:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E6DDD0] bg-white/80 px-3.5 py-1 text-[11px] font-medium tracking-wider text-[#6C655D] uppercase">
              <Sparkles className="h-3 w-3 text-[#B97A56]" />
              Interactive Digital Storytelling
            </div>

            <h1 className="font-serif text-5xl leading-[1.06] font-semibold tracking-tight text-[#221F1B] sm:text-6xl">
              Memories deserve a book you can <span className="italic text-[#B97A56]">actually turn.</span>
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#6C655D]">
              Turn your photos, captions, and travel notes into tactile digital photo albums, scrapbooks, and editorial magazines — complete with realistic 3D page-turning physics and effortless link sharing.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard?new=1')}
                className="flex items-center gap-2 rounded-full bg-[#221F1B] px-6 py-3 text-sm font-medium text-[#FAF7F2] shadow-[0_10px_28px_rgba(34,31,27,0.18)] transition hover:bg-[#3A342E]"
              >
                Create your flipbook
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/themes"
                className="rounded-full border border-[#D8CFC2] bg-white/75 px-5 py-3 text-sm font-medium text-[#221F1B] transition hover:bg-white"
              >
                Explore 7 themes
              </Link>
            </div>

            {/* Interactive Theme Switcher Pills */}
            <div className="mt-9">
              <p className="mb-2.5 text-[11px] font-medium tracking-wider text-[#968E84] uppercase">
                Preview live on the right
              </p>
              <div className="flex flex-wrap gap-1.5">
                {THEME_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHeroTheme(t.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      heroTheme === t.id
                        ? 'bg-[#221F1B] text-white shadow-sm'
                        : 'border border-[#E6DDD0] bg-white/70 text-[#6C655D] hover:bg-white hover:text-[#221F1B]'
                    }`}
                  >
                    {t.name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Interactive Live 3D Flipbook Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="lg:col-span-7"
          >
            <div
              className="relative overflow-hidden rounded-[2rem] border border-black/8 p-4 shadow-[0_32px_90px_rgba(34,27,20,0.18)] transition-colors duration-500 sm:p-6"
              style={{
                background:
                  heroTheme === 'minimal'
                    ? 'linear-gradient(145deg, #ECE9E2 0%, #DFDBD2 100%)'
                    : heroTheme === 'luxury'
                    ? 'radial-gradient(circle at 50% 35%, #23201C 0%, #0E0D0B 100%)'
                    : heroTheme === 'travel'
                    ? 'radial-gradient(circle at 50% 35%, #2D434D 0%, #17252C 100%)'
                    : heroTheme === 'romantic'
                    ? 'radial-gradient(circle at 50% 35%, #5A4147 0%, #312327 100%)'
                    : 'radial-gradient(circle at 50% 35%, #41362D 0%, #231D18 100%)',
              }}
            >
              <FlipbookViewer book={demoBook} compact showControls />
              <p className="mt-1 text-center text-[11px] text-white/60">
                Click or drag the page corners to flip
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* THEME SHOWCASE STRIP */}
      <section className="border-y border-[#E6DDD0] bg-[#F4EFE6]/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-medium tracking-[0.2em] text-[#B97A56] uppercase">
                Curated Aesthetics
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#221F1B] sm:text-4xl">
                Seven distinct worlds for your stories
              </h2>
            </div>
            <Link
              to="/themes"
              className="flex items-center gap-1.5 text-sm font-medium text-[#221F1B] hover:text-[#B97A56]"
            >
              Preview all themes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {THEME_LIST.slice(0, 4).map((theme) => (
              <Link
                key={theme.id}
                to={`/themes?selected=${theme.id}`}
                className="group overflow-hidden rounded-3xl border border-[#E6DDD0] bg-white transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(34,31,27,0.08)]"
              >
                <div
                  className="relative flex h-44 items-center justify-center p-5"
                  style={{ background: theme.coverBg, color: theme.coverText }}
                >
                  <div className="text-center">
                    <span className="text-[9px] tracking-[0.24em] uppercase opacity-70">
                      {theme.category}
                    </span>
                    <h3
                      className="mt-1.5 text-2xl font-medium"
                      style={{ fontFamily: theme.headingFont }}
                    >
                      {theme.name}
                    </h3>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-xs leading-relaxed text-[#6C655D]">{theme.tagline}</p>
                  <div className="mt-3 flex items-center gap-1.5">
                    {theme.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-3 w-3 rounded-full border border-black/10"
                        style={{ background: hex }}
                      />
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-[11px] font-medium tracking-[0.2em] text-[#B97A56] uppercase">
            Crafted for Storytelling
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#221F1B] sm:text-4xl">
            Everything you need to design a keepsake
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: BookOpen,
              title: 'Realistic 3D Page Physics',
              desc: 'Powered by StPageFlip with smooth corner curls, dynamic fold shadows, hard covers, touch swipe, and keyboard arrows.',
            },
            {
              icon: Layers,
              title: 'Effortless Studio Editor',
              desc: 'Multi-photo drag & drop uploads, image compression, Polaroid & vintage frames, photo filters, stickers, undo/redo, and auto-save.',
            },
            {
              icon: Share2,
              title: 'Private or Public Sharing',
              desc: 'Publish with a unique link, QR code, optional password protection, unlisted mode, and an immersive distraction-free reader.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-3xl border border-[#E6DDD0] bg-white/80 p-7 transition hover:bg-white hover:shadow-[0_14px_34px_rgba(34,31,27,0.06)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F4EFE6] text-[#B97A56]">
                <feat.icon className="h-5 w-5" strokeWidth={1.7} />
              </div>
              <h3 className="mt-5 font-serif text-2xl font-semibold text-[#221F1B]">{feat.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#6C655D]">{feat.desc}</p>
            </div>
          ))}
        </div>

        {/* CTA Banner */}
        <div className="mt-16 overflow-hidden rounded-[2.25rem] bg-[#221F1B] px-6 py-12 text-center text-[#FAF7F2] sm:px-12 sm:py-16">
          <Wand2 className="mx-auto h-7 w-7 text-[#C9A96E]" strokeWidth={1.6} />
          <h2 className="mt-4 font-serif text-3xl font-medium sm:text-5xl">
            Bind your first story in minutes
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-[#CFC7BC]">
            No cluttered timelines or flat slideshows — just calm pages made to be treasured and shared.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard?new=1')}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#FAF7F2] px-6 py-3 text-sm font-medium text-[#221F1B] transition hover:bg-white"
          >
            Start creating free
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <footer className="border-t border-[#E6DDD0] py-8 text-center text-xs text-[#968E84]">
        Flipora — Interactive Digital Flipbook Studio
      </footer>
    </div>
  );
};
