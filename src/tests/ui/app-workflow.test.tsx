import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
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

describe('BriefReady Milestone 5 editable workflow & interactions', () => {
  it('hides validation error on initial mount, shows on empty submit, and clears on typing', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.queryByText(/Paste a client message or pick a sample request first\./i),
    ).not.toBeInTheDocument();

    const reviewBtn = screen.getByRole('button', { name: /Review request/i });
    expect(reviewBtn).toBeEnabled();
    await user.click(reviewBtn);

    expect(
      screen.getByText(/Paste a client message or pick a sample request first\./i),
    ).toBeInTheDocument();

    const input = screen.getByLabelText(/Paste client chat, email, or brief notes/i);
    await user.type(input, 'Build');
    expect(
      screen.queryByText(/Paste a client message or pick a sample request first\./i),
    ).not.toBeInTheDocument();
  });

  it(
    'runs paste -> review -> edit brief/checklist/questions -> preserves edits across tabs -> copy & discard guard',
    async () => {
      const user = userEvent.setup();
      // Mock clipboard to test CopyButton
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true,
      });

      const { container } = render(<App />);

      const input = screen.getByLabelText(/Paste client chat, email, or brief notes/i);
      await user.click(input);
      await user.paste('Build a modern website quickly');
      await user.click(screen.getByRole('button', { name: /Review request/i }));

      // Clarity meter shows exact counts label
      expect(await screen.findByText(/points settled/i, {}, { timeout: 12000 })).toBeInTheDocument();

      // Switch to Brief tab & solidify a Gap marker
      await user.click(screen.getByRole('tab', { name: /Brief/i }));
      const datesField = screen.getByRole('textbox', { name: /^Confirmed Dates & Deadlines$/i });
      expect(datesField).toHaveValue('To be confirmed');

      await user.clear(datesField);
      await user.type(datesField, '22 Dec confirmed on call');
      expect(screen.getByText(/Filled by you \(verify with client\)/i)).toBeInTheDocument();
      await expectNoA11yViolations(container);

      // Switch to Checklist tab: add, tick, and remove an item
      await user.click(screen.getByRole('tab', { name: /Checklist/i }));
      const addInput = screen.getByLabelText(/Add checklist item/i);
      await user.type(addInput, 'Responsive footer links');
      await user.click(screen.getByRole('button', { name: /^Add$/i }));
      expect(screen.getByDisplayValue('Responsive footer links')).toBeInTheDocument();

      const tickBox = screen.getByLabelText(/Mark "Responsive footer links" complete/i);
      await user.click(tickBox);
      expect(tickBox).toBeChecked();
      await expectNoA11yViolations(container);

      // Switch to Questions tab: mark as asked and verify preview updates
      await user.click(screen.getByRole('tab', { name: /Questions/i }));
      const markBtns = screen.getAllByRole('button', { name: /Mark as asked/i });
      expect(markBtns.length).toBeGreaterThan(0);
      await user.click(markBtns[0]!);
      expect(screen.getByText(/1 marked as asked/i)).toBeInTheDocument();
      await expectNoA11yViolations(container);

      // Switch back to Brief and verify edit persisted across tabs
      await user.click(screen.getByRole('tab', { name: /Brief/i }));
      expect(screen.getByRole('textbox', { name: /^Confirmed Dates & Deadlines$/i })).toHaveValue(
        '22 Dec confirmed on call',
      );

      // Copy brief button works
      await user.click(screen.getByRole('button', { name: /Copy brief as full markdown/i }));
      expect(writeText).toHaveBeenCalled();
      expect(writeText.mock.calls[0]?.[0]).toContain('22 Dec confirmed on call');

      // Clear warns before discarding manual edits
      await user.click(screen.getByRole('button', { name: /^Clear$/i }));
      const dialog = screen.getByRole('alertdialog');
      expect(within(dialog).getByText(/Clear workspace and discard edits\?/i)).toBeInTheDocument();
      await user.click(within(dialog).getByRole('button', { name: /Keep editing/i }));
      expect(screen.getByRole('textbox', { name: /^Confirmed Dates & Deadlines$/i })).toHaveValue(
        '22 Dec confirmed on call',
      );
    },
    20000,
  );
});
