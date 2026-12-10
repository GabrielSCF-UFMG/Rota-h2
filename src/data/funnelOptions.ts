import type {
  ContractDuration,
  DriverLicense,
  EnglishLevel,
  ExperienceLevel,
  FunnelState,
  ProfessionOption,
  RegionOption,
  SkillCategoryId,
  SkillOption,
  StartWindow,
  VisaPreference,
} from '../types/funnel';

export const DEFAULT_FUNNEL_STATE: FunnelState = {
  currentStep: 1,
  viewMode: 'wizard',
  professions: [],
  customProfession: '',
  experience: '1y-3y',
  englishLevel: 'intermediate',
  driverLicense: 'B',
  skills: [],
  startWindow: 'q2',
  duration: 'medium',
  visaPreference: 'all',
  regions: ['any'],
  housingPriority: true,
  transportPriority: true,
  overtimePriority: true,
  minHourlyWage: 17,
};

export const WIZARD_STEPS = [
  { id: 1, shortTitle: 'Perfil e Idioma', fullTitle: 'Perfil Profissional e Nível de Idioma' },
  { id: 2, shortTitle: 'Habilidades', fullTitle: 'Habilidades Técnicas e Operacionais' },
  { id: 3, shortTitle: 'Prazo e Visto', fullTitle: 'Período, Duração e Tipo de Visto' },
  { id: 4, shortTitle: 'Regiões EUA', fullTitle: 'Localidade e Clima nos EUA' },
  { id: 5, shortTitle: 'Benefícios', fullTitle: 'Benefícios e Condições Prioritárias' },
] as const;

export const PROFESSION_OPTIONS: ProfessionOption[] = [
  {
    id: 'firefighter',
    labelPt: 'Bombeiro Militar / Civil / Socorrista',
    labelEn: 'Firefighter / Wildland & Emergency Responder',
    summary: 'Combate a incêndios, resgate, APH, prevenção e operações de campo',
    keywords: ['bombeiro', 'socorrista', 'resgate', 'aph', 'brigadista', 'incendio', 'florestal'],
  },
  {
    id: 'construction',
    labelPt: 'Construção Civil / Manutenção Predial',
    labelEn: 'Construction Laborer / Building Maintenance',
    summary: 'Obras, reformas, alvenaria, carpintaria, elétrica, hidráulica e zeladoria',
    keywords: ['pedreiro', 'obra', 'construcao', 'eletricista', 'encanador', 'manutencao', 'carpinteiro', 'pintor'],
  },
  {
    id: 'driver-heavy',
    labelPt: 'Motorista / Operador de Máquinas Pesadas',
    labelEn: 'Commercial Driver / Heavy Equipment Operator',
    summary: 'Caminhões, retroescavadeira, tratores, empilhadeiras e transporte de carga',
    keywords: ['motorista', 'caminhao', 'maquinas', 'trator', 'empilhadeira', 'escavadeira', 'cnh'],
  },
  {
    id: 'agriculture',
    labelPt: 'Agricultura / Pecuária / Jardinagem',
    labelEn: 'Farmworker / Livestock / Landscaping',
    summary: 'Cultivo, colheita, manejo animal, irrigação, paisagismo e poda',
    keywords: ['agro', 'fazenda', 'pecuaria', 'lavoura', 'jardineiro', 'paisagismo', 'colheita', 'rural'],
  },
  {
    id: 'hospitality',
    labelPt: 'Hotelaria / Governança / Limpeza',
    labelEn: 'Housekeeping / Resort Operations / Janitorial',
    summary: 'Hotéis, resorts, limpeza pesada, lavanderia e organização de quartos',
    keywords: ['hotel', 'resort', 'camareira', 'governanca', 'limpeza', 'zeladoria'],
  },
  {
    id: 'gastronomy',
    labelPt: 'Gastronomia / Cozinha / Atendimento',
    labelEn: 'Line Cook / Kitchen Prep / Food & Beverage',
    summary: 'Cozinha industrial, restaurantes, preparo, garçom, bar e atendimento',
    keywords: ['cozinha', 'cozinheiro', 'chef', 'restaurante', 'garcom', 'barman', 'gastronomia'],
  },
  {
    id: 'security-lifeguard',
    labelPt: 'Segurança Patrimonial / Salva-vidas',
    labelEn: 'Security Guard / Lifeguard & Park Safety',
    summary: 'Controle de acesso, rondas, piscinas de resorts, parques aquáticos e eventos',
    keywords: ['seguranca', 'vigilante', 'guarda-vidas', 'salva-vidas', 'piscina', 'ronda'],
  },
  {
    id: 'logistics',
    labelPt: 'Logística / Armazém / Indústria',
    labelEn: 'Warehouse / Material Handler / Production',
    summary: 'Estoque, separação, embalagem, linha de produção e expedição',
    keywords: ['logistica', 'estoque', 'armazem', 'industria', 'fabrica', 'expedicao', 'carga'],
  },
];

export const EXPERIENCE_OPTIONS: { value: ExperienceLevel; labelPt: string; labelEn: string }[] = [
  { value: 'none', labelPt: 'Sem experiência', labelEn: 'Entry-level (0–6 mo)' },
  { value: '6m-1y', labelPt: '6 meses a 1 ano', labelEn: '6 months – 1 year' },
  { value: '1y-3y', labelPt: '1 a 3 anos', labelEn: '1 – 3 years' },
  { value: '3y+', labelPt: 'Mais de 3 anos', labelEn: '3+ years proven' },
];

export const ENGLISH_OPTIONS: {
  value: EnglishLevel;
  labelPt: string;
  labelEn: string;
  detail: string;
}[] = [
  {
    value: 'basic',
    labelPt: 'Básico',
    labelEn: 'Basic English',
    detail: 'Comandos simples de segurança e rotina operacional',
  },
  {
    value: 'intermediate',
    labelPt: 'Intermediário',
    labelEn: 'Conversational / Functional',
    detail: 'Comunicação funcional com supervisores, equipe e clientes',
  },
  {
    value: 'advanced',
    labelPt: 'Avançado / Fluente',
    labelEn: 'Advanced / Fluent',
    detail: 'Atendimento direto ao público, liderança e relatórios técnicos',
  },
];

export const LICENSE_OPTIONS: {
  value: DriverLicense;
  labelPt: string;
  labelEn: string;
}[] = [
  { value: 'none', labelPt: 'Não possui CNH', labelEn: 'No driver license' },
  { value: 'B', labelPt: 'Categoria B (carro)', labelEn: 'Standard Class (Car / Utility)' },
  { value: 'CDE', labelPt: 'Categoria C / D / E', labelEn: 'Heavy Truck / Bus / Equipment' },
];

export const SKILL_CATEGORIES: { id: SkillCategoryId; labelPt: string; labelEn: string }[] = [
  { id: 'field', labelPt: 'Operacional & Campo', labelEn: 'Field & Operations' },
  { id: 'safety', labelPt: 'Segurança & Saúde', labelEn: 'Safety & Emergency' },
  { id: 'hospitality', labelPt: 'Serviços & Hospitalidade', labelEn: 'Hospitality & Grounds' },
];

export const SKILL_OPTIONS: SkillOption[] = [
  // Operacional & Campo
  {
    id: 'chainsaw',
    category: 'field',
    labelPt: 'Uso de motosserra / roçadeira',
    labelEn: 'Chainsaw & Brushcutter Operation',
    resumeBulletEn:
      'Proficient in safe operation and field maintenance of chainsaws, brushcutters, and vegetation-clearing tools under strict PPE compliance.',
  },
  {
    id: 'heights',
    category: 'field',
    labelPt: 'Trabalho em altura',
    labelEn: 'Working at Heights (NR-35 / Fall Protection)',
    resumeBulletEn:
      'Trained in working-at-heights safety protocols, harness rigging, scaffolding, and hazard assessment for elevated maintenance and construction.',
  },
  {
    id: 'heavy-machinery',
    category: 'field',
    labelPt: 'Operação de tratores / empilhadeiras',
    labelEn: 'Tractor & Forklift Operation',
    resumeBulletEn:
      'Experienced operating tractors, forklifts, and utility vehicles for material transport, site prep, and warehouse/agricultural logistics.',
  },
  {
    id: 'trades-basic',
    category: 'field',
    labelPt: 'Solda / Elétrica / Hidráulica básica',
    labelEn: 'Basic Welding, Electrical & Plumbing',
    resumeBulletEn:
      'Hands-on troubleshooting and preventative repairs across basic electrical, plumbing, welding, and facility maintenance systems.',
  },
  {
    id: 'heavy-lifting',
    category: 'field',
    labelPt: 'Carga e descarga pesada (até 25kg+)',
    labelEn: 'Heavy Lifting (50+ lbs / 25kg+)',
    resumeBulletEn:
      'Physically conditioned for sustained outdoor work, loading/unloading freight, and safely lifting 50+ lbs (25+ kg) in fast-paced shifts.',
  },
  // Segurança & Saúde
  {
    id: 'first-aid',
    category: 'safety',
    labelPt: 'Primeiros Socorros (APH / CPR)',
    labelEn: 'First Aid / CPR & Emergency Care',
    resumeBulletEn:
      'Trained in Pre-Hospital Care (APH), CPR, trauma stabilization, and rapid incident response in high-responsibility work environments.',
  },
  {
    id: 'lifeguard',
    category: 'safety',
    labelPt: 'Salvamento Aquático (Lifeguard)',
    labelEn: 'Water Rescue & Lifeguarding',
    resumeBulletEn:
      'Skilled in aquatic surveillance, water rescue drills, guest safety enforcement, and pool deck emergency readiness.',
  },
  {
    id: 'fire-prevention',
    category: 'safety',
    labelPt: 'Prevenção e combate a incêndios',
    labelEn: 'Fire Prevention & Suppression',
    resumeBulletEn:
      'Background in fire prevention, fuel reduction, firebreak preparation, and disciplined teamwork during emergency field operations.',
  },
  {
    id: 'access-control',
    category: 'safety',
    labelPt: 'Controle de acesso / rondas',
    labelEn: 'Access Control & Patrol Operations',
    resumeBulletEn:
      'Reliable perimeter patrol, visitor access verification, incident logging, and de-escalation procedures for resorts and commercial sites.',
  },
  // Serviços & Hospitalidade
  {
    id: 'industrial-kitchen',
    category: 'hospitality',
    labelPt: 'Cozinha industrial / preparo',
    labelEn: 'Commercial Kitchen & Food Prep',
    resumeBulletEn:
      'Experienced in high-volume commercial kitchen prep, food safety sanitation standards, station organization, and timely service delivery.',
  },
  {
    id: 'heavy-cleaning',
    category: 'hospitality',
    labelPt: 'Limpeza pesada / governança',
    labelEn: 'Housekeeping & Deep Cleaning',
    resumeBulletEn:
      'Detail-oriented hospitality housekeeping, commercial deep cleaning, chemical safety handling, and fast room turnover to resort standards.',
  },
  {
    id: 'customer-service',
    category: 'hospitality',
    labelPt: 'Atendimento ao cliente / recepção',
    labelEn: 'Guest Services & Front Desk',
    resumeBulletEn:
      'Welcoming guest-facing service, clear communication, reservation support, and problem solving in busy seasonal hospitality settings.',
  },
  {
    id: 'pool-garden',
    category: 'hospitality',
    labelPt: 'Manutenção de piscinas e jardins',
    labelEn: 'Pool & Grounds Maintenance',
    resumeBulletEn:
      'Practical skills in lawn mowing, landscaping upkeep, irrigation checks, and routine pool cleaning and water balance monitoring.',
  },
];

export const START_WINDOW_OPTIONS: {
  value: StartWindow;
  labelPt: string;
  labelEn: string;
  detail: string;
  highlight?: string;
}[] = [
  {
    value: 'next-30-60',
    labelPt: 'Próximos 30–60 dias',
    labelEn: 'Immediate / 30–60 days',
    detail: 'Vagas já certificadas ou com contratação urgente (especialmente transferências ou H-2A).',
  },
  {
    value: 'q1',
    labelPt: '1º Trimestre (Jan–Mar)',
    labelEn: 'Q1 Winter / Early Spring',
    detail: 'Resorts de inverno, início do manejo florestal e pré-temporada agrícola.',
  },
  {
    value: 'q2',
    labelPt: '2º Trimestre (Abr–Jun)',
    labelEn: 'Q2 Peak Spring / Summer',
    detail: 'Maior volume anual de vistos H-2B (1º de abril) e pico de jardinagem, construção e resorts.',
    highlight: 'Alta temporada EUA',
  },
  {
    value: 'h2',
    labelPt: '2º Semestre (Jul–Dez)',
    labelEn: 'H2 Summer Harvest & Winter Prep',
    detail: 'Colheitas H-2A, segundo teto fiscal H-2B (1º de outubro) e temporada de estações de esqui.',
  },
];

export const DURATION_OPTIONS: {
  value: ContractDuration;
  labelPt: string;
  labelEn: string;
  defaultMonths: number;
  rangeLabel: string;
}[] = [
  {
    value: 'short',
    labelPt: 'Curto prazo (3 a 5 meses)',
    labelEn: 'Short season (3–5 months)',
    defaultMonths: 4,
    rangeLabel: '3–5 meses',
  },
  {
    value: 'medium',
    labelPt: 'Médio prazo (6 a 8 meses)',
    labelEn: 'Standard season (6–8 months)',
    defaultMonths: 7,
    rangeLabel: '6–8 meses',
  },
  {
    value: 'long',
    labelPt: 'Longo prazo (9 a 11 meses)',
    labelEn: 'Extended contract (9–11 months)',
    defaultMonths: 10,
    rangeLabel: '9–11 meses',
  },
];

export const VISA_OPTIONS: {
  value: VisaPreference;
  labelPt: string;
  labelEn: string;
  detail: string;
  recommended?: boolean;
}[] = [
  {
    value: 'all',
    labelPt: 'Ambos (H-2B e H-2A)',
    labelEn: 'All Seasonal Programs (H-2B + H-2A)',
    detail: 'Maximiza suas chances combinando vagas urbanas/resorts/florestais e agrícolas com moradia obrigatória.',
    recommended: true,
  },
  {
    value: 'H-2B',
    labelPt: 'Apenas Não Agrícola (H-2B)',
    labelEn: 'Non-Agricultural (H-2B)',
    detail: 'Paisagismo, manejo florestal, construção, hotelaria, cozinha, salva-vidas e armazéns.',
  },
  {
    value: 'H-2A',
    labelPt: 'Apenas Agrícola (H-2A)',
    labelEn: 'Agricultural (H-2A)',
    detail: 'Fazendas, operadores de máquinas agrícolas, pecuária e colheita — moradia gratuita garantida por lei.',
  },
];

export const REGION_OPTIONS: RegionOption[] = [
  {
    id: 'east-south',
    labelPt: 'Costa Leste / Sul',
    labelEn: 'East Coast & Southeast',
    climateNote: 'Clima mais quente e úmido',
    states: [
      { code: 'FL', name: 'Florida' },
      { code: 'GA', name: 'Georgia' },
      { code: 'NC', name: 'North Carolina' },
      { code: 'SC', name: 'South Carolina' },
    ],
    highlights: 'Resorts costeiros, salva-vidas, jardinagem, construção e agro',
  },
  {
    id: 'northwest-west',
    labelPt: 'Noroeste / Costa Oeste',
    labelEn: 'Pacific Northwest & West Coast',
    climateNote: 'Ameno/chuvoso no norte, seco no verão',
    states: [
      { code: 'OR', name: 'Oregon' },
      { code: 'WA', name: 'Washington' },
      { code: 'CA', name: 'California' },
      { code: 'ID', name: 'Idaho' },
    ],
    highlights: 'Forte em manejo florestal (Forestry), pomares e máquinas agrícolas',
  },
  {
    id: 'midwest-mountains',
    labelPt: 'Meio-Oeste / Montanhas',
    labelEn: 'Mountain West & Heartland',
    climateNote: 'Estações bem definidas (verão seco / neve no inverno)',
    states: [
      { code: 'CO', name: 'Colorado' },
      { code: 'MT', name: 'Montana' },
      { code: 'TX', name: 'Texas' },
      { code: 'UT', name: 'Utah' },
    ],
    highlights: 'Resorts de montanha, ranchos, pecuária e construção civil',
  },
  {
    id: 'any',
    labelPt: 'Sem preferência de região',
    labelEn: 'All U.S. Regions (Nationwide)',
    climateNote: 'Maior volume de oportunidades',
    states: [],
    highlights: 'Prioriza os estados com maior volume real de ordens H-2A e H-2B para o seu nicho',
  },
];
