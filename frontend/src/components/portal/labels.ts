export const opportunityTypeLabels: Record<string, string> = {
  job: 'Emploi', internship: 'Stage', scholarship: 'Bourse', project: 'Projet', other: 'Autre',
};

export const eventCategoryLabels: Record<string, string> = {
  cultural: 'Culture', academic: 'Études', social: 'Social', sports: 'Sport', other: 'Autre',
};

export const positionLabels: Record<string, string> = {
  presidency: 'Présidence', secretariat: 'Secrétariat', treasury: 'Trésorerie', social: 'Social',
  culture: 'Culture', media: 'Médias', sport: 'Sport',
};

export const censusStatusLabels: Record<string, string> = { student: 'Étudiant(e)', worker: 'Travailleur(se)' };

export const genderLabels: Record<string, string> = { Male: 'Masculin', Female: 'Féminin' };

/** Today as « 2026-12-31 », in local time. */
export const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/** Formats a date-only API value without shifting it across time zones. */
export const formatDate = (value?: string | null, fallback = 'Non renseignée') =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : fallback;

export const formatMonth = (value: string) =>
  new Date(`${value.slice(0, 7)}-01T00:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

/** The API sends money as text such as "200.00". */
export const formatAmount = (value: number | string) => Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 2 });

/** How a bank-transfer receipt stands, with the colour of its badge. */
export const claimStatus: Record<'pending' | 'confirmed' | 'rejected', { label: string; tone: 'yellow' | 'green' | 'red' }> = {
  pending: { label: 'En attente', tone: 'yellow' },
  confirmed: { label: 'Confirmé', tone: 'green' },
  rejected: { label: 'Refusé', tone: 'red' },
};

export const formatFileSize = (bytes: number) =>
  bytes >= 1e6 ? `${(bytes / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo` : `${Math.max(1, Math.round(bytes / 1e3))} Ko`;
