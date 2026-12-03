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
      <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between gap-4">
        {/* Brand & Dual Logos */}
        <div
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 cursor-pointer shrink-0"
        >
          <div className="flex items-center gap-2 bg-white/95 p-1.5 rounded-xl shadow">
            <img
              src="/images/university_logo.jpg"
              alt="جامعة إقليم سبأ"
              className="w-10 h-10 object-contain rounded-lg"
            />
            <div className="w-px h-7 bg-slate-300" />
            <img
              src="/images/society_logo.png"
              alt="الجمعية العلمية"
              className="w-10 h-10 object-contain rounded-lg"
            />
          </div>
          <div className="hidden sm:block">
            <div className="font-extrabold text-base leading-tight text-white">
              {lang === 'ar' ? 'الجمعية العلمية' : 'Scientific Society'}
            </div>
            <div className="text-[11px] text-blue-300 font-medium">
              {lang === 'ar' ? 'كلية تكنولوجيا المعلومات وعلوم الحاسوب' : 'College of IT & Computer Science'}
            </div>
          </div>
          <span className="hidden xl:inline-flex items-center gap-1 bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold px-2.5 py-1 rounded-full">
            <Shield className="w-3 h-3" />
            {lang === 'ar' ? 'جامعة إقليم سبأ' : 'Saba Region Univ.'}
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-white/5 border border-white/10 px-2 py-1.5 rounded-2xl">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === item.key
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Actions: Language + Auth/Dashboard */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-xl text-xs font-bold transition"
          >
            <Globe className="w-4 h-4 text-blue-300" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {user ? (
            <>
              <button
                onClick={() => setActiveTab('dashboard')}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow transition"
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
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow transition"
            >
              <LogIn className="w-4 h-4" />
              <span>{t.nav.login}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Navigation Bar */}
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