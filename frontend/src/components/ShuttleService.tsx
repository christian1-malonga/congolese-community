import React from 'react';
import { HiClipboardCheck, HiClock, HiLocationMarker } from 'react-icons/hi';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const ShuttleService = ({ service }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-congo-blue/10 flex items-center justify-center">
          <HiClipboardCheck className="w-6 h-6 text-congo-blue" />
        </div>
        <div>
          <h4 className="text-xl font-heading font-bold text-foreground">
            Routes, Stops & Timetables
          </h4>
          <p className="text-sm text-muted-foreground">Select a region to view specific shuttle details</p>
        </div>
      </div>

      <Tabs defaultValue={`tab-0`} className="w-full">
        <div className="overflow-x-auto pb-2 no-scrollbar">
          <TabsList className="inline-flex w-auto bg-muted/50 p-1 mb-4">
            {service.steps.map((route, index) => (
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

        {service.steps.map((route, index) => {
          const routeType = route.points.find(p => p.startsWith('**Route Type:**'))?.replace('**Route Type:** ', '');
          const stopsRaw = route.points.find(p => p.startsWith('**Stops:**'))?.replace('**Stops:** ', '');
          const stops = stopsRaw?.split('->').map(s => s.trim());
          
          const timetableSections = [
            { label: 'Weekdays', key: '- **Weekdays:' },
            { label: 'Saturday', key: '- **Saturday:' },
            { label: 'Sunday', key: '- **Sunday:' },
            { label: 'Campus -> City', key: '- **Campus ->' },
            { label: 'City -> Campus', key: '- **' } // Fallback for Kyrenia/Famagusta style
          ].map(section => {
             const found = route.points.find(p => p.startsWith(section.key));
             if (!found) return null;
             
             // Extract times: handle both comma and semicolon separators
             const timesRaw = found.split(':**')[1] || found.split(':**')[0];
             const times = timesRaw.split(/[,;]/).map(t => t.trim()).filter(Boolean);
             
             return { label: section.label, times };
          }).filter(Boolean);

          return (
            <TabsContent key={index} value={`tab-${index}`} className="mt-0 focus-visible:ring-0">
              <div className="grid lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                {/* Route Info & Stops */}
                <Card className="lg:col-span-2 border-border/50 shadow-sm overflow-hidden">
                  <CardHeader className="bg-muted/30 pb-4">
                    <CardTitle className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-2">
                        <HiLocationMarker className="text-congo-red" />
                        {route.title}
                      </div>
                      {routeType && <Badge variant="outline" className="font-normal">{routeType}</Badge>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="relative pl-6 border-l-2 border-dashed border-muted-foreground/20 space-y-4">
                      {stops?.map((stop, i) => (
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
                      Timetable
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
                    {timetableSections.length === 0 && (
                      <p className="text-sm text-muted-foreground italic">Refer to official NEU app for real-time updates.</p>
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
