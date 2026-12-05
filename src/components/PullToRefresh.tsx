import React, { useRef, useState, useCallback } from 'react';
import { RefreshCw, ArrowDown } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
  children: React.ReactNode;
}

const PULL_THRESHOLD = 64;
const MAX_PULL = 112;

function hasScrolledAncestor(target: EventTarget | null): boolean {
  let node = target as HTMLElement | null;
  while (node && node !== document.body && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 2 &&
      node.scrollTop > 0
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  onRefresh,
  disabled = false,
  children,
}) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const trackingRef = useRef(false);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled || isRefreshing) return;
      if (e.touches.length !== 1) return;
      if (window.scrollY > 2) return;
      if (hasScrolledAncestor(e.target)) return;

      startYRef.current = e.touches[0].clientY;
      startXRef.current = e.touches[0].clientX;
      trackingRef.current = true;
    },
    [disabled, isRefreshing]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!trackingRef.current || startYRef.current === null || startXRef.current === null) return;
      if (disabled || isRefreshing) return;
      if (window.scrollY > 2) {
        trackingRef.current = false;
        setPullDistance(0);
        return;
      }

      const deltaY = e.touches[0].clientY - startYRef.current;
      const deltaX = Math.abs(e.touches[0].clientX - startXRef.current);

      // Ignore horizontal swipes (e.g., carousels, horizontal EPG timeline)
      if (deltaX > Math.abs(deltaY) && pullDistance === 0) {
        trackingRef.current = false;
        return;
      }

      if (deltaY > 0) {
        const damped = Math.min(MAX_PULL, Math.pow(deltaY, 0.85) * 1.15);
        setPullDistance(damped);
      } else {
        setPullDistance(0);
      }
    },
    [disabled, isRefreshing, pullDistance]
  );

  const handleTouchEnd = useCallback(async () => {
    if (!trackingRef.current) return;
    trackingRef.current = false;
    startYRef.current = null;
    startXRef.current = null;

    if (pullDistance >= PULL_THRESHOLD && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(54);
      try {
        await Promise.resolve(onRefresh());
      } catch {
        // Ignore refresh errors; parent shows toast if needed
      } finally {
        window.setTimeout(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        }, 380);
      }
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, isRefreshing, onRefresh]);

  const progress = Math.min(1, pullDistance / PULL_THRESHOLD);
  const readyToRefresh = pullDistance >= PULL_THRESHOLD;
  const visibleIndicator = pullDistance > 6 || isRefreshing;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative w-full min-h-full"
    >
      {/* Floating Native-Feel Pull-To-Refresh Pill Indicator */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed left-1/2 z-50 -translate-x-1/2 transition-all duration-150"
        style={{
          top: `calc(58px + ${Math.min(54, pullDistance * 0.65)}px)`,
          opacity: visibleIndicator ? Math.max(0.25, progress) : 0,
          transform: `translate(-50%, ${visibleIndicator ? '0px' : '-12px'}) scale(${
            isRefreshing ? 1 : 0.8 + progress * 0.2
          })`,
        }}
      >
        <div className="h-9 px-3.5 rounded-full bg-white/95 dark:bg-[#1E2028]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_8px_24px_rgba(0,0,0,0.18)] flex items-center gap-2 text-[12px] font-semibold text-[#0B0C0F] dark:text-[#F5F6FA]">
          {isRefreshing ? (
            <>
              <RefreshCw
                size={14}
                className="animate-spin"
                style={{ color: 'var(--accent-primary)' }}
              />
              <span>Refreshing...</span>
            </>
          ) : (
            <>
              <ArrowDown
                size={14}
                className="transition-transform duration-150"
                style={{
                  color: readyToRefresh ? 'var(--accent-primary)' : undefined,
                  transform: readyToRefresh ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
              <span>{readyToRefresh ? 'Release to refresh' : 'Pull to refresh'}</span>
            </>
          )}
        </div>
      </div>

      {/* Content shifts gently with pull distance */}
      <div
        style={{
          transform: pullDistance > 0 ? `translateY(${Math.round(pullDistance * 0.42)}px)` : undefined,
          transition: trackingRef.current ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
};
