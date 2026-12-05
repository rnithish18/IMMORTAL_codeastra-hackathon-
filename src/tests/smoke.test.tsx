import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../ui/App';

describe('BriefReady bootstrap smoke test', () => {
  it('renders the app headline', () => {
    render(<App />);
    expect(screen.getByText(/Know what the client actually said\./i)).toBeInTheDocument();
  });
});
