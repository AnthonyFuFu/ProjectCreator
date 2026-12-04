import type { PlannedCommand } from '../api/types';

export function formatCommand(cmd: Pick<PlannedCommand, 'command' | 'args'>): string {
  return [cmd.command, ...cmd.args].join(' ');
}

export function CommandList({ commands }: { commands: PlannedCommand[] }) {
  if (commands.length === 0) {
    return <p className="muted">此步驟不會執行任何指令。</p>;
  }
  return (
    <ol className="command-list">
      {commands.map((c) => (
        <li key={c.id}>
          <code>{formatCommand(c)}</code>
          <div className="muted">
            用途：{c.purpose}
            <br />
            工作目錄：<code>{c.cwd}</code>
          </div>
        </li>
      ))}
    </ol>
  );
}
