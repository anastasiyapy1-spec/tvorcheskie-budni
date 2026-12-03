import { ChevronDown, ChevronUp, Heart, MessageSquareOff, PenLine, Send, Shield, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { addReview, deletePoem, deleteReview, toggleLike } from '@/lib/api';
import { formatMsk, phaseOfGame } from '@/lib/phase';
import type { CurrentUser, Game, Poem } from '@/lib/types';
import { isAdmin, plural } from '@/lib/types';

interface Props {
  poem: Poem;
  game: Game;
  user: CurrentUser;
  onChanged: () => void;
  onError: (message: string) => void;
  onEdit: (poem: Poem) => void;
  reviewsExpanded?: boolean;
  readOnly?: boolean;
}

export function PoemCard({ poem, game, user, onChanged, onError, onEdit, reviewsExpanded, readOnly = false }: Props) {
  const phase = readOnly ? 'results' : phaseOfGame(game, Date.now());
  const [liking, setLiking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reviewBody, setReviewBody] = useState('');
  const [sendingReview, setSendingReview] = useState(false);
  const [reviewsOpen, setReviewsOpen] = useState(reviewsExpanded ?? false);

  const admin = isAdmin(user);
  const canVote = !readOnly && phase === 'voting';
  const canModerate = !readOnly && admin && phase !== 'results';
  const reviewsAllowed = !poem.reviews_disabled;
  const reviewsVisible = reviewsAllowed && poem.reviews.length > 0;
  const showReviewForm = canVote && reviewsAllowed;

  const handleLike = async () => {
    if (!canVote || liking) return;
    setLiking(true);
    try {
      await toggleLike(user.vk_id, poem.id);
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setLiking(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Удалить это стихотворение?')) return;
    setDeleting(true);
    try {
      await deletePoem(user.vk_id, poem.id);
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setDeleting(false);
    }
  };

  const handleReview = async () => {
    if (!showReviewForm || !reviewBody.trim() || sendingReview) return;
    setSendingReview(true);
    try {
      await addReview(user.vk_id, poem.id, reviewBody.trim());
      setReviewBody('');
      setReviewsOpen(true);
      onChanged();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setSendingReview(false);
    }
  };

  return (
    <article className="card animate-fade-up overflow-hidden">
      <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3">
        <span className="font-ui text-sm font-semibold text-emerald-900">№{poem.number}</span>
        <div className="flex items-center gap-2">
          {phase === 'results' && poem.likes_count > 0 && (
            <span className="font-ui rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              {poem.likes_count} {plural(poem.likes_count, 'лайк', 'лайка', 'лайков')}
            </span>
          )}
          {poem.is_mine && !readOnly && (
            <span className="font-ui rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
              Ваш стих
            </span>
          )}
        </div>
      </div>

      <div className="px-5 py-4">
        {poem.title && (
          <h3 className="mb-2 text-lg font-semibold leading-tight text-stone-900">{poem.title}</h3>
        )}
        <p className="poem-text text-[15px] text-stone-800">{poem.body}</p>
      </div>

      {phase === 'results' && poem.author && (
        <div className="mx-5 mb-4 flex items-center gap-3 rounded-xl bg-stone-50 px-4 py-3">
          {poem.author.photo_url ? (
            <img src={poem.author.photo_url} alt="" className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-800 font-ui text-sm font-semibold text-white">
              {poem.author.first_name.charAt(0) || '?'}
            </div>
          )}
          <div className="min-w-0">
            <a
              href={`https://vk.com/id${poem.author.vk_id}`}
              target="_blank"
              rel="noreferrer"
              className="font-ui block truncate text-sm font-medium text-emerald-900 underline-offset-2 hover:underline"
            >
              {[poem.author.first_name, poem.author.last_name].filter(Boolean).join(' ') || `id${poem.author.vk_id}`}
            </a>
            <span className="font-ui text-xs text-stone-500">Автор стихотворения</span>
          </div>
        </div>
      )}

      {(canVote || phase === 'results' || readOnly) && (
        <div className={`border-t border-stone-100 px-5 py-3 ${readOnly || phase === 'results' ? '' : ''}`}>
          <button
            onClick={handleLike}
            disabled={!canVote || liking}
            className={`font-ui inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              poem.liked_by_me
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : canVote
                  ? 'border border-stone-300 bg-white text-stone-700 hover:border-rose-300 hover:text-rose-600'
                  : 'cursor-default border border-stone-200 bg-stone-50 text-stone-600'
            }`}
          >
            <Heart className={`h-4 w-4 ${poem.liked_by_me ? 'fill-current' : ''}`} />
            {poem.likes_count}
          </button>

          {poem.liked_by.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {poem.liked_by.map((liker) => (
                <a
                  key={liker.vk_id}
                  href={`https://vk.com/id${liker.vk_id}`}
                  target="_blank"
                  rel="noreferrer"
                  title={[liker.first_name, liker.last_name].filter(Boolean).join(' ')}
                  className="flex items-center gap-1.5 rounded-full bg-stone-100 py-0.5 pl-0.5 pr-2.5 transition hover:bg-stone-200"
                >
                  {liker.photo_url ? (
                    <img src={liker.photo_url} alt="" className="h-5 w-5 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-800 font-ui text-[10px] text-white">
                      {liker.first_name.charAt(0) || '?'}
                    </div>
                  )}
                  <span className="font-ui text-xs text-stone-700">
                    {[liker.first_name, liker.last_name].filter(Boolean).join(' ')}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {showReviewForm && (
        <div className="border-t border-stone-100 px-5 py-3">
          <div className="flex gap-2">
            <input
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Анонимная рецензия…"
              maxLength={1000}
              className="input flex-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleReview();
              }}
            />
            <button
              onClick={handleReview}
              disabled={!reviewBody.trim() || sendingReview}
              className="btn-primary shrink-0 px-3"
              aria-label="Отправить рецензию"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {!reviewsAllowed && (canVote || phase === 'results' || readOnly) && (
        <div className="font-ui flex items-center gap-1.5 border-t border-stone-100 px-5 py-2.5 text-xs text-stone-400">
          <MessageSquareOff className="h-3.5 w-3.5" />
          Автор запретил рецензии к этому стиху
        </div>
      )}

      {(reviewsVisible || showReviewForm) && (
        <div className="border-t border-stone-100">
          {reviewsVisible && (
            <button
              onClick={() => setReviewsOpen(!reviewsOpen)}
              className="font-ui flex w-full items-center justify-between px-5 py-2.5 text-sm text-stone-600 transition hover:bg-stone-50"
            >
              <span className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-stone-400" />
                Рецензии ({poem.reviews.length})
              </span>
              {reviewsOpen ? (
                <ChevronUp className="h-4 w-4 text-stone-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-stone-400" />
              )}
            </button>
          )}
          {reviewsOpen && reviewsVisible && (
            <div className="space-y-2 bg-stone-50/60 px-5 pb-3">
              {poem.reviews.map((review) => (
                <div key={review.id} className="rounded-xl bg-white px-3.5 py-2.5">
                  <p className="text-sm leading-relaxed text-stone-700">{review.body}</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="font-ui flex items-center gap-1 text-xs text-stone-400">
                      <Shield className="h-3 w-3" />
                      Анонимно · {formatMsk(review.created_at)}
                    </span>
                    {canModerate && (
                      <button
                        onClick={async () => {
                          try {
                            await deleteReview(user.vk_id, review.id);
                            onChanged();
                          } catch (err) {
                            onError(err instanceof Error ? err.message : 'Ошибка');
                          }
                        }}
                        className="font-ui text-xs text-red-600 hover:underline"
                      >
                        Удалить
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!readOnly && (canModerate || poem.is_mine) && phase !== 'results' && (
        <div className="flex items-center justify-end gap-2 border-t border-stone-100 px-5 py-2.5">
          {poem.is_mine && phase === 'submission' && (
            <button onClick={() => onEdit(poem)} className="btn-secondary px-3 py-1.5 text-xs">
              <PenLine className="h-3.5 w-3.5" />
              Редактировать
            </button>
          )}
          {(canModerate || (poem.is_mine && phase === 'submission')) && (
            <button onClick={handleDelete} disabled={deleting} className="btn-danger px-3 py-1.5 text-xs">
              <Trash2 className="h-3.5 w-3.5" />
              {canModerate && !poem.is_mine ? 'Удалить (модерация)' : 'Удалить'}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
