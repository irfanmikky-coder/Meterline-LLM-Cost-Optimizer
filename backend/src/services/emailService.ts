import { Resend } from 'resend';
import { OptimizationReport } from '@meterline/shared';
import { config, isResendConfigured } from '../config.js';

export interface EmailSendResult {
  sent: boolean;
  message: string;
}

export async function sendReportEmail(params: {
  to: string;
  reportId: string;
  publicUrl: string;
  report: OptimizationReport;
}): Promise<EmailSendResult> {
  if (!isResendConfigured()) {
    return {
      sent: false,
      message:
        'Report saved, but transactional email is not configured on this server (RESEND_API_KEY missing). Copy your report link directly.',
    };
  }

  try {
    const resend = new Resend(config.resend.apiKey);
    const { totalMonthlySavings, totalAnnualSavings, totalSavingsPct } = params.report;

    const { error } = await resend.emails.send({
      from: config.resend.from,
      to: params.to,
      subject: `Your Meterline LLM Cost Audit: Save $${totalMonthlySavings.toLocaleString()}/mo ($${totalAnnualSavings.toLocaleString()}/yr)`,
      html: `
        <div style="font-family: Inter, system-ui, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
          <h2 style="color: #1464f5; margin-bottom: 8px;">Meterline LLM Cost Optimizer</h2>
          <p style="font-size: 16px; line-height: 1.5;">
            Your deterministic LLM spend audit is ready. Based on your workload profile, you could save
            <strong>$${totalMonthlySavings.toLocaleString()}/month</strong>
            (<strong>$${totalAnnualSavings.toLocaleString()}/year</strong>, ${totalSavingsPct}% reduction).
          </p>
          <p style="margin: 24px 0;">
            <a href="${params.publicUrl}" style="background: #1464f5; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">
              View Full Optimization Report
            </a>
          </p>
          <p style="font-size: 13px; color: #475569;">
            Shareable link: <a href="${params.publicUrl}">${params.publicUrl}</a><br/>
            Note: Your email and company name are never shown on the public report URL.
          </p>
        </div>
      `,
    });

    if (error) {
      return {
        sent: false,
        message: `Report saved, but email delivery failed (${error.message}). You can still access and share your report link.`,
      };
    }

    return {
      sent: true,
      message: `Report saved and sent to ${params.to}.`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown email error';
    return {
      sent: false,
      message: `Report saved, but email delivery failed (${msg}). You can still access and share your report link.`,
    };
  }
}
