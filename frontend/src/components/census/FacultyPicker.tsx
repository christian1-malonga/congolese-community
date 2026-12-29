import { useEffect, useState, type ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { getFaculties, type Faculty } from '@/api/api';

const OTHER = '__other__';

interface FacultyPickerProps {
  faculty: string;
  department: string;
  onChange: (value: { faculty?: string; department?: string }) => void;
  /** The message shown under the name of a field that is still empty. */
  problem?: (id: string) => ReactNode;
}

/** Faculty and department chosen from the list kept in the admin, with a free answer when one is missing. */
export function FacultyPicker({ faculty, department, onChange, problem }: FacultyPickerProps) {
  const [faculties, setFaculties] = useState<Faculty[] | null>(null);
  const [otherFaculty, setOtherFaculty] = useState(false);
  const [otherDepartment, setOtherDepartment] = useState(false);

  useEffect(() => {
    getFaculties().then(setFaculties).catch(() => setFaculties([]));
  }, []);

  const hasList = !!faculties && faculties.length > 0;
  const chosen = faculties?.find((item) => item.name === faculty);
  // An answer typed earlier, or a list that failed to load, stays a free answer.
  const facultyIsOther = faculties !== null && (!hasList || otherFaculty || (!!faculty && !chosen));
  const departmentIsOther =
    facultyIsOther || otherDepartment || (!!department && !!chosen && !chosen.departments.some((item) => item.name === department));

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="faculty">Faculté <span className="text-congo-red">*</span></Label>
        {problem?.('faculty')}
        {faculties === null && <Input className="h-11" id="faculty" disabled placeholder="Chargement de la liste…" />}
        {hasList && (
          <Select
            value={facultyIsOther ? OTHER : faculty}
            onValueChange={(value) => {
              const other = value === OTHER;
              setOtherFaculty(other);
              setOtherDepartment(false);
              onChange({ faculty: other ? '' : value, department: '' });
            }}
          >
            <SelectTrigger id="faculty" className="h-11"><SelectValue placeholder="Choisissez votre faculté" /></SelectTrigger>
            <SelectContent className="max-h-80">
              {faculties.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}
              <SelectItem value={OTHER}>Autre, pas dans la liste</SelectItem>
            </SelectContent>
          </Select>
        )}
        {facultyIsOther && (
          <Input
            className="h-11"
            id={hasList ? 'faculty-other' : 'faculty'}
            placeholder="Nom de votre faculté"
            value={faculty}
            onChange={(event) => onChange({ faculty: event.target.value })}
          />
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="department">Département <span className="text-congo-red">*</span></Label>
        {problem?.('department')}
        {chosen && !facultyIsOther ? (
          <Select
            value={departmentIsOther ? OTHER : department}
            onValueChange={(value) => {
              const other = value === OTHER;
              setOtherDepartment(other);
              onChange({ department: other ? '' : value });
            }}
          >
            <SelectTrigger id="department" className="h-11"><SelectValue placeholder="Choisissez votre département" /></SelectTrigger>
            <SelectContent className="max-h-80">
              {chosen.departments.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}
              <SelectItem value={OTHER}>Autre, pas dans la liste</SelectItem>
            </SelectContent>
          </Select>
        ) : (
          !facultyIsOther && <Input className="h-11" id="department" disabled placeholder="Choisissez d’abord votre faculté" />
        )}
        {departmentIsOther && (
          <Input
            className="h-11"
            id={chosen && !facultyIsOther ? 'department-other' : 'department'}
            placeholder="Nom de votre département"
            value={department}
            onChange={(event) => onChange({ department: event.target.value })}
          />
        )}
      </div>
    </>
  );
}
