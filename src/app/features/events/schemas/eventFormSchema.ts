import type { TFunction } from 'i18next';
import { z } from 'zod';
import { capitalizeIfShouting, normalizeExternalUrl, sentenceCaseIfShouting } from '../../../shared/utils/formatUtils';
import { parseHttpUrl, PHONE_RX, UUID_RX } from '../../../shared/utils/schemaUtils';
import { getSiteMetadataStringCodeById } from '../../sitemetadata/utils/siteMetadataUtils';
import type { SiteMetadataObject } from '../../sitemetadata/types/sitemetadata.types';
import { hasReservationContact } from '../utils/eventReservationAction';

// Max lengths match the Backend (EventUpsertRequest) and the database.
export const EVENT_NAME_MAX = 120;
export const EVENT_LOCATION_MAX = 255;
export const EVENT_DATES_INFO_MAX = 500;

const requiredUuid = (t: TFunction) =>
  z
    .string()
    .trim()
    .min(1, { message: t('validation.required') })
    .regex(UUID_RX, { message: t('validation.uuid_invalid') });

const requiredText = (t: TFunction, max: number) =>
  z
    .string()
    .trim()
    .min(1, { message: t('validation.required') })
    .max(max, { message: t('validation.max_char') });

const optionalText = (t: TFunction, max?: number) =>
  (max
    ? z
        .string()
        .trim()
        .max(max, { message: t('validation.max_char') })
    : z.string().trim()
  ).transform(sentenceCaseIfShouting);

/**
 * `today` is a local ISO date (yyyy-MM-dd): an event that already ended would never be listed, so the end
 * date can't be in the past. The start date can, so a running event stays editable.
 *
 * Rules that compare fields live in their own schema, joined with `and`: Zod skips an object's refinements
 * while any of its fields is invalid, and these errors must show together with the rest.
 */
export const getEventFormSchema = (t: TFunction, entryAccessOptions: SiteMetadataObject[], today: string) =>
  z
    .object({
      name: requiredText(t, EVENT_NAME_MAX).transform(capitalizeIfShouting),
      eventTypeId: requiredUuid(t),
      entryAccessId: requiredUuid(t),
      datesInfo: optionalText(t, EVENT_DATES_INFO_MAX),
      location: requiredText(t, EVENT_LOCATION_MAX),
      description: optionalText(t),
    })
    .and(getDatesAndContactSchema(t, entryAccessOptions, today));

const getDatesAndContactSchema = (t: TFunction, entryAccessOptions: SiteMetadataObject[], today: string) =>
  z
    .object({
      entryAccessId: z.string().trim(),
      reservationChannel: z.enum(['web', 'phone']),
      ticketUrl: z.string().trim(),
      reservationPhone: z.string().trim(),
      startDate: z.string(),
      endDate: z.string(),
    })
    .superRefine((data, ctx) => {
      const issue = (path: keyof typeof data, messageKey: string) =>
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message: t(messageKey) });

      if (!data.startDate) issue('startDate', 'validation.required');
      if (!data.endDate) issue('endDate', 'validation.required');
      else if (data.startDate && data.endDate < data.startDate) issue('endDate', 'validation.event_date_range_invalid');
      else if (data.endDate < today) issue('endDate', 'validation.event_end_date_past');

      const entryAccessCode = getSiteMetadataStringCodeById(entryAccessOptions, data.entryAccessId);
      if (!hasReservationContact(entryAccessCode)) return;

      if (data.reservationChannel === 'web') {
        const url = normalizeExternalUrl(data.ticketUrl);
        if (!data.ticketUrl) issue('ticketUrl', 'validation.required');
        else if (!url || !parseHttpUrl(url)) issue('ticketUrl', 'validation.link_invalid');
        return;
      }

      if (!data.reservationPhone) issue('reservationPhone', 'validation.required');
      else if (!PHONE_RX.test(data.reservationPhone)) issue('reservationPhone', 'validation.phone_invalid');
    });
