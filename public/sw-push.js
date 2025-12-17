// Service Worker for Push Notifications
// This file handles push notification events for the Taskigate PWA

// Push event - triggered when a push notification is received
self.addEventListener('push', function(event) {
  console.log('[SW Push] Push notification received');
  
  let data = {};
  
  if (event.data) {
    try {
      data = event.data.json();
      console.log('[SW Push] Push data:', data);
    } catch (e) {
      console.log('[SW Push] Could not parse push data as JSON:', e);
      data = {
        title: 'Taskigate',
        body: event.data.text() || 'You have a new notification',
      };
    }
  }

  const title = data.title || 'Taskigate';
  const options = {
    body: data.body || 'You have a new notification',
    icon: data.icon || '/pwa-192x192.png',
    badge: data.badge || '/favicon-32x32.png',
    tag: data.tag || 'default',
    data: data.data || {},
    vibrate: [100, 50, 100],
    requireInteraction: data.data?.type === 'new_message' || data.data?.type === 'bid_accepted',
    actions: getNotificationActions(data.data?.type),
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Get contextual actions based on notification type
function getNotificationActions(type) {
  switch (type) {
    case 'new_bid':
      return [
        { action: 'view', title: 'View Bid' },
        { action: 'dismiss', title: 'Dismiss' }
      ];
    case 'new_message':
      return [
        { action: 'reply', title: 'Reply' },
        { action: 'view', title: 'View' }
      ];
    case 'bid_accepted':
      return [
        { action: 'view', title: 'View Task' },
      ];
    case 'completion_requested':
      return [
        { action: 'review', title: 'Review' },
        { action: 'view', title: 'View Details' }
      ];
    default:
      return [
        { action: 'view', title: 'View' },
        { action: 'dismiss', title: 'Dismiss' }
      ];
  }
}

// Notification click event - handles user interaction with notifications
self.addEventListener('notificationclick', function(event) {
  console.log('[SW Push] Notification clicked:', event.notification.tag);
  
  event.notification.close();
  
  const data = event.notification.data || {};
  let url = '/';
  
  // Determine the correct URL based on notification type and data
  // Fixed: Use /task/ not /tasks/
  if (data.type === 'new_message') {
    // Navigate to messages page - the app will handle selecting the right conversation
    url = '/messages';
  } else if (data.bidId && data.taskId) {
    // Navigate to specific bid details
    url = `/task/${data.taskId}/bid/${data.bidId}`;
  } else if (data.taskId) {
    // Navigate to task details
    url = `/task/${data.taskId}`;
  } else {
    // Fallback based on notification type
    switch (data.type) {
      case 'bid_accepted':
      case 'bid_rejected':
      case 'new_bid':
        url = '/my-tasks';
        break;
      case 'task_assigned':
      case 'task_status_changed':
      case 'task_completed':
      case 'completion_requested':
      case 'completion_approved':
      case 'completion_rejected':
        url = data.taskId ? `/task/${data.taskId}` : '/my-tasks';
        break;
      case 'dispute_created':
      case 'dispute_resolved':
        url = '/disputes';
        break;
      default:
        url = '/notifications';
    }
  }

  // Handle action buttons if clicked
  if (event.action === 'dismiss') {
    return; // Just close the notification
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(function(clientList) {
        // Check if there's already an open window
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            client.focus();
            // Navigate to the appropriate page
            client.postMessage({
              type: 'NOTIFICATION_CLICK',
              url: url,
              data: data
            });
            return;
          }
        }
        // If no window is open, open a new one
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
});

// Notification close event - for analytics/tracking
self.addEventListener('notificationclose', function(event) {
  console.log('[SW Push] Notification closed:', event.notification.tag);
});

// Listen for messages from the main app
self.addEventListener('message', function(event) {
  console.log('[SW Push] Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
