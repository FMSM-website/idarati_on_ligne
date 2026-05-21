/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useTransition } from 'react';
import { 
  GraduationCap, LogOut, Sun, Moon, Loader2, Database, ShieldAlert, Users, 
  Settings, Key, BookOpen, Clock, Layers, HelpCircle, Activity, LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ToastProvider, useToast } from './components/Toast';
import Auth from './components/Auth';
import AdminPanel from './components/AdminPanel';
import UserPanel from './components/UserPanel';
import RequestModal from './components/RequestModal';
import { DBService } from './dbService';
import { UserProfile, AdminRequest, RequestType, RequestPriority } from './types';

function MainApp() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isRequestsLoading, setIsRequestsLoading] = useState(false);
  
  // Theme state
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('idarati_theme') === 'dark';
  });

  // Modal control states
  const [activeService, setActiveService] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const { showToast } = useToast();
  const isCloud = DBService.getIsCloud();

  // Dark/Light Theme toggler
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('idarati_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('idarati_theme', 'light');
    }
  }, [isDark]);

  // Auth monitoring listener
  useEffect(() => {
    const unsub = DBService.onAuthChange((profileUser) => {
      setUser(profileUser);
      setIsAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Requests live synchronization
  useEffect(() => {
    if (!user) {
      setRequests([]);
      return;
    }

    setIsRequestsLoading(true);
    const unsub = DBService.listenRequests(user, (syncedRequests) => {
      setRequests(syncedRequests);
      setIsRequestsLoading(false);
    });

    return () => unsub();
  }, [user]);

  const handleLogout = async () => {
    try {
      await DBService.logout();
      showToast('👋 تم تسجيل الخروج بنجاح، نراك قريباً!', 'info');
    } catch (e: any) {
      showToast('فشل في تسجيل الخروج.', 'error');
    }
  };

  const handleOpenRequest = (service: string) => {
    setActiveService(service);
  };

  const handleCloseRequest = () => {
    setActiveService(null);
  };

  const handleRequestSubmit = async (data: { type: RequestType; priority: RequestPriority; details: string }) => {
    if (!user) return;

    try {
      await DBService.submitRequest({
        userId: user.uid,
        userEmail: user.email,
        userName: user.name,
        userType: user.type,
        type: data.type,
        priority: data.priority,
        details: data.details
      });
      // Submission handles showToast/draft removals inside the Modal or here
      showToast('🎉 تم تسجيل وإرسال طلبك الإداري الموحد بنجاح.', 'success');
    } catch (e: any) {
      showToast('فشل تسجيل الطلب الجديد: ' + e.message, 'error');
      throw e;
    }
  };

  // Loading Screen Spinner
  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-zinc-950 text-gray-800 dark:text-zinc-100 p-4" dir="rtl">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          className="mb-4"
        >
          <GraduationCap className="w-12 h-12 text-indigo-600 dark:text-indigo-400" />
        </motion.div>
        <p className="font-bold text-sm tracking-wide text-gray-600 dark:text-zinc-350">جاري تحميل المنصة الإدارية للكلية...</p>
        <span className="text-[10px] text-gray-400 mt-1">جامعة ورقلة — الفضاء الرقمي</span>
      </div>
    );
  }

  // Not Authenticated -> Show beautiful Auth screen
  if (!user) {
    return (
      <Auth 
        onSuccess={setUser} 
        isDark={isDark} 
        onToggleDark={() => setIsDark(!isDark)} 
      />
    );
  }

  const userInitials = user.name ? user.name.charAt(0) : 'م';

  return (
    <div className="min-h-screen flex flex-col bg-gray-50/60 dark:bg-zinc-950 text-gray-800 dark:text-zinc-100 transition duration-150 relative" dir="rtl">
      
      {/* Upper Navigation Header */}
      <nav className="bg-white dark:bg-zinc-900 border-b border-gray-100 dark:border-zinc-805 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Right section: University Logo Description */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-500/10">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-extrabold text-sm sm:text-base tracking-tight text-gray-900 dark:text-zinc-50">إدارتي أونلاين</span>
                <span className="hidden sm:inline-block mr-2 text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded font-bold border border-indigo-100 dark:border-indigo-900/50">جامعة ورقلة</span>
              </div>
            </div>

            {/* Left section: Controls + User avatar Profile drop */}
            <div className="flex items-center gap-3">
              
              {/* Theme toggle symbol */}
              <button
                type="button"
                id="navbar-theme-btn"
                onClick={() => setIsDark(!isDark)}
                className="p-2 bg-gray-50 dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-xl text-gray-600 dark:text-zinc-300 transition cursor-pointer"
                title="تغيير المظهر"
              >
                {isDark ? <Sun className="w-4.5 h-4.5 text-amber-500" /> : <Moon className="w-4.5 h-4.5" />}
              </button>

              {/* User Identity tag */}
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-zinc-800/40 border border-gray-150 dark:border-zinc-800/80 px-3 py-1.5 rounded-full shadow-2xs select-none">
                <div className="w-7 h-7 bg-indigo-600 dark:bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-black shadow-xs">
                  {userInitials}
                </div>
                
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-extrabold text-gray-800 dark:text-zinc-200 leading-none">{user.name}</p>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold block mt-0.5">
                    {user.type === 'admin' ? '💼 مسير إداري' : user.type === 'teacher' ? '👨‍🏫 أستاذ' : user.type === 'staff' ? '👔 موظف' : '👨‍🎓 طالب'}
                  </span>
                </div>
              </div>

              {/* Secure LogOut */}
              <button
                type="button"
                id="navbar-logout-btn"
                onClick={handleLogout}
                className="p-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-zinc-800 text-rose-600 dark:text-rose-400 hover:text-rose-700 rounded-xl transition cursor-pointer"
                title="تسجيل الخروج"
              >
                <LogOut className="w-4.5 h-4.5 shrink-0" />
              </button>

            </div>

          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={user.uid}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            {user.type === 'admin' ? (
              <AdminPanel 
                requests={requests} 
                isCloud={isCloud} 
              />
            ) : (
              <UserPanel 
                requests={requests} 
                user={user} 
                onOpenRequest={handleOpenRequest} 
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer credits bar */}
      <footer className="bg-white dark:bg-zinc-900 border-t border-gray-100 dark:border-zinc-805 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2">
          <p className="text-xs text-gray-400 dark:text-zinc-500 font-medium">المنصة الشاملة لإدارة الخدمات الإلكترونية والمطالب الإدارية بالتنسيق مع الأمانة العامة للكلية</p>
          <div className="flex justify-center items-center gap-4 text-[10px] text-gray-400 dark:text-zinc-650">
            <span>جامعة قاصدي مرباح ورقلة — الجزائر</span>
            <span>•</span>
            <span>كلية الرياضيات وعلوم المادة</span>
            <span>•</span>
            {isCloud ? (
              <span className="text-emerald-500 font-semibold inline-flex items-center gap-1">⏱️ قاعدة معلومات سحابية متزامنة</span>
            ) : (
              <span className="text-indigo-500 font-semibold inline-flex items-center gap-1">🛡️ وضع حماية البيانات دون إنترنت</span>
            )}
          </div>
        </div>
      </footer>

      {/* New Request Modal dialog overlay */}
      <RequestModal
        isOpen={activeService !== null}
        onClose={handleCloseRequest}
        onSubmit={handleRequestSubmit}
        serviceType={activeService || ''}
        userUid={user.uid}
      />

    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MainApp />
    </ToastProvider>
  );
}
