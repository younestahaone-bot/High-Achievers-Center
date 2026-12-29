'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  LogOut,
  KeyRound,
  Play,
  BookOpen,
  Radio,
  Camera,
  Headphones,
  MessageCircle,
  PhoneCall,
  Send,
  Lock,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Copy,
  Upload,
  X,
  ExternalLink,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

function normalizeDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .trim();
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

interface StudentProfile {
  id: string;
  name: string;
  phone: string;
  grade: string;
  group_id: string | null;
  active: boolean;
}

interface TeacherSettings {
  teacher_name: string;
  subject: string;
  show_free_videos: boolean;
  show_paid_videos: boolean;
  show_live: boolean;
  show_books: boolean;
  allow_exams: boolean;
  allow_direct_chat: boolean;
  allow_direct_calls: boolean;
  payment_phone?: string;
  payment_instructions?: string;
}

interface ContentItem {
  id: string;
  kind: 'video' | 'live' | 'book' | 'captured' | 'audio';
  title: string;
  description: string | null;
  meta: string | null;
  file_url: string | null;
  is_paid: boolean;
  price: number;
  target_scope: 'grade' | 'group' | 'student';
  target_id: string;
  is_live_now: boolean;
}

interface PaymentReq {
  id: string;
  content_id: string;
  status: 'pending' | 'approved' | 'rejected';
  amount: number;
}

interface DirectMessage {
  id: string;
  sender: 'teacher' | 'student';
  body: string;
  created_at: string;
}

interface ExamQuestion {
  id: string;
  question_text: string;
  options: { text: string; isCorrect: boolean }[];
}

interface ActiveExam {
  sessionId: string;
  examTitle: string;
  durationMin: number;
  questions: ExamQuestion[];
  secondsLeft: number;
}

const DEFAULT_SETTINGS: TeacherSettings = {
  teacher_name: 'المعلم',
  subject: '',
  show_free_videos: true,
  show_paid_videos: true,
  show_live: true,
  show_books: true,
  allow_exams: true,
  allow_direct_chat: true,
  allow_direct_calls: true,
  payment_phone: '',
  payment_instructions:
    'حوّل قيمة الكورس على الرقم الموضح (فودافون كاش أو إنستاباي) ثم أدخل بيانات التحويل وارفع صورة الإيصال.',
};

const KIND_LABELS: Record<ContentItem['kind'], string> = {
  video: 'فيديو شرح',
  audio: 'صوت MP3',
  book: 'كتاب PDF',
  live: 'بث مباشر',
  captured: 'تصوير / سبورة',
};

export default function StudentPage() {
  const router = useRouter();
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [groupName, setGroupName] = useState('');
  const [settings, setSettings] = useState<TeacherSettings>(DEFAULT_SETTINGS);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [payments, setPayments] = useState<PaymentReq[]>([]);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [msgText, setMsgText] = useState('');
  const [tab, setTab] = useState<'lessons' | 'exam' | 'messages'>('lessons');
  const [kindFilter, setKindFilter] = useState<'all' | ContentItem['kind']>('all');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Payment modal
  const [payItem, setPayItem] = useState<ContentItem | null>(null);
  const [payMethod, setPayMethod] = useState('فودافون كاش');
  const [payPhone, setPayPhone] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payReceiptFile, setPayReceiptFile] = useState<File | null>(null);
  const [paySubmitting, setPaySubmitting] = useState(false);

  // Exam state
  const [examCode, setExamCode] = useState('');
  const [examLoading, setExamLoading] = useState(false);
  const [activeExam, setActiveExam] = useState<ActiveExam | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [warnings, setWarnings] = useState(0);
  const [examResult, setExamResult] = useState<{ score: number; total: number; title: string } | null>(null);
  const [submittingExam, setSubmittingExam] = useState(false);

  const activeExamRef = useRef<ActiveExam | null>(null);
  activeExamRef.current = activeExam;

  const flash = useCallback((type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  }, []);

  const loadData = useCallback(async (st: StudentProfile) => {
    if (!isSupabaseConfigured) return;

    const [settingsRes, contentRes, unlockRes, payRes, msgRes] = await Promise.all([
      supabase.from('teacher_settings').select('*').eq('id', 1).single(),
      supabase.from('contents').select('*').order('created_at', { ascending: false }),
      supabase.from('student_content_unlocks').select('content_id').eq('student_id', st.id),
      supabase
        .from('payment_requests')
        .select('id, content_id, status, amount')
        .eq('student_id', st.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('direct_messages')
        .select('id, sender, body, created_at')
        .eq('student_id', st.id)
        .order('created_at', { ascending: true }),
    ]);

    if (settingsRes.data) setSettings({ ...DEFAULT_SETTINGS, ...settingsRes.data });

    if (st.group_id) {
      const grp = await supabase.from('groups').select('name').eq('id', st.group_id).single();
      if (grp.data) setGroupName(grp.data.name);
    }

    if (contentRes.data) {
      const mine = (contentRes.data as ContentItem[]).filter((c) => {
        if (c.target_scope === 'grade') return c.target_id === st.grade;
        if (c.target_scope === 'group') return st.group_id !== null && c.target_id === st.group_id;
        if (c.target_scope === 'student') return c.target_id === st.id;
        return false;
      });
      setContents(mine);
    }

    if (unlockRes.data) {
      setUnlockedIds(new Set(unlockRes.data.map((u: { content_id: string }) => u.content_id)));
    }
    if (payRes.data) setPayments(payRes.data as PaymentReq[]);
    if (msgRes.data) setMessages(msgRes.data as DirectMessage[]);
  }, []);

  useEffect(() => {
    const role = sessionStorage.getItem('tp_role');
    const raw = sessionStorage.getItem('tp_student');
    if (role !== 'student' || !raw) {
      router.replace('/');
      return;
    }
    try {
      const st = JSON.parse(raw) as StudentProfile;
      setStudent(st);
      loadData(st);
    } catch {
      router.replace('/');
    }
  }, [router, loadData]);

  // Realtime updates for settings, content, unlocks, messages
  useEffect(() => {
    if (!isSupabaseConfigured || !student) return;
    const channel = supabase
      .channel(`student-live-${student.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teacher_settings' }, () => loadData(student))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contents' }, () => loadData(student))
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'student_content_unlocks', filter: `student_id=eq.${student.id}` },
        () => loadData(student)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payment_requests', filter: `student_id=eq.${student.id}` },
        () => loadData(student)
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `student_id=eq.${student.id}` },
        () => loadData(student)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [student, loadData]);

  // Countdown timer during active exam
  useEffect(() => {
    if (!activeExam) return;
    const interval = setInterval(() => {
      setActiveExam((prev) => {
        if (!prev) return null;
        if (prev.secondsLeft <= 1) {
          clearInterval(interval);
          void handleSubmitExam();
          return { ...prev, secondsLeft: 0 };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam?.sessionId]);

  // Live tab-switch warning detection during exam
  useEffect(() => {
    if (!activeExam || !isSupabaseConfigured) return;
    const bumpWarning = async () => {
      if (!activeExamRef.current) return;
      setWarnings((prev) => {
        const next = prev + 1;
        void supabase
          .from('exam_sessions')
          .update({ tab_warnings: next })
          .eq('id', activeExamRef.current!.sessionId);
        return next;
      });
    };
    const onVisibility = () => {
      if (document.hidden) void bumpWarning();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [activeExam?.sessionId]);

  async function handleStartExam(e: React.FormEvent) {
    e.preventDefault();
    if (!student || !isSupabaseConfigured) return;
    const cleaned = normalizeDigits(examCode).replace(/\s+/g, '').toUpperCase();
    if (!cleaned) {
      flash('err', 'أدخل كود الامتحان أولاً.');
      return;
    }

    setExamLoading(true);
    setExamResult(null);
    try {
      const { data: codeRow, error: codeErr } = await supabase
        .from('exam_codes')
        .select('id, code, student_id, group_id, exam_id, used')
        .ilike('code', cleaned)
        .eq('student_id', student.id)
        .single();

      if (codeErr || !codeRow) {
        flash('err', 'كود الامتحان غير صحيح أو غير مخصص لحسابك.');
        return;
      }
      if (codeRow.used) {
        flash('err', 'هذا الكود تم استخدامه مسبقاً وأُغلق بعد تسليم الامتحان. اطلب كوداً جديداً من المعلم.');
        return;
      }

      const [examRes, qRes] = await Promise.all([
        supabase.from('exams').select('*').eq('id', codeRow.exam_id).single(),
        supabase.from('exam_questions').select('*').eq('exam_id', codeRow.exam_id).order('sort_order'),
      ]);

      if (examRes.error || !examRes.data || !qRes.data || qRes.data.length === 0) {
        flash('err', 'هذا الامتحان لا يحتوي على أسئلة بعد. تواصل مع المعلم.');
        return;
      }

      const exam = examRes.data;
      let rawQs = qRes.data as {
        id: string;
        question_text: string;
        options: string[];
        correct_index: number;
      }[];
      if (exam.shuffle_questions) rawQs = shuffleArray(rawQs);

      const formatted: ExamQuestion[] = rawQs.map((q) => {
        const opts = (q.options || []).map((text, idx) => ({
          text,
          isCorrect: idx === q.correct_index,
        }));
        return {
          id: q.id,
          question_text: q.question_text,
          options: exam.shuffle_options ? shuffleArray(opts) : opts,
        };
      });

      // Check existing session or create new
      let sessionId = '';
      const existing = await supabase
        .from('exam_sessions')
        .select('id, status, tab_warnings')
        .eq('code_id', codeRow.id)
        .maybeSingle();

      if (existing.data) {
        if (existing.data.status === 'submitted') {
          flash('err', 'تم تسليم هذا الامتحان بالفعل بهذا الكود.');
          return;
        }
        sessionId = existing.data.id;
        setWarnings(existing.data.tab_warnings || 0);
      } else {
        const created = await supabase
          .from('exam_sessions')
          .insert({
            exam_id: exam.id,
            group_id: codeRow.group_id,
            student_id: student.id,
            code_id: codeRow.id,
            status: 'in_progress',
            question_order: formatted.map((q) => q.id),
            answered_count: 0,
            total_questions: formatted.length,
            tab_warnings: 0,
          })
          .select('id')
          .single();

        if (created.error || !created.data) {
          flash('err', 'تعذر بدء جلسة الامتحان. حاول مرة أخرى.');
          return;
        }
        sessionId = created.data.id;
        setWarnings(0);
      }

      setAnswers({});
      setActiveExam({
        sessionId,
        examTitle: exam.title,
        durationMin: exam.duration_min || 15,
        questions: formatted,
        secondsLeft: (exam.duration_min || 15) * 60,
      });
    } finally {
      setExamLoading(false);
    }
  }

  async function selectAnswer(qId: string, optIdx: number) {
    const next = { ...answers, [qId]: optIdx };
    setAnswers(next);
    if (activeExam && isSupabaseConfigured) {
      await supabase
        .from('exam_sessions')
        .update({ answered_count: Object.keys(next).length })
        .eq('id', activeExam.sessionId);
    }
  }

  async function handleSubmitExam() {
    const exam = activeExamRef.current;
    if (!exam || submittingExam) return;
    setSubmittingExam(true);
    try {
      let score = 0;
      for (const q of exam.questions) {
        const chosenIdx = answers[q.id];
        if (chosenIdx !== undefined && q.options[chosenIdx]?.isCorrect) score += 1;
      }
      const total = exam.questions.length;

      if (isSupabaseConfigured) {
        const { error: rpcErr } = await supabase.rpc('submit_exam_with_code', {
          p_session_id: exam.sessionId,
          p_score: score,
          p_total: total,
        });
        if (rpcErr) {
          flash('err', `تعذر تسليم الامتحان: ${rpcErr.message}`);
          return;
        }
      }

      setExamResult({ score, total, title: exam.examTitle });
      setActiveExam(null);
      setExamCode('');
      flash('ok', 'تم تسليم الامتحان وإغلاق الكود نهائياً!');
    } finally {
      setSubmittingExam(false);
    }
  }

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!student || !payItem || !isSupabaseConfigured) return;
    const senderPhone = normalizeDigits(payPhone).replace(/\s+/g, '');
    const refCode = normalizeDigits(payRef);
    if (!senderPhone && !refCode) {
      flash('err', 'أدخل رقم الهاتف المحوّل منه أو رقم العملية.');
      return;
    }

    setPaySubmitting(true);
    try {
      let receiptUrl: string | null = null;
      if (payReceiptFile) {
        const ext = payReceiptFile.name.split('.').pop() || 'jpg';
        const path = `receipts/${student.id}_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('platform-media')
          .upload(path, payReceiptFile, { upsert: true });
        if (upErr) {
          flash('err', `تعذر رفع صورة الإيصال: ${upErr.message}`);
          return;
        }
        const { data: pub } = supabase.storage.from('platform-media').getPublicUrl(path);
        receiptUrl = pub.publicUrl;
      }

      const { error: insErr } = await supabase.from('payment_requests').insert({
        student_id: student.id,
        content_id: payItem.id,
        amount: payItem.price,
        method: payMethod,
        sender_phone: senderPhone,
        reference_code: refCode,
        receipt_url: receiptUrl,
        status: 'pending',
      });

      if (insErr) {
        flash('err', `تعذر إرسال طلب الدفع: ${insErr.message}`);
        return;
      }

      await supabase.from('direct_messages').insert({
        student_id: student.id,
        sender: 'student',
        body: `طلب تفعيل كورس مدفوع: "${payItem.title}" بمبلغ ${payItem.price} ج.م عبر ${payMethod} (من: ${senderPhone || '—'} / عملية: ${refCode || '—'}).`,
      });

      flash('ok', 'تم إرسال طلب الدفع للمعلم! سيتم فتح الكورس فور المراجعة.');
      setPayItem(null);
      setPayPhone('');
      setPayRef('');
      setPayReceiptFile(null);
      await loadData(student);
    } finally {
      setPaySubmitting(false);
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!student || !msgText.trim() || !isSupabaseConfigured) return;
    const body = msgText.trim();
    setMsgText('');
    const { error } = await supabase.from('direct_messages').insert({
      student_id: student.id,
      sender: 'student',
      body,
    });
    if (error) flash('err', 'تعذر إرسال الرسالة.');
    else await loadData(student);
  }

  function handleLogout() {
    sessionStorage.removeItem('tp_role');
    sessionStorage.removeItem('tp_student');
    router.replace('/');
  }

  const visibleContents = contents.filter((c) => {
    if (c.kind === 'video' || c.kind === 'captured' || c.kind === 'audio') {
      if (!c.is_paid && !settings.show_free_videos) return false;
      if (c.is_paid && !settings.show_paid_videos) return false;
    }
    if (c.kind === 'live' && !settings.show_live) return false;
    if (c.kind === 'book' && !settings.show_books) return false;
    if (kindFilter !== 'all' && c.kind !== kindFilter) return false;
    return true;
  });

  function getIcon(kind: ContentItem['kind']) {
    if (kind === 'video') return <Play className="w-4 h-4 text-indigo-300" />;
    if (kind === 'audio') return <Headphones className="w-4 h-4 text-amber-300" />;
    if (kind === 'book') return <BookOpen className="w-4 h-4 text-emerald-300" />;
    if (kind === 'live') return <Radio className="w-4 h-4 text-rose-300" />;
    return <Camera className="w-4 h-4 text-sky-300" />;
  }

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  if (!student) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 text-slate-300 text-sm">
        جاري تحميل شاشة الطالب...
      </main>
    );
  }

  return (
    <main className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 glass-card border-x-0 border-t-0 rounded-none px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-extrabold text-white">أهلاً يا {student.name}</h1>
            <p className="text-xs text-emerald-300">
              {student.grade} {groupName ? `• ${groupName}` : ''}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <LogOut className="w-3.5 h-3.5" />
            خروج
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        {notice && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs font-bold border ${
              notice.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Active Exam Mode */}
        {activeExam ? (
          <section className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/50 pb-3">
              <div>
                <h2 className="text-base font-extrabold text-white">{activeExam.examTitle}</h2>
                <p className="text-xs text-slate-300">
                  أجبت على {Object.keys(answers).length} من {activeExam.questions.length} سؤال
                </p>
              </div>
              <div className="flex items-center gap-2">
                {warnings > 0 && (
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-200 text-xs 
