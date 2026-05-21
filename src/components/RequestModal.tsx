/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useTransition } from 'react';
import { X, Send, AlertTriangle, Paperclip, CheckCircle, FileUp, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useToast } from './Toast';
import { RequestPriority, RequestType } from '../types';

interface RequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { type: RequestType; priority: RequestPriority; details: string }) => Promise<void>;
  serviceType: string;
  userUid: string;
}

export default function RequestModal({ isOpen, onClose, onSubmit, serviceType, userUid }: RequestModalProps) {
  const [requestType, setRequestType] = useState<RequestType>('school_certificate');
  const [priority, setPriority] = useState<RequestPriority>('medium');
  const [details, setDetails] = useState('');
  
  // Custom draft indicators and file uploads
  const [draftStatus, setDraftStatus] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isSubmitPending, startSubmitTransition] = useTransition();

  const { showToast } = useToast();

  // Reset standard choices depending on the service/department category
  useEffect(() => {
    if (!isOpen) return;

    if (serviceType === 'users') {
      setRequestType('work_certificate');
    } else if (serviceType === 'maintenance') {
      setRequestType('maintenance');
    } else if (serviceType === 'studies') {
      setRequestType('school_certificate');
    } else if (serviceType === 'labs') {
      setRequestType('lab_issue');
    } else if (serviceType === 'activities') {
      setRequestType('activity');
    }

    // Try to load any previously saved drafts for this user & service type
    const draftKey = `idarati_draft_${userUid}_${serviceType}`;
    const savedDraft = localStorage.getItem(draftKey);
    if (savedDraft) {
      setDetails(savedDraft);
      setDraftStatus('📝 تم استعادة المسودة المحفوظة تلقائياً');
    } else {
      setDetails('');
      setDraftStatus('');
    }
    
    setSelectedFile(null);
  }, [isOpen, serviceType, userUid]);

  // Handle auto-saving drafts into LocalStorage on typing change
  const handleDetailsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setDetails(val);

    const draftKey = `idarati_draft_${userUid}_${serviceType}`;
    if (val.trim().length > 5) {
      localStorage.setItem(draftKey, val);
      setDraftStatus('💾 تم حفظ التعديلات كمسودة تلقائية');
    } else {
      localStorage.removeItem(draftKey);
      setDraftStatus('');
    }
  };

  // Simulating drag and drop actions
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      handleFileSelected(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelected(e.target.files[0]);
    }
  };

  const handleFileSelected = (file: File) => {
    const limitBytes = 5 * 1024 * 1024; // 5MB
    if (file.size > limitBytes) {
      showToast('❌ عذراً! حجم الملف المختار يتخطى الحد الأقصى المسموح به (5 ميجابايت).', 'error');
      return;
    }
    setSelectedFile(file);
    showToast(`تم إرفاق الملف بنجاح: ${file.name}`, 'info');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!requestType) {
      showToast('يرجى تحديد نوع الطلب الإداري أولاً.', 'warning');
      return;
    }

    if (details.trim().length < 15) {
      showToast('يرجى كتابة تفاصيل الطلب بشكل يوضح الغرض (15 حرفاً على الأقل).', 'warning');
      return;
    }

    startSubmitTransition(async () => {
      try {
        await onSubmit({
          type: requestType,
          priority,
          details: details.trim()
        });
        
        // Remove the draft since the submission is successful
        const draftKey = `idarati_draft_${userUid}_${serviceType}`;
        localStorage.removeItem(draftKey);
        
        onClose();
      } catch (err: any) {
        showToast('فشل في إرسال الطلب، يرجى ملء التفاصيل بشكل صحيح.', 'error');
      }
    });
  };

  const charCount = details.length;

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="request-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs direction-rtl" dir="rtl">
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-805 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-55/40 dark:bg-zinc-950/20">
              <div>
                <h4 className="font-bold text-lg text-gray-800 dark:text-zinc-100">
                  {serviceType === 'users' && '📄 طلب وثيقة إدارية'}
                  {serviceType === 'maintenance' && '🔧 تبليغ طلب صيانة'}
                  {serviceType === 'studies' && '📚 طلب بيداغوجي / وثائق دراسة'}
                  {serviceType === 'labs' && '🧪 تقرير انشغال مخبر وبنية تحتية'}
                  {serviceType === 'activities' && '🎭 ترشح للأنشطة والنوادي'}
                </h4>
                <p className="text-gray-400 dark:text-zinc-500 text-xs mt-0.5">يرجى ملء الاستمارة ومراجعة وضعيتها الفورية لاحقاً</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 bg-gray-100 hover:bg-gray-250 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-full text-gray-450 hover:text-gray-700 dark:text-zinc-300 dark:hover:text-zinc-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form scrollable content */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
              
              {/* Request Type Selector according to office type */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-600 dark:text-zinc-400">نوع الطلب / المستند المراد استخراجه</label>
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as RequestType)}
                  className="w-full px-3.5 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-100 dark:border-zinc-700 rounded-xl text-sm text-gray-800 dark:text-zinc-100 focus:bg-white dark:focus:bg-zinc-900 focus:ring-1 focus:ring-indigo-500 outline-none font-medium"
                  required
                >
                  {serviceType === 'users' && (
                    <>
                      <option value="work_certificate">📄 شهادة عمل رسمية</option>
                      <option value="activity">🛡️ ترخيص لمهمة منسوبة</option>
                    </>
                  )}
                  {serviceType === 'studies' && (
                    <>
                      <option value="school_certificate">🎓 شهادة مدرسية إثبات تسجيل</option>
                      <option value="transcript">📊 كشف نقاط بيداغوجي رسمي</option>
                    </>
                  )}
                  {serviceType === 'maintenance' && (
                    <option value="maintenance">🔧 تبليغ شكوى صيانة أجهزة / تجهيز فرعي</option>
                  )}
                  {serviceType === 'labs' && (
                    <option value="lab_issue">🧪 إشعار انشغال فني أو برامجي بالمخبر</option>
                  )}
                  {serviceType === 'activities' && (
                    <option value="activity">🎭 طلب تأطير / تخليد نادي جامعي معتمد</option>
                  )}
                </select>
              </div>

              {/* Priority Pills */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-600 dark:text-zinc-400">درجة الاستعجال والأولوية</label>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPriority('low')}
                    className={`py-2 px-3 border rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      priority === 'low'
                        ? 'border-emerald-500 bg-emerald-50/20 text-emerald-700 dark:text-emerald-400 dark:bg-emerald-950/25'
                        : 'border-gray-150 hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-zinc-850 text-gray-500 dark:text-zinc-350'
                    }`}
                  >
                    <span>🟢 عادية</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('medium')}
                    className={`py-2 px-3 border rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      priority === 'medium'
                        ? 'border-amber-500 bg-amber-50/20 text-amber-700 dark:text-amber-400 dark:bg-amber-950/25'
                        : 'border-gray-150 hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-zinc-850 text-gray-500 dark:text-zinc-350'
                    }`}
                  >
                    <span>🟡 متوسطة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriority('high')}
                    className={`py-2 px-3 border rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      priority === 'high'
                        ? 'border-rose-500 bg-rose-50/20 text-rose-700 dark:text-rose-400 dark:bg-rose-950/25'
                        : 'border-gray-150 hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-zinc-850 text-gray-500 dark:text-zinc-350'
                    }`}
                  >
                    <span>🔴 عاجلة جداً</span>
                  </button>
                </div>
              </div>

              {/* Details Textarea */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <label className="font-bold text-gray-600 dark:text-zinc-400">تفاصيل الطلب ومبررات المصلحة</label>
                  <span className={`font-mono text-[10px] ${charCount > 450 ? 'text-rose-500' : 'text-gray-400'}`}>
                    {charCount} / 500 حرف
                  </span>
                </div>
                <textarea
                  value={details}
                  onChange={handleDetailsChange}
                  maxLength={500}
                  rows={4}
                  placeholder="الصف والبيانات الأكاديمية والسبب، أو الغرض الكامل من تقديم هذا الطلب..."
                  className="w-full px-3.5 py-3 bg-gray-50 dark:bg-zinc-800 border border-gray-100 dark:border-zinc-700 rounded-xl text-sm focus:bg-white dark:focus:bg-zinc-900 focus:ring-1 focus:ring-indigo-500 outline-none text-gray-800 dark:text-zinc-100 resize-none leading-relaxed"
                  required
                />
                <div className="flex justify-between items-center mt-1 text-[11px]">
                  <span className="text-gray-400 font-medium block">
                    {draftStatus}
                  </span>
                </div>
              </div>

              {/* Simulated Premium Drag n Drop file upload */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-600 dark:text-zinc-400">وثائق داعمة وملحقات (اختياري)</label>
                
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-5 text-center transition relative ${
                    dragActive 
                      ? 'border-indigo-500 bg-indigo-50/10' 
                      : selectedFile 
                        ? 'border-emerald-400 bg-emerald-55/5 dark:bg-emerald-950/5' 
                        : 'border-gray-200 dark:border-zinc-800 hover:border-gray-350'
                  }`}
                >
                  <input
                    type="file"
                    id="file-attachment"
                    onChange={handleFileInput}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    className="hidden"
                  />
                  
                  {selectedFile ? (
                    <div className="flex flex-col items-center justify-center gap-1 text-xs">
                      <CheckCircle className="w-8 h-8 text-emerald-500 mb-1" />
                      <p className="font-bold text-gray-800 dark:text-zinc-200">{selectedFile.name}</p>
                      <p className="text-gray-400">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB — مستند سليم</p>
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        className="text-rose-500 mt-2 hover:underline font-bold bg-transparent border-none outline-none"
                      >
                        إلغاء الملف المرفق
                      </button>
                    </div>
                  ) : (
                    <label htmlFor="file-attachment" className="cursor-pointer flex flex-col items-center justify-center gap-1">
                      <FileUp className="w-8 h-8 text-indigo-500/80 mb-1 animate-bounce" />
                      <p className="font-bold text-xs text-gray-700 dark:text-zinc-300">سحب وإفلات الملف أو تصفحه محلياً</p>
                      <p className="text-[10px] text-gray-400 dark:text-zinc-500">الملفات المدعومة: PDF, Word, صور (الحد الأقصى: 5 ميجابايت)</p>
                    </label>
                  )}
                </div>
              </div>

              {/* Buttons panel footer */}
              <div className="pt-4 border-t border-gray-100 dark:border-zinc-800 flex gap-3">
                <button
                  type="submit"
                  id="modal-submit-btn"
                  disabled={isSubmitPending}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl transition shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                >
                  {isSubmitPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جاري إرسال المعاملة...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 shrink-0" />
                      <span>إرسال الطلب بشكل موحد</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  id="modal-cancel-btn"
                  onClick={onClose}
                  className="w-24 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-700 dark:text-zinc-300 font-bold py-3 px-4 rounded-xl transition cursor-pointer"
                >
                  إلغاء
                </button>
              </div>

            </form>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
