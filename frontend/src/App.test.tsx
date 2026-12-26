import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

describe('Meterline Frontend UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders landing page with hero headline, CTA, and mocked social proof label', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(
      screen.getByRole('heading', {
        name: /Cut your LLM API bill without sacrificing quality/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Start Free Spend Audit/i })).toBeInTheDocument();
    expect(screen.getByText(/Mocked Preview Examples/i)).toBeInTheDocument();
  });

  it('shows validation error when requests per month is negative on audit page', async () => {
    window.history.pushState({}, '', '/audit');
    render(<App />);

    const reqInput = screen.getByLabelText(/Requests \/ Month/i);
    fireEvent.change(reqInput, { target: { value: '-500' } });

    const calcBtn = screen.getByRole('button', { name: /Calculate Optimization Report/i });
    fireEvent.click(calcBtn);

    expect(
      await screen.findByText(/Requests per month cannot be negative/i)
    ).toBeInTheDocument();
  });

  it('displays manual fallback banner when AI intake fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: false,
          fallbackToManual: true,
          errorCode: 'LLM_NOT_CONFIGURED',
          message: 'AI intake disabled. Use manual form.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      )
    );

    window.history.pushState({}, '', '/audit');
    render(<App />);

    const textarea = screen.getByLabelText(/Describe your LLM workloads in plain English/i);
    fireEvent.change(textarea, { target: { value: '40k GPT-4 chats per month' } });

    const extractBtn = screen.getByRole('button', { name: /Extract Workloads with AI/i });
    fireEvent.click(extractBtn);

    await waitFor(() => {
      expect(screen.getByText(/Manual Fallback Active/i)).toBeInTheDocument();
      expect(screen.getByText(/AI intake disabled/i)).toBeInTheDocument();
    });
  });

  it('persists workload edits in localStorage across page reloads', () => {
    window.history.pushState({}, '', '/audit');
    const { unmount } = render(<App />);

    const nameInput = screen.getByLabelText(/Workload #1 Name/i);
    fireEvent.change(nameInput, { target: { value: 'Persisted Production Bot' } });
    unmount();

    render(<App />);
    expect(screen.getByDisplayValue('Persisted Production Bot')).toBeInTheDocument();
  });

  it('completes end-to-end journey: audit -> results dashboard -> lead capture -> shareable link', async () => {
    const { generateOptimizationReport } = await import('@meterline/shared');
    const sampleReport = generateOptimizationReport([
      {
        id: 'e2e-1',
        label: 'Support Bot',
        provider: 'openai',
        modelId: 'gpt-6.3-astra',
        requestsPerMonth: 40000,
        avgInputTokens: 2500,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 65,
        batchEligiblePct: 0,
      },
    ]);

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleReport), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'rep-e2e-123',
            publicUrl: 'https://meterline.example/share/rep-e2e-123',
            emailSent: false,
            emailStatusMessage: 'Report saved. Copy your shareable link below.',
            report: sampleReport,
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      );

    window.history.pushState({}, '', '/audit');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Calculate Optimization Report/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: /^Optimization Report$/i, level: 1 })
      ).toBeInTheDocument();
    });

    const emailInput = screen.getByLabelText(/Work or Personal Email/i);
    fireEvent.change(emailInput, { target: { value: 'founder@startup.io' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Generate Shareable Link/i }));

    await waitFor(() => {
      expect(
        screen.getByDisplayValue('https://meterline.example/share/rep-e2e-123')
      ).toBeInTheDocument();
    });
  });
});
