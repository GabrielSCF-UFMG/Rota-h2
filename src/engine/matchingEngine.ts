import {
  DURATION_OPTIONS,
  ENGLISH_OPTIONS,
  EXPERIENCE_OPTIONS,
  LICENSE_OPTIONS,
  PROFESSION_OPTIONS,
  REGION_OPTIONS,
  SKILL_OPTIONS,
} from '../data/funnelOptions';
import { SEASONAL_NICHES } from '../data/seasonalNiches';
import type {
  CandidateKitState,
  EnglishLevel,
  FunnelState,
  NicheMatch,
  SeasonalNiche,
  StartWindow,
  UsRegionId,
  VisaPreference,
} from '../types/funnel';

const ENGLISH_RANK: Record<EnglishLevel, number> = {
  basic: 1,
  intermediate: 2,
  advanced: 3,
};

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatPtDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export interface SeasonalityTimeline {
  targetStartDateIso: string;
  targetStartDisplayPt: string;
  h2bWindowStartPt: string;
  h2bWindowEndPt: string;
  h2aWindowStartPt: string;
  h2aWindowEndPt: string;
  prepStartPt: string;
  statusTone: 'urgent' | 'ideal' | 'planning';
  statusHeadlinePt: string;
  statusExplanationPt: string;
}

export function calculateSeasonalityTimeline(window: StartWindow): SeasonalityTimeline {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed

  let targetDate: Date;

  if (window === 'next-30-60') {
    targetDate = addDays(now, 45);
  } else if (window === 'q1') {
    // Target Feb 1 of next Q1
    const targetYear = currentMonth >= 2 ? currentYear + 1 : currentYear;
    targetDate = new Date(targetYear, 1, 1);
  } else if (window === 'q2') {
    // Target Apr 1 (Peak H-2B Spring Cap date)
    const targetYear = currentMonth >= 4 ? currentYear + 1 : currentYear;
    targetDate = new Date(targetYear, 3, 1);
  } else {
    // H2: Target Oct 1 (Second H-2B Fiscal Cap date / Fall harvest)
    const targetYear = currentMonth >= 9 ? currentYear + 1 : currentYear;
    targetDate = new Date(targetYear, 9, 1);
  }

  const h2bStart = addDays(targetDate, -90);
  const h2bEnd = addDays(targetDate, -75);
  const h2aStart = addDays(targetDate, -75);
  const h2aEnd = addDays(targetDate, -60);
  const prepStart = addDays(targetDate, -120);

  const daysUntilTarget = Math.round(
    (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );

  let statusTone: 'urgent' | 'ideal' | 'planning' = 'ideal';
  let statusHeadlinePt = '';
  let statusExplanationPt = '';

  if (daysUntilTarget <= 65) {
    statusTone = 'urgent';
    statusHeadlinePt = 'Janela imediata — foco em vagas já publicadas e H-2A';
    statusExplanationPt =
      'Como o início desejado está a menos de 65 dias, priorize ordens já abertas no SeasonalJobs.dol.gov, empregadores com vagas H-2A (sem teto anual) ou reposições urgentes de H-2B.';
  } else if (daysUntilTarget <= 130) {
    statusTone = 'ideal';
    statusHeadlinePt = 'Momento exato para disparar candidaturas ativas';
    statusExplanationPt =
      'Você está entrando na janela crítica de 90 a 75 dias antes do início (regra H-2B), quando empregadores protocolam o ETA-9142B e publicam ordens reais no portal do DOL.';
  } else {
    statusTone = 'planning';
    statusHeadlinePt = 'Janela ideal para preparar passaporte, inglês e lista de empregadores';
    statusExplanationPt =
      'Comece a monitorar o SeasonalJobs.dol.gov 120 dias antes da data desejada e intensifique o contato direto entre 90 e 75 dias antes do início do contrato.';
  }

  return {
    targetStartDateIso: formatIsoDate(targetDate),
    targetStartDisplayPt: formatPtDate(targetDate),
    h2bWindowStartPt: formatPtDate(h2bStart),
    h2bWindowEndPt: formatPtDate(h2bEnd),
    h2aWindowStartPt: formatPtDate(h2aStart),
    h2aWindowEndPt: formatPtDate(h2aEnd),
    prepStartPt: formatPtDate(prepStart),
    statusTone,
    statusHeadlinePt,
    statusExplanationPt,
  };
}

export function buildDolJobsUrl(params: {
  searchTerm: string;
  stateCode: string;
  startDateIso: string;
  jobType: 'H-2B' | 'H-2A' | 'all';
}): string {
  const search = encodeURIComponent(params.searchTerm.trim());
  const location = encodeURIComponent(params.stateCode.trim());
  const startDate = encodeURIComponent(params.startDateIso);
  const jobType = encodeURIComponent(params.jobType);

  return `https://seasonaljobs.dol.gov/jobs?search=${search}&location=${location}&start_date=${startDate}&job_type=${jobType}&sort=relevancy&radius=100&wage=all&facets=`;
}

function getBestStateForNiche(
  niche: SeasonalNiche,
  selectedRegions: UsRegionId[]
): { code: string; name: string } {
  if (selectedRegions.length === 0 || selectedRegions.includes('any')) {
    return { code: '', name: 'Todos os EUA (maior volume)' };
  }

  const allowedStates = REGION_OPTIONS.filter((r) => selectedRegions.includes(r.id)).flatMap(
    (r) => r.states
  );
  const allowedCodes = new Set(allowedStates.map((s) => s.code));

  const directMatch = niche.featuredStates.find((st) => allowedCodes.has(st.code));
  if (directMatch) {
    return directMatch;
  }

  if (allowedStates.length > 0) {
    return allowedStates[0];
  }

  return { code: '', name: 'Todos os EUA (maior volume)' };
}

function inferProfessionsFromCustomText(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (!normalized.trim()) return [];

  const inferred: string[] = [];
  for (const prof of PROFESSION_OPTIONS) {
    if (prof.keywords.some((kw) => normalized.includes(kw))) {
      inferred.push(prof.id);
    }
  }
  return inferred;
}

export function calculateNicheMatches(state: FunnelState): NicheMatch[] {
  const timeline = calculateSeasonalityTimeline(state.startWindow);
  const inferredProfessions = inferProfessionsFromCustomText(state.customProfession);
  const activeProfessions = Array.from(
    new Set([...state.professions, ...inferredProfessions])
  );

  // Filter by explicit visa choice if strict
  const candidateNiches = SEASONAL_NICHES.filter((niche) => {
    if (state.visaPreference === 'all') return true;
    return niche.visaCode === state.visaPreference;
  });

  const scored: NicheMatch[] = candidateNiches.map((niche) => {
    let rawPoints = 22; // solid baseline for all real DOL categories
    const reasons: string[] = [];

    // 1. Profession affinity (max ~38 pts)
    const isPrimaryProf = activeProfessions.some((p) => niche.primaryProfessions.includes(p));
    const isSecondaryProf = activeProfessions.some((p) => niche.secondaryProfessions.includes(p));

    if (isPrimaryProf) {
      rawPoints += 36;
      const matchedProfLabels = PROFESSION_OPTIONS.filter(
        (p) => activeProfessions.includes(p.id) && niche.primaryProfessions.includes(p.id)
      ).map((p) => p.labelPt.split('/')[0].trim());
      reasons.push(
        `Alta afinidade direta com sua área principal (${matchedProfLabels.join(', ')})`
      );
    } else if (isSecondaryProf) {
      rawPoints += 21;
      reasons.push('Experiência transferível altamente valorizada por empregadores deste nicho');
    } else if (activeProfessions.length === 0) {
      // If user skipped Step 1, gently favor high-volume entry-friendly seasonal roles
      if (
        ['landscaping-groundskeeping', 'housekeeping-resort', 'farmworker-crops-livestock'].includes(
          niche.id
        )
      ) {
        rawPoints += 18;
        reasons.push('Um dos maiores volumes anuais de vagas no SeasonalJobs.dol.gov');
      }
    }

    // 2. Technical & Operational Skills (max ~28 pts)
    const matchedKeySkills = state.skills.filter((s) => niche.keySkills.includes(s));
    const matchedBonusSkills = state.skills.filter((s) => niche.bonusSkills.includes(s));

    if (matchedKeySkills.length > 0) {
      const skillPts = Math.min(26, matchedKeySkills.length * 9 + 2);
      rawPoints += skillPts;
      const skillNames = SKILL_OPTIONS.filter((s) => matchedKeySkills.includes(s.id))
        .slice(0, 3)
        .map((s) => s.labelPt);
      reasons.push(`Habilidades-chave compatíveis: ${skillNames.join(' + ')}`);
    } else if (matchedBonusSkills.length > 0) {
      rawPoints += Math.min(10, matchedBonusSkills.length * 5);
    }

    // Special realistic synergy boost: Firefighter + Chainsaw/Fire + First Aid -> Forestry #1, Lifeguard #2, Heavy Equip/Maint #3
    if (activeProfessions.includes('firefighter')) {
      if (niche.id === 'forestry-fuel-reduction') {
        rawPoints += 8;
        if (state.skills.includes('chainsaw') || state.skills.includes('fire-prevention')) {
          rawPoints += 6;
        }
      }
      if (niche.id === 'lifeguard-resort-safety') {
        rawPoints += 2;
        if (
          state.skills.includes('first-aid') ||
          state.skills.includes('lifeguard') ||
          ENGLISH_RANK[state.englishLevel] >= 2
        ) {
          rawPoints += 5;
        }
      }
      if (niche.id === 'heavy-equipment-maintenance') {
        rawPoints += 4;
      }
    }

    // 3. English Level alignment (-10 to +9 pts)
    const userEng = ENGLISH_RANK[state.englishLevel];
    const reqEng = ENGLISH_RANK[niche.minEnglish];
    if (userEng >= reqEng) {
      rawPoints += userEng > reqEng ? 6 : 4;
      if (niche.minEnglish === 'intermediate' && userEng >= 2) {
        reasons.push('Seu nível de inglês atende à comunicação exigida na rotina do cargo');
      } else if (niche.minEnglish === 'advanced' && userEng === 3) {
        reasons.push('Inglês avançado desbloqueia cargos com contato direto ao público e gorjetas');
      }
    } else {
      rawPoints -= (reqEng - userEng) * 11;
    }

    // 4. Experience & Driver License (up to +10 pts)
    if (state.experience === '3y+') rawPoints += 5;
    else if (state.experience === '1y-3y') rawPoints += 3;
    else if (state.experience === '6m-1y') rawPoints += 1;

    if (niche.licensePreference === 'CDE' && state.driverLicense === 'CDE') {
      rawPoints += 8;
      reasons.push('CNH C/D/E é um diferencial forte para operação e transporte no cargo');
    } else if (niche.licensePreference === 'B' && state.driverLicense !== 'none') {
      rawPoints += 3;
    }

    // 5. Region, Wage & Benefits alignment (up to +12 pts)
    const noRegionPref = state.regions.length === 0 || state.regions.includes('any');
    const matchesRegion =
      noRegionPref ||
      state.regions.some((r) => r !== 'any' && niche.strongRegions.includes(r));

    if (matchesRegion && !noRegionPref) {
      rawPoints += 5;
      reasons.push('Forte concentração de vagas na região dos EUA selecionada');
    } else if (!matchesRegion) {
      rawPoints -= 5;
    }

    if (niche.wageMaxUsd >= state.minHourlyWage) {
      rawPoints += 4;
    } else {
      rawPoints -= Math.min(10, (state.minHourlyWage - niche.wageMaxUsd) * 2);
    }

    if (state.housingPriority && niche.housingLikelihood === 'Alta') {
      rawPoints += 4;
      if (niche.visaCode === 'H-2A') {
        reasons.push('Visto H-2A garante moradia gratuita e transporte local por força de lei');
      } else {
        reasons.push('Alta incidência de empregadores com moradia fornecida ou subsidiada');
      }
    }

    if (state.overtimePriority && niche.overtimeCommon) {
      rawPoints += 2;
    }

    if (state.transportPriority && niche.transportCommon) {
      rawPoints += 2;
    }

    const clampedScore = Math.max(42, Math.min(98, Math.round(rawPoints)));

    const bestState = getBestStateForNiche(niche, state.regions);
    const jobTypeForUrl: VisaPreference =
      state.visaPreference === 'all' ? niche.visaCode : state.visaPreference;

    const dolUrl = buildDolJobsUrl({
      searchTerm: niche.dolSearchTerm,
      stateCode: bestState.code,
      startDateIso: timeline.targetStartDateIso,
      jobType: jobTypeForUrl,
    });

    if (reasons.length === 0) {
      reasons.push(niche.peakNotePt);
    }

    return {
      niche,
      score: clampedScore,
      matchReasons: reasons.slice(0, 3),
      recommendedStateCode: bestState.code,
      recommendedStateName: bestState.name,
      calculatedStartDate: timeline.targetStartDateIso,
      dolUrl,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5);
}

export function getDurationMonths(duration: FunnelState['duration']): number {
  return DURATION_OPTIONS.find((d) => d.value === duration)?.defaultMonths ?? 7;
}

export function generateResumeBlockEn(
  state: FunnelState,
  matches: NicheMatch[],
  kit: CandidateKitState
): string {
  const topNiche = matches[0]?.niche;
  const secondaryNiche = matches[1]?.niche;

  const profLabelsEn = PROFESSION_OPTIONS.filter((p) => state.professions.includes(p.id)).map(
    (p) => p.labelEn
  );
  if (state.customProfession.trim()) {
    profLabelsEn.push(state.customProfession.trim());
  }

  const expLabelEn =
    EXPERIENCE_OPTIONS.find((e) => e.value === state.experience)?.labelEn ?? '1–3 years';
  const engLabelEn =
    ENGLISH_OPTIONS.find((e) => e.value === state.englishLevel)?.labelEn ?? 'Functional English';
  const licLabelEn =
    LICENSE_OPTIONS.find((l) => l.value === state.driverLicense)?.labelEn ?? '';

  const nameLine = kit.fullName.trim() || '[YOUR FULL NAME]';
  const locationLine = kit.cityStateBr.trim() || 'Brazil (Available for H-2A / H-2B Relocation)';
  const contactParts = [
    kit.email.trim() || '[your.email@domain.com]',
    kit.phoneWhatsapp.trim() || '[+55 (XX) 9XXXX-XXXX / WhatsApp]',
  ];

  const targetRoles = [topNiche?.titleEn, secondaryNiche?.titleEn].filter(Boolean).join(' | ');
  const backgroundText =
    profLabelsEn.length > 0
      ? profLabelsEn.slice(0, 2).join(' & ')
      : topNiche?.titleEn ?? 'Seasonal Field & Operations';

  const skillBullets = SKILL_OPTIONS.filter((s) => state.skills.includes(s.id)).map(
    (s) => `• ${s.resumeBulletEn}`
  );

  // Never present target-role duties as candidate experience. Only include skills
  // the candidate explicitly selected in the profile.
  const combinedBullets = skillBullets.slice(0, 5);

  const licenseBullet =
    state.driverLicense !== 'none'
      ? `• Brazilian driver's license: ${licLabelEn}.`
      : null;

  const durationMonths = getDurationMonths(state.duration);

  return [
    `${nameLine.toUpperCase()}`,
    `${locationLine} | ${contactParts.join(' | ')}`,
    `Target Roles: ${targetRoles || 'H-2B / H-2A Seasonal Worker'}`,
    ``,
    `PROFESSIONAL SUMMARY`,
    `Reliable, safety-focused professional with ${expLabelEn} of hands-on experience in ${backgroundText}. Equipped with ${engLabelEn} communication skills, strong physical stamina, and full availability for a ${durationMonths}-month U.S. seasonal contract (${state.visaPreference === 'all' ? 'H-2B / H-2A' : state.visaPreference}), including overtime shifts when needed.`,
    ``,
    `CORE QUALIFICATIONS & FIELD SKILLS`,
    ...combinedBullets,
    ...(licenseBullet ? [licenseBullet] : []),
    ...(combinedBullets.length === 0
      ? [`• Add specific, verifiable work experience and training relevant to the target role.`]
      : []),
  ].join('\n');
}

export function generateOutreachEmailEn(
  state: FunnelState,
  topMatch: NicheMatch | undefined,
  kit: CandidateKitState
): string {
  const roleTitle = topMatch?.niche.titleEn ?? 'Seasonal Worker';
  const visaCode = topMatch?.niche.visaCode ?? (state.visaPreference === 'H-2A' ? 'H-2A' : 'H-2B');
  const expLabelEn =
    EXPERIENCE_OPTIONS.find((e) => e.value === state.experience)?.labelEn ?? '1–3 years';
  const engLabelEn =
    ENGLISH_OPTIONS.find((e) => e.value === state.englishLevel)?.labelEn ?? 'Conversational English';
  const topSkills = SKILL_OPTIONS.filter((s) => state.skills.includes(s.id))
    .slice(0, 3)
    .map((s) => s.labelEn);

  const skillsSentence =
    topSkills.length > 0
      ? `My practical strengths include ${topSkills.join(', ')}.`
      : `I am interested in seasonal work and would welcome the opportunity to discuss how my background may fit your team's needs.`;

  const name = kit.fullName.trim() || '[Your Full Name]';
  const phone = kit.phoneWhatsapp.trim() || '[+55 WhatsApp / Phone]';
  const email = kit.email.trim() || '[your.email@domain.com]';
  const city = kit.cityStateBr.trim() || 'Brazil';

  return [
    `Subject: Application for ${roleTitle} (${visaCode}) — ETA Case #[INSERT CASE NUMBER]`,
    ``,
    `Dear Hiring Manager,`,
    ``,
    `I am writing to apply for the seasonal ${roleTitle} position listed on SeasonalJobs.dol.gov under ETA Case #[INSERT CASE NUMBER].`,
    ``,
    `I am based in ${city} and have ${expLabelEn} of experience, with ${engLabelEn} communication skills. ${skillsSentence} I am interested in committing to the full certified contract period${state.overtimePriority ? ', including overtime hours as required by your operation' : ''}.`,
    ``,
    `I would be glad to discuss the position and provide further details about my qualifications. I am available for a brief phone or video interview at your convenience. My resume is attached/included below for your review.`,
    ``,
    `Thank you for your time and consideration.`,
    ``,
    `Best regards,`,
    `${name}`,
    `Phone / WhatsApp: ${phone}`,
    `Email: ${email}`,
  ].join('\n');
}
