import type { CensusData } from '@/types';
import { censusStatusLabels, formatDate, genderLabels } from './labels';

export type CensusField = [keyof CensusData, string, string?];

export const censusSections: Array<{ title: string; fields: CensusField[] }> = [
  {
    title: 'Identité',
    fields: [
      ['first_name', 'Prénom'], ['last_name', 'Nom'], ['post_name', 'Post-nom'], ['gender', 'Genre'],
      ['place_of_birth', 'Lieu de naissance'], ['date_of_birth', 'Date de naissance', 'date'],
    ],
  },
  {
    title: 'Voyage et passeport',
    fields: [['passport_number', 'Numéro du passeport'], ['passport_expiration_date', 'Expiration du passeport', 'date'], ['has_passport_file', 'Copie du passeport'], ['year_of_arrival', 'Date d’arrivée', 'date']],
  },
  {
    title: 'Études et travail',
    fields: [
      ['status', 'Statut'], ['other_status', 'Autre statut'], ['student_number', 'Numéro étudiant'], ['faculty', 'Faculté'],
      ['department', 'Département'], ['level_of_study', 'Niveau d’études'], ['profession', 'Profession'],
    ],
  },
  {
    title: 'Résidence et contact',
    fields: [
      ['email', 'Email'], ['phone_number', 'Téléphone'], ['whatsapp_number', 'WhatsApp'], ['city_of_residence', 'Ville de résidence'],
      ['street_name', 'Avenue / rue'], ['building_name', 'Bâtiment'], ['door_number', 'N° de porte (appartement)'],
      ['home_country_residence', 'Adresse dans le pays d’origine'], ['latitude', 'Latitude'], ['longitude', 'Longitude'],
    ],
  },
  {
    title: 'Santé et contacts d’urgence',
    fields: [
      ['is_ill', 'Problème de santé déclaré'], ['illness_type', 'Type de maladie'], ['other_illness', 'Autre problème de santé'],
      ['father_name', 'Nom du père'], ['father_phone', 'Téléphone du père'], ['mother_name', 'Nom de la mère'], ['mother_phone', 'Téléphone de la mère'],
    ],
  },
];

export const STUDY_LEVELS = [
  'Année préparatoire (langue)', 'Licence, 1re année', 'Licence, 2e année', 'Licence, 3e année', 'Licence, 4e année', 'Licence, 5e année ou plus', 'Master', 'Doctorat', 'Autre',
];

export const censusChoices: Partial<Record<keyof CensusData, Record<string, string>>> = {
  gender: genderLabels,
  status: censusStatusLabels,
  level_of_study: Object.fromEntries(STUDY_LEVELS.map((level) => [level, level])),
  illness_type: { diabete: 'Diabète', asthme: 'Asthme', hypertension: 'Hypertension', drepanocytose: 'Drépanocytose', other: 'Autre' },
  city_of_residence: Object.fromEntries(['Lefkoşa', 'Girne', 'Lefke', 'Mağusa', 'Güzelyurt'].map((city) => [city, city])),
};

/** Text shown for one census answer; empty when it was not given. */
export const censusValue = (census: CensusData, field: keyof CensusData, type?: string) => {
  const value = census[field];
  if (field === 'is_ill') return value ? 'Oui' : 'Non';
  if (field === 'has_passport_file') return value ? 'Envoyée' : '';
  if (value === null || value === undefined || value === '') return '';
  return censusChoices[field]?.[String(value)] ?? (type === 'date' ? formatDate(String(value)) : String(value));
};

const studentOnly: Array<keyof CensusData> = ['student_number', 'faculty', 'department', 'level_of_study'];
const optional: Array<keyof CensusData> = ['other_status', 'latitude', 'longitude'];

/** A student is not asked for a profession, nor a worker for a faculty. */
const concerns = (census: Partial<CensusData>, field: keyof CensusData) => {
  if (field === 'profession') return census.status !== 'student';
  if (studentOnly.includes(field)) return census.status !== 'worker';
  if (field === 'illness_type') return Boolean(census.is_ill);
  if (field === 'other_illness') return Boolean(census.is_ill) && census.illness_type === 'other';
  return true;
};

/** The questions a member can change in the form. The copy of the passport is sent apart. */
export const censusQuestions = (census: Partial<CensusData>) =>
  censusSections.map(({ title, fields }) => ({ title, fields: fields.filter(([field]) => field !== 'has_passport_file' && concerns(census, field)) }));

/** The questions that concern this person, for reading and printing. */
export const censusAnswers = (census: CensusData) =>
  censusSections.map(({ title, fields }) => ({
    title,
    answers: fields
      .filter(([field]) => concerns(census, field) && (!optional.includes(field) || Boolean(census[field])))
      .map(([field, label, type]) => ({ field, label, value: censusValue(census, field, type) })),
  }));

/** Whole days until the passport expires, from local midnight to local midnight. */
export const passportDaysLeft = (expiration?: string | null) => {
  if (!expiration) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((new Date(`${expiration}T00:00:00`).getTime() - today.getTime()) / 86_400_000);
};
