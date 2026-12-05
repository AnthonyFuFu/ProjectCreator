import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { BackendOption, Catalog, CommunitySkillOption, FrontendOption } from '../api/types';
import { ErrorMessage } from '../components/ErrorMessage';

interface Props {
  selectedFrontendId?: string;
  selectedBackendId?: string;
  onSelect: (frontend: FrontendOption, backend: BackendOption, communitySkills: CommunitySkillOption[]) => void;
}

interface OptionGroupProps<T extends { id: string; label: string; description: string }> {
  name: string;
  legend: string;
  options: T[];
  value?: string;
  onChange: (id: string) => void;
  extra?: (option: T) => string | undefined;
}

function OptionGroup<T extends { id: string; label: string; description: string }>({
  name,
  legend,
  options,
  value,
  onChange,
  extra,
}: OptionGroupProps<T>) {
  return (
    <fieldset className="card-list">
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.id} className={`card ${value === o.id ? 'card-selected' : ''}`}>
          <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
          <div>
            <strong>{o.label}</strong>
            <p className="muted">{o.description}</p>
            {extra?.(o) && <p className="muted small">{extra(o)}</p>}
          </div>
        </label>
      ))}
    </fieldset>
  );
}

/** Step 1 — frontend and backend are chosen independently from the server catalog. */
export function StackSelect({ selectedFrontendId, selectedBackendId, onSelect }: Props) {
  const [catalog, setCatalog] = useState<Catalog>();
  const [error, setError] = useState<string>();
  const [frontendId, setFrontendId] = useState(selectedFrontendId);
  const [backendId, setBackendId] = useState(selectedBackendId);

  useEffect(() => {
    let active = true;
    api
      .getCatalog()
      .then((c) => {
        if (!active) return;
        setCatalog(c);
        setFrontendId((v) => v ?? c.frontends[0]?.id);
        setBackendId((v) => v ?? c.backends[0]?.id);
      })
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, []);

  const frontend = catalog?.frontends.find((f) => f.id === frontendId);
  const backend = catalog?.backends.find((b) => b.id === backendId);

  return (
    <section>
      <h2>1. 選擇技術架構</h2>
      <ErrorMessage message={error} />
      {!catalog && !error && <p className="muted">載入技術選項中…</p>}
      {catalog && (
        <div className="two-col">
          <OptionGroup
            name="frontend"
            legend="前端"
            options={catalog.frontends}
            value={frontendId}
            onChange={setFrontendId}
          />
          <OptionGroup
            name="backend"
            legend="後端"
            options={catalog.backends}
            value={backendId}
            onChange={setBackendId}
            extra={(b) =>
              `建置工具：${b.buildTools.map((t) => t.label).join(' / ')}　資料庫：${b.databases
                .map((d) => d.label)
                .join(' / ')}`
            }
          />
        </div>
      )}
      {frontend && backend && (
        <p className="muted">
          將產生：<strong>{frontend.label}</strong> 前端 + <strong>{backend.label}</strong> 後端
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          disabled={!frontend || !backend}
          onClick={() => frontend && backend && onSelect(frontend, backend, catalog?.communitySkills ?? [])}
        >
          下一步：專案設定
        </button>
      </div>
    </section>
  );
}
