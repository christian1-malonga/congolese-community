import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { HiAcademicCap, HiX, HiMail } from 'react-icons/hi';

export interface Department {
  name: string;
  description: string;
  head: string;
  email: string;
}

interface DepartmentDetailModalProps {
  department: Department;
  onClose: () => void;
}

export const DepartmentDetailModal = ({ department, onClose }: DepartmentDetailModalProps) => {
  const { t } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-card rounded-2xl shadow-xl max-w-lg w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-primary p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-primary-foreground/10 flex items-center justify-center">
                <HiAcademicCap className="w-8 h-8 text-primary-foreground" />
              </div>
              <div>
                <h2 className="text-xl font-heading font-bold text-primary-foreground">{department.name}</h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-primary-foreground/10 flex items-center justify-center hover:bg-primary-foreground/20 transition-colors"
            >
              <HiX className="w-5 h-5 text-primary-foreground" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-6">
            <h3 className="font-heading font-bold text-foreground mb-2">{t('faculties.modal.description')}</h3>
            <p className="text-muted-foreground leading-relaxed">{department.description}</p>
          </div>

          <div className="mb-6">
            <h3 className="font-heading font-bold text-foreground mb-3">{t('faculties.modal.direction')}</h3>
            <div className="bg-secondary/50 rounded-xl p-4">
              <p className="font-medium text-foreground mb-2">{department.head}</p>
              <div className="space-y-2">
                <a
                  href={`mailto:${department.email}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-congo-blue transition-colors text-sm"
                >
                  <HiMail className="w-4 h-4" />
                  {department.email}
                </a>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
