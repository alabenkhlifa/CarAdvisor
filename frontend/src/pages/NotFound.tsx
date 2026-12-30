import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="font-display text-8xl text-terracotta mb-4">404</h1>
        <p className="font-body text-2xl text-charcoal mb-8">{t('notFound.title')}</p>
        <Link
          to="/"
          className="font-body text-terracotta hover:text-terracotta/80 underline underline-offset-4 transition-colors text-lg"
        >
          {t('notFound.back')}
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
