import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchFilters, SearchFiltersProps, EventSearchParams } from './SearchFilters';

/**
 * Tests for SearchFilters component
 * **Validates: Requirements 15.1, 15.2, 15.4**
 * 
 * Requirements covered:
 * - 15.1: Search input for filtering events by name
 * - 15.2: Filter controls for category, venue, date range, price range
 * - 15.4: Way to clear all filters
 */

const defaultFilters: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: undefined,
  maxPrice: undefined,
};

const mockCategories = ['concert', 'conference', 'sports', 'theatre'];
const mockVenues = ['Madison Square Garden', 'Staples Center', 'O2 Arena'];

function renderSearchFilters(
  props: Partial<SearchFiltersProps> = {}
): {
  onChange: ReturnType<typeof vi.fn>;
  rerender: (props: Partial<SearchFiltersProps>) => void;
} {
  const onChange = vi.fn();
  const defaultProps: SearchFiltersProps = {
    filters: defaultFilters,
    onChange,
    categories: mockCategories,
    venues: mockVenues,
    ...props,
  };

  const { rerender } = render(<SearchFilters {...defaultProps} />);

  return {
    onChange,
    rerender: (newProps: Partial<SearchFiltersProps>) => {
      rerender(<SearchFilters {...defaultProps} {...newProps} />);
    },
  };
}

describe('SearchFilters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Render tests', () => {
    /**
     * **Validates: Requirement 15.1**
     * THE System SHALL provide a search input for filtering events by name.
     */
    it('should render search input', () => {
      renderSearchFilters();

      const searchInput = screen.getByRole('textbox', { name: /search events/i });
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveAttribute('type', 'text');
    });

    /**
     * **Validates: Requirement 15.2**
     * THE System SHALL provide filter controls for category.
     */
    it('should render category filter dropdown', () => {
      renderSearchFilters();

      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      expect(categorySelect).toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 15.2**
     * THE System SHALL provide filter controls for venue.
     */
    it('should render venue filter input', () => {
      renderSearchFilters();

      const venueInput = screen.getByRole('textbox', { name: /venue/i });
      expect(venueInput).toBeInTheDocument();
    });

    /**
     * **Validates: Requirement 15.2**
     * THE System SHALL provide filter controls for date range.
     */
    it('should render date range inputs (start/end)', () => {
      renderSearchFilters();

      const startDateInput = screen.getByLabelText(/from date/i);
      const endDateInput = screen.getByLabelText(/to date/i);

      expect(startDateInput).toBeInTheDocument();
      expect(startDateInput).toHaveAttribute('type', 'date');
      expect(endDateInput).toBeInTheDocument();
      expect(endDateInput).toHaveAttribute('type', 'date');
    });

    /**
     * **Validates: Requirement 15.2**
     * THE System SHALL provide filter controls for price range.
     */
    it('should render price range inputs (min/max)', () => {
      renderSearchFilters();

      const minPriceInput = screen.getByRole('spinbutton', { name: /min price/i });
      const maxPriceInput = screen.getByRole('spinbutton', { name: /max price/i });

      expect(minPriceInput).toBeInTheDocument();
      expect(minPriceInput).toHaveAttribute('type', 'number');
      expect(maxPriceInput).toBeInTheDocument();
      expect(maxPriceInput).toHaveAttribute('type', 'number');
    });

    /**
     * **Validates: Requirement 15.4**
     * THE System SHALL provide a way to clear all filters.
     */
    it('should render clear filters button', () => {
      renderSearchFilters();

      const clearButton = screen.getByRole('button', { name: /clear/i });
      expect(clearButton).toBeInTheDocument();
    });

    it('should render all category options in dropdown', () => {
      renderSearchFilters();

      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      
      // Open the dropdown and check options
      mockCategories.forEach((category) => {
        expect(categorySelect).toContainHTML(category);
      });
    });

    it('should display current filter values', () => {
      const filters: EventSearchParams = {
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'concert',
        startDate: '2024-06-01',
        endDate: '2024-06-30',
        minPrice: 50,
        maxPrice: 200,
      };

      renderSearchFilters({ filters });

      expect(screen.getByRole('textbox', { name: /search events/i })).toHaveValue('Rock Concert');
      expect(screen.getByRole('textbox', { name: /venue/i })).toHaveValue('Madison Square Garden');
      expect(screen.getByRole('combobox', { name: /category/i })).toHaveValue('concert');
      expect(screen.getByLabelText(/from date/i)).toHaveValue('2024-06-01');
      expect(screen.getByLabelText(/to date/i)).toHaveValue('2024-06-30');
      expect(screen.getByRole('spinbutton', { name: /min price/i })).toHaveValue(50);
      expect(screen.getByRole('spinbutton', { name: /max price/i })).toHaveValue(200);
    });
  });

  describe('Filter change tests', () => {
    /**
     * **Validates: Requirement 15.1**
     * Search input changes should trigger onChange with updated name filter.
     */
    it('should call onChange when search input changes', async () => {
      const user = userEvent.setup();
      const { onChange } = renderSearchFilters();

      const searchInput = screen.getByRole('textbox', { name: /search events/i });
      await user.type(searchInput, 'Concert');

      expect(onChange).toHaveBeenCalled();
      // The last call should include the name filter
      const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
      expect(lastCall.name).toBe('Concert');
    });

    /**
     * **Validates: Requirement 15.2**
     * Category selection should trigger onChange with updated category filter.
     */
    it('should call onChange when category is selected', async () => {
      const user = userEvent.setup();
      const { onChange } = renderSearchFilters();

      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      await user.selectOptions(categorySelect, 'sports');

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'sports' })
      );
    });

    /**
     * **Validates: Requirement 15.2**
     * Venue input should trigger onChange with updated venue filter.
     */
    it('should call onChange when venue is entered', async () => {
      const user = userEvent.setup();
      const { onChange } = renderSearchFilters();

      const venueInput = screen.getByRole('textbox', { name: /venue/i });
      await user.type(venueInput, 'Madison');

      expect(onChange).toHaveBeenCalled();
      const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
      expect(lastCall.venue).toBe('Madison');
    });

    /**
     * **Validates: Requirement 15.2**
     * Date range inputs should trigger onChange with updated date filters.
     */
    it('should call onChange when date range is set', async () => {
      const user = userEvent.setup();
      const { onChange } = renderSearchFilters();

      const startDateInput = screen.getByLabelText(/from date/i);
      const endDateInput = screen.getByLabelText(/to date/i);

      await user.clear(startDateInput);
      await user.type(startDateInput, '2024-06-01');

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ startDate: '2024-06-01' })
      );

      await user.clear(endDateInput);
      await user.type(endDateInput, '2024-06-30');

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ endDate: '2024-06-30' })
      );
    });

    /**
     * **Validates: Requirement 15.2**
     * Price range inputs should trigger onChange with updated price filters.
     */
    it('should call onChange when price range is set', async () => {
      const user = userEvent.setup();
      const { onChange } = renderSearchFilters();

      const minPriceInput = screen.getByRole('spinbutton', { name: /min price/i });
      const maxPriceInput = screen.getByRole('spinbutton', { name: /max price/i });

      await user.clear(minPriceInput);
      await user.type(minPriceInput, '50');

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ minPrice: 50 })
      );

      await user.clear(maxPriceInput);
      await user.type(maxPriceInput, '200');

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ maxPrice: 200 })
      );
    });

    it('should preserve other filter values when one filter changes', async () => {
      const user = userEvent.setup();
      const filters: EventSearchParams = {
        name: 'Existing Search',
        venue: 'Existing Venue',
        category: 'concert',
        startDate: '2024-06-01',
        endDate: '2024-06-30',
        minPrice: 50,
        maxPrice: 200,
      };

      const { onChange } = renderSearchFilters({ filters });

      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      await user.selectOptions(categorySelect, 'sports');

      // Should preserve existing values and only change category
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Existing Search',
          venue: 'Existing Venue',
          category: 'sports',
          startDate: '2024-06-01',
          endDate: '2024-06-30',
          minPrice: 50,
          maxPrice: 200,
        })
      );
    });
  });

  describe('Clear filters tests', () => {
    /**
     * **Validates: Requirement 15.4**
     * Clear button should reset all filters to empty/default values.
     */
    it('should reset all filters when clear button clicked', async () => {
      const user = userEvent.setup();
      const filters: EventSearchParams = {
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'concert',
        startDate: '2024-06-01',
        endDate: '2024-06-30',
        minPrice: 50,
        maxPrice: 200,
      };

      const { onChange } = renderSearchFilters({ filters });

      const clearButton = screen.getByRole('button', { name: /clear/i });
      await user.click(clearButton);

      expect(onChange).toHaveBeenCalled();
    });

    /**
     * **Validates: Requirement 15.4**
     * Clear button should call onChange with empty filter values.
     */
    it('should call onChange with empty filters when clear button clicked', async () => {
      const user = userEvent.setup();
      const filters: EventSearchParams = {
        name: 'Rock Concert',
        venue: 'Madison Square Garden',
        category: 'concert',
        startDate: '2024-06-01',
        endDate: '2024-06-30',
        minPrice: 50,
        maxPrice: 200,
      };

      const { onChange } = renderSearchFilters({ filters });

      const clearButton = screen.getByRole('button', { name: /clear/i });
      await user.click(clearButton);

      expect(onChange).toHaveBeenCalledWith({
        name: '',
        venue: '',
        category: '',
        startDate: '',
        endDate: '',
        minPrice: undefined,
        maxPrice: undefined,
      });
    });
  });

  describe('Accessibility tests', () => {
    /**
     * All inputs should have proper labels for accessibility.
     */
    it('should have proper labels for all inputs', () => {
      renderSearchFilters();

      // Check all inputs have associated labels
      expect(screen.getByLabelText(/search events/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/venue/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/from date/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/to date/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/min price/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/max price/i)).toBeInTheDocument();
    });

    /**
     * Inputs should have descriptive placeholder text to guide users.
     */
    it('should have proper placeholder text', () => {
      renderSearchFilters();

      const searchInput = screen.getByRole('textbox', { name: /search events/i });
      const venueInput = screen.getByRole('textbox', { name: /venue/i });

      expect(searchInput).toHaveAttribute('placeholder');
      expect(venueInput).toHaveAttribute('placeholder');
    });

    it('should have accessible names for all form controls', () => {
      renderSearchFilters();

      // All form controls should be accessible by their role and name
      expect(screen.getByRole('textbox', { name: /search events/i })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: /venue/i })).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: /category/i })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: /min price/i })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: /max price/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /clear/i })).toBeInTheDocument();
    });
  });

  describe('Edge cases', () => {
    it('should handle empty categories array', () => {
      renderSearchFilters({ categories: [] });

      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      expect(categorySelect).toBeInTheDocument();
    });

    it('should handle undefined categories', () => {
      renderSearchFilters({ categories: undefined });

      const categorySelect = screen.getByRole('combobox', { name: /category/i });
      expect(categorySelect).toBeInTheDocument();
    });

    it('should handle undefined venues', () => {
      renderSearchFilters({ venues: undefined });

      const venueInput = screen.getByRole('textbox', { name: /venue/i });
      expect(venueInput).toBeInTheDocument();
    });

    it('should handle price input with decimal values', async () => {
      const user = userEvent.setup();
      const { onChange } = renderSearchFilters();

      const minPriceInput = screen.getByRole('spinbutton', { name: /min price/i });
      await user.clear(minPriceInput);
      await user.type(minPriceInput, '49.99');

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ minPrice: 49.99 })
      );
    });

    it('should handle clearing individual number inputs', async () => {
      const user = userEvent.setup();
      const filters: EventSearchParams = {
        ...defaultFilters,
        minPrice: 50,
      };

      const { onChange } = renderSearchFilters({ filters });

      const minPriceInput = screen.getByRole('spinbutton', { name: /min price/i });
      await user.clear(minPriceInput);

      // Trigger change event after clearing
      fireEvent.change(minPriceInput, { target: { value: '' } });

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ minPrice: undefined })
      );
    });
  });
});
