import React, { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { useGameStore } from '../store/useGameStore';

interface CountdownBadgeProps {
  phaseEndsAt: number | null;
}

export const CountdownBadge: React.FC<CountdownBadgeProps> = ({ phaseEndsAt }) => {
  const clockOffsetMs = useGameStore((s) => s.clockOffsetMs);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const lastTickSecondRef = useRef<number>(-1);

  useEffect(() => {
    if (!phaseEndsAt) {
      setSecondsLeft(0);
      return;
    }

    const update = () => {
      const syncedNow = Date.now() + clockOffsetMs;
      const diff = Math.max(0, Math.ceil((phaseEndsAt - syncedNow) / 1000));
      setSecondsLeft(diff);
      if (diff > 0 && diff <= 10 && diff !== lastTickSecondRef.current) {
        lastTickSecondRef.current = diff;
        soundEngine.timerTick();
      }
    };

    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [phaseEndsAt, clockOffsetMs]);

  if (!phaseEndsAt) return null;

  const urgent = secondsLeft <= 10;
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div
      className={`flex items-center gap-1.5 px-3 py-1 text-sm font-bold border-2 ${
        urgent
          ? 'bg-px-santa text-px-ink border-px-ink animate-pulse'
          : 'bg-px-panel text-px-gold border-px-gold'
      }`}
      style={{ boxShadow: '3px 3px 0 #070510' }}
    >
      <Clock className="w-4 h-4" />
      <span className="font-pixelTitle text-sm tracking-wider">{formatted}</span>
    </div>
  );
};
