import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { FlipbookViewer } from '../components/flipbook/FlipbookViewer';
import { THEME_LIST, getTheme } from '../data/themes';
import { createSampleFlipbook } from '../data/samples';
import { createFlipbook } from '../lib/repository';
import { useAuthStore } from '../store/authStore';
import { ThemeId } from '../types/flipbook';

export const ThemesPage: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const initial = (params.get('selected') as ThemeId) || 'vintage';
  const [selectedId, setSelectedId] = useState<ThemeId>(initial);
  const [creating, setCreating] = useState(false);

  const selectedTheme = useMemo(() => getTheme(selectedId), [selectedId]);
  const previewBook = useMemo(() => createSampleFlipbook(selectedId), [selectedId]);

  const handleUseTheme = async () => {
    setCreating(true);
    try {
      const owner = user ?? {
        id: 'local-creator',
        email: 'creator@local.flipora',
        username: 'Local Creator',
        isLocal: true,
      };
      const book = await createFlipbook(
        owner,
        `My ${selectedTheme.name.split(' ')[0]} Book`,
        selectedId,
        selectedTheme.tagline
      );
      navigate(`/editor/${book.id}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-[#B97A56] uppercase">
              Theme Gallery
            </p>
            <h1 className="mt-1.5 font-serif text-4xl font-semibold text-[#221F1B]">
              Preview every aesthetic live
            </h1>
            <p className="mt-1 text-sm text-[#6C655D]">
              Select any theme below to flip through a real sample edition before starting your book.
            </p>
          </div>
          <button
            type="button"
            disabled={creating}
            onClick={handleUseTheme}
            className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#221F1B] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#3A342E] disabled:opacity-50"
          >
            {creating ? 'Creating…' : `Use ${selectedTheme.name}`}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Theme selector column */}
          <div className="space-y-2.5 lg:col-span-4">
            {THEME_LIST.map((theme) => {
              const active = selectedId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setSelectedId(theme.id)}
                  className={`flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-[#221F1B] bg-white shadow-md'
                      : 'border-[#E6DDD0] bg-white/70 hover:bg-white'
                  }`}
                >
                  <div
                    className="h-14 w-12 shrink-0 rounded-lg border border-black/10 shadow-sm"
                    style={{ background: theme.coverBg }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-[#221F1B]">{theme.name}</h3>
                      {active && <Check className="h-4 w-4 shrink-0 text-[#B97A56]" />}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[#6C655D]">{theme.tagline}</p>
                    <div className="mt-2 flex items-center gap-1">
                      {theme.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-2.5 w-2.5 rounded-full border border-black/10"
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live 3D Flipbook Preview Stage */}
          <div className="lg:col-span-8">
            <div
              className="flex min-h-[540px] flex-col items-center justify-center rounded-[2rem] border border-black/10 p-4 shadow-[0_24px_70px_rgba(30,24,18,0.16)] transition-colors duration-500 sm:p-6"
              style={{ background: selectedTheme.backdropBg }}
            >
              <FlipbookViewer book={previewBook} />
            </div>
            <div className="mt-4 rounded-2xl border border-[#E6DDD0] bg-white p-5">
              <h2 className="font-serif text-2xl font-semibold text-[#221F1B]">
                {selectedTheme.name}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-[#6C655D]">
                {selectedTheme.description}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
