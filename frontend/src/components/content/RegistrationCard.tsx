import { useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { useTranslation } from 'react-i18next';
import { HiCheckCircle, HiUserGroup } from 'react-icons/hi';
import { getEventRegistration, registerForEvent, unregisterFromEvent, type Event, type EventRegistrationState } from '@/api/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const requestError = (error: unknown) => {
  const data = isAxiosError<{ detail?: string; email?: string[] }>(error) ? error.response?.data : undefined;
  return data?.detail || data?.email?.[0];
};

/** « Je participe », for the events to come. */
export const RegistrationCard = ({ event }: { event: Event }) => {
  const { t } = useTranslation();
  const [state, setState] = useState<EventRegistrationState | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    getEventRegistration(event.id).then((result) => { if (active) setState(result); }).catch(() => { if (active) setState(null); });
    return () => { active = false; };
  }, [event.id]);

  const run = async (request: () => Promise<EventRegistrationState & { detail?: string }>, success: string, failure: string) => {
    setBusy(true);
    setMessage('');
    try {
      const result = await request();
      setState(result);
      setOpen(false);
      setMessage(result.detail || success);
    } catch (error: unknown) {
      setMessage(requestError(error) || failure);
    } finally {
      setBusy(false);
    }
  };

  const submit = (submission: FormEvent<HTMLFormElement>) => {
    submission.preventDefault();
    void run(() => registerForEvent(event.id, form), t('content_detail.registered_thanks'), t('content_detail.registration_failed'));
  };

  const count = state?.registrations_count ?? event.registrations_count;
  const fields = [
    { key: 'name', type: 'text', label: t('content_detail.full_name'), required: true },
    { key: 'email', type: 'email', label: t('content_detail.email'), required: true },
    { key: 'phone', type: 'tel', label: t('content_detail.phone'), required: false },
  ] as const;

  return (
    <section className="rounded-2xl bg-card p-6 shadow-[var(--shadow-card)] sm:p-8">
      <h2 className="text-2xl font-bold">{t('content_detail.take_part')}</h2>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><HiUserGroup className="h-5 w-5 text-congo-blue" />{t('content_detail.registered_count', { count })}{event.capacity ? ` / ${event.capacity}` : ''}</p>
      {state?.registered ? (
        <div className="mt-4 space-y-3">
          <p className="flex items-center gap-2 font-semibold text-green-800"><HiCheckCircle className="h-6 w-6 shrink-0" />{t('content_detail.you_are_registered')}</p>
          {state.registration && <Button variant="outline" disabled={busy} onClick={() => void run(() => unregisterFromEvent(event.id), t('content_detail.registration_cancelled'), t('content_detail.sign_in_to_cancel'))}>{t('content_detail.cancel_registration')}</Button>}
        </div>
      ) : (state?.is_full ?? event.is_full) ? (
        <p className="mt-4 font-semibold text-amber-800">{t('content_detail.full')}</p>
      ) : open ? (
        <form onSubmit={submit} className="mt-5 space-y-4">
          {fields.map(({ key, type, label, required }) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={`registration-${key}`}>{label}</Label>
              <Input id={`registration-${key}`} type={type} required={required} value={form[key]} onChange={(change) => setForm({ ...form, [key]: change.target.value })} />
            </div>
          ))}
          <Button type="submit" disabled={busy} className="w-full">{busy ? t('content_detail.saving') : t('content_detail.confirm')}</Button>
        </form>
      ) : (
        <Button className="mt-5 w-full sm:w-auto" onClick={() => setOpen(true)}>{t('content_detail.register')}</Button>
      )}
      {message && <p role="status" className="mt-4 text-sm font-semibold text-congo-blue">{message}</p>}
    </section>
  );
};
