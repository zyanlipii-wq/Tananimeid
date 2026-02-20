importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDT8VfyUR374ed-1bcPDaYoNLFVi0DDad8",
  authDomain: "tanimeid-fb2cc.firebaseapp.com",
  projectId: "tanimeid-fb2cc",
  storageBucket: "tanimeid-fb2cc.firebasestorage.app",
  messagingSenderId: "856350366442",
  appId: "1:856350366442:web:ce2d567dfc47b45e315593"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  self.registration.showNotification(payload.notification.title, {
    body: payload.notification.body,
    icon: '/icon-192.png',
    badge: '/icon-72.png',
    data: payload.data
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.actionUrl || '/'));
});
