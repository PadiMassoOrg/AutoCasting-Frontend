import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEventPhotoUpload } from './useEventPhotoUpload';

const uploadPublicMock = vi.fn();

vi.mock('../lib/profile-media', () => ({
  uploadPublic: (...args: unknown[]) => uploadPublicMock(...args),
}));

vi.mock('../lib/imageOptimization', () => ({
  assertImageSourceSize: vi.fn(),
  isHeicImage: () => false,
  optimizeImageForUpload: async (file: File) => file,
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

const file = new File(['content'], 'poster.jpg', { type: 'image/jpeg' });

describe('useEventPhotoUpload', () => {
  beforeEach(() => {
    uploadPublicMock.mockReset();
  });

  it('uploads to events/{userId}/{timestamp}.webp and returns the public URL', async () => {
    uploadPublicMock.mockResolvedValue({ publicUrl: 'https://cdn/poster.webp', key: 'key' });
    const { result } = renderHook(() => useEventPhotoUpload('user-1'), { wrapper });

    let returnedUrl: string | undefined;
    await act(async () => {
      returnedUrl = await result.current.mutateAsync({ file });
    });

    expect(returnedUrl).toBe('https://cdn/poster.webp');
    expect(uploadPublicMock).toHaveBeenCalledWith(expect.stringMatching(/^events\/user-1\/\d+\.webp$/), file);
  });

  it('rejects files that are not images', async () => {
    const { result } = renderHook(() => useEventPhotoUpload('user-1'), { wrapper });
    const text = new File(['content'], 'notes.txt', { type: 'text/plain' });

    await expect(result.current.mutateAsync({ file: text })).rejects.toThrow('validation.type_image');
    expect(uploadPublicMock).not.toHaveBeenCalled();
  });
});
