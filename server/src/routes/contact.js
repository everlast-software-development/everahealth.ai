import { Router } from 'express';
import crypto from 'node:crypto';
import { validateContact, isBot } from '../lib/validate.js';
import { insert } from '../lib/store.js';
import { sendContactEmail } from '../lib/mailer.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    if (isBot(req.body)) return res.status(201).json({ ok: true });

    const { data, errors } = validateContact(req.body);
    if (Object.keys(errors).length) {
      return res.status(422).json({ message: 'Check the highlighted fields.', errors });
    }

    const id = crypto.randomUUID();
    await insert('messages', { id, ...data, createdAt: new Date().toISOString() });

    // The visitor sees "Message sent" only once the SMTP server has accepted the email
    try {
      await sendContactEmail(data);
    } catch (err) {
      console.error(`Contact email ${id} not sent: ${err.message}`);
      return res.status(502).json({
        message: 'We couldn’t send your message right now. Please try again in a few minutes.',
      });
    }

    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
