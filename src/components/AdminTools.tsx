import { BookCopy, ChevronDown, ChevronUp, ClipboardCheck, Heart, Loader2, PenLine } from 'lucide-react';
import { useState } from 'react';
import { adminAddPoem, adminAddReviewAs, adminToggleLikeAs } from '@/lib/api';
import { computeWinners } from '@/lib/phase';
import type { CurrentUser, Game, Phase, Poem } from '@/lib/types';
import { plural } from '@/lib/types';

interface Props {
  user: CurrentUser;
  game: Game | null;
  phase: Phase;
  poems: Poem[];
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}

export function AdminTools({ user, game, phase, poems, onError, onSuccess }: Props) {
  const [authorRef, setAuthorRef] = useState('');
  const [addTitle, setAddTitle] = useState('');
  const [addBody, setAddBody] = useState('');
  const [addingPoem, setAddingPoem] = useState(false);

  const [readerRef, setReaderRef] = useState('');
  const [poemNumber, setPoemNumber] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [readerBusy, setReaderBusy] = useState<'like' | 'review' | null>(null);

  const [copying, setCopying] = useState(false);
  const [addPoemOpen, setAddPoemOpen] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [textsOpen, setTextsOpen] = useState(false);

  const handleAddPoem = async () => {
    if (addingPoem) return;
    setAddingPoem(true);
    try {
      await adminAddPoem(user.vk_id, authorRef.trim(), addTitle.trim(), addBody.trim());
      setAuthorRef('');
      setAddTitle('');
      setAddBody('');
      onSuccess('Стих добавлен в ленту');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setAddingPoem(false);
    }
  };

  const handleLikeAs = async () => {
    if (readerBusy) return;
    setReaderBusy('like');
    try {
      const res = await adminToggleLikeAs(user.vk_id, readerRef.trim(), Number(poemNumber));
      onSuccess(res.liked ? 'Лайк отмечен' : 'Лайк снят (повторное нажатие)');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setReaderBusy(null);
    }
  };

  const handleReviewAs = async () => {
    if (readerBusy) return;
    setReaderBusy('review');
    try {
      await adminAddReviewAs(user.vk_id, readerRef.trim(), Number(poemNumber), reviewBody.trim());
      setReviewBody('');
      onSuccess('Рецензия добавлена');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setReaderBusy(null);
    }
  };

  const buildAnthology = (): string => {
    if (!game) return '';
    const parts: string[] = [`Творческие будни — Игра №${game.number}`, `Тема: ${game.theme}`, ''];
    for (const p of poems) {
      parts.push(p.title ? `№${p.number}. ${p.title}` : `№${p.number}`);
      parts.push(p.body);
      parts.push('');
    }
    return parts.join('\n').trim();
  };

  const buildResults = (): string => {
    if (!game) return '';
    const winners = computeWinners(poems);
    const parts: string[] = [
      `Творческие будни — Игра №${game.number} — итоги`,
      `Тема: ${game.theme}`,
      '',
    ];
    if (winners.length > 0) {
      parts.push('Победители:');
      for (const w of winners) {
        for (const p of w.poems) {
          const author = p.author
            ? [p.author.first_name, p.author.last_name].filter(Boolean).join(' ')
            : '';
          parts.push(`${w.place} место — ${author} (${w.likes} ${plural(w.likes, 'лайк', 'лайка', 'лайков')})`);
        }
      }
      parts.push('');
    }
    parts.push('Все стихи:');
    for (const p of poems) {
      const author = p.author
        ? [p.author.first_name, p.author.last_name].filter(Boolean).join(' ')
        : '';
      parts.push(p.title ? `№${p.number}. ${p.title} — ${author}` : `№${p.number} — ${author}`);
      parts.push(`${p.likes_count} ${plural(p.likes_count, 'лайк', 'лайка', 'лайков')}`);
      parts.push('');
    }
    return parts.join('\n').trim();
  };

  const copyToClipboard = async (text: string, successMessage: string) => {
    setCopying(true);
    try {
      await navigator.clipboard.writeText(text);
      onSuccess(successMessage);
    } catch {
      onError('Не удалось скопировать в буфер обмена');
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="card border-sky-200 p-5">
      <h2 className="font-ui mb-4 flex items-center gap-2 text-base font-semibold text-stone-900">
        <PenLine className="h-4 w-4 text-sky-700" />
        Инструменты админа
      </h2>

      <div className="space-y-1">
        <button
          onClick={() => setAddPoemOpen(!addPoemOpen)}
          className="font-ui flex w-full items-center justify-between rounded-xl px-1 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
        >
          <span>Добавить стих от участника</span>
          {addPoemOpen ? <ChevronUp className="h-4 w-4 text-stone-400" /> : <ChevronDown className="h-4 w-4 text-stone-400" />}
        </button>
        {addPoemOpen && (
          <div className="space-y-2 pb-3 pt-1">
            <input
              value={authorRef}
              onChange={(e) => setAuthorRef(e.target.value)}
              placeholder="VK ID автора или ссылка vk.com/id…"
              className="input"
            />
            <input
              value={addTitle}
              onChange={(e) => setAddTitle(e.target.value)}
              placeholder="Название (необязательно)"
              maxLength={200}
              className="input"
            />
            <textarea
              value={addBody}
              onChange={(e) => setAddBody(e.target.value)}
              placeholder="Текст стихотворения…"
              rows={4}
              maxLength={5000}
              className="input resize-y"
            />
            <button
              onClick={handleAddPoem}
              disabled={!authorRef.trim() || !addBody.trim() || addingPoem || phase !== 'submission'}
              className="btn-secondary w-full"
              title={phase !== 'submission' ? 'Только на этапе приёма стихов' : undefined}
            >
              {addingPoem ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenLine className="h-4 w-4" />}
              Добавить стих (инкогнито)
            </button>
          </div>
        )}

        <div className="border-t border-stone-100" />
        <button
          onClick={() => setReaderOpen(!readerOpen)}
          className="font-ui flex w-full items-center justify-between rounded-xl px-1 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
        >
          <span>Голос или рецензия от читателя</span>
          {readerOpen ? <ChevronUp className="h-4 w-4 text-stone-400" /> : <ChevronDown className="h-4 w-4 text-stone-400" />}
        </button>
        {readerOpen && (
          <div className="space-y-2 pb-3 pt-1">
            <div className="grid grid-cols-[110px_1fr] gap-2">
              <input
                value={poemNumber}
                onChange={(e) => setPoemNumber(e.target.value.replace(/\D/g, ''))}
                inputMode="numeric"
                placeholder="№ стиха"
                className="input"
              />
              <input
                value={readerRef}
                onChange={(e) => setReaderRef(e.target.value)}
                placeholder="Имя или VK ID читателя"
                className="input"
              />
            </div>
            <textarea
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Текст анонимной рецензии (необязательно)…"
              rows={2}
              maxLength={1000}
              className="input resize-y"
            />
            <div className="flex gap-2">
              <button
                onClick={handleLikeAs}
                disabled={!poemNumber || !readerRef.trim() || readerBusy !== null || phase !== 'voting'}
                className="btn-secondary flex-1"
                title={phase !== 'voting' ? 'Только во время голосования' : undefined}
              >
                {readerBusy === 'like' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}
                Лайк
              </button>
              <button
                onClick={handleReviewAs}
                disabled={!poemNumber || !reviewBody.trim() || readerBusy !== null || phase !== 'voting'}
                className="btn-secondary flex-1"
                title={phase !== 'voting' ? 'Только во время голосования' : undefined}
              >
                {readerBusy === 'review' ? <Loader2 className="h-4 w-4 animate-spin" /> : <PenLine className="h-4 w-4" />}
                Рецензия
              </button>
            </div>
          </div>
        )}

        <div className="border-t border-stone-100" />
        <button
          onClick={() => setTextsOpen(!textsOpen)}
          className="font-ui flex w-full items-center justify-between rounded-xl px-1 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50"
        >
          <span>Тексты для чата ВК</span>
          {textsOpen ? <ChevronUp className="h-4 w-4 text-stone-400" /> : <ChevronDown className="h-4 w-4 text-stone-400" />}
        </button>
        {textsOpen && (
          <div className="space-y-2 pb-3 pt-1">
            <button
              onClick={() => copyToClipboard(buildAnthology(), 'Сборник скопирован')}
              disabled={!game || poems.length === 0 || copying}
              className="btn-secondary w-full"
            >
              <BookCopy className="h-4 w-4" />
              Скопировать сборник стихов
            </button>
            <button
              onClick={() => copyToClipboard(buildResults(), 'Итоги скопированы')}
              disabled={!game || phase !== 'results' || poems.length === 0 || copying}
              className="btn-secondary w-full"
              title={phase !== 'results' ? 'Доступно после завершения голосования' : undefined}
            >
              <ClipboardCheck className="h-4 w-4" />
              Скопировать итоги
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
