/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged as fbOnAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Firestore,
  CollectionReference,
  DocumentData,
} from 'firebase/firestore';
import { UserProfile, AdminRequest, RequestStatus, RequestPriority, RequestType } from './types';

// The user-provided Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD4hN6jd1BBoW54CbsfjzZ1yWNVV5rlq2A",
  authDomain: "idarati-ouargla.firebaseapp.com",
  projectId: "idarati-ouargla",
  storageBucket: "idarati-ouargla.firebasestorage.app",
  messagingSenderId: "665727019080",
  appId: "1:665727019080:web:459067799b26cad632907d"
};

let db: Firestore | null = null;
let auth: any = null;
let isUsingCloud = false;

try {
  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  db = getFirestore(app);
  auth = getAuth(app);
  isUsingCloud = true;
  console.log("Firebase initialized successfully on Cloud Mode.");
} catch (error) {
  console.warn("Could not connect to Firebase Cloud. Switching to offline mode automatically.", error);
}

// Global state for Local Fallback (in memory synced to localStorage)
const STORAGE_USER_KEY = 'idarati_auth_user';
const STORAGE_PROFILES_KEY = 'idarati_user_profiles';
const STORAGE_REQUESTS_KEY = 'idarati_requests';

// Initial default requests to populate the system gracefully
const INITIAL_REQUESTS: AdminRequest[] = [
  {
    id: 'req_1',
    userId: 'usr_student1',
    userEmail: 'ali.b@univ-ouargla.dz',
    userName: 'علي بن صالح',
    userType: 'student',
    type: 'school_certificate',
    priority: 'medium',
    details: 'أرجو إعداد شهادة مدرسية للسنة الحالية لتقديمها لملف المنحة الجامعية.',
    status: 'pending',
    date: '2026/05/20',
    createdAt: Date.now() - 3600000 * 2,
  },
  {
    id: 'req_2',
    userId: 'usr_teacher1',
    userEmail: 'k.fouad@univ-ouargla.dz',
    userName: 'د. خالد فؤاد',
    userType: 'teacher',
    type: 'work_certificate',
    priority: 'low',
    details: 'طلب استخراج شهادة عمل من مصلحة الموظفين والأساتذة لتقديمها للبنك.',
    status: 'approved',
    date: '2026/05/19',
    createdAt: Date.now() - 3600000 * 24,
  },
  {
    id: 'req_3',
    userId: 'usr_staff1',
    userEmail: 'm.samia@univ-ouargla.dz',
    userName: 'سامية مخلوف',
    userType: 'staff',
    type: 'maintenance',
    priority: 'high',
    details: 'تعطل مكيف الهواء في القاعة رقم 12 بالكلية، يرجى التدخل الفوري قبل موعد المحاضرات.',
    status: 'rejected',
    date: '2026/05/18',
    createdAt: Date.now() - 3600000 * 48,
  },
  {
    id: 'req_4',
    userId: 'usr_student2',
    userEmail: 'fatima.z@univ-ouargla.dz',
    userName: 'فاطمة الزهراء قاسمي',
    userType: 'student',
    type: 'transcript',
    priority: 'high',
    details: 'كشف نقاط الفصل الأول للسنة الثالثة رياضيات لم يدرج بعد في حسابي بوزارة التعليم العالي، الرجاء تصحيحه.',
    status: 'pending',
    date: '2026/05/21',
    createdAt: Date.now() - 600000,
  }
];

// Helper to initialize Local Storage
const initLocalDB = () => {
  if (!localStorage.getItem(STORAGE_PROFILES_KEY)) {
    const defaultProfiles: Record<string, UserProfile> = {
      'usr_student1': {
        uid: 'usr_student1',
        email: 'ali.b@univ-ouargla.dz',
        name: 'علي بن صالح',
        type: 'student',
        studentId: '2121340567',
        specialty: 'math',
        academicYear: 'L3',
        createdAt: new Date().toISOString()
      },
      'usr_teacher1': {
        uid: 'usr_teacher1',
        email: 'k.fouad@univ-ouargla.dz',
        name: 'د. خالد فؤاد',
        type: 'teacher',
        createdAt: new Date().toISOString()
      },
      'usr_admin': {
        uid: 'usr_admin',
        email: 'admin@univ-ouargla.dz',
        name: 'مدير النظام الفني',
        type: 'admin',
        createdAt: new Date().toISOString()
      }
    };
    localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(defaultProfiles));
  }

  if (!localStorage.getItem(STORAGE_REQUESTS_KEY)) {
    localStorage.setItem(STORAGE_REQUESTS_KEY, JSON.stringify(INITIAL_REQUESTS));
  }
};

initLocalDB();

// Interface for database service functions
export class DBService {
  static getIsCloud(): boolean {
    return isUsingCloud;
  }

  // Auth: onAuthStateChanged wrapper
  static onAuthChange(callback: (user: UserProfile | null) => void): () => void {
    if (isUsingCloud && auth) {
      return fbOnAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
        if (fbUser) {
          try {
            const userDoc = await getDoc(doc(db!, 'users', fbUser.uid));
            if (userDoc.exists()) {
              callback({ uid: fbUser.uid, ...userDoc.data() } as UserProfile);
            } else {
              // Auth exists but profile is missing, check localStorage or create fallback admin
              const profiles = JSON.parse(localStorage.getItem(STORAGE_PROFILES_KEY) || '{}');
              if (profiles[fbUser.uid]) {
                callback(profiles[fbUser.uid]);
              } else {
                // Suffix admin checks or any default role
                const isEmailAdmin = fbUser.email === 'admin@univ-ouargla.dz';
                const newProfile: UserProfile = {
                  uid: fbUser.uid,
                  email: fbUser.email || '',
                  name: fbUser.displayName || fbUser.email?.split('@')[0] || 'مستخدم جديد',
                  type: isEmailAdmin ? 'admin' : 'student',
                  createdAt: new Date().toISOString()
                };
                await setDoc(doc(db!, 'users', fbUser.uid), newProfile);
                callback(newProfile);
              }
            }
          } catch (e) {
            console.error("Firestore fetch error, falling back to local simulation profiles.", e);
            const profiles = JSON.parse(localStorage.getItem(STORAGE_PROFILES_KEY) || '{}');
            if (profiles[fbUser.uid]) {
              callback(profiles[fbUser.uid]);
            } else {
              callback({
                uid: fbUser.uid,
                email: fbUser.email || '',
                name: fbUser.email?.split('@')[0] || 'مستعمل مجهول',
                type: 'student',
                createdAt: new Date().toISOString()
              });
            }
          }
        } else {
          // Check local auth session
          const sessionUser = localStorage.getItem(STORAGE_USER_KEY);
          if (sessionUser) {
            callback(JSON.parse(sessionUser));
          } else {
            callback(null);
          }
        }
      });
    } else {
      // Offline mode: check session
      const getSessionUser = () => {
        const sessionUser = localStorage.getItem(STORAGE_USER_KEY);
        if (sessionUser) {
          callback(JSON.parse(sessionUser));
        } else {
          callback(null);
        }
      };
      
      getSessionUser();
      
      // Return unsubs listen
      const handleStorageChange = (e: StorageEvent) => {
        if (e.key === STORAGE_USER_KEY) {
          getSessionUser();
        }
      };
      window.addEventListener('storage', handleStorageChange);
      return () => window.removeEventListener('storage', handleStorageChange);
    }
  }

  // Auth: Email login
  static async login(email: string, password: string): Promise<UserProfile> {
    if (isUsingCloud && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db!, 'users', cred.user.uid));
        if (userDoc.exists()) {
          const profile = { uid: cred.user.uid, ...userDoc.data() } as UserProfile;
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(profile));
          return profile;
        } else {
          const profile: UserProfile = {
            uid: cred.user.uid,
            email: email,
            name: email.split('@')[0],
            type: email === 'admin@univ-ouargla.dz' ? 'admin' : 'student',
            createdAt: new Date().toISOString()
          };
          localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(profile));
          return profile;
        }
      } catch (error: any) {
        console.warn("Cloud auth login failed. Attempting offline fallback validation.");
        return this.localLogin(email, password);
      }
    } else {
      return this.localLogin(email, password);
    }
  }

  private static localLogin(email: string, password: string): Promise<UserProfile> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const profiles = JSON.parse(localStorage.getItem(STORAGE_PROFILES_KEY) || '{}');
        const userProfile = Object.values(profiles).find((p: any) => p.email.toLowerCase() === email.toLowerCase()) as UserProfile;
        
        if (userProfile) {
          // For demo, accept passwords >= 6 chars
          if (password.length >= 6) {
            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userProfile));
            // Trigger storage event for local tabs
            window.dispatchEvent(new Event('storage'));
            resolve(userProfile);
          } else {
            reject(new Error('كلمة المرور غير صحيحة'));
          }
        } else {
          // Auto register demo admin account to ease testing
          if (email === 'admin@univ-ouargla.dz') {
            const adminProfile: UserProfile = {
              uid: 'usr_admin',
              email: 'admin@univ-ouargla.dz',
              name: 'الإدارة العامة الكلية',
              type: 'admin',
              createdAt: new Date().toISOString()
            };
            const currentProfiles = JSON.parse(localStorage.getItem(STORAGE_PROFILES_KEY) || '{}');
            currentProfiles['usr_admin'] = adminProfile;
            localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(currentProfiles));
            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(adminProfile));
            window.dispatchEvent(new Event('storage'));
            resolve(adminProfile);
          } else {
            reject(new Error('البريد الإلكتروني هذا غير مسجل مسبقاً'));
          }
        }
      }, 600);
    });
  }

  // Auth: Email register
  static async register(email: string, password: string, profileData: Omit<UserProfile, 'uid' | 'createdAt'>): Promise<UserProfile> {
    if (isUsingCloud && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        const newProfile: UserProfile = {
          uid: cred.user.uid,
          email,
          createdAt: new Date().toISOString(),
          ...profileData
        };
        await setDoc(doc(db!, 'users', cred.user.uid), newProfile);
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(newProfile));
        return newProfile;
      } catch (error: any) {
        console.warn("Cloud auth registration failed. Falling back to local profile registration.");
        return this.localRegister(email, password, profileData);
      }
    } else {
      return this.localRegister(email, password, profileData);
    }
  }

  private static localRegister(email: string, password: string, profileData: Omit<UserProfile, 'uid' | 'createdAt'>): Promise<UserProfile> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const profiles = JSON.parse(localStorage.getItem(STORAGE_PROFILES_KEY) || '{}');
        const exists = Object.values(profiles).some((p: any) => p.email.toLowerCase() === email.toLowerCase());
        
        if (exists) {
          reject(new Error('البريد الإلكتروني مسجل بالفعل بالنظام'));
          return;
        }

        const uid = 'usr_' + Math.random().toString(36).substr(2, 9);
        const newProfile: UserProfile = {
          uid,
          email,
          createdAt: new Date().toISOString(),
          ...profileData
        };

        profiles[uid] = newProfile;
        localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(newProfile));
        window.dispatchEvent(new Event('storage'));
        resolve(newProfile);
      }, 700);
    });
  }

  // Auth: Logout
  static async logout(): Promise<void> {
    localStorage.removeItem(STORAGE_USER_KEY);
    if (isUsingCloud && auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.error("SignOut cloud issue", e);
      }
    }
    window.dispatchEvent(new Event('storage'));
  }

  // Requests: Submit a request
  static async submitRequest(request: Omit<AdminRequest, 'id' | 'createdAt' | 'date' | 'status'>): Promise<AdminRequest> {
    const freshRequest: Omit<AdminRequest, 'id'> = {
      ...request,
      status: 'pending',
      date: new Date().toLocaleDateString('ar-DZ'),
      createdAt: Date.now()
    };

    if (isUsingCloud && db) {
      try {
        const docRef = await addDoc(collection(db, 'requests'), freshRequest);
        return { id: docRef.id, ...freshRequest } as AdminRequest;
      } catch (e) {
        console.warn("Firestore collection write failed, writing locally as fallback.", e);
        return this.localSubmitRequest(freshRequest);
      }
    } else {
      return this.localSubmitRequest(freshRequest);
    }
  }

  private static localSubmitRequest(data: Omit<AdminRequest, 'id'>): Promise<AdminRequest> {
    return new Promise((resolve) => {
      const requestsList = JSON.parse(localStorage.getItem(STORAGE_REQUESTS_KEY) || '[]');
      const id = 'req_' + Math.random().toString(36).substr(2, 9);
      const fullRequest: AdminRequest = { id, ...data };
      requestsList.unshift(fullRequest);
      localStorage.setItem(STORAGE_REQUESTS_KEY, JSON.stringify(requestsList));
      // Notify active listeners
      window.dispatchEvent(new CustomEvent('requests_updated', { detail: requestsList }));
      resolve(fullRequest);
    });
  }

  // Requests: Update status
  static async updateStatus(id: string, status: RequestStatus): Promise<void> {
    if (isUsingCloud && db) {
      try {
        await updateDoc(doc(db, 'requests', id), { status });
        return;
      } catch (e) {
        console.warn("Firestore updateDoc status failed, updating locally.", e);
        this.localUpdateStatus(id, status);
      }
    } else {
      this.localUpdateStatus(id, status);
    }
  }

  private static localUpdateStatus(id: string, status: RequestStatus): void {
    const list = JSON.parse(localStorage.getItem(STORAGE_REQUESTS_KEY) || '[]');
    const idx = list.findIndex((r: AdminRequest) => r.id === id);
    if (idx !== -1) {
      list[idx].status = status;
      localStorage.setItem(STORAGE_REQUESTS_KEY, JSON.stringify(list));
      window.dispatchEvent(new CustomEvent('requests_updated', { detail: list }));
    }
  }

  // Real-time listener equivalent for Requests
  static listenRequests(
    user: UserProfile,
    callback: (reqs: AdminRequest[]) => void
  ): () => void {
    if (isUsingCloud && db) {
      let q;
      if (user.type === 'admin') {
        q = query(collection(db, 'requests'), orderBy('createdAt', 'desc'));
      } else {
        q = query(
          collection(db, 'requests'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
      }

      const unsub = onSnapshot(q, (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AdminRequest[];
        callback(list);
      }, (err) => {
        console.error("Firestore listen error, rolling back to offline reactive event system.", err);
        // Fallback inside the snapshot error callback
        this.setupLocalRequestEmitter(user, callback);
      });

      return unsub;
    } else {
      return this.setupLocalRequestEmitter(user, callback);
    }
  }

  private static setupLocalRequestEmitter(
    user: UserProfile,
    callback: (reqs: AdminRequest[]) => void
  ): () => void {
    const getFiltered = () => {
      const all: AdminRequest[] = JSON.parse(localStorage.getItem(STORAGE_REQUESTS_KEY) || '[]');
      let result = all;
      if (user.type !== 'admin') {
        result = all.filter((r) => r.userId === user.uid);
      }
      // Sort newest first
      result.sort((a, b) => b.createdAt - a.createdAt);
      return result;
    };

    callback(getFiltered());

    const handleUpdate = (e: Event) => {
      callback(getFiltered());
    };

    window.addEventListener('requests_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener('requests_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }
}
