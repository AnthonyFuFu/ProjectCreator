import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { StackDefinition } from '../api/types';
import { ErrorMessage } from '../components/ErrorMessage';

interface Props {
  selectedId?: string;
  onSelect: (stack: StackDefinition) => void;
}

/** Step 1 — options come from the server's stack registry, never hard-coded. */
export function StackSelect({ selectedId, onSelect }: Props) {
  const [stacks, setStacks] = useState<StackDefinition[]>();
  const [error, setError] = useState<string>();
  const [choice, setChoice] = useState(selectedId);

  useEffect(() => {
    let active = true;
    api
      .listStacks()
      .then((s) => {
        if (!active) return;
        setStacks(s);
        setChoice((c) => c ?? s[0]?.id);
      })
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, []);

  const chosen = stacks?.find((s) => s.id === choice);

  return (
    <section>
      <h2>1. 選擇技術架構</h2>
      <ErrorMessage message={error} />
      {!stacks && !error && <p className="muted">載入技術組合中…</p>}
      {stacks && (
        <fieldset className="card-list">
          <legend className="sr-only">技術組合</legend>
          {stacks.map((s) => (
            <label key={s.id} className={`card ${choice === s.id ? 'card-selected' : ''}`}>
              <input
                type="radio"
                name="stack"
                value={s.id}
                checked={choice === s.id}
                onChange={() => setChoice(s.id)}
              />
              <div>
                <strong>{s.label}</strong>
                <p className="muted">{s.description}</p>
                <p className="muted small">
                  前端：{s.frontend.label}　後端：{s.backend.label}　建置工具：
                  {s.buildTools.map((b) => b.label).join(' / ')}　資料庫：
                  {s.databases.map((d) => d.label).join(' / ')}
                </p>
              </div>
            </label>
          ))}
        </fieldset>
      )}
      <div className="actions">
        <button type="button" disabled={!chosen} onClick={() => chosen && onSelect(chosen)}>
          下一步：專案設定
        </button>
      </div>
    </section>
  );
}
