import { ArrowLeft, History } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PoemCard } from '@/components/PoemCard';
import { WinnersBlock } from '@/components/WinnersBlock';
import { listGamesArchive } from '@/lib/api';
import { formatMsk } from '@/lib/phase';
import type { ArchiveGame, CurrentUser } from '@/lib/types';

interface Props {
  user: CurrentUser;
  onError: (message: string) => void;
}

export function GamesArchive({ user, onError }: Props) {
  const [games, setGames] = useState<ArchiveGame[] | null>(null);
  const [openGameId, setOpenGameId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await listGamesArchive(user.vk_id);
        if (!cancelled) setGames(data);
      } catch (err) {
        if (!cancelled) {
          setGames([]);
          onError(err instanceof Error ? err.message : 'Ошибка загрузки архива');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user.vk_id]);

  if (games === null) {
    return (
      <div className="card px-5 py-8 text-center">
        <History className="mx-auto mb-2 h-6 w-6 text-stone-300" />
        <p className="font-ui text-sm text-stone-500">Загрузка архива…</p>
      </div>
    );
  }

  const openGame = games.find((g) => g.id === openGameId) ?? null;

  if (openGame) {
    return (
      <div className="space-y-4">
        <button onClick={() => setOpenGameId(null)} className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          К списку игр
        </button>
        <div className="card p-5">
          <p className="font-ui text-xs font-medium uppercase tracking-wide text-stone-500">
            Игра №{openGame.number} · завершена {formatMsk(openGame.voting_deadline)}
          </p>
          <h2 className="mt-1 text-xl font-semibold leading-tight text-stone-900">{openGame.theme}</h2>
        </div>
        <WinnersBlock poems={openGame.poems} />
        <div className="space-y-4">
          {openGame.poems.map((poem) => (
            <PoemCard key={poem.id} poem={poem} game={{ ...openGame, submission_deadline: openGame.voting_deadline, allow_disable_reviews: false }} user={user} onChanged={() => {}} onError={onError} onEdit={() => {}} readOnly reviewsExpanded={false} />
          ))}
        </div>
      </div>
    );
  }

  if (games.length === 0) {
    return (
      <div className="card px-5 py-8 text-center">
        <History className="mx-auto mb-2 h-6 w-6 text-stone-300" />
        <p className="font-ui text-sm text-stone-500">Завершённых игр пока нет.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {games.map((g) => (
        <button
          key={g.id}
          onClick={() => setOpenGameId(g.id)}
          className="card block w-full p-4 text-left transition hover:border-emerald-300 hover:shadow-md"
        >
          <p className="font-ui text-xs font-medium uppercase tracking-wide text-emerald-800">Игра №{g.number}</p>
          <h3 className="mt-0.5 font-semibold leading-tight text-stone-900">{g.theme}</h3>
          <p className="font-ui mt-1.5 text-xs text-stone-500">
            Завершена {formatMsk(g.voting_deadline)} · стихов: {g.poems.length}
          </p>
        </button>
      ))}
    </div>
  );
}
