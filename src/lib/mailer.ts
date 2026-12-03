import nodemailer from 'nodemailer';

export interface VerificationEmailPayload {
  toEmail: string;
  contactPerson: string;
  companyName: string;
  accountType: string;
  stage: 'submitted' | 'resubmitted' | 'under_review' | 'verified' | 'rejected';
  statusLabel: string;
  headline: string;
  detailMessage: string;
  ntnNumber?: string;
  registrationNumber?: string;
  reviewerNotes?: string;
}

export interface EmailDispatchResult {
  sent: boolean;
  emailStatus: string;
  emailError: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSmtpConfig() {
  const host = String(process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  const from = String(process.env.SMTP_FROM || user || '').trim();

  const configured = Boolean(host && port > 0 && user && pass && from);
  return { configured, host, port, user, pass, from };
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig().configured;
}

export async function sendVerificationStatusEmail(
  payload: VerificationEmailPayload
): Promise<EmailDispatchResult> {
  const smtp = getSmtpConfig();
  if (!smtp.configured) {
    return {
      sent: false,
      emailStatus: 'Email queued (SMTP not configured)',
      emailError: '',
    };
  }

  const cleanTo = payload.toEmail.trim();
  if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    return {
      sent: false,
      emailStatus: 'Invalid recipient email',
      emailError: 'Recipient email format is invalid.',
    };
  }

  const company = payload.companyName.trim() || 'Your Organization';
  const contact = payload.contactPerson.trim() || 'Partner';
  const roleTitle = payload.accountType === 'carrier' ? 'Carrier' : 'Shipper';
  const accentColor =
    payload.stage === 'verified'
      ? '#0F766E'
      : payload.stage === 'rejected'
      ? '#B91C1C'
      : '#B47B14';

  const subject = `[Pak Dispatched] ${payload.statusLabel}: ${company}`;

  const textLines = [
    `Assalam-o-Alaikum ${contact},`,
    '',
    `${payload.headline}`,
    '',
    payload.detailMessage,
    '',
    `Organization: ${company} (${roleTitle})`,
    payload.ntnNumber ? `FBR NTN: ${payload.ntnNumber}` : '',
    payload.registrationNumber ? `Registration / Permit No.: ${payload.registrationNumber}` : '',
    payload.reviewerNotes ? `Administrator Notes: ${payload.reviewerNotes}` : '',
    '',
    'You can check your live verification progress anytime in your Pak Dispatched Verification Status tracker.',
    '',
    'Regards,',
    'Pak Dispatched Compliance & Verification Desk',
  ].filter(Boolean);

  const safeCompany = escapeHtml(company);
  const safeContact = escapeHtml(contact);
  const safeRole = escapeHtml(roleTitle);
  const safeHeadline = escapeHtml(payload.headline);
  const safeDetail = escapeHtml(payload.detailMessage);
  const safeStatus = escapeHtml(payload.statusLabel);
  const safeNtn = escapeHtml(payload.ntnNumber || '—');
  const safeReg = escapeHtml(payload.registrationNumber || '—');
  const safeNotes = payload.reviewerNotes ? escapeHtml(payload.reviewerNotes) : '';

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; background: #F4F6F8; padding: 24px; color: #0F1E33;">
      <div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border: 1px solid #D8E0E8; border-radius: 4px; overflow: hidden;">
        <div style="background: #0B192C; color: #FFFFFF; padding: 18px 24px; border-bottom: 3px solid #E0A82E;">
          <div style="font-size: 16px; font-weight: 700; letter-spacing: -0.01em;">Pak Dispatched</div>
          <div style="font-size: 12px; color: #CBD5E1; margin-top: 2px;">Company Verification &amp; Compliance Desk</div>
        </div>
        <div style="padding: 24px;">
          <div style="display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: 700; color: #FFFFFF; background: ${accentColor};">
            ${safeStatus}
          </div>
          <h1 style="font-size: 20px; font-weight: 700; color: #0B192C; margin: 14px 0 8px 0;">
            ${safeHeadline}
          </h1>
          <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px 0;">
            Assalam-o-Alaikum ${safeContact},<br/><br/>
            ${safeDetail}
          </p>
          <div style="background: #F4F6F8; border: 1px solid #D8E0E8; border-radius: 4px; padding: 14px 16px; font-size: 13px;">
            <div style="margin-bottom: 6px;"><strong>Company:</strong> ${safeCompany} (${safeRole})</div>
            <div style="margin-bottom: 6px;"><strong>FBR NTN:</strong> <span style="font-family: monospace;">${safeNtn}</span></div>
            <div><strong>Registration / Permit No.:</strong> <span style="font-family: monospace;">${safeReg}</span></div>
            ${
              safeNotes
                ? `<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #D8E0E8;"><strong>Admin Notes:</strong> ${safeNotes}</div>`
                : ''
            }
          </div>
          <p style="font-size: 12px; color: #64748B; margin: 18px 0 0 0;">
            Sign in to Pak Dispatched to view your Live Verification Status Tracker and notification log.
          </p>
        </div>
      </div>
    </div>
  `.trim();

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });

    await transporter.sendMail({
      from: smtp.from,
      to: cleanTo,
      subject,
      text: textLines.join('\n'),
      html,
    });

    return {
      sent: true,
      emailStatus: `Sent to ${cleanTo}`,
      emailError: '',
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message.slice(0, 180) : 'SMTP transport error.';
    console.error('SMTP delivery error in sendVerificationStatusEmail:', error);
    return {
      sent: false,
      emailStatus: 'Email delivery failed',
      emailError: message,
    };
  }
}

export interface DisruptionAlertEmailPayload {
  toEmail: string;
  recipientName: string;
  shipmentCode: string;
  routeLabel: string;
  severity: string;
  category: string;
  title: string;
  description: string;
  locationLabel: string;
  delayMinutes: number;
  reportedByName: string;
}

export async function sendDisruptionAlertEmail(
  payload: DisruptionAlertEmailPayload
): Promise<EmailDispatchResult> {
  const smtp = getSmtpConfig();
  if (!smtp.configured) {
    return { sent: false, emailStatus: 'Email queued (SMTP not configured)', emailError: '' };
  }

  const cleanTo = payload.toEmail.trim();
  if (
    !cleanTo ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo) ||
    cleanTo.endsWith('.pk') ||
    cleanTo.endsWith('.invalid')
  ) {
    return { sent: false, emailStatus: 'Skipped placeholder recipient', emailError: '' };
  }

  const accentColor =
    payload.severity === 'Critical'
      ? '#991B1B'
      : payload.severity === 'High'
      ? '#B91C1C'
      : '#B45309';

  const subject = `[Pak Dispatched] ${payload.severity} Route Disruption Alert: ${payload.shipmentCode}`;
  const safeRecipient = escapeHtml(payload.recipientName || 'Dispatch Partner');
  const safeShipment = escapeHtml(payload.shipmentCode);
  const safeRoute = escapeHtml(payload.routeLabel);
  const safeSeverity = escapeHtml(payload.severity);
  const safeCategory = escapeHtml(payload.category);
  const safeTitle = escapeHtml(payload.title);
  const safeDesc = escapeHtml(payload.description);
  const safeLoc = escapeHtml(payload.locationLabel);
  const safeReporter = escapeHtml(payload.reportedByName);

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; background: #F4F6F8; padding: 24px; color: #0F1E33;">
      <div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border: 1px solid #D8E0E8; border-radius: 4px; overflow: hidden;">
        <div style="background: #0B192C; color: #FFFFFF; padding: 18px 24px; border-bottom: 3px solid #E0A82E;">
          <div style="font-size: 16px; font-weight: 700;">Pak Dispatched · Live Transit Control</div>
          <div style="font-size: 12px; color: #CBD5E1; margin-top: 2px;">Corridor Disruption &amp; ETA Alert</div>
        </div>
        <div style="padding: 24px;">
          <div style="display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: 700; color: #FFFFFF; background: ${accentColor};">
            ${safeSeverity} · ${safeCategory}
          </div>
          <h1 style="font-size: 19px; font-weight: 700; color: #0B192C; margin: 14px 0 8px 0;">
            ${safeTitle}
          </h1>
          <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px 0;">
            Assalam-o-Alaikum ${safeRecipient},<br/><br/>
            ${safeDesc}
          </p>
          <div style="background: #F4F6F8; border: 1px solid #D8E0E8; border-radius: 4px; padding: 14px 16px; font-size: 13px;">
            <div style="margin-bottom: 6px;"><strong>Shipment:</strong> <span style="font-family: monospace;">${safeShipment}</span> (${safeRoute})</div>
            <div style="margin-bottom: 6px;"><strong>Location / Checkpoint:</strong> ${safeLoc}</div>
            <div style="margin-bottom: 6px;"><strong>Estimated Delay Impact:</strong> +${payload.delayMinutes} minutes</div>
            <div><strong>Reported By:</strong> ${safeReporter}</div>
          </div>
        </div>
      </div>
    </div>
  `.trim();

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
    await transporter.sendMail({
      from: smtp.from,
      to: cleanTo,
      subject,
      text: `${subject}\n\n${payload.title} (${payload.locationLabel})\nDelay Impact: +${payload.delayMinutes} min\n${payload.description}`,
      html,
    });
    return { sent: true, emailStatus: `Sent to ${cleanTo}`, emailError: '' };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 180) : 'SMTP transport error.';
    return { sent: false, emailStatus: 'Email delivery failed', emailError: message };
  }
}

export interface EscrowDepositEmailPayload {
  toEmail: string;
  recipientName: string;
  role: 'shipper' | 'carrier';
  shipmentCode: string;
  loadCode: string;
  route: string;
  totalAmountPkr: number;
  platformFeePkr: number;
  carrierNetPayoutPkr: number;
  carrierAdvancePkr: number;
  unlockedPhone: string;
  txRef: string;
}

export async function sendEscrowDepositEmail(
  payload: EscrowDepositEmailPayload
): Promise<EmailDispatchResult> {
  const smtp = getSmtpConfig();
  if (!smtp.configured) {
    return {
      sent: false,
      emailStatus: 'Email queued (SMTP not configured)',
      emailError: '',
    };
  }

  const cleanTo = payload.toEmail.trim();
  if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
    return { sent: false, emailStatus: 'Skipped invalid email', emailError: '' };
  }

  const safeRecipient = escapeHtml(payload.recipientName || 'Valued Partner');
  const safeShipment = escapeHtml(payload.shipmentCode);
  const safeRoute = escapeHtml(payload.route);
  const safeTxRef = escapeHtml(payload.txRef);
  const safePhone = escapeHtml(payload.unlockedPhone);
  const isShipper = payload.role === 'shipper';

  const subject = `[Pak Dispatched] Escrow Secured & Direct Contacts Unlocked · ${payload.shipmentCode}`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F4F6F8; padding: 24px;">
      <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #D8E0E8; border-radius: 6px; overflow: hidden;">
        <div style="background: #0B192C; padding: 18px 24px; border-bottom: 3px solid #E0A82E;">
          <span style="color: #E0A82E; font-weight: 800; font-size: 15px; letter-spacing: 0.5px;">PAK DISPATCHED</span>
          <span style="color: #94A3B8; font-size: 12px; margin-left: 8px;">· Escrow Payment Desk</span>
        </div>
        <div style="padding: 24px;">
          <div style="display: inline-block; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: 700; color: #0F766E; background: #F0FDFA; border: 1px solid #99F6E4;">
            ✓ Payment Locked in Escrow & Contacts Unlocked
          </div>
          <h1 style="font-size: 19px; font-weight: 700; color: #0B192C; margin: 14px 0 8px 0;">
            ${isShipper ? 'Your Freight Payment is Secured in Escrow' : 'Freight Payment Guaranteed in Escrow'}
          </h1>
          <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px 0;">
            Assalam-o-Alaikum ${safeRecipient},<br/><br/>
            ${isShipper 
              ? `Your payment of <strong>PKR ${payload.totalAmountPkr.toLocaleString()}</strong> has been secured in Pak Dispatched official Escrow. Direct Driver and Transporter dispatch contacts are now unlocked.`
              : `Shipper has deposited <strong>PKR ${payload.totalAmountPkr.toLocaleString()}</strong> into Pak Dispatched Escrow. 50% fuel advance (PKR ${payload.carrierAdvancePkr.toLocaleString()}) has been queued upon loading.`
            }
          </p>
          <div style="background: #F4F6F8; border: 1px solid #D8E0E8; border-radius: 4px; padding: 14px 16px; font-size: 13px; margin-bottom: 16px;">
            <div style="margin-bottom: 6px;"><strong>Shipment / Route:</strong> <span style="font-family: monospace;">${safeShipment}</span> (${safeRoute})</div>
            <div style="margin-bottom: 6px;"><strong>Escrow Reference:</strong> <span style="font-family: monospace;">${safeTxRef}</span></div>
            <div style="margin-bottom: 6px;"><strong>Total Fare:</strong> PKR ${payload.totalAmountPkr.toLocaleString()}</div>
            <div style="margin-bottom: 6px;"><strong>Platform Fee (3%):</strong> PKR ${payload.platformFeePkr.toLocaleString()}</div>
            <div style="margin-bottom: 6px;"><strong>Transporter Net:</strong> PKR ${payload.carrierNetPayoutPkr.toLocaleString()} (50% Advance: PKR ${payload.carrierAdvancePkr.toLocaleString()})</div>
            <div><strong>Unlocked Contact:</strong> <strong style="color: #0F766E;">${safePhone}</strong></div>
          </div>
          <p style="font-size: 12px; color: #64748B; margin: 0;">
            Pak Dispatched Escrow Desk protects all funds until POD bilty receipt sign-off.
          </p>
        </div>
      </div>
    </div>
  `.trim();

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
    await transporter.sendMail({
      from: smtp.from,
      to: cleanTo,
      subject,
      text: `${subject}\n\nShipment: ${payload.shipmentCode} (${payload.route})\nTotal: PKR ${payload.totalAmountPkr}\nDirect Phone: ${payload.unlockedPhone}\nTxRef: ${payload.txRef}`,
      html,
    });
    return { sent: true, emailStatus: `Sent to ${cleanTo}`, emailError: '' };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 180) : 'SMTP transport error.';
    return { sent: false, emailStatus: 'Email delivery failed', emailError: message };
  }
}


