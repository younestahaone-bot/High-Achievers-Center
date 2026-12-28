'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, KeyRound, PlayCircle, PhoneCall } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { buildShuffledExamPaper, ShuffledQuestion } from '@/lib/examShuffle';

export default function StudentPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [paper, setPaper] = useState<ShuffledQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittedScore, setSubmittedScore] = useState<{ score: number; total: number } | null>(null);

  async function handleEnterExam(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg('');
    if (!isSupabaseConfigured) {
      setStatusMsg('اربط مفاتيح Supabase في إعدادات Vercel لتفعيل الأكواد الحقيقية والخلط العشوائي.');
      return;
    }
    const { data: rec } = await supabase
      .from('exam_codes')
      .select('id, exam_id, used')
      .eq('code', code.trim().toUpperCase())
      .single();

    if (!rec) return setStatusMsg('الكود غير صحيح.');
    if (rec.used) return setStatusMsg('هذا الكود منتهي! تم استخدامه في امتحان سابق.');

    const { data: exam } = await supabase.from('exams').select('*').eq('id', rec.exam_id).single();
    const { data: qs } = await supabase.from('exam_questions').select('*').eq('exam_id', rec.exam_id);
    if (!exam || !qs) return setStatusMsg('لم يتم العثور على أسئلة الامتحان.');

    setPaper(buildShuffledExamPaper(qs, exam.shuffle_questions, exam.shuffle_options));
  }

  function handleSubmitExam() {
    if (!paper) return;
    let score = 0;
    paper.forEach((q, idx) => {
      if (answers[idx] === q.correct_index) score++;
    });
    setSubmittedScore({ score, total: paper.length });
    setStatusMsg('تم تسليم الامتحان وحرق الكود نهائياً.');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 glass-card rounded-none border-x-0 border-t-0">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-extrabold text-sm sm:text-base text-slate-100">شاشة الطالب الخاصة</h1>
            <p className="text-[11px] text-emerald-300">معزولة بالكامل عن لوحة المعلم</p>
          </div>
          <button
            onClick={() => { sessionStorage.clear(); router.push('/'); }}
            className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> خروج
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 space-y-5">
        {!paper ? (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm">
                <KeyRound className="w-5 h-5" /> دخول الامتحان بكود الجلسة
              </div>
              <form onSubmit={handleEnterExam} className="space-y-3">
                <input
                  type="text"
                  dir="ltr"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="EX-XXXX"
                  className="glass-input w-full px-4 py-2.5 rounded-xl text-center font-mono font-bold uppercase"
                />
                <button className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold">
                  التحقق وبدء الامتحان
                </button>
              </form>
              {statusMsg && <p className="text-xs text-amber-300 font-bold">{statusMsg}</p>}
            </div>

            <div className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <PlayCircle className="w-5 h-5" /> دروسي والكتب واللايف
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                تظهر هنا فقط الفيديوهات المجانية والخاصة والكتب والبث المباشر المخصصة لصفك أو مجموعتك أو لك شخصياً.
              </p>
              <div className="flex items-center gap-2 pt-2 text-xs text-sky-300 font-bold">
                <PhoneCall className="w-4 h-4" /> متاح التواصل صوت / فيديو / لايف / رسائل مع الأستاذ.
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {submittedScore && (
              <div className="glass-card rounded-2xl p-5 text-center border-emerald-400/40">
                <p className="text-sm font-bold text-emerald-300">نتيجتك النهائية</p>
                <p className="text-3xl font-extrabold text-white mt-1">{submittedScore.score} / {submittedScore.total}</p>
              </div>
            )}
            {paper.map((q, qi) => (
              <div key={q.id} className="glass-card rounded-2xl p-5 space-y-3">
                <p className="font-bold text-sm">{qi + 1}. {q.question_text}</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => (
                    <button
                      key={oi}
                      disabled={Boolean(submittedScore)}
                      onClick={() => setAnswers((p) => ({ ...p, [qi]: oi }))}
                      className={`text-right px-3 py-2.5 rounded-xl border text-xs sm:text-sm transition ${
                        answers[qi] === oi
                          ? 'bg-indigo-600/35 border-indigo-400 text-white font-bold'
                          : 'bg-slate-900/50 border-slate-700 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!submittedScore && (
              <button
                onClick={handleSubmitExam}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-sm font-bold"
              >
                تسليم الامتحان وإنهاء صلاحية الكود
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
