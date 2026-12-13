import { ReactElement, ReactNode } from 'react';
import { render, RenderOptions, RenderResult } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';

/**
 * Custom render function that wraps components with necessary providers
 * Use this instead of @testing-library/react's render for components
 * that require routing context
 */

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  initialEntries?: string[];
  useMemoryRouter?: boolean;
}

/**
 * Wrapper component that provides all necessary context providers
 */
function AllProviders({ children }: { children: ReactNode }) {
  return <BrowserRouter>{children}</BrowserRouter>;
}

/**
 * Memory router wrapper for testing with specific routes
 */
function MemoryRouterWrapper({
  children,
  initialEntries = ['/'],
}: {
  children: ReactNode;
  initialEntries?: string[];
}) {
  return (
    <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
  );
}

/**
 * Custom render function that wraps components with necessary providers
 */
function customRender(
  ui: ReactElement,
  options?: CustomRenderOptions
): RenderResult {
  const { initialEntries, useMemoryRouter = false, ...renderOptions } = options || {};

  if (useMemoryRouter || initialEntries) {
    return render(ui, {
      wrapper: ({ children }) => (
        <MemoryRouterWrapper initialEntries={initialEntries}>
          {children}
        </MemoryRouterWrapper>
      ),
      ...renderOptions,
    });
  }

  return render(ui, { wrapper: AllProviders, ...renderOptions });
}

/**
 * Render without any providers - for isolated unit tests
 */
function renderWithoutProviders(
  ui: ReactElement,
  options?: RenderOptions
): RenderResult {
  return render(ui, options);
}

// Re-export everything from @testing-library/react
export * from '@testing-library/react';
export { userEvent } from '@testing-library/user-event';

// Export custom render as the default render
export { customRender as render, renderWithoutProviders };
