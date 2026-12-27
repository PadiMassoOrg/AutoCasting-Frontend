import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  DetailsView,
  FormInputField,
  FormSelectField,
  Label,
  parseLocalISODate,
  RadioGroupField,
  RangeCalendar,
  TextareaField,
  toLocalISO,
  UploadTile,
} from 'autocasting-ui-library-padimasso';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import type { DateRange } from 'react-day-picker';
import { useForm, useWatch, type Path } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../../context/ToastContext';
import { useEventPhotoUpload } from '../../../integrations/supabase/media/hooks/useEventPhotoUpload';
import { removeByPublicUrl } from '../../../integrations/supabase/media/lib/profile-media';
import { useDetailsLoadError } from '../../../shared/hooks/useDetailsLoadError';
import {
  getBackendErrorMessage,
  handleBackendFormError,
  isBackendNotFoundError,
} from '../../../shared/utils/backendErrorHandling';
import { fileToDataUrl } from '../../../shared/utils/fileUtils';
import { unavailableToast } from '../../../shared/utils/unavailableToast';
import { useMeData } from '../../auth/hooks/useMeData';
import {
  useCachedSiteMetadataOption,
  useCachedSiteMetadataSlice,
} from '../../sitemetadata/hooks/useCachedSiteMetadata';
import {
  ENTRY_ACCESS_FREE,
  getSiteMetadataIdByStringCode,
  getSiteMetadataStringCodeById,
} from '../../sitemetadata/utils/siteMetadataUtils';
import { useEventDetails } from '../hooks/useEventDetails';
import { useUpsertEventMutation } from '../hooks/useUpsertEventMutation';
import {
  EVENT_DATES_INFO_MAX,
  EVENT_LOCATION_MAX,
  EVENT_NAME_MAX,
  getEventFormSchema,
} from '../schemas/eventFormSchema';
import type { EventFormValues, ReservationChannel } from '../types/events.types';
import { ownEventPhotoUrl, toEventFormValues, toEventUpsertRequest } from '../utils/eventFormMappers';
import { hasReservationContact } from '../utils/eventReservationAction';

type Props = {
  open: boolean;
  onClose: () => void;
  slug?: string | null;
};

const FORM_ID = 'event-form';
const FIELD_BG = 'bg-[var(--color-primary-white)]';
// Same weight as the labels of TextareaField, RadioGroupField and RangeCalendar.
const LABEL_WEIGHT = 'font-semibold';

export default function EventFormView({ open, onClose, slug }: Props) {
  const { t, i18n } = useTranslation(undefined, { useSuspense: false });
  const { showToast } = useToast();
  const isEdit = !!slug;

  const { data: event, error: loadError, isLoading } = useEventDetails(open ? slug : null);
  const hasLoadError = useDetailsLoadError({
    error: loadError,
    unavailableMessageKey: 'events.unavailable',
    onFail: onClose,
  });

  const { data: me } = useMeData();
  const eventTypeOptionsRaw = useCachedSiteMetadataSlice('eventTypeOptions');
  const entryAccessOptionsRaw = useCachedSiteMetadataSlice('entryAccessOptions');
  const eventTypeOptions = useMemo(() => eventTypeOptionsRaw ?? [], [eventTypeOptionsRaw]);
  const entryAccessOptions = useMemo(() => entryAccessOptionsRaw ?? [], [entryAccessOptionsRaw]);
  const eventTypeSelectOptions = useCachedSiteMetadataOption('eventTypeOptions', t);
  const entryAccessRadioOptions = useMemo(
    () => entryAccessOptions.map((option) => ({ value: option.id, label: t(option.stringCode) })),
    [entryAccessOptions, t]
  );
  const defaultEntryAccessId = getSiteMetadataIdByStringCode(entryAccessOptions, ENTRY_ACCESS_FREE);

  const schema = useMemo(
    () => getEventFormSchema(t, entryAccessOptions, toLocalISO(new Date())),
    [entryAccessOptions, t]
  );
  const {
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitted },
  } = useForm<EventFormValues>({
    resolver: zodResolver(schema) as never,
    defaultValues: toEventFormValues(null, defaultEntryAccessId),
  });
  const values = useWatch({ control }) as EventFormValues;

  // The photo lives outside the form: it is uploaded on save, never on pick.
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [ownPhotoUrl, setOwnPhotoUrl] = useState<string | null>(null);
  // Create never shows a placeholder. Edit shows the saved event's image, placeholder included, until removed.
  const [showsPlaceholder, setShowsPlaceholder] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  // Draft range: the end stays empty until it is picked, so the calendar keeps selecting a range.
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  // Every opening starts from the event being edited, or from an empty form.
  useEffect(() => {
    if (!open || (isEdit && !event)) return;
    reset(toEventFormValues(isEdit ? event : null, defaultEntryAccessId));
    setPendingFile(null);
    setPendingPreviewUrl(null);
    const savedOwnPhotoUrl = isEdit ? ownEventPhotoUrl(event?.imageUrl, eventTypeOptions) : null;
    setOwnPhotoUrl(savedOwnPhotoUrl);
    setShowsPlaceholder(isEdit && !savedOwnPhotoUrl);
    setPhotoError(null);
    setDateRange(
      isEdit && event ? { from: parseLocalISODate(event.startDate), to: parseLocalISODate(event.endDate) } : undefined
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, event?.id, reset]);

  const { mutateAsync: uploadPhoto, isPending: isUploading } = useEventPhotoUpload(me?.id ?? '');
  const upsertEvent = useUpsertEventMutation();
  const isSaving = isUploading || upsertEvent.isPending;

  if (!open || hasLoadError) return null;

  const entryAccessCode = getSiteMetadataStringCodeById(entryAccessOptions, values.entryAccessId);
  const showReservationContact = hasReservationContact(entryAccessCode);
  // On save the Backend swaps the placeholder when the type changes, so the selected type's one is shown.
  const placeholderUrl = showsPlaceholder
    ? eventTypeOptions.find((option) => option.id === values.eventTypeId)?.placeholderImageUrl
    : undefined;

  const updateField = <K extends keyof EventFormValues>(field: K, value: EventFormValues[K]) => {
    setValue(field as Path<EventFormValues>, value as never, { shouldDirty: true, shouldValidate: isSubmitted });
  };

  const handleSelectPhoto = async (files: File[] | File) => {
    const file = Array.isArray(files) ? files[0] : files;
    if (!file) return;
    setPhotoError(null);
    setPendingPreviewUrl(await fileToDataUrl(file));
    setPendingFile(file);
  };

  const handleDeletePhoto = () => {
    setPendingFile(null);
    setPendingPreviewUrl(null);
    setOwnPhotoUrl(null);
    setShowsPlaceholder(false);
    setPhotoError(null);
  };

  const onSubmit = async (formValues: EventFormValues) => {
    let uploadedUrl: string | null = null;
    if (pendingFile) {
      try {
        uploadedUrl = await uploadPhoto({ file: pendingFile });
      } catch (err) {
        setPhotoError(getBackendErrorMessage(err, t));
        return;
      }
    }

    const request = toEventUpsertRequest(formValues, { entryAccessCode, imageUrl: uploadedUrl ?? ownPhotoUrl });

    upsertEvent.mutate(
      { id: event?.id, request },
      {
        onSuccess: () => {
          showToast({
            title: t('general.success'),
            description: t(isEdit ? 'events.form.updated' : 'events.form.created'),
            type: 'success',
          });
          onClose();
        },
        onError: (err) => {
          // The new photo is not attached to any event: remove it (the next save uploads it again).
          if (uploadedUrl) {
            removeByPublicUrl(uploadedUrl).catch((e) => console.error('Error removing unsaved event photo', e));
          }
          if (isBackendNotFoundError(err)) {
            showToast(unavailableToast(t, 'events.unavailable'));
            onClose();
            return;
          }
          handleBackendFormError({
            error: err,
            t,
            setError,
            showToast: (message) => showToast({ title: t('general.error'), description: message, type: 'danger' }),
            fieldMap: { dateRangeValid: 'endDate' },
            messageFieldMap: {
              'validation.event_end_date_past': 'endDate',
              'validation.event_date_range_invalid': 'endDate',
              'validation.link_invalid': 'ticketUrl',
              'validation.phone_invalid': 'reservationPhone',
            },
          });
        },
      }
    );
  };

  const bottomBar = (
    <div className="flex w-full gap-2">
      <Button type="button" variant="primaryOutline" className="w-full" onClick={onClose} disabled={isSaving}>
        {t('buttons.cancel')}
      </Button>
      <Button type="submit" form={FORM_ID} variant="primary" className="w-full" loading={isSaving}>
        {t('general.save')}
      </Button>
    </div>
  );

  return (
    <DetailsView
      open={open}
      onClose={onClose}
      headerLeft={
        <h2 className="text-2xl font-bold break-words">
          {t(isEdit ? 'events.form.edit_title' : 'events.form.create_title')}
        </h2>
      }
      loading={isEdit && isLoading}
      loadingHeaderHeightClassName="h-8"
      bottomBar={bottomBar}
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
        <FormInputField
          id="event-name"
          className={FIELD_BG}
          labelClassName={LABEL_WEIGHT}
          label={t('events.form.name')}
          placeholder={t('events.form.name_placeholder')}
          value={values.name ?? ''}
          maxLength={EVENT_NAME_MAX}
          onChange={(e) => updateField('name', e.target.value)}
          error={errors.name?.message}
          required
        />

        <FormSelectField
          id="event-type"
          className={FIELD_BG}
          labelClassName={LABEL_WEIGHT}
          label={t('events.form.event_type')}
          placeholder={t('general.placeholder.select')}
          value={values.eventTypeId ?? ''}
          onChange={(e) => updateField('eventTypeId', e.target.value)}
          options={eventTypeSelectOptions}
          error={errors.eventTypeId?.message}
          required
        />

        <article className="flex flex-col gap-2">
          <Label className={LABEL_WEIGHT}>{t('events.form.photo')}</Label>
          <UploadTile
            value={ownPhotoUrl ?? placeholderUrl}
            previewUrl={pendingPreviewUrl}
            onSelect={handleSelectPhoto}
            onDeleteClick={handleDeletePhoto}
            disabled={isSaving}
            accept="image/*,.heic,.heif"
            maxSizeMB={8}
            objectFit="cover"
            multiple={false}
            openOnClick={!isSaving}
            onError={(err) => setPhotoError(t(err.message))}
            aspectRatio="77 / 40"
          />
          <div className="min-h-[25px]">{photoError && <Label variant="error">{photoError}</Label>}</div>
        </article>

        <RadioGroupField
          name="event-entry-access"
          label={t('events.form.entry_access')}
          value={values.entryAccessId ?? ''}
          options={entryAccessRadioOptions}
          onValueChange={(next) => updateField('entryAccessId', next)}
          required
        />

        {showReservationContact ? (
          <>
            <RadioGroupField
              name="event-reservation-channel"
              label={t('events.form.reservation_channel')}
              value={values.reservationChannel}
              options={[
                { value: 'web', label: t('events.form.channel_web') },
                { value: 'phone', label: t('events.form.channel_phone') },
              ]}
              onValueChange={(next) => updateField('reservationChannel', next as ReservationChannel)}
              required
            />

            {values.reservationChannel === 'web' ? (
              <FormInputField
                id="event-ticket-url"
                className={FIELD_BG}
                labelClassName={LABEL_WEIGHT}
                label={t('events.form.ticket_url')}
                placeholder={t('events.form.ticket_url_placeholder')}
                inputMode="url"
                value={values.ticketUrl ?? ''}
                onChange={(e) => updateField('ticketUrl', e.target.value)}
                error={errors.ticketUrl?.message}
                required
              />
            ) : (
              <FormInputField
                id="event-reservation-phone"
                className={FIELD_BG}
                labelClassName={LABEL_WEIGHT}
                label={t('events.form.reservation_phone')}
                placeholder={t('events.form.reservation_phone_placeholder')}
                inputMode="tel"
                maxLength={30}
                value={values.reservationPhone ?? ''}
                onChange={(e) => updateField('reservationPhone', e.target.value)}
                error={errors.reservationPhone?.message}
                required
              />
            )}
          </>
        ) : null}

        <span className="flex flex-col">
          <RangeCalendar
            selectionMode="range"
            label={t('events.form.dates')}
            className="lg:max-w-none [&_button[aria-expanded]]:bg-[var(--color-primary-white)] [&_.rdp-root]:bg-[var(--color-primary-white)]"
            value={dateRange}
            onChange={(next) => {
              setDateRange(next);
              updateField('startDate', next?.from ? toLocalISO(next.from) : '');
              updateField('endDate', next?.to ? toLocalISO(next.to) : '');
            }}
            language={i18n.language}
            required
            displayMode="dropdown"
            closeOnCommit={false}
            placeholder={t('general.placeholder.select')}
          />
          <div className="min-h-[25px]">
            {errors.startDate?.message || errors.endDate?.message ? (
              <Label variant="error">{errors.startDate?.message ?? errors.endDate?.message}</Label>
            ) : null}
          </div>
        </span>

        <div className="flex flex-col">
          <TextareaField
            id="event-dates-info"
            label={t('events.form.dates_info')}
            placeholder={t('events.form.dates_info_placeholder')}
            value={values.datesInfo ?? ''}
            maxLength={EVENT_DATES_INFO_MAX}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => updateField('datesInfo', e.target.value)}
            textareaClassName={FIELD_BG}
          />
          <div className="min-h-[25px]">
            {errors.datesInfo?.message ? <Label variant="error">{errors.datesInfo.message}</Label> : null}
          </div>
        </div>

        <FormInputField
          id="event-location"
          className={FIELD_BG}
          labelClassName={LABEL_WEIGHT}
          label={t('events.form.location')}
          placeholder={t('events.form.location_placeholder')}
          value={values.location ?? ''}
          maxLength={EVENT_LOCATION_MAX}
          onChange={(e) => updateField('location', e.target.value)}
          error={errors.location?.message}
          required
        />

        <div className="flex flex-col">
          <TextareaField
            id="event-description"
            label={t('events.form.description')}
            placeholder={t('general.placeholder.about')}
            value={values.description ?? ''}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => updateField('description', e.target.value)}
            textareaClassName={FIELD_BG}
          />
          <div className="min-h-[25px]">
            {errors.description?.message ? <Label variant="error">{errors.description.message}</Label> : null}
          </div>
        </div>
      </form>
    </DetailsView>
  );
}
