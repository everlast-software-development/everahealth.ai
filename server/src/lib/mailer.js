// Email delivery over SMTP (Nodemailer). Every setting comes from the environment (server/.env locally,
// the service's variables on Railway); nothing here reaches the browser.
import nodemailer from 'nodemailer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

/* ---------------------------------------------------------------------------------------------------
   The notification email. Evera's brand tokens (client/src/styles/landing.css): navy #0E0E25 (text),
   violet #9259FF and purple #5619CC (accents), lilac #BCACFF and lime #CAE751 (the site's lime→lilac
   gradient, here as the thin top rule), paper #F5F2FF (background). Headings Urbanist, body DM Sans,
   with system fallbacks for clients that do not load web fonts.
   The logo is the site's own wordmark (src/assets/live/logo-wordmark.webp) as a PNG, embedded in the
   message (cid), so it shows in Gmail and Outlook without a public URL or "load images" prompts.
   --------------------------------------------------------------------------------------------------- */
const LOGO_CID = 'evera-wordmark@everahealth.ai';
const LOGO_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/evera-wordmark.png');
const SITE = 'everahealth.ai';

const C = { navy: '#0E0E25', ink2: '#4A4A68', mute: '#8A84A3', violet: '#9259FF', purple: '#5619CC', lilac: '#BCACFF', lime: '#CAE751', paper: '#F5F2FF', line: '#ECE7FA', soft: '#FAF8FF' };
const HEAD = "'Urbanist','Segoe UI',Helvetica,Arial,sans-serif";
const BODY = "'DM Sans','Segoe UI',Helvetica,Arial,sans-serif";

// 30 November 2026 · 16:05 GST (Evera is in Abu Dhabi, as the site's footer clock)
const when = (d) => {
  const f = (o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', ...o }).format(d);
  return `${f({ day: 'numeric', month: 'long', year: 'numeric' })} · ${f({ hour: '2-digit', minute: '2-digit', hour12: false })} GST`;
};
const paragraphs = (s) => esc(s).replace(/\n/g, '<br>');

function contactHtml(d, sentAt) {
  const first = d.name.split(/\s+/)[0];
  const reSubject = encodeURIComponent(`Re: ${d.subject || 'Your message to Evera'}`);
  const row = (label, value, last = false) => (value ? `
              <tr>
                <td class="ev-l" width="120" valign="top" style="padding:14px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}font-family:${BODY};font-size:12px;line-height:20px;letter-spacing:.06em;text-transform:uppercase;color:${C.mute}">${label}</td>
                <td class="ev-v" valign="top" style="padding:14px 0;${last ? '' : `border-bottom:1px solid ${C.line};`}font-family:${BODY};font-size:15px;line-height:22px;color:${C.navy};word-break:break-word">${value}</td>
              </tr>` : '');
  const rows = [
    ['Name', esc(d.name)],
    ['Email', `<a href="mailto:${esc(d.email)}" style="color:${C.purple};text-decoration:none">${esc(d.email)}</a>`],
    ['Phone', d.phone && `<a href="tel:${esc(d.phone.replace(/[^\d+]/g, ''))}" style="color:${C.navy};text-decoration:none">${esc(d.phone)}</a>`],
    ['Subject', d.subject && esc(d.subject)],
  ].filter(([, v]) => v);

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>New message from ${esc(d.name)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Urbanist:wght@600;700&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; -webkit-text-size-adjust:100%; }
  a { color:${C.purple}; }
  @media (max-width:620px) {
    .ev-pad { padding-left:24px !important; padding-right:24px !important; }
    .ev-h1 { font-size:24px !important; line-height:30px !important; }
    .ev-l, .ev-v { display:block !important; width:100% !important; }
    .ev-l { padding:14px 0 2px !important; border-bottom:0 !important; }
    .ev-v { padding:0 0 14px !important; }
    .ev-hide { display:none !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${C.paper}">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.paper}">${esc(d.name)} sent a message through the Evera website: ${esc(d.message.slice(0, 90))}&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.paper}" style="background:${C.paper}">
    <tr><td align="center" style="padding:40px 12px">
      <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px">

        <!-- header: the Evera wordmark -->
        <tr><td class="ev-pad" style="padding:0 40px 28px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td valign="middle"><img src="cid:${LOGO_CID}" width="124" height="27" alt="EVERA" style="display:block;width:124px;height:auto;border:0;outline:none;text-decoration:none;color:${C.navy};font-family:${HEAD};font-size:22px;font-weight:700;letter-spacing:.2em"></td>
            <td class="ev-hide" align="right" valign="middle" style="font-family:${BODY};font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:${C.mute}">Website contact form</td>
          </tr></table>
        </td></tr>

        <!-- the card -->
        <tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;border:1px solid ${C.line};border-radius:18px;overflow:hidden">
          <!-- the site's lime → lilac gradient as a hairline -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td height="4" bgcolor="${C.lilac}" style="height:4px;line-height:4px;font-size:0;background:${C.lilac};background-image:linear-gradient(90deg,${C.lime} 0%,${C.lilac} 60%,${C.violet} 100%);border-radius:18px 18px 0 0">&nbsp;</td>
          </tr></table>

          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td class="ev-pad" style="padding:36px 40px 8px">
              <p style="margin:0 0 12px;font-family:${BODY};font-size:12px;font-weight:600;line-height:16px;letter-spacing:.14em;text-transform:uppercase;color:${C.violet}">New contact message</p>
              <h1 class="ev-h1" style="margin:0;font-family:${HEAD};font-size:28px;font-weight:700;line-height:34px;letter-spacing:-.02em;color:${C.navy}">${d.subject ? esc(d.subject) : `Message from ${esc(d.name)}`}</h1>
              <p style="margin:12px 0 0;font-family:${BODY};font-size:14px;line-height:22px;color:${C.ink2}">Submitted through the contact form on <a href="https://${SITE}" style="color:${C.ink2};text-decoration:underline;text-decoration-color:${C.lilac}">${SITE}</a> · ${esc(sentAt)}</p>
            </td></tr>

            <!-- the sender -->
            <tr><td class="ev-pad" style="padding:20px 40px 0">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line}">${rows.map(([l, v], i) => row(l, v, i === rows.length - 1)).join('')}
              </table>
            </td></tr>

            <!-- the message -->
            <tr><td class="ev-pad" style="padding:28px 40px 0">
              <p style="margin:0 0 10px;font-family:${BODY};font-size:12px;line-height:20px;letter-spacing:.06em;text-transform:uppercase;color:${C.mute}">Message</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
                <td width="3" bgcolor="${C.violet}" style="width:3px;background:${C.violet};border-radius:3px;font-size:0;line-height:0">&nbsp;</td>
                <td bgcolor="${C.soft}" style="padding:20px 22px;background:${C.soft};border-radius:0 12px 12px 0;font-family:${BODY};font-size:15px;line-height:25px;color:${C.navy};word-break:break-word">${paragraphs(d.message)}</td>
              </tr></table>
            </td></tr>

            <!-- reply -->
            <tr><td class="ev-pad" style="padding:32px 40px 40px">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                <td bgcolor="${C.navy}" style="border-radius:999px;background:${C.navy}">
                  <a href="mailto:${esc(d.email)}?subject=${reSubject}" style="display:inline-block;padding:13px 26px;font-family:${BODY};font-size:14px;font-weight:600;line-height:18px;color:#FFFFFF;text-decoration:none;border-radius:999px">Reply to ${esc(first)}</a>
                </td>
              </tr></table>
              <p style="margin:14px 0 0;font-family:${BODY};font-size:13px;line-height:20px;color:${C.mute}">Or simply reply to this email: it goes straight to ${esc(d.email)}.</p>
            </td></tr>
          </table>
        </td></tr>

        <!-- footer -->
        <tr><td class="ev-pad" align="center" style="padding:28px 40px 0">
          <p style="margin:0;font-family:${HEAD};font-size:13px;font-weight:700;letter-spacing:.22em;color:${C.navy}">EVERA</p>
          <p style="margin:6px 0 0;font-family:${BODY};font-size:13px;line-height:20px;color:${C.ink2}">Your AI medical assistant</p>
          <p style="margin:14px 0 0;font-family:${BODY};font-size:12px;line-height:18px;color:${C.mute}">This notification was sent automatically by the contact form on <a href="https://${SITE}" style="color:${C.mute}">${SITE}</a>.</p>
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
}

function contactText(d, sentAt) {
  return [
    'EVERA — New contact message',
    `Submitted through the contact form on ${SITE} · ${sentAt}`, '',
    `Name:    ${d.name}`, `Email:   ${d.email}`,
    d.phone ? `Phone:   ${d.phone}` : null, d.subject ? `Subject: ${d.subject}` : null, '',
    'Message', '-------', d.message, '',
    `Reply to this email to answer ${d.name} directly.`,
  ].filter((l) => l !== null).join('\n');
}

/** The message Nodemailer sends: subject, plain text, HTML and the embedded logo (exported for testing). */
export function buildContactEmail(d, date = new Date()) {
  const sentAt = when(date);
  return {
    subject: oneLine(d.subject ? `Website contact: ${d.subject}` : `Website contact from ${d.name}`).slice(0, 200),
    text: contactText(d, sentAt),
    html: contactHtml(d, sentAt),
    attachments: [{ filename: 'evera.png', path: LOGO_PATH, cid: LOGO_CID, contentDisposition: 'inline' }],
  };
}

/** Sends one contact-form message to EMAIL_TO, with the visitor as Reply-To. Throws if the SMTP server refuses it. */
export async function sendContactEmail(d) {
  return getTransporter().sendMail({
    from: { name: 'Evera Website', address: env('EMAIL_USER') },
    to: env('EMAIL_TO'),
    replyTo: { name: oneLine(d.name), address: d.email },
    ...buildContactEmail(d),
  });
}
