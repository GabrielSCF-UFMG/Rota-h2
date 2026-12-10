import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  ExternalLink,
  FileText,
  LogOut,
  Mail,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import {
  createGmailDraft,
  GmailAuthExpiredError,
  googleSignIn,
  initAuth,
  logoutGoogle,
  parseEmailTemplate,
  sendGmailMessage,
} from '../services/gmailService';
import { buildResumeFilename, generateResumePdfBase64 } from '../services/resumePdf';

interface GmailIntegrationPanelProps {
  rawEmailText: string;
  resumeText: string;
  candidateName: string;
  visaCode?: string;
  initialEtaCase?: string;
}

type PendingGmailAction = 'draft' | 'send' | null;

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export const GmailIntegrationPanel: React.FC<GmailIntegrationPanelProps> = ({
  rawEmailText,
  resumeText,
  candidateName,
  visaCode,
  initialEtaCase = '',
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [recipientEmail, setRecipientEmail] = useState('');
  const [etaCaseNumber, setEtaCaseNumber] = useState(initialEtaCase);
  const [attachResumePdf, setAttachResumePdf] = useState(true);

  useEffect(() => {
    if (initialEtaCase) {
      setEtaCaseNumber(initialEtaCase);
    }
  }, [initialEtaCase]);

  const [pendingAction, setPendingAction] = useState<PendingGmailAction>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    action: 'draft' | 'send';
    recipient: string;
    subject: string;
  } | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser) => {
        setUser(authUser);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const parsedEmail = useMemo(() => {
    const base = parseEmailTemplate(rawEmailText);
    const caseClean = etaCaseNumber.trim();
    if (!caseClean) return base;
    return {
      subject: base.subject.replace(/\[INSERT CASE NUMBER\]/gi, caseClean),
      body: base.body.replace(/\[INSERT CASE NUMBER\]/gi, caseClean),
    };
  }, [rawEmailText, etaCaseNumber]);

  const resumeFilename = useMemo(
    () => buildResumeFilename(candidateName, visaCode),
    [candidateName, visaCode]
  );

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setSuccessInfo(null);
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Não foi possível concluir o login com o Google.';
      setErrorMessage(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    setErrorMessage(null);
    setSuccessInfo(null);
    await logoutGoogle();
    setUser(null);
    setNeedsAuth(true);
  };

  const requestAction = (action: 'draft' | 'send') => {
    setErrorMessage(null);
    setSuccessInfo(null);

    if (action === 'send') {
      if (!recipientEmail.trim()) {
        setErrorMessage('Informe o e-mail do empregador ou recrutador antes de enviar.');
        return;
      }
      if (!isValidEmail(recipientEmail)) {
        setErrorMessage('Verifique o formato do e-mail do destinatário.');
        return;
      }
    } else if (recipientEmail.trim() && !isValidEmail(recipientEmail)) {
      setErrorMessage('Verifique o formato do e-mail do destinatário ou deixe em branco para preencher no Gmail.');
      return;
    }

    setPendingAction(action);
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const attachment = attachResumePdf
        ? {
            ...generateResumePdfBase64(resumeText, candidateName, visaCode),
            mimeType: 'application/pdf',
          }
        : undefined;

      const payload = {
        to: recipientEmail.trim(),
        subject: parsedEmail.subject,
        body: parsedEmail.body,
        attachment,
      };

      if (pendingAction === 'send') {
        await sendGmailMessage(payload);
      } else {
        await createGmailDraft(payload);
      }

      setSuccessInfo({
        action: pendingAction,
        recipient: recipientEmail.trim() || 'Sem destinatário definido',
        subject: parsedEmail.subject,
      });
      setPendingAction(null);
    } catch (err) {
      if (err instanceof GmailAuthExpiredError) {
        setNeedsAuth(true);
        setUser(null);
      }
      setErrorMessage(
        err instanceof Error ? err.message : 'Falha na comunicação com o Gmail.'
      );
      setPendingAction(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="no-print mt-6 pt-6 border-t border-slate-200 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-700 shrink-0" />
            Envio Rápido pelo Gmail
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Crie um rascunho pronto ou envie o e-mail de candidatura diretamente pela sua conta
            Gmail com o currículo em PDF anexado.
          </p>
        </div>

        {!needsAuth && user && (
          <div className="flex items-center gap-3 text-xs shrink-0">
            <span className="font-mono text-slate-700 truncate max-w-[220px]">{user.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        )}
      </div>

      {/* Sign in with Google Official Button Style */}
      {needsAuth ? (
        <div className="p-4 sm:p-5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-700 leading-relaxed max-w-xl">
            Conecte sua conta Google para criar rascunhos ou enviar o e-mail diretamente do seu
            Gmail. Nenhuma mensagem é enviada sem sua confirmação explícita antes do disparo.
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoggingIn}
            className="inline-flex items-center justify-center gap-3 px-4 py-2.5 rounded-md bg-white border border-[#747775] hover:bg-slate-50 hover:shadow-sm text-[#1F1F1F] text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <svg
              version="1.1"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
              <path fill="none" d="M0 0h48v48H0z" />
            </svg>
            <span>{isLoggingIn ? 'Conectando...' : 'Sign in with Google'}</span>
          </button>
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-lg bg-slate-50 border border-slate-200 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="gmail-recipient"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                E-mail do empregador / recrutador (Para)
              </label>
              <input
                id="gmail-recipient"
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="hr@employer-usa.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="gmail-eta-case"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                ETA Case Number da vaga (opcional — preenche o texto)
              </label>
              <input
                id="gmail-eta-case"
                type="text"
                value={etaCaseNumber}
                onChange={(e) => setEtaCaseNumber(e.target.value)}
                placeholder="Ex.: H-400-26045-123456"
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2.5 text-xs text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={attachResumePdf}
                onChange={(e) => setAttachResumePdf(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <Paperclip className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                Anexar currículo gerado em PDF (
                <span className="font-mono text-slate-600">{resumeFilename}</span>)
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => requestAction('draft')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Criar rascunho no Gmail
              </button>

              <button
                type="button"
                onClick={() => requestAction('send')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Enviar pelo Gmail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error feedback */}
      {errorMessage && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Fechar aviso"
            className="text-red-600 hover:text-red-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Success feedback */}
      {successInfo && (
        <div className="px-4 py-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">
                {successInfo.action === 'send'
                  ? 'E-mail enviado com sucesso pelo seu Gmail.'
                  : 'Rascunho criado com sucesso na sua conta Gmail.'}
              </div>
              <div className="text-emerald-800 mt-0.5">
                Para: {successInfo.recipient} · Assunto: {successInfo.subject}
              </div>
            </div>
          </div>
          <a
            href={
              successInfo.action === 'send'
                ? 'https://mail.google.com/mail/u/0/#sent'
                : 'https://mail.google.com/mail/u/0/#drafts'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 underline hover:text-emerald-950 whitespace-nowrap shrink-0"
          >
            {successInfo.action === 'send' ? 'Abrir Enviados no Gmail' : 'Abrir Rascunhos no Gmail'}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* MANDATORY EXPLICIT USER CONFIRMATION MODAL */}
      {pendingAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gmail-confirm-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 id="gmail-confirm-title" className="text-base font-bold text-slate-900">
                  {pendingAction === 'send'
                    ? 'Confirmar envio de e-mail pelo Gmail?'
                    : 'Confirmar criação de rascunho no Gmail?'}
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  {pendingAction === 'send'
                    ? 'Esta ação enviará imediatamente o e-mail abaixo a partir da sua conta Gmail.'
                    : 'Esta ação salvará um rascunho editável na sua pasta Rascunhos do Gmail.'}
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setPendingAction(null)}
                aria-label="Cancelar"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div>
                <span className="font-semibold text-slate-700">Conta Gmail: </span>
                <span className="font-mono text-slate-900">{user?.email ?? 'Conectada'}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Para: </span>
                <span className="font-mono text-slate-900">
                  {recipientEmail.trim() || '(em branco — definir depois no Gmail)'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Assunto: </span>
                <span className="text-slate-900">{parsedEmail.subject}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-700">Anexo PDF: </span>
                <span className="font-mono text-slate-900">
                  {attachResumePdf ? resumeFilename : 'Sem anexo'}
                </span>
              </div>
            </div>

            <div className="max-h-44 overflow-y-auto p-3 rounded-lg border border-slate-200 bg-white text-xs font-mono whitespace-pre-wrap text-slate-700 leading-relaxed">
              {parsedEmail.body}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={executeConfirmedAction}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {isSubmitting
                  ? pendingAction === 'send'
                    ? 'Enviando...'
                    : 'Salvando rascunho...'
                  : pendingAction === 'send'
                    ? 'Confirmar e Enviar'
                    : 'Confirmar e Salvar Rascunho'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
