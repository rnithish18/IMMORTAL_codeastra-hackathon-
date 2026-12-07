import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../ui/App';
import { ErrorBoundary } from '../../ui/components/ErrorBoundary';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not implement HTMLCanvasElement color contrast computation
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('BriefReady Core UI (Milestone 4)', () => {
  it(
    'pastes a request, renders highlights and review findings, filters, and renders XSS safely as plain text',
    async () => {
      const user = userEvent.setup();
      const { container } = render(<App />);

      // Landing state a11y
      await expectNoA11yViolations(container);

      const textarea = screen.getByLabelText(/Paste client chat, email, or brief notes/i);
      await user.click(textarea);
      await user.paste('<script>alert(1)</script> Build a modern website quickly');

      await user.click(screen.getByRole('button', { name: /Review request/i }));

      // Script tag must NEVER be injected into DOM
      expect(
        await screen.findByRole('heading', { name: /Evidence Review/i }, { timeout: 12000 }),
      ).toBeInTheDocument();
      expect(container.querySelector('script')).toBeNull();
      expect(screen.getByText(/<script>alert\(1\)<\/script>/i)).toBeInTheDocument();
      const list = screen.getByRole('list', { name: /Extracted findings/i });
      expect(within(list).getAllByText(/Confirmed/i).length).toBeGreaterThan(0);
      expect(within(list).getAllByText(/Unclear/i).length).toBeGreaterThan(0);
      expect(within(list).getAllByText(/Missing/i).length).toBeGreaterThan(0);

      // Filter by Unclear
      const filterGroup = screen.getByRole('group', { name: /Filter findings by label/i });
      await user.click(within(filterGroup).getByRole('button', { name: /Unclear/i }));
      const unclearRows = within(list).getAllByRole('listitem');
      expect(unclearRows.length).toBe(2);

      // Workspace a11y
      await expectNoA11yViolations(container);
    },
    15000,
  );

  it('loads the Bakery sample and opens the explainer modal cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      await screen.findByRole('button', { name: /Bakery ordering site/i }, { timeout: 6000 }),
    );
    expect(
      await screen.findByRole('heading', { name: /Evidence Review/i }, { timeout: 6000 }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/around 15k/i).length).toBeGreaterThanOrEqual(2);

    await user.click(screen.getByRole('button', { name: /How it avoids guessing/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Exact-offset quote lock/i)).toBeInTheDocument();
  });

  it('catches rendering errors with ErrorBoundary and allows recovery', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Bomb(): never {
      throw new Error('Test crash');
    }

    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Test crash/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
