import vkBridge from '@vkontakte/vk-bridge';

export interface VkProfile {
  vk_id: string;
  first_name: string;
  last_name: string;
  photo_url: string | null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timeout`)), ms)
    ),
  ]);
}

export async function getVkProfile(): Promise<VkProfile | null> {
  try {
    await withTimeout(vkBridge.send('VKWebAppInit'), 3000, 'VKWebAppInit');
    const info = await withTimeout(vkBridge.send('VKWebAppGetUserInfo'), 3000, 'VKWebAppGetUserInfo');
    const data = info as { id?: number | string; first_name?: string; last_name?: string; photo_100?: string };
    if (!data || data.id === undefined || data.id === null) return null;
    return {
      vk_id: String(data.id),
      first_name: data.first_name ?? '',
      last_name: data.last_name ?? '',
      photo_url: data.photo_100 ?? null,
    };
  } catch {
    return null;
  }
}
