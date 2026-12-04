import { useState } from 'react';
import { api } from '../api/client';
import type { GenerateRequestOptions, PreviewResult } from '../api/types';
import { CommandList } from '../components/CommandList';
import { ErrorMessage } from '../components/ErrorMessage';
import { FileTree } from '../components/FileTree';

interface Props {
  options: GenerateRequestOptions;
  preview: PreviewResult;
  onBack: () => void;
  onStarted: (id: string) => void;
}

/**
 * Step 3 — show target path, file list and command list. Nothing is written
 * or executed until the user explicitly ticks the confirmation and clicks
 * the generate button (security requirement §5.1).
 */
export function Preview({ options, preview, onBack, onStarted }: Props) {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const start = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const { id } = await api.startGeneration(options);
      onStarted(id);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <section>
      <h2>3. 預覽並確認</h2>

      <h3>目標路徑</h3>
      <p>
        <code className="path">{preview.outputPath}</code>
      </p>

      {preview.warnings.length > 0 && (
        <div className="alert alert-warn">
          <ul>
            {preview.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="two-col">
        <div>
          <h3>將建立的檔案</h3>
          <FileTree entries={preview.files} />
        </div>
        <div>
          <h3>生成時將執行的指令</h3>
          <CommandList commands={preview.commands} />
          <p className="muted small">
            建置／測試驗證指令（mvnw / gradlew / npm）不會在此階段執行；生成完成後會另外列出並再次請你確認。
          </p>
        </div>
      </div>

      <label className="confirm">
        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        我已確認上述目標路徑、檔案清單與指令清單，同意開始產生專案。
      </label>

      <ErrorMessage message={error} />
      <div className="actions">
        <button type="button" className="secondary" onClick={onBack} disabled={busy}>
          上一步：修改設定
        </button>
        <button type="button" onClick={start} disabled={!confirmed || busy}>
          {busy ? '啟動中…' : '開始產生專案'}
        </button>
      </div>
    </section>
  );
}
