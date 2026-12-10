import type { DolVerificationResult, VisaPreference } from '../types/funnel';

export interface VerifyDolLinkParams {
  searchTerm: string;
  fallbackTerms: string[];
  state: string;
  startDate: string;
  jobType: VisaPreference;
  signal?: AbortSignal;
}

export async function verifyDolSearchLive(
  params: VerifyDolLinkParams
): Promise<DolVerificationResult> {
  const response = await fetch('/api/dol/verify', {
    method: 'POST',
    signal: params.signal,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      searchTerm: params.searchTerm,
      fallbackTerms: params.fallbackTerms,
      state: params.state,
      startDate: params.startDate,
      jobType: params.jobType,
    }),
  });

  if (!response.ok) {
    throw new Error('Falha ao consultar vagas ao vivo no SeasonalJobs.dol.gov.');
  }

  return (await response.json()) as DolVerificationResult;
}
