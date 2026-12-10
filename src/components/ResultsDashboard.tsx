import React, { useState } from 'react';
import { ArrowLeft, Printer, RotateCcw } from 'lucide-react';
import { useLocalStorageState } from '../hooks/useLocalStorageState';
import { ApplicationTracker, type TrackedOpportunity } from './ApplicationTracker';
import {
  DURATION_OPTIONS,
  ENGLISH_OPTIONS,
  EXPERIENCE_OPTIONS,
  PROFESSION_OPTIONS,
  VISA_OPTIONS,
} from '../data/funnelOptions';
import { calculateSeasonalityTimeline } from '../engine/matchingEngine';
import type {
  CandidateKitState,
  DolSampleJob,
  FunnelState,
  NicheMatch,
  SimulatorConfig,
} from '../types/funnel';
import { EarningsSimulator } from './EarningsSimulator';
import { NicheMatchCard } from './NicheMatchCard';
import { SeasonalityAndKit } from './SeasonalityAndKit';

interface ResultsDashboardProps {
  state: FunnelState;
  matches: NicheMatch[];
  simulatorConfig: SimulatorConfig;
  kit: CandidateKitState;
  onUpdateSimulator: (patch: Partial<SimulatorConfig>) => void;
  onSelectSimulatorNiche: (match: NicheMatch) => void;
  onUpdateKit: (patch: Partial<CandidateKitState>) => void;
  onEditStep: (step: number) => void;
  onResetAll: () => void;
  onPrintPlan: () => void;
}

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({
  state,
  matches,
  simulatorConfig,
  kit,
  onUpdateSimulator,
  onSelectSimulatorNiche,
  onUpdateKit,
  onEditStep,
  onResetAll,
  onPrintPlan,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [selectedEtaCase, setSelectedEtaCase] = useState<string>('');
  const [trackedOpportunities, setTrackedOpportunities] = useLocalStorageState<TrackedOpportunity[]>(
    'rota_h2_applications_v1',
    []
  );

  const handleSaveOpportunity = (job: DolSampleJob) => {
    const now = new Date().toISOString();
    const id = job.caseNumber || [job.jobTitle, job.employerName, job.city, job.state].join('|');
    setTrackedOpportunities((current) => {
      if (current.some((item) => item.id === id)) return current;
      return [...current, { ...job, id, status: 'saved', notes: '', savedAt: now, updatedAt: now }];
    });
  };

  const handleUpdateOpportunity = (id: string, patch: Partial<TrackedOpportunity>) => {
    setTrackedOpportunities((current) =>
      current.map((item) => item.id === id
        ? { ...item, ...patch, updatedAt: new Date().toISOString() }
        : item
      )
    );
  };

  const topMatch = matches[0];
  const timeline = calculateSeasonalityTimeline(state.startWindow);
  const durationMeta =
    DURATION_OPTIONS.find((d) => d.value === state.duration) ?? DURATION_OPTIONS[1];
  const expLabel =
    EXPERIENCE_OPTIONS.find((e) => e.value === state.experience)?.labelPt ?? '';
  const engLabel =
    ENGLISH_OPTIONS.find((e) => e.value === state.englishLevel)?.labelPt ?? '';
  const visaLabel =
    VISA_OPTIONS.find((v) => v.value === state.visaPreference)?.labelPt ?? '';
  const selectedProfLabels = PROFESSION_OPTIONS.filter((p) =>
    state.professions.includes(p.id)
  ).map((p) => p.labelPt);
  if (state.customProfession.trim()) {
    selectedProfLabels.push(state.customProfession.trim());
  }

  const handleSimulateFromCard = (match: NicheMatch) => {
    onSelectSimulatorNiche(match);
    const el = document.getElementById('secao-simulador');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePickEtaCase = (caseNumber: string) => {
    setSelectedEtaCase(caseNumber);
    const el = document.getElementById('secao-kit');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-8">
      {/* PRINT-ONLY EXECUTIVE HEADER */}
      <div className="print-only hidden pb-5 border-b-2 border-slate-900">
        <div className="flex items-baseline justify-between">
          <div className="text-2xl font-extrabold tracking-tight text-slate-900">Rota H-2</div>
          <div className="text-xs font-mono text-slate-600">
            Plano de Busca Sazonal EUA · Gerado em{' '}
            {new Date().toLocaleDateString('pt-BR')}
          </div>
        </div>
        <p className="text-xs text-slate-700 mt-2">
          Perfil: {selectedProfLabels.join(', ') || 'Busca ampla'} · Experiência: {expLabel} ·
          Inglês: {engLabel} · Visto: {visaLabel} · Contrato: {durationMeta.rangeLabel}
        </p>
      </div>

      {/* HERO DIAGNOSTIC HEADER */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-slate-500">
              Painel de Diagnóstico e Oportunidades · SeasonalJobs.dol.gov
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Seu mapa de oportunidades sazonais nos EUA
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Mapeamos seu perfil para os{' '}
              <strong className="text-slate-900">{matches.length} nichos mais compatíveis</strong>{' '}
              do Departamento do Trabalho dos EUA, com links filtrados prontos para candidatura
              direta.
            </p>
          </div>

          {/* Primary Toolbar Actions */}
          <div className="no-print flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Ajustar respostas
            </button>

            <button
              type="button"
              onClick={onPrintPlan}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Exportar Plano (PDF / Imprimir)
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Refazer Funil
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 border border-slate-300">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetAll();
                  }}
                  className="px-3 py-1.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  Confirmar reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 4-Column Tabular KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-slate-200">
          <div>
            <div className="text-xs text-slate-500">Aderência estimada</div>
            <div className="text-2xl font-mono tabular-nums font-bold text-emerald-700 mt-1">
              {topMatch ? `${topMatch.score}%` : '—'}
            </div>
            <div className="text-xs text-slate-600 truncate mt-0.5">
              {topMatch?.niche.titleEn ?? 'Ajuste seus filtros'}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Faixa salarial líder</div>
            <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 mt-1">
              {topMatch
                ? `US$ ${topMatch.niche.wageMinUsd}–${topMatch.niche.wageMaxUsd}`
                : '—'}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">por hora (média EUA)</div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Início alvo (DOL)</div>
            <div className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900 mt-1">
              {timeline.targetStartDisplayPt}
            </div>
            <div className="text-xs text-slate-600 mt-0.5">
              Aplicar H-2B: {timeline.h2bWindowStartPt}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Duração e visto</div>
            <div className="text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900 mt-1">
              {durationMeta.rangeLabel}
            </div>
            <div className="text-xs text-slate-600 truncate mt-0.5">{visaLabel}</div>
          </div>
        </div>

        {/* Empty/Skipped Profile Helper Notice */}
        {state.professions.length === 0 && !state.customProfession.trim() && (
          <div className="no-print px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
            <span>
              Você gerou o diagnóstico sem selecionar uma profissão no Passo 1 — exibimos os nichos
              de maior volume anual nos EUA.
            </span>
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Personalizar profissão →
            </button>
          </div>
        )}
      </div>

      {/* SECTION 1: TOP 3-5 NICHE MATCHES & DOL LINKS */}
      <section id="secao-nichos" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Top {matches.length} Nichos Recomendados e Atalhos Diretos do DOL
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Os links abrem o portal oficial <span className="font-mono">SeasonalJobs.dol.gov</span>{' '}
              com termo em inglês, visto, data e estado pré-filtrados.
            </p>
          </div>
          <span className="text-xs text-slate-500 shrink-0">
            Dica: se retornar poucas vagas, amplie para "Todos os EUA" no seletor do card.
          </span>
        </div>

        <div className="space-y-4">
          {matches.map((match, index) => (
            <NicheMatchCard
              key={match.niche.id}
              rank={index + 1}
              match={match}
              selectedRegions={state.regions}
              visaPreference={state.visaPreference}
              isSelectedInSimulator={
                (simulatorConfig.selectedNicheId ?? matches[0]?.niche.id) === match.niche.id
              }
              onSimulate={handleSimulateFromCard}
              onPickEtaCase={handlePickEtaCase}
              onSaveOpportunity={handleSaveOpportunity}
            />
          ))}
        </div>
      </section>

      <ApplicationTracker
        opportunities={trackedOpportunities}
        onUpdate={handleUpdateOpportunity}
        onRemove={(id) => setTrackedOpportunities((current) => current.filter((item) => item.id !== id))}
      />

      {/* SECTION 2: EARNINGS SIMULATOR */}
      <EarningsSimulator
        matches={matches}
        duration={state.duration}
        config={simulatorConfig}
        onUpdateConfig={onUpdateSimulator}
        onSelectNiche={onSelectSimulatorNiche}
      />

      {/* SECTION 3 & 4: SEASONALITY + ENGLISH KIT + ANTI-FRAUD */}
      <SeasonalityAndKit
        state={state}
        matches={matches}
        kit={kit}
        onUpdateKit={onUpdateKit}
        selectedEtaCase={selectedEtaCase}
      />
    </div>
  );
};
