/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useTransition } from 'react';
import { 
  Users, CheckCircle2, XCircle, Clock, Search, FileDown, 
  Trash2, Filter, AlertCircle, RefreshCw, BarChart2, Eye, Calendar, Tag, ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { AdminRequest, RequestStatus } from '../types';
import { DBService } from '../dbService';
import { useToast } from './Toast';

interface AdminPanelProps {
  requests: AdminRequest[];
  isCloud: boolean;
}

export default function AdminPanel({ requests, isCloud }: AdminPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<RequestStatus | 'all'>('all');
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  // Handle request status update
  const handleUpdateStatus = (id: string, newStatus: RequestStatus) => {
    startTransition(async () => {
      try {
        await DBService.updateStatus(id, newStatus);
        const statusMapAr = { approved: 'مقبول بنجاح', rejected: 'مرفوض إدارياً' };
        showToast(`تم تعديل حالة الطلب بنجاح إلى: ${statusMapAr[newStatus]}`, 'success');
      } catch (e: any) {
        showToast('فشل تعديل حالة الطلب: ' + e.message, 'error');
      }
    });
  };

  // Convert requests array type to display localized strings
  const getTypeNameAr = (type: string) => {
    const map: Record<string, string> = {
      work_certificate: '📄 شهادة عمل',
      school_certificate: '🎓 شهادة مدرسية',
      transcript: '📊 كشف نقاط بيداغوجي',
      maintenance: '🔧 صيانة تجهيزات فرعية',
      lab_issue: '🧪 انشغال في المخابر والشبكات',
      activity: '🎭 نشاط بيداغوجي / ثقافي'
    };
    return map[type] || type;
  };

  const getUserRoleNameAr = (role: string) => {
    const map: Record<string, string> = {
      student: '👨‍🎓 طالب كلي',
      teacher: '👨‍🏫 أستاذ في الكلية',
      staff: '👔 موظف إداري',
      admin: '💼 مسير النظام'
    };
    return map[role] || role;
  };

  // Count helper statistics
  const totalCount = requests.length;
  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'approved').length;
  const rejectedCount = requests.filter(r => r.status === 'rejected').length;

  // Filter requests based on search text and selected group
  const filteredRequests = requests.filter(r => {
    const matchSearch = 
      r.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchStatus = statusFilter === 'all' ? true : r.status === statusFilter;
    
    return matchSearch && matchStatus;
  });

  // Export database contents into an Excel compatible UTF-8 CSV
  const handleExportCSV = () => {
    if (requests.length === 0) {
      showToast('لا توجد طلبات لتصديرها حالياً.', 'warning');
      return;
    }
    
    const headers = ['معرف الطلب', 'المستخدم طالب الخدمة', 'البريد الجامعي', 'الصفة', 'نوع الطلب', 'الأولوية', 'التفاصيل', 'الوضعية', 'تاريخ المعاملة'];
    const rows = requests.map(r => [
      r.id.toUpperCase(), r.userName, r.userEmail, getUserRoleNameAr(r.userType),
      getTypeNameAr(r.type), r.priority === 'high' ? 'عاجلة جداً' : r.priority === 'medium' ? 'متوسطة' : 'عادية',
      r.details.replace(/\n/g, ' '), r.status === 'approved' ? 'مقبول' : r.status === 'rejected' ? 'مرفوض' : 'قيد الدراسة والانتظار',
      r.date
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `idarati_all_requests_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast('📥 تم تصدير واستخراج قاعدة البيانات بصيغة CSV بنجاح.', 'success');
  };

  // Pie chart config for status distribution
  const chartData = [
    { name: '⏳ قيد المعالجة', value: pendingCount, color: '#f59e0b' },
    { name: '✅ مقبولة', value: approvedCount, color: '#10b981' },
    { name: '❌ مرفوضة', value: rejectedCount, color: '#ef4444' }
  ].filter(item => item.value > 0);

  return (
    <div className="space-y-6 direction-rtl" dir="rtl">
      
      {/* Search and control Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 p-5 rounded-2xl shadow-xs">
        <div>
          <h3 className="text-xl font-bold text-gray-800 dark:text-zinc-100 flex items-center gap-2">
            <span>⚙️ لوحة تسيير الكلية والمطالب</span>
            {isCloud ? (
              <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-100">سحابي Live</span>
            ) : (
              <span className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-100">محاكاة محلية</span>
            )}
          </h3>
          <p className="text-gray-500 dark:text-zinc-400 text-xs mt-1">تحديث آني فوري لسير وتوزيع المعاملات الصادرة بالكلية</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="absolute right-3.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="البحث بالاسم، المعرف، البريد..."
              className="w-full sm:w-64 pr-10 pl-4 py-2 bg-gray-50 dark:bg-zinc-800 border border-gray-100 dark:border-zinc-700 rounded-xl text-xs outline-none text-gray-800 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <button
            type="button"
            id="export-csv-btn"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-500/10 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>تصدير البيانات</span>
          </button>
        </div>
      </div>

      {/* Grid of Interactive Quick Stats & Doughnut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Interactive Stats Panel (7/12) */}
        <div className="lg:col-span-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div 
            onClick={() => setStatusFilter('all')}
            className={`p-5 rounded-2xl border transition shadow-xs cursor-pointer flex flex-col justify-between h-32 ${
              statusFilter === 'all'
                ? 'border-indigo-500 bg-indigo-50/20 dark:bg-indigo-950/25'
                : 'border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-gray-300 dark:hover:border-zinc-700'
            }`}
          >
            <div className="flex justify-between items-start">
              <span className="text-gray-500 dark:text-zinc-400 text-xs font-semibold">إجمالي الطلبات</span>
              <div className="p-1.5 bg-indigo-100 dark:bg-indigo-950 rounded-lg text-indigo-600 dark:text-indigo-400">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 font-mono mt-2">{totalCount}</p>
          </div>

          <div 
            onClick={() => setStatusFilter('pending')}
            className={`p-5 rounded-2xl border transition shadow-xs cursor-pointer flex flex-col justify-between h-32 ${
              statusFilter === 'pending'
                ? 'border-amber-500 bg-amber-50/20 dark:bg-amber-950/25'
                : 'border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-gray-300 dark:hover:border-zinc-700'
            }`}
          >
            <div className="flex justify-between items-start">
              <span className="text-gray-500 dark:text-zinc-400 text-xs font-semibold">قيد المعالجة</span>
              <div className="p-1.5 bg-amber-100 dark:bg-amber-950 rounded-lg text-amber-600 dark:text-amber-400">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-amber-500 dark:text-amber-400 font-mono mt-2">{pendingCount}</p>
          </div>

          <div 
            onClick={() => setStatusFilter('approved')}
            className={`p-5 rounded-2xl border transition shadow-xs cursor-pointer flex flex-col justify-between h-32 ${
              statusFilter === 'approved'
                ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/25'
                : 'border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-gray-300 dark:hover:border-zinc-700'
            }`}
          >
            <div className="flex justify-between items-start">
              <span className="text-gray-500 dark:text-zinc-400 text-xs font-semibold">المقبولة</span>
              <div className="p-1.5 bg-emerald-100 dark:bg-emerald-950 rounded-lg text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-emerald-500 dark:text-emerald-400 font-mono mt-2">{approvedCount}</p>
          </div>

          <div 
            onClick={() => setStatusFilter('rejected')}
            className={`p-5 rounded-2xl border transition shadow-xs cursor-pointer flex flex-col justify-between h-32 ${
              statusFilter === 'rejected'
                ? 'border-rose-500 bg-rose-50/20 dark:bg-rose-950/25'
                : 'border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-gray-300 dark:hover:border-zinc-700'
            }`}
          >
            <div className="flex justify-between items-start">
              <span className="text-gray-500 dark:text-zinc-400 text-xs font-semibold">المرفوضة</span>
              <div className="p-1.5 bg-rose-100 dark:bg-rose-950 rounded-lg text-rose-600 dark:text-rose-400">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-rose-500 dark:text-rose-400 font-mono mt-2">{rejectedCount}</p>
          </div>

          {/* Guidelines info block inside stats */}
          <div className="col-span-2 lg:col-span-4 p-5 bg-indigo-900 text-white rounded-2xl border border-indigo-950 shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-indigo-200">الدليل التفاعلي:</h4>
              <p className="text-xs text-indigo-100/90 leading-relaxed">
                يمكنك الضغط على أي بطاقة إيجازية بالأعلى لفلترة وتصفية جدول الطلبات الإدارية السفلي بشكل فوري وسلسل!
              </p>
            </div>
            <BarChart2 className="w-12 h-12 text-indigo-400 opacity-50 shrink-0 select-none mr-4" />
          </div>

        </div>

        {/* Dynamic Pie Chart (5/12) */}
        <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="border-b border-gray-50 dark:border-zinc-800 pb-2 mb-2">
            <h4 className="text-xs font-bold text-gray-700 dark:text-zinc-300">📈 توزيع الطلبات حسب وضعية المعالجة</h4>
          </div>
          <div className="w-full h-44 flex items-center justify-center">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={65}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} طلب`]} />
                  <Legend 
                    verticalAlign="bottom" 
                    height={36} 
                    iconType="circle" 
                    wrapperStyle={{ fontSize: '10px', direction: 'rtl' }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-400 text-xs py-10">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <span>لا توجد بيانات كافية لرسم المخطط البياني حالياً.</span>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Main Request Control List */}
      <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-indigo-600" />
            <h4 className="font-bold text-sm text-gray-800 dark:text-zinc-200">
              جدول المعاملات الواردة: {statusFilter === 'all' ? 'الكل' : statusFilter === 'approved' ? 'المقبولة' : statusFilter === 'rejected' ? 'المرفوضة' : 'قيد المعالجة'}
            </h4>
          </div>
          <span className="text-xs bg-indigo-50 dark:bg-zinc-800 text-indigo-700 dark:text-zinc-300 font-bold px-2.5 py-1 rounded-full">
            المطابقة: {filteredRequests.length} معاملة
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-gray-50/80 dark:bg-zinc-800/80 text-gray-500 dark:text-zinc-400 text-xs font-semibold uppercase border-b border-gray-100 dark:border-zinc-850">
              <tr>
                <th className="px-5 py-4">معرف المعاملة</th>
                <th className="px-5 py-4">المستكلف بالطلب</th>
                <th className="px-5 py-4">النوع الإداري</th>
                <th className="px-5 py-4">التفاصيل والانشغال</th>
                <th className="px-5 py-4">الأولوية</th>
                <th className="px-5 py-4">تاريخ المعاملة</th>
                <th className="px-5 py-4 text-center">الإجراء الفني</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              <AnimatePresence mode="popLayout">
                {filteredRequests.map((r) => {
                  let prioColor = 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
                  let prioText = 'عادية';

                  if (r.priority === 'high') {
                    prioColor = 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/40';
                    prioText = '🔴 عاجلة';
                  } else if (r.priority === 'medium') {
                    prioColor = 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40';
                    prioText = '🟡 متوسطة';
                  }

                  return (
                    <motion.tr
                      key={r.id}
                      id={`req-row-${r.id}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                      className="hover:bg-gray-50/50 dark:hover:bg-zinc-850/40 transition"
                    >
                      {/* Short ID */}
                      <td className="px-5 py-4 shrink-0">
                        <span className="font-mono text-xs font-bold text-gray-400 dark:text-zinc-500 bg-gray-100 dark:bg-zinc-800 px-2 py-1 rounded">
                          #{r.id.substr(-6).toUpperCase()}
                        </span>
                      </td>

                      {/* User Info */}
                      <td className="px-5 py-4">
                        <div className="font-bold text-gray-800 dark:text-zinc-100 leading-tight flex items-center gap-1">
                          <span>{r.userName}</span>
                          <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded font-normal">
                            {r.userType === 'student' ? 'طالب' : r.userType === 'teacher' ? 'أستاذ' : 'موظف'}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-400 dark:text-zinc-500 font-mono mt-0.5" dir="ltr">{r.userEmail}</div>
                      </td>

                      {/* Request Type */}
                      <td className="px-5 py-4">
                        <span className="font-medium text-xs text-gray-700 dark:text-zinc-300">
                          {getTypeNameAr(r.type)}
                        </span>
                      </td>

                      {/* Request Details */}
                      <td className="px-5 py-4 max-w-xs xl:max-w-md">
                        <p className="text-xs text-gray-600 dark:text-zinc-400 leading-relaxed truncate" title={r.details}>
                          {r.details}
                        </p>
                      </td>

                      {/* Priority */}
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${prioColor}`}>
                          {prioText}
                        </span>
                      </td>

                      {/* Localized Date string */}
                      <td className="px-5 py-4 text-xs text-gray-400 dark:text-zinc-500">
                        {r.date}
                      </td>

                      {/* Status & Change Buttons */}
                      <td className="px-5 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {r.status === 'pending' ? (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                id={`approve-btn-${r.id}`}
                                onClick={() => handleUpdateStatus(r.id, 'approved')}
                                className="flex items-center gap-1 py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>قبول</span>
                              </button>
                              <button
                                type="button"
                                id={`reject-btn-${r.id}`}
                                onClick={() => handleUpdateStatus(r.id, 'rejected')}
                                className="flex items-center gap-1 py-1 px-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>رفض</span>
                              </button>
                            </div>
                          ) : (
                            <span className={`text-xs font-bold px-3 py-1 rounded-lg ${
                              r.status === 'approved' 
                                ? 'bg-emerald-100/70 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' 
                                : 'bg-rose-100/70 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400'
                            }`}>
                              {r.status === 'approved' ? '✅ مقبول' : '❌ مرفوض'}
                            </span>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-400 dark:text-zinc-500">
                    <Search className="w-10 h-10 mx-auto opacity-30 mb-3" />
                    <p className="text-sm font-medium">لا توجد سجلات مطابقة في الوقت الراهن.</p>
                    <p className="text-xs mt-1">تأكد من تعديل فلاتر التصفية أو إدخال كلمة بحث صحيحة.</p>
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
