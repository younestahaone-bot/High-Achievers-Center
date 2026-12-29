'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

// تحويل الأرقام العربية (٠١٢٣٤٥٦٧٨٩) والفارسية (۰-۹) إلى إنجليزية (0-9) تلقائياً
function normalizeDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .trim();
}

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'teacher' | 'student'>('teacher');

  const [teacherCode, setTeacherCode] = useState('');
  const [showTeacherCode, setShowTeacherCode] = useState(false);

  const [studentPhone, setStudentPhone] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [showStudentPassword, setShowStudentPassword] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleTeacherLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const code = normalizeDigits(teacherCode);
    try {
      if (!isSupabaseConfigured) {
        if (code === '10') {
          sessionStorage.setItem('tp_role', 'teacher');
          router.push('/teacher');
          return;
        }
        setError('في وضع المعاينة أدخل الرقم السري (10) أو اربط مفاتيح Supabase في Vercel.');
        return;
      }
      const { data, error: dbErr } = await supabase
        .from('teacher_settings')
        .select('platform_code')
        .eq('id', 1)
        .single();
      if (dbErr || !data) {
        setError(
          dbErr
            ? `خطأ قاعدة البيانات: ${dbErr.message}${dbErr.code ? ` (${dbErr.code})` : ''}`
            : 'تعذر الاتصال بقاعدة البيانات.'
        );
        return;
      }
      if (code !== normalizeDigits(data.platform_code)) {
        setError('الرقم السري للمعلم غير صحيح.');
        return;
      }
      sessionStorage.setItem('tp_role', 'teacher');
      router.push('/teacher');
    } finally {
      setLoading(false);
    }
  }

  async function handleStudentLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const phone = normalizeDigits(studentPhone).replace(/\s+/g, '');
    const pass = normalizeDigits(studentPassword);

    if (!phone || !pass) {
      setError('أدخل رقم الهاتف والرقم السري.');
      return;
    }

    setLoading(true);
    try {
      if (!isSupabaseConfigured) {
        sessionStorage.setItem('tp_role', 'student');
        sessionStorage.setItem('tp_student_phone', phone);
        router.push('/student');
        return;
      }

      const { data, error: dbErr } = await supabase
        .from('students')
        .select('id, name, phone, grade, group_id, active, password')
        .eq('phone', phone)
        .single();

      if (dbErr || !data) {
        setError('رقم الهاتف غير مسجل على المنصة.');
        return;
      }
      if (!data.active) {
        setError('هذا الحساب موقوف حالياً، تواصل مع المعلم.');
        return;
      }
      if (pass !== normalizeDigits(data.password)) {
        setError('الرقم السري غير صحيح.');
        return;
      }

      const safeStudent = {
        id: data.id,
        name: data.name,
        phone: data.phone,
        grade: data.grade,
        group_id: data.group_id,
        active: data.active,
      };
      sessionStorage.setItem('tp_role', 'student');
      sessionStorage.setItem('tp_student', JSON.stringify(safeStudent));
      router.push('/student');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md glass-card rounded-3xl overflow-hidden">
        <div className="p-6 text-center bg-gradient-to-l from-indigo-700/80 to-blue-600/70">
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 mx-auto flex items-center justify-center mb-3">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-xl font-extrabold text-white">منصة المعلم الخاصة</h1>
          <p className="text-xs text-indigo-100 mt-1">تعمل على الهاتف والتابلت واللابتوب</p>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/70 border border-slate-700/50 mb-5">
            <button
              type="button"
              onClick={() => {
                setTab('teacher');
                setError('');
              }}
              className={`py-2.5 rounded-lg text-sm font-bold transition ${
                tab === 'teacher'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              دخول المعلم
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('student');
                setError('');
              }}
              className={`py-2.5 rounded-lg text-sm font-bold transition ${
                tab === 'student'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              دخول الطالب
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-200 leading-relaxed">
              {error}
            </div>
          )}

          {tab === 'teacher' ? (
            <form onSubmit={handleTeacherLogin} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                  <Lock className="w-3.5 h-3.5 text-indigo-300" />
                  الرقم السري للمعلم
                </label>
                <div className="relative">
                  <input
                    type={showTeacherCode ? 'text' : 'password'}
                    value={teacherCode}
                    onChange={(e) => setTeacherCode(e.target.value)}
                    placeholder="أدخل الرقم السري (عربي أو إنجليزي)"
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700/60 px-4 py-3 pl-11 text-sm text-white text-center tracking-widest focus:outline-none focus:border-indigo-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowTeacherCode((s) => !s)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    aria-label="إظهار أو إخفاء الرقم السري"
                  >
                    {showTeacherCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-l from-indigo-600 to-blue-500 text-white font-bold text-sm shadow-lg shadow-indigo-900/40 hover:opacity-95 disabled:opacity-60 transition"
              >
                {loading ? 'جاري التحقق...' : 'دخول لشاشة المعلم'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleStudentLogin} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                  <Phone className="w-3.5 h-3.5 text-indigo-300" />
                  رقم الهاتف المسجل
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  placeholder="01xxxxxxxxx (عربي أو إنجليزي)"
                  className="w-full rounded-xl bg-slate-900/70 border border-slate-700/60 px-4 py-3 text-sm text-white text-center tracking-wide focus:outline-none focus:border-indigo-400"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                  <Lock className="w-3.5 h-3.5 text-indigo-300" />
                  الرقم السري للمنصة (ثابت)
                </label>
                <div className="relative">
                  <input
                    type={showStudentPassword ? 'text' : 'password'}
                    value={studentPassword}
                    onChange={(e) => setStudentPassword(e.target.value)}
                    placeholder="أدخل الرقم السري الخاص بك"
                    className="w-full rounded-xl bg-slate-900/70 border border-slate-700/60 px-4 py-3 pl-11 text-sm text-white text-center tracking-widest focus:outline-none focus:border-indigo-400"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowStudentPassword((s) => !s)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    aria-label="إظهار أو إخفاء الرقم السري"
                  >
                    {showStudentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-900/40 hover:opacity-95 disabled:opacity-60 transition"
              >
                {loading ? 'جاري الدخول...' : 'دخول لشاشة الطالب'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
