import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import SmoothScroll from './components/layout/SmoothScroll';
import { prefetchPublicShellAssets } from './lib/navigationPrefetch';
import { useThemeStore } from './store/themeStore';
import { isElectron } from './lib/runtime';
import './styles/globals.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {isElectron() ? <HashRouter><SmoothScroll><AppFrame /></SmoothScroll></HashRouter> : <BrowserRouter><SmoothScroll><AppFrame /></SmoothScroll></BrowserRouter>}
    </QueryClientProvider>
  </React.StrictMode>
);

function AppFrame() {
  const theme = useThemeStore((state) => state.theme);

  return (
    <>
      <ThemeSync theme={theme} />
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3200,
          style: {
            background: theme === 'dark' ? '#141414' : '#FFFFFF',
            color: theme === 'dark' ? '#F0F0F0' : '#101010',
            border: theme === 'dark' ? '1px solid #2A2A2A' : '1px solid #E6E6E6',
          },
        }}
      />
    </>
  );
}

function ThemeSync({ theme }) {
  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return null;
}

const schedulePrefetch = window.requestIdleCallback
  ? (callback) => window.requestIdleCallback(callback, { timeout: 2000 })
  : (callback) => window.setTimeout(callback, 1500);

schedulePrefetch(() => {
  prefetchPublicShellAssets();
});
