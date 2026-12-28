'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  Layers,
  LayoutGrid,
  KeyRound,
  Radar,
  SlidersHorizontal,
  LogOut,
  Send,
  RefreshCw,
  Plus,
  Trash2,
  UserPlus,
  Radio,
  AlertTriangle,
  Save,
  Video,
  BookOpen,
  Camera,
  Settings,
  X,
  Lock,
} from 'lucide-react';

const GRADES = [
  'أولى إعدادي',
  'ثانية إعدادي',
  'ثالثة إعدادي',
  'أولى ثانوي',
  'ثانية ثانوي',
  'ثالثة ثانوي',
] as const;

type ContentKind = 'video' | 'live' | 'book' | 'captured';
type TargetScope = 'grade' | 'group' | 'student';
type TabId = 'monitor' | 'groups' | 'content' | 'exams' | 'controls';

interface TeacherSettings {
  id: number;
  teacher_name: string;
  subject: string;
  platform_code: string;
  show_free_videos: boolean;
  show_paid_videos: boolean;
  show_live: boolean;
  show_books: boolean;
  allow_exams: boolean;
  allow_direct_chat: boolean;
  allow_direct_calls: boolean;
}

interface Group {
  id: string;
  name: string;
  grade: string;
  days: string;
  time_from: string;
  time_to: string;
  session_number: number;
}

interface Student {
  id: string;
  name: string;
  phone: string;
  password?: string;
  group_id: string | null;
  grade: string;
  active: boolean;
}

interface ContentItem {
  id: string;
  kind: ContentKind;
  title: string;
  description: string | null;
  meta: string | null;
  file_url: string | null;
  is_paid: boolean;
  price: number;
  target_scope: TargetScope;
  target_id: string;
  is_live_now: boolean;
}

interface Exam {
  id: string;
  title: string;
  group_id: string;
  duration_min: number;
  shuffle_questions: boolean;
  shuffle_options: boolean;
}

interface ExamQuestion {
  id: string;
  exam_id: string;
  question_text: string;
  options: string[];
  correct_index: number;
  sort_order: number;
}

interface ExamCode {
  id: string;
  code: string;
  student_id: string;
  group_id: string;
  exam_id: string;
  session_number: number;
  sent_at: string | null;
  used: boolean;
}

interface LiveSession {
  id: string;
  exam_id: string;
  group_id: string;
  student_id: string;
  status: 'in_progress' | 'submitted';
  answered_count: number;
  total_questions: number;
  score: number | null;
  tab_warnings: number;
}

const DEFAULT_SETTINGS: TeacherSettings = {
  id: 1,
  teacher_name: 'أ. كريم عبدالرحمن',
  subject: 'الفيزياء',
  platform_code: '10',
  show_free_videos: true,
  show_paid_videos: true,
  show_live: true,
  show_books: true,
  allow_exams: true,
  allow_direct_chat: true,
  allow_direct_calls: true,
};

const KIND_LABELS: Record<ContentKind, string> = {
  video: 'فيديو شرح',
  live: 'بث لايف',
  book: 'كتاب / ملزمة PDF',
  captured: 'شرح مع تصوير',
};

const TOGGLE_ITEMS: { key: keyof Pick<
  TeacherSettings,
  | 'show_free_videos'
  | 'show_paid_videos'
  | 'show_live'
  | 'show_books'
  | 'allow_exams'
  | 'allow_direct_chat'
  | 'allow_direct_calls'
>; label: string; desc: string }[] = [
  { key: 'show_free_videos', label: 'الفيديوهات المجانية', desc: 'إظهار دروس الشرح المجانية للطلاب' },
  { key: 'show_paid_videos', label: 'الفيديوهات المدفوعة', desc: 'إظهار الدروس الخاصة والمدفوعة' },
  { key: 'show_live', label: 'البث المباشر (اللايف)', desc: 'السماح للطالب بدخول غرف البث المباشر' },
  { key: 'show_books', label: 'الكتب والملازم PDF', desc: 'إظهار قارئ الكتب والمذكرات للطلاب' },
  { key: 'allow_exams', label: 'دخول الامتحانات', desc: 'فتح خانة إدخال كود الامتحان للطالب' },
  { key: 'allow_direct_chat', label: 'الرسائل المباشرة', desc: 'تفعيل الشات الفردي بين الطالب والمعلم' },
  { key: 'allow_direct_calls', label: 'المكالمات المباشرة', desc: 'إظهار أزرار مكالمة الصوت والفيديو' },
];

export default function TeacherPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>('monitor');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState<'ok' | 'err'>('ok');
  const [loading, setLoading] = useState(false);

  const [settings, setSettings] = useState<TeacherSettings>(DEFAULT_SETTINGS);
  const [groups, setGroups] = useState<Group[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [codes, setCodes] = useState<ExamCode[]>([]);
  const [sessions, setSessions] = useState<LiveSession[]>([]);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const [gName, setGName] = useState('');
  const [gGrade, setGGrade] = useState<string>(GRADES[3]);
  const [gDays, setGDays] = useState('');
  const [gFrom, setGFrom] = useState('4:00 م');
  const [gTo, setGTo] = useState('6:00 م');

  const [sName, setSName] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sPassword, setSPassword] = useState('');
  const [sGroupId, setSGroupId] = useState('');

  const [cKind, setCKind] = useState<ContentKind>('video');
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cMeta, setCMeta] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cPaid, setCPaid] = useState(false);
  const [cPrice, setCPrice] = useState('0');
  const [cScope, setCScope] = useState<TargetScope>('grade');
  const [cTargetId, setCTargetId] = useState<string>(GRADES[3]);

  const [eTitle, setETitle] = useState('');
  const [eGroupId, setEGroupId] = useState('');
  const [eDuration, setEDuration] = useState('15');
  const [eShuffleQ, setEShuffleQ] = useState(true);
  const [eShuffleO, setEShuffleO] = useState(true);

  const [qExamId, setQExamId] = useState('');
  const [qText, setQText] = useState('');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCorrect, setQCorrect] = useState(0);

  const showMsg = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    setNotice(msg);
    setNoticeType(type);
    setTimeout(() => setNotice(''), 5000);
  }, []);

  const loadAll = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setLoading(true);
    const [setRes, gRes, stRes, cRes, eRes, qRes, codeRes, sessRes] = await Promise.all([
      supabase.from('teacher_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('groups').select('*').order('created_at', { ascending: false }),
      supabase.from('students').select('*').order('created_at', { ascending: false }),
      supabase.from('contents').select('*').order('created_at', { ascending: false }),
      supabase.from('exams').select('*').order('created_at', { ascending: false }),
      supabase.from('exam_questions').select('*').order('sort_order', { ascending: true }),
      supabase.from('exam_codes').select('*').order('created_at', { ascending: false }),
      supabase.from('exam_sessions').select('*').order('started_at', { ascending: false }),
    ]);

    if (setRes.data) setSettings(setRes.data as TeacherSettings);
    if (gRes.data) {
      setGroups(gRes.data as Group[]);
      if (gRes.data.length > 0) {
        setSGroupId((prev) => prev || gRes.data[0].id);
        setEGroupId((prev) => prev || gRes.data[0].id);
      }
    }
    if (stRes.data) setStudents(stRes.data as Student[]);
    if (cRes.data) setContents(cRes.data as ContentItem[]);
    if (eRes.data) {
      setExams(eRes.data as Exam[]);
      if (eRes.data.length > 0) setQExamId((prev) => prev || eRes.data[0].id);
    }
    if (qRes.data) setQuestions(qRes.data as ExamQuestion[]);
    if (codeRes.data) setCodes(codeRes.data as ExamCode[]);
    if (sessRes.data) setSessions(sessRes.data as LiveSession[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    loadAll();

    const channel = supabase
      .channel('teacher-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_sessions' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contents' }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'teacher_settings' }, loadAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadAll]);

  function ensureLive(): boolean {
    if (!isSupabaseConfigured) {
      showMsg('أضف مفاتيح Supabase في إعدادات Vercel ثم اعمل Redeploy لتفعيل الحفظ الحقيقي.', 'err');
      return false;
    }
    return true;
  }

  async function handleChangeTeacherPin(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureLive()) return;
    if (currentPin.trim() !== settings.platform_code) {
      return showMsg('الرقم السري الحالي غير صحيح.', 'err');
    }
    if (newPin.trim().length < 2) {
      return showMsg('اكتب رقماً سرياً جديداً (حرفين/رقمين على الأقل).', 'err');
    }
    if (newPin.trim() !== confirmPin.trim()) {
      return showMsg('تأكيد الرقم السري غير مطابق.', 'err');
    }
    const { error } = await supabase
      .from('teacher_settings')
      .update({
        platform_code: newPin.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    if (error) return showMsg('تعذر تغيير الرقم السري: ' + error.message, 'err');
    setSettings((p) => ({ ...p, platform_code: newPin.trim() }));
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setSettingsOpen(false);
    showMsg('تم تغيير الرقم السري للمعلم بنجاح!');
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureLive()) return;
    const { error } = await supabase
      .from('teacher_settings')
      .update({
        teacher_name: settings.teacher_name.trim(),
        subject: settings.subject.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    if (error) return showMsg('تعذر حفظ البيانات.', 'err');
    showMsg('تم حفظ بيانات المنصة!');
  }

  async function handleAddGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureLive()) return;
    if (!gName.trim() || !gDays.trim()) {
      showMsg('اكتب اسم المجموعة والأيام.', 'err');
      return;
    }
    const { error } = await supabase.from('groups').insert({
      name: gName.trim(),
      grade: gGrade,
      days: gDays.trim(),
      time_from: gFrom.trim(),
      time_to: gTo.trim(),
    });
    if (error) return showMsg('تعذر إضافة المجموعة: ' + error.message, 'err');
    setGName('');
    setGDays('');
    showMsg('تمت إضافة المجموعة بنجاح!');
    loadAll();
  }

  async function handleDeleteGroup(id: string) {
    if (!ensureLive()) return;
    const { error } = await supabase.from('groups').delete().eq('id', id);
    if (error) return showMsg('تعذر حذف المجموعة.', 'err');
    showMsg('تم حذف المجموعة.');
    loadAll();
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureLive()) return;
    const group = groups.find((g) => g.id === sGroupId);
    if (!sName.trim() || !sPhone.trim() || !sPassword.trim() || !group) {
      showMsg('اكتب اسم الطالب ورقم هاتفه والرقم السري واختر المجموعة.', 'err');
      return;
    }
    const { error } = await supabase.from('students').insert({
      name: sName.trim(),
      phone: sPhone.trim(),
      password: sPassword.trim(),
      group_id: group.id,
      grade: group.grade,
      active: true,
    });
    if (error) return showMsg('تعذر إضافة الطالب (تأكد من تشغيل SQL عمود password وأن الرقم غير مكرر).', 'err');
    setSName('');
    setSPhone('');
    setSPassword('');
    showMsg('تم تسجيل الطالب برقم هاتفه ورقمه السري بنجاح!');
    loadAll();
  }

  async function handleResetStudentPassword(id: string, name: string) {
    if (!ensureLive()) return;
    const nextPass = window.prompt(`اكتب الرقم السري الجديد للطالب ${name}:`, '1234');
    if (!nextPass || !nextPass.trim()) return;
    const { error } = await supabase
      .from('students')
      .update({ password: nextPass.trim() })
      .eq('id', id);
    if (error) return showMsg('تعذر تحديث الرقم السري للطالب.', 'err');
    showMsg(`تم تحديث الرقم السري للطالب ${name}!`);
    loadAll();
  }

  async function handleDeleteStudent(id: string) {
    if (!ensureLive()) return;
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) return showMsg('تعذر حذف الطالب.', 'err');
    showMsg('تم حذف الطالب.');
    loadAll();
  }

  async function handleAddContent(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureLive()) return;
    if (!cTitle.trim() || !cTargetId.trim()) {
      showMsg('اكتب عنوان المحتوى وحدد الجهة المستهدفة.', 'err');
      return;
    }
    const { error } = await supabase.from('contents').insert({
      kind: cKind,
      title: cTitle.trim(),
      description: cDesc.trim() || null,
      meta: cMeta.trim() || null,
      file_url: cUrl.trim() || null,
      is_paid: cPaid,
      price: cPaid ? Number(cPrice) || 0 : 0,
      target_scope: cScope,
      target_id: cTargetId,
      is_live_now: cKind === 'live',
    });
    if (error) return showMsg('تعذر إضافة المحتوى: ' + error.message, 'err');
    setCTitle('');
    setCDesc('');
    setCMeta('');
    setCUrl('');
    showMsg('تم نشر المحتوى بنجاح!');
    loadAll();
  }

  async function handleToggleLive(item: ContentItem) {
    if (!ensureLive()) return;
    const { error } = await supabase
      .from('contents')
      .update({ is_live_now: !item.is_live_now })
      .eq('id', item.id);
    if (error) return showMsg('تعذر تحديث حالة البث.', 'err');
    showMsg(!item.is_live_now ? 'تم تشغيل البث المباشر!' : 'تم إيقاف البث المباشر.');
    loadAll();
  }

  async function handleDeleteContent(id: string) {
    if (!ensureLive()) return;
    const { error } = await supabase.from('contents').delete().eq('id', id);
    if (error) return showMsg('تعذر حذف المحتوى.', 'err');
    showMsg('تم حذف المحتوى.');
    loadAll();
  }

  async function handleAddExam(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureLive()) return;
    if (!eTitle.trim() || !eGroupId) {
      showMsg('اكتب عنوان الامتحان واختر المجموعة.', 'err');
      return;
    }
    const { error } = await supabase.from('exams').insert({
      title: eTitle.trim(),
      group_id: eGroupId,
      duration_min: Math.max(1, Number(eDuration) || 15),
      shuffle_questions: eShuffleQ,
      shuffle_options: eShuffleO,
    });
    if (error) return showMsg('تعذر إنشاء الامتحان: ' + error.message, 'err');
    setETitle('');
    showMsg('تم إنشاء الامتحان بنجاح! تقدر تضيف أسئلته دلوقتي.');
    loadAll();
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!ensureLive()) return;
    const opts = [qOpt0, qOpt1, qOpt2, qOpt3].map((o) => o.trim()).filter(Boolean);
    if (!qExamId || !qText.trim() || opts.length < 2) {
      showMsg('اختر الامتحان واكتب نص السؤال واختيارين على الأقل.', 'err');
      return;
    }
    const safeCorrect = qCorrect < opts.length ? qCorrect : 0;
    const existingCount = questions.filter((q) => q.exam_id === qExamId).length;
    const { error } = await supabase.from('exam_questions').insert({
      exam_id: qExamId,
      question_text: qText.trim(),
      options: opts,
      correct_index: safeCorrect,
      sort_order: existingCount + 1,
    });
    if (error) return showMsg('تعذر حفظ السؤال: ' + error.message, 'err');
    setQText('');
    setQOpt0('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setQCorrect(0);
    showMsg('تمت إضافة السؤال بنجاح!');
    loadAll();
  }

  async function handleRenewCodes(groupId: string, examId: string) {
    if (!ensureLive()) return;
    if (!examId) {
      showMsg('أنشئ امتحاناً للمجموعة أولاً قبل توليد الأكواد.', 'err');
      return;
    }
    const { data, error } = await supabase.rpc('renew_group_exam_codes', {
      p_group_id: groupId,
      p_exam_id: examId,
    });
    if (error) return showMsg('تعذر تجديد الأكواد: ' + error.message, 'err');
    showMsg(`تم فتح جلسة جديدة وتوليد ${data} كود فريد صالح لامتحان واحد!`);
    loadAll();
  }

  async function handleBulkSend(groupId: string) {
    if (!ensureLive()) return;
    const { data, error } = await supabase.rpc('bulk_send_group_codes', {
      p_group_id: groupId,
    });
    if (error) return showMsg('حدث خطأ أثناء إرسال الأكواد: ' + error.message, 'err');
    showMsg(`تم إرسال ${data} رسالة فردية — كل طالب وصله كوده الخاص فقط!`);
    loadAll();
  }

  async function handleSendWarning(studentId: string) {
    if (!ensureLive()) return;
    const { error } = await supabase.from('direct_messages').insert({
      student_id: studentId,
      sender: 'teacher',
      body: 'تنبيه من المعلم: برجاء البقاء داخل شاشة الامتحان وعدم فتح أي تبويب آخر.',
    });
    if (error) return showMsg('تعذر إرسال التنبيه.', 'err');
    showMsg('تم إرسال تنبيه فوري للطالب!');
  }

  async function handleToggleSetting(
    key: keyof Pick<
      TeacherSettings,
      | 'show_free_videos'
      | 'show_paid_videos'
      | 'show_live'
      | 'show_books'
      | 'allow_exams'
      | 'allow_direct_chat'
      | 'allow_direct_calls'
    >
  ) {
    if (!ensureLive()) return;
    const nextVal = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextVal }));
    const { error } = await supabase
      .from('teacher_settings')
      .update({ [key]: nextVal, updated_at: new Date().toISOString() })
      .eq('id', 1);
    if (error) {
      setSettings((prev) => ({ ...prev, [key]: !nextVal }));
      return showMsg('تعذر تحديث الإعداد.', 'err');
    }
    showMsg('تم تحديث شاشة الطالب لحظياً!');
  }

  const tabs: { id: TabId; label: string; icon: typeof Radar }[] = [
    { id: 'monitor', label: 'مراقبة الامتحان لايف', icon: Radar },
    { id: 'groups', label: 'المجموعات والطلاب', icon: Layers },
    { id: 'content', label: 'المحتوى واللايف والكتب', icon: LayoutGrid },
    { id: 'exams', label: 'الأكواد والامتحانات', icon: KeyRound },
    { id: 'controls', label: 'التحكم في شاشة الطالب', icon: SlidersHorizontal },
  ];

  const activeNow = sessions.filter((s) => s.status === 'in_progress').length;
  const submittedCount = sessions.filter((s) => s.status === 'submitted').length;
  const notStartedCount = Math.max(0, students.length - activeNow - submittedCount);

  const studentName = (id: string) => students.find((s) => s.id === id)?.name || 'طالب';
  const groupName = (id: string | null) => groups.find((g) => g.id === id)?.name || 'بدون مجموعة';
  const examTitle = (id: string) => exams.find((x) => x.id === id)?.title || 'امتحان';

  function targetLabel(c: ContentItem) {
    if (c.target_scope === 'grade') return `صف: ${c.target_id}`;
    if (c.target_scope === 'group') return `مجموعة: ${groupName(c.target_id)}`;
    return `طالب: ${studentName(c.target_id)}`;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 glass-card rounded-none border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div>
            <h1 className="font-extrabold text-sm sm:text-base text-slate-100">لوحة المعلم الخاصة</h1>
            <p className="text-[11px] text-slate-400">
              {isSupabaseConfigured
                ? loading
                  ? 'جاري تحديث البيانات الحية...'
                  : 'متصل بقاعدة البيانات الحية (Realtime)'
                : 'وضع المعاينة — أضف مفاتيح Supabase في Vercel'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSettingsOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-400/40 text-indigo-
            
