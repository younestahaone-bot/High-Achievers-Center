'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GraduationCap, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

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
    try {
      if (!isSupabaseConfigured) {
        if (teacherCode.trim() === '10') {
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
        setError('تعذر الاتصال بقاعدة البيانات.');
        return;
      }
      if (teacherCode.trim() !== data.platform_code) {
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
    const phone = studentPhone.trim();
    const pass = studentPassword.trim();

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
      if (pass !== data.password) {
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

        <div className="p-1.5 bg-slate-900/60 flex gap-1 m-5 mb-0 rounded-xl border border-slate-700/60">
          <button
            type="button"
            onClick={() => { setTab('teacher'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
              tab === 'teacher' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            دخول المعلم
          </button>
          <button
            type="button"
            onClick={() => { setTab('student'); setError(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition ${
              tab === 'student' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            دخول الطالب
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-400/30 text-rose-200 text-xs font-bold">
              {error}
            </div>
          )}

          {tab === 'teacher' ? (
            <form onSubmit={handleTeacherLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-indigo-300" /> الرقم السري للمعلم
                </label>
                <div className="relative">
                  <input
                    type={showTeacherCode ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={teacherCode}
                    onChange={(e) => setTeacherCode(e.target.value)}
                    placeholder="••••"
                    className="glass-input w-full px-4 py-3 pl-11 rounded-xl text-center text-lg font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTeacherCode((v) => !v)}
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
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm transition"
              >
                {loading ? 'جاري التحقق...' : 'دخول لشاشة المعلم'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleStudentLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-300" /> رقم هاتف الطالب المسجل
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value)}
                  placeholder="01012345678"
                  className="glass-input w-full px-4 py-3 rounded-xl text-center text-base font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-300" /> الرقم السري للطالب
                </label>
                <div className="relative">
                  <input
                    type={showStudentPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={studentPassword}
                    onChange={(e) => setStudentPassword(e.target.value)}
                    placeholder="••••"
                    className="glass-input w-full px-4 py-3 pl-11 rounded-xl text-center text-base font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setShowStudentPassword((v) => !v)}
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
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition"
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
