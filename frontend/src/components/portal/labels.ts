export const opportunityTypeLabels: Record<string, string> = {
  job: 'Emploi', internship: 'Stage', scholarship: 'Bourse', project: 'Projet', other: 'Autre',
};

export const positionLabels: Record<string, string> = {
  presidency: 'Présidence', secretariat: 'Secrétariat', treasury: 'Trésorerie', social: 'Social',
  culture: 'Culture', media: 'Médias', sport: 'Sport',
};

export const censusStatusLabels: Record<string, string> = { student: 'Étudiant(e)', worker: 'Travailleur(se)' };

export const genderLabels: Record<string, string> = { Male: 'Masculin', Female: 'Féminin' };

/** Formats a date-only API value without shifting it across time zones. */
export const formatDate = (value?: string | null, fallback = 'Non renseignée') =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : fallback;

export const formatMonth = (value: string) =>
  new Date(`${value.slice(0, 7)}-01T00:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

/** The API sends money as text such as "200.00". */
export const formatAmount = (value: number | string) => Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 2 });
