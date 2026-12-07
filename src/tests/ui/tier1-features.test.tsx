import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../ui/App';
import { PrivacyMonitor } from '../../ui/utils/privacyMonitor';

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('Tier 1 polish & verifiable evidence features', () => {
  it('analyzing text triggers zero network calls and Trust meter increments honestly if one occurs', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response('{}'));
    const origFetch = window.fetch;
    window.fetch = fetchSpy as unknown as typeof window.fetch;

    const monitor = new PrivacyMonitor();
    const detach = monitor.attach();

    try {
      const user = userEvent.setup();
      render(<App />);

      // Verify zero network requests during paste + analysis
      const input = screen.getByLabelText(/Paste client chat, email, or brief notes/i);
      await user.click(input);
      await user.paste('Build a modern website quickly');
      monitor.markActivityStarted();

      await user.click(screen.getByRole('button', { name: /Review request/i }));
      expect(
        await screen.findByRole('heading', { name: /Evidence Review/i }, { timeout: 12000 }),
      ).toBeInTheDocument();

      expect(fetchSpy).not.toHaveBeenCalled();
      expect(monitor.getSnapshot().requestCount).toBe(0);

      // Header Trust Meter displays 0 requests and opens "How is this measured?" popover
      const trustBtn = screen.getByRole('button', {
        name: /0 requests sent with your text/i,
      });
      expect(trustBtn).toBeInTheDocument();
      await user.click(trustBtn);
      expect(screen.getByText(/How is this measured\?/i)).toBeInTheDocument();
      expect(screen.getByText(/Page assets loaded before analysis/i)).toBeInTheDocument();

      // If any fetch occurs after activity started, PrivacyMonitor increments honestly
      await act(async () => {
        await window.fetch('https://example.invalid/leak');
      });
      expect(monitor.getSnapshot().requestCount).toBe(1);
      expect(monitor.getSnapshot().observedUrls[0]).toBe('https://example.invalid/leak');
    } finally {
      detach();
      window.fetch = origFetch;
    }
  });

  it('supports Fog/Fact lens (shortcut F), settled words counter, marginalia Ask navigation, minimap, and hero Try it yourself', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    // Hero Skip + Try it yourself button
    await user.click(
      await screen.findByRole('button', { name: /Skip demo animation/i }, { timeout: 6000 }),
    );
    expect(screen.getByText(/Before 20 Dec \(confirmed\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Try it yourself/i }));
    expect(
      await screen.findByRole('heading', { name: /Evidence Review/i }, { timeout: 6000 }),
    ).toBeInTheDocument();

    // Settled word counter & calculation tooltip
    expect(screen.getByText(/words settled of/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /How settled words are counted/i }));
    expect(screen.getByText(/Counts non-whitespace words overlapping Confirmed/i)).toBeInTheDocument();

    // Fog / Fact segmented toggle + keyboard shortcut F
    const wroteBtn = screen.getByRole('button', { name: /What they wrote/i });
    const settledBtn = screen.getByRole('button', { name: /What's settled/i });
    expect(wroteBtn).toHaveAttribute('aria-pressed', 'true');
    expect(settledBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(settledBtn);
    expect(settledBtn).toHaveAttribute('aria-pressed', 'true');
    await expectNoA11yViolations(container);

    // Toggle back via F key outside inputs
    await user.keyboard('f');
    expect(wroteBtn).toHaveAttribute('aria-pressed', 'true');

    // Request minimap renders clickable jump ticks
    const minimap = screen.getByLabelText(/Request evidence minimap/i);
    const jumpTicks = within(minimap).getAllByRole('button');
    expect(jumpTicks.length).toBeGreaterThan(0);
    await user.click(jumpTicks[0]!);

    // Marginalia notes render with aria-describedby & "Ask" jumps to Questions tab
    const marginalia = screen.getByLabelText(/Missing decisions margin notes/i);
    const firstAskBtn = within(marginalia).getByRole('button', { name: /Ask about No deadline stated/i });
    await user.click(firstAskBtn);
    expect(await screen.findByRole('tab', { name: /Questions/i, selected: true })).toBeInTheDocument();

    await expectNoA11yViolations(container);
  });
});
