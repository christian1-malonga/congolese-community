import { useEffect, useState } from 'react';
import type { PendingAccount } from '@/api/api';
import { monthKey } from '@/components/portal/labels';
import { DuesStartPicker } from './DuesStartPicker';
import { FormDialog } from './ManagerKit';

/** Approving an account also decides from which month this person owes dues. */
export const ApproveAccountDialog = ({ account, saving, onClose, onApprove }: { account: PendingAccount | null; saving: boolean; onClose: () => void; onApprove: (duesStart: string) => void }) => {
  const [start, setStart] = useState(monthKey());
  useEffect(() => { if (account) setStart(monthKey()); }, [account]);

  const record = account?.census_record;
  const name = record ? `${record.first_name} ${record.last_name}` : account?.email;
  return (
    <FormDialog
      open={Boolean(account)}
      title={`Approuver ${name ?? ''}`}
      description="À partir de quel mois cette personne doit-elle payer sa cotisation ? Nouvel étudiant : ce mois-ci. Ancien étudiant : le premier mois qu’il n’a pas encore payé."
      submitLabel="Approuver le compte"
      saving={saving}
      onClose={onClose}
      onSubmit={() => onApprove(start)}
    >
      <div className="min-w-0 sm:col-span-2"><DuesStartPicker id="approve-dues-start" value={start} onChange={setStart} monthlyFee={account?.monthly_fee} /></div>
    </FormDialog>
  );
};
