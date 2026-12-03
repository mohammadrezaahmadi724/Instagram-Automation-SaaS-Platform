'use client';

import { Button, FormField, Input, Textarea } from '@directora/ui';
import { useState } from 'react';

export function ContactForm() {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    setError('');
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, contact, subject, message, website }),
    });
    setPending(false);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? 'ارسال ممکن نشد');
      return;
    }
    setDone(true);
  }

  if (done) {
    return <p className="text-success">پیام شما ثبت شد. به‌زودی پاسخ می‌دهیم.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
      />
      <FormField id="name" label="نام">
        {(props) => <Input {...props} value={name} onChange={(e) => setName(e.target.value)} />}
      </FormField>
      <FormField id="contact" label="موبایل یا ایمیل">
        {(props) => (
          <Input {...props} dir="ltr" value={contact} onChange={(e) => setContact(e.target.value)} />
        )}
      </FormField>
      <FormField id="subject" label="موضوع">
        {(props) => <Input {...props} value={subject} onChange={(e) => setSubject(e.target.value)} />}
      </FormField>
      <FormField id="message" label="پیام">
        {(props) => (
          <Textarea {...props} rows={6} value={message} onChange={(e) => setMessage(e.target.value)} />
        )}
      </FormField>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="button" loading={pending} onClick={() => void submit()}>
        ارسال
      </Button>
    </div>
  );
}