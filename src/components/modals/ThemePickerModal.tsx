import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Sparkles, X } from 'lucide-react';
import { THEME_LIST } from '../../data/themes';
import { ThemeId } from '../../types/flipbook';

interface ThemePickerModalProps {
  open: boolean;
  defaultTheme?: ThemeId;
  onClose: () => void;
  onCreate: (title: string, theme: ThemeId, description: string) => Promise<void>;
}

export const ThemePickerModal: React.FC<ThemePickerModalProps> = ({
  open,
  defaultTheme = 'vintage',
  onClose,
  onCreate,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(defaultTheme);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await onCreate(title.trim() || 'Untitled Story', selectedTheme, description.trim());
      setTitle('');
      setDescription('');
    } finally {
      setCreating(false);
    }
  };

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
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#E6DDD0] bg-[#FAF7F2] shadow-[0_32px_80px_rgba(24,20,16,0.3)]"
          >
            <div className="flex items-center justify-between border-b border-[#E6DDD0] px-6 py-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#221F1B]">Create a new flipbook</h2>
                <p className="text-xs text-[#6C655D]">Choose an aesthetic theme — you can always switch it later.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#6C655D] hover:bg-[#EFEAE0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium tracking-wider text-[#6C655D] uppercase">
                    Book Title
                  </label>
                  <input
                    autoFocus
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Summer in Lisbon"
                    className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3.5 py-2.5 text-sm text-[#221F1B] placeholder:text-[#968E84] focus:border-[#221F1B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium tracking-wider text-[#6C655D] uppercase">
                    Subtitle (optional)
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="A short keepsake note"
                    className="w-full rounded-xl border border-[#E6DDD0] bg-white px-3.5 py-2.5 text-sm text-[#221F1B] placeholder:text-[#968E84] focus:border-[#221F1B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2.5 block text-xs font-medium tracking-wider text-[#6C655D] uppercase">
                  Select a Theme
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {THEME_LIST.map((theme) => {
                    const active = selectedTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setSelectedTheme(theme.id)}
                        className={`group relative overflow-hidden rounded-2xl border text-left transition ${
                          active
                            ? 'border-[#221F1B] bg-white shadow-md ring-2 ring-[#221F1B]/10'
                            : 'border-[#E6DDD0] bg-white/70 hover:bg-white hover:shadow-sm'
                        }`}
                      >
                        <div
                          className="relative flex h-24 items-center justify-center overflow-hidden p-3"
                          style={{ background: theme.coverBg, color: theme.coverText }}
                        >
                          <span
                            className="text-center text-sm leading-tight font-medium"
                            style={{ fontFamily: theme.headingFont }}
                          >
                            {theme.name.split(' ')[0]}
                          </span>
                          {active && (
                            <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#221F1B] shadow">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div className="p-2.5">
                          <p className="truncate text-xs font-medium text-[#221F1B]">{theme.name}</p>
                          <div className="mt-1.5 flex items-center gap-1">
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
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E6DDD0] px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-xs font-medium text-[#6C655D] hover:bg-[#EFEAE0]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="flex items-center gap-1.5 rounded-full bg-[#221F1B] px-5 py-2.5 text-xs font-medium text-white shadow-sm transition hover:bg-[#3A342E] disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {creating ? 'Creating…' : 'Open Editor'}
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
};
