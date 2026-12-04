import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type { BackendOption, FrontendOption, PreviewResult } from '../api/types';
import { ErrorMessage } from '../components/ErrorMessage';
import { validateProjectName, validateTargetDir, type ProjectSettings as Settings } from '../state/wizard';

interface Props {
  frontend: FrontendOption;
  backend: BackendOption;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onBack: () => void;
  onPreview: (preview: PreviewResult) => void;
}

/** Step 2 — project name, target folder, build tool and database. */
export function ProjectSettings({ frontend, backend, settings, onChange, onBack, onPreview }: Props) {
  const [touched, setTouched] = useState({ projectName: false, targetDir: false });
  const [targetCheck, setTargetCheck] = useState<{ ok: boolean; message: string }>();
  const [submitError, setSubmitError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const nameError = validateProjectName(settings.projectName);
  const dirError = validateTargetDir(settings.targetDir);
  const canSubmit = !nameError && !dirError && !!settings.buildTool && !!settings.database && !busy;

  const checkTarget = async () => {
    setTargetCheck(undefined);
    if (nameError || dirError) return;
    try {
      const { outputPath } = await api.validateTarget(settings.targetDir, settings.projectName);
      setTargetCheck({ ok: true, message: `可以使用：將建立於 ${outputPath}` });
    } catch (e) {
      setTargetCheck({ ok: false, message: (e as Error).message });
    }
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setTouched({ projectName: true, targetDir: true });
    if (!canSubmit) return;
    setBusy(true);
    setSubmitError(undefined);
    try {
      const preview = await api.preview({ frontend: frontend.id, backend: backend.id, ...settings });
      onPreview(preview);
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const update = (patch: Partial<Settings>) => {
    setTargetCheck(undefined);
    onChange(patch);
  };

  return (
    <section>
      <h2>2. 專案設定</h2>
      <p className="muted">
        技術架構：{frontend.label} + {backend.label}
      </p>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="projectName">專案名稱</label>
          <input
            id="projectName"
            value={settings.projectName}
            placeholder="my-app"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={touched.projectName && !!nameError}
            aria-describedby="projectName-help"
            onChange={(e) => update({ projectName: e.target.value.trim() })}
            onBlur={() => {
              setTouched((t) => ({ ...t, projectName: true }));
              void checkTarget();
            }}
          />
          <small id="projectName-help" className={touched.projectName && nameError ? 'error' : 'muted'}>
            {touched.projectName && nameError
              ? nameError
              : '小寫英文字母開頭，可含小寫英數字與連字號，例如 order-portal。'}
          </small>
        </div>

        <div className="field">
          <label htmlFor="targetDir">目標資料夾（絕對路徑）</label>
          <input
            id="targetDir"
            value={settings.targetDir}
            placeholder={"/Users/me/projects 或 C:\\projects"}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={touched.targetDir && !!dirError}
            aria-describedby="targetDir-help"
            onChange={(e) => update({ targetDir: e.target.value })}
            onBlur={() => {
              setTouched((t) => ({ ...t, targetDir: true }));
              void checkTarget();
            }}
          />
          <small id="targetDir-help" className={touched.targetDir && dirError ? 'error' : 'muted'}>
            {touched.targetDir && dirError
              ? dirError
              : '資料夾必須已存在；專案會建立在「目標資料夾/專案名稱」，且不會覆寫非空資料夾。'}
          </small>
          {targetCheck && (
            <small className={targetCheck.ok ? 'ok' : 'error'} role="status">
              {targetCheck.message}
            </small>
          )}
        </div>

        <fieldset className="field">
          <legend>建置工具</legend>
          {backend.buildTools.map((b) => (
            <label key={b.id} className="inline">
              <input
                type="radio"
                name="buildTool"
                value={b.id}
                checked={settings.buildTool === b.id}
                onChange={() => update({ buildTool: b.id })}
              />
              {b.label}
              {b.description && <span className="muted small">（{b.description}）</span>}
            </label>
          ))}
        </fieldset>

        <fieldset className="field">
          <legend>資料庫</legend>
          {backend.databases.map((d) => (
            <label key={d.id} className="inline">
              <input
                type="radio"
                name="database"
                value={d.id}
                checked={settings.database === d.id}
                onChange={() => update({ database: d.id })}
              />
              {d.label}
            </label>
          ))}
        </fieldset>

        <ErrorMessage message={submitError} />
        <div className="actions">
          <button type="button" className="secondary" onClick={onBack}>
            上一步
          </button>
          <button type="submit" disabled={busy}>
            {busy ? '計算預覽中…' : '下一步：預覽'}
          </button>
        </div>
      </form>
    </section>
  );
}
