import React from 'react';
import { DURATION_OPTIONS } from '../data/funnelOptions';
import type { ContractDuration, NicheMatch, SimulatorConfig } from '../types/funnel';

interface EarningsSimulatorProps {
  matches: NicheMatch[];
  duration: ContractDuration;
  config: SimulatorConfig;
  onUpdateConfig: (patch: Partial<SimulatorConfig>) => void;
  onSelectNiche: (match: NicheMatch) => void;
}

const WEEKS_PER_MONTH = 4.333;

function formatUsd(value: number): string {
  return value.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

function formatBrl(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  });
}

export const EarningsSimulator: React.FC<EarningsSimulatorProps> = ({
  matches,
  duration,
  config,
  onUpdateConfig,
  onSelectNiche,
}) => {
  const durationMeta =
    DURATION_OPTIONS.find((d) => d.value === duration) ?? DURATION_OPTIONS[1];
  const months = durationMeta.defaultMonths;

  const baseHoursPerWeek = 40;
  const otHoursPerWeek = config.weeklyOvertimeHours;
  const hourly = config.hourlyWageUsd;
  const otRate = hourly * 1.5;

  const weeklyGrossUsd = baseHoursPerWeek * hourly + otHoursPerWeek * otRate;
  const monthlyGrossUsd = weeklyGrossUsd * WEEKS_PER_MONTH;
  const totalGrossUsd = monthlyGrossUsd * months;

  const monthlyTaxesUsd = monthlyGrossUsd * (config.taxRatePercent / 100);
  const monthlyHousingUsd = config.employerFreeHousing ? 0 : config.monthlyHousingCostUsd;
  const monthlyNetUsd = Math.max(0, monthlyGrossUsd - monthlyTaxesUsd - monthlyHousingUsd);
  const weeklyNetUsd = monthlyNetUsd / WEEKS_PER_MONTH;
  const totalNetUsd = monthlyNetUsd * months;

  const displayedWeeklyUsd = config.mode === 'net' ? weeklyNetUsd : weeklyGrossUsd;
  const displayedMonthlyUsd = config.mode === 'net' ? monthlyNetUsd : monthlyGrossUsd;
  const displayedTotalUsd = config.mode === 'net' ? totalNetUsd : totalGrossUsd;

  const fx = Math.max(1, config.exchangeRateBrl || 5.7);
  const displayedMonthlyBrl = displayedMonthlyUsd * fx;
  const displayedTotalBrl = displayedTotalUsd * fx;

  const activeMatch =
    matches.find((m) => m.niche.id === config.selectedNicheId) ?? matches[0];

  return (
    <section
      id="secao-simulador"
      className="print-break-avoid bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
    >
      {/* Header + Gross/Net Segmented Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Projeção Financeira (40h/semana + Horas Extras 1,5x)
          </p>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Simulador de Ganhos Estimados (USD e BRL)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Baseado em contrato de <strong className="font-mono tabular-nums">{months} meses</strong>{' '}
            ({durationMeta.rangeLabel}) · Nicho referência:{' '}
            <strong className="text-slate-900">{activeMatch?.niche.titleEn ?? 'Personalizado'}</strong>
          </p>
        </div>

        {/* Segmented toggle */}
        <div
          className="no-print inline-flex items-center p-1 bg-slate-100 rounded-lg self-start md:self-auto"
          role="group"
          aria-label="Modo de cálculo financeiro"
        >
          <button
            type="button"
            onClick={() => onUpdateConfig({ mode: 'net' })}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              config.mode === 'net'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Estimativa Líquida
          </button>
          <button
            type="button"
            onClick={() => onUpdateConfig({ mode: 'gross' })}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              config.mode === 'gross'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Valor Bruto
          </button>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* Niche Quick Selector */}
          {matches.length > 0 && (
            <div>
              <label
                htmlFor="sim-niche-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Carregar salário médio de um nicho recomendado
              </label>
              <select
                id="sim-niche-select"
                value={activeMatch?.niche.id ?? ''}
                onChange={(e) => {
                  const found = matches.find((m) => m.niche.id === e.target.value);
                  if (found) onSelectNiche(found);
                }}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-700"
              >
                {matches.map((m, idx) => (
                  <option key={m.niche.id} value={m.niche.id}>
                    #{idx + 1} {m.niche.titlePt} ({m.niche.visaCode} · média US${' '}
                    {m.niche.typicalWageUsd.toFixed(2)}/h)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Hourly Wage Slider */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="sim-hourly" className="text-xs font-semibold text-slate-700">
                Valor por hora (Hourly Wage)
              </label>
              <span className="text-sm font-mono tabular-nums font-bold text-slate-900">
                US$ {hourly.toFixed(2)}/h{' '}
                <span className="text-xs font-normal text-slate-500">
                  (Hora extra 1,5x: US$ {otRate.toFixed(2)}/h)
                </span>
              </span>
            </div>
            <input
              id="sim-hourly"
              type="range"
              min={14}
              max={32}
              step={0.5}
              value={hourly}
              onChange={(e) => onUpdateConfig({ hourlyWageUsd: Number(e.target.value) })}
              className="w-full rota-slider"
            />
          </div>

          {/* Weekly Overtime Slider */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="sim-overtime" className="text-xs font-semibold text-slate-700">
                Horas extras por semana (Overtime a 1,5x)
              </label>
              <span className="text-sm font-mono tabular-nums font-bold text-blue-700">
                +{otHoursPerWeek}h/sem{' '}
                <span className="text-xs font-normal text-slate-500">
                  (Total: {baseHoursPerWeek + otHoursPerWeek}h/sem)
                </span>
              </span>
            </div>
            <input
              id="sim-overtime"
              type="range"
              min={0}
              max={20}
              step={2}
              value={otHoursPerWeek}
              onChange={(e) => onUpdateConfig({ weeklyOvertimeHours: Number(e.target.value) })}
              className="w-full rota-slider"
            />
          </div>
        </div>

        {/* Right Controls: FX & Deductions */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sim-fx" className="block text-xs font-semibold text-slate-700 mb-1">
                Câmbio (1 USD em R$)
              </label>
              <input
                id="sim-fx"
                type="number"
                min={3}
                max={12}
                step={0.05}
                value={config.exchangeRateBrl}
                onChange={(e) =>
                  onUpdateConfig({ exchangeRateBrl: Math.max(1, Number(e.target.value) || 5.7) })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label htmlFor="sim-tax" className="block text-xs font-semibold text-slate-700 mb-1">
                Impostos estimados (%)
              </label>
              <input
                id="sim-tax"
                type="number"
                min={0}
                max={35}
                step={1}
                disabled={config.mode === 'gross'}
                value={config.taxRatePercent}
                onChange={(e) =>
                  onUpdateConfig({
                    taxRatePercent: Math.min(35, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Moradia gratuita (H-2A / empregador)
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={config.employerFreeHousing}
                disabled={config.mode === 'gross'}
                onClick={() =>
                  onUpdateConfig({ employerFreeHousing: !config.employerFreeHousing })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-40 ${
                  config.employerFreeHousing ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transform transition-transform mt-0.5 ${
                    config.employerFreeHousing ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {!config.employerFreeHousing && config.mode === 'net' && (
              <div>
                <label
                  htmlFor="sim-housing"
                  className="block text-xs text-slate-600 mb-1"
                >
                  Custo mensal estimado de moradia (USD/mês)
                </label>
                <input
                  id="sim-housing"
                  type="number"
                  min={0}
                  max={2500}
                  step={50}
                  value={config.monthlyHousingCostUsd}
                  onChange={(e) =>
                    onUpdateConfig({
                      monthlyHousingCostUsd: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Output Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
          <div className="text-xs text-slate-500">
            Semanal ({config.mode === 'net' ? 'líquido' : 'bruto'})
          </div>
          <div className="text-xl font-mono tabular-nums font-bold text-slate-900 mt-1">
            {formatUsd(displayedWeeklyUsd)}
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
            {baseHoursPerWeek}h base + {otHoursPerWeek}h OT
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
          <div className="text-xs text-slate-500">
            Mensal em Dólar ({config.mode === 'net' ? 'líquido' : 'bruto'})
          </div>
          <div className="text-xl font-mono tabular-nums font-bold text-slate-900 mt-1">
            {formatUsd(displayedMonthlyUsd)}
          </div>
          <div className="text-xs font-mono tabular-nums text-emerald-700 font-semibold mt-0.5">
            ≈ {formatBrl(displayedMonthlyBrl)}/mês
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-900 text-white">
          <div className="text-xs text-slate-300">
            Total em {months} meses (USD)
          </div>
          <div className="text-2xl font-mono tabular-nums font-bold mt-1">
            {formatUsd(displayedTotalUsd)}
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {config.mode === 'net' ? 'Após impostos e moradia' : 'Antes de descontos'}
          </div>
        </div>

        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200">
          <div className="text-xs text-emerald-800 font-medium">
            Total em {months} meses (BRL)
          </div>
          <div className="text-2xl font-mono tabular-nums font-bold text-emerald-800 mt-1">
            {formatBrl(displayedTotalBrl)}
          </div>
          <div className="text-xs font-mono tabular-nums text-emerald-700 mt-0.5">
            Câmbio base: R$ {fx.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Compact Breakdown Footer */}
      {config.mode === 'net' && (
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
          <span>Bruto mensal: {formatUsd(monthlyGrossUsd)}</span>
          <span>
            Impostos (~{config.taxRatePercent}%): -{formatUsd(monthlyTaxesUsd)}/mês
          </span>
          <span>
            Moradia: {monthlyHousingUsd === 0 ? 'US$ 0 (gratuita)' : `-${formatUsd(monthlyHousingUsd)}/mês`}
          </span>
        </div>
      )}
    </section>
  );
};
