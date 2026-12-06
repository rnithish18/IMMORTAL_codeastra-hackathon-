import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Lightbulb, MessageSquare, Quote } from 'lucide-react';
import { formatQuestionsWithTone } from '../../engine/questions';
import type { MessageTone, QuestionItem } from '../../engine/types';
import { CopyButton } from './CopyButton';

interface QuestionsPanelProps {
  questions: readonly QuestionItem[];
  askedIds: ReadonlySet<string>;
  tone: MessageTone;
  onChangeTone: (tone: MessageTone) => void;
  onToggleAsked: (id: string) => void;
  onEditQuestion: (id: string, nextText: string) => void;
  onJumpToFinding: (findingId: string) => void;
  onCopied: (msg: string) => void;
  focusedQuestionId?: string | null;
}

const PRIORITY_STYLE: Record<1 | 2 | 3, string> = {
  1: 'border-missing-border bg-missing-bg text-missing-text',
  2: 'border-unclear-border bg-unclear-bg text-unclear-text',
  3: 'border-desk-border bg-desk-muted text-desk-secondary',
};

const VISIBLE_CAP = 8;

export function QuestionsPanel({
  questions,
  askedIds,
  tone,
  onChangeTone,
  onToggleAsked,
  onEditQuestion,
  onJumpToFinding,
  onCopied,
  focusedQuestionId = null,
}: QuestionsPanelProps) {
  const [showAll, setShowAll] = useState(false);
  const cardRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  useEffect(() => {
    if (!focusedQuestionId) return;
    const idx = questions.findIndex((q) => q.id === focusedQuestionId);
    if (idx >= VISIBLE_CAP) {
      setShowAll(true);
    }
    const timer = window.setTimeout(() => {
      const el = cardRefs.current.get(focusedQuestionId);
      if (el) {
        if (typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        el.focus?.();
      }
    }, 50);
    return () => window.clearTimeout(timer);
  }, [focusedQuestionId, questions]);

  const visibleQuestions = showAll ? questions : questions.slice(0, VISIBLE_CAP);
  const hasMore = questions.length > VISIBLE_CAP;
  const unaskedQuestions = questions.filter((q) => !askedIds.has(q.id));
  const messagePreview = formatQuestionsWithTone(
    unaskedQuestions.length > 0 ? unaskedQuestions : questions,
    tone,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-desk-border bg-desk-paper px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-desk-ink">
            Prioritized Client Follow-Up Questions
          </p>
          <p className="text-xs text-desk-secondary tabular-nums">
            {questions.length} question{questions.length === 1 ? '' : 's'} (P1 scope/dates/budget
            first) · {askedIds.size} marked as asked
          </p>
        </div>

        <CopyButton
          text={messagePreview}
          label="Copy as message"
          onCopied={onCopied}
          ariaLabel="Copy as message (formatted client message)"
        />
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-confirmed-border bg-confirmed-bg/40 p-5 text-sm text-confirmed-text">
          All decisions appear settled — no open client questions generated.
        </div>
      ) : (
        <>
          <ul className="space-y-3" aria-label="Client question cards">
            {visibleQuestions.map((q, index) => {
              const isAsked = askedIds.has(q.id);
              const firstFindingId = q.findingIds[0];

              return (
                <li
                  key={q.id}
                  tabIndex={-1}
                  ref={(el) => {
                    if (el) cardRefs.current.set(q.id, el);
                    else cardRefs.current.delete(q.id);
                  }}
                  className={`rounded-xl border p-4 transition-all duration-150 focus:outline-none ${
                    focusedQuestionId === q.id
                      ? 'border-brand ring-2 ring-brand/60 bg-desk-paper'
                      : isAsked
                        ? 'border-desk-border bg-desk-muted/50 opacity-70'
                        : 'border-desk-border bg-desk-paper'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-desk-tertiary tabular-nums">
                        #{index + 1}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold ${PRIORITY_STYLE[q.priority]}`}
                      >
                        P{q.priority}
                      </span>
                      <span className="text-xs font-semibold text-desk-secondary capitalize">
                        {q.topic}
                      </span>
                      {q.suggested && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-unclear-border bg-unclear-bg px-2 py-0.5 text-[11px] font-medium text-unclear-text">
                          <Lightbulb className="h-3 w-3" aria-hidden="true" />
                          Suggested
                        </span>
                      )}
                      {isAsked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-confirmed-bg px-2 py-0.5 text-[11px] font-medium text-confirmed-text">
                          <Check className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                          Asked
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 no-print">
                      <button
                        type="button"
                        aria-pressed={isAsked}
                        onClick={() => onToggleAsked(q.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                          isAsked
                            ? 'border-confirmed-border bg-confirmed-bg text-confirmed-text'
                            : 'border-desk-border bg-desk-surface text-desk-secondary hover:bg-desk-muted hover:text-desk-ink'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        {isAsked ? 'Asked' : 'Mark as asked'}
                      </button>
                      <CopyButton
                        text={q.question}
                        label="Copy"
                        onCopied={onCopied}
                        ariaLabel={`Copy question ${index + 1}`}
                      />
                    </div>
                  </div>

                  {q.quotes.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-desk-tertiary">
                        <Quote className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                        Triggered by:
                      </span>
                      {q.quotes.map((quote) => (
                        <button
                          key={quote}
                          type="button"
                          onClick={() => {
                            if (firstFindingId) onJumpToFinding(firstFindingId);
                          }}
                          className="rounded border border-unclear-border bg-unclear-bg px-2 py-0.5 font-mono text-[11px] font-medium text-unclear-text hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        >
                          &ldquo;{quote}&rdquo;
                        </button>
                      ))}
                    </div>
                  )}

                  <label htmlFor={`question-edit-${q.id}`} className="sr-only">
                    Edit question {index + 1}
                  </label>
                  <textarea
                    id={`question-edit-${q.id}`}
                    rows={2}
                    value={q.question}
                    onChange={(e) => onEditQuestion(q.id, e.target.value)}
                    className={`mt-2.5 w-full rounded-lg border border-desk-border bg-desk-surface px-3 py-2 text-sm text-desk-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 ${
                      isAsked ? 'line-through text-desk-secondary' : ''
                    }`}
                  />
                </li>
              );
            })}
          </ul>

          {hasMore && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="no-print inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-desk-border bg-desk-paper py-2 text-xs font-medium text-desk-secondary hover:bg-desk-muted hover:text-desk-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              {showAll ? (
                <>
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  Show top {VISIBLE_CAP} only
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  Show all ({questions.length} questions)
                </>
              )}
            </button>
          )}

          {/* Sticky chat-bubble preview footer with tone switcher */}
          <div className="no-print sticky bottom-2 z-10 rounded-2xl border border-desk-border bg-desk-surface/95 p-4 desk-shadow backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-desk-ink">
                  <MessageSquare className="h-3.5 w-3.5 text-brand" strokeWidth={1.75} aria-hidden="true" />
                  Message preview
                </span>
                <div
                  role="group"
                  aria-label="Message tone"
                  className="inline-flex rounded-lg border border-desk-border bg-desk-paper p-0.5"
                >
                  {(
                    [
                      { id: 'whatsapp', label: 'WhatsApp' },
                      { id: 'email', label: 'Email' },
                      { id: 'formal', label: 'Formal' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={tone === opt.id}
                      onClick={() => onChangeTone(opt.id)}
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                        tone === opt.id
                          ? 'bg-brand text-[var(--on-brand)]'
                          : 'text-desk-secondary hover:text-desk-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <CopyButton
                text={messagePreview}
                label="Copy as message"
                size="md"
                onCopied={onCopied}
              />
            </div>

            <div
              role="region"
              aria-label="Client message preview"
              tabIndex={0}
              className="mt-2.5 max-h-40 overflow-y-auto rounded-2xl rounded-tl-sm border border-brand/25 bg-brand-soft/60 px-3.5 py-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <pre className="whitespace-pre-wrap font-sans text-xs text-desk-ink leading-relaxed">
                {messagePreview}
              </pre>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
