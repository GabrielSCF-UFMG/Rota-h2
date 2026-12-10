import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DOL_SEARCH_ENDPOINT =
  'https://api.seasonaljobs.dol.gov/datahub/search?api-version=2020-06-30';

const DOL_SEARCH_FIELDS =
  'job_title, job_duties, soc_code_id, soc_title, case_number, worksite_city, worksite_state, employer_business_name, employer_trade_name';

const DOL_SELECT_FIELDS =
  'active,case_number,job_title,job_duties,soc_title,begin_date,end_date,basic_rate_from,basic_rate_to,pay_range_desc,employer_trade_name,employer_business_name,worksite_city,worksite_state';

const US_STATES: Record<string, string> = {
  AL: 'Alabama',
  AK: 'Alaska',
  AZ: 'Arizona',
  AR: 'Arkansas',
  CA: 'California',
  CO: 'Colorado',
  CT: 'Connecticut',
  DE: 'Delaware',
  DC: 'District of Columbia',
  FL: 'Florida',
  GA: 'Georgia',
  HI: 'Hawaii',
  ID: 'Idaho',
  IL: 'Illinois',
  IN: 'Indiana',
  IA: 'Iowa',
  KS: 'Kansas',
  KY: 'Kentucky',
  LA: 'Louisiana',
  ME: 'Maine',
  MD: 'Maryland',
  MA: 'Massachusetts',
  MI: 'Michigan',
  MN: 'Minnesota',
  MS: 'Mississippi',
  MO: 'Missouri',
  MT: 'Montana',
  NE: 'Nebraska',
  NV: 'Nevada',
  NH: 'New Hampshire',
  NJ: 'New Jersey',
  NM: 'New Mexico',
  NY: 'New York',
  NC: 'North Carolina',
  ND: 'North Dakota',
  OH: 'Ohio',
  OK: 'Oklahoma',
  OR: 'Oregon',
  PA: 'Pennsylvania',
  RI: 'Rhode Island',
  SC: 'South Carolina',
  SD: 'South Dakota',
  TN: 'Tennessee',
  TX: 'Texas',
  UT: 'Utah',
  VT: 'Vermont',
  VA: 'Virginia',
  WA: 'Washington',
  WV: 'West Virginia',
  WI: 'Wisconsin',
  WY: 'Wyoming',
};

const STATE_NAMES_UPPER = new Set(Object.values(US_STATES).map((n) => n.toUpperCase()));

type JobTypeOption = 'H-2B' | 'H-2A' | 'all';

interface DolRawJob {
  case_number?: string;
  job_title?: string;
  job_duties?: string | null;
  soc_title?: string | null;
  employer_business_name?: string | null;
  employer_trade_name?: string | null;
  worksite_city?: string | null;
  worksite_state?: string | null;
  basic_rate_from?: number | null;
  basic_rate_to?: number | null;
  pay_range_desc?: string | null;
  begin_date?: string | null;
  end_date?: string | null;
}

interface DolSampleJob {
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
}

interface DolVerificationResponse {
  status: 'exact' | 'adjusted' | 'empty' | 'error';
  count: number;
  appliedSearch: string;
  appliedLocation: string;
  appliedStartDate: string;
  appliedJobType: JobTypeOption;
  verifiedUrl: string;
  adjustmentReasonPt: string | null;
  sampleJobs: DolSampleJob[];
  checkedAtIso: string;
}

// Lightweight bounded in-memory cache (5-minute TTL)
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 300;
const verificationCache = new Map<
  string,
  { expiresAt: number; payload: DolVerificationResponse }
>();

function sanitizeSearchTerm(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/['";\\<>{}[\]`$]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function normalizeStateName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const upper = trimmed.toUpperCase();
  if (US_STATES[upper]) {
    return US_STATES[upper];
  }
  if (STATE_NAMES_UPPER.has(upper)) {
    const match = Object.values(US_STATES).find((v) => v.toUpperCase() === upper);
    return match ?? '';
  }
  return '';
}

function normalizeStartDate(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return '';
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) return '';
  return trimmed;
}

function normalizeJobType(raw: unknown): JobTypeOption {
  if (raw === 'H-2B' || raw === 'H-2A' || raw === 'all') return raw;
  return 'all';
}

function buildVerifiedDolUrl(params: {
  search: string;
  location: string;
  startDate: string;
  jobType: JobTypeOption;
}): string {
  const search = encodeURIComponent(params.search);
  const location = encodeURIComponent(params.location);
  const startDate = encodeURIComponent(params.startDate);
  const jobType = encodeURIComponent(params.jobType);
  return `https://seasonaljobs.dol.gov/jobs?search=${search}&location=${location}&start_date=${startDate}&job_type=${jobType}&sort=relevancy&radius=100&wage=all&facets=`;
}

function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function mapSampleJobs(rawJobs: DolRawJob[]): DolSampleJob[] {
  return rawJobs.slice(0, 3).map((job) => {
    const caseNumber = (job.case_number ?? '').trim();
    const safeCasePath = encodeURIComponent(caseNumber);
    return {
      caseNumber,
      jobTitle: (job.job_title ?? 'Seasonal Position').trim(),
      jobDuties: (job.job_duties ?? '').trim(),
      socTitle: (job.soc_title ?? '').trim(),
      employerName: (
        job.employer_trade_name ||
        job.employer_business_name ||
        'U.S. Employer'
      ).trim(),
      city: (job.worksite_city ?? '').trim(),
      state: (job.worksite_state ?? '').trim(),
      wageFrom: typeof job.basic_rate_from === 'number' ? job.basic_rate_from : null,
      wageTo: typeof job.basic_rate_to === 'number' ? job.basic_rate_to : null,
      payUnit: (job.pay_range_desc ?? 'Hour').trim(),
      beginDate: formatDateOnly(job.begin_date),
      endDate: formatDateOnly(job.end_date),
      jobUrl: caseNumber
        ? `https://seasonaljobs.dol.gov/jobs/${safeCasePath}`
        : 'https://seasonaljobs.dol.gov/jobs',
    };
  });
}

async function queryDolLive(params: {
  search: string;
  stateName: string;
  startDate: string;
  jobType: JobTypeOption;
}): Promise<{ count: number; jobs: DolSampleJob[] }> {
  const filters: string[] = ['active eq true'];

  if (params.startDate) {
    filters.push(`begin_date ge ${params.startDate}T00:00:00.000Z`);
  }

  if (params.jobType !== 'all') {
    filters.push(`search.in(visa_class, '${params.jobType}')`);
  }

  if (params.stateName) {
    filters.push(`worksite_state eq '${params.stateName.toUpperCase()}'`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(DOL_SEARCH_ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': '*',
      },
      body: JSON.stringify({
        search: params.search,
        searchFields: DOL_SEARCH_FIELDS,
        filter: filters.join(' and '),
        orderby: 'search.score() desc',
        top: 10,
        skip: 0,
        select: DOL_SELECT_FIELDS,
        count: true,
        facets: ['job_title, count:4, sort:count'],
      }),
    });

    if (!response.ok) {
      throw new Error(`DOL API status ${response.status}`);
    }

    const data = (await response.json()) as {
      '@odata.count'?: number;
      value?: DolRawJob[];
      error?: string;
    };

    if (data.error) {
      throw new Error(data.error);
    }

    const count = typeof data['@odata.count'] === 'number' ? data['@odata.count'] : 0;
    const jobs = Array.isArray(data.value) ? mapSampleJobs(data.value) : [];
    return { count, jobs };
  } finally {
    clearTimeout(timeout);
  }
}

async function verifyAndOptimizeSearch(input: {
  searchTerm: string;
  fallbackTerms: string[];
  stateName: string;
  startDate: string;
  jobType: JobTypeOption;
}): Promise<DolVerificationResponse> {
  const cacheKey = JSON.stringify(input);
  const cached = verificationCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const setCache = (payload: DolVerificationResponse) => {
    if (verificationCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = verificationCache.keys().next().value;
      if (oldestKey) verificationCache.delete(oldestKey);
    }
    verificationCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });
    return payload;
  };

  const checkedAtIso = new Date().toISOString();

  // Attempt 1: Exact user filters
  const exact = await queryDolLive({
    search: input.searchTerm,
    stateName: input.stateName,
    startDate: input.startDate,
    jobType: input.jobType,
  });

  if (exact.count > 0) {
    return setCache({
      status: 'exact',
      count: exact.count,
      appliedSearch: input.searchTerm,
      appliedLocation: input.stateName,
      appliedStartDate: input.startDate,
      appliedJobType: input.jobType,
      verifiedUrl: buildVerifiedDolUrl({
        search: input.searchTerm,
        location: input.stateName,
        startDate: input.startDate,
        jobType: input.jobType,
      }),
      adjustmentReasonPt: null,
      sampleJobs: exact.jobs,
      checkedAtIso,
    });
  }

  // Attempt 2: Remove start_date restriction (DOL typically only publishes 60-90 days ahead)
  if (input.startDate) {
    const noDate = await queryDolLive({
      search: input.searchTerm,
      stateName: input.stateName,
      startDate: '',
      jobType: input.jobType,
    });

    if (noDate.count > 0) {
      return setCache({
        status: 'adjusted',
        count: noDate.count,
        appliedSearch: input.searchTerm,
        appliedLocation: input.stateName,
        appliedStartDate: '',
        appliedJobType: input.jobType,
        verifiedUrl: buildVerifiedDolUrl({
          search: input.searchTerm,
          location: input.stateName,
          startDate: '',
          jobType: input.jobType,
        }),
        adjustmentReasonPt: `Nenhuma vaga ainda foi publicada para início a partir de ${input.startDate} (o DOL abre ordens 60 a 90 dias antes). Removemos o filtro de data para mostrar ${noDate.count} vaga(s) ativa(s) agora.`,
        sampleJobs: noDate.jobs,
        checkedAtIso,
      });
    }
  }

  // Attempt 3: Broaden location to all U.S. states (without date filter)
  if (input.stateName) {
    const nationwide = await queryDolLive({
      search: input.searchTerm,
      stateName: '',
      startDate: '',
      jobType: input.jobType,
    });

    if (nationwide.count > 0) {
      return setCache({
        status: 'adjusted',
        count: nationwide.count,
        appliedSearch: input.searchTerm,
        appliedLocation: '',
        appliedStartDate: '',
        appliedJobType: input.jobType,
        verifiedUrl: buildVerifiedDolUrl({
          search: input.searchTerm,
          location: '',
          startDate: '',
          jobType: input.jobType,
        }),
        adjustmentReasonPt: `Sem vagas abertas em ${input.stateName} no momento. Ampliamos o link para todos os EUA e removemos a data futura para exibir ${nationwide.count} vaga(s) ativa(s).`,
        sampleJobs: nationwide.jobs,
        checkedAtIso,
      });
    }
  }

  // Attempt 4: Relax visa filter to 'all' if user had single visa
  if (input.jobType !== 'all') {
    const anyVisa = await queryDolLive({
      search: input.searchTerm,
      stateName: '',
      startDate: '',
      jobType: 'all',
    });

    if (anyVisa.count > 0) {
      return setCache({
        status: 'adjusted',
        count: anyVisa.count,
        appliedSearch: input.searchTerm,
        appliedLocation: '',
        appliedStartDate: '',
        appliedJobType: 'all',
        verifiedUrl: buildVerifiedDolUrl({
          search: input.searchTerm,
          location: '',
          startDate: '',
          jobType: 'all',
        }),
        adjustmentReasonPt: `Sem vagas ${input.jobType} ativas para "${input.searchTerm}" hoje. Ampliamos o link para H-2A + H-2B em todos os EUA (${anyVisa.count} vaga(s) ativa(s)).`,
        sampleJobs: anyVisa.jobs,
        checkedAtIso,
      });
    }
  }

  // Attempt 5: Try curated broader DOL fallback search terms
  for (const fallbackTerm of input.fallbackTerms) {
    const cleanFallback = sanitizeSearchTerm(fallbackTerm);
    if (!cleanFallback || cleanFallback.toLowerCase() === input.searchTerm.toLowerCase()) {
      continue;
    }

    const withPreferredVisa = await queryDolLive({
      search: cleanFallback,
      stateName: '',
      startDate: '',
      jobType: input.jobType,
    });

    if (withPreferredVisa.count > 0) {
      return setCache({
        status: 'adjusted',
        count: withPreferredVisa.count,
        appliedSearch: cleanFallback,
        appliedLocation: '',
        appliedStartDate: '',
        appliedJobType: input.jobType,
        verifiedUrl: buildVerifiedDolUrl({
          search: cleanFallback,
          location: '',
          startDate: '',
          jobType: input.jobType,
        }),
        adjustmentReasonPt: `O termo exato "${input.searchTerm}" está sem vagas abertas hoje. Ajustamos a busca para o termo correlato "${cleanFallback}" com ${withPreferredVisa.count} vaga(s) ativa(s) no DOL.`,
        sampleJobs: withPreferredVisa.jobs,
        checkedAtIso,
      });
    }

    if (input.jobType !== 'all') {
      const withAnyVisa = await queryDolLive({
        search: cleanFallback,
        stateName: '',
        startDate: '',
        jobType: 'all',
      });

      if (withAnyVisa.count > 0) {
        return setCache({
          status: 'adjusted',
          count: withAnyVisa.count,
          appliedSearch: cleanFallback,
          appliedLocation: '',
          appliedStartDate: '',
          appliedJobType: 'all',
          verifiedUrl: buildVerifiedDolUrl({
            search: cleanFallback,
            location: '',
            startDate: '',
            jobType: 'all',
          }),
          adjustmentReasonPt: `Sem vagas ativas hoje para "${input.searchTerm}". Ajustamos para "${cleanFallback}" (H-2A + H-2B) com ${withAnyVisa.count} vaga(s) ativa(s) agora.`,
          sampleJobs: withAnyVisa.jobs,
          checkedAtIso,
        });
      }
    }
  }

  // Truly 0 active listings even after broadening
  return setCache({
    status: 'empty',
    count: 0,
    appliedSearch: input.searchTerm,
    appliedLocation: '',
    appliedStartDate: '',
    appliedJobType: input.jobType,
    verifiedUrl: buildVerifiedDolUrl({
      search: input.searchTerm,
      location: '',
      startDate: '',
      jobType: input.jobType,
    }),
    adjustmentReasonPt:
      'Nenhuma vaga ativa encontrada hoje no SeasonalJobs.dol.gov mesmo ampliando filtros. Este nicho está fora da janela atual de publicação — use o botão abaixo para salvar um alerta no portal DOL.',
    sampleJobs: [],
    checkedAtIso,
  });
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/dol/verify', async (req, res) => {
    try {
      const searchTerm = sanitizeSearchTerm(req.body?.searchTerm);
      if (!searchTerm) {
        res.status(400).json({ error: 'searchTerm is required.' });
        return;
      }

      const rawFallbacks = Array.isArray(req.body?.fallbackTerms) ? req.body.fallbackTerms : [];
      const fallbackTerms = rawFallbacks
        .slice(0, 5)
        .map(sanitizeSearchTerm)
        .filter((t: string) => t.length > 0);

      const stateName = normalizeStateName(req.body?.state);
      const startDate = normalizeStartDate(req.body?.startDate);
      const jobType = normalizeJobType(req.body?.jobType);

      const result = await verifyAndOptimizeSearch({
        searchTerm,
        fallbackTerms,
        stateName,
        startDate,
        jobType,
      });

      res.json(result);
    } catch (err) {
      console.error('DOL verification error:', err);
      res.status(502).json({
        status: 'error',
        error: 'Não foi possível consultar o SeasonalJobs.dol.gov neste momento.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rota H-2 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
