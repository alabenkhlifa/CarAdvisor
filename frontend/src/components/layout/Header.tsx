import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage, type Language } from '../../store/useLanguage';
import { useMarket } from '../../store/useMarket';
import Select from '../ui/Select';

const languageOptions = [
  { value: 'en', label: '🇬🇧 EN' },
  { value: 'fr', label: '🇫🇷 FR' },
  { value: 'de', label: '🇩🇪 DE' },
];

export default function Header() {
  const { t, i18n } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const { market, setMarket } = useMarket();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleMarketChange = (next: string) => {
    setMarket(next);
    // Results, car and compare pages belong to the previous market
    if (pathname !== '/home') navigate('/home');
  };

  return (
    <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-sm border-b border-warmgray-border">
      <div className="mx-auto max-w-4xl px-4 flex items-center justify-between h-14">
        {/* Left: App name */}
        <a href="/" className="flex items-center gap-1.5 group">
          <span className="w-2 h-2 rounded-full bg-terracotta inline-block group-hover:scale-125 transition-transform" />
          <span className="font-display text-xl text-charcoal">
            {t('header.appName')}
          </span>
        </a>

        {/* Right: Language + market dropdowns */}
        <div className="flex items-center gap-3">
          {/* On phones the bottom bar has this link */}
          <Link
            to="/favorites"
            className={`hidden md:inline-flex items-center gap-1.5 text-sm font-medium font-body transition-colors hover:text-terracotta ${
              pathname === '/favorites' ? 'text-terracotta' : 'text-charcoal'
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
            </svg>
            {t('nav.favorites')}
          </Link>

          {/* Language dropdown */}
          <Select
            size="sm"
            label={t('common.language')}
            options={languageOptions}
            value={language}
            onChange={(next) => {
              setLanguage(next as Language);
              i18n.changeLanguage(next);
            }}
          />

          {/* Market dropdown */}
          {market && (
            <Select
              size="sm"
              label={t('landing.selectMarket')}
              options={[
                { value: 'tn', label: `🇹🇳 ${t('landing.tunisia')}` },
                { value: 'de', label: `🇩🇪 ${t('landing.germany')}` },
              ]}
              value={market}
              onChange={handleMarketChange}
            />
          )}
        </div>
      </div>
    </header>
  );
}
