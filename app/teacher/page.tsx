'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { Layers, LayoutGrid, KeyRound, Radar, SlidersHorizontal, LogOut, Send, RefreshCw } from 'lucide-react';

interface Group { id: string; name: string; grade: string; days: string; time_from: string; time_to: string; session_number: number; }
interface LiveSession { id: string; student_id: string; status: string; answered_count: number; total_questions: number; tab_warnings: number; }

export default function TeacherPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'groups' | 'content' | 'exams' | 'monitor' | 'controls'>('monitor');
  const [groups, setGroups] = useState<Group[]>([]);
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    async function load() {
      const { data: gData } = await supabase.from('groups').select('*').order('created_at');
      if (gData) setGroups(gData);
      const { data: sData } = await supabase.from('exam_sessions').select('*');
      if (sData) setSessions(sData);
    }
    load();

    const channel = supabase
      .channel('teacher-live-monitor')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_sessions' }, () => {
        load();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function handleBulkSend(groupId: string) {
    if (!isSupabaseConfigured) {
      setNotice('اربط مفاتيح Supabase في إعدادات Vercel لتفعيل الإرسال الحقيقي للأكواد.');
      return;
    }
    const { data, error } = await supabase.rpc('bulk_send_group_codes', { p_group_id: groupId });
    if (error) setNotice('حدث خطأ أثناء إرسال الأكواد.');
    else setNotice(`تم إرسال ${data} كود فردي لجميع طلاب المجموعة بنجاح!`);
  }

  async function handleRenewCodes(groupId: string, examId: string) {
    if (!isSupabaseConfigured) {
      setNotice('اربط مفاتيح Supabase لتوليد أكواد جلسة جديدة.');
      return;
    }
    const { data, error } = await supabase.rpc('renew_group_exam_codes', { p_group_id: groupId, p_exam_id: examId });
    if (error) setNotice('تعذر تجديد الأكواد.');
    else setNotice(`تم فتح جلسة جديدة وتوليد ${data} كود صالح لمرة واحدة.`);
  }

  const tabs = [
    { id: 'monitor', label: 'مراقبة الامتحان لايف', icon: Radar },
    { id: 'groups', label: 'المجموعات والمواعيد', icon: Layers },
    { id: 'content', label: 'المحتوى واللايف والكتب', icon: LayoutGrid },
    { id: 'exams', label: 'الأكواد والامتحانات', icon: KeyRound },
    { id: 'controls', label: 'التحكم في شاشة الطالب', icon: SlidersHorizontal },
  ] as const;

  const activeNow = sessions.filter((s) => s.status === 'in_progress').length;
  const submittedCount = sessions.filter((s) => s.status === 'submitted').length;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 glass-card rounded-none border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div>
            <h1 className="font-extrabold text-sm sm:text-base text-slate-100">لوحة المعلم الخاصة</h1>
            <p className="text-[11px] text-slate-400">
              {isSupabaseConfigured ? 'متصل بقاعدة البيانات الحية (Realtime)' : 'وضع المعاينة'}
            </p>
          </div>
          <button
            onClick={() => { sessionStorage.clear(); router.push('/'); }}
            className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> خروج
          </button>
        </div>
        <div className="max-w-7xl mx-auto px-4 py-2 flex gap-1.5 overflow-x-auto border-t border-slate-700/40">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition ${
                  tab === t.id
                    ? 'bg-indigo-600/30 text-indigo-200 border-indigo-400/40'
                    : 'text-slate-300 border-transparent hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-5">
        {notice && (
          <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold">
            {notice}
          </div>
        )}

        {tab === 'monitor' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 live-dot" /> بيمتحن دلوقتي
                </p>
                <p className="text-3xl font-extrabold text-white mt-1">{activeNow}</p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-bold text-indigo-300">سلّم الامتحان</p>
                <p className="text-3xl font-extrabold text-white mt-1">{submittedCount}</p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs font-bold text-slate-300">إجمالي المجموعات</p>
                <p className="text-3xl font-extrabold text-white mt-1">{groups.length}</p>
              </div>
            </div>
            <div className="glass-card rounded-2xl p-5">
              <h2 className="font-extrabold text-base mb-2">تحديث لحظي لجلسات الامتحان</h2>
              <p className="text-xs text-slate-400">
                أي طالب يفتح الامتحان أو يجاوب سؤال أو يغادر الشاشة يتحدث رقمه هنا تلقائياً بدون إعادة تحميل الصفحة.
              </p>
            </div>
          </div>
        )}

        {tab === 'groups' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.length === 0 ? (
              <div className="glass-card rounded-2xl p-6 text-xs text-slate-400 sm:col-span-2 lg:col-span-3">
                أضف مجموعاتك في Supabase لتظهر هنا مع أزرار الإرسال الجماعي وتجديد الأكواد.
              </div>
            ) : groups.map((g) => (
              <div key={g.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200">{g.grade}</span>
                  <h3 className="font-bold text-base mt-2">{g.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">{g.days} • من {g.time_from} إلى {g.time_to}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleBulkSend(g.id)}
                    className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold flex items-center justify-center gap-1"
                  >
                    <Send className="w-3.5 h-3.5" /> إرسال الأكواد
                  </button>
                  <button
                    onClick={() => handleRenewCodes(g.id, '')}
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> جلسة
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {(tab === 'content' || tab === 'exams' || tab === 'controls') && (
          <div className="glass-card rounded-2xl p-6 space-y-2">
            <h2 className="font-extrabold text-base">هذا القسم متصل بجداول Supabase</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              كل الجداول والدوال (`contents`, `exams`, `exam_questions`, `exam_codes`, `teacher_settings`) جاهزة في قاعدة بياناتك.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
