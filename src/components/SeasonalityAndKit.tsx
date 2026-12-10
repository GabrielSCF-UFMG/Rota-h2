import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  calculateSeasonalityTimeline,
  generateOutreachEmailEn,
  generateResumeBlockEn,
} from '../engine/matchingEngine';
import { downloadResumePdf } from '../services/resumePdf';
import type { CandidateKitState, FunnelState, NicheMatch } from '../types/funnel';
import { GmailIntegrationPanel } from './GmailIntegrationPanel';

interface SeasonalityAndKitProps {
  state: FunnelState;
  matches: NicheMatch[];
  kit: CandidateKitState;
  onUpdateKit: (patch: Partial<CandidateKitState>) => void;
  selectedEtaCase?: string;
}

const APPLICATION_CHECKLIST = [
  {
    id: 'passport',
    title: 'Passaporte brasileiro válido (com pelo menos 6 meses após o fim do contrato)',
    detail: 'Obrigatório antes da petição consular e do preenchimento do formulário DS-160.',
  },
  {
    id: 'resume-en',
    title: 'Currículo em inglês objetivo (1 página) alinhado aos termos do DOL',
    detail: 'Use o bloco gerado abaixo em formato PDF limpo, sem foto e sem dados desnecessários.',
  },
  {
    id: 'dol-links',
    title: 'Abrir os links diretos no SeasonalJobs.dol.gov e listar 10 a 20 vagas reais',
    detail: 'Anote o ETA Case Number, o salário/hora e o e-mail ou telefone oficial do empregador.',
  },
  {
    id: 'direct-contact',
    title: 'Enviar e-mail de abordagem direto citando o ETA Case Number',
    detail: 'Envie preferencialmente pela manhã (horário dos EUA) com assunto limpo e currículo anexado.',
  },
  {
    id: 'interview-prep',
    title: 'Treinar apresentação curta em inglês (60 segundos) sobre experiência prática',
    detail: 'Empregadores H-2A/H-2B valorizam clareza sobre ferramentas, segurança, esforço físico e disponibilidade total.',
  },
  {
    id: 'verify-petition',
    title: 'Validar a oferta oficial antes de qualquer viagem ou trâmite consular',
    detail: 'Confirme o número do caso (ETA / USCIS I-129) e jamais pague taxas ilegais de recrutamento.',
  },
];

export const SeasonalityAndKit: React.FC<SeasonalityAndKitProps> = ({
  state,
  matches,
  kit,
  onUpdateKit,
  selectedEtaCase = '',
}) => {
  const [copiedResume, setCopiedResume] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [downloadedPdfName, setDownloadedPdfName] = useState<string | null>(null);

  const timeline = useMemo(
    () => calculateSeasonalityTimeline(state.startWindow),
    [state.startWindow]
  );

  const generatedResume = useMemo(
    () => generateResumeBlockEn(state, matches, kit),
    [state, matches, kit]
  );

  const generatedEmail = useMemo(() => {
    const base = generateOutreachEmailEn(state, matches[0], kit);
    if (!selectedEtaCase.trim()) return base;
    return base.replace(/\[INSERT CASE NUMBER\]/gi, selectedEtaCase.trim());
  }, [state, matches, kit, selectedEtaCase]);

  const activeResumeText = kit.customResumeText ?? generatedResume;
  const activeEmailText = kit.customEmailText ?? generatedEmail;

  const toggleChecklist = (id: string) => {
    const exists = kit.checkedChecklistIds.includes(id);
    const next = exists
      ? kit.checkedChecklistIds.filter((c) => c !== id)
      : [...kit.checkedChecklistIds, id];
    onUpdateKit({ checkedChecklistIds: next });
  };

  const handleDownloadResumePdf = () => {
    const visaCode = matches[0]?.niche.visaCode ?? (state.visaPreference === 'H-2A' ? 'H-2A' : 'H-2B');
    const filename = downloadResumePdf(activeResumeText, kit.fullName, visaCode);
    setDownloadedPdfName(filename);
    window.setTimeout(() => setDownloadedPdfName(null), 3000);
  };

  const copyText = async (text: string, which: 'resume' | 'email') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    if (which === 'resume') {
      setCopiedResume(true);
      window.setTimeout(() => setCopiedResume(false), 2000);
    } else {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const completedChecklistCount = kit.checkedChecklistIds.length;

  return (
    <div className="space-y-8">
      {/* SEASONALITY & CHECKLIST */}
      <section
        id="secao-sazonalidade"
        className="print-break-avoid bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="pb-5 border-b border-slate-200">
          <p className="text-xs font-medium text-slate-500">
            Calendário Oficial do Departamento do Trabalho (DOL)
          </p>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Alerta de Sazonalidade e Quando Aplicar
          </h2>
          <p className="text-sm font-semibold text-blue-700 mt-2">{timeline.statusHeadlinePt}</p>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed max-w-3xl">
            {timeline.statusExplanationPt}
          </p>
        </div>

        {/* 4-Step Timeline Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">1. Preparação (-120 dias)</div>
            <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-1">
              {timeline.prepStartPt}
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Revisar passaporte, currículo em inglês e monitorar empregadores recorrentes.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-blue-50/70 border border-blue-200">
            <div className="text-xs font-semibold text-blue-800">
              2. Janela H-2B (90 a 75 dias antes)
            </div>
            <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-1">
              {timeline.h2bWindowStartPt} – {timeline.h2bWindowEndPt}
            </div>
            <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
              Regra oficial H-2B: empregadores protocolam o Form ETA-9142B e abrem vagas no DOL.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-emerald-50/70 border border-emerald-200">
            <div className="text-xs font-semibold text-emerald-800">
              3. Janela H-2A (75 a 60 dias antes)
            </div>
            <div className="text-sm font-mono tabular-nums font-bold text-slate-900 mt-1">
              {timeline.h2aWindowStartPt} – {timeline.h2aWindowEndPt}
            </div>
            <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
              Ordens agrícolas (ETA-790A) entram no portal; petição federal até 45 dias antes.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-900 text-white">
            <div className="text-xs text-slate-300">4. Início Alvo do Contrato</div>
            <div className="text-sm font-mono tabular-nums font-bold mt-1">
              {timeline.targetStartDisplayPt}
            </div>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              Data usada automaticamente nos seus links diretos do SeasonalJobs.dol.gov.
            </p>
          </div>
        </div>

        {/* Interactive Checklist */}
        <div className="pt-2 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-bold text-slate-900">
              Checklist Prático de Candidatura
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {completedChecklistCount}/{APPLICATION_CHECKLIST.length} concluídos
            </span>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {APPLICATION_CHECKLIST.map((item) => {
              const checked = kit.checkedChecklistIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleChecklist(item.id)}
                  aria-pressed={checked}
                  className="w-full flex items-start gap-3 p-3.5 sm:p-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-semibold ${
                        checked ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{item.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ENGLISH APPLICATION KIT */}
      <section
        id="secao-kit"
        className="print-break-before bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="pb-5 border-b border-slate-200">
          <p className="text-xs font-medium text-slate-500">
            Pronto para Enviar ao Empregador (ETA Case Number)
          </p>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Kit de Candidatura em Inglês (Currículo + E-mail)
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed max-w-3xl">
            Gerado automaticamente com base nas habilidades marcadas no Passo 2 e no seu perfil do
            Passo 1. Preencha seus dados opcionais abaixo para preencher os textos na hora ou edite
            livremente.
          </p>
        </div>

        {/* Optional Personalization Fields */}
        <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="kit-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Seu nome completo (opcional)
            </label>
            <input
              id="kit-name"
              type="text"
              value={kit.fullName}
              onChange={(e) => onUpdateKit({ fullName: e.target.value })}
              placeholder="Ex.: Carlos Eduardo Silva"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-700"
            />
          </div>
          <div>
            <label htmlFor="kit-city" className="block text-xs font-semibold text-slate-700 mb-1">
              Cidade / Estado (Brasil)
            </label>
            <input
              id="kit-city"
              type="text"
              value={kit.cityStateBr}
              onChange={(e) => onUpdateKit({ cityStateBr: e.target.value })}
              placeholder="Ex.: Curitiba, PR — Brazil"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-700"
            />
          </div>
          <div>
            <label htmlFor="kit-email" className="block text-xs font-semibold text-slate-700 mb-1">
              E-mail de contato
            </label>
            <input
              id="kit-email"
              type="email"
              value={kit.email}
              onChange={(e) => onUpdateKit({ email: e.target.value })}
              placeholder="seuemail@exemplo.com"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-700"
            />
          </div>
          <div>
            <label htmlFor="kit-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Telefone / WhatsApp
            </label>
            <input
              id="kit-phone"
              type="text"
              value={kit.phoneWhatsapp}
              onChange={(e) => onUpdateKit({ phoneWhatsapp: e.target.value })}
              placeholder="+55 (11) 99999-0000"
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-700"
            />
          </div>
        </div>

        {/* Two editable blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Resume Bullet Points */}
          <div className="print-break-avoid space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Resumo Profissional e Bullets (American Resume)
                </h3>
                <p className="text-xs text-slate-500">
                  Pronto para colar no seu currículo em inglês
                </p>
              </div>
              <div className="no-print flex items-center gap-1.5">
                {kit.customResumeText !== null && (
                  <button
                    type="button"
                    onClick={() => onUpdateKit({ customResumeText: null })}
                    title="Restaurar texto gerado pelo perfil"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadResumePdf}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {downloadedPdfName ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      PDF baixado
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      Exportar PDF
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => copyText(activeResumeText, 'resume')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedResume ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
            </div>

            {downloadedPdfName && (
              <p className="no-print text-xs text-emerald-700 font-medium">
                Arquivo <span className="font-mono">{downloadedPdfName}</span> salvo no formato
                americano (US Letter).
              </p>
            )}

            <textarea
              aria-label="Texto do currículo em inglês"
              rows={13}
              value={activeResumeText}
              onChange={(e) => onUpdateKit({ customResumeText: e.target.value })}
              className="no-print w-full p-4 text-xs font-mono leading-relaxed bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-700"
            />
            <pre className="print-only hidden whitespace-pre-wrap p-4 text-[10pt] font-mono bg-slate-50 border border-slate-200 rounded-lg">
              {activeResumeText}
            </pre>
          </div>

          {/* Employer Outreach Email */}
          <div className="print-break-avoid space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  E-mail de Abordagem ao Empregador (ETA Contact)
                </h3>
                <p className="text-xs text-slate-500">
                  Substitua [INSERT CASE NUMBER] pelo código da vaga no DOL
                </p>
              </div>
              <div className="no-print flex items-center gap-1.5">
                {kit.customEmailText !== null && (
                  <button
                    type="button"
                    onClick={() => onUpdateKit({ customEmailText: null })}
                    title="Restaurar modelo gerado pelo perfil"
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => copyText(activeEmailText, 'email')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
            </div>

            <textarea
              aria-label="Modelo de e-mail em inglês para o empregador"
              rows={13}
              value={activeEmailText}
              onChange={(e) => onUpdateKit({ customEmailText: e.target.value })}
              className="no-print w-full p-4 text-xs font-mono leading-relaxed bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:border-blue-700"
            />
            <pre className="print-only hidden whitespace-pre-wrap p-4 text-[10pt] font-mono bg-slate-50 border border-slate-200 rounded-lg">
              {activeEmailText}
            </pre>
          </div>
        </div>

        {/* Direct Gmail Integration (Draft + Send with Confirmation & PDF Attachment) */}
        <GmailIntegrationPanel
          rawEmailText={activeEmailText}
          resumeText={activeResumeText}
          candidateName={kit.fullName}
          visaCode={matches[0]?.niche.visaCode ?? (state.visaPreference === 'H-2A' ? 'H-2A' : 'H-2B')}
          initialEtaCase={selectedEtaCase}
        />
      </section>

      {/* LEGAL ANTI-FRAUD SAFETY NOTICE */}
      <section
        aria-label="Aviso de segurança legal"
        className="print-break-avoid bg-amber-50 border border-amber-300 rounded-xl p-5 sm:p-6 flex items-start gap-4"
      >
        <div className="p-2 rounded-lg bg-amber-100 text-amber-800 shrink-0 mt-0.5">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm sm:text-base font-bold text-slate-900">
            Aviso de Segurança: Cobrança de taxas por visto H-2A ou H-2B é ilegal
          </h3>
          <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
            O portal oficial <strong>SeasonalJobs.dol.gov</strong> publica vagas reais que exigem{' '}
            <strong>contato direto com o empregador americano ou recrutador autorizado</strong>{' '}
            listado na ordem de serviço (ETA Case Number). Pela legislação federal dos Estados Unidos
            (<strong>20 C.F.R. § 655.135(j)</strong> para H-2A e{' '}
            <strong>20 C.F.R. § 655.20(o)</strong> para H-2B), é estritamente proibido cobrar do
            trabalhador qualquer taxa de recrutamento, agenciamento, colocação ou petição de visto.
            Desconfie imediatamente de promessas de visto garantido mediante pagamento prévio.
          </p>
        </div>
      </section>
    </div>
  );
};
