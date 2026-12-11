import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';

export type NotificationCategory = 'learning' |'exercise' |'achievement' |'system';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  summary: string;
  createdAt: string;
  isRead: boolean;
  to?: string;
}

interface PersistedNotificationState {
  readIds: string[];
  deletedIds: string[];
}

interface NotificationContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  loading: boolean;
  error: string;
  markAsRead: (id: string) => void;
  markAsUnread: (id: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: string) => void;
  refresh: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function buildInitialNotifications(): NotificationItem[] {
  return [
    {
      id: 'n-1',
      category: 'exercise',
      title: 'Bài tập CL-027 đã đạt Accepted',
      summary: 'Bài nộp của bạn vượt qua toàn bộ bộ kiểm thử và được cộng điểm thưởng.',
      createdAt: hoursAgoIso(1),
      isRead: false,
      to: ROUTES.CLIENT.SUBMISSIONS,
    },
    {
      id: 'n-2',
      category: 'learning',
      title: 'Khóa học Cấu trúc dữ liệu cơ bản có bài mới',
      summary: 'Chương mới đã được cập nhật kèm bài giảng Markdown và tài liệu đính kèm.',
      createdAt: hoursAgoIso(5),
      isRead: false,
      to: ROUTES.CLIENT.COURSES,
    },
    {
      id: 'n-3',
      category: 'achievement',
      title: 'Bạn sắp mở khóa huy hiệu Kiên trì luyện tập',
      summary: 'Hoàn thành thêm 1 bài tập nữa để nhận huy hiệu và hiển thị trên hồ sơ cá nhân.',
      createdAt: daysAgoIso(1),
      isRead: false,
      to: ROUTES.CLIENT.ACHIEVEMENTS,
    },
    {
      id: 'n-4',
      category: 'exercise',
      title: 'Bài tập CL-015 có kết quả Wrong Answer',
      summary: 'Kiểm tra lại các trường hợp biên và dữ liệu đầu vào rỗng rồi nộp lại bài.',
      createdAt: daysAgoIso(3),
      isRead: true,
      to: ROUTES.CLIENT.SUBMISSIONS,
    },
    {
      id: 'n-5',
      category: 'system',
      title: 'CodeLearn vừa cập nhật giao diện học tập & luyện tập mới',
      summary: 'Trải nghiệm không gian giải bài tập với Monaco Editor, kéo chỉnh khung linh hoạt và trung tâm thông báo.',
      createdAt: daysAgoIso(9),
      isRead: true,
    },
  ];
}

function storageKeyForUser(userId: string): string {
  return `codelearn_notif_state_${userId}`;
}

function loadPersistedState(userId: string): PersistedNotificationState {
  try {
    const raw = localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return { readIds: [], deletedIds: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedNotificationState>;
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds : [],
      deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
    };
  } catch {
    return { readIds: [], deletedIds: [] };
  }
}

function savePersistedState(userId: string, state: PersistedNotificationState) {
  try {
    localStorage.setItem(storageKeyForUser(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments.
  }
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [baseItems, setBaseItems] = useState<NotificationItem[]>(() => buildInitialNotifications());
  const [persisted, setPersisted] = useState<PersistedNotificationState>({
    readIds: [],
    deletedIds: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const syncFromStorage = useCallback(() => {
    if (!user) {
      setPersisted({ readIds: [], deletedIds: [] });
      return;
    }
    setPersisted(loadPersistedState(user.id));
  }, [user]);

  useEffect(() => {
    syncFromStorage();
  }, [syncFromStorage]);

  const notifications = useMemo(() => {
    if (!user) return [];
    const deletedSet = new Set(persisted.deletedIds);
    const readSet = new Set(persisted.readIds);
    return baseItems
      .filter((item) => !deletedSet.has(item.id))
      .map((item) => ({
        ...item,
        isRead: item.isRead || readSet.has(item.id),
      }));
  }, [user, baseItems, persisted]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const updatePersisted = useCallback(
    (updater: (prev: PersistedNotificationState) => PersistedNotificationState) => {
      if (!user) return;
      setPersisted((prev) => {
        const next = updater(prev);
        savePersistedState(user.id, next);
        return next;
      });
    },
    [user]
  );

  const markAsRead = useCallback(
    (id: string) => {
      setBaseItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      updatePersisted((prev) => ({
        ...prev,
        readIds: prev.readIds.includes(id) ? prev.readIds : [...prev.readIds, id],
      }));
    },
    [updatePersisted]
  );

  const markAsUnread = useCallback(
    (id: string) => {
      setBaseItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: false } : n)));
      updatePersisted((prev) => ({
        ...prev,
        readIds: prev.readIds.filter((rid) => rid !== id),
      }));
    },
    [updatePersisted]
  );

  const markAllAsRead = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setBaseItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    updatePersisted((prev) => ({
      ...prev,
      readIds: Array.from(new Set([...prev.readIds, ...allIds])),
    }));
  }, [notifications, updatePersisted]);

  const deleteNotification = useCallback(
    (id: string) => {
      updatePersisted((prev) => ({
        ...prev,
        deletedIds: prev.deletedIds.includes(id) ? prev.deletedIds : [...prev.deletedIds, id],
      }));
    },
    [updatePersisted]
  );

  const refresh = useCallback(() => {
    setLoading(true);
    setError('');
    syncFromStorage();
    setLoading(false);
  }, [syncFromStorage]);

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      markAsRead,
      markAsUnread,
      markAllAsRead,
      deleteNotification,
      refresh,
    }),
    [
      notifications,
      unreadCount,
      loading,
      error,
      markAsRead,
      markAsUnread,
      markAllAsRead,
      deleteNotification,
      refresh,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
