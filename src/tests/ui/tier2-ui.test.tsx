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

describe('Tier 2 UI: Sample Gallery & Branded Confirmation Sheet Export', () => {
  it('renders 8 Sample Gallery cards with Notice hints and supports branded HTML confirmation export', async () => {
    const createObjectUrlSpy = vi.fn().mockReturnValue('blob:mock-html');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
    });
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    try {
      const user = userEvent.setup();
      const { container } = render(<App />);

      const gallery = await screen.findByRole(
        'region',
        { name: /Sample client requests gallery/i },
        { timeout: 6000 },
      );
      const cards = within(gallery).getAllByRole('button');
      expect(cards.length).toBe(8);
      expect(within(gallery).getAllByText(/Notice:/i).length).toBe(8);

      await expectNoA11yViolations(container);

      // Load Hinglish sample card
      await user.click(within(gallery).getByRole('button', { name: /Hinglish voice note/i }));
      expect(
        await screen.findByRole('heading', { name: /Evidence Review/i }, { timeout: 15000 }),
      ).toBeInTheDocument();

      // Verify Hinglish phrases show in Review table
      const list = screen.getByRole('list', { name: /Extracted findings/i });
      expect(within(list).getAllByText(/simple sa/i).length).toBeGreaterThan(0);
      expect(within(list).getAllByText(/jaise Amazon/i).length).toBeGreaterThan(0);

      // Switch to Confirm Sheet tab, customize branding, and download self-contained .html
      await user.click(screen.getByRole('tab', { name: /Confirm Sheet/i }));
      await user.click(screen.getByRole('button', { name: /Customize branding/i }));

      await user.type(screen.getByLabelText(/Your name or studio/i), 'IMMORTAL Studio');
      await user.type(screen.getByLabelText(/Project name/i), 'Desi Store Launch');
      await user.click(screen.getByRole('button', { name: /Accent preset Indigo Ink/i }));

      expect(screen.getByText(/Desi Store Launch — Project confirmation/i)).toBeInTheDocument();
      await expectNoA11yViolations(container);

      await user.click(screen.getByRole('button', { name: /Download \.html/i }));
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    } finally {
      anchorClickSpy.mockRestore();
    }
  });
});
