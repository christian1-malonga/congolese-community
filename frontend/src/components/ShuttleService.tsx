import React from 'react';
import { useTranslation } from 'react-i18next';
import { HiClipboardCheck, HiClock, HiExclamationCircle, HiLocationMarker } from 'react-icons/hi';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const routeIds = [
  'nicosia',
  'kizilbas',
  'lefkosa_gonyeli',
  'lefkosa_yenikent_gonyeli',
  'lefkosa_yenikent',
  'kyrenia',
  'guzelyurt',
  'famagusta',
];

const timetableKeys = [
  { labelKey: 'weekdays', valueKey: 'weekday' },
  { labelKey: 'saturday', valueKey: 'saturday' },
  { labelKey: 'sunday', valueKey: 'sunday' },
  { labelKey: 'campus_to_city', valueKey: 'c_to_city' },
  { labelKey: 'city_to_campus', valueKey: 'city_to_campus' },
];

const ShuttleService = () => {
  const { t, i18n } = useTranslation();

  const routes = routeIds.map(id => ({
    id,
    key: 'services.shuttle.' + id,
    title: t('services.shuttle.' + id + '.title'),
    type: t('services.shuttle.' + id + '.type'),
    stops: t('services.shuttle.' + id + '.stops', { returnObjects: true }),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-congo-blue/10 flex items-center justify-center">
          <HiClipboardCheck className="w-6 h-6 text-congo-blue" />
        </div>
        <div>
          <h4 className="text-xl font-heading font-bold text-foreground">
            {t('services.shuttle.title')}
          </h4>
          <p className="text-sm text-muted-foreground">{t('services.shuttle.description')}</p>
        </div>
      </div>

      <Tabs defaultValue={`tab-0`} className="w-full">
        <div className="overflow-x-auto pb-2 no-scrollbar">
          <TabsList className="inline-flex w-auto bg-muted/50 p-1 mb-4">
            {routes.map((route, index) => (
              <TabsTrigger
                key={index}
                value={`tab-${index}`}
                className="px-6 py-2 rounded-md data-[state=active]:bg-primary data-[state=active]:text-primary-foreground transition-all"
              >
                {route.title.split('(')[0].replace('SHUTTLE', '').replace('REGION', '').trim()}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {routes.map((route, index) => {
          const rkey = route.key;
          const routeTypeRaw = t(rkey + '.type');
          const stops = route.stops && Array.isArray(route.stops) ? route.stops : [];

          const timetableSections = timetableKeys
            .map(section => {
              const fullKey = rkey + '.' + section.valueKey;
              if (!i18n.exists(fullKey)) return null;
              const times = t(fullKey);
              if (!times || times === section.valueKey) return null;
              const timeArr = typeof times === 'string'
                ? times.split(/[,;]/).map(s => s.trim()).filter(Boolean)
                : [];
              if (timeArr.length === 0) return null;
              return { label: t('services.shuttle.' + section.labelKey), times: timeArr };
            })
            .filter(Boolean);

          const sundayValue = i18n.exists(rkey + '.sunday') ? String(t(rkey + '.sunday', { defaultValue: '' })).trim() : '';
          const hasSunday = sundayValue.length > 0 && sundayValue !== 'sunday';

          return (
            <TabsContent key={index} value={`tab-${index}`} className="mt-0 focus-visible:ring-0">
              <div className="grid lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                {/* Route Info & Stops */}
                <Card className="lg:col-span-2 border-border/50 shadow-sm overflow-hidden">
                  <CardHeader className="bg-muted/30 pb-4">
                    <CardTitle className="flex flex-wrap items-center justify-between text-lg gap-2">
                      <div className="flex items-center gap-2">
                        <HiLocationMarker className="text-congo-red" />
                        {route.title}
                      </div>
                      <div className="flex items-center gap-2">
                        {!hasSunday && (
                          <Badge variant="destructive" className="bg-congo-red/10 text-congo-red border-congo-red/30 hover:bg-congo-red/20 font-medium">
                            Ne fonctionne pas le dimanche
                          </Badge>
                        )}
                        {routeTypeRaw && <Badge variant="outline" className="font-normal">{routeTypeRaw}</Badge>}
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="relative pl-6 border-l-2 border-dashed border-muted-foreground/20 space-y-4">
                      {stops.map((stop, i) => (
                        <div key={i} className="relative">
                          <div className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 border-background ${i === 0 ? 'bg-congo-green' : i === stops.length - 1 ? 'bg-congo-red' : 'bg-muted-foreground/40'}`} />
                          <p className={`text-sm ${i === 0 || i === stops.length - 1 ? 'font-bold text-foreground' : 'text-muted-foreground'}`}>
                            {stop}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Timetable */}
                <Card className="border-border/50 shadow-sm">
                  <CardHeader className="bg-muted/30 pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <HiClock className="text-congo-yellow" />
                      {t('services.shuttle.timetable')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-6">
                    {timetableSections.map((section, si) => (
                      <div key={si} className="space-y-3">
                        <h5 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                          {section.label}
                        </h5>
                        <div className="grid grid-cols-3 gap-2">
                          {section.times.map((time, ti) => (
                            <div key={ti} className="bg-muted/50 rounded-md py-1.5 px-2 text-center text-xs font-medium tabular-nums border border-border/30">
                              {time}
                            </div>
                          ))}
                        </div>
                        {si < timetableSections.length - 1 && <div className="h-px bg-border/50 pt-3" />}
                      </div>
                    ))}
                    {!hasSunday && (
                      <div className="mt-4 p-3 bg-congo-red/10 rounded-xl border border-congo-red/20 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-congo-red/20 flex items-center justify-center flex-shrink-0">
                          <HiExclamationCircle className="w-5 h-5 text-congo-red" />
                        </div>
                        <p className="text-sm font-medium text-congo-red">
                          {t('services.shuttle.no_sunday_service', 'Ne fonctionne pas le dimanche')}
                        </p>
                      </div>
                    )}
                    {timetableSections.length === 0 && (
                      <p className="text-sm text-muted-foreground italic">{t('services.shuttle.no_timetable')}</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
};

export default ShuttleService;
