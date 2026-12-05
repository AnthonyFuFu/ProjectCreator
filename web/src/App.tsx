import { useReducer } from 'react';
import { ErrorMessage } from './components/ErrorMessage';
import { Preview } from './pages/Preview';
import { Progress } from './pages/Progress';
import { ProjectSettings } from './pages/ProjectSettings';
import { Results } from './pages/Results';
import { StackSelect } from './pages/StackSelect';
import { initialWizardState, toRequestOptions, wizardReducer, type WizardStep } from './state/wizard';
import { useGeneration } from './state/useGeneration';

const STEPS: { id: WizardStep; label: string }[] = [
  { id: 'stack', label: '技術架構' },
  { id: 'settings', label: '專案設定' },
  { id: 'preview', label: '預覽確認' },
  { id: 'generation', label: '生成與結果' },
];

export function App() {
  const [wizard, dispatch] = useReducer(wizardReducer, initialWizardState);
  const generation = useGeneration(wizard.generationId);
  const options = toRequestOptions(wizard);
  const currentIndex = STEPS.findIndex((s) => s.id === wizard.step);

  return (
    <div className="app">
      <header>
        <h1>ProjectCreator</h1>
        <p className="muted">在本機產生可直接交給 AI Agent 接手開發的專案骨架</p>
        <ol className="stepper">
          {STEPS.map((s, i) => (
            <li
              key={s.id}
              className={i === currentIndex ? 'current' : i < currentIndex ? 'done' : ''}
              aria-current={i === currentIndex ? 'step' : undefined}
            >
              {s.label}
            </li>
          ))}
        </ol>
      </header>

      <main>
        {wizard.step === 'stack' && (
          <StackSelect
            selectedFrontendId={wizard.frontend?.id}
            selectedBackendId={wizard.backend?.id}
            onSelect={(frontend, backend, communitySkills) =>
              dispatch({ type: 'selectStack', frontend, backend, communitySkills })
            }
          />
        )}

        {wizard.step === 'settings' && wizard.frontend && wizard.backend && (
          <ProjectSettings
            frontend={wizard.frontend}
            backend={wizard.backend}
            communitySkills={wizard.communitySkillOptions}
            settings={wizard.settings}
            onChange={(settings) => dispatch({ type: 'updateSettings', settings })}
            onBack={() => dispatch({ type: 'goTo', step: 'stack' })}
            onPreview={(preview) => dispatch({ type: 'showPreview', preview })}
          />
        )}

        {wizard.step === 'preview' && wizard.preview && options && (
          <Preview
            options={options}
            preview={wizard.preview}
            onBack={() => dispatch({ type: 'goTo', step: 'settings' })}
            onStarted={(id) => dispatch({ type: 'startedGeneration', id })}
          />
        )}

        {wizard.step === 'generation' && (
          <>
            <ErrorMessage message={generation.error} />
            {!generation.state && !generation.error && <p className="muted">連線至生成服務中…</p>}
            {generation.state &&
              (generation.state.phase === 'generating' ? (
                <Progress state={generation.state} />
              ) : (
                <Results state={generation.state} onRestart={() => dispatch({ type: 'reset' })} />
              ))}
          </>
        )}
      </main>
    </div>
  );
}
