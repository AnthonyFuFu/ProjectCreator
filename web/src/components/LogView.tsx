import type { GenerationLogEntry } from '../api/types';

export function LogView({ entries }: { entries: GenerationLogEntry[] }) {
  if (entries.length === 0) return <p className="muted">尚無日誌。</p>;
  return (
    <ul className="log-view" aria-label="生成日誌">
      {entries.map((e, i) => (
        <li key={i} className={`log-${e.level}`}>
          <time>{new Date(e.timestamp).toLocaleTimeString()}</time>
          <span className="log-level">{e.level.toUpperCase()}</span>
          <span>{e.message}</span>
        </li>
      ))}
    </ul>
  );
}
