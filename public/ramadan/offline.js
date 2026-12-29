if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/ramadan/sw.js', { scope: '/ramadan' }).catch(() => {}));
