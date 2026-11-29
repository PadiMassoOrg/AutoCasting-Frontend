import clsx from 'clsx';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EventsViewMode } from '../types/events.types';

type Props = {
  value: EventsViewMode;
  onChange: (mode: EventsViewMode) => void;
  className?: string;
};

const MODES: { key: EventsViewMode; labelKey: string }[] = [
  { key: 'catalog', labelKey: 'events.page.view.catalog' },
  { key: 'mine', labelKey: 'events.page.view.mine' },
];

// Text version of the UI Library's IconViewSwitcher (same frame, item size, hover and active states),
// which only renders icons.
export default function EventsViewSwitcher({ value, onChange, className }: Props) {
  const { t } = useTranslation(undefined, { useSuspense: false });
  const [hovered, setHovered] = useState<EventsViewMode | null>(null);

  return (
    <div
      role="tablist"
      aria-orientation="horizontal"
      aria-label={t('events.page.view.label')}
      className={clsx(
        'inline-flex items-center justify-center rounded-xl bg-white border border-[var(--color-secondary-outline)] h-11 p-1',
        className
      )}
    >
      {MODES.map(({ key, labelKey }) => {
        const isActive = key === value;
        const isHighlighted = isActive || hovered === key;

        return (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onMouseEnter={() => setHovered(key)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => {
              if (!isActive) onChange(key);
            }}
            className={clsx(
              'cursor-pointer flex-1 h-9.5 px-4 rounded-xl',
              'inline-flex items-center justify-center',
              'text-sm font-semibold whitespace-nowrap transition-colors',
              isHighlighted ? 'bg-(--color-secondary-white)' : 'bg-transparent',
              isActive ? 'text-(--color-primary-purple)' : 'text-(--color-primary-black)'
            )}
          >
            {t(labelKey)}
          </button>
        );
      })}
    </div>
  );
}
