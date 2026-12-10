import React from 'react';
import { Check } from 'lucide-react';
import { WIZARD_STEPS } from '../data/funnelOptions';

interface StepProgressBarProps {
  currentStep: number;
  completedSteps: number[];
  onSelectStep: (step: number) => void;
}

export const StepProgressBar: React.FC<StepProgressBarProps> = ({
  currentStep,
  completedSteps,
  onSelectStep,
}) => {
  const progressPercent = Math.round((currentStep / WIZARD_STEPS.length) * 100);

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between gap-4 mb-3">
          <p className="text-xs font-semibold text-slate-600">
            Passo <span className="font-mono tabular-nums text-slate-900">{currentStep}</span> de{' '}
            <span className="font-mono tabular-nums text-slate-900">{WIZARD_STEPS.length}</span>
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-900">
              {WIZARD_STEPS.find((s) => s.id === currentStep)?.fullTitle}
            </span>
          </p>
          <span className="text-xs font-mono tabular-nums font-semibold text-blue-700 shrink-0">
            {progressPercent}%
          </span>
        </div>

        {/* Visual bar */}
        <div
          className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mb-3"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso do funil"
        >
          <div
            className="h-full bg-blue-700 rounded-full transition-all duration-200 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Clickable step switcher */}
        <ol className="grid grid-cols-5 gap-2">
          {WIZARD_STEPS.map((step) => {
            const isActive = step.id === currentStep;
            const isPast = step.id < currentStep;
            const isCompleted = completedSteps.includes(step.id);

            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => onSelectStep(step.id)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-700 ${
                    isActive
                      ? 'bg-slate-900 text-white font-semibold'
                      : isPast || isCompleted
                        ? 'bg-slate-100 text-slate-800 hover:bg-slate-200/80 font-medium'
                        : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {isCompleted && !isActive ? <Check className="w-3 h-3" /> : step.id}
                  </span>
                  <span className="truncate hidden sm:inline">{step.shortTitle}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};
