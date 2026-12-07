import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../ui/App';
import { FEEDBACK_FORM_URL } from '../../ui/components/Footer';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('Priority B & C UI: Why this, Teach the desk, My words, Comfort controls, and Golden fast path', () => {
  it('supports Why this?, Demote/Undo, My words modal, Comfort controls (0 axe violations), and Try the golden example', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    // Feedback link is hidden while FEEDBACK_FORM_URL is empty
    expect(FEEDBACK_FORM_URL).toBe('');
    expect(screen.queryByRole('link', { name: /Give feedback/i })).not.toBeInTheDocument();

    // 3.4 Comfort & accessibility controls
    await user.click(screen.getByRole('button', { name: /Display and accessibility settings/i }));
    await user.click(screen.getByRole('button', { name: /^Large$/i }));
    expect(document.documentElement.dataset.textSize).toBe('large');
    await user.click(screen.getByRole('button', { name: /High contrast/i }));
    expect(document.documentElement.classList.contains('high-contrast')).toBe(true);
    await user.click(screen.getByRole('button', { name: /Reduce motion/i }));
    expect(document.documentElement.classList.contains('reduce-motion')).toBe(true);
    await expectNoA11yViolations(container);

    // 3.3 My words modal
    await user.click(screen.getByRole('button', { name: /My words/i }));
    const myWordsDialog = await screen.findByRole('dialog', { name: /My words/i });
    await user.type(within(myWordsDialog).getByLabelText(/Add vague phrase/i), 'quick tweak');
    await user.click(within(myWordsDialog).getByRole('button', { name: /Add phrase/i }));
    expect(within(myWordsDialog).getByText('quick tweak')).toBeInTheDocument();
    await user.click(within(myWordsDialog).getByRole('button', { name: /Close My words/i }));

    // Priority C: Try the golden example one-click fast path -> Fog/Fact What's settled
    await user.click(screen.getByRole('button', { name: /Try the golden example/i }));
    expect(
      await screen.findByRole('heading', { name: /Evidence Review/i }, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /What's settled/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // 3.1 Why this? explainer on a finding row
    const whyButtons = screen.getAllByRole('button', { name: /Why this finding:/i });
    await user.click(whyButtons[0]!);
    expect(screen.getByText(/Rule ID/i)).toBeInTheDocument();
    expect(screen.getByText(/Matched by/i)).toBeInTheDocument();

    // 3.2 Demote + Undo correction
    const demoteButtons = screen.getAllByRole('button', { name: /Demote .* to Unclear/i });
    await user.click(demoteButtons[0]!);
    expect(screen.getByRole('button', { name: /Undo correction/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Undo correction/i }));
    expect(screen.queryByRole('button', { name: /Undo correction/i })).not.toBeInTheDocument();

    await expectNoA11yViolations(container);
  }, 30000);
});
