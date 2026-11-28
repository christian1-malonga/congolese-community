import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { HiAcademicCap, HiX, HiMail, HiPhone } from 'react-icons/hi';
import { Button } from '@/components/ui/button';
import { DepartmentDetailModal, Department } from '@/components/DepartmentDetailModal'; // Import Department interface

// Re-import faculties and facultyIcons from FacultiesPage for now,
// ideally these would come from a shared data source or API.
import { faculties as allFaculties, facultyIcons } from './FacultiesPage';

const FacultyDepartmentsPage = () => {
  const { t } = useTranslation();
  const { facultyId } = useParams<{ facultyId: string }>();
  const navigate = useNavigate();


  const faculty = allFaculties.find(f => f.id === Number(facultyId));

  if (!faculty || !faculty.departments || faculty.departments.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">{t('home.faculty_departments_page.not_found_title')}</h1>
          <Button onClick={() => navigate('/faculties')}>{t('home.faculty_departments_page.go_back_button')}</Button>
        </div>
      </div>
    );
  }

  const IconComponent = facultyIcons[faculty.icon] || HiAcademicCap;

  return (
    <div className="min-h-screen bg-background">
        {/* Hero Section */}
        <section className="bg-hero py-20 lg:py-28">
          <div className="section-container text-center">
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                      >
                        <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
                          <h1 className="text-4xl lg:text-5xl font-heading font-bold text-primary-foreground mb-4">
                            {faculty.name}
                          </h1>            <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
              {faculty.description}
            </p>
            {/* Display the faculty type in the hero section for consistency */}
            <p className="text-primary-foreground/90 font-semibold max-w-2xl mx-auto text-xl">
              {t(`faculties.filters.${faculty.type}`)}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Back to Faculties Button and Faculty Icon */}
      <section className="py-6 bg-secondary/30 border-b border-border">
        <div className="section-container">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <button onClick={() => navigate('/faculties')} className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
              <HiX className="w-5 h-5 rotate-45" /> {t('home.faculty_departments_page.back_button')}
            </button>
            <div className="w-16 h-16 rounded-2xl bg-congo-blue/10 flex items-center justify-center">
              <IconComponent className="w-8 h-8 text-congo-blue" />
            </div>
          </div>
        </div>
      </section>

      {/* Main content area for departments */}
      <div className="section-container py-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {faculty.departments.map((dept, index) => (
            <motion.div
              key={index}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-card rounded-xl shadow-card border border-border p-6 cursor-pointer card-hover group text-center"
              onClick={() => navigate(`/departments/${dept.id}`)}
            >
              <div className="w-16 h-16 rounded-2xl bg-congo-blue/10 flex items-center justify-center mx-auto mb-4 group-hover:bg-congo-blue group-hover:text-primary-foreground transition-all duration-300">
                <HiAcademicCap className="w-8 h-8 text-congo-blue group-hover:text-primary-foreground transition-colors" />
              </div>
              <h3 className="font-heading font-bold text-foreground mb-2 group-hover:text-congo-blue transition-colors">
                {dept.name}
              </h3>
              <p className="text-muted-foreground text-sm line-clamp-2">
                {dept.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div> {/* Close the section-container div */}


    </div>
  );
};

export default FacultyDepartmentsPage;