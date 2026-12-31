import React, { useEffect, useRef, useState } from 'react';
import { Disc3, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { cn } from '../../lib/utils';

interface MusicPlayerProps {
  src: string;
  title?: string;
  autoplay?: boolean;
  className?: string;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  src,
  title,
  autoplay = true,
  className,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.65);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    audio.currentTime = 0;

    if (autoplay) {
      const attempt = audio.play();
      if (attempt && typeof attempt.then === 'function') {
        attempt
          .then(() => {
            setPlaying(true);
            setBlocked(false);
          })
          .catch(() => {
            setPlaying(false);
            setBlocked(true);
          });
      }
    }
  }, [src, autoplay]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
        setBlocked(false);
      } catch {
        setPlaying(false);
      }
    }
  };

  if (!src) return null;

  return (
    <div
      className={cn(
        'no-print fixed bottom-5 left-5 z-40 flex items-center gap-2.5 rounded-full border border-white/15 bg-[#1B1815]/82 px-3 py-2 text-[#F5EFE6] shadow-[0_14px_38px_rgba(0,0,0,0.34)] backdrop-blur-md transition-all',
        blocked && !playing && 'ring-2 ring-[#D8B48A]/65',
        className
      )}
    >
      <audio
        ref={audioRef}
        src={src}
        loop
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />

      <button
        type="button"
        onClick={togglePlay}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D8B48A] text-[#1E1A16] shadow-sm transition hover:scale-105"
        aria-label={playing ? 'Pause music' : 'Play music'}
        title={playing ? 'Pause soundtrack' : 'Play soundtrack'}
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />}
      </button>

      <div className="flex max-w-[155px] items-center gap-2 pr-1">
        <Disc3
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[#D8B48A]',
            playing && 'animate-spin'
          )}
          style={{ animationDuration: '4s' }}
        />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[11px] font-medium">
            {title || 'Soundtrack'}
          </p>
          <p className="text-[9px] opacity-60">
            {playing ? 'Now playing' : blocked ? 'Tap to play music' : 'Paused'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setMuted((m) => !m)}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition hover:bg-white/12"
        aria-label={muted ? 'Unmute music' : 'Mute music'}
      >
        {muted ? <VolumeX className="h-3.5 w-3.5 opacity-60" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>

      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={muted ? 0 : volume}
        onChange={(e) => {
          const val = Number(e.target.value);
          setVolume(val);
          if (val > 0 && muted) setMuted(false);
        }}
        className="hidden h-1 w-14 cursor-pointer accent-[#D8B48A] sm:block"
        aria-label="Volume"
      />
    </div>
  );
};
