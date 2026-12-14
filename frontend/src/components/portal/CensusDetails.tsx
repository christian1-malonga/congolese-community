import { cn } from '@/lib/utils';
import type { CensusData } from '@/types';
import { censusAnswers } from './censusFields';
import { Panel, PanelTitle } from './PortalUI';

/** Every answer of a census form, section by section. */
export const CensusDetails = ({ census }: { census: CensusData }) => (
  <>
    {censusAnswers(census).map((section) => (
      <Panel key={section.title} className="text-left">
        <PanelTitle title={section.title} />
        <dl className="grid gap-x-8 gap-y-5 px-5 pb-6 sm:grid-cols-2 md:px-6 xl:grid-cols-3">
          {section.answers.map(({ field, label, value }) => (
            <div key={field} className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className={cn('mt-0.5 break-words text-sm', value ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{value || 'Non renseigné'}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    ))}
  </>
);
