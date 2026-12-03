export type Role = 'user' | 'admin' | 'super_admin';
export type UserStatus = 'pending' | 'approved' | 'rejected';

export interface CurrentUser {
  vk_id: string;
  first_name: string;
  last_name: string;
  photo_url: string | null;
  role: Role;
  status: UserStatus;
}

export interface PersonInfo {
  vk_id: string;
  first_name: string;
  last_name: string;
  photo_url: string | null;
}

export interface Review {
  id: string;
  body: string;
  created_at: string;
}

export interface LikeInfo extends PersonInfo {}

export interface Poem {
  id: string;
  number: number;
  title: string;
  body: string;
  created_at: string;
  likes_count: number;
  liked_by_me: boolean;
  is_mine: boolean;
  reviews_disabled: boolean;
  author: PersonInfo | null;
  liked_by: LikeInfo[];
  reviews: Review[];
}

export interface Game {
  id: string;
  number: number;
  theme: string;
  submission_deadline: string;
  voting_deadline: string;
  allow_disable_reviews: boolean;
}

export type Phase = 'no_game' | 'submission' | 'voting' | 'results';

export interface AppState {
  game: Game | null;
  phase: Phase;
  me_status: UserStatus | null;
  users_summary: { pending: number; approved: number } | null;
  poems: Poem[];
}

export interface AdminUserRow extends PersonInfo {
  role: Role;
  status: UserStatus;
}

export interface ArchiveGame {
  id: string;
  number: number;
  theme: string;
  voting_deadline: string;
  poems: Poem[];
}

export function displayName(p: { first_name: string; last_name: string }): string {
  return [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Участник';
}

export function roleLabel(role: Role): string {
  switch (role) {
    case 'super_admin':
      return 'Главный админ';
    case 'admin':
      return 'Админ';
    default:
      return 'Участник';
  }
}

export function statusLabel(status: UserStatus): string {
  switch (status) {
    case 'approved':
      return 'Одобрен';
    case 'rejected':
      return 'Отклонён';
    default:
      return 'Ожидает одобрения';
  }
}

export function isAdmin(user: CurrentUser | null): boolean {
  return user?.role === 'admin' || user?.role === 'super_admin';
}

export function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
