import { useTranslation } from 'react-i18next';

const Index = () => {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <div className="congo-stripe w-24 mx-auto mb-6 rounded-full" />
        <h1 className="mb-4 text-4xl font-bold">{t('not_found.title')}</h1>
        <p className="text-xl text-muted-foreground">{t('not_found.description')}</p>
      </div>
    </div>
  );
};

export default Index;
