import React from 'react';

interface HeaderProps {
  viewMode: 'wizard' | 'results';
  currentStep: number;
  onGoToStep: (step: number) => void;
  onShowResults: () => void;
  onPrintPlan: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  viewMode,
  currentStep,
  onGoToStep,
  onShowResults,
  onPrintPlan,
}) => {
  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => onGoToStep(1)}
          aria-label="Rota H-2 — voltar ao início"
          className="group flex items-center gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-sm font-black tracking-tight text-white shadow-sm transition-transform group-hover:-translate-y-0.5">
            H2
          </span>
          <span className="flex flex-col">
            <span className="text-base font-extrabold tracking-tight text-slate-950">Rota H-2</span>
            <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Trabalho sazonal nos EUA</span>
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        {viewMode === 'wizard' ? (
          <nav
            aria-label="Etapas do funil"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {[
              { id: 1, label: 'Perfil' },
              { id: 2, label: 'Habilidades' },
              { id: 3, label: 'Prazo e Visto' },
              { id: 4, label: 'Regiões' },
              { id: 5, label: 'Benefícios' },
            ].map((item) => {
              const isActive = currentStep === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onGoToStep(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-slate-900 border-blue-700 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav
            aria-label="Seções do diagnóstico"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => scrollToSection('secao-nichos')}
              className="py-1 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Nichos
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('secao-simulador')}
              className="py-1 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Simulador
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('secao-sazonalidade')}
              className="py-1 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Calendário
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('secao-kit')}
              className="py-1 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kit Inglês
            </button>
          </nav>
        )}

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {viewMode === 'wizard' ? (
            <button
              type="button"
              onClick={onShowResults}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Ver Diagnóstico
            </button>
          ) : (
            <button
              type="button"
              onClick={onPrintPlan}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Exportar PDF
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
