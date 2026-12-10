import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  RefreshCw,
} from 'lucide-react';
import { REGION_OPTIONS } from '../data/funnelOptions';
import { buildDolJobsUrl } from '../engine/matchingEngine';
import { verifyDolSearchLive } from '../services/dolVerification';
import type {
  DolSampleJob,
  DolVerificationResult,
  NicheMatch,
  UsRegionId,
  VisaPreference,
} from '../types/funnel';

interface NicheMatchCardProps {
  rank: number;
  match: NicheMatch;
  selectedRegions: UsRegionId[];
  visaPreference: VisaPreference;
  isSelectedInSimulator: boolean;
  onSimulate: (match: NicheMatch) => void;
  onPickEtaCase?: (caseNumber: string, jobTitle: string) => void;
  onSaveOpportunity?: (job: DolSampleJob) => void;
}

function formatWageLabel(job: DolSampleJob): string {
  if (job.wageFrom !== null && job.wageTo !== null && job.wageTo > job.wageFrom) {
    return `US$ ${job.wageFrom.toFixed(2)}–${job.wageTo.toFixed(2)}/${job.payUnit}`;
  }
  if (job.wageFrom !== null) {
    return `US$ ${job.wageFrom.toFixed(2)}/${job.payUnit}`;
  }
  return 'Salário conforme ordem ETA';
}

export const NicheMatchCard: React.FC<NicheMatchCardProps> = ({
  rank,
  match,
  selectedRegions,
  visaPreference,
  isSelectedInSimulator,
  onSimulate,
  onPickEtaCase,
  onSaveOpportunity,
}) => {
  const [selectedStateName, setSelectedStateName] = useState<string>(() =>
    match.recommendedStateCode ? match.recommendedStateName : ''
  );
  const [useTargetDate, setUseTargetDate] = useState<boolean>(true);
  const [copied, setCopied] = useState(false);

  const [isVerifying, setIsVerifying] = useState<boolean>(true);
  const [verification, setVerification] = useState<DolVerificationResult | null>(null);
  const [verifyNonce, setVerifyNonce] = useState<number>(0);

  const stateOptions = useMemo(() => {
    const base: { code: string; name: string }[] = [
      { code: '', name: 'Todos os EUA (sem filtro de estado)' },
    ];
    const seen = new Set<string>(['']);

    for (const st of match.niche.featuredStates) {
      if (!seen.has(st.name)) {
        seen.add(st.name);
        base.push(st);
      }
    }

    for (const reg of REGION_OPTIONS) {
      if (selectedRegions.includes('any') || selectedRegions.includes(reg.id)) {
        for (const st of reg.states) {
          if (!seen.has(st.name)) {
            seen.add(st.name);
            base.push(st);
          }
        }
      }
    }

    return base;
  }, [match.niche.featuredStates, selectedRegions]);

  const effectiveJobType: VisaPreference =
    visaPreference === 'all' ? match.niche.visaCode : visaPreference;

  // Live pre-verification against SeasonalJobs.dol.gov before recommending the link
  useEffect(() => {
    const controller = new AbortController();
    setIsVerifying(true);

    verifyDolSearchLive({
      searchTerm: match.niche.dolSearchTerm,
      fallbackTerms: match.niche.fallbackSearchTerms,
      state: selectedStateName,
      startDate: useTargetDate ? match.calculatedStartDate : '',
      jobType: effectiveJobType,
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) {
          setVerification(result);
          setIsVerifying(false);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setVerification({
          status: 'error',
          count: 0,
          appliedSearch: match.niche.dolSearchTerm,
          appliedLocation: selectedStateName,
          appliedStartDate: '',
          appliedJobType: effectiveJobType,
          verifiedUrl: buildDolJobsUrl({
            searchTerm: match.niche.dolSearchTerm,
            stateCode: selectedStateName,
            startDateIso: '',
            jobType: effectiveJobType,
          }),
          adjustmentReasonPt:
            'Não foi possível consultar o portal DOL em tempo real agora. Você ainda pode tentar reverificar ou abrir a busca sem trava de data futura.',
          sampleJobs: [],
          checkedAtIso: new Date().toISOString(),
        });
        setIsVerifying(false);
      });

    return () => controller.abort();
  }, [
    match.niche.dolSearchTerm,
    match.niche.fallbackSearchTerms,
    match.calculatedStartDate,
    selectedStateName,
    useTargetDate,
    effectiveJobType,
    verifyNonce,
  ]);

  const activeDolUrl =
    verification?.verifiedUrl ??
    buildDolJobsUrl({
      searchTerm: match.niche.dolSearchTerm,
      stateCode: selectedStateName,
      startDateIso: '',
      jobType: effectiveJobType,
    });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeDolUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = activeDolUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const scoreBarColor =
    match.score >= 82 ? 'bg-emerald-600' : match.score >= 68 ? 'bg-blue-700' : 'bg-slate-700';

  const hasResults = Boolean(verification && verification.count > 0);

  return (
    <article
      className={`print-break-avoid bg-white border rounded-xl p-5 sm:p-6 transition-colors ${
        isSelectedInSimulator ? 'border-blue-700' : 'border-slate-200'
      }`}
    >
      {/* Top Row: Rank + Title + Compatibility Score */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {String(rank).padStart(2, '0')}.
            </span>
            <span className="font-semibold text-blue-700">{match.niche.visaCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-semibold text-emerald-700">
              US$ {match.niche.wageMinUsd.toFixed(0)}–{match.niche.wageMaxUsd.toFixed(0)}/h
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Moradia:{' '}
              <strong className="font-semibold text-slate-700">
                {match.niche.housingLikelihood}
              </strong>
            </span>
          </div>

          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-1.5 leading-snug">
            {match.niche.titlePt}
          </h3>
          <p className="text-sm font-medium text-slate-600 mt-0.5">
            Termo oficial DOL: <span className="text-slate-900">{match.niche.titleEn}</span>
          </p>
        </div>

        {/* Compatibility Score */}
        <div className="sm:text-right shrink-0 sm:min-w-[136px]">
          <div className="text-xs text-slate-500">Compatibilidade</div>
          <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 mt-0.5">
            {match.score}%
          </div>
          <div className="h-1.5 w-full sm:w-32 bg-slate-100 rounded-full overflow-hidden mt-1.5 sm:ml-auto">
            <div
              className={`h-full rounded-full ${scoreBarColor}`}
              style={{ width: `${match.score}%` }}
            />
          </div>
        </div>
      </div>

      {/* Rationale & Housing */}
      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div>
          <div className="font-semibold text-slate-900 mb-1.5">Por que combina com seu perfil</div>
          <ul className="space-y-1 text-slate-600 leading-relaxed list-disc pl-4">
            {match.matchReasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="font-semibold text-slate-900 mb-1.5">Moradia e sazonalidade</div>
          <p className="text-slate-600 leading-relaxed">{match.niche.housingDetailPt}.</p>
          <p className="text-slate-500 mt-1.5 leading-relaxed">{match.niche.peakNotePt}</p>
        </div>
      </div>

      {/* Live Verified DOL Link & Active Jobs Section */}
      <div className="mt-5 pt-4 border-t border-slate-200 space-y-3.5">
        {/* Filter controls */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <label
                htmlFor={`state-${match.niche.id}`}
                className="font-medium text-slate-600 shrink-0"
              >
                Estado:
              </label>
              <select
                id={`state-${match.niche.id}`}
                value={selectedStateName}
                onChange={(e) => setSelectedStateName(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-md text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-700"
              >
                {stateOptions.map((st) => (
                  <option key={st.code || 'all'} value={st.code ? st.name : ''}>
                    {st.code ? `${st.name} (${st.code})` : st.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useTargetDate}
                onChange={(e) => setUseTargetDate(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <span>Testar data alvo ({match.calculatedStartDate})</span>
            </label>
          </div>

          <button
            type="button"
            disabled={isVerifying}
            onClick={() => setVerifyNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
            Reverificar no DOL
          </button>
        </div>

        {/* Live Verification Status Banner */}
        {isVerifying ? (
          <div className="px-3.5 py-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-700">
            <Loader2 className="w-4 h-4 text-blue-700 animate-spin shrink-0" />
            <span>
              Consultando resultados reais no <strong>SeasonalJobs.dol.gov</strong> antes de liberar
              o link...
            </span>
          </div>
        ) : verification ? (
          <div className="space-y-3">
            {/* Count & Adjustment Notice */}
            <div
              className={`px-3.5 py-3 rounded-lg border text-xs space-y-1 ${
                hasResults
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  {hasResults ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  )}
                  <span>
                    {hasResults ? (
                      <>
                        Link verificado:{' '}
                        <span className="font-mono tabular-nums">
                          {verification.count.toLocaleString('pt-BR')}
                        </span>{' '}
                        {verification.count === 1 ? 'vaga ativa encontrada' : 'vagas ativas encontradas'}{' '}
                        no DOL agora
                      </>
                    ) : verification.status === 'error' ? (
                      'Verificação ao vivo indisponível no momento'
                    ) : (
                      '0 vagas ativas encontradas hoje no DOL para este nicho'
                    )}
                  </span>
                </div>

                {hasResults && (
                  <span className="font-mono text-[11px] text-emerald-800">
                    Busca: &ldquo;{verification.appliedSearch}&rdquo; ·{' '}
                    {verification.appliedLocation || 'Todos os EUA'} ·{' '}
                    {verification.appliedJobType === 'all' ? 'H-2A + H-2B' : verification.appliedJobType}
                    {verification.appliedStartDate ? ` · >= ${verification.appliedStartDate}` : ' · Todas as datas'}
                  </span>
                )}
              </div>

              {verification.adjustmentReasonPt && (
                <p className="text-xs leading-relaxed opacity-90 pt-0.5">
                  {verification.adjustmentReasonPt}
                </p>
              )}
            </div>

            {/* Real Sample Active Listings Preview */}
            {verification.sampleJobs.length > 0 && (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                  <span>Exemplos reais de vagas abertas agora neste link</span>
                  <span className="font-mono text-slate-500">Fonte: API oficial DOL</span>
                </div>
                <div className="divide-y divide-slate-200 bg-white">
                  {verification.sampleJobs.map((job) => (
                    <div
                      key={job.caseNumber || `${job.jobTitle}-${job.employerName}`}
                      className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <a
                            href={job.jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                          >
                            {job.jobTitle}
                          </a>
                          <span className="text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-slate-700">{job.employerName}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                          {job.city ? `${job.city}, ` : ''}
                          {job.state} · {formatWageLabel(job)}
                          {job.beginDate ? ` · Início: ${job.beginDate}` : ''}
                          {job.caseNumber ? ` · ETA: ${job.caseNumber}` : ''}
                        </div>
                        {job.socTitle && <p className="text-[11px] text-slate-600 mt-1">Classificação: {job.socTitle}</p>}
                        {job.jobDuties && <p className="text-xs text-slate-600 mt-1 leading-relaxed">{job.jobDuties}</p>}
                      </div>

                      <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                        {job.caseNumber && onPickEtaCase && (
                          <button
                            type="button"
                            onClick={() => onPickEtaCase(job.caseNumber, job.jobTitle)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-800 whitespace-nowrap cursor-pointer"
                          >
                            <Mail className="w-3 h-3 text-blue-700" />
                            Usar ETA no e-mail
                          </button>
                        )}
                        {onSaveOpportunity && (
                          <button
                            type="button"
                            onClick={() => onSaveOpportunity(job)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-semibold text-blue-800 whitespace-nowrap cursor-pointer"
                          >
                            <BookmarkPlus className="w-3 h-3" />
                            Salvar vaga
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Verified URL Bar */}
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-600 break-all">
              {activeDolUrl}
            </div>

            {/* Action buttons */}
            <div className="no-print flex flex-wrap items-center gap-2.5 pt-0.5">
              <a
                href={activeDolUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  hasResults
                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                    : 'bg-slate-800 hover:bg-slate-900 text-white'
                }`}
              >
                {hasResults
                  ? `Abrir ${verification.count.toLocaleString('pt-BR')} Vagas Reais no Portal DOL`
                  : 'Abrir no DOL para criar alerta (Save Search)'}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Link copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    Copiar Link Verificado
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSimulate(match)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelectedInSimulator
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                {isSelectedInSimulator ? 'Ativo no simulador' : 'Simular ganhos'}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
};
