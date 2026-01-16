import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, BellOff, Check, CheckCheck, Settings, Trash2, MessageCircle, Briefcase, DollarSign, AlertCircle, Star, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useNotifications, Notification } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { NotificationsPageSkeleton } from '@/components/skeletons/CommonSkeletons';

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'new_bid':
      return <DollarSign className="w-5 h-5" />;
    case 'bid_accepted':
    case 'bid_rejected':
      return <Briefcase className="w-5 h-5" />;
    case 'new_message':
      return <MessageCircle className="w-5 h-5" />;
    case 'task_assigned':
    case 'task_status_changed':
    case 'task_completed':
      return <Check className="w-5 h-5" />;
    case 'completion_requested':
    case 'completion_approved':
    case 'completion_rejected':
      return <CheckCheck className="w-5 h-5" />;
    case 'dispute_created':
    case 'dispute_resolved':
      return <Shield className="w-5 h-5" />;
    default:
      return <Bell className="w-5 h-5" />;
  }
};

const getNotificationColor = (type: string) => {
  switch (type) {
    case 'new_bid':
      return 'bg-success/10 text-success';
    case 'bid_accepted':
      return 'bg-success/10 text-success';
    case 'bid_rejected':
      return 'bg-destructive/10 text-destructive';
    case 'new_message':
      return 'bg-primary/10 text-primary';
    case 'task_assigned':
    case 'task_status_changed':
      return 'bg-secondary text-foreground';
    case 'task_completed':
      return 'bg-success/10 text-success';
    case 'completion_requested':
      return 'bg-warning/10 text-warning-foreground';
    case 'completion_approved':
      return 'bg-success/10 text-success';
    case 'completion_rejected':
      return 'bg-destructive/10 text-destructive';
    case 'dispute_created':
    case 'dispute_resolved':
      return 'bg-warning/10 text-warning-foreground';
    default:
      return 'bg-muted text-muted-foreground';
  }
};

const NotificationItem = ({ 
  notification, 
  onMarkRead,
  onClick 
}: { 
  notification: Notification; 
  onMarkRead: (id: string) => void;
  onClick: (notification: Notification) => void;
}) => {
  const handleClick = () => {
    if (!notification.read) {
      onMarkRead(notification.id);
    }
    onClick(notification);
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        "w-full flex items-start gap-3 p-4 text-left border-b border-border transition-colors hover:bg-muted/50 active:bg-muted",
        !notification.read && "bg-primary/5"
      )}
    >
      <div className={cn(
        "flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center",
        getNotificationColor(notification.type)
      )}>
        {getNotificationIcon(notification.type)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h3 className={cn(
            "text-sm line-clamp-1",
            !notification.read ? "font-semibold text-foreground" : "font-medium text-muted-foreground"
          )}>
            {notification.title}
          </h3>
          {!notification.read && (
            <span className="flex-shrink-0 w-2 h-2 rounded-full bg-primary mt-1.5" />
          )}
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
          {notification.message}
        </p>
        <p className="text-xs text-muted-foreground/70 mt-1">
          {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
        </p>
      </div>
    </button>
  );
};

const NotificationSkeleton = () => (
  <div className="flex items-start gap-3 p-4 border-b border-border">
    <Skeleton className="w-10 h-10 rounded-full" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-1/4" />
    </div>
  </div>
);

const Notifications = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();

  const handleNotificationClick = (notification: Notification) => {
    // Navigate to messages thread for message notifications
    if (notification.type === 'new_message' && notification.task_id) {
      navigate('/messages', { state: { selectedTaskId: notification.task_id } });
    } else if (notification.task_id) {
      navigate(`/task/${notification.task_id}`);
    } else if (notification.bid_id) {
      navigate(`/bid/${notification.bid_id}`);
    }
  };
  if (loading) {
    return <NotificationsPageSkeleton />;
  }

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="min-h-screen bg-background flex flex-col"
    >
      {/* Header */}
      <div className="sticky top-0 z-10 bg-primary text-primary-foreground">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate(-1)}
              className="h-10 w-10 border-primary-foreground/30 bg-primary/20 text-primary-foreground hover:bg-primary/40"
            >
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <div>
              <h1 className="text-lg font-semibold">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-xs text-primary-foreground/70">{unreadCount} unread</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs h-9"
              >
                <CheckCheck className="w-4 h-4 mr-1" />
                Mark all read
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/notifications-settings')}
              className="h-9 w-9"
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <BellOff className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-1">No notifications yet</h3>
            <p className="text-sm text-muted-foreground max-w-[250px]">
              When you receive notifications about tasks, bids, or messages, they'll appear here.
            </p>
          </div>
        ) : (
          <div>
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkRead={markAsRead}
                onClick={handleNotificationClick}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default Notifications;
