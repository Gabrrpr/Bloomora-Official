import { apiFetch } from '@/services/api-client';
import type { AuthSession } from '@/services/auth-session';

type BackendNotification = {
  created_at?: string | null;
  id: string;
  is_read?: boolean | null;
  message?: string | null;
  order_id?: string | null;
  title?: string | null;
  type?: string | null;
};

type CustomerAnnouncement = {
  active?: boolean;
  emoji?: string;
  id: string;
  image?: string;
  text: string;
};

export type MobileNotification = {
  createdAt?: string;
  id: string;
  isRead: boolean;
  message: string;
  orderId?: string;
  title: string;
  type: string;
  emoji?: string;
  image?: string;
};

export async function getCustomerAnnouncements() {
  const announcements = await apiFetch<CustomerAnnouncement[]>('/customer-announcements/');
  return announcements.filter((item) => item.active !== false && item.text?.trim()).map((item) => ({
    id: `announcement-${item.id}`,
    title: item.text.trim(),
    message: 'A customer update from Esting’s.',
    type: 'promotion',
    isRead: false,
    emoji: item.emoji || '📣',
    image: item.image || undefined,
  } satisfies MobileNotification));
}

export async function getNotifications({ session }: { session: AuthSession }) {
  const notifications = await apiFetch<BackendNotification[]>('/notifications/', {
    method: 'GET',
    token: session.accessToken,
  });

  return notifications.map(mapBackendNotification).filter(isCustomerVisibleNotification);
}

export async function getUnreadNotificationCount({ session }: { session: AuthSession }) {
  const response = await apiFetch<{ unread_count?: number | null }>('/notifications/unread-count', {
    method: 'GET',
    token: session.accessToken,
  });

  return Number(response.unread_count ?? 0);
}

export async function markNotificationRead({
  notificationId,
  session,
}: {
  notificationId: string;
  session: AuthSession;
}) {
  return apiFetch<{ status: string }>(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
    token: session.accessToken,
  });
}

export async function markAllNotificationsRead({ session }: { session: AuthSession }) {
  return apiFetch<{ status: string }>('/notifications/read-all', {
    method: 'PATCH',
    token: session.accessToken,
  });
}

function mapBackendNotification(notification: BackendNotification): MobileNotification {
  return {
    createdAt: notification.created_at || undefined,
    id: notification.id,
    isRead: notification.is_read === true,
    message: notification.message?.trim() || 'You have a new update.',
    orderId: notification.order_id || undefined,
    title: notification.title?.trim() || 'Notification',
    type: notification.type?.trim() || 'general',
  };
}

function isCustomerVisibleNotification(notification: MobileNotification) {
  const normalized = `${notification.type} ${notification.title} ${notification.message}`.toLowerCase();
  if (normalized.includes('new message from customer')) return false;
  if (normalized.includes('from customer') || normalized.includes('customer said')) return false;
  if (normalized.includes('customer:') || normalized.includes('customer replied')) return false;
  return true;
}
