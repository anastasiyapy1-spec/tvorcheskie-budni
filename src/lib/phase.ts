import type { Game, Poem, Phase } from './types';

export interface Winners {
  place: number;
  likes: number;
  poems: Poem[];
}

export function computeWinners(poems: Poem[]): Winners[] {
  const withAuthors = poems.filter((p) => p.author && p.likes_count > 0);
  const counts = [...new Set(withAuthors.map((p) => p.likes_count))].sort((a, b) => b - a);
  const winners: Winners[] = [];
  for (let i = 0; i < Math.min(3, counts.length); i++) {
    winners.push({
      place: i + 1,
      likes: counts[i],
      poems: withAuthors.filter((p) => p.likes_count === counts[i]),
    });
  }
  return winners;
}

export function phaseOfGame(game: Game, nowMs: number): Phase {
  const sub = new Date(game.submission_deadline).getTime();
  const vote = new Date(game.voting_deadline).getTime();
  if (nowMs >= vote) return 'results';
  if (nowMs >= sub) return 'voting';
  return 'submission';
}

const mskDateTime = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  day: 'numeric',
  month: 'long',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatMsk(iso: string): string {
  return mskDateTime.format(new Date(iso));
}

export function formatCountdown(msLeft: number): string {
  if (msLeft <= 0) return '00:00:00';
  const total = Math.floor(msLeft / 1000);
  const days = Math.floor(total / 86400);
  const hours = String(Math.floor((total % 86400) / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  if (days > 0) return `${days} д ${hours}:${minutes}:${seconds}`;
  return `${hours}:${minutes}:${seconds}`;
}

export const PHASE_LABELS: Record<Phase, string> = {
  no_game: 'Ожидание игры',
  submission: 'Приём стихов',
  voting: 'Голосование',
  results: 'Итоги',
};
