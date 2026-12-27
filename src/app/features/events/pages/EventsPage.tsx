import { Button, Icon, LG_SCREEN_SIZE, Skeleton, useMedia, useViewportVhVar } from 'autocasting-ui-library-padimasso';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useModal } from '../../../context/ModalContext';
import { useToast } from '../../../context/ToastContext';
import { AuthRequiredModal } from '../../../shared/components/AuthRequiredModal';
import { FetchErrorState } from '../../../shared/components/FetchErrorState';
import FilterToggleButton from '../../../shared/components/FilterToggleButton/FilterToggleButton';
import { LoadMoreSentinel } from '../../../shared/components/LoadMoreSentinel';
import { useBackendErrorToast } from '../../../shared/hooks/useBackendErrorToast';
import { usePreservedScroll } from '../../../shared/hooks/usePreservedScroll';
import { ROUTES } from '../../../shared/lib/routes';
import { handleBackendActionError, isBackendNotFoundError } from '../../../shared/utils/backendErrorHandling';
import { unavailableToast } from '../../../shared/utils/unavailableToast';
import { useAuthToken } from '../../auth/hooks/useAuthToken';
import {
  EventCard,
  EventDeleteModal,
  EventDetailsView,
  EventFormView,
  EventsFiltersDrawer,
  EventsViewSwitcher,
} from '../components';
import { useDeleteEventMutation } from '../hooks/useDeleteEventMutation';
import { useEventDetailsRoute } from '../hooks/useEventDetailsRoute';
import { useEventsInfinite } from '../hooks/useEventsInfinite';
import type { EventCardResponse, EventFiltersQS, EventsViewMode } from '../types/events.types';
import { countActiveEventFilters } from '../utils/eventsFilterKey';

const initialFilters: EventFiltersQS = {};

export default function EventsPage() {
  useViewportVhVar();
  const { t } = useTranslation(undefined, { useSuspense: false });
  const isDesktop = useMedia(LG_SCREEN_SIZE);
  const pageSize = isDesktop ? 9 : 6;

  const isAuth = useAuthToken() != null;
  const [mode, setMode] = useState<EventsViewMode>('catalog');
  // My events needs a session: once logged out the page falls back to the catalog.
  const viewMode: EventsViewMode = isAuth ? mode : 'catalog';

  const [filters, setFilters] = useState<EventFiltersQS>(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Closed: null. Create: open without a slug. Edit: the slug of the user's event.
  const [form, setForm] = useState<{ slug: string | null } | null>(null);
  const closeForm = useCallback(() => setForm(null), []);

  const { slug, openEvent, closeEvent } = useEventDetailsRoute();
  const { captureScroll } = usePreservedScroll(!!slug);

  const handleSelectEvent = useCallback(
    (item: EventCardResponse) => {
      captureScroll();
      openEvent(item.slug);
    },
    [captureScroll, openEvent]
  );

  const handleEditEvent = useCallback((item: EventCardResponse) => {
    setFiltersOpen(false);
    setForm({ slug: item.slug });
  }, []);

  // Back/Forward can land on an event while another overlay is open: only one overlay at a time.
  useEffect(() => {
    if (!slug) return;
    setFiltersOpen(false);
    setForm(null);
  }, [slug]);

  const navigate = useNavigate();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const showErrorToast = useBackendErrorToast();
  const { mutateAsync: deleteEvent } = useDeleteEventMutation();

  const handleDeleteEvent = (item: EventCardResponse) => {
    setFiltersOpen(false);
    openModal(
      <EventDeleteModal
        eventName={item.name}
        onCancel={closeModal}
        onConfirm={async () => {
          try {
            await deleteEvent({ id: item.id });
            showToast({ title: t('general.success'), description: t('events.delete.deleted'), type: 'success' });
          } catch (error) {
            if (isBackendNotFoundError(error)) showToast(unavailableToast(t, 'events.unavailable'));
            else handleBackendActionError({ error, t, showToast: showErrorToast });
          }
          closeModal();
        }}
      />,
      t('events.delete.title'),
      'sm'
    );
  };

  // Always visible: logged out, it invites the visitor to log in or sign up to publish.
  const handlePublish = () => {
    setFiltersOpen(false);
    if (isAuth) {
      setForm({ slug: null });
      return;
    }

    openModal(
      <AuthRequiredModal
        message={t('events.page.publish_auth_required')}
        onLogin={() => {
          closeModal();
          navigate(ROUTES.AUTH);
        }}
        onRegister={() => {
          closeModal();
          navigate(ROUTES.AUTH_REGISTER);
        }}
      />,
      t('events.page.publish'),
      'lg'
    );
  };

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, isPlaceholderData } =
    useEventsInfinite({
      mode: viewMode,
      pageSize,
      filters,
    });

  const items = useMemo<EventCardResponse[]>(
    () => (data?.pages ?? []).flatMap((slice) => slice.items ?? []),
    [data?.pages]
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [filters, pageSize, viewMode]);

  const showInitialSkeletons = items.length === 0 && isLoading && !isError;
  const showEmptyState = !isLoading && !isError && items.length === 0;
  const activeFilterCount = countActiveEventFilters(filters);
  const emptyStateKey = viewMode === 'mine' && activeFilterCount === 0 ? 'events.page.mine_empty' : 'state.no_results';

  const filterToggle = (
    <FilterToggleButton
      size={isDesktop ? 'desktop' : 'mobile'}
      open={filtersOpen}
      count={activeFilterCount}
      onClick={() => setFiltersOpen((v) => !v)}
      ariaLabel={filtersOpen ? t('general.filter.hide') : t('general.filter.show')}
      ariaPressed={filtersOpen}
    />
  );

  return (
    <section className="w-full h-full min-h-0 bg-(--color-secondary-white)">
      <div className="h-full w-full flex flex-col">
        <div className="min-w-0 flex-1 h-full flex flex-col lg:px-[40px] lg:py-[24px]">
          <div className="w-full max-w-[1500px] mx-auto flex-1 min-h-0 h-full">
            <div className="flex w-full flex-col gap-4 mb-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-(--color-primary-black) leading-tight">
                  {t('events.page.title')}
                </h2>
                {!isDesktop && filterToggle}
              </div>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
                {isAuth && <EventsViewSwitcher value={viewMode} onChange={setMode} className="w-full lg:w-auto" />}
                <Button
                  type="button"
                  variant="primary"
                  onClick={handlePublish}
                  className="order-first flex items-center justify-center gap-2 lg:order-0 lg:w-auto! lg:whitespace-nowrap"
                >
                  <Icon name="plus" variant="white" size={16} />
                  {t('events.page.publish')}
                </Button>
                {isDesktop && filterToggle}
              </div>
            </div>

            {isError ? (
              <FetchErrorState className="py-18 text-center" />
            ) : (
              <>
                <article
                  aria-busy={isPlaceholderData}
                  className={`grid grid-cols-1 gap-4 items-stretch md:grid-cols-2 xl:grid-cols-3 transition-opacity ${isPlaceholderData ? 'opacity-60' : ''}`}
                >
                  {showInitialSkeletons &&
                    Array.from({ length: pageSize }).map((_, i) => (
                      <Skeleton key={`skeleton-${i}`} className="w-full h-[140px] rounded-xl" />
                    ))}

                  {items.map((item) => (
                    <EventCard
                      key={item.id}
                      item={item}
                      onSelect={viewMode === 'mine' ? handleEditEvent : handleSelectEvent}
                      onEdit={viewMode === 'mine' ? handleEditEvent : undefined}
                      onDelete={viewMode === 'mine' ? handleDeleteEvent : undefined}
                    />
                  ))}
                </article>

                <LoadMoreSentinel
                  enabled={!!hasNextPage && !isFetchingNextPage && !isPlaceholderData}
                  onVisible={() => void fetchNextPage()}
                />

                {showEmptyState && (
                  <p className="py-18 text-center font-light text-(--color-secondary-grey)">{t(emptyStateKey)}</p>
                )}
                {items.length > 0 && isFetchingNextPage && (
                  <p className="py-10 text-center font-light text-(--color-secondary-grey)" aria-live="polite">
                    {t('state.loading')}
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        <EventsFiltersDrawer
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          variant={isDesktop ? 'desktop' : 'mobile'}
          value={filters}
          onReset={() => setFilters(initialFilters)}
          onApply={(next) => setFilters(next)}
        />

        <EventDetailsView open={!!slug} onClose={closeEvent} slug={slug} />

        <EventFormView open={!!form} onClose={closeForm} slug={form?.slug} />
      </div>
    </section>
  );
}
