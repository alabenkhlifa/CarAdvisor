import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../ui/Button';

/** Floating button that appears once enough cars are ticked for comparison */
export default function CompareBar({ ids }: { ids: number[] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const shown = ids.length >= 2;

  // Room below the footer, so that the floating button never stays over a control
  useEffect(() => {
    if (!shown) return;
    document.body.classList.add('pb-20');
    return () => document.body.classList.remove('pb-20');
  }, [shown]);

  if (!shown) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50">
      <Button size="lg" onClick={() =>
          navigate(`/compare?ids=${ids.join(',')}`, { state: { from: pathname } })
        }>
        {t('recommendations.compareButton')} ({ids.length})
      </Button>
    </div>
  );
}
