import { useEffect, useState } from 'react';
import type { QuizQuestion } from '@/lib/supabase';
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-react';

type Props = {
  questions: QuizQuestion[];
  onPassed: () => void;
};

export function Quiz({ questions, onPassed }: Props) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
  }, [questions]);

  const answeredAll = questions.every((_, i) => answers[i] !== undefined);
  const score = questions.reduce((sum, q, i) => (answers[i] === q.answer ? sum + 1 : sum), 0);
  const passed = score === questions.length;

  return (
    <div className="space-y-6">
      {questions.map((q, qi) => (
        <div key={qi} className="card p-5">
          <p className="font-semibold">
            {qi + 1}. {q.question}
          </p>
          <div className="mt-3 space-y-2">
            {q.options.map((opt, oi) => {
              const selected = answers[qi] === oi;
              const isCorrect = q.answer === oi;
              let style = 'border-slate-200 hover:border-teal-400 dark:border-slate-700';
              if (!submitted && selected) style = 'border-teal-500 bg-teal-50 dark:bg-teal-950/40';
              if (submitted && isCorrect) style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40';
              if (submitted && selected && !isCorrect) style = 'border-rose-400 bg-rose-50 dark:bg-rose-950/40';
              return (
                <button
                  key={oi}
                  disabled={submitted}
                  onClick={() => setAnswers({ ...answers, [qi]: oi })}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-left text-sm transition ${style}`}
                >
                  <span>{opt}</span>
                  {submitted && isCorrect && <CheckCircle2 size={17} className="shrink-0 text-emerald-500" />}
                  {submitted && selected && !isCorrect && <XCircle size={17} className="shrink-0 text-rose-400" />}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {submitted ? (
        <div className={`card p-5 text-center ${passed ? 'border-emerald-300 dark:border-emerald-700' : 'border-amber-300 dark:border-amber-700'}`}>
          <p className="text-lg font-extrabold">
            {passed ? 'Perfect score!' : `You scored ${score} of ${questions.length}`}
          </p>
          {!passed && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Review the material and try again — you need every question right to pass.</p>}
          <button
            className="btn-secondary mt-4"
            onClick={() => { setAnswers({}); setSubmitted(false); }}
          >
            <RotateCcw size={15} />
            Retake quiz
          </button>
        </div>
      ) : (
        <button
          className="btn-primary w-full sm:w-auto"
          disabled={!answeredAll}
          onClick={() => {
            setSubmitted(true);
            if (questions.every((q, i) => answers[i] === q.answer)) onPassed();
          }}
        >
          Submit answers
        </button>
      )}
    </div>
  );
}
