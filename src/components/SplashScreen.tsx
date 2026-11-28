import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AppLogo } from './AppLogo';
import { RakhiLogoEffect } from './RakhiLogoEffect';
import { DurgaPujaLogoEffect } from './DurgaPujaLogoEffect';
import { LaxmiPujaLogoEffect } from './LaxmiPujaLogoEffect';
import { isRakshaBandhanToday, isDurgaPujaActive, isLaxmiPujaActive } from '../utils/festivalUtils';

export const SplashScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const isRakhiDay = isRakshaBandhanToday();
  const isDurgaPuja = isDurgaPujaActive();
  const isLaxmiPuja = isLaxmiPujaActive();
  const [hasCompleted, setHasCompleted] = useState(false);

  const handleFinish = () => {
    if (hasCompleted) return;
    setHasCompleted(true);
    onCompleteRef.current();
  };

  useEffect(() => {
    const completeTimer = setTimeout(() => {
      handleFinish();
    }, 220);

    return () => {
      clearTimeout(completeTimer);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: 1.02,
        transition: { duration: 0.14, ease: [0.16, 1, 0.3, 1] }
      }}
      onClick={handleFinish}
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[var(--m3-surface)] text-[var(--m3-on-surface)] overflow-hidden select-none cursor-pointer"
    >
      <div
        className="absolute w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-45"
        style={{ background: 'radial-gradient(circle, var(--accent-orb-1), transparent 70%)' }}
      />

      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 6 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 1.02, opacity: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center justify-center text-center relative z-10 px-4"
      >
        <div className="relative p-3 rounded-[32px] bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] m3-elevation-2 flex items-center justify-center mb-5">
          {isLaxmiPuja ? (
            <LaxmiPujaLogoEffect>
              <AppLogo size={88} className="sm:w-24 sm:h-24" glow={false} />
            </LaxmiPujaLogoEffect>
          ) : isDurgaPuja ? (
            <DurgaPujaLogoEffect>
              <AppLogo size={88} className="sm:w-24 sm:h-24" glow={false} />
            </DurgaPujaLogoEffect>
          ) : isRakhiDay ? (
            <RakhiLogoEffect>
              <AppLogo size={88} className="sm:w-24 sm:h-24" glow={false} />
            </RakhiLogoEffect>
          ) : (
            <AppLogo size={88} className="sm:w-24 sm:h-24" glow={false} />
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--m3-on-surface)] leading-tight">
          Ai Music Stream
        </h1>
        <p className="text-xs font-medium text-[var(--m3-on-surface-variant)] mt-1">
          Music, Live TV & Synced Media
        </p>

        <div className="w-32 h-1.5 bg-[var(--m3-surface-container-highest)] rounded-full overflow-hidden mt-5">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
};
