import { PublicReportDTO } from '@meterline/shared';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateOgSvg(dto: PublicReportDTO): string {
  const {
    totalBaselineMonthlyCost,
    totalOptimizedMonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    totalSavingsPct,
    workloads,
  } = dto.report;

  const monthlySavingsStr = `$${totalMonthlySavings.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo`;
  const annualSavingsStr = `$${totalAnnualSavings.toLocaleString('en-US', { maximumFractionDigits: 0 })}/yr`;
  const baselineStr = `$${totalBaselineMonthlyCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo`;
  const optimizedStr = `$${totalOptimizedMonthlyCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}/mo`;
  const countStr = `${workloads.length} workload${workloads.length === 1 ? '' : 's'} audited`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#2a86ff"/>
      <stop offset="100%" stop-color="#10b981"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="48" y="48" width="1104" height="534" rx="24" fill="#0f172a" stroke="#1e293b" stroke-width="2"/>
  <text x="96" y="118" fill="#52abff" font-family="Inter, system-ui, sans-serif" font-size="24" font-weight="700" letter-spacing="1.5">METERLINE · LLM COST OPTIMIZER</text>
  <text x="96" y="196" fill="#f8fafc" font-family="Inter, system-ui, sans-serif" font-size="44" font-weight="700">Estimated LLM Spend Savings</text>
  <text x="96" y="316" fill="#10b981" font-family="Inter, system-ui, sans-serif" font-size="96" font-weight="800">${escapeXml(monthlySavingsStr)}</text>
  <text x="96" y="376" fill="#94a3b8" font-family="Inter, system-ui, sans-serif" font-size="30" font-weight="500">${escapeXml(annualSavingsStr)} annual savings · ${totalSavingsPct}% reduction</text>

  <rect x="96" y="432" width="310" height="104" rx="16" fill="#1e293b"/>
  <text x="122" y="472" fill="#94a3b8" font-family="Inter, system-ui, sans-serif" font-size="20">Current Spend</text>
  <text x="122" y="514" fill="#f8fafc" font-family="Inter, system-ui, sans-serif" font-size="32" font-weight="700">${escapeXml(baselineStr)}</text>

  <rect x="430" y="432" width="310" height="104" rx="16" fill="#1e293b"/>
  <text x="456" y="472" fill="#94a3b8" font-family="Inter, system-ui, sans-serif" font-size="20">Optimized Spend</text>
  <text x="456" y="514" fill="#34d399" font-family="Inter, system-ui, sans-serif" font-size="32" font-weight="700">${escapeXml(optimizedStr)}</text>

  <rect x="764" y="432" width="340" height="104" rx="16" fill="#1e293b"/>
  <text x="790" y="472" fill="#94a3b8" font-family="Inter, system-ui, sans-serif" font-size="20">Scope</text>
  <text x="790" y="514" fill="#60a5fa" font-family="Inter, system-ui, sans-serif" font-size="28" font-weight="700">${escapeXml(countStr)}</text>
</svg>`;
}
