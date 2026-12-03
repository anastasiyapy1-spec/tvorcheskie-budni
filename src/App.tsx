import { CalendarDays, Clock, Feather, History, Layers, Loader2, LogIn, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPanel } from '@/components/AdminPanel';
import { AdminTools } from '@/components/AdminTools';
import { Countdown } from '@/components/Countdown';
import { EmptyState } from '@/components/EmptyState';
import { GamesArchive } from '@/components/GamesArchive';
import { PoemCard } from '@/components/PoemCard';
import { SubmitPoemForm } from '@/components/SubmitPoemForm';
import { Toast } from '@/components/Toast';
import { WinnersBlock } from '@/components/WinnersBlock';
import { getAppState, registerOrLogin } from '@/lib/api';
import { PHASE_LABELS, formatMsk } from '@/lib/phase';
import { getVkProfile } from '@/lib/vk';
import type { AppState, CurrentUser, Poem } from '@/lib/types';
import { isAdmin, roleLabel } from '@/lib/types';

type LoginMode = 'checking_vk' | 'vk_failed' | 'logging_in';
type Tab = 'game' | 'archive';

function App() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [state, setState] = useState<AppState | null>(null);
  const [loginMode, setLoginMode] = useState<LoginMode>('checking_vk');
  const [loggingIn, setLoggingIn] = useState(false);
  const [testId, setTestId] = useState('');
  const [toast, setToast] = useState<{ kind: 'error' | 'success'; message: string } | null>(null);
  const [tab, setTab] = useState<Tab>('game');
  const [refreshing, setRefreshing] = useState(false);
  const [editingPoem, setEditingPoem] = useState<Poem | null>(null);

  const showToast = (kind: 'error' | 'success', message: string) => {
    setToast({ kind, message });
    if (kind === 'success') setTimeout(() => setToast(null), 3500);
  };
  const showError = (message: string) => showToast('error', message);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const profile = await getVkProfile();
      if (cancelled) return;
      if (profile) {
        try {
          const u = await registerOrLogin(profile);
          if (cancelled) return;
          setUser(u);
          const s = await getAppState(u.vk_id);
          if (cancelled) return;
          setState(s);
        } catch (err) {
          if (!cancelled) showError(err instanceof Error ? err.message : 'Ошибка входа');
        }
      }
      if (!cancelled && !profile) setLoginMode('vk_failed');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const s = await getAppState(user.vk_id);
      setState(s);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Ошибка загрузки');
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const id = setInterval(() => {
      refresh();
    }, 20000);
    return () => clearInterval(id);
  }, [user, refresh]);

  const handleTestLogin = async () => {
    if (loggingIn) return;
    setLoggingIn(true);
    try {
      const u = await registerOrLogin({ vk_id: testId.trim(), first_name: '', last_name: '', photo_url: null });
      setUser(u);
      const s = await getAppState(u.vk_id);
      setState(s);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setLoggingIn(false);
    }
  };

  const phase = state?.phase ?? 'no_game';
  const game = state?.game ?? null;
  const poems = state?.poems ?? [];
  const meStatus = state?.me_status ?? null;
  const myCount = useMemo(() => poems.filter((p) => p.is_mine).length, [poems]);
  const admin = user ? isAdmin(user) : false;
  const pendingCount = state?.users_summary?.pending ?? 0;

  const startEdit = (poem: Poem) => {
    setEditingPoem(poem);
    setTab('game');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loginMode === 'checking_vk' && !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-stone-50">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-800">
          <Feather className="h-7 w-7 text-white" />
        </div>
        <p className="font-ui text-sm text-stone-500">Вход через ВКонтакте…</p>
        <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
        <div className="card w-full max-w-sm p-6">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-800">
              <Feather className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-semibold text-stone-900">Творческие будни</h1>
            <p className="mt-1 text-sm text-stone-500">Поэтический конкурс</p>
          </div>
          <div className="mb-4 rounded-xl bg-amber-50 px-3.5 py-2.5 text-center text-xs text-amber-800">
            ВКонтакте недоступен — открыт тестовый вход
          </div>
          <label className="font-ui mb-1.5 block text-sm font-medium text-stone-700" htmlFor="test-id">
            Тестовый вход
          </label>
          <input
            id="test-id"
            value={testId}
            onChange={(e) => setTestId(e.target.value)}
            placeholder="Введите ID пользователя"
            className="input"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleTestLogin();
            }}
          />
          <button
            onClick={handleTestLogin}
            disabled={!testId.trim() || loggingIn}
            className="btn-primary mt-3 w-full"
          >
            {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            Войти
          </button>
          <p className="mt-3 text-center text-xs text-stone-400">
            Первый вошедший становится Главным админом
          </p>
        </div>
      </div>
    );
  }

  if (meStatus === 'pending') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
        <div className="card w-full max-w-sm p-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100">
            <Clock className="h-7 w-7 text-amber-700" />
          </div>
          <h1 className="text-xl font-semibold text-stone-900">Заявка отправлена</h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Ваша заявка на участие отправлена администраторам. Доступ откроется после проверки.
          </p>
          <button onClick={refresh} disabled={refreshing} className="btn-secondary mt-5 w-full">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Проверить статус
          </button>
        </div>
      </div>
    );
  }

  if (meStatus === 'rejected') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50 px-4">
        <div className="card w-full max-w-sm p-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100">
            <XCircleIcon />
          </div>
          <h1 className="text-xl font-semibold text-stone-900">Доступ закрыт</h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Ваша заявка была отклонена администратором. Если вы считаете это ошибкой — свяжитесь с организаторами.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-12">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-800">
              <Feather className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight text-stone-900">Творческие будни</h1>
              <p className="font-ui text-xs text-stone-500">
                {game ? `Игра №${game.number} · ${PHASE_LABELS[phase]}` : 'Игра ещё не началась'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={refresh}
              disabled={refreshing}
              className="rounded-xl border border-stone-300 bg-white p-2 text-stone-600 transition hover:bg-stone-100 disabled:opacity-50"
              aria-label="Обновить данные"
              title="Обновить"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            <div className="flex items-center gap-2.5">
              <a
                href={`https://vk.com/id${user.vk_id}`}
                target="_blank"
                rel="noreferrer"
                className="shrink-0"
              >
                {user.photo_url ? (
                  <img src={user.photo_url} alt="" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-800 font-ui text-sm font-semibold text-white">
                    {(user.first_name || user.vk_id).charAt(0).toUpperCase()}
                  </div>
                )}
              </a>
              <div className="text-right">
                <a
                  href={`https://vk.com/id${user.vk_id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-ui block text-sm font-medium text-stone-900 underline-offset-2 hover:underline"
                >
                  {[user.first_name, user.last_name].filter(Boolean).join(' ') || `id${user.vk_id}`}
                </a>
                <p className={`font-ui text-xs ${admin ? 'font-medium text-amber-700' : 'text-stone-500'}`}>
                  {roleLabel(user.role)}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto flex max-w-2xl gap-1 px-4 pb-2">
          <button
            onClick={() => setTab('game')}
            className={`font-ui flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              tab === 'game' ? 'bg-emerald-800 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Текущая игра
          </button>
          <button
            onClick={() => setTab('archive')}
            className={`font-ui flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              tab === 'archive' ? 'bg-emerald-800 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Архив игр
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        {tab === 'archive' && <GamesArchive user={user} onError={showError} />}

        {tab === 'game' && (
          <>
            {game && (
              <section className="card p-5">
                <p className="font-ui mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-emerald-800">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Тема игры №{game.number}
                </p>
                <h2 className="text-xl font-semibold leading-tight text-stone-900">{game.theme}</h2>
                <div className="font-ui mt-3 space-y-1.5 text-sm text-stone-600">
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-stone-400" />
                    Приём стихов до: {formatMsk(game.submission_deadline)} МСК
                    {phase === 'submission' && (
                      <span className="ml-1 font-medium text-emerald-800">
                        · осталось <Countdown targetIso={game.submission_deadline} onExpire={refresh} />
                      </span>
                    )}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-stone-400" />
                    Голосование до: {formatMsk(game.voting_deadline)} МСК
                    {phase === 'voting' && (
                      <span className="ml-1 font-medium text-emerald-800">
                        · осталось <Countdown targetIso={game.voting_deadline} onExpire={refresh} />
                      </span>
                    )}
                  </p>
                </div>
              </section>
            )}

            {phase === 'no_game' && <EmptyState text="Администратор ещё не создал игру. Загляните позже!" />}

            {phase === 'submission' && (
              <SubmitPoemForm
                key={editingPoem ? editingPoem.id : 'new'}
                vkId={user.vk_id}
                myCount={myCount}
                allowDisableReviews={game?.allow_disable_reviews ?? false}
                onSubmitted={() => {
                  setEditingPoem(null);
                  refresh();
                }}
                onError={showError}
                editing={
                  editingPoem
                    ? {
                        poemId: editingPoem.id,
                        title: editingPoem.title,
                        body: editingPoem.body,
                        reviewsDisabled: editingPoem.reviews_disabled,
                      }
                    : null
                }
                onCancelEdit={() => setEditingPoem(null)}
              />
            )}

            {phase === 'results' && <WinnersBlock poems={poems} />}

            {phase !== 'no_game' && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-ui text-sm font-semibold uppercase tracking-wide text-stone-500">
                    {phase === 'submission' && 'Лента стихов'}
                    {phase === 'voting' && 'Голосование'}
                    {phase === 'results' && 'Стихи игры'}
                  </h2>
                  <button
                    onClick={refresh}
                    disabled={refreshing}
                    className="font-ui inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-stone-100 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                    Обновить ленту
                  </button>
                </div>
                {poems.length === 0 ? (
                  <EmptyState
                    text={
                      phase === 'submission'
                        ? 'Пока никто не отправил стихотворение. Будьте первым!'
                        : 'Стихов пока нет.'
                    }
                  />
                ) : (
                  poems.map((poem) => (
                    <PoemCard
                      key={poem.id}
                      poem={poem}
                      game={game!}
                      user={user}
                      onChanged={refresh}
                      onError={showError}
                      onEdit={startEdit}
                    />
                  ))
                )}
              </section>
            )}

            {admin && phase !== 'no_game' && (
              <AdminTools
                user={user}
                game={game}
                phase={phase}
                poems={poems}
                onError={showError}
                onSuccess={(m) => showToast('success', m)}
              />
            )}

            {admin && (
              <AdminPanel
                user={user}
                nextGameNumber={game ? game.number + 1 : 1}
                pendingCount={pendingCount}
                onChanged={refresh}
                onError={showError}
                onSuccess={(m) => showToast('success', m)}
              />
            )}
          </>
        )}
      </main>

      {toast && <Toast kind={toast.kind} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function XCircleIcon() {
  return (
    <svg className="h-7 w-7 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="12" r="10" />
      <path d="M15 9l-6 6M9 9l6 6" strokeLinecap="round" />
    </svg>
  );
}

export default App;
