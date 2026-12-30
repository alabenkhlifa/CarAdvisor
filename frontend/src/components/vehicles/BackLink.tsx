import type { MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';

/**
 * Leaves a car page. Coming from a list it steps back through history, so the
 * list reappears as it was; a car opened directly links to the results.
 */
export default function BackLink({ className, icon }: { className: string; icon?: ReactNode }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;

  const handleClick = (e: MouseEvent) => {
    // Leave open-in-new-tab clicks to the browser
    if (!from || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    navigate(-1);
  };

  return (
    <Link to={from ?? '/recommendations'} onClick={handleClick} className={className}>
      {icon}
      {from === '/favorites' ? t('common.back') : t('carDetail.backToResults')}
    </Link>
  );
}
