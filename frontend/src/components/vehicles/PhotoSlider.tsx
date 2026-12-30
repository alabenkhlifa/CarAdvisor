import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

interface PhotoSliderProps {
  photos: string[];
  name: string;
  onPhotoError: (photo: string) => void;
}

const SCROLL_END_MS = 100;

/** Fills its parent. Swipe, arrow buttons and arrow keys all move the same strip. */
export default function PhotoSlider({ photos, name, onPhotoError }: PhotoSliderProps) {
  const { t } = useTranslation();
  const strip = useRef<HTMLUListElement>(null);
  const scrollEnd = useRef<ReturnType<typeof setTimeout>>();
  const [reached, setReached] = useState({ current: 0, furthest: 0 });

  useEffect(() => () => clearTimeout(scrollEnd.current), []);

  const last = photos.length - 1;
  // A photo that fails to load is taken out, which can shorten the strip
  const current = Math.min(reached.current, last);

  const setCurrent = (index: number) =>
    setReached(({ furthest }) => ({ current: index, furthest: Math.max(furthest, index) }));

  const goTo = (index: number) => {
    if (index < 0 || index > last) return;
    setCurrent(index);
    strip.current?.scrollTo({ left: index * strip.current.clientWidth });
  };

  const handleScroll = () => {
    clearTimeout(scrollEnd.current);
    scrollEnd.current = setTimeout(() => {
      const { scrollLeft = 0, clientWidth = 0 } = strip.current ?? {};
      if (clientWidth) setCurrent(Math.round(scrollLeft / clientWidth));
    }, SCROLL_END_MS);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    goTo(current + step);
  };

  return (
    <div className="absolute inset-0" onKeyDown={handleKeyDown}>
      <ul
        ref={strip}
        onScroll={handleScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((photo, index) => (
          <li key={photo} className="h-full w-full shrink-0 snap-center snap-always">
            {/* Some ads have 50 photos: load one only when the one before it is shown */}
            {index <= reached.furthest + 1 && (
              <img
                src={photo}
                alt={photos.length > 1 ? `${name} (${index + 1})` : name}
                className="h-full w-full object-contain"
                onError={() => onPhotoError(photo)}
              />
            )}
          </li>
        ))}
      </ul>

      {photos.length > 1 && (
        <>
          <ArrowButton
            label={t('carDetail.previousPhoto')}
            path="M15 19l-7-7 7-7"
            position="left-3"
            disabled={current === 0}
            onClick={() => goTo(current - 1)}
          />
          <ArrowButton
            label={t('carDetail.nextPhoto')}
            path="M9 5l7 7-7 7"
            position="right-3"
            disabled={current === last}
            onClick={() => goTo(current + 1)}
          />
          <p
            aria-live="polite"
            className="absolute bottom-3 right-3 rounded-full bg-charcoal/80 px-3 py-1 font-body text-xs font-medium tabular-nums text-white"
          >
            {`${current + 1} / ${photos.length}`}
          </p>
        </>
      )}
    </div>
  );
}

interface ArrowButtonProps {
  label: string;
  path: string;
  position: string;
  disabled: boolean;
  onClick: () => void;
}

function ArrowButton({ label, path, position, disabled, onClick }: ArrowButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      // Not "disabled", which would drop the keyboard focus on the first and last photo
      aria-disabled={disabled}
      className={`absolute top-1/2 ${position} flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-charcoal shadow-warm-md transition-colors hover:bg-surface hover:text-terracotta aria-disabled:cursor-default aria-disabled:text-charcoal/30`}
    >
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
      </svg>
    </button>
  );
}
