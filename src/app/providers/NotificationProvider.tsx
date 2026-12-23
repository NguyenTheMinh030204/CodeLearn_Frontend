import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import {
  createNotificationHubConnection,
  notificationApiService,
  type NotificationCategory,
  type NotificationItem,
} from '@/services/notification.api-service';

export type { NotificationCategory, NotificationItem };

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

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const activeUserIdRef = useRef<string | null>(null);

  const fetchNotifications = useCallback(async (userId: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationApiService.getNotifications({ page: 1, pageSize: 100 });
      if (activeUserIdRef.current !== userId) return;
      setNotifications(res.items);
    } catch (err) {
      if (activeUserIdRef.current !== userId) return;
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách thông báo.');
    } finally {
      if (activeUserIdRef.current === userId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const userId = user?.id ?? null;
    activeUserIdRef.current = userId;

    if (!userId) {
      setNotifications([]);
      setLoading(false);
      setError('');
      return;
    }

    void fetchNotifications(userId);

    const connection = createNotificationHubConnection();
    let disposed = false;

    connection.on('NotificationReceived', (incoming: NotificationItem) => {
      if (disposed || !incoming?.id) return;
      setNotifications((prev) => {
        if (prev.some((item) => item.id === incoming.id)) {
          return prev;
        }
        return [incoming, ...prev];
      });
    });

    connection.on(
      'UserPresenceChanged',
      (payload: { userId: string; isOnline: boolean; lastActiveAt?: string; onlineCount: number }) => {
        if (disposed) return;
        window.dispatchEvent(new CustomEvent('codelearn:presence-changed', { detail: payload }));
      }
    );

    connection.on(
      'UserLockChanged',
      (payload: { userId: string; isLocked: boolean; lockedReason?: string | null }) => {
        if (disposed) return;
        window.dispatchEvent(new CustomEvent('codelearn:user-lock-changed', { detail: payload }));
      }
    );

    connection.on('AccountLocked', () => {
      if (disposed) return;
      void logout();
    });

    connection.onreconnected(() => {
      if (!disposed && activeUserIdRef.current === userId) {
        void fetchNotifications(userId);
      }
    });

    connection.start().catch(() => {
      // Nhận realtime lỗi thì bỏ qua vì vẫn có REST refresh đồng bộ lại state.
    });

    return () => {
      disposed = true;
      void connection.stop().catch(() => {});
    };
  }, [user?.id, fetchNotifications, logout]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const markAsRead = useCallback((id: string) => {
    const prevSnapshot = notifications;
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
    );
    void notificationApiService.markAsRead(id).catch(() => {
      setNotifications(prevSnapshot);
    });
  }, [notifications]);

  const markAsUnread = useCallback((id: string) => {
    const prevSnapshot = notifications;
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: false, readAt: null } : n))
    );
    void notificationApiService.markAsUnread(id).catch(() => {
      setNotifications(prevSnapshot);
    });
  }, [notifications]);

  const markAllAsRead = useCallback(() => {
    const prevSnapshot = notifications;
    const nowIso = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.isRead ? n : { ...n, isRead: true, readAt: nowIso })));
    void notificationApiService.markAllAsRead().catch(() => {
      setNotifications(prevSnapshot);
    });
  }, [notifications]);

  const deleteNotification = useCallback((id: string) => {
    const prevSnapshot = notifications;
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    void notificationApiService.deleteNotification(id).catch(() => {
      setNotifications(prevSnapshot);
    });
  }, [notifications]);

  const refresh = useCallback(() => {
    if (!user?.id) return;
    void fetchNotifications(user.id);
  }, [user?.id, fetchNotifications]);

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
