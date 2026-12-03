import { ChevronDown, ChevronUp, Loader2, Plus, UserCheck, UserMinus, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { approveByVkId, approveUser, blockUser, createGame, listUsers, rejectUser, setRole } from '@/lib/api';
import type { AdminUserRow, CurrentUser } from '@/lib/types';
import { roleLabel, statusLabel } from '@/lib/types';

interface Props {
  user: CurrentUser;
  nextGameNumber: number;
  pendingCount: number;
  onChanged: () => void;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

export function AdminPanel({ user, nextGameNumber, pendingCount, onChanged, onError, onSuccess }: Props) {
  const [gameNumber, setGameNumber] = useState(String(nextGameNumber));
  const [theme, setTheme] = useState('');
  const [allowDisableReviews, setAllowDisableReviews] = useState(false);
  const [creating, setCreating] = useState(false);
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [usersOpen, setUsersOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [preApproveRef, setPreApproveRef] = useState('');
  const isSuper = user.role === 'super_admin';

  useEffect(() => {
    setGameNumber(String(nextGameNumber));
  }, [nextGameNumber]);

  const reloadUsers = async () => {
    try {
      const data = await listUsers(user.vk_id);
      setUsers(data);
      onChanged();
      return data;
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
      return null;
    }
  };

  const handleCreate = async () => {
    if (creating) return;
    setCreating(true);
    try {
      await createGame(user.vk_id, Number(gameNumber), theme.trim(), allowDisableReviews);
      setTheme('');
      onSuccess('Игра создана');
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setCreating(false);
    }
  };

  const handleLoadUsers = async () => {
    if (usersOpen) {
      setUsersOpen(false);
      return;
    }
    const data = await reloadUsers();
    if (data) setUsersOpen(true);
  };

  const withBusy = async (vkId: string, action: () => Promise<unknown>, successMessage: string) => {
    setBusyId(vkId);
    try {
      await action();
      onSuccess(successMessage);
      await reloadUsers();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setBusyId(null);
    }
  };

  const handlePreApprove = async () => {
    try {
      await approveByVkId(user.vk_id, preApproveRef.trim());
      setPreApproveRef('');
      onSuccess('Пользователь одобрен');
      await reloadUsers();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const pending = (users ?? []).filter((u) => u.status === 'pending');
  const others = (users ?? []).filter((u) => u.status !== 'pending');

  return (
    <div className="card border-amber-200 p-5">
      <h2 className="font-ui mb-4 flex items-center gap-2 text-base font-semibold text-stone-900">
        <Plus className="h-4 w-4 text-amber-700" />
        Управление
      </h2>

      <div className="space-y-3">
        <div className="grid grid-cols-[100px_1fr] gap-2">
          <input
            value={gameNumber}
            onChange={(e) => setGameNumber(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            placeholder="№"
            className="input"
            aria-label="Номер игры"
          />
          <input
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="Тема игры"
            maxLength={200}
            className="input"
          />
        </div>
        <label className="font-ui flex cursor-pointer items-center gap-2.5 rounded-xl bg-stone-50 px-3.5 py-2.5 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={allowDisableReviews}
            onChange={(e) => setAllowDisableReviews(e.target.checked)}
            className="h-4 w-4 accent-emerald-800"
          />
          Разрешить авторам отключать рецензии на свои стихи в этой игре
        </label>
        <button
          onClick={handleCreate}
          disabled={!theme.trim() || !gameNumber || creating}
          className="btn-primary w-full"
        >
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          Создать игру
        </button>
      </div>

      <div className="mt-4 border-t border-stone-100 pt-4">
        <button onClick={handleLoadUsers} className="font-ui flex w-full items-center justify-between rounded-xl px-1 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50">
          <span className="flex items-center gap-2">
            <Users className="h-4 w-4 text-stone-500" />
            Заявки и участники{pendingCount > 0 ? ` (${pendingCount})` : ''}
          </span>
          {usersOpen ? <ChevronUp className="h-4 w-4 text-stone-400" /> : <ChevronDown className="h-4 w-4 text-stone-400" />}
        </button>

        {usersOpen && (
          <div className="mt-3 space-y-4">
            <div className="flex gap-2">
              <input
                value={preApproveRef}
                onChange={(e) => setPreApproveRef(e.target.value)}
                placeholder="Одобрить по VK ID заранее…"
                className="input flex-1"
              />
              <button
                onClick={handlePreApprove}
                disabled={!preApproveRef.trim()}
                className="btn-primary shrink-0 px-3"
                aria-label="Одобрить"
              >
                <UserCheck className="h-4 w-4" />
              </button>
            </div>

            {pending.length > 0 && (
              <div className="space-y-2">
                <p className="font-ui text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Заявки на вход ({pending.length})
                </p>
                {pending.map((u) => (
                  <div key={u.vk_id} className="rounded-xl bg-amber-50 px-3 py-2.5">
                    <a
                      href={`https://vk.com/id${u.vk_id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5"
                    >
                      {u.photo_url ? (
                        <img src={u.photo_url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-300 font-ui text-sm font-semibold text-stone-600">
                          {(u.first_name || u.vk_id).charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-ui text-sm font-medium text-stone-900 underline-offset-2 hover:underline">
                          {[u.first_name, u.last_name].filter(Boolean).join(' ') || `id${u.vk_id}`}
                        </p>
                        <span className="font-ui text-xs text-stone-500">ID {u.vk_id}</span>
                      </div>
                    </a>
                    <div className="mt-2.5 flex gap-1.5">
                      <button
                        onClick={() => withBusy(u.vk_id, () => approveUser(user.vk_id, u.vk_id), 'Заявка одобрена')}
                        disabled={busyId === u.vk_id}
                        className="font-ui flex-1 rounded-lg bg-emerald-100 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-200"
                      >
                        {busyId === u.vk_id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Одобрить'}
                      </button>
                      <button
                        onClick={() => withBusy(u.vk_id, () => rejectUser(user.vk_id, u.vk_id), 'Заявка отклонена')}
                        disabled={busyId === u.vk_id}
                        className="font-ui flex items-center justify-center gap-1 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-200"
                      >
                        <X className="h-3.5 w-3.5" />
                        Отклонить
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              {others.map((u) => (
                <div key={u.vk_id} className="rounded-xl bg-stone-50 px-3 py-2.5">
                  <a
                    href={`https://vk.com/id${u.vk_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2.5"
                  >
                    {u.photo_url ? (
                      <img src={u.photo_url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-300 font-ui text-sm font-semibold text-stone-600">
                        {(u.first_name || u.vk_id).charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-ui text-sm font-medium text-stone-900 underline-offset-2 hover:underline">
                        {[u.first_name, u.last_name].filter(Boolean).join(' ') || `id${u.vk_id}`}
                      </p>
                      <p className="font-ui text-xs text-stone-500">
                        {roleLabel(u.role)} · {statusLabel(u.status)} · ID {u.vk_id}
                      </p>
                    </div>
                  </a>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {isSuper && u.role !== 'super_admin' && u.vk_id !== user.vk_id && (
                      <button
                        onClick={() =>
                          withBusy(
                            u.vk_id,
                            () => setRole(user.vk_id, u.vk_id, u.role === 'admin' ? 'user' : 'admin'),
                            'Роль обновлена'
                          )
                        }
                        className="font-ui rounded-lg bg-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-300"
                      >
                        {u.role === 'admin' ? 'Снять админа' : 'Сделать админом'}
                      </button>
                    )}
                    {isSuper && u.role === 'admin' && (
                      <button
                        onClick={() =>
                          withBusy(u.vk_id, () => setRole(user.vk_id, u.vk_id, 'super_admin'), 'Назначен Главным админом')
                        }
                        className="font-ui rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-200"
                      >
                        Главный админ
                      </button>
                    )}
                    {u.role !== 'super_admin' && u.vk_id !== user.vk_id && u.status === 'approved' && (
                      <button
                        onClick={() => withBusy(u.vk_id, () => blockUser(user.vk_id, u.vk_id), 'Заблокирован')}
                        disabled={busyId === u.vk_id}
                        className="font-ui flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-200"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Заблокировать
                      </button>
                    )}
                    {u.status === 'rejected' && u.role !== 'super_admin' && (
                      <button
                        onClick={() => withBusy(u.vk_id, () => approveUser(user.vk_id, u.vk_id), 'Одобрен')}
                        disabled={busyId === u.vk_id}
                        className="font-ui rounded-lg bg-emerald-100 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-200"
                      >
                        Вернуть
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
