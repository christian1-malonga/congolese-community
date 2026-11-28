// frontend/src/pages/DepartmentDetailPage.tsx
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next'; // Added useEffect and useState
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { HiAcademicCap, HiX } from 'react-icons/hi';
import { faculties, facultyIcons } from './FacultiesPage'; // Import faculties and facultyIcons

type Faculty = (typeof faculties)[number];
type Department = Faculty['departments'][number];

const DefaultIcon = HiAcademicCap;

const DepartmentDetailPage: React.FC = () => {
  const { t } = useTranslation();
  const { departmentId } = useParams<{ departmentId: string }>();
  const navigate = useNavigate();
  const [department, setDepartment] = useState<Department | null>(null); // Use 'any' for now, or define a proper Department interface if different from api.ts
  const [faculty, setFaculty] = useState<Faculty | null>(null);


  useEffect(() => {
    if (departmentId) {
      // Find the department and its parent faculty
      let foundDepartment = null;
      let foundFaculty = null;
      for (const f of faculties) {
        foundDepartment = f.departments.find(
          (d) => d.id === Number(departmentId)
        );
        if (foundDepartment) {
          foundFaculty = f;
          break;
        }
      }

      setDepartment(foundDepartment);
      setFaculty(foundFaculty);
    }
  }, [departmentId]);

  if (!department) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">{t('home.department_detail_page.not_found_title')}</h1>
          <Button onClick={() => navigate('/faculties')}>{t('home.department_detail_page.go_back_button')}</Button>
        </div>
      </div>
    );
  }

  const IconComponent = facultyIcons[faculty?.icon || 'education'] || DefaultIcon; // Fallback to education icon if faculty icon not found

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section - Blue Band */}
      <section className="bg-hero py-20 lg:py-28">
        <div className="section-container text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
            <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
              {department.name} {/* Use actual department name */}
            </h1>
            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {department.description} {/* Use actual department description */}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Back Button */}
      <section className="py-6 bg-secondary/30 border-b border-border">
        <div className="section-container">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
              <HiX className="w-5 h-5 rotate-45" /> {t('home.department_detail_page.back_button')}
            </button>
            <div className="w-16 h-16 rounded-2xl bg-congo-blue/10 flex items-center justify-center">
              <IconComponent className="w-8 h-8 text-congo-blue" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="section-container py-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center p-8 bg-card rounded-lg shadow-sm"
        >
          <h2 className="text-2xl font-bold text-foreground mb-4">
            {t('home.department_detail_page.no_info_title')}
          </h2>
          <p className="text-muted-foreground">
            {t('home.department_detail_page.no_info_description')}
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default DepartmentDetailPage;

export { DepartmentDetailPage };
