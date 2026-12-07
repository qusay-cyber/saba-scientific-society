import React from 'react';
import { Globe, LogIn, LogOut, LayoutDashboard, Shield } from 'lucide-react';
import { Lang, translations } from '../i18n';
import { UserProfile } from '../api/client';

interface NavbarProps {
  lang: Lang;
  toggleLang: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  lang,
  toggleLang,
  activeTab,
  setActiveTab,
  user,
  onOpenAuth,
  onLogout,
}) => {
  const t = translations[lang];

  const navItems = [
    { key: 'home', label: t.nav.home },
    { key: 'achievements', label: lang === 'ar' ? 'سجل الإنجازات' : 'Achievements' },
    { key: 'courses', label: t.nav.courses },
    { key: 'leadership', label: t.nav.leadership },
    { key: 'announcements', label: t.nav.announcements },
    { key: 'verify', label: t.nav.verify },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md text-white border-b border-white/10 shadow-lg">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-20 flex items-center justify-between gap-2">
        <div
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 cursor-pointer shrink-0"
        >
          <div className="flex items-center gap-1.5 bg-white/95 p-1 rounded-xl shadow">
            <img
              src="/images/university_logo.jpg"
              alt="جامعة إقليم سبأ"
              className="w-9 h-9 object-contain rounded-lg"
            />
            <div className="w-px h-6 bg-slate-300" />
            <img
              src="/images/society_logo.png"
              alt="الجمعية العلمية"
              className="w-9 h-9 object-contain rounded-lg"
            />
          </div>
          <div className="hidden sm:block">
            <div className="font-extrabold text-sm xl:text-base leading-tight text-white whitespace-nowrap">
              {lang === 'ar' ? 'الجمعية العلمية' : 'Scientific Society'}
            </div>
            <div className="text-[10px] xl:text-[11px] text-blue-300 font-medium whitespace-nowrap">
              {lang === 'ar' ? 'كلية تكنولوجيا المعلومات وعلوم الحاسوب' : 'College of IT & Computer Science'}
            </div>
          </div>
          <span className="hidden 2xl:inline-flex items-center gap-1 bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold px-2.5 py-1 rounded-full whitespace-nowrap">
            <Shield className="w-3 h-3" />
            {lang === 'ar' ? 'جامعة إقليم سبأ' : 'Saba Region Univ.'}
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-1 bg-white/5 border border-white/10 px-1.5 py-1.5 rounded-2xl">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`px-2.5 xl:px-3.5 py-2 rounded-xl text-[11px] xl:text-xs font-bold whitespace-nowrap transition ${
                activeTab === item.key
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            onClick={toggleLang}
            className="flex items-center gap-1 bg-white/10 hover:bg-white/20 px-2.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-blue-300" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {user ? (
            <>
              <button
                onClick={() => setActiveTab('dashboard')}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 sm:px-4 py-2 rounded-xl text-xs font-bold shadow transition whitespace-nowrap"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{user.is_committee || ['super_admin', 'admin', 'committee'].includes(user.role) ? 'لوحة الإدارة' : 'بوابتي'}</span>
              </button>
              <button
                onClick={onLogout}
                title="تسجيل الخروج"
                className="p-2 rounded-xl bg-white/10 hover:bg-red-500/80 text-slate-200 hover:text-white transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold shadow transition whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.nav.login}</span>
            </button>
          )}
        </div>
      </div>

      <div className="lg:hidden flex items-center gap-1 overflow-x-auto px-4 py-2 border-t border-white/10 bg-slate-900">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveTab(item.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              activeTab === item.key
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
