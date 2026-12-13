export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function hasEventStarted(iso: string): boolean {
  return new Date(iso).getTime() <= Date.now();
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-purple-100 text-purple-800 border-purple-200',
  conference: 'bg-sky-100 text-sky-800 border-sky-200',
  sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  theatre: 'bg-amber-100 text-amber-800 border-amber-200',
};

export function categoryBadgeClass(category: string): string {
  return (
    CATEGORY_STYLES[category.toLowerCase()] ??
    'bg-slate-100 text-slate-700 border-slate-200'
  );
}
