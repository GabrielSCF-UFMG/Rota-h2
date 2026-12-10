import React from 'react';
import { BriefcaseBusiness, ExternalLink, Trash2 } from 'lucide-react';

export type ApplicationStatus =
  | 'saved'
  | 'applied'
  | 'interview'
  | 'offer'
  | 'closed';

export interface TrackedOpportunity {
  id: string;
  caseNumber: string;
  jobTitle: string;
  jobDuties: string;
  socTitle: string;
  employerName: string;
  city: string;
  state: string;
  wageFrom: number | null;
  wageTo: number | null;
  payUnit: string;
  beginDate: string;
  endDate: string;
  jobUrl: string;
  status: ApplicationStatus;
  notes: string;
  savedAt: string;
  updatedAt: string;
}

interface ApplicationTrackerProps {
  opportunities: TrackedOpportunity[];
  onUpdate: (id: string, patch: Partial<TrackedOpportunity>) => void;
  onRemove: (id: string) => void;
}

const STATUS_OPTIONS: { value: ApplicationStatus; label: string }[] = [
  { value: 'saved', label: 'Salva para avaliar' },
  { value: 'applied', label: 'Candidatura enviada' },
  { value: 'interview', label: 'Entrevista' },
  { value: 'offer', label: 'Oferta recebida' },
  { value: 'closed', label: 'Encerrada / não selecionado' },
];

function wageLabel(job: TrackedOpportunity) {
  if (job.wageFrom !== null && job.wageTo !== null && job.wageTo > job.wageFrom) {
    return `US$ ${job.wageFrom.toFixed(2)}–${job.wageTo.toFixed(2)}/${job.payUnit || 'hora'}`;
  }
  if (job.wageFrom !== null) return `US$ ${job.wageFrom.toFixed(2)}/${job.payUnit || 'hora'}`;
  return 'Remuneração a confirmar na ordem ETA';
}

export const ApplicationTracker: React.FC<ApplicationTrackerProps> = ({
  opportunities,
  onUpdate,
  onRemove,
}) => {
  const sorted = [...opportunities].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <section id="secao-acompanhamento" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <BriefcaseBusiness className="w-5 h-5 text-blue-700" />
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Acompanhamento de candidaturas</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Salve vagas do DOL, atualize cada etapa e registre observações. Os dados ficam neste navegador.
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-600 bg-slate-100 rounded-full px-3 py-1 self-start">
          {opportunities.length} {opportunities.length === 1 ? 'vaga salva' : 'vagas salvas'}
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
          <p className="text-sm font-semibold text-slate-800">Sua lista ainda está vazia</p>
          <p className="text-xs text-slate-600 mt-1">
            Quando encontrar uma oportunidade nos resultados ao vivo, use “Salvar vaga” para acompanhá-la aqui.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((job) => (
            <article key={job.id} className="rounded-lg border border-slate-200 p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900">{job.jobTitle}</h3>
                  <p className="text-sm text-slate-700 mt-0.5">{job.employerName}</p>
                  {job.socTitle && <p className="text-xs text-slate-500 mt-1">Classificação ocupacional: {job.socTitle}</p>}
                  {job.jobDuties && <p className="text-xs text-slate-600 mt-2 leading-relaxed">{job.jobDuties}</p>}
                  <p className="text-xs text-slate-500 mt-1">
                    {[job.city, job.state].filter(Boolean).join(', ') || 'Local de trabalho não informado'}
                    {' · '}{wageLabel(job)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {job.caseNumber ? `Caso ETA: ${job.caseNumber}` : 'Número ETA não informado'}
                    {job.beginDate ? ` · Início: ${job.beginDate}` : ''}
                    {job.endDate ? ` · Término: ${job.endDate}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={job.jobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                  >
                    Ver no DOL <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemove(job.id)}
                    aria-label={`Remover ${job.jobTitle}`}
                    className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-medium text-slate-700">
                  Etapa da candidatura
                  <select
                    value={job.status}
                    onChange={(event) => onUpdate(job.id, { status: event.target.value as ApplicationStatus })}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700"
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-medium text-slate-700">
                  Observações / próximo passo
                  <input
                    value={job.notes}
                    onChange={(event) => onUpdate(job.id, { notes: event.target.value })}
                    placeholder="Ex.: conferir moradia, enviar currículo..."
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700"
                  />
                </label>
              </div>
              <p className="text-[10px] text-slate-400">
                Salva em {new Date(job.savedAt).toLocaleDateString('pt-BR')} · Atualizada em {new Date(job.updatedAt).toLocaleDateString('pt-BR')}
              </p>
            </article>
          ))}
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500">
        O registro é pessoal e local: não envia candidatura, não contata empregadores e não confirma elegibilidade para visto ou contratação.
        Confira sempre a ordem ETA e as condições completas diretamente no portal oficial.
      </p>
    </section>
  );
};
