import { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import Button from './Button';
import Spinner from './Spinner';

// Subscribes to the desktop auto-updater state exposed via the preload
// bridge (window.electron.updates). Renders nothing in the browser and while
// the updater is idle, so web users never see it.
export default function UpdateIndicator() {
  const [state, setState] = useState(null);
  const [installing, setInstalling] = useState(false);
  const updates = typeof window !== 'undefined' ? window.electron?.updates : null;

  useEffect(() => {
    if (!updates) {
      return undefined;
    }

    let active = true;

    void updates.getState().then((initial) => {
      if (active) setState(initial);
    });

    const unsubscribe = updates.onStateChange((next) => {
      if (active) setState(next);
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [updates]);

  if (!updates || !state || state.status === 'idle' || state.status === 'error') {
    return null;
  }

  if (state.status === 'checking') {
    return (
      <div className="update-indicator update-indicator--checking" title="Checking for updates">
        <Spinner size="sm" />
      </div>
    );
  }

  if (state.status === 'downloading') {
    return (
      <div className="update-indicator" title={`Downloading update${state.version ? ` ${state.version}` : ''}`}>
        <RefreshCw size={15} className="update-indicator__spin" />
        <div className="update-indicator__progress">
          <div className="update-indicator__progress-bar" style={{ width: `${state.progress || 0}%` }} />
        </div>
        <span className="update-indicator__percent">{state.progress || 0}%</span>
      </div>
    );
  }

  if (state.status === 'ready') {
    return (
      <div className="update-indicator update-indicator--ready">
        <Download size={15} />
        <span>{state.version ? `${state.version} ready` : 'Update ready'}</span>
        <Button
          type="button"
          variant="ghost"
          disabled={installing}
          onClick={async () => {
            setInstalling(true);
            const result = await updates.installUpdate();
            if (!result?.ok) {
              setInstalling(false);
            }
          }}
        >
          {installing ? <Spinner size="sm" /> : 'Install now'}
        </Button>
      </div>
    );
  }

  return null;
}
