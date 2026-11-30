// Email delivery over SMTP (Nodemailer). Every setting comes from the environment (server/.env locally,
// the service's variables on Railway); nothing here reaches the browser.
import nodemailer from 'nodemailer';

const env = (k) => (process.env[k] || '').trim();

let transporter = null;
function getTransporter() {
  if (transporter) return transporter;
  const missing = ['EMAIL_HOST', 'EMAIL_USER', 'EMAIL_PASS', 'EMAIL_TO'].filter((k) => !env(k));
  if (missing.length) throw new Error(`Email is not configured: missing ${missing.join(', ')}`);
  transporter = nodemailer.createTransport({
    host: env('EMAIL_HOST'),
    port: Number(env('EMAIL_PORT')) || 587,
    secure: env('EMAIL_SECURE') === 'true', // false on 587: the connection is upgraded with STARTTLS
    requireTLS: env('EMAIL_SECURE') !== 'true',
    auth: { user: env('EMAIL_USER'), pass: env('EMAIL_PASS') },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
  return transporter;
}

/** Checks the connection and the login with the SMTP server (used at start-up, logs only). */
export async function verifyMailer() {
  try {
    await getTransporter().verify();
    console.log(`SMTP ready: ${env('EMAIL_HOST')}:${env('EMAIL_PORT') || 587}`);
    return true;
  } catch (err) {
    console.error(`SMTP not ready: ${err.message}`);
    return false;
  }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// strip line breaks from anything that ends up in a header
const oneLine = (s) => String(s).replace(/[\r\n]+/g, ' ').trim();

function contactHtml(d, sentAt) {
  const row = (label, value) => value
    ? `<tr><td style="padding:10px 0;border-bottom:1px solid #eef0f4;color:#6b7280;font-size:13px;width:110px;vertical-align:top">${label}</td>
       <td style="padding:10px 0;border-bottom:1px solid #eef0f4;color:#111827;font-size:14px">${value}</td></tr>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#f4f5f8;font-family:Segoe UI,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f8;padding:32px 16px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">
      <tr><td style="background:#0b1020;padding:22px 28px;color:#ffffff;font-size:18px;font-weight:600">New message from the Evera website</td></tr>
      <tr><td style="padding:24px 28px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          ${row('Name', esc(d.name))}
          ${row('Email', `<a href="mailto:${esc(d.email)}" style="color:#2563eb">${esc(d.email)}</a>`)}
          ${row('Phone', d.phone && esc(d.phone))}
          ${row('Subject', d.subject && esc(d.subject))}
        </table>
        <p style="margin:22px 0 8px;color:#6b7280;font-size:13px">Message</p>
        <div style="padding:16px;background:#f8f9fb;border-radius:10px;color:#111827;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(d.message)}</div>
        <p style="margin:22px 0 0;color:#9ca3af;font-size:12px">Sent ${esc(sentAt)} (UTC) from the contact form on everahealth.ai. Reply to this email to answer ${esc(d.name)} directly.</p>
      </td></tr>
    </table>
  </td></tr></table></body></html>`;
}

function contactText(d, sentAt) {
  return [
    'New message from the Evera website', '',
    `Name: ${d.name}`, `Email: ${d.email}`,
    d.phone ? `Phone: ${d.phone}` : null, d.subject ? `Subject: ${d.subject}` : null, '',
    'Message:', d.message, '', `Sent ${sentAt} (UTC)`,
  ].filter((l) => l !== null).join('\n');
}

/** Sends one contact-form message to EMAIL_TO, with the visitor as Reply-To. Throws if the SMTP server refuses it. */
export async function sendContactEmail(d) {
  const sentAt = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const subject = oneLine(d.subject ? `Website contact: ${d.subject}` : `Website contact from ${d.name}`).slice(0, 200);
  return getTransporter().sendMail({
    from: { name: 'Evera Website', address: env('EMAIL_USER') },
    to: env('EMAIL_TO'),
    replyTo: { name: oneLine(d.name), address: d.email },
    subject,
    text: contactText(d, sentAt),
    html: contactHtml(d, sentAt),
  });
}
