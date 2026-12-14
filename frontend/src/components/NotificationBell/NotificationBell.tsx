import { Badge, Button, IconButton, Text } from '@astryxdesign/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../features/notifications/notificationApi';
import type { NotificationItem } from '../../features/notifications/types';
import { formatDateTime } from '../../features/platform/format';
import { isSuperAdminRole } from '../../features/auth/permissions';
import { useAuthStore } from '../../stores/authStore';
import './NotificationBell.css';

function BellIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 2a3 3 0 0 0-3 3v1.2c0 .7-.2 1.3-.7 1.8L3.5 9h9l-.8-.9c-.5-.5-.7-1.1-.7-1.8V5a3 3 0 0 0-3-3Z" />
      <path d="M6.5 11.5a1.7 1.7 0 0 0 3 0" />
    </svg>
  );
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const queryClient = useQueryClient();

  // SUPER_ADMIN không thuộc tổ chức nào → `/api/notifications` trả 403.
  const isSuperAdmin = useAuthStore((s) => isSuperAdminRole(s.backendRoles));
  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: fetchNotifications,
    enabled: !isSuperAdmin,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => setActionError('Không đánh dấu được thông báo. Vui lòng thử lại.'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: () => setActionError('Không đánh dấu được thông báo. Vui lòng thử lại.'),
  });

  const items = notificationsQuery.data ?? [];
  const unreadCount = items.filter((item) => !item.readAt).length;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const onMarkRead = (item: NotificationItem) => {
    if (item.readAt || markReadMutation.isPending) return;
    markReadMutation.mutate(item.id);
  };

  return (
    <div className="mems-notification-bell" ref={rootRef}>
      <div className="mems-notification-bell__trigger">
        <IconButton
          variant="ghost"
          label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo'}
          icon={<BellIcon />}
          aria-expanded={open}
          aria-controls={panelId}
          aria-haspopup="dialog"
          onClick={() => setOpen((value) => !value)}
        />
        {unreadCount > 0 ? (
          <span className="mems-notification-bell__badge" aria-hidden="true">
            <Badge variant="error" label={String(unreadCount)} />
          </span>
        ) : null}
      </div>

      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Thông báo"
          className="mems-notification-bell__panel"
        >
          <div className="mems-notification-bell__header">
            <Text type="body" weight="semibold">
              Thông báo
            </Text>
            <Button
              variant="ghost"
              size="sm"
              label="Đánh dấu tất cả đã đọc"
              onClick={() => markAllMutation.mutate()}
              isDisabled={unreadCount === 0 || markAllMutation.isPending}
            />
          </div>

          <div className="mems-notification-bell__list">
            {actionError ? (
              <Text type="supporting" className="mems-notification-bell__empty" role="alert">
                {actionError}
              </Text>
            ) : null}

            {notificationsQuery.isError ? (
              <div className="mems-notification-bell__empty">
                <Text type="supporting" color="secondary">
                  Không tải được thông báo.
                </Text>
                <Button
                  variant="ghost"
                  size="sm"
                  label="Thử lại"
                  onClick={() => void notificationsQuery.refetch()}
                />
              </div>
            ) : null}

            {notificationsQuery.isLoading ? (
              <Text type="supporting" color="secondary" className="mems-notification-bell__empty">
                Đang tải thông báo...
              </Text>
            ) : null}

            {!notificationsQuery.isLoading &&
            !notificationsQuery.isError &&
            items.length === 0 ? (
              <Text type="supporting" color="secondary" className="mems-notification-bell__empty">
                Chưa có thông báo.
              </Text>
            ) : null}

            {items.map((item) => (
              <article
                key={item.id}
                className={
                  item.readAt
                    ? 'mems-notification-bell__item'
                    : 'mems-notification-bell__item mems-notification-bell__item--unread'
                }
              >
                <div className="mems-notification-bell__item-body">
                  <Text type="supporting" weight="semibold">
                    {item.title}
                  </Text>
                  {item.body ? (
                    <Text type="supporting" color="secondary">
                      {item.body}
                    </Text>
                  ) : null}
                  <Text type="supporting" color="secondary">
                    {formatDateTime(item.createdAt)}
                  </Text>
                </div>
                {!item.readAt ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    label={`Đánh dấu đã đọc ${item.title}`}
                    onClick={() => onMarkRead(item)}
                    isDisabled={markReadMutation.isPending}
                  />
                ) : null}
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
