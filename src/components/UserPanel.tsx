/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Users, Wrench, BookOpen, FlaskConical, Sparkles, Search, MessageSquare, 
  PlusCircle, CheckCircle, HelpCircle, ArrowRight, ShieldAlert, FileText, Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminRequest, RequestType, UserProfile } from '../types';

interface UserPanelProps {
  requests: AdminRequest[];
  user: UserProfile;
  onOpenRequest: (service: string) => void;
}

export default function UserPanel({ requests, user, onOpenRequest }: UserPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');

  // Suffix checks and personalized messaging
  const isStudent = user.type === 'student';
  const isTeacher = user.type === 'teacher';

  const getTypeNameAr = (type: string) => {
    const map: Record<string, string> = {
      work_certificate: '📄 شهادة عمل مهنية',
      school_certificate: '🎓 شهادة إثبات مدرسية',
      transcript: '📊 كشف نقاط بيداغوجي',
      maintenance: '🔧 صيانة وتأهيل تجهيزات',
      lab_issue: '🧪 إبلاغ عن انشغال بالمخبز',
      activity: '🎭 نشاط وبطولات جامعية'
    };
    return map[type] || type;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100/70 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs font-bold rounded-full">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <span>✅ تم القبول والمصادقة</span>
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-100/70 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400 text-xs font-bold rounded-full">
            <span className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
            <span>❌ مرفوض من اللجان</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100/70 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 text-xs font-bold rounded-full">
            <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping" />
            <span>⏳ قيد المعالجة الإدارية</span>
          </span>
        );
    }
  };

  const getPriorityBadge = (prio: string) => {
    switch (prio) {
      case 'high':
        return (
          <span className="text-[10px] bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400 px-2 py-0.5 rounded-md font-bold border border-red-100 dark:border-red-900/40">
            عاجلة جداً
          </span>
        );
      case 'medium':
        return (
          <span className="text-[10px] bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400 px-2 py-0.5 rounded-md font-bold border border-amber-100 dark:border-amber-900/40">
            متوسطة والأولوية
          </span>
        );
      default:
        return (
          <span className="text-[10px] bg-gray-50 text-gray-500 dark:bg-zinc-850 dark:text-zinc-400 px-2 py-0.5 rounded-md font-medium border border-gray-100 dark:border-zinc-800">
            عادية
          </span>
        );
    }
  };

  const filteredRequests = requests.filter((r) => {
    return (
      r.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      getTypeNameAr(r.type).toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-8 direction-rtl" dir="rtl">
      
      {/* Banner board / welcome card */}
      <div className="bg-linear-to-r from-indigo-700 to-indigo-900 text-white rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-lg shadow-indigo-500/10">
        <div className="absolute -left-10 -bottom-10 w-48 h-48 rounded-full bg-white/5 border border-white/5 pointer-events-none" />
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 text-xs font-medium border border-white/10">
            🔬 كلية الرياضيات وعلوم المادة
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            مرحباً بك، {user.name} 👋
          </h3>
          <p className="text-white/80 text-xs md:text-sm leading-relaxed">
            {isStudent 
              ? `طالب تخصص ${user.specialty === 'math' ? 'رياضيات المادة' : user.specialty === 'physics' ? 'فيزياء تطبيقية' : 'إعلام آلي كوانتي'} — سنة جامعية ${user.academicYear}. يمكنك تقديم ومتابعة المعاملات الإدارية الصالحة لمستواك البيداغوجي بكل سهولة.`
              : 'يمكنك تقديم ومتابعة رخص الصيانة، الصكوك، التجهيزات المعطرة، ومتابعة ردود اللجان الفنية بالكلية بكفاءة.'}
          </p>
        </div>
      </div>

      {/* Services grid */}
      <div>
        <div className="mb-4">
          <h4 className="text-lg font-bold text-gray-800 dark:text-zinc-100">📂 الخدمات المعروضة والمصالح الفنية</h4>
          <p className="text-gray-500 dark:text-zinc-400 text-xs">اضغط على المصلحة المناسبة لطلب وتعديل المعاملات الإلكترونية والتقارير</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          
          {/* Service: Users */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => onOpenRequest('users')}
            className="group bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-bold text-[14px] text-gray-800 dark:text-zinc-100">📄 مصلحة الأساتذة والمستخدمين</h5>
                <p className="text-gray-400 dark:text-zinc-500 text-xs leading-relaxed">خاصة بطلب شهادات العمل، رخص الانتساب المهنية، طلب الصكوك، وثائق التوظيف والترقية.</p>
              </div>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:gap-2 transition mt-4">
              <span>تقديم طلب جديد</span>
              <ArrowRight className="w-4 h-4 scale-x-[-1]" />
            </div>
          </motion.div>

          {/* Service: Maintenance */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => onOpenRequest('maintenance')}
            className="group bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-11 h-11 bg-amber-50 dark:bg-amber-950/40 rounded-xl flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:bg-amber-600 group-hover:text-white transition">
                <Wrench className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-bold text-[14px] text-gray-800 dark:text-zinc-100">🔧 مصلحة الوسائل والصيانة</h5>
                <p className="text-gray-400 dark:text-zinc-500 text-xs leading-relaxed">تقديم تبليغات عن الأعطال الفنية بالقاعات، صيانة المكيفات، الإنارة بالقوالب، واللواحق البيداغوجية.</p>
              </div>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 group-hover:gap-2 transition mt-4">
              <span>طلب صيانة أو تدبير</span>
              <ArrowRight className="w-4 h-4 scale-x-[-1]" />
            </div>
          </motion.div>

          {/* Service: Studies */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => onOpenRequest('studies')}
            className="group bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-11 h-11 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition">
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-bold text-[14px] text-gray-800 dark:text-zinc-100">📚 مصلحة التدريس والدراسات</h5>
                <p className="text-gray-400 dark:text-zinc-500 text-xs leading-relaxed">طلب تسليم الشهادات المدرسية إثبات تسجيل كشوفات النقاط والمقررات لمتابعة المسار التكويني.</p>
              </div>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 group-hover:gap-2 transition mt-4">
              <span>طلب كشف أو شهادة</span>
              <ArrowRight className="w-4 h-4 scale-x-[-1]" />
            </div>
          </motion.div>

          {/* Service: Labs */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => onOpenRequest('labs')}
            className="group bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-11 h-11 bg-rose-50 dark:bg-rose-950/40 rounded-xl flex items-center justify-center text-rose-600 dark:text-rose-400 group-hover:bg-rose-600 group-hover:text-white transition">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-bold text-[14px] text-gray-800 dark:text-zinc-100">🧪 انشغال المخابر وشبكات IT</h5>
                <p className="text-gray-400 dark:text-zinc-500 text-xs leading-relaxed">الإبلاغ وإثارة الانشغالات حول الأجهزة المخبرية، شبكة الإنترنت التعليمية، أو حزم البرمجيات في الكلية.</p>
              </div>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 group-hover:gap-2 transition mt-4">
              <span>إبلاغ مفرز فني</span>
              <ArrowRight className="w-4 h-4 scale-x-[-1]" />
            </div>
          </motion.div>

          {/* Service: Activities */}
          <motion.div 
            whileHover={{ y: -4 }}
            onClick={() => onOpenRequest('activities')}
            className="group bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition flex flex-col justify-between"
          >
            <div className="space-y-4">
              <div className="w-11 h-11 bg-purple-50 dark:bg-purple-950/40 rounded-xl flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="font-bold text-[14px] text-gray-800 dark:text-zinc-100">🎭 مصلحة الأنشطة الجامعية والرياضة</h5>
                <p className="text-gray-400 dark:text-zinc-500 text-xs leading-relaxed">التسجيل والمشاركة في النوادي العلمية بالكلية، البطولات الرياضية المصاحبة، وتنظيم الفعاليات الأكاديمية.</p>
              </div>
            </div>
            <div className="pt-4 flex items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-400 group-hover:gap-2 transition mt-4">
              <span>طلب ترخيص أو مشاركة</span>
              <ArrowRight className="w-4 h-4 scale-x-[-1]" />
            </div>
          </motion.div>

        </div>
      </div>

      {/* Requests History table */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h4 className="font-bold text-sm text-gray-800 dark:text-zinc-100">📋 أرشيف طلباتي المسجلة</h4>
            <p className="text-gray-400 dark:text-zinc-500 text-xs">مستنداتك وملفات انشغالاتك وتاريخ حالتها المباشرة من الإدارة</p>
          </div>
          
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-450" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="البحث بالكلمة أو وضعية الطلب..."
              className="w-full sm:w-64 pr-9 pl-4 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-100 dark:border-zinc-700 rounded-xl text-xs outline-none focus:bg-white dark:focus:bg-zinc-900 border-dashed"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 dark:bg-zinc-800/50 text-gray-500 dark:text-zinc-400 text-xs font-semibold uppercase">
              <tr>
                <th className="px-5 py-4">الرقم المرجعي</th>
                <th className="px-5 py-4">نوع الخدمة المودعة</th>
                <th className="px-5 py-4">مستوى الاستحقاق/الأولوية</th>
                <th className="px-5 py-4">التفاصيل المقدمة</th>
                <th className="px-5 py-4">وضعية المعاملة</th>
                <th className="px-5 py-4">تاريخ تقديم المعاملة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              {filteredRequests.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/40 dark:hover:bg-zinc-850/20 transition">
                  <td className="px-5 py-4">
                    <span className="font-mono text-xs font-bold bg-gray-100 dark:bg-zinc-800 text-gray-550 px-2 py-1 rounded">
                      #{r.id.substr(-6).toUpperCase()}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-bold text-gray-750 dark:text-zinc-200">
                    {getTypeNameAr(r.type)}
                  </td>
                  <td className="px-5 py-4">
                    {getPriorityBadge(r.priority)}
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-500 dark:text-zinc-400 max-w-xs truncate" title={r.details}>
                    {r.details}
                  </td>
                  <td className="px-5 py-4">
                    {getStatusBadge(r.status)}
                  </td>
                  <td className="px-5 py-4 text-xs text-gray-400 dark:text-zinc-550">
                    {r.date}
                  </td>
                </tr>
              ))}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-450">
                    <Send className="w-10 h-10 mx-auto opacity-30 rotate-[-45deg] mb-3" />
                    <p className="text-sm font-medium">أرشيف معاملاتك خالي حالياً.</p>
                    <p className="text-xs text-gray-400 mt-1">ابدأ بتقديم ومحاكاة طلب جديد لتباشر الكلية مراجعته!</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
