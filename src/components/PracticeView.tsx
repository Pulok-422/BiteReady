import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  MapPin,
  XCircle,
} from 'lucide-react';
import type { ReviewedContentPack } from '../domain/types';

interface PracticeViewProps {
  contentPack: ReviewedContentPack;
  onBackHome: () => void;
  onOpenActionCard: () => void;
  onOpenCareFinder: () => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  contentPack,
  onBackHome,
  onOpenActionCard,
  onOpenCareFinder,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({});

  return (
    <div className="space-y-6" data-testid="practice-view">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>হোমে ফিরুন</span>
        </button>

        <span className="text-xs text-slate-600 tabular-nums">
          তথ্যের তারিখ: {contentPack.contentDate}
        </span>
      </div>

      {/* Short Prevention Lesson */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-teal-800 text-sm font-bold">
          <BookOpenCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>সংক্ষিপ্ত প্রতিরোধ পাঠ</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {contentPack.preventionLessonTitleBn}
        </h1>
        <ul className="space-y-2.5 text-sm sm:text-base text-slate-800">
          {contentPack.preventionPointsBn.map((point, idx) => (
            <li
              key={idx}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 leading-relaxed flex items-start gap-2.5"
            >
              <span className="font-bold text-teal-700 shrink-0 tabular-nums">
                {idx + 1}.
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Practice Questions with Reviewed Feedback */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm space-y-6">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            নিজেকে যাচাই করুন (অনুশীলন)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            একটি উত্তর বেছে নিলেই পর্যালোচনা করা ব্যাখ্যা দেখতে পাবেন।
          </p>
        </div>

        <div className="space-y-6">
          {contentPack.practiceQuestions.map((q) => {
            const chosenId = selectedAnswers[q.id];
            const chosenOption = q.options.find((o) => o.id === chosenId);

            return (
              <fieldset
                key={q.id}
                className="space-y-3 border-t border-slate-200 pt-4 first:border-t-0 first:pt-0"
              >
                <legend className="text-base font-bold text-slate-900 leading-snug">
                  {q.promptBn}
                </legend>
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const isSelected = chosenId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [q.id]: opt.id,
                          }))
                        }
                        aria-pressed={isSelected}
                        data-testid={`practice-opt-${opt.id}`}
                        className={`w-full min-h-[48px] text-left px-4 py-3 rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 ${
                          isSelected
                            ? opt.isCorrect
                              ? 'border-teal-700 bg-teal-50 text-teal-950 font-semibold'
                              : 'border-red-700 bg-red-50 text-red-950 font-semibold'
                            : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        <span>{opt.labelBn}</span>
                        {isSelected &&
                          (opt.isCorrect ? (
                            <CheckCircle2
                              className="w-5 h-5 text-teal-700 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <XCircle
                              className="w-5 h-5 text-red-700 shrink-0"
                              aria-hidden="true"
                            />
                          ))}
                      </button>
                    );
                  })}
                </div>

                {chosenOption && (
                  <div
                    role="status"
                    aria-live="polite"
                    data-testid={`practice-feedback-${q.id}`}
                    className={`rounded-xl border p-3.5 text-sm leading-relaxed ${
                      chosenOption.isCorrect
                        ? 'border-teal-300 bg-teal-50 text-teal-950'
                        : 'border-amber-300 bg-amber-50 text-amber-950'
                    }`}
                  >
                    {chosenOption.feedbackBn}
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onOpenActionCard}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>তাৎক্ষণিক করণীয় কার্ড দেখুন</span>
          </button>
          <button
            type="button"
            onClick={onOpenCareFinder}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-xl border border-teal-700 bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold text-sm flex items-center justify-center gap-2"
          >
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>কাছের চিকিৎসাকেন্দ্র দেখুন</span>
          </button>
        </div>
      </section>
    </div>
  );
};
