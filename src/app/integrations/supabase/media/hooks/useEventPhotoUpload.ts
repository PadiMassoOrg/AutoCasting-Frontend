import { useMutation } from '@tanstack/react-query';
import { SUPABASE } from '../../constants';
import { assertImageSourceSize, isHeicImage, optimizeImageForUpload } from '../lib/imageOptimization';
import { uploadPublic } from '../lib/profile-media';

type MutationArgs = { file: File };

// Keyed by user, not by event, so the photo can be uploaded before a new event exists.
function buildStorageKey(userId: string) {
  return `${SUPABASE.EVENTS_BUCKET}/${userId}/${Date.now()}.webp`;
}

/**
 * Uploads an event photo and returns its public URL. It never deletes the previous photo:
 * the Backend removes a replaced photo once the event is saved.
 */
export function useEventPhotoUpload(userId: string) {
  return useMutation<string, unknown, MutationArgs>({
    mutationFn: async ({ file }) => {
      if (!file.type.startsWith('image/') && !isHeicImage(file)) throw new Error('validation.type_image');
      assertImageSourceSize(file);

      const optimizedFile = await optimizeImageForUpload(file, 'event-photo');
      const { publicUrl } = await uploadPublic(buildStorageKey(userId), optimizedFile);

      return publicUrl;
    },
  });
}
