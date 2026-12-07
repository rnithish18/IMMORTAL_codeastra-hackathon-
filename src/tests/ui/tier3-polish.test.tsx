import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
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

describe('Tier 3 polish: Before/After slider, per-section Undo/Redo, and Ready-to-send stamp', () => {
  it('supports Compare Raw vs Brief slider, per-section Undo/Redo/Reset, and Ready-to-send stamp when all P1 questions are marked asked', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    // Load Golden sample ("Build a modern website quickly")
    await user.click(
      await screen.findByRole('button', { name: /Vague website request/i }, { timeout: 6000 }),
    );
    expect(
      await screen.findByRole('heading', { name: /Evidence Review/i }, { timeout: 15000 }),
    ).toBeInTheDocument();

    // Switch to Brief tab
    await user.click(screen.getByRole('tab', { name: /Brief/i }));

    // Initially Ready-to-send stamp is NOT shown
    expect(screen.queryByRole('status', { name: /Ready to send stamp/i })).not.toBeInTheDocument();

    // Open Compare Raw vs Brief slider
    await user.click(screen.getByRole('button', { name: /Compare Raw vs Brief/i }));
    const compareRegion = screen.getByRole('region', {
      name: /Before and after raw request vs brief comparison/i,
    });
    expect(within(compareRegion).getByText(/Before · Raw client wording/i)).toBeInTheDocument();
    expect(within(compareRegion).getByText(/After · Confirmed-only brief/i)).toBeInTheDocument();

    const slider = screen.getByRole('slider', { name: /Before and after split position/i });
    fireEvent.change(slider, { target: { value: '62' } });
    expect(screen.getByText(/62% raw \/ 38% brief/i)).toBeInTheDocument();

    // Test per-section Undo / Redo / Reset section on Dates field
    const datesField = screen.getByRole('textbox', { name: /^Confirmed Dates & Deadlines$/i });
    await user.clear(datesField);
    await user.type(datesField, '28 Dec');
    expect(datesField).toHaveValue('28 Dec');

    const undoBtn = screen.getByRole('button', { name: /Undo Confirmed Dates & Deadlines/i });
    const redoBtn = screen.getByRole('button', { name: /Redo Confirmed Dates & Deadlines/i });
    expect(undoBtn).toBeEnabled();
    await user.click(undoBtn);
    expect(datesField).toHaveValue('28 De');

    expect(redoBtn).toBeEnabled();
    await user.click(redoBtn);
    expect(datesField).toHaveValue('28 Dec');

    await user.click(
      screen.getByRole('button', { name: /Reset Confirmed Dates & Deadlines to generated text/i }),
    );
    expect(datesField).toHaveValue('To be confirmed');

    // Mark ALL P1 questions as asked in Questions tab -> Ready-to-send stamp appears on Brief
    await user.click(screen.getByRole('tab', { name: /Questions/i }));
    const qList = screen.getByRole('list', { name: /Client question cards/i });
    const p1Cards = within(qList)
      .getAllByRole('listitem')
      .filter((li) => within(li).queryByText('P1') !== null);
    expect(p1Cards.length).toBeGreaterThan(0);

    for (const card of p1Cards) {
      await user.click(within(card).getByRole('button', { name: /Mark as asked/i }));
    }

    await user.click(screen.getByRole('tab', { name: /Brief/i }));
    expect(screen.getByRole('status', { name: /Ready to send stamp/i })).toBeInTheDocument();
    expect(screen.getByText(/All P1 questions/i)).toBeInTheDocument();

    await expectNoA11yViolations(container);
  });
});
