import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../ui/App';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('Milestone 5B differentiators UI', () => {
  it(
    'renders Readiness radar, Requirement cards with one-click suggested questions, Tone switch, and Confirmation Sheet',
    async () => {
      const user = userEvent.setup();
      const { container } = render(<App />);

      await user.click(
        await screen.findByRole('button', { name: /Bakery ordering site/i }, { timeout: 6000 }),
      );

      // Readiness radar appears in Review tab without any "risk" verdict
      const readinessSection = await screen.findByRole(
        'region',
        { name: /Readiness by area/i },
        { timeout: 15000 },
      );
      expect(readinessSection).toBeInTheDocument();
      expect(readinessSection.textContent?.toLowerCase()).not.toContain('risk');

      await user.click(within(readinessSection).getByRole('button', { name: /How this is calculated/i }));
      expect(within(readinessSection).getByText(/half credit/i)).toBeInTheDocument();

      // Requirements tab: REQ-01..03, approval toggle, common decisions disclaimer, add to questions
      await user.click(screen.getByRole('tab', { name: /Requirements/i }));
      expect(screen.getByText('REQ-01')).toBeInTheDocument();
      expect(
        screen.getByText(/Common decisions for this kind of feature\. Not stated by the client\./i),
      ).toBeInTheDocument();

      const approveBtn = screen.getAllByRole('button', { name: /^Approved$/i })[0]!;
      await user.click(approveBtn);
      expect(approveBtn).toHaveAttribute('aria-pressed', 'true');

      const addDecisionBtn = screen.getAllByRole('button', { name: /Add to questions/i })[0]!;
      await user.click(addDecisionBtn);
      expect(screen.getByRole('button', { name: /Added to Questions/i })).toBeDisabled();
      await expectNoA11yViolations(container);

      // Questions tab: Suggested badge + Tone switch (WhatsApp / Email / Formal)
      await user.click(screen.getByRole('tab', { name: /Questions/i }));
      const qList = screen.getByRole('list', { name: /Client question cards/i });
      expect(within(qList).getByText(/^Suggested$/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /^Formal$/i }));
      expect(screen.getByText(/Project Scope & Requirements Clarification Request/i)).toBeInTheDocument();

      // Confirmation Sheet tab: Confirmed quotes only + disclaimer
      await user.click(screen.getByRole('tab', { name: /Confirm Sheet/i }));
      const sheet = screen.getByRole('article', { name: /Project confirmation sheet/i });
      expect(within(sheet).getByText(/Project confirmation/i)).toBeInTheDocument();
      expect(within(sheet).getByText(/This is a draft for confirmation\./i)).toBeInTheDocument();
      await expectNoA11yViolations(container);
    },
    20000,
  );
});
