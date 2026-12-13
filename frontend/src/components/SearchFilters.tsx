import React, { useState, useEffect, useCallback } from 'react';

/**
 * Search parameters for filtering events
 * Used by both the SearchFilters component and event API
 */
export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Props for the SearchFilters component
 */
export interface SearchFiltersProps {
  /** Current filter values */
  filters: EventSearchParams;
  /** Callback when any filter value changes */
  onChange: (filters: EventSearchParams) => void;
  /** Available event categories for dropdown */
  categories?: string[];
  /** Available venues for autocomplete (optional) */
  venues?: string[];
}

/**
 * Check if any filters are active
 */
const hasActiveFilters = (filters: EventSearchParams): boolean => {
  return Object.entries(filters).some(([_, value]) => {
    if (value === undefined || value === null) return false;
    if (typeof value === 'string') return value.trim() !== '';
    if (typeof value === 'number') return true;
    return Boolean(value);
  });
};

/**
 * SearchFilters component
 * Provides search and filter controls for the event dashboard
 * 
 * **Validates: Requirements 15.1, 15.2, 15.4, 14.4**
 * - 15.1: Search input for filtering by name
 * - 15.2: Filter controls for category, venue, date range, price range
 * - 15.4: Way to clear all filters
 * - 14.4: Responsive design for mobile, tablet, desktop
 */
export function SearchFilters({
  filters,
  onChange,
  categories = [],
}: SearchFiltersProps): React.ReactElement {
  // Internal state to track form values
  const [localFilters, setLocalFilters] = useState<EventSearchParams>(filters);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Sync local state with props when props change
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  /**
   * Handle changes to any filter field
   * Updates local state and calls onChange with the new filters
   */
  const handleChange = useCallback((field: keyof EventSearchParams, value: string | number | undefined) => {
    const newFilters = {
      ...localFilters,
      [field]: value,
    };
    setLocalFilters(newFilters);
    onChange(newFilters);
  }, [localFilters, onChange]);

  /**
   * Handle clearing all filters
   * **Validates: Requirement 15.4**
   */
  const handleClear = useCallback(() => {
    const clearedFilters: EventSearchParams = {
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: undefined,
      maxPrice: undefined,
    };
    setLocalFilters(clearedFilters);
    onChange(clearedFilters);
  }, [onChange]);

  /**
   * Handle numeric input changes
   * Converts string to number or undefined for empty values
   */
  const handlePriceChange = useCallback((field: 'minPrice' | 'maxPrice', value: string) => {
    const numericValue = value === '' ? undefined : parseFloat(value);
    handleChange(field, numericValue);
  }, [handleChange]);

  /**
   * Toggle advanced filters visibility on mobile
   */
  const toggleAdvanced = useCallback(() => {
    setShowAdvanced((prev) => !prev);
  }, []);

  const filtersActive = hasActiveFilters(localFilters);

  // Common input classes with touch-friendly sizing
  const inputClasses = "mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-base sm:text-sm py-2.5 sm:py-2 min-h-[44px] sm:min-h-0";
  const labelClasses = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <div className="bg-white p-4 sm:p-5 rounded-lg shadow">
      {/* Primary Search Row - Always visible */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        {/* Search input - Requirement 15.1 */}
        <div className="flex-1">
          <label htmlFor="search" className={labelClasses}>
            Search Events
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg 
                className="h-5 w-5 text-gray-400" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
                />
              </svg>
            </div>
            <input
              type="text"
              id="search"
              placeholder="Search by event name..."
              className={`${inputClasses} pl-10`}
              value={localFilters.name || ''}
              onChange={(e) => handleChange('name', e.target.value)}
            />
          </div>
        </div>

        {/* Category filter - Always visible */}
        <div className="sm:w-48">
          <label htmlFor="category" className={labelClasses}>
            Category
          </label>
          <select
            id="category"
            className={`${inputClasses} capitalize`}
            value={localFilters.category || ''}
            onChange={(e) => handleChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat} className="capitalize">
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
        </div>

        {/* Mobile: Toggle Advanced Filters Button */}
        <div className="sm:hidden flex items-end">
          <button
            type="button"
            onClick={toggleAdvanced}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 font-medium min-h-[44px]"
            aria-expanded={showAdvanced}
            aria-controls="advanced-filters"
          >
            <svg 
              className="w-5 h-5" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" 
              />
            </svg>
            {showAdvanced ? 'Hide Filters' : 'More Filters'}
            {filtersActive && !showAdvanced && (
              <span className="bg-primary-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                Active
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Advanced Filters - Expandable on mobile, always visible on larger screens */}
      <div 
        id="advanced-filters"
        className={`mt-4 pt-4 border-t border-gray-200 ${showAdvanced ? 'block' : 'hidden'} sm:block`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Venue filter - Requirement 15.2 */}
          <div>
            <label htmlFor="venue" className={labelClasses}>
              Venue
            </label>
            <input
              type="text"
              id="venue"
              placeholder="Filter by venue..."
              className={inputClasses}
              value={localFilters.venue || ''}
              onChange={(e) => handleChange('venue', e.target.value)}
            />
          </div>

          {/* Start Date filter - Requirement 15.2 */}
          <div>
            <label htmlFor="startDate" className={labelClasses}>
              From Date
            </label>
            <input
              type="date"
              id="startDate"
              className={inputClasses}
              value={localFilters.startDate || ''}
              onChange={(e) => handleChange('startDate', e.target.value)}
            />
          </div>

          {/* End Date filter - Requirement 15.2 */}
          <div>
            <label htmlFor="endDate" className={labelClasses}>
              To Date
            </label>
            <input
              type="date"
              id="endDate"
              className={inputClasses}
              value={localFilters.endDate || ''}
              onChange={(e) => handleChange('endDate', e.target.value)}
            />
          </div>

          {/* Min Price filter - Requirement 15.2 */}
          <div>
            <label htmlFor="minPrice" className={labelClasses}>
              Min Price ($)
            </label>
            <input
              type="number"
              id="minPrice"
              placeholder="0"
              min="0"
              step="0.01"
              className={inputClasses}
              value={localFilters.minPrice ?? ''}
              onChange={(e) => handlePriceChange('minPrice', e.target.value)}
            />
          </div>

          {/* Max Price filter - Requirement 15.2 */}
          <div>
            <label htmlFor="maxPrice" className={labelClasses}>
              Max Price ($)
            </label>
            <input
              type="number"
              id="maxPrice"
              placeholder="No limit"
              min="0"
              step="0.01"
              className={inputClasses}
              value={localFilters.maxPrice ?? ''}
              onChange={(e) => handlePriceChange('maxPrice', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Clear Filters button - Requirement 15.4 */}
      <div className={`flex justify-end mt-4 ${showAdvanced || filtersActive ? 'block' : 'hidden sm:flex'}`}>
        <button
          type="button"
          onClick={handleClear}
          disabled={!filtersActive}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors min-h-[44px] sm:min-h-0 ${
            filtersActive
              ? 'text-primary-600 hover:text-primary-800 hover:bg-primary-50'
              : 'text-gray-400 cursor-not-allowed'
          }`}
        >
          <svg 
            className="w-4 h-4" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M6 18L18 6M6 6l12 12" 
            />
          </svg>
          Clear Filters
        </button>
      </div>
    </div>
  );
}
