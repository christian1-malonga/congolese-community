import React from 'react';
import { HiClipboardCheck } from 'react-icons/hi';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const ShuttleService = ({ service }) => {
  return (
    <div>
      <h4 className="flex items-center gap-2 text-lg font-heading font-bold text-foreground mb-4">
        <HiClipboardCheck className="w-5 h-5 text-congo-blue" />
        Routes, Stops & Timetables
      </h4>
      <Accordion type="single" collapsible className="w-full">
        {service.steps.map((route, index) => {
          const routeType = route.points.find(p => p.startsWith('**Route Type:**'))?.replace('**Route Type:** ', '');
          const stops = route.points.find(p => p.startsWith('**Stops:**'))?.replace('**Stops:** ', '').split(' -> ');
          const timetablePoints = route.points.filter(p => p.startsWith('- **'));

          const weekdaysTimetable = timetablePoints
            .filter(p => p.startsWith('- **Weekdays:'))
            .flatMap(item => item.replace('- **Weekdays:** ', '').split(';').map(t => t.trim()))
            .filter(Boolean);

          const saturdayTimetable = timetablePoints
            .filter(p => p.startsWith('- **Saturday:'))
            .flatMap(item => item.replace('- **Saturday:** ', '').split(';').map(t => t.trim()))
            .filter(Boolean);

          const sundayTimetable = timetablePoints
            .filter(p => p.startsWith('- **Sunday:'))
            .flatMap(item => item.replace('- **Sunday:** ', '').split(';').map(t => t.trim()))
            .filter(Boolean);

          return (
            <AccordionItem key={index} value={`item-${index}`}>
              <AccordionTrigger className="text-xl font-heading font-bold text-foreground hover:no-underline px-4 py-3">
                {route.title}
              </AccordionTrigger>
              <AccordionContent className="p-4 border rounded-lg shadow-sm bg-background">
                <div className="space-y-4">
                  {routeType && (
                    <p><strong>Route Type:</strong> {routeType}</p>
                  )}
                  {stops && stops.length > 0 && (
                    <div>
                      <p className="font-bold mb-1">Stops:</p>
                      <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-2"> {/* Changed to space-y-2 */}
                        {stops.map((stop, i) => (
                          <li key={i}>{stop.trim()}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(weekdaysTimetable.length > 0 || saturdayTimetable.length > 0 || sundayTimetable.length > 0) && (
                    <div>
                      <p className="font-bold mb-2">Timetable:</p>
                      <Accordion type="single" collapsible className="w-full pl-4">
                        {weekdaysTimetable.length > 0 && (
                          <AccordionItem value={`item-${index}-weekdays`}>
                            <AccordionTrigger className="font-semibold py-2">Weekdays</AccordionTrigger>
                            <AccordionContent className="pb-2">
                              <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-2 flex flex-col"> {/* Changed to space-y-2 */}
                                {weekdaysTimetable.map((time, i) => (
                                  <li key={i} className="block">{time}</li>
                                ))}
                              </ul>
                            </AccordionContent>
                          </AccordionItem>
                        )}
                        {saturdayTimetable.length > 0 && (
                          <AccordionItem value={`item-${index}-saturday`}>
                            <AccordionTrigger className="font-semibold py-2">Saturday</AccordionTrigger>
                            <AccordionContent className="pb-2">
                              <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-2 flex flex-col"> {/* Changed to space-y-2 */}
                                {saturdayTimetable.map((time, i) => (
                                  <li key={i} className="block">{time}</li>
                                ))}
                              </ul>
                            </AccordionContent>
                          </AccordionItem>
                        )}
                        {sundayTimetable.length > 0 && (
                          <AccordionItem value={`item-${index}-sunday`}>
                            <AccordionTrigger className="font-semibold py-2">Sunday</AccordionTrigger>
                            <AccordionContent className="pb-2">
                              <ul className="list-disc list-inside text-muted-foreground ml-4 space-y-2 flex flex-col"> {/* Changed to space-y-2 */}
                                {sundayTimetable.map((time, i) => (
                                  <li key={i} className="block">{time}</li>
                                ))}
                              </ul>
                            </AccordionContent>
                          </AccordionItem>
                        )}
                      </Accordion>
                    </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
};

export default ShuttleService;
