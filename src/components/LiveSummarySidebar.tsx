import React from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Pencil } from 'lucide-react';
import {
  DURATION_OPTIONS,
  ENGLISH_OPTIONS,
  EXPERIENCE_OPTIONS,
  LICENSE_OPTIONS,
  PROFESSION_OPTIONS,
  REGION_OPTIONS,
  SKILL_OPTIONS,
  START_WINDOW_OPTIONS,
  VISA_OPTIONS,
} from '../data/funnelOptions';
import type { FunnelState, NicheMatch } from '../types/funnel';

interface LiveSummarySidebarProps {
  state: FunnelState;
  previewMatches: NicheMatch[];
  onEditStep: (step: number) => void;
  onGenerateResults: () => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

export const LiveSummarySidebar: React.FC<LiveSummarySidebarProps> = ({
  state,
  previewMatches,
  onEditStep,
  onGenerateResults,
  mobileOpen,
  onToggleMobile,
}) => {
  const selectedProfs = PROFESSION_OPTIONS.filter((p) => state.professions.includes(p.id)).map(
    (p) => p.labelPt.split('/')[0].trim()
  );
  if (state.customProfession.trim()) {
    selectedProfs.push(state.customProfession.trim());
  }

  const expLabel =
    EXPERIENCE_OPTIONS.find((e) => e.value === state.experience)?.labelPt ?? '';
  const engLabel =
    ENGLISH_OPTIONS.find((e) => e.value === state.englishLevel)?.labelPt ?? '';
  const licLabel =
    LICENSE_OPTIONS.find((l) => l.value === state.driverLicense)?.labelPt ?? '';
  const selectedSkillLabels = SKILL_OPTIONS.filter((s) => state.skills.includes(s.id)).map(
    (s) => s.labelPt
  );
  const startLabel =
    START_WINDOW_OPTIONS.find((w) => w.value === state.startWindow)?.labelPt ?? '';
  const durationLabel =
    DURATION_OPTIONS.find((d) => d.value === state.duration)?.rangeLabel ?? '';
  const visaLabel =
    VISA_OPTIONS.find((v) => v.value === state.visaPreference)?.labelPt ?? '';
  const regionLabels = REGION_OPTIONS.filter((r) => state.regions.includes(r.id)).map(
    (r) => r.labelPt
  );

  const topPreview = previewMatches[0];

  const summaryBody = (
    <div className="divide-y divide-slate-200 text-xs">
      {/* Step 1 Summary */}
      <div className="py-3.5 first:pt-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-semibold text-slate-900">1. Perfil e Idioma</span>
          <button
            type="button"
            onClick={() => onEditStep(1)}
            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Editar
          </button>
        </div>
        <p className="text-slate-700 leading-relaxed">
          {selectedProfs.length > 0
            ? selectedProfs.join(', ')
            : 'Nenhuma profissão marcada (usará nichos de maior volume)'}
        </p>
        <p className="text-slate-500 mt-1">
          {expLabel} · Inglês {engLabel} · {licLabel}
        </p>
      </div>

      {/* Step 2 Summary */}
      <div className="py-3.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-semibold text-slate-900">2. Habilidades</span>
          <button
            type="button"
            onClick={() => onEditStep(2)}
            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Editar
          </button>
        </div>
        {selectedSkillLabels.length > 0 ? (
          <p className="text-slate-700 leading-relaxed">
            {selectedSkillLabels.slice(0, 4).join(' · ')}
            {selectedSkillLabels.length > 4 && (
              <span className="text-slate-500"> +{selectedSkillLabels.length - 4} mais</span>
            )}
          </p>
        ) : (
          <p className="text-slate-500">Nenhuma habilidade marcada ainda</p>
        )}
      </div>

      {/* Step 3 Summary */}
      <div className="py-3.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-semibold text-slate-900">3. Prazo e Visto</span>
          <button
            type="button"
            onClick={() => onEditStep(3)}
            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Editar
          </button>
        </div>
        <p className="text-slate-700">
          {startLabel} · {durationLabel}
        </p>
        <p className="text-slate-500 mt-0.5">{visaLabel}</p>
      </div>

      {/* Step 4 Summary */}
      <div className="py-3.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-semibold text-slate-900">4. Regiões EUA</span>
          <button
            type="button"
            onClick={() => onEditStep(4)}
            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Editar
          </button>
        </div>
        <p className="text-slate-700 leading-relaxed">{regionLabels.join(' · ')}</p>
      </div>

      {/* Step 5 Summary */}
      <div className="py-3.5 last:pb-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="font-semibold text-slate-900">5. Benefícios e Salário</span>
          <button
            type="button"
            onClick={() => onEditStep(5)}
            className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-medium cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            Editar
          </button>
        </div>
        <p className="text-slate-700 font-mono tabular-nums">
          Mínimo: US$ {state.minHourlyWage}
          {state.minHourlyWage >= 25 ? '+' : ''}/h
        </p>
        <p className="text-slate-500 mt-0.5">
          {[
            state.housingPriority ? 'Moradia' : null,
            state.transportPriority ? 'Transporte' : null,
            state.overtimePriority ? 'Horas extras' : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'Sem filtros obrigatórios de benefício'}
        </p>
      </div>
    </div>
  );

  return (
    <aside className="lg:w-[340px] shrink-0">
      {/* Mobile collapsible header */}
      <div className="lg:hidden bg-white border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={onToggleMobile}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900">Resumo do seu perfil</div>
            {topPreview && (
              <div className="text-xs text-slate-500 truncate mt-0.5">
                Líder atual: {topPreview.niche.titleEn} ({topPreview.score}%)
              </div>
            )}
          </div>
          {mobileOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {mobileOpen && <div className="px-4 pb-4 border-t border-slate-200 pt-3">{summaryBody}</div>}
      </div>

      {/* Desktop sticky sidebar */}
      <div className="hidden lg:block sticky top-24 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900">Resumo em Tempo Real</h2>
          <span className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
            {previewMatches.length} nichos
          </span>
        </div>

        {summaryBody}

        {topPreview && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div>
              <div className="text-xs text-slate-500">Nicho líder no momento</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                {topPreview.niche.titlePt}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {topPreview.niche.titleEn} ·{' '}
                <span className="font-mono tabular-nums font-semibold text-emerald-700">
                  {topPreview.score}% match
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onGenerateResults}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Ir para o Painel de Resultados
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
