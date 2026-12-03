import { supabase } from './supabase';
import type { AdminUserRow, AppState, ArchiveGame, CurrentUser } from './types';

export class ApiError extends Error {}

function toApiError(raw: unknown, fallback: string): ApiError {
  if (raw instanceof Error && raw.message) return new ApiError(raw.message);
  if (typeof raw === 'string' && raw.trim()) return new ApiError(raw);
  return new ApiError(fallback);
}

async function rpc<T>(fn: string, args: Record<string, unknown>, fallback: string): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) {
    const message = error.message?.trim();
    if (message) throw new ApiError(message);
    throw toApiError(error, fallback);
  }
  return data as T;
}

export async function registerOrLogin(input: {
  vk_id: string;
  first_name: string;
  last_name: string;
  photo_url: string | null;
}): Promise<CurrentUser> {
  try {
    const data = await rpc<CurrentUser>(
      'register_or_login',
      {
        p_vk_id: input.vk_id,
        p_first_name: input.first_name,
        p_last_name: input.last_name,
        p_photo_url: input.photo_url,
      },
      'Не удалось выполнить вход'
    );
    return {
      vk_id: String(data.vk_id),
      first_name: String(data.first_name ?? ''),
      last_name: String(data.last_name ?? ''),
      photo_url: data.photo_url ?? null,
      role: data.role,
      status: data.status ?? 'approved',
    };
  } catch (err) {
    throw toApiError(err, 'Не удалось выполнить вход');
  }
}

export async function getAppState(vkId: string): Promise<AppState> {
  try {
    const data = await rpc<AppState>('get_app_state', { p_vk_id: vkId }, 'Не удалось загрузить данные');
    return {
      game: data.game ?? null,
      phase: data.phase ?? 'no_game',
      me_status: data.me_status ?? null,
      users_summary: data.users_summary ?? null,
      poems: Array.isArray(data.poems) ? data.poems : [],
    };
  } catch (err) {
    throw toApiError(err, 'Не удалось загрузить данные');
  }
}

export const submitPoem = (vkId: string, title: string, body: string, reviewsDisabled: boolean) =>
  rpc('submit_poem', { p_vk_id: vkId, p_title: title, p_body: body, p_reviews_disabled: reviewsDisabled }, 'Не удалось отправить стихотворение');

export const updatePoem = (vkId: string, poemId: string, title: string, body: string, reviewsDisabled: boolean | null) =>
  rpc('update_poem', { p_vk_id: vkId, p_poem_id: poemId, p_title: title, p_body: body, p_reviews_disabled: reviewsDisabled }, 'Не удалось сохранить изменения');

export const deletePoem = (vkId: string, poemId: string) =>
  rpc('delete_poem', { p_vk_id: vkId, p_poem_id: poemId }, 'Не удалось удалить стихотворение');

export const toggleLike = (vkId: string, poemId: string) =>
  rpc('toggle_like', { p_vk_id: vkId, p_poem_id: poemId }, 'Не удалось поставить лайк');

export const addReview = (vkId: string, poemId: string, body: string) =>
  rpc('add_review', { p_vk_id: vkId, p_poem_id: poemId, p_body: body }, 'Не удалось отправить рецензию');

export const deleteReview = (vkId: string, reviewId: string) =>
  rpc('delete_review', { p_vk_id: vkId, p_review_id: reviewId }, 'Не удалось удалить рецензию');

export const createGame = (vkId: string, number: number, theme: string, allowDisableReviews: boolean) =>
  rpc('create_game', { p_vk_id: vkId, p_number: number, p_theme: theme, p_allow_disable_reviews: allowDisableReviews }, 'Не удалось создать игру');

export const listUsers = (vkId: string) =>
  rpc<AdminUserRow[]>('list_users', { p_vk_id: vkId }, 'Не удалось загрузить список участников');

export const setRole = (vkId: string, targetVkId: string, role: 'user' | 'admin' | 'super_admin') =>
  rpc('set_role', { p_super_vk_id: vkId, p_target_vk_id: targetVkId, p_role: role }, 'Не удалось изменить роль');

export const approveUser = (vkId: string, targetVkId: string) =>
  rpc('approve_user', { p_vk_id: vkId, p_target_vk_id: targetVkId }, 'Не удалось одобрить заявку');

export const rejectUser = (vkId: string, targetVkId: string) =>
  rpc('reject_user', { p_vk_id: vkId, p_target_vk_id: targetVkId }, 'Не удалось отклонить заявку');

export const blockUser = (vkId: string, targetVkId: string) =>
  rpc('block_user', { p_vk_id: vkId, p_target_vk_id: targetVkId }, 'Не удалось заблокировать пользователя');

export const approveByVkId = (vkId: string, targetRef: string) =>
  rpc('approve_by_vk_id', { p_vk_id: vkId, p_target_ref: targetRef }, 'Не удалось одобрить по ID');

export const adminAddPoem = (vkId: string, authorRef: string, title: string, body: string) =>
  rpc('admin_add_poem', { p_vk_id: vkId, p_author_ref: authorRef, p_title: title, p_body: body }, 'Не удалось добавить стих');

export const adminToggleLikeAs = (vkId: string, readerRef: string, poemNumber: number) =>
  rpc<{ liked: boolean }>('admin_toggle_like_as', { p_vk_id: vkId, p_reader_ref: readerRef, p_poem_number: poemNumber }, 'Не удалось отметить голос');

export const adminAddReviewAs = (vkId: string, readerRef: string, poemNumber: number, body: string) =>
  rpc('admin_add_review_as', { p_vk_id: vkId, p_reader_ref: readerRef, p_poem_number: poemNumber, p_body: body }, 'Не удалось добавить рецензию');

export const listGamesArchive = (vkId: string) =>
  rpc<ArchiveGame[]>('list_games_archive', { p_vk_id: vkId }, 'Не удалось загрузить архив');
