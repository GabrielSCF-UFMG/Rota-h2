import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Search, SkipForward, X } from 'lucide-react';
import {
  DURATION_OPTIONS,
  ENGLISH_OPTIONS,
  EXPERIENCE_OPTIONS,
  LICENSE_OPTIONS,
  PROFESSION_OPTIONS,
  REGION_OPTIONS,
  SKILL_CATEGORIES,
  SKILL_OPTIONS,
  START_WINDOW_OPTIONS,
  VISA_OPTIONS,
} from '../data/funnelOptions';
import type { FunnelState, UsRegionId } from '../types/funnel';

interface WizardStepsProps {
  state: FunnelState;
  onUpdate: (patch: Partial<FunnelState>) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onFinish: () => void;
}

export const WizardSteps: React.FC<WizardStepsProps> = ({
  state,
  onUpdate,
  onNext,
  onBack,
  onSkip,
  onFinish,
}) => {
  const [professionQuery, setProfessionQuery] = useState('');

  const filteredProfessions = useMemo(() => {
    const q = professionQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (!q) return PROFESSION_OPTIONS;

    return PROFESSION_OPTIONS.filter((item) => {
      const hay = `${item.labelPt} ${item.labelEn} ${item.summary} ${item.keywords.join(' ')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [professionQuery]);

  const toggleProfession = (id: string) => {
    const exists = state.professions.includes(id);
    const next = exists
      ? state.professions.filter((p) => p !== id)
      : [...state.professions, id];
    onUpdate({ professions: next });
  };

  const toggleSkill = (id: string) => {
    const exists = state.skills.includes(id);
    const next = exists ? state.skills.filter((s) => s !== id) : [...state.skills, id];
    onUpdate({ skills: next });
  };

  const toggleRegion = (id: UsRegionId) => {
    if (id === 'any') {
      onUpdate({ regions: ['any'] });
      return;
    }
    const withoutAny = state.regions.filter((r) => r !== 'any');
    const exists = withoutAny.includes(id);
    const next = exists ? withoutAny.filter((r) => r !== id) : [...withoutAny, id];
    onUpdate({ regions: next.length === 0 ? ['any'] : next });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
      {/* STEP 1 */}
      {state.currentStep === 1 && (
        <div className="space-y-8">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              Etapa 1 · Mapeamento Inicial (SeasonalJobs.dol.gov)
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Qual é o seu perfil profissional e nível de inglês?
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
              Selecione uma ou mais áreas em que você já atua ou tem facilidade prática. Traduzimos
              sua experiência brasileira para os títulos exatos buscados por empregadores H-2A e H-2B.
            </p>
          </div>

          {/* Professions Search + Multi-select */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label
                htmlFor="profession-search"
                className="text-sm font-semibold text-slate-900"
              >
                Profissão / Área Principal (selecione uma ou mais)
              </label>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {state.professions.length} selecionada(s)
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="profession-search"
                type="text"
                value={professionQuery}
                onChange={(e) => setProfessionQuery(e.target.value)}
                placeholder="Buscar área ou profissão (ex.: bombeiro, obra, trator, cozinha, salva-vidas)..."
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
              />
              {professionQuery && (
                <button
                  type="button"
                  onClick={() => setProfessionQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {filteredProfessions.length === 0 ? (
              <div className="py-6 px-4 text-center border border-dashed border-slate-300 rounded-lg text-sm text-slate-600">
                Nenhuma área encontrada para "{professionQuery}". Use o campo opcional "Outra área"
                abaixo ou limpe a busca.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredProfessions.map((prof) => {
                  const selected = state.professions.includes(prof.id);
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => toggleProfession(prof.id)}
                      aria-pressed={selected}
                      className={`group flex items-start justify-between gap-3 p-4 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                        selected
                          ? 'bg-blue-50/70 border-blue-700'
                          : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 leading-snug">
                          {prof.labelPt}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">({prof.labelEn})</div>
                        <div className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          {prof.summary}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                          selected
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Optional Other Profession */}
            <div className="pt-1">
              <label
                htmlFor="custom-profession"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Outro cargo ou especialidade (opcional)
              </label>
              <input
                id="custom-profession"
                type="text"
                maxLength={80}
                value={state.customProfession}
                onChange={(e) => onUpdate({ customProfession: e.target.value })}
                placeholder="Ex.: Mecânico diesel, técnico agrícola, marceneiro, instrutor de esportes..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
              />
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Experience */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Tempo de Experiência Comprovada (Proven Experience)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {EXPERIENCE_OPTIONS.map((opt) => {
                const active = state.experience === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ experience: opt.value })}
                    aria-pressed={active}
                    className={`px-3.5 py-3 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.labelPt}</div>
                    <div
                      className={`text-xs mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}
                    >
                      {opt.labelEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* English Level */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Nível de Inglês (English Proficiency)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ENGLISH_OPTIONS.map((opt) => {
                const active = state.englishLevel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ englishLevel: opt.value })}
                    aria-pressed={active}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                      active
                        ? 'bg-blue-50/70 border-blue-700'
                        : 'bg-white border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{opt.labelPt}</span>
                      {active && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">({opt.labelEn})</div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{opt.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Driver License */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              CNH / Habilitação (Driver's License)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {LICENSE_OPTIONS.map((opt) => {
                const active = state.driverLicense === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ driverLicense: opt.value })}
                    aria-pressed={active}
                    className={`px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.labelPt}</div>
                    <div
                      className={`text-xs mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}
                    >
                      {opt.labelEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {state.currentStep === 2 && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1.5">
                Etapa 2 · Competências Práticas (Skills & Certifications)
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Quais habilidades técnicas e operacionais você domina?
              </h1>
              <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
                Marque tudo o que você já executou na prática. Essas habilidades refinam o ranking de
                nichos e entram automaticamente no seu currículo em inglês.
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
              <span className="font-semibold text-blue-700">{state.skills.length}</span> de{' '}
              {SKILL_OPTIONS.length} marcadas
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {SKILL_CATEGORIES.map((category) => {
              const items = SKILL_OPTIONS.filter((s) => s.category === category.id);
              const selectedCount = items.filter((s) => state.skills.includes(s.id)).length;

              return (
                <section key={category.id} className="py-6 first:pt-2 last:pb-2 space-y-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        {category.labelPt}{' '}
                        <span className="text-sm font-normal text-slate-500">
                          ({category.labelEn})
                        </span>
                      </h2>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                      {selectedCount}/{items.length}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {items.map((skill) => {
                      const active = state.skills.includes(skill.id);
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => toggleSkill(skill.id)}
                          aria-pressed={active}
                          className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                            active
                              ? 'bg-blue-700 border-blue-700 text-white font-semibold'
                              : 'bg-white border-slate-300 text-slate-800 hover:border-slate-500 hover:bg-slate-50 font-medium'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                              active ? 'bg-blue-600 text-white' : 'border border-slate-300 bg-white'
                            }`}
                          >
                            {active && <Check className="w-3 h-3" />}
                          </span>
                          <span>{skill.labelPt}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {state.currentStep === 3 && (
        <div className="space-y-8">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              Etapa 3 · Calendário Sazonal e Visto (Start Date & Visa Class)
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Quando você quer embarcar e qual visto faz sentido?
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
              O mercado sazonal americano segue janelas fixas do Departamento do Trabalho (DOL).
              Usamos essa escolha para calcular a data exata de busca e o prazo de candidatura.
            </p>
          </div>

          {/* Start window */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Janela de Início Desejada (Target Start Date)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {START_WINDOW_OPTIONS.map((opt) => {
                const active = state.startWindow === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ startWindow: opt.value })}
                    aria-pressed={active}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                      active
                        ? 'bg-blue-50/70 border-blue-700'
                        : 'bg-white border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{opt.labelPt}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {opt.labelEn}
                          {opt.highlight && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span className="font-semibold text-emerald-700">
                                {opt.highlight}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />}
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">{opt.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Contract Duration */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Duração do Contrato (Contract Length)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {DURATION_OPTIONS.map((opt) => {
                const active = state.duration === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ duration: opt.value })}
                    aria-pressed={active}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-900 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.labelPt}</div>
                    <div
                      className={`text-xs mt-1 ${active ? 'text-slate-300' : 'text-slate-500'}`}
                    >
                      {opt.labelEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Visa Mode */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Modalidade de Trabalho (Visa Program)
            </h2>
            <div className="grid grid-cols-1 gap-3">
              {VISA_OPTIONS.map((opt) => {
                const active = state.visaPreference === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdate({ visaPreference: opt.value })}
                    aria-pressed={active}
                    className={`p-4 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                      active
                        ? 'bg-blue-50/70 border-blue-700'
                        : 'bg-white border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-900">
                        {opt.labelPt}
                        {opt.recommended && (
                          <span className="ml-2 text-xs font-semibold text-emerald-700">
                            · Recomendado
                          </span>
                        )}
                      </div>
                      {active && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">({opt.labelEn})</div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{opt.detail}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* STEP 4 */}
      {state.currentStep === 4 && (
        <div className="space-y-8">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              Etapa 4 · Geografia e Clima (Target U.S. Regions)
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Em quais regiões dos EUA você prefere trabalhar?
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
              Você pode escolher uma ou mais regiões ou deixar sem preferência para priorizar os
              estados com maior volume real de vagas abertas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {REGION_OPTIONS.map((region) => {
              const selected = state.regions.includes(region.id);
              return (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => toggleRegion(region.id)}
                  aria-pressed={selected}
                  className={`p-5 rounded-lg border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-blue-700 ${
                    selected
                      ? 'bg-blue-50/70 border-blue-700'
                      : 'bg-white border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-semibold text-slate-900">
                          {region.labelPt}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {region.labelEn}
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          {region.climateNote}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      {region.highlights}
                    </p>
                  </div>

                  {region.states.length > 0 && (
                    <div className="pt-2.5 border-t border-slate-200/80 text-xs font-mono text-slate-600">
                      Estados-chave: {region.states.map((s) => `${s.name} (${s.code})`).join(' · ')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 5 */}
      {state.currentStep === 5 && (
        <div className="space-y-8">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              Etapa 5 · Condições e Meta Salarial (Compensation & Benefits)
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Quais benefícios e faixa salarial são prioritários?
            </h1>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
              Ajuste o que pesa mais na sua decisão financeira. Esses critérios calibram o ranking
              final e configuram seu simulador de ganhos em dólar e real.
            </p>
          </div>

          {/* Toggle switches */}
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
            {[
              {
                key: 'housingPriority' as const,
                titlePt: 'Moradia gratuita ou subsidiada pelo empregador',
                titleEn: 'Employer-provided housing',
                desc: 'Reduz drasticamente o custo fixo mensal nos EUA (obrigatória no H-2A e frequente em resorts e manejo florestal H-2B).',
                value: state.housingPriority,
              },
              {
                key: 'transportPriority' as const,
                titlePt: 'Transporte local diário incluso',
                titleEn: 'Daily transportation to worksite',
                desc: 'Deslocamento diário entre alojamento e frente de trabalho custeado ou organizado pela empresa.',
                value: state.transportPriority,
              },
              {
                key: 'overtimePriority' as const,
                titlePt: 'Possibilidade de horas extras (1,5x)',
                titleEn: 'Overtime available',
                desc: 'Prioriza nichos com rotina frequente acima de 40h/semana, acelerando a reserva financeira no contrato.',
                value: state.overtimePriority,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-start sm:items-center justify-between gap-4 p-4 sm:p-5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {item.titlePt}{' '}
                    <span className="font-normal text-slate-500">({item.titleEn})</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.value}
                  onClick={() => onUpdate({ [item.key]: !item.value })}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    item.value ? 'bg-blue-700' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform mt-0.5 ${
                      item.value ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Wage Slider */}
          <div className="border border-slate-200 rounded-lg p-5 sm:p-6 bg-slate-50/70 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <label htmlFor="min-wage-slider" className="text-sm font-semibold text-slate-900">
                  Faixa salarial mínima desejada (Minimum Hourly Wage)
                </label>
                <p className="text-xs text-slate-600 mt-0.5">
                  Salários oficiais no DOL variam conforme o estado e o Prevailing Wage / AEWR.
                </p>
              </div>
              <div className="text-2xl font-mono tabular-nums font-bold text-emerald-700 shrink-0">
                US$ {state.minHourlyWage}
                {state.minHourlyWage >= 25 ? '+' : ''}/h
              </div>
            </div>

            <input
              id="min-wage-slider"
              type="range"
              min={14}
              max={25}
              step={0.5}
              value={state.minHourlyWage}
              onChange={(e) => onUpdate({ minHourlyWage: Number(e.target.value) })}
              className="w-full rota-slider"
            />

            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
              <span>US$ 14/h (Base)</span>
              <span>US$ 18/h (Média H-2A/H-2B)</span>
              <span>US$ 25+/h (Técnico/Pesado)</span>
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={state.currentStep === 1}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            state.currentStep === 1
              ? 'border-slate-200 text-slate-300 cursor-not-allowed'
              : 'border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-slate-900 cursor-pointer'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>

        <div className="flex items-center gap-2.5">
          {state.currentStep < 5 && (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
              Pular etapa
            </button>
          )}

          {state.currentStep < 5 ? (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Avançar
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              Gerar Diagnóstico Completo
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
