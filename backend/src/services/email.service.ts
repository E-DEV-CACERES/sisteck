import { Resend } from 'resend';
import { logger } from '../lib/logger';
import {
  roleLabelEs,
  teamInviteEmailHtml,
  trialEndingEmailHtml,
  welcomeEmailHtml,
} from '../lib/email-templates';

function getFromAddress(): string {
  return process.env.EMAIL_FROM?.trim() || 'Sistek <onboarding@resend.dev>';
}

function getAppUrl(): string {
  return (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '');
}

export class EmailService {
  private client: Resend | null = null;

  isConfigured(): boolean {
    return Boolean(process.env.RESEND_API_KEY?.trim());
  }

  private getClient(): Resend {
    if (!this.client) {
      this.client = new Resend(process.env.RESEND_API_KEY!.trim());
    }
    return this.client;
  }

  async send(to: string, subject: string, html: string): Promise<boolean> {
    if (!this.isConfigured()) {
      logger.debug({ to, subject }, 'Email omitido — RESEND_API_KEY no configurada');
      return false;
    }

    try {
      const { error } = await this.getClient().emails.send({
        from: getFromAddress(),
        to,
        subject,
        html,
      });

      if (error) {
        logger.error({ to, subject, error }, 'Resend rechazó el envío');
        return false;
      }

      logger.info({ to, subject }, 'Email enviado');
      return true;
    } catch (err) {
      logger.error({ err, to, subject }, 'Error al enviar email');
      return false;
    }
  }

  sendWelcome(to: string, name: string): void {
    const html = welcomeEmailHtml(name, `${getAppUrl()}/app`);
    void this.send(to, 'Bienvenido a Sistek Honduras', html);
  }

  sendTeamInvitation(params: {
    to: string;
    organizationName: string;
    inviterName: string;
    role: string;
    inviteLink: string;
    expiresAt: string;
  }): void {
    const html = teamInviteEmailHtml({
      organizationName: params.organizationName,
      inviterName: params.inviterName,
      role: roleLabelEs(params.role),
      inviteLink: params.inviteLink,
      expiresAt: params.expiresAt,
    });
    void this.send(
      params.to,
      `Invitación a ${params.organizationName} — Sistek`,
      html,
    );
  }

  sendTrialEndingReminder(params: {
    to: string;
    organizationName: string;
    trialEndsAt: string;
  }): void {
    const html = trialEndingEmailHtml({
      organizationName: params.organizationName,
      trialEndsAt: params.trialEndsAt,
      billingUrl: `${getAppUrl()}/app/facturacion`,
    });
    void this.send(
      params.to,
      `Tu prueba termina pronto — ${params.organizationName}`,
      html,
    );
  }
}

export const emailService = new EmailService();
