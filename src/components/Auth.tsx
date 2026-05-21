/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useTransition } from 'react';
import { Mail, Lock, User, Eye, EyeOff, Shield, GraduationCap, Users, Settings, Briefcase, HelpCircle, CheckCircle, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DBService } from '../dbService';
import { useToast } from './Toast';
import { UserRole } from '../types';

interface AuthProps {
  onSuccess: (user: any) => void;
  isDark: boolean;
  onToggleDark: () => void;
}

export default function Auth({ onSuccess, isDark, onToggleDark }: AuthProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Registration fields
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [studentId, setStudentId] = useState('');
  const [specialty, setSpecialty] = useState('math');
  const [academicYear, setAcademicYear] = useState('L1');
  
  const [showPwd, setShowPwd] = useState(false);
  const [showConfPwd, setShowConfPwd] = useState(false);
  const [isPending, startTransition] = useTransition();

  const { showToast } = useToast();

  // Password rules validation
  const [pwdStrength, setPwdStrength] = useState({
    len: false,
    upper: false,
    digit: false,
    special: false,
    score: 0,
  });

  useEffect(() => {
    if (isLogin) return;
    const hasLen = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    
    let currentScore = 0;
    if (password.length > 0) {
      if (hasLen) currentScore++;
      if (hasUpper) currentScore++;
      if (hasDigit) currentScore++;
      if (hasSpecial) currentScore++;
    }

    setPwdStrength({
      len: hasLen,
      upper: hasUpper,
      digit: hasDigit,
      special: hasSpecial,
      score: currentScore,
    });
  }, [password, isLogin]);

  const validateEmail = (val: string): boolean => {
    return /^[a-zA-Z0-9._%+-]+@univ-ouargla\.dz$/.test(val);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      showToast('يرجى ملء جميع الحقول الضرورية.', 'warning');
      return;
    }

    if (!validateEmail(email)) {
      showToast('عذراً! يجب استخدام البريد الإلكتروني الجامعي المعتمد: suffix @univ-ouargla.dz', 'error');
      return;
    }

    startTransition(async () => {
      try {
        const userProfile = await DBService.login(email.trim(), password);
        showToast(`مرحباً بك مجدداً، ${userProfile.name}!`, 'success');
        onSuccess(userProfile);
      } catch (error: any) {
        showToast(error.message || 'فشل الاتصال بالنظام، يرجى التحقق من صحة المدخلات.', 'error');
      }
    });
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password || !name) {
      showToast('يرجى تعبئة الحقول الأساسية.', 'warning');
      return;
    }

    if (!validateEmail(email)) {
      showToast('يجب استخدام بريد ينتهي بـ @univ-ouargla.dz للتسجيل.', 'error');
      return;
    }

    if (password.length < 8) {
      showToast('يجب أن تكون كلمة المرور من 8 أحرف على الأقل.', 'warning');
      return;
    }

    if (password !== confirmPassword) {
      showToast('كلمتا المرور غير متطابقتين.', 'error');
      return;
    }

    if (role === 'student' && (!studentId || !specialty || !academicYear)) {
      showToast('يرجى إكمال الحقول الأكاديمية المطلوبة للطالب.', 'warning');
      return;
    }

    const extraFields = role === 'student' ? {
      studentId,
      specialty,
      academicYear
    } : {};

    startTransition(async () => {
      try {
        const userProfile = await DBService.register(email.trim().toLowerCase(), password, {
          name: name.trim(),
          type: role,
          ...extraFields
        });
        showToast('🎉 تم تسجيل حسابك بمصلحة الكلية بنجاح وبشكل فوري!', 'success');
        onSuccess(userProfile);
      } catch (error: any) {
        showToast(error.message || 'فشلت عملية إنشاء الحساب.', 'error');
      }
    });
  };

  const quickFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('123456');
    showToast('تم تعبئة بيانات الحساب المرجعي التجريبي تلقائياً.', 'info');
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 direction-rtl">
      
      {/* Visual Welcome Board */}
      <div className="lg:col-span-5 bg-linear-to-br from-indigo-700 via-indigo-950 to-purple-900 text-white p-8 flex flex-col justify-between relative overflow-hidden order-last lg:order-first">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(120,119,198,0.2),transparent_60%)] pointer-events-none" />
        
        {/* Decorative corner ring */}
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full border border-white/10 pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
            <GraduationCap className="w-5 h-5 text-indigo-300" />
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-wide">إدارتي أونلاين</h1>
            <p className="text-white/60 text-xs">كلية الرياضيات وعلوم المادة - ورقلة</p>
          </div>
        </div>

        <div className="relative z-10 my-12 lg:my-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-white/10 text-indigo-300 text-xs font-medium mb-4">
            🎓 الفضاء الرقمي المتكامل للخدمات الإدارية
          </div>
          <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-normal mb-4">
            إدارة كافة معاملاتك بضغطة زر واحدة!
          </h2>
          <p className="text-white/80 leading-relaxed text-sm max-w-md">
            يقدم هذا النظام للطلاب والأساتذة والموظفين منصة موحدة مرنة لإرسال الطلبات الإدارية والبيداغوجية، ومتابعة المعالجة الفورية من طرف اللجان الفنية بالكلية.
          </p>

          <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-white/10">
            <div>
              <p className="text-2xl font-bold font-mono">100%</p>
              <p className="text-white/60 text-xs mt-1">رقمنة تامة للمعاملات</p>
            </div>
            <div>
              <p className="text-2xl font-bold font-mono">Real-time</p>
              <p className="text-white/60 text-xs mt-1">إشعارات ومعالجة لحظية</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-white/50 flex flex-wrap justify-between items-center gap-2 border-t border-white/10 pt-4">
          <p>© 2026 جامعة قاصدي مرباح ورقلة — الجزائر</p>
          <span className="bg-white/10 px-2 py-0.5 rounded text-[10px] text-white/75 border border-white/5">
            النسخة المحدثة v2.1
          </span>
        </div>
      </div>

      {/* Auth Entry Area */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center bg-gray-50 dark:bg-zinc-950 p-6 sm:p-12 relative">
        
        {/* Floating Settings Button Bar */}
        <div className="absolute top-6 left-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleDark}
            className="p-3 bg-white dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 border border-gray-100 dark:border-zinc-800 text-gray-700 dark:text-zinc-300 rounded-full transition shadow-xs"
            title="تغيير المظهر"
          >
            {isDark ? '☀️' : '🌙'}
          </button>
        </div>

        <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl p-8 shadow-xl mt-12 lg:mt-0 relative">
          
          {/* Suffix Indicator Flag */}
          <div className="absolute -top-4 right-1/2 translate-x-1/2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/50 text-xs font-semibold px-4 py-1.5 rounded-full shadow-xs flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
            <span>تسجيل المنسوبين: @univ-ouargla.dz</span>
          </div>

          <div className="text-center mt-3 mb-8">
            <h3 className="text-2xl font-bold text-gray-800 dark:text-zinc-100">بوابة الدخول الموحد</h3>
            <p className="text-gray-500 dark:text-zinc-400 text-sm mt-1">يرجى تسجيل الدخول أو فتح حساب جديد لبدء الخدمات</p>
          </div>

          {/* Tab switches */}
          <div className="flex bg-gray-100 dark:bg-zinc-800 rounded-xl p-1.5 mb-6">
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 font-bold rounded-lg text-sm transition ${
                isLogin
                  ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-zinc-100 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 dark:text-zinc-400'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 font-bold rounded-lg text-sm transition ${
                !isLogin
                  ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-zinc-100 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 dark:text-zinc-400'
              }`}
            >
              إنشاء حساب
            </button>
          </div>

          <form onSubmit={isLogin ? handleLoginSubmit : handleRegisterSubmit} className="space-y-4">
            
            {/* Full Name input for Register */}
            <AnimatePresence>
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden space-y-1"
                >
                  <label className="block text-xs font-bold text-gray-600 dark:text-zinc-300 uppercase">الاسم الكامل (ثلاثي باللغة العربية)</label>
                  <div className="relative">
                    <User className="absolute right-3.5 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="مثال: د. محمد بن عبد الرحمن"
                      className="w-full pr-11 pl-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-zinc-900 transition outline-none text-gray-800 dark:text-zinc-100"
                      required={!isLogin}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email Address */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-600 dark:text-zinc-300 uppercase">البريد الإلكتروني المهني / الجامعي</label>
              <div className="relative">
                <Mail className="absolute right-3.5 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ex: student.name@univ-ouargla.dz"
                  dir="ltr"
                  className="w-full pr-11 pl-4 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl text-sm text-right focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-zinc-900 transition outline-none text-gray-800 dark:text-zinc-100"
                  required
                />
              </div>
            </div>

            {/* Account Role block for Register */}
            <AnimatePresence>
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden space-y-2"
                >
                  <label className="block text-xs font-bold text-gray-600 dark:text-zinc-300 uppercase">نوع الحساب والصفة المهنية</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('student')}
                      className={`py-2 px-3 border rounded-xl text-xs font-medium flex flex-col items-center justify-center gap-1.5 transition ${
                        role === 'student'
                          ? 'border-indigo-600 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                          : 'border-gray-200 hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-800 text-gray-600 dark:text-zinc-300'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      <span>طالب</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('teacher')}
                      className={`py-2 px-3 border rounded-xl text-xs font-medium flex flex-col items-center justify-center gap-1.5 transition ${
                        role === 'teacher'
                          ? 'border-indigo-600 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                          : 'border-gray-200 hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-800 text-gray-600 dark:text-zinc-300'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>أستاذ محاضر</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('staff')}
                      className={`py-2 px-3 border rounded-xl text-xs font-medium flex flex-col items-center justify-center gap-1.5 transition ${
                        role === 'staff'
                          ? 'border-indigo-600 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400'
                          : 'border-gray-200 hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-800 text-gray-600 dark:text-zinc-300'
                      }`}
                    >
                      <Briefcase className="w-4 h-4" />
                      <span>موظف إداري</span>
                    </button>
                  </div>

                  {/* Student Academic Specific Fields */}
                  {role === 'student' && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-indigo-50/50 dark:bg-zinc-800/40 border border-indigo-100/40 dark:border-zinc-800 rounded-xl space-y-3"
                    >
                      <h4 className="text-xs font-bold text-indigo-800 dark:text-indigo-300">البيانات الجامعية للطالب</h4>
                      
                      <div className="space-y-1">
                        <label className="block text-[10px] text-gray-500 font-bold">رقم التسجيل الجامعي (Matricule)</label>
                        <input
                          type="text"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          placeholder="مثال: 2121340567"
                          className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-lg text-xs outline-none text-gray-800 dark:text-zinc-100 focus:border-indigo-500"
                          required={role === 'student'}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="block text-[10px] text-gray-500 font-bold">التخصص الدراسي</label>
                          <select
                            value={specialty}
                            onChange={(e) => setSpecialty(e.target.value)}
                            className="w-full px-2 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-lg text-xs outline-none text-gray-800 dark:text-zinc-100 focus:border-indigo-500"
                          >
                            <option value="math">رياضيات المادة</option>
                            <option value="physics">فيزياء تطبيقية</option>
                            <option value="informatics">إعلام آلي كوانتي</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] text-gray-500 font-bold">المستوى الدراسي</label>
                          <select
                            value={academicYear}
                            onChange={(e) => setAcademicYear(e.target.value)}
                            className="w-full px-2 py-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-lg text-xs outline-none text-gray-800 dark:text-zinc-100 focus:border-indigo-500"
                          >
                            <option value="L1">ليسانس 1 (L1)</option>
                            <option value="L2">ليسانس 2 (L2)</option>
                            <option value="L3">ليسانس 3 (L3)</option>
                            <option value="M1">ماستر 1 (M1)</option>
                            <option value="M2">ماستر 2 (M2)</option>
                          </select>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Password */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-600 dark:text-zinc-300 uppercase">كلمة المرور</label>
              <div className="relative">
                <Lock className="absolute right-3.5 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-11 pl-10 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-zinc-900 transition outline-none text-gray-800 dark:text-zinc-100"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-indigo-500 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>

              {/* Password strength indicators */}
              {!isLogin && password.length > 0 && (
                <div className="space-y-2 mt-2 p-3 bg-gray-50 dark:bg-zinc-850 rounded-xl border border-gray-100 dark:border-zinc-800">
                  <div className="flex gap-1.5 h-1.5 rounded-full overflow-hidden bg-gray-200 dark:bg-zinc-700">
                    <div className={`h-full transition-all duration-300 ${
                      pwdStrength.score <= 1 
                        ? 'w-1/4 bg-red-500' 
                        : pwdStrength.score <= 3 
                          ? 'w-2/3 bg-amber-500' 
                          : 'w-full bg-emerald-500'
                    }`} />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-500 dark:text-zinc-400">
                    <span className="flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${pwdStrength.len ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>8 أحرف على الأقل</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${pwdStrength.upper ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>حرف كبير (A-Z)</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${pwdStrength.digit ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>رقم على الأقل (0-9)</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${pwdStrength.special ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>رمز خاص (!@#%...)</span>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password for Register */}
            <AnimatePresence>
              {!isLogin && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden space-y-1"
                >
                  <label className="block text-xs font-bold text-gray-600 dark:text-zinc-300 uppercase">تأكيد كلمة المرور</label>
                  <div className="relative">
                    <Lock className="absolute right-3.5 top-1/2 transform -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
                    <input
                      type={showConfPwd ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pr-11 pl-10 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-zinc-900 transition outline-none text-gray-800 dark:text-zinc-100"
                      required={!isLogin}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfPwd(!showConfPwd)}
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-indigo-500 cursor-pointer"
                    >
                      {showConfPwd ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && (
                    <div className="pt-1">
                      {password === confirmPassword ? (
                        <p className="text-[11px] text-emerald-600 flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> كلمتا المرور متطابقتان
                        </p>
                      ) : (
                        <p className="text-[11px] text-rose-500 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> كلمتا المرور غير متطابقتين
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              id="auth-submit-btn"
              disabled={isPending}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-wait"
            >
              {isPending ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>برجاء الانتظار...</span>
                </>
              ) : (
                <>
                  <span>{isLogin ? 'تسجيل الدخول' : 'إنشاء الحساب الجامعي'}</span>
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Selector */}
          <div className="mt-8 pt-6 border-t border-gray-100 dark:border-zinc-800 text-center">
            <span className="text-xs text-gray-400 font-bold block mb-3">الحسابات المرجعية الجاهزة للمراجعة والتقييم:</span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                id="demo-student-login"
                onClick={() => quickFill('ali.b@univ-ouargla.dz')}
                className="py-1.5 px-1 bg-gray-50 hover:bg-indigo-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg text-[10px] font-bold text-gray-600 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-zinc-100 transition border border-gray-100 dark:border-zinc-700 border-dashed"
              >
                👨‍🎓 الطالب المرجعي
              </button>
              <button
                type="button"
                id="demo-teacher-login"
                onClick={() => quickFill('k.fouad@univ-ouargla.dz')}
                className="py-1.5 px-1 bg-gray-50 hover:bg-indigo-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg text-[10px] font-bold text-gray-600 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-zinc-100 transition border border-gray-100 dark:border-zinc-700 border-dashed"
              >
                👨‍🏫 الأستاذ خالد
              </button>
              <button
                type="button"
                id="demo-admin-login"
                onClick={() => quickFill('admin@univ-ouargla.dz')}
                className="py-1.5 px-1 bg-gray-50 hover:bg-indigo-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-lg text-[10px] font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition border border-red-100 dark:border-red-950/20 border-dashed"
              >
                💼 مصلحة المسير (Admin)
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-2">كلمة المرور الافتراضية لجميع حسابات التجريب هي: <code className="font-mono bg-gray-100 dark:bg-zinc-800 px-1 py-0.5 rounded">123456</code></p>
          </div>

        </div>
      </div>

    </div>
  );
}
