import React from 'react';
import { Logo } from './icons/Logo';
import { useUserData } from '../contexts/UserDataContext';
import { BoxIcon, CO2Icon, StarIcon, CloseIcon } from './icons/FeatureIcons';
import { UserCircleIcon, InfoIcon, MailIcon } from './icons/UserIcons';
import { ThemeToggle } from './common/ThemeToggle';
import { PATHS } from '../services/pages';
import RecentActivity from './RecentActivity';
import type { View } from '../services/pages';
import { useTranslation } from '../hooks/useTranslation';
import LanguageSwitcher from './common/LanguageSwitcher';

const StatItem: React.FC<{ value: string; label: string; icon: React.ReactNode }> = ({ value, label, icon }) => (
    <div className="text-center">
        <div className="text-brand-green mx-auto mb-1 sm:mb-2">{icon}</div>
        <p className="font-mono font-bold text-brand-text text-2xl sm:text-3xl">{value}</p>
        <p className="text-sm sm:text-base text-brand-text-light">{label}</p>
    </div>
);

const NavLink: React.FC<{ icon: React.ReactNode; label: string; view: View; current: View | null; navigateTo: (view: View) => void }> = ({ icon, label, view, current, navigateTo }) => (
    <li>
        <a
            href={PATHS[view]}
            onClick={e => { e.preventDefault(); navigateTo(view); }}
            aria-current={current === view ? 'page' : undefined}
            className={`w-full flex items-center px-3 py-3 text-base font-semibold rounded-md hover:bg-brand-gray hover:text-brand-text transition-colors duration-200 group ${current === view ? 'bg-brand-gray text-brand-text' : 'text-brand-text-light'}`}
        >
            <span className="text-gray-500 group-hover:text-brand-green">{icon}</span>
            <span className="ml-4">{label}</span>
        </a>
    </li>
);

interface LeftPanelProps {
  onClose: () => void;
  navigateTo: (view: View) => void;
  current: View | null;
}

const LeftPanel: React.FC<LeftPanelProps> = ({ onClose, navigateTo, current }) => {
    const { userData } = useUserData();
    const { stats } = userData;
    const { t } = useTranslation();

    return (
        <aside className="w-80 lg:w-[400px] bg-white h-full flex flex-col p-4 sm:p-6 lg:p-8 shadow-2xl md:shadow-none md:border-r md:border-gray-200 flex-shrink-0 overflow-y-auto">
            <div className="flex items-center justify-between mb-8 sm:mb-12">
                <a href={PATHS.home} onClick={e => { e.preventDefault(); navigateTo('home'); }} aria-label="Plastivize home">
                    <Logo className="h-10 sm:h-14 w-auto" />
                </a>
                 <div className="flex items-center gap-2">
                    <LanguageSwitcher isScrolled={true} />
                    <button onClick={onClose} className="md:hidden p-2 -mr-2" aria-label="Close menu">
                        <CloseIcon className="w-6 h-6 text-gray-500" />
                    </button>
                </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl p-4 sm:p-6 shadow-sm">
                <div className="grid grid-cols-3 gap-4">
                    <StatItem value={stats.itemsScanned.toString()} label={t('itemsScanned')} icon={<BoxIcon className="w-7 h-7 sm:w-8 sm:h-8" />} />
                    <StatItem value={stats.co2Saved.toFixed(2)} label={t('co2Saved')} icon={<CO2Icon className="w-7 h-7 sm:w-8 sm:h-8" />} />
                    <StatItem value={stats.ecoPoints.toLocaleString()} label={t('ecoPoints')} icon={<StarIcon className="w-7 h-7 sm:w-8 sm:h-8" />} />
                </div>
                <p className="mt-4 text-xs text-brand-text-light text-center">Kept in this browser only. Points are for fun: 10 per scan, worth nothing outside this app. CO₂ is an estimate per scan.</p>
            </div>

            <div className="mt-8 sm:mt-10">
                <RecentActivity />
            </div>
            
            <div className="mt-8 sm:mt-10">
                <h3 className="px-3 text-xs font-semibold uppercase text-gray-500 tracking-wider">{t('more')}</h3>
                <nav className="mt-2" aria-label="Main">
                    <ul className="space-y-1">
                        <NavLink icon={<StarIcon className="w-6 h-6"/>} label="Home" view="home" current={current} navigateTo={navigateTo} />
                        <NavLink icon={<UserCircleIcon className="w-6 h-6"/>} label="Your data" view="data" current={current} navigateTo={navigateTo} />
                        <NavLink icon={<InfoIcon className="w-6 h-6"/>} label="How it works" view="about" current={current} navigateTo={navigateTo} />
                        <NavLink icon={<MailIcon className="w-6 h-6"/>} label={t('contactUs')} view="contact" current={current} navigateTo={navigateTo} />
                    </ul>
                </nav>
            </div>

            <div className="mt-auto pt-8 sm:pt-10 border-t border-gray-200">
                <ThemeToggle />
            </div>
        </aside>
    );
};

export default LeftPanel;