import { useRef, useState } from 'react';
import { postJSON } from './api.js';

// Shared state for the contact form.
// `validate(values)` returns { field: message } for anything wrong; nothing is sent until it returns no errors.
export function useSubmit(path, validate) {
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [error, setError] = useState('');
  const [fields, setFields] = useState({});
  const busy = useRef(false); // blocks a second submit before React re-renders the disabled button

  async function submit(values) {
    if (busy.current) return;
    const found = validate ? validate(values) : {};
    if (Object.keys(found).length) {
      setFields(found);
      setError('Check the highlighted fields.');
      setStatus('error');
      return;
    }
    busy.current = true;
    setStatus('sending');
    setError('');
    setFields({});
    try {
      await postJSON(path, values);
      setStatus('done');
    } catch (err) {
      setError(err.message);
      setFields(err.fields || {});
      setStatus('error');
    } finally {
      busy.current = false;
    }
  }

  return { status, error, fields, submit };
}
