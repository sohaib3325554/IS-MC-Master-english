import { BacUnit, UnitId } from '../types';

interface UnitSelectorStripProps {
  units: BacUnit[];
  activeUnitId: UnitId;
  onSelectUnit: (id: UnitId) => void;
}

const UNIT_SWATCH: Record<UnitId, string> = {
  ethics: 'bg-teal-600 dark:bg-teal-400',
  civilizations: 'bg-amber-600 dark:bg-amber-400',
  education: 'bg-blue-700 dark:bg-blue-400',
  astronomy: 'bg-indigo-600 dark:bg-indigo-400',
  advertising: 'bg-rose-700 dark:bg-rose-400',
  feelings: 'bg-purple-700 dark:bg-purple-400',
};

export function UnitSelectorStrip({
  units,
  activeUnitId,
  onSelectUnit,
}: UnitSelectorStripProps) {
  return (
    <section
      id="unit-tabs"
      aria-label="Curriculum Units"
      className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 transition-colors"
    >
      <div className="mx-auto max-w-6xl xl:max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex lg:grid lg:grid-cols-4 items-center gap-2 overflow-x-auto no-scrollbar py-2.5 sm:py-3">
          {units.map((unit) => {
            const active = unit.id === activeUnitId;
            return (
              <button
                key={unit.id}
                type="button"
                onClick={() => onSelectUnit(unit.id)}
                aria-pressed={active}
                className={`group flex min-h-[40px] items-center gap-2.5 rounded-lg px-3.5 py-2 text-left text-xs font-semibold transition-all whitespace-nowrap lg:whitespace-normal shrink-0 lg:shrink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--unit-accent)] ${
                  active
                    ? 'bg-[var(--unit-accent)] text-[var(--unit-accent-contrast)] shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-sm shrink-0 ${
                    active ? 'bg-current opacity-85' : UNIT_SWATCH[unit.id]
                  }`}
                />
                <span className="font-mono text-[11px] tabular-nums opacity-75 shrink-0">
                  0{unit.order}
                </span>
                <span className="lg:truncate">{unit.title}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
