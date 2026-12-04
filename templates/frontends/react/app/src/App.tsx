import { useEffect, useState } from 'react';
import { checkHealth } from './api/health';
import { PROJECT_NAME } from './config';
import './App.css';

type BackendStatus = 'unknown' | 'up' | 'down';

export default function App() {
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('unknown');

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal)
      .then(() => setBackendStatus('up'))
      .catch(() => {
        if (!controller.signal.aborted) setBackendStatus('down');
      });
    return () => controller.abort();
  }, []);

  return (
    <main>
      <h1>Hello, {PROJECT_NAME}</h1>
      <p>這是由 ProjectCreator 產生的 React 起始畫面。</p>
      <p>
        後端健康檢查狀態：<strong data-testid="backend-status">{backendStatus}</strong>
      </p>
      <p>
        請參考專案根目錄的 <code>AGENTS.md</code> 與 <code>docs/architecture.md</code> 以繼續開發。
      </p>
    </main>
  );
}
