import React, { createContext, useContext, useEffect, useState } from 'react';
import { OptimizationReport, WorkloadLine } from '@meterline/shared';
import { SaveReportResponse } from '../api/client';

const STORAGE_KEY = 'meterline_audit_state_v1';

export const SAMPLE_WORKLOADS: WorkloadLine[] = [
  {
    id: 'sample-1',
    label: 'Customer Support Chat Assistant',
    provider: 'openai',
    modelId: 'gpt-6.3-astra',
    requestsPerMonth: 40_000,
    avgInputTokens: 2500,
    avgOutputTokens: 500,
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 65,
    batchEligiblePct: 0,
  },
  {
    id: 'sample-2',
    label: 'Nightly Ticket Classification Job',
    provider: 'anthropic',
    modelId: 'claude-sonnet-5-6',
    requestsPerMonth: 200_000,
    avgInputTokens: 1200,
    avgOutputTokens: 80,
    taskType: 'classification',
    qualityRequirement: 'cheapest',
    repeatedPrefixPct: 40,
    batchEligiblePct: 0,
  },
];

interface StoredState {
  workloads: WorkloadLine[];
  report: OptimizationReport | null;
  savedReport: SaveReportResponse | null;
}

interface AuditContextValue {
  workloads: WorkloadLine[];
  report: OptimizationReport | null;
  savedReport: SaveReportResponse | null;
  setWorkloads: React.Dispatch<React.SetStateAction<WorkloadLine[]>>;
  setReport: (report: OptimizationReport | null) => void;
  setSavedReport: (saved: SaveReportResponse | null) => void;
  loadSamples: () => void;
  resetAll: () => void;
}

const AuditContext = createContext<AuditContextValue | undefined>(undefined);

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { workloads: [SAMPLE_WORKLOADS[0]], report: null, savedReport: null };
    }
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      workloads: Array.isArray(parsed.workloads) && parsed.workloads.length > 0
        ? parsed.workloads
        : [SAMPLE_WORKLOADS[0]],
      report: parsed.report ?? null,
      savedReport: parsed.savedReport ?? null,
    };
  } catch {
    return { workloads: [SAMPLE_WORKLOADS[0]], report: null, savedReport: null };
  }
}

export function AuditProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoredState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const setWorkloads: React.Dispatch<React.SetStateAction<WorkloadLine[]>> = (updater) => {
    setState((prev) => ({
      ...prev,
      workloads: typeof updater === 'function' ? updater(prev.workloads) : updater,
    }));
  };

  const setReport = (report: OptimizationReport | null) => {
    setState((prev) => ({ ...prev, report, savedReport: null }));
  };

  const setSavedReport = (savedReport: SaveReportResponse | null) => {
    setState((prev) => ({ ...prev, savedReport }));
  };

  const loadSamples = () => {
    setState({ workloads: SAMPLE_WORKLOADS, report: null, savedReport: null });
  };

  const resetAll = () => {
    setState({ workloads: [SAMPLE_WORKLOADS[0]], report: null, savedReport: null });
  };

  return (
    <AuditContext.Provider
      value={{
        workloads: state.workloads,
        report: state.report,
        savedReport: state.savedReport,
        setWorkloads,
        setReport,
        setSavedReport,
        loadSamples,
        resetAll,
      }}
    >
      {children}
    </AuditContext.Provider>
  );
}

export function useAudit() {
  const ctx = useContext(AuditContext);
  if (!ctx) {
    throw new Error('useAudit must be used inside AuditProvider');
  }
  return ctx;
}
