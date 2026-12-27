import { Icon, SectionCard, Separator, TagChip, ThumbnailImage } from 'autocasting-ui-library-padimasso';
import { useTranslation } from 'react-i18next';
import { toThumbnailUrl } from '../../../shared/lib/thumbnail';
import { formatLocalDate } from '../../../shared/utils/formatUtils';
import type { EventCardResponse } from '../types/events.types';

type Props = {
  item: EventCardResponse;
  onSelect: (item: EventCardResponse) => void;
  // Only the owner's events (My events) can be edited.
  onEdit?: (item: EventCardResponse) => void;
};

export default function EventCard({ item, onSelect, onEdit }: Props) {
  const { t } = useTranslation();
  const { name, eventType, startDate, endDate, datesInfo, location, imageUrl } = item;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onSelect(item);
  };

  return (
    <SectionCard
      withContentWrapper={false}
      className="cursor-pointer"
      onClick={() => onSelect(item)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
    >
      <div className="w-full flex flex-col p-4">
        <div className="relative aspect-[77/40] w-full overflow-hidden rounded-xl">
          <ThumbnailImage
            src={imageUrl}
            thumbnailSrc={toThumbnailUrl(imageUrl)}
            alt={name}
            loading="lazy"
            decoding="async"
            width={640}
            height={332}
            className="h-full w-full object-cover"
          />
          {onEdit ? (
            <button
              type="button"
              aria-label={t('general.edit')}
              className="absolute top-3 right-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-(--color-secondary-white)"
              onClick={(event) => {
                event.stopPropagation();
                onEdit(item);
              }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <Icon name="edit" variant="default" />
            </button>
          ) : (
            <TagChip label={t(eventType.stringCode)} className="absolute top-3 right-3" />
          )}
        </div>

        <div className="mt-2 flex items-start justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold break-words">{name}</h2>
          {onEdit && <TagChip label={t(eventType.stringCode)} className="shrink-0" />}
        </div>

        <Separator className="opacity-20 my-2" />

        <div className="flex flex-col gap-1">
          <div className="flex gap-1.5">
            <Icon name="calendar" variant="default" />
            <p className="text-sm">{`${formatLocalDate(startDate, 'numeric')} - ${formatLocalDate(endDate, 'numeric')}`}</p>
          </div>
          {datesInfo && (
            <p className="text-sm font-light text-(--color-secondary-grey-fonts) break-words">{datesInfo}</p>
          )}
        </div>

        <div className="mt-2 flex items-start gap-1.5">
          <Icon name="location" variant="default" />
          <p className="min-w-0 text-sm break-words">{location}</p>
        </div>
      </div>
    </SectionCard>
  );
}
