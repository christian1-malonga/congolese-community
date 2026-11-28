import React from 'react';
import { useTranslation } from 'react-i18next';

const PrivacyPolicyPage: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-4">{t('privacy.title')}</h1>
      <p className="mb-4">
        {t('privacy.placeholder')}
      </p>
    </div>
  );
};

export default PrivacyPolicyPage;
