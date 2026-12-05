import { useState, type FormEvent } from 'react';
import { api } from '../api/client';
import type {
  BackendOption,
  CommunitySkillOption,
  FrontendOption,
  PreviewResult,
} from '../api/types';
import { ErrorMessage } from '../components/ErrorMessage';
import {
  communitySkillDependencies,
  validatePackages,
  validatePorts,
  validateProjectName,
  validateTargetDir,
  type ProjectSettings as Settings,
} from '../state/wizard';

interface Props {
  frontend: FrontendOption;
  backend: BackendOption;
  communitySkills: CommunitySkillOption[];
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onBack: () => void;
  onPreview: (preview: PreviewResult) => void;
}

/** Step 2 — project name, target folder, build tool, database, packages and ports. */
export function ProjectSettings({ frontend, backend, communitySkills, settings, onChange, onBack, onPreview }: Props) {
  const [touched, setTouched] = useState({ projectName: false, targetDir: false });
  const [targetCheck, setTargetCheck] = useState<{ ok: boolean; message: string }>();
  const [submitError, setSubmitError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const nameError = validateProjectName(settings.projectName);
  const dirError = validateTargetDir(settings.targetDir);
  const portErrors = validatePorts(settings.frontendPort, settings.backendPort);
  const portsOk = !portErrors.frontend && !portErrors.backend;
  const packagesError = validatePackages(backend, settings.database, settings.packages);
  const canSubmit =
    !nameError &&
    !dirError &&
    portsOk &&
    !packagesError &&
    !!settings.buildTool &&
    !!settings.database &&
    !busy;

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

        {backend.packages.length > 0 && (
          <fieldset className="field" aria-describedby="packages-help">
            <legend>套件</legend>
            <small className="muted">已固定內建：Spring Web、Spring Boot Actuator。</small>
            <div className="package-groups">
              {groupBy(backend.packages).map(([group, items]) => (
                <div key={group} className="package-group">
                  <div className="package-group-title">{group}</div>
                  {items.map((p) => (
                    <label key={p.id} className="inline package">
                      <input
                        type="checkbox"
                        checked={settings.packages.includes(p.id)}
                        onChange={(e) =>
                          update({
                            packages: e.target.checked
                              ? [...settings.packages, p.id]
                              : settings.packages.filter((id) => id !== p.id),
                          })
                        }
                      />
                      <span>
                        {p.label}
                        <span className="muted small">（{p.description}）</span>
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
            <small id="packages-help" className={packagesError ? 'error' : 'muted'} role={packagesError ? 'alert' : undefined}>
              {packagesError ?? `已選 ${settings.packages.length} 個套件。`}
            </small>
          </fieldset>
        )}

        <fieldset className="field">
          <legend>連接埠</legend>
          <div className="two-col port-fields">
            <PortField
              id="frontendPort"
              label={`前端（${frontend.label}）`}
              value={settings.frontendPort}
              defaultPort={frontend.defaultPort}
              error={portErrors.frontend}
              onChange={(frontendPort) => update({ frontendPort })}
            />
            <PortField
              id="backendPort"
              label={`後端（${backend.label}）`}
              value={settings.backendPort}
              defaultPort={backend.defaultPort}
              error={portErrors.backend}
              onChange={(backendPort) => update({ backendPort })}
            />
          </div>
          {portsOk && (
            <small className="muted" role="note">
              前端開發伺服器 http://localhost:{settings.frontendPort} 會把 /api/* 代理到後端
              http://localhost:{settings.backendPort}，產生的設定會自動對應，前端可直接呼叫後端 API。
            </small>
          )}
        </fieldset>

        {communitySkills.length > 0 && (
          <CommunitySkillsField
            options={communitySkills}
            selected={settings.communitySkills}
            onChange={(ids) => update({ communitySkills: ids })}
          />
        )}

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

interface PortFieldProps {
  id: string;
  label: string;
  value: number;
  defaultPort: number;
  error?: string;
  onChange: (port: number) => void;
}

function PortField({ id, label, value, defaultPort, error, onChange }: PortFieldProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={1024}
        max={65535}
        value={Number.isFinite(value) ? value : ''}
        aria-invalid={!!error}
        aria-describedby={`${id}-help`}
        onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
      />
      <small id={`${id}-help`} className={error ? 'error' : 'muted'}>
        {error ?? `預設 ${defaultPort}`}
        {!error && value !== defaultPort && (
          <>
            {' '}
            <button type="button" className="link" onClick={() => onChange(defaultPort)}>
              還原預設
            </button>
          </>
        )}
      </small>
    </div>
  );
}

/** Groups items by their `group`, keeping catalog order. */
function groupBy<T extends { group: string }>(packages: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const p of packages) groups.set(p.group, [...(groups.get(p.group) ?? []), p]);
  return Array.from(groups);
}

interface CommunitySkillsFieldProps {
  options: CommunitySkillOption[];
  selected: string[];
  onChange: (ids: string[]) => void;
}

/** Optional third-party Agent Skills; the generated project only gets an install script. */
function CommunitySkillsField({ options, selected, onChange }: CommunitySkillsFieldProps) {
  const extra = communitySkillDependencies(options, selected);
  const toggle = (id: string, on: boolean) =>
    onChange(on ? [...selected, id] : selected.filter((s) => s !== id));
  return (
    <fieldset className="field" aria-describedby="community-skills-help">
      <legend>社群 Agent Skills（選用）</legend>
      <small className="muted">
        第三方提供的 UI／動畫／設計 Skills（皆為 MIT 授權，版本固定）。ProjectCreator 不會自動下載：
        產生的專案會附 <code>scripts/skills/install-community-skills.sh</code>，請先閱讀
        <code>docs/community-skills.md</code> 檢視內容後再自行執行安裝。
      </small>
      <div className="package-groups">
        {groupBy(options).map(([group, items]) => (
          <div key={group} className="package-group">
            <div className="package-group-title">{group}</div>
            {items.map((o) => (
              <label key={o.id} className="inline package">
                <input
                  type="checkbox"
                  checked={selected.includes(o.id)}
                  onChange={(e) => toggle(o.id, e.target.checked)}
                />
                <span>
                  {o.label}
                  {extra.includes(o.id) && <span className="badge badge-ok small">將一併安裝</span>}
                  <span className="muted small">（{o.description}；{o.repo}）</span>
                  {o.requirements && <span className="small block">需要：{o.requirements}</span>}
                  {o.warning && <span className="small block warn-text">⚠️ {o.warning}</span>}
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
      <small id="community-skills-help" className="muted">
        已選 {selected.length} 個
        {extra.length > 0 && `，另會一併安裝它們引用的 ${extra.join('、')}`}。
      </small>
    </fieldset>
  );
}
