import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Header } from './components/Header';
import { LiveSummarySidebar } from './components/LiveSummarySidebar';
import { ResultsDashboard } from './components/ResultsDashboard';
import { StepProgressBar } from './components/StepProgressBar';
import { WizardSteps } from './components/WizardSteps';
import { DEFAULT_FUNNEL_STATE } from './data/funnelOptions';
import { calculateNicheMatches } from './engine/matchingEngine';
import { useLocalStorageState } from './hooks/useLocalStorageState';
import type {
  CandidateKitState,
  FunnelState,
  NicheMatch,
  SimulatorConfig,
} from './types/funnel';

const DEFAULT_SIMULATOR_CONFIG: SimulatorConfig = {
  selectedNicheId: null,
  hourlyWageUsd: 19,
  weeklyOvertimeHours: 10,
  exchangeRateBrl: 5.7,
  mode: 'net',
  taxRatePercent: 14,
  monthlyHousingCostUsd: 400,
  employerFreeHousing: true,
};

const DEFAULT_KIT_STATE: CandidateKitState = {
  fullName: '',
  cityStateBr: '',
  email: '',
  phoneWhatsapp: '',
  customResumeText: null,
  customEmailText: null,
  checkedChecklistIds: [],
};

export default function App() {
  const [funnel, setFunnel, resetFunnel] = useLocalStorageState<FunnelState>(
    'rota_h2_funnel_v1',
    DEFAULT_FUNNEL_STATE
  );
  const [simulatorConfig, setSimulatorConfig, resetSimulator] =
    useLocalStorageState<SimulatorConfig>('rota_h2_simulator_v1', DEFAULT_SIMULATOR_CONFIG);
  const [kitState, setKitState, resetKit] = useLocalStorageState<CandidateKitState>(
    'rota_h2_kit_v1',
    DEFAULT_KIT_STATE
  );

  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const matches = useMemo(() => calculateNicheMatches(funnel), [funnel]);

  const completedSteps = useMemo(() => {
    const done: number[] = [];
    if (funnel.professions.length > 0 || funnel.customProfession.trim().length > 0) done.push(1);
    if (funnel.skills.length > 0) done.push(2);
    if (funnel.startWindow && funnel.duration && funnel.visaPreference) done.push(3);
    if (funnel.regions.length > 0) done.push(4);
    if (funnel.minHourlyWage >= 14) done.push(5);
    return done;
  }, [funnel]);

  const updateFunnel = (patch: Partial<FunnelState>) => {
    setFunnel((prev) => ({ ...prev, ...patch }));
  };

  const syncSimulatorToTopMatch = (topMatch: NicheMatch | undefined, stateSnapshot: FunnelState) => {
    if (!topMatch) return;
    setSimulatorConfig((prev) => ({
      ...prev,
      selectedNicheId: topMatch.niche.id,
      hourlyWageUsd: topMatch.niche.typicalWageUsd,
      weeklyOvertimeHours: stateSnapshot.overtimePriority ? 10 : 0,
      employerFreeHousing:
        topMatch.niche.visaCode === 'H-2A' ||
        (stateSnapshot.housingPriority && topMatch.niche.housingLikelihood === 'Alta'),
    }));
  };

  const goToStep = (step: number) => {
    const clamped = Math.max(1, Math.min(5, step));
    setFunnel((prev) => ({ ...prev, viewMode: 'wizard', currentStep: clamped }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextStep = () => {
    if (funnel.currentStep < 5) {
      goToStep(funnel.currentStep + 1);
    } else {
      handleShowResults();
    }
  };

  const handleBackStep = () => {
    if (funnel.currentStep > 1) {
      goToStep(funnel.currentStep - 1);
    }
  };

  const handleShowResults = () => {
    const computedMatches = calculateNicheMatches(funnel);
    syncSimulatorToTopMatch(computedMatches[0], funnel);
    setFunnel((prev) => ({ ...prev, viewMode: 'results' }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSimulatorNiche = (match: NicheMatch) => {
    setSimulatorConfig((prev) => ({
      ...prev,
      selectedNicheId: match.niche.id,
      hourlyWageUsd: match.niche.typicalWageUsd,
      employerFreeHousing:
        match.niche.visaCode === 'H-2A' || match.niche.housingLikelihood === 'Alta',
    }));
  };

  const handleResetAll = () => {
    resetFunnel();
    resetSimulator();
    resetKit();
    setMobileSummaryOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrintPlan = () => {
    window.print();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {import.meta.env.VITE_STATIC_PREVIEW === 'true' && (
        <div className="no-print border-b border-amber-300 bg-amber-50 px-4 py-3 text-center text-xs sm:text-sm text-amber-900">
          Prévia no GitHub Pages: esta versão permite avaliar a interface e o fluxo. A consulta dinâmica de vagas do DOL depende do servidor do Google AI Studio e não funciona nesta hospedagem estática.
        </div>
      )}

      <Header
        viewMode={funnel.viewMode}
        currentStep={funnel.currentStep}
        onGoToStep={goToStep}
        onShowResults={handleShowResults}
        onPrintPlan={handlePrintPlan}
      />

      {funnel.viewMode === 'wizard' && (
        <StepProgressBar
          currentStep={funnel.currentStep}
          completedSteps={completedSteps}
          onSelectStep={goToStep}
        />
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {funnel.viewMode === 'wizard' ? (
          <div className="flex flex-col lg:flex-row items-stretch lg:items-start gap-6 lg:gap-8">
            <div className="flex-1 min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`step-${funnel.currentStep}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  <WizardSteps
                    state={funnel}
                    onUpdate={updateFunnel}
                    onNext={handleNextStep}
                    onBack={handleBackStep}
                    onSkip={handleNextStep}
                    onFinish={handleShowResults}
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <LiveSummarySidebar
              state={funnel}
              previewMatches={matches}
              onEditStep={goToStep}
              onGenerateResults={handleShowResults}
              mobileOpen={mobileSummaryOpen}
              onToggleMobile={() => setMobileSummaryOpen((o) => !o)}
            />
          </div>
        ) : (
          <motion.div
            key="results-view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <ResultsDashboard
              state={funnel}
              matches={matches}
              simulatorConfig={simulatorConfig}
              kit={kitState}
              onUpdateSimulator={(patch) =>
                setSimulatorConfig((prev) => ({ ...prev, ...patch }))
              }
              onSelectSimulatorNiche={handleSelectSimulatorNiche}
              onUpdateKit={(patch) => setKitState((prev) => ({ ...prev, ...patch }))}
              onEditStep={goToStep}
              onResetAll={handleResetAll}
              onPrintPlan={handlePrintPlan}
            />
          </motion.div>
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Rota H-2 · Ferramenta independente de pesquisa e planejamento. Não é agência de emprego, escritório de imigração ou órgão governamental.{' '}
            <a
              href="https://seasonaljobs.dol.gov/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-700 underline hover:text-blue-700"
            >
              SeasonalJobs.dol.gov
            </a>
          </span>
          <span>Seus dados ficam salvos apenas no seu navegador (localStorage).</span>
        </div>
      </footer>
    </div>
  );
}
