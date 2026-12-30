import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Home,
  Receipt,
  Star,
  Tag,
  User as UserIcon,
} from 'lucide-react';
import { AktivitasScreen } from './components/AktivitasScreen';
import { AkunScreen } from './components/AkunScreen';
import { BrandMark } from './components/BrandMark';
import { ChatScreen } from './components/ChatScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeScreen } from './components/HomeScreen';
import { MaRideFooter, type MaRideNavTarget } from './components/MaRideFooter';
import { OrderChatModal } from './components/OrderChatModal';
import { OrderModal, type OrderPrefill } from './components/OrderModal';
import { QrisInfoModal } from './components/QrisInfoModal';
import { SplashScreen } from './components/SplashScreen';
import { SuccessModal } from './components/SuccessModal';
import { TarifScreen } from './components/TarifScreen';
import { UlasanScreen } from './components/UlasanScreen';
import { formatRupiah, isAdminEmail } from './lib/constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutAccount,
  testConnection,
} from './lib/firebase';
import { ensureBuyerAuth } from './lib/paymentProof';
import {
  isSfxMuted,
  playChime,
  sendBrowserNotification,
  setSfxMuted,
} from './lib/sfx';
import { sendOrderTelegramNotification } from './lib/telegram';
import type {
  DriverApplicationRecord,
  DriverRecord,
  OpenTripRecord,
  OrderRecord,
  OrderStage,
  PartnerSkill,
  QrisPaymentStatus,
  ReviewRecord,
  ServiceId,
  TabName,
} from './types';

// Lazy-loaded secondary screens for smaller initial bundle
const DriverBoardScreen = lazy(() =>
  import('./components/DriverBoardScreen').then((m) => ({
    default: m.DriverBoardScreen,
  }))
);
const OpenTripScreen = lazy(() =>
  import('./components/OpenTripScreen').then((m) => ({
    default: m.OpenTripScreen,
  }))
);
const ServiceCatalogScreen = lazy(() =>
  import('./components/ServiceCatalogScreen').then((m) => ({
    default: m.ServiceCatalogScreen,
  }))
);
const TravelServiceScreen = lazy(() =>
  import('./components/TravelServiceScreen').then((m) => ({
    default: m.TravelServiceScreen,
  }))
);

const LOCAL_ORDERS_KEY = 'maride_local_orders';
const PROFILE_NAME_KEY = 'maride_nama';
const PROFILE_PHONE_KEY = 'maride_wa';
const DARK_MODE_KEY = 'maride_dark';
const ORDER_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_QRIS_IMAGE_URL = '/qris-maride.jpg';

function buildOrderExpireAtTimestamp(): Timestamp {
  return Timestamp.fromMillis(Date.now() + ORDER_TTL_MS);
}

function getRequiredSkillForService(serviceName: string): PartnerSkill | null {
  const s = (serviceName || '').toLowerCase();
  if (s.includes('mobil') || s.includes('car') || s.includes('travel')) {
    return 'driver_mobil';
  }
  if (
    s.includes('service motor') ||
    s.includes('servis motor') ||
    s.includes('bengkel') ||
    s.includes('mekanik')
  ) {
    return 'service_motor';
  }
  if (
    s.includes('service hp') ||
    s.includes('servis hp') ||
    s.includes('teknisi hp') ||
    s.includes('lcd') ||
    s.includes('baterai') ||
    s.includes('software hp') ||
    s.includes('hp')
  ) {
    return 'service_hp';
  }
  if (
    s.includes('open trip') ||
    s.includes('trip') ||
    s.includes('wisata') ||
    s.includes('pendakian') ||
    s.includes('bromo')
  ) {
    return 'open_trip';
  }
  if (
    s.includes('ojek') ||
    s.includes('motor') ||
    s.includes('makanan') ||
    s.includes('belanja') ||
    s.includes('jastip') ||
    s.includes('anjem')
  ) {
    return 'driver_motor';
  }
  return null;
}

function isOrderWaitingQrisApproval(order: OrderRecord): boolean {
  return (
    (order.paymentMethod || '').toLowerCase() === 'qris' &&
    order.qrisPaymentStatus !== 'verified'
  );
}

function readLocalOrders(): OrderRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalOrders(orders: OrderRecord[]): void {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders.slice(0, 30)));
  } catch {
    // ignore storage quota errors
  }
}

function hasPromptedReview(orderId: string): boolean {
  try {
    return sessionStorage.getItem(`maride_review_prompted_${orderId}`) === '1';
  } catch {
    return false;
  }
}

function markReviewPrompted(orderId: string): void {
  try {
    sessionStorage.setItem(`maride_review_prompted_${orderId}`, '1');
  } catch {
    // ignore storage errors
  }
}

function docToOrder(data: Record<string, unknown>, id: string): OrderRecord {
  const created = data.createdAt;
  const createdAtMs =
    created instanceof Timestamp ? created.toMillis() : Date.now();
  return {
    orderId: String(data.orderId || id),
    ownerUid: String(data.ownerUid || ''),
    customerName: String(data.customerName || ''),
    phone: String(data.phone || ''),
    sosmed: String(data.sosmed || ''),
    serviceName: String(data.serviceName || ''),
    pickupAddress: String(data.pickupAddress || ''),
    destination: String(data.destination || '-'),
    pickupTime: String(data.pickupTime || 'Segera'),
    distanceKm: Number(data.distanceKm || 0),
    mapsLink: String(data.mapsLink || ''),
    notes: String(data.notes || ''),
    estimatedPrice: String(data.estimatedPrice || 'Menunggu Tarif Admin'),
    priceRaw: Number(data.priceRaw || 0),
    adminFee: Number(data.adminFee || 0),
    driverPayout: Number(data.driverPayout || 0),
    paymentMethod:
      typeof data.paymentMethod === 'string' ? data.paymentMethod : undefined,
    qrisPaymentStatus:
      data.qrisPaymentStatus === 'verified' ||
      data.qrisPaymentStatus === 'buyer_claimed' ||
      data.qrisPaymentStatus === 'unpaid'
        ? (data.qrisPaymentStatus as QrisPaymentStatus)
        : undefined,
    qrisClaimedAtMs:
      typeof data.qrisClaimedAtMs === 'number' ? data.qrisClaimedAtMs : undefined,
    qrisVerifiedAtMs:
      typeof data.qrisVerifiedAtMs === 'number' ? data.qrisVerifiedAtMs : undefined,
    qrisVerifiedByUid:
      typeof data.qrisVerifiedByUid === 'string'
        ? data.qrisVerifiedByUid
        : undefined,
    status: (data.status as OrderRecord['status']) || 'MENUNGGU DRIVER',
    stage: (data.stage as OrderStage) || 'WAIT',
    driverUid: String(data.driverUid || ''),
    driverName: String(data.driverName || '-'),
    completedAt: String(data.completedAt || ''),
    createdAtMs,
    source: 'cloud',
  };
}

function MainApp() {
  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDriver, setIsDriver] = useState(false);
  const [isDriverSuspended, setIsDriverSuspended] = useState(false);
  const [driverSkills, setDriverSkills] = useState<PartnerSkill[]>([]);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DARK_MODE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [sfxMutedState, setSfxMutedState] = useState<boolean>(() => isSfxMuted());
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const [localName, setLocalName] = useState<string>(() => {
    try {
      return localStorage.getItem(PROFILE_NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [localPhone, setLocalPhone] = useState<string>(() => {
    try {
      return localStorage.getItem(PROFILE_PHONE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [cloudOrders, setCloudOrders] = useState<OrderRecord[]>([]);
  const [allDriverOrders, setAllDriverOrders] = useState<OrderRecord[]>([]);
  const [localOrders, setLocalOrders] = useState<OrderRecord[]>(() => readLocalOrders());
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [drivers, setDrivers] = useState<DriverRecord[]>([]);
  const [driverApplications, setDriverApplications] = useState<DriverApplicationRecord[]>([]);
  const [openTrips, setOpenTrips] = useState<OpenTripRecord[]>([]);

  // Order Modal
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [orderService, setOrderService] = useState<ServiceId>('Ojek Motor');
  const [orderPrefill, setOrderPrefill] = useState<OrderPrefill | null>(null);
  const [serviceCatalogCategory, setServiceCatalogCategory] = useState<
    'all' | 'hp' | 'motor'
  >('all');

  // Success Modal
  const [successInfo, setSuccessInfo] = useState<{
    open: boolean;
    orderId: string;
    priceRaw: number;
    waText: string;
    savedToCloud: boolean;
  }>({ open: false, orderId: '', priceRaw: 0, waText: '', savedToCloud: false });

  // Review Modal
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewPrefill, setReviewPrefill] = useState<{ orderId: string; serviceName: string }>({
    orderId: '',
    serviceName: '',
  });

  // Order Room Chat Modal & Unread Badge Counter
  const [chatOrder, setChatOrder] = useState<OrderRecord | null>(null);
  const [qrisInfoOrder, setQrisInfoOrder] = useState<OrderRecord | null>(null);
  const [unreadChatByOrderId, setUnreadChatByOrderId] = useState<Record<string, number>>({});
  const openChatOrderIdRef = useRef<string | null>(null);
  const chatSeenRef = useRef<Record<string, Set<string>>>({});
  const chatInitRef = useRef<Record<string, boolean>>({});

  // Global Incoming Order Notif Refs (Driver & Admin)
  const seenIncomingOrderIdsRef = useRef<Set<string>>(new Set());
  const incomingInitializedRef = useRef(false);
  const activeTabRef = useRef<TabName>('home');

  useEffect(() => {
    openChatOrderIdRef.current = chatOrder?.orderId ?? null;
  }, [chatOrder]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const handleOpenChat = useCallback((order: OrderRecord) => {
    setUnreadChatByOrderId((prev) => {
      if (!prev[order.orderId]) return prev;
      const next = { ...prev };
      delete next[order.orderId];
      return next;
    });
    setChatOrder(order);
  }, []);

  const handleOpenQris = useCallback((order: OrderRecord) => {
    setQrisInfoOrder(order);
  }, []);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const prevStageRef = useRef<Record<string, OrderStage>>({});

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const isAdmin = useMemo(() => {
    return Boolean(user && !user.isAnonymous && isAdminEmail(user.email));
  }, [user]);

  const canManageTrips = useMemo(() => {
    return isAdmin || (isDriver && driverSkills.includes('open_trip'));
  }, [isAdmin, isDriver, driverSkills]);

  const sendOrderChatNotice = useCallback(
    async (order: OrderRecord, text: string) => {
      if (!user || order.source !== 'cloud') return;
      const role = isAdmin ? 'admin' : 'driver';
      const senderName =
        (order.driverName && order.driverName !== '-' ? order.driverName : '') ||
        user.displayName ||
        (isAdmin ? 'Admin MaRide' : 'Driver MaRide');
      try {
        await addDoc(collection(db, 'orders', order.orderId, 'messages'), {
          orderId: order.orderId,
          senderUid: user.uid,
          senderRole: role,
          senderName: senderName.slice(0, 60),
          text: text.slice(0, 500),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Auto chat notice skipped:', err);
      }
    },
    [user, isAdmin]
  );

  // Apply dark class to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(DARK_MODE_KEY, darkMode ? '1' : '0');
    } catch {
      // ignore
    }
  }, [darkMode]);

  // Startup connection check & Auth subscription
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && !nextUser.isAnonymous) {
        try {
          const driverSnap = await getDoc(doc(db, 'drivers', nextUser.uid));
          if (driverSnap.exists()) {
            const data = driverSnap.data();
            const active = data?.active === true;
            setIsDriver(active);
            setIsDriverSuspended(!active);
            setDriverSkills(
              active && Array.isArray(data?.skills) ? (data.skills as PartnerSkill[]) : []
            );
          } else {
            setIsDriver(false);
            setIsDriverSuspended(false);
            setDriverSkills([]);
          }
        } catch {
          setIsDriver(false);
          setIsDriverSuspended(false);
          setDriverSkills([]);
        }
      } else {
        setIsDriver(false);
        setIsDriverSuspended(false);
        setDriverSkills([]);
        setUnreadChatByOrderId({});
        seenIncomingOrderIdsRef.current = new Set();
        incomingInitializedRef.current = false;
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Live listener untuk status & skills dokumen drivers/{uid} milik user sendiri
  useEffect(() => {
    if (!authReady || !user || user.isAnonymous) {
      return;
    }
    const ref = doc(db, 'drivers', user.uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setIsDriver(false);
          setIsDriverSuspended(false);
          setDriverSkills([]);
          return;
        }
        const data = snap.data();
        const active = Boolean(data?.active);
        setIsDriver(active);
        setIsDriverSuspended(!active);
        setDriverSkills(
          active && Array.isArray(data?.skills)
            ? (data.skills as PartnerSkill[])
            : []
        );
      },
      (err) => {
        console.warn('Own driver doc listener warning:', err);
      }
    );
    return unsub;
  }, [authReady, user]);

  // Public Reviews live subscription (bounded)
  useEffect(() => {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(40));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: ReviewRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt;
          return {
            id: d.id,
            authorUid: String(data.authorUid || ''),
            authorName: String(data.authorName || 'Pelanggan'),
            isAnonymousAuthor: Boolean(data.isAnonymousAuthor),
            rating: Number(data.rating || 5),
            tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
            lowRatingReasons: Array.isArray(data.lowRatingReasons)
              ? data.lowRatingReasons.map(String)
              : [],
            comment: String(data.comment || ''),
            orderId: String(data.orderId || ''),
            serviceName: String(data.serviceName || ''),
            createdAtMs: created instanceof Timestamp ? created.toMillis() : Date.now(),
          };
        });
        setReviews(items);
      },
      (err) => {
        console.warn('Reviews listener warning:', err);
      }
    );
    return unsub;
  }, []);

  // Public Open Trips live subscription
  useEffect(() => {
    const q = query(collection(db, 'open_trips'), orderBy('createdAtMs', 'desc'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: OpenTripRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            destination: String(data.destination || ''),
            departureDate: String(data.departureDate || 'Jadwal Fleksibel'),
            priceRaw: Number(data.priceRaw || 0),
            quota: Number(data.quota || 1),
            description: String(data.description || ''),
            imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
            partnerUid: String(data.partnerUid || ''),
            partnerName: String(data.partnerName || 'Partner MaRide'),
            active: Boolean(data.active),
            createdAtMs: Number(data.createdAtMs || Date.now()),
          };
        });
        setOpenTrips(items);
      },
      (err) => {
        console.warn('Open trips listener warning:', err);
      }
    );
    return unsub;
  }, []);

  // Customer own orders live subscription (no composite index needed)
  useEffect(() => {
    if (!authReady || !user) {
      setCloudOrders([]);
      return;
    }
    const q = query(
      collection(db, 'orders'),
      where('ownerUid', '==', user.uid),
      limit(40)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => docToOrder(d.data() as Record<string, unknown>, d.id))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);

        list.forEach((order) => {
          const prev = prevStageRef.current[order.orderId];
          if (prev && prev !== order.stage) {
            if (order.stage === 'DIAMBIL') {
              playChime('diambil');
              sendBrowserNotification(
                'Driver Ditemukan',
                `${order.driverName} sudah mengambil order ${order.orderId}.`
              );
              showToast(`Driver ${order.driverName} mengambil ordermu`);
            } else if (order.stage === 'MENUJU LOKASI') {
              playChime('diambil');
              sendBrowserNotification(
                'Driver Menuju Lokasimu',
                `${order.driverName} sedang dalam perjalanan menjemputmu.`
              );
              showToast(`${order.driverName} sedang menuju lokasimu`);
            } else if (order.stage === 'SELESAI') {
              playChime('selesai');
              sendBrowserNotification(
                'Pesanan Selesai',
                `Order ${order.orderId} selesai. Yuk beri ulasan!`
              );
              showToast('Pesanan selesai! Yuk beri ulasan singkat.');
              if (!hasPromptedReview(order.orderId)) {
                markReviewPrompted(order.orderId);
                setReviewPrefill({
                  orderId: order.orderId,
                  serviceName: order.serviceName,
                });
                setActiveTab('ulasan');
                setReviewModalOpen(true);
              }
            }
          }
          prevStageRef.current[order.orderId] = order.stage;
        });

        setCloudOrders(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      }
    );
    return unsub;
  }, [authReady, user, showToast]);

  // Driver / Admin all orders live subscription + Global Incoming Order Notif
  useEffect(() => {
    if (!authReady || !user || (!isAdmin && !isDriver)) {
      setAllDriverOrders([]);
      seenIncomingOrderIdsRef.current = new Set();
      incomingInitializedRef.current = false;
      return;
    }
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) =>
          docToOrder(d.data() as Record<string, unknown>, d.id)
        );
        setAllDriverOrders(list);

        const waitingOrders = list.filter((o) => o.status === 'MENUNGGU DRIVER');
        const matchingWaiting = waitingOrders.filter((o) => {
          if (isAdmin) return true;
          if (isDriverSuspended || !isDriver) return false;
          if (isOrderWaitingQrisApproval(o)) return false;
          const reqSkill = getRequiredSkillForService(o.serviceName);
          if (!reqSkill) return true;
          return driverSkills.includes(reqSkill);
        });

        const currentIds = new Set(matchingWaiting.map((o) => o.orderId));

        if (!incomingInitializedRef.current) {
          incomingInitializedRef.current = true;
          seenIncomingOrderIdsRef.current = currentIds;
        } else {
          const brandNew = matchingWaiting.filter(
            (o) => !seenIncomingOrderIdsRef.current.has(o.orderId)
          );
          seenIncomingOrderIdsRef.current = currentIds;

          if (brandNew.length > 0 && activeTabRef.current !== 'driver') {
            const latest = brandNew[0];
            playChime('diambil');
            sendBrowserNotification(
              `Order Masuk · ${latest.orderId}`,
              `${latest.serviceName} — ${latest.pickupAddress}`
            );
            showToast(`Order baru masuk: ${latest.serviceName} (${latest.orderId})`);
          }
        }
      },
      (err) => {
        console.warn('Driver orders listener warning:', err);
      }
    );
    return unsub;
  }, [authReady, user, isAdmin, isDriver, isDriverSuspended, driverSkills, showToast]);

  // Real-time chat notification & unread badge listener
  useEffect(() => {
    if (!authReady || !user) return;

    const targetOrders = isAdmin || isDriver ? allDriverOrders : cloudOrders;
    const activeChatOrders = targetOrders.filter(
      (o) =>
        o.source === 'cloud' &&
        (o.status === 'MENUNGGU DRIVER' || o.status === 'DIPICKUP') &&
        (isAdmin || o.ownerUid === user.uid || o.driverUid === user.uid)
    );

    const unsubs = activeChatOrders.map((order) => {
      const q = query(
        collection(db, 'orders', order.orderId, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(1)
      );

      return onSnapshot(
        q,
        (snap) => {
          if (snap.empty) {
            chatInitRef.current[order.orderId] = true;
            return;
          }
          const latestDoc = snap.docs[0];
          const data = latestDoc.data();
          const msgId = latestDoc.id;

          if (!chatInitRef.current[order.orderId]) {
            chatInitRef.current[order.orderId] = true;
            chatSeenRef.current[order.orderId] = new Set([msgId]);
            return;
          }

          const seen = chatSeenRef.current[order.orderId] || new Set<string>();
          if (seen.has(msgId)) return;
          seen.add(msgId);
          chatSeenRef.current[order.orderId] = seen;

          if (openChatOrderIdRef.current === order.orderId) return;

          const senderUid = String(data.senderUid || '');
          const senderName = String(data.senderName || 'Pengguna');
          const text = String(data.text || '');

          if (senderUid && senderUid !== user.uid) {
            setUnreadChatByOrderId((prev) => ({
              ...prev,
              [order.orderId]: (prev[order.orderId] || 0) + 1,
            }));
            playChime('diambil');
            sendBrowserNotification(
              `Chat Order ${order.orderId}`,
              `${senderName}: ${text}`
            );
            showToast(`Pesan baru dari ${senderName}: ${text}`);
          }
        },
        (err) => {
          console.warn(`Chat notif listener warning (${order.orderId}):`, err);
        }
      );
    });

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [authReady, user, isAdmin, isDriver, allDriverOrders, cloudOrders, showToast]);

  // Admin drivers list live subscription
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setDrivers([]);
      return;
    }
    const q = query(collection(db, 'drivers'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: DriverRecord[] = snap.docs.map((d) => {
          const data = d.data();
          const created = data.createdAt;
          return {
            uid: String(data.uid || d.id),
            name: String(data.name || ''),
            email: String(data.email || ''),
            vehicle: (data.vehicle as DriverRecord['vehicle']) || 'Motor',
            active: Boolean(data.active),
            skills: Array.isArray(data.skills)
              ? (data.skills as PartnerSkill[])
              : undefined,
            createdAtMs: created instanceof Timestamp ? created.toMillis() : Date.now(),
          };
        });
        setDrivers(list);
      },
      (err) => {
        console.warn('Drivers list listener warning:', err);
      }
    );
    return unsub;
  }, [authReady, user, isAdmin]);

  // Admin driver applications live subscription
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setDriverApplications([]);
      return;
    }
    const q = query(collection(db, 'driver_applications'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: DriverApplicationRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            const created = data.createdAt;
            return {
              uid: String(data.uid || d.id),
              name: String(data.name || ''),
              email: String(data.email || ''),
              birthDate: String(data.birthDate || ''),
              phone: String(data.phone || ''),
              vehicle: (data.vehicle as DriverApplicationRecord['vehicle']) || 'Motor',
              vehicleDetail: String(data.vehicleDetail || ''),
              simUrl: String(data.simUrl || ''),
              stnkUrl: String(data.stnkUrl || ''),
              skills: Array.isArray(data.skills)
                ? (data.skills as PartnerSkill[])
                : undefined,
              status: (data.status as DriverApplicationRecord['status']) || 'PENDING',
              createdAtMs: created instanceof Timestamp ? created.toMillis() : Date.now(),
            };
          })
          .filter((a) => a.status === 'PENDING')
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setDriverApplications(list);
      },
      (err) => {
        console.warn('Driver applications listener warning:', err);
      }
    );
    return unsub;
  }, [authReady, user, isAdmin]);

  // Merge cloud + local customer orders without duplicates
  const customerOrders = useMemo(() => {
    const cloudIds = new Set(cloudOrders.map((o) => o.orderId));
    const uniqueLocal = localOrders.filter((o) => !cloudIds.has(o.orderId));
    return [...cloudOrders, ...uniqueLocal].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [cloudOrders, localOrders]);

  const completedOrders = useMemo(() => {
    return customerOrders.filter((o) => o.stage === 'SELESAI' && o.source === 'cloud');
  }, [customerOrders]);

  const activeLiveOrder = useMemo(() => {
    return customerOrders.find(
      (o) =>
        o.stage === 'DIAMBIL' ||
        o.stage === 'MENUJU LOKASI' ||
        o.stage === 'DALAM PERJALANAN'
    );
  }, [customerOrders]);

  const activeTravelOrders = useMemo(() => {
    return customerOrders.filter((o) => {
      const s = (o.serviceName || '').toLowerCase();
      return s.includes('travel') || s.includes('carter') || s.includes('mobil');
    });
  }, [customerOrders]);

  const activeServiceOrders = useMemo(() => {
    return customerOrders.filter((o) => {
      const s = (o.serviceName || '').toLowerCase();
      return (
        s.includes('service hp') ||
        s.includes('servis hp') ||
        s.includes('servis motor') ||
        s.includes('service motor') ||
        s.includes('teknisi')
      );
    });
  }, [customerOrders]);

  const goTab = (tab: TabName) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openOrderModal = (svc: ServiceId) => {
    if (svc === 'Open Trip') {
      goTab('open-trip');
      return;
    }
    if (svc === 'Service HP') {
      setServiceCatalogCategory('hp');
      goTab('service-catalog');
      return;
    }
    if (svc === 'Servis Motor') {
      setServiceCatalogCategory('motor');
      goTab('service-catalog');
      return;
    }
    setOrderPrefill(null);
    setOrderService(svc);
    setOrderModalOpen(true);
  };

  const handleSelectTripOrder = (
    svc: ServiceId,
    prefill: { destination: string; notes: string }
  ) => {
    setOrderService(svc);
    setOrderPrefill(prefill);
    setOrderModalOpen(true);
    showToast(`Trip dipilih: ${prefill.destination}`);
  };

  const handleSelectServiceOrder = (
    svc: ServiceId,
    prefill: { destination: string; notes: string }
  ) => {
    setOrderService(svc);
    setOrderPrefill(prefill);
    setOrderModalOpen(true);
    showToast(`Paket ${svc} dipilih`);
  };

  const handleSelectTravelOrder = (draft: {
    serviceName: string;
    pickupAddress: string;
    destination: string;
    pickupTime: string;
    priceRaw: number;
    notes: string;
  }) => {
    const normalizedService = (
      draft.serviceName.toLowerCase().includes('mobil') ||
      draft.serviceName.toLowerCase().includes('travel')
        ? 'Anjem Mobil'
        : 'Ojek Motor'
    ) as ServiceId;

    setOrderService(normalizedService);
    setOrderPrefill({
      destination: draft.destination,
      notes: [
        draft.notes,
        `Titik jemput: ${draft.pickupAddress}`,
        `Jadwal: ${draft.pickupTime}`,
      ].join('\n'),
    });
    setOrderModalOpen(true);
    showToast(`Rute travel dipilih: ${draft.destination}`);
  };

  const handleFooterNavigate = (target: MaRideNavTarget) => {
    if (target === 'home') goTab('home');
    else if (target === 'travel') goTab('travel');
    else if (target === 'open_trip') goTab('open-trip');
    else if (target === 'driver_board') goTab('driver');
    else if (target === 'account') goTab('akun');
    else if (target === 'order') openOrderModal('Ojek Motor');
  };

  const handleCreateTrip = async (trip: {
    title: string;
    destination: string;
    departureDate: string;
    priceRaw: number;
    quota: number;
    description: string;
    imageUrl?: string;
    partnerName: string;
  }): Promise<boolean> => {
    if (!user || !canManageTrips) {
      showToast('Hanya admin atau partner Open Trip yang bisa menambah menu trip.');
      return false;
    }
    try {
      await addDoc(collection(db, 'open_trips'), {
        ...trip,
        partnerUid: user.uid,
        active: true,
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
      showToast(`Menu trip "${trip.title}" berhasil dipublikasikan`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'open_trips');
      return false;
    }
  };

  const handleUpdateTrip = async (
    tripId: string,
    trip: {
      title: string;
      destination: string;
      departureDate: string;
      priceRaw: number;
      quota: number;
      description: string;
      imageUrl?: string;
      partnerName: string;
    }
  ): Promise<boolean> => {
    if (!user || !canManageTrips) {
      showToast('Hanya admin atau partner Open Trip yang bisa mengedit menu trip.');
      return false;
    }
    try {
      await updateDoc(doc(db, 'open_trips', tripId), {
        ...trip,
        updatedAt: serverTimestamp(),
      });
      showToast(`Menu trip "${trip.title}" berhasil diperbarui`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `open_trips/${tripId}`);
      return false;
    }
  };

  const handleToggleTripActive = async (trip: OpenTripRecord) => {
    try {
      await updateDoc(doc(db, 'open_trips', trip.id), {
        active: !trip.active,
      });
      showToast(trip.active ? 'Menu trip dinonaktifkan' : 'Menu trip diaktifkan');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `open_trips/${trip.id}`);
    }
  };

  const handleDeleteTrip = async (trip: OpenTripRecord) => {
    try {
      await deleteDoc(doc(db, 'open_trips', trip.id));
      showToast(`Menu trip "${trip.title}" dihapus`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `open_trips/${trip.id}`);
    }
  };

  const handleSignInGoogle = async (): Promise<User | null> => {
    try {
      const cred = await signInWithGoogle();
      showToast(`Selamat datang, ${cred.user.displayName || 'Sobat MaRide'}!`);
      return cred.user;
    } catch {
      showToast('Gagal masuk Google. Silakan coba lagi.');
      return null;
    }
  };

  const handleSignOut = async () => {
    await signOutAccount();
    setIsDriver(false);
    setIsDriverSuspended(false);
    setDriverSkills([]);
    setUnreadChatByOrderId({});
    seenIncomingOrderIdsRef.current = new Set();
    incomingInitializedRef.current = false;
    showToast('Berhasil keluar akun');
  };

  const handleSubmitOrder = async (
    order: Omit<OrderRecord, 'createdAtMs' | 'source'>,
    waText: string,
    saveToCloud: boolean
  ): Promise<string | null> => {
    try {
      localStorage.setItem(PROFILE_NAME_KEY, order.customerName);
      localStorage.setItem(PROFILE_PHONE_KEY, order.phone);
      setLocalName(order.customerName);
      setLocalPhone(order.phone);
    } catch {
      // ignore
    }

    let cloudSaved = false;
    let savedOwnerUid: string | null = null;
    let activeUser = user || auth.currentUser;

    if (saveToCloud && !activeUser) {
      try {
        activeUser = await ensureBuyerAuth();
        setUser(activeUser);
      } catch (err) {
        console.warn('Anonymous sign-in gagal:', err);
        showToast('Sesi tamu gagal dibuat, cek Anonymous Auth di Firebase.');
      }
    }

    if (saveToCloud && activeUser) {
      const payload: Record<string, unknown> = {
        ...order,
        ownerUid: activeUser.uid,
        isGuest: Boolean(activeUser.isAnonymous),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (payload.paymentMethod === undefined) delete payload.paymentMethod;
      if (payload.qrisPaymentStatus === undefined) delete payload.qrisPaymentStatus;
      if (payload.qrisClaimedAtMs === undefined) delete payload.qrisClaimedAtMs;
      if (payload.qrisVerifiedAtMs === undefined) delete payload.qrisVerifiedAtMs;
      if (payload.qrisVerifiedByUid === undefined) delete payload.qrisVerifiedByUid;

      try {
        await setDoc(doc(db, 'orders', order.orderId), payload);
        cloudSaved = true;
        savedOwnerUid = activeUser.uid;
        void sendOrderTelegramNotification({
          ...order,
          ownerUid: activeUser.uid,
          createdAtMs: Date.now(),
          source: 'cloud',
        });
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : 'unknown';
        console.error('Cloud order save fallback to local:', err);
        showToast(`Gagal simpan server (${code}), lanjut ke WA.`);
      }
    }

    if (!cloudSaved) {
      const nextLocal: OrderRecord[] = [
        { ...order, createdAtMs: Date.now(), source: 'local' as const },
        ...localOrders,
      ].slice(0, 30);
      setLocalOrders(nextLocal);
      saveLocalOrders(nextLocal);
    }

    setOrderModalOpen(false);
    setOrderPrefill(null);
    setSuccessInfo({
      open: true,
      orderId: order.orderId,
      priceRaw: order.priceRaw,
      waText,
      savedToCloud: cloudSaved,
    });

    return savedOwnerUid;
  };

  const handleCancelOrder = async (order: OrderRecord) => {
    if (order.source === 'local') {
      const updated = localOrders.map((o) =>
        o.orderId === order.orderId
          ? { ...o, status: 'BATAL' as const, stage: 'BATAL' as const }
          : o
      );
      setLocalOrders(updated);
      saveLocalOrders(updated);
      showToast('Pesanan dibatalkan');
      return;
    }
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: 'BATAL',
        stage: 'BATAL',
        expireAt: buildOrderExpireAtTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Pesanan dibatalkan');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const handleClaimOrder = async (order: OrderRecord, driverDisplayName: string) => {
    if (!user) return;
    if (isOrderWaitingQrisApproval(order) && !isAdmin) {
      showToast('Menunggu validasi pembayaran QRIS dari admin.');
      return;
    }
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: 'DIPICKUP',
        stage: 'DIAMBIL',
        driverUid: user.uid,
        driverName: driverDisplayName.slice(0, 80),
        updatedAt: serverTimestamp(),
      });
      playChime('diambil');
      showToast(`Order ${order.orderId} diambil`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const handleAdvanceStage = async (order: OrderRecord, nextStage: OrderStage) => {
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        stage: nextStage,
        updatedAt: serverTimestamp(),
      });
      if (nextStage === 'MENUJU LOKASI') {
        const driverLabel =
          order.driverName && order.driverName !== '-'
            ? order.driverName
            : user?.displayName || 'Driver MaRide';
        await sendOrderChatNotice(
          order,
          `Driver ${driverLabel} sedang menuju titik jemputmu. Siapkan diri ya!`
        );
      }
      showToast(`Tahap diperbarui: ${nextStage}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const handleCompleteOrder = async (order: OrderRecord) => {
    const completedAt = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: 'SELESAI',
        stage: 'SELESAI',
        completedAt,
        expireAt: buildOrderExpireAtTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await sendOrderChatNotice(
        order,
        `Pesanan ${order.orderId} selesai. Terima kasih sudah pakai MaRide!`
      );
      playChime('selesai');
      showToast(`Order ${order.orderId} selesai`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const handleReleaseOrder = async (order: OrderRecord) => {
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        status: 'MENUNGGU DRIVER',
        stage: 'WAIT',
        driverUid: '',
        driverName: '-',
        expireAt: deleteField(),
        updatedAt: serverTimestamp(),
      });
      showToast('Order dilepas kembali ke antrean');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const handleUpdateQuote = async (order: OrderRecord, priceRaw: number) => {
    const adminFee = Math.round(priceRaw * 0.15);
    const driverPayout = Math.round(priceRaw * 0.85);
    try {
      await updateDoc(doc(db, 'orders', order.orderId), {
        estimatedPrice: formatRupiah(priceRaw),
        priceRaw,
        adminFee,
        driverPayout,
        updatedAt: serverTimestamp(),
      });
      showToast(`Tarif diperbarui menjadi ${formatRupiah(priceRaw)}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.orderId}`);
    }
  };

  const handleClaimQrisPayment = useCallback(
    async (order: OrderRecord) => {
      if (order.source === 'local') return;
      let activeUser = user || auth.currentUser;
      if (!activeUser) {
        try {
          activeUser = await ensureBuyerAuth();
          setUser(activeUser);
        } catch {
          showToast('Gagal membuat sesi pembayaran. Coba muat ulang halaman.');
          return;
        }
      }
      const now = Date.now();
      await updateDoc(doc(db, 'orders', order.orderId), {
        qrisPaymentStatus: 'buyer_claimed',
        qrisClaimedAtMs: now,
        updatedAt: serverTimestamp(),
      });
      setChatOrder((prev) =>
        prev && prev.orderId === order.orderId
          ? { ...prev, qrisPaymentStatus: 'buyer_claimed', qrisClaimedAtMs: now }
          : prev
      );
      showToast('Klaim pembayaran QRIS dikirim. Menunggu verifikasi.');
    },
    [user, showToast]
  );

  const handleVerifyQrisPayment = useCallback(
    async (order: OrderRecord) => {
      if (!user || order.source === 'local' || !isAdmin) return;
      const now = Date.now();
      await updateDoc(doc(db, 'orders', order.orderId), {
        qrisPaymentStatus: 'verified',
        qrisVerifiedAtMs: now,
        qrisVerifiedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });

      try {
        await deleteDoc(
          doc(db, 'orders', order.orderId, 'payment_proofs', 'latest')
        );
      } catch (err) {
        console.warn('Hapus payment_proofs/latest dilewati:', err);
      }

      try {
        const msgsSnap = await getDocs(
          collection(db, 'orders', order.orderId, 'messages')
        );
        const cleanupTasks: Promise<void>[] = [];
        msgsSnap.forEach((msgDoc) => {
          const data = msgDoc.data() as Record<string, unknown>;
          const hasImage = Boolean(
            data.imageUrl || data.imageBase64 || data.attachmentUrl
          );
          if (!hasImage) return;
          cleanupTasks.push(
            updateDoc(msgDoc.ref, {
              imageUrl: deleteField(),
              imageBase64: deleteField(),
              attachmentUrl: deleteField(),
              proofCleared: true,
            })
          );
        });
        if (cleanupTasks.length > 0) {
          await Promise.allSettled(cleanupTasks);
        }
      } catch (err) {
        console.warn('Pembersihan bukti TF sementara dilewati:', err);
      }

      setChatOrder((prev) =>
        prev && prev.orderId === order.orderId
          ? {
              ...prev,
              qrisPaymentStatus: 'verified',
              qrisVerifiedAtMs: now,
              qrisVerifiedByUid: user.uid,
            }
          : prev
      );
      showToast('Pembayaran QRIS terverifikasi.');
    },
    [user, isAdmin, showToast]
  );

  const handleSaveDriver = async (driver: {
    uid: string;
    name: string;
    email: string;
    vehicle: DriverRecord['vehicle'];
    active: boolean;
    skills?: PartnerSkill[];
  }) => {
    try {
      const ref = doc(db, 'drivers', driver.uid);
      const snap = await getDoc(ref);
      const payload: Record<string, unknown> = {
        name: driver.name.slice(0, 80),
        email: driver.email.slice(0, 120),
        vehicle: driver.vehicle,
        active: driver.active,
      };
      if (Array.isArray(driver.skills)) {
        payload.skills = driver.skills;
      }
      if (snap.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          uid: driver.uid,
          ...payload,
          skills: driver.skills ?? [],
          createdAt: serverTimestamp(),
        });
      }
      if (user && driver.uid === user.uid) {
        setIsDriver(driver.active);
        setIsDriverSuspended(!driver.active);
        if (Array.isArray(driver.skills)) {
          setDriverSkills(driver.active ? driver.skills : []);
        }
      }
      showToast(`Partner ${driver.name} disimpan`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `drivers/${driver.uid}`);
    }
  };

  const handleApproveApplication = async (app: DriverApplicationRecord) => {
    await handleSaveDriver({
      uid: app.uid,
      name: app.name,
      email: app.email,
      vehicle: app.vehicle,
      active: true,
      skills: app.skills ?? [],
    });
    try {
      await updateDoc(doc(db, 'driver_applications', app.uid), {
        status: 'APPROVED',
        reviewedAt: serverTimestamp(),
      });
      showToast(`Partner ${app.name} disetujui & aktif`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `driver_applications/${app.uid}`);
    }
  };

  const handleRejectApplication = async (app: DriverApplicationRecord) => {
    try {
      await updateDoc(doc(db, 'driver_applications', app.uid), {
        status: 'REJECTED',
        reviewedAt: serverTimestamp(),
      });
      showToast(`Pengajuan ${app.name} ditolak`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `driver_applications/${app.uid}`);
    }
  };

  const handleSubmitReview = async (data: {
    authorName: string;
    isAnonymousAuthor: boolean;
    rating: number;
    tags: string[];
    lowRatingReasons: string[];
    comment: string;
    orderId: string;
    serviceName: string;
  }): Promise<boolean> => {
    let activeUser = auth.currentUser || user;
    if (!activeUser) {
      try {
        const cred = await signInAnonymously(auth);
        activeUser = cred.user;
        setUser(cred.user);
      } catch (err) {
        console.warn('Anonymous sign-in gagal untuk ulasan:', err);
        showToast('Sesi ulasan gagal dibuat. Coba muat ulang halaman.');
        return false;
      }
    }

    const cleanComment = (data.comment || '').trim().slice(0, 600);
    if (cleanComment.length < 4) {
      showToast('Ulasan minimal 4 karakter ya.');
      return false;
    }

    const safeRating = Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5)));
    const safeAuthorName =
      (data.isAnonymousAuthor ? 'Pelanggan Anonim' : (data.authorName || '').trim())
        .slice(0, 60) || 'Pelanggan';

    try {
      await addDoc(collection(db, 'reviews'), {
        authorUid: activeUser.uid,
        authorName: safeAuthorName,
        isAnonymousAuthor: Boolean(data.isAnonymousAuthor),
        rating: safeRating,
        tags: Array.isArray(data.tags) ? data.tags.map(String).slice(0, 6) : [],
        lowRatingReasons: Array.isArray(data.lowRatingReasons)
          ? data.lowRatingReasons.map(String).slice(0, 6)
          : [],
        comment: cleanComment,
        orderId: String(data.orderId || '').trim().slice(0, 40),
        serviceName: String(data.serviceName || '').trim().slice(0, 60),
        createdAt: serverTimestamp(),
      });
      playChime('diambil');
      showToast('Terima kasih atas ulasanmu!');
      return true;
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      console.error('Submit review failed:', err);
      if (code === 'permission-denied') {
        showToast('Ulasan ditolak Firestore Rules. Cek publish rules & field ulasan.');
        return false;
      }
      handleFirestoreError(err, OperationType.CREATE, 'reviews');
      return false;
    }
  };

  const handleEnableNotif = () => {
    if (!('Notification' in window)) {
      showToast('Browser ini belum mendukung notifikasi.');
      return;
    }
    Notification.requestPermission().then((perm) => {
      setNotifPermission(perm);
      if (perm === 'granted') {
        playChime('diambil');
        sendBrowserNotification(
          'Notifikasi Aktif',
          'Kamu akan dikabari saat driver menjemput & pesanan selesai.'
        );
        showToast('Notifikasi diaktifkan');
      } else {
        showToast('Izin notifikasi belum diberikan.');
      }
    });
  };

  const handleToggleSfx = () => {
    const next = !sfxMutedState;
    setSfxMuted(next);
    setSfxMutedState(next);
    if (!next) playChime('diambil');
    showToast(next ? 'Suara notifikasi dimatikan' : 'Suara notifikasi aktif');
  };

  const navItems: { id: TabName; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'tarif', label: 'Tarif', icon: Tag },
    { id: 'aktivitas', label: 'Aktivitas', icon: Receipt },
    { id: 'ulasan', label: 'Ulasan', icon: Star },
    { id: 'akun', label: 'Akun', icon: UserIcon },
  ];

  const orderCount = customerOrders.length;

  return (
    <div className="min-h-dvh bg-[#dfe6f0] dark:bg-[#020617] text-[#1e293b] dark:text-[#e2e8f0]">
      <SplashScreen />

      <header className="hidden lg:flex sticky top-0 z-40 items-center justify-between gap-8 px-8 h-16 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => goTab('home')}
          className="cursor-pointer whitespace-nowrap shrink-0"
        >
          <BrandMark variant="auto" size="md" />
        </button>

        <nav className="flex items-center gap-7" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTab(item.id)}
                className={`relative py-1 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#013880] dark:text-[#EAA32A]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#013880] dark:hover:text-white'
                }`}
              >
                {item.label}
                {item.id === 'aktivitas' && orderCount > 0 ? ` (${orderCount})` : ''}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-4 h-[3px] rounded-t-full bg-[#EAA32A]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => openOrderModal('Ojek Motor')}
          className="min-h-[40px] px-5 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Pesan Sekarang
        </button>
      </header>

      <div className="mx-auto w-full max-w-6xl min-h-dvh lg:min-h-[calc(100dvh-64px)] bg-[#f2f5fa] dark:bg-[#0f172a] shadow-2xl shadow-slate-900/10 lg:shadow-none">
        {activeLiveOrder && activeTab !== 'aktivitas' && (
          <button
            type="button"
            onClick={() => goTab('aktivitas')}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>
              {activeLiveOrder.driverName !== '-' ? activeLiveOrder.driverName : 'Driver'} —{' '}
              {activeLiveOrder.stage === 'DIAMBIL'
                ? 'sudah mengambil ordermu'
                : activeLiveOrder.stage === 'MENUJU LOKASI'
                ? 'sedang menuju lokasimu'
                : 'sedang mengantar / mengerjakan ordermu'}{' '}
              · ketuk untuk lihat
            </span>
          </button>
        )}

        <main>
          <Suspense
            fallback={
              <div className="p-8 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                Memuat halaman...
              </div>
            }
          >
            {activeTab === 'home' && (
              <HomeScreen
                onOpenOrder={openOrderModal}
                onGoTab={goTab}
                reviews={reviews}
                customerName={user?.isAnonymous ? localName : user?.displayName || localName}
              />
            )}
            {activeTab === 'tarif' && <TarifScreen onOpenOrder={openOrderModal} />}
            {activeTab === 'open-trip' && (
              <OpenTripScreen
                user={user}
                isAdmin={isAdmin}
                canManageTrips={canManageTrips}
                trips={openTrips}
                onBack={() => goTab('home')}
                onSelectTripOrder={handleSelectTripOrder}
                onCreateTrip={handleCreateTrip}
                onUpdateTrip={handleUpdateTrip}
                onToggleTripActive={handleToggleTripActive}
                onDeleteTrip={handleDeleteTrip}
              />
            )}
            {activeTab === 'travel' && (
              <TravelServiceScreen
                onBack={() => goTab('home')}
                onSelectRouteForOrder={handleSelectTravelOrder}
                activeTravelOrders={activeTravelOrders}
              />
            )}
            {activeTab === 'service-catalog' && (
              <ServiceCatalogScreen
                initialCategory={serviceCatalogCategory}
                activeServiceOrders={activeServiceOrders}
                onBack={() => goTab('home')}
                onSelectServiceOrder={handleSelectServiceOrder}
              />
            )}
            {activeTab === 'aktivitas' && (
              <AktivitasScreen
                orders={customerOrders}
                isSignedIn={Boolean(user && !user.isAnonymous)}
                unreadChatByOrderId={unreadChatByOrderId}
                onRefresh={() => showToast('Status disinkronkan real-time')}
                onCancelOrder={handleCancelOrder}
                onReviewOrder={(order) => {
                  setReviewPrefill({
                    orderId: order.orderId,
                    serviceName: order.serviceName,
                  });
                  goTab('ulasan');
                  setReviewModalOpen(true);
                }}
                onRepeatOrder={openOrderModal}
                onSignIn={handleSignInGoogle}
                onOpenChat={handleOpenChat}
                onOpenQris={handleOpenQris}
              />
            )}
            {activeTab === 'ulasan' && (
              <UlasanScreen
                reviews={reviews}
                completedOrders={completedOrders}
                user={user}
                defaultName={user?.isAnonymous ? localName : user?.displayName || localName}
                reviewModalOpen={reviewModalOpen}
                reviewPrefillOrderId={reviewPrefill.orderId}
                reviewPrefillService={reviewPrefill.serviceName}
                onOpenReviewModal={() => {
                  setReviewPrefill({ orderId: '', serviceName: '' });
                  setReviewModalOpen(true);
                }}
                onCloseReviewModal={() => setReviewModalOpen(false)}
                onSubmitReview={handleSubmitReview}
                onToast={showToast}
              />
            )}
            {activeTab === 'chat' && <ChatScreen />}
            {activeTab === 'akun' && (
              <AkunScreen
                user={user}
                isAdmin={isAdmin}
                isDriver={isDriver}
                isDriverSuspended={isDriverSuspended}
                localName={localName}
                localPhone={localPhone}
                darkMode={darkMode}
                sfxMuted={sfxMutedState}
                notifPermission={notifPermission}
                onToggleDark={() => setDarkMode((d) => !d)}
                onToggleSfx={handleToggleSfx}
                onEnableNotif={handleEnableNotif}
                onGoTab={goTab}
                onSignIn={handleSignInGoogle}
                onSignOut={handleSignOut}
              />
            )}
            {activeTab === 'driver' && (
              <DriverBoardScreen
                user={user}
                isAdmin={isAdmin}
                isDriver={isDriver}
                isDriverSuspended={isDriverSuspended}
                driverSkills={driverSkills}
                orders={allDriverOrders}
                drivers={drivers}
                applications={driverApplications}
                unreadChatByOrderId={unreadChatByOrderId}
                onBack={() => goTab('akun')}
                onSignIn={handleSignInGoogle}
                onClaimOrder={handleClaimOrder}
                onAdvanceStage={handleAdvanceStage}
                onCompleteOrder={handleCompleteOrder}
                onReleaseOrder={handleReleaseOrder}
                onCancelOrder={handleCancelOrder}
                onUpdateQuote={handleUpdateQuote}
                onSaveDriver={handleSaveDriver}
                onApproveApplication={handleApproveApplication}
                onRejectApplication={handleRejectApplication}
                onOpenChat={handleOpenChat}
                onVerifyQris={handleVerifyQrisPayment}
                onToast={showToast}
              />
            )}
          </Suspense>
        </main>

        {activeTab === 'akun' && (
          <MaRideFooter
            onNavigate={handleFooterNavigate}
            onOpenGuide={() =>
              showToast('Order QRIS wajib terverifikasi admin sebelum driver claim.')
            }
          />
        )}
      </div>

      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#1e293b]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-700 grid grid-cols-5 items-center pb-[env(safe-area-inset-bottom,0px)]"
        aria-label="Navigasi bawah"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 h-full min-h-[44px] text-[10px] font-bold transition-colors cursor-pointer ${
                active
                  ? 'text-[#013880] dark:text-[#EAA32A]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {active && (
                <span
                  className="absolute top-0 w-9 h-[3px] rounded-b-full bg-[#EAA32A]"
                  aria-hidden="true"
                />
              )}
              <Icon className={`w-5 h-5 ${active ? 'animate-bump' : ''}`} />
              <span>{item.label}</span>
              {item.id === 'aktivitas' && orderCount > 0 && (
                <span className="absolute top-2 right-[22%] min-w-[16px] h-4 px-1 rounded-full bg-[#EAA32A] text-[#0f172a] text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                  {orderCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <OrderModal
        open={orderModalOpen}
        initialService={orderService}
        initialPrefill={orderPrefill}
        user={user}
        defaultName={user?.isAnonymous ? localName : user?.displayName || localName}
        defaultPhone={localPhone}
        onClose={() => {
          setOrderModalOpen(false);
          setOrderPrefill(null);
        }}
        onSubmitOrder={handleSubmitOrder}
        onSignInGoogle={handleSignInGoogle}
        onToast={showToast}
      />

      <OrderChatModal
        open={Boolean(chatOrder)}
        order={chatOrder}
        user={user}
        isAdmin={isAdmin}
        isDriver={isDriver}
        driverDisplayName={
          drivers.find((d) => d.uid === user?.uid)?.name || user?.displayName || undefined
        }
        qrisImageUrl={DEFAULT_QRIS_IMAGE_URL}
        onClose={() => setChatOrder(null)}
        onToast={showToast}
        onClaimQris={handleClaimQrisPayment}
        onVerifyQris={handleVerifyQrisPayment}
      />

      <QrisInfoModal
        open={Boolean(qrisInfoOrder)}
        order={qrisInfoOrder}
        qrisImageUrl={DEFAULT_QRIS_IMAGE_URL}
        isAdmin={isAdmin}
        isOwner={Boolean(
          qrisInfoOrder && user && qrisInfoOrder.ownerUid === user.uid
        )}
        onClose={() => setQrisInfoOrder(null)}
        onToast={showToast}
      />

      <SuccessModal
        open={successInfo.open}
        orderId={successInfo.orderId}
        priceRaw={successInfo.priceRaw}
        waText={successInfo.waText}
        savedToCloud={successInfo.savedToCloud}
        onEnableNotif={handleEnableNotif}
        onViewActivity={() => {
          setSuccessInfo((s) => ({ ...s, open: false }));
          goTab('aktivitas');
        }}
        onClose={() => setSuccessInfo((s) => ({ ...s, open: false }))}
      />

      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-bold shadow-xl whitespace-nowrap max-w-[90vw] truncate"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}