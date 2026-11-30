const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9\s\-()]{7,20}$/;

// Text only: control characters removed (line breaks kept only where `multiline`), trimmed, capped at `max`
const clean = (v, max, multiline = false) => {
  if (typeof v !== 'string') return '';
  const s = multiline
    ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    : v.replace(/[\u0000-\u001F\u007F]+/g, ' ');
  return s.trim().slice(0, max);
};

export function validateContact(body = {}) {
  const data = {
    name: clean(body.name, 100),
    email: clean(body.email, 200).toLowerCase(),
    phone: clean(body.phone, 30),
    subject: clean(body.subject, 150),
    message: clean(body.message, 3000, true),
  };
  const errors = {};
  if (data.name.length < 2) errors.name = 'Enter your name.';
  if (!EMAIL.test(data.email)) errors.email = 'Enter an email address like name@example.com.';
  if (data.phone && !PHONE.test(data.phone)) errors.phone = 'Enter a phone number like +971 50 123 4567.';
  if (data.message.length < 10) errors.message = 'Write at least 10 characters so we know how to help.';
  return { data, errors };
}

// Honeypot: the hidden "website" field is empty for real people
export const isBot = (body = {}) => typeof body.website === 'string' && body.website.trim() !== '';

export function validateNewsletter(body = {}) {
  const data = { email: clean(body.email, 200).toLowerCase() };
  const errors = {};
  if (!EMAIL.test(data.email)) errors.email = 'Enter an email address like name@example.com.';
  return { data, errors };
}
