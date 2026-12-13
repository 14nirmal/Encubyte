import { RotateCcw, Search } from 'lucide-react';
import { EventSearchFilters } from '../types';

interface EventFiltersBarProps {
  filters: EventSearchFilters;
  onChange: (next: EventSearchFilters) => void;
  onSearch: () => void;
  onReset: () => void;
}

const CATEGORIES = ['', 'concert', 'conference', 'sports', 'theatre'];

export function EventFiltersBar({
  filters,
  onChange,
  onSearch,
  onReset,
}: EventFiltersBarProps) {
  function setField<K extends keyof EventSearchFilters>(key: K, value: string) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="block text-xs font-medium text-slate-600">
            Event Name
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name}
            onChange={(e) => setField('name', e.target.value)}
            placeholder="Search by name..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-600">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={(e) => setField('venue', e.target.value)}
            placeholder="City or venue..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => setField('category', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize focus:border-indigo-500 focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat || 'all'} value={cat}>
                {cat ? cat : 'All Categories'}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-600">
              Min Price
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              value={filters.minPrice}
              onChange={(e) => setField('minPrice', e.target.value)}
              placeholder="0"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-600">
              Max Price
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              value={filters.maxPrice}
              onChange={(e) => setField('maxPrice', e.target.value)}
              placeholder="5000"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-600">
              From Date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate}
              onChange={(e) => setField('startDate', e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-600">
              To Date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate}
              onChange={(e) => setField('endDate', e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Search className="h-4 w-4" />
            Search Events
          </button>
        </div>
      </div>
    </form>
  );
}
