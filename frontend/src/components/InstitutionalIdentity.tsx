import React, { useState } from 'react';
import {
  Eye,
  Compass,
  Award,
  ShieldCheck,
  Scale,
  Lightbulb,
  Users,
  Sparkles,
  Target,
  Cpu,
  GraduationCap,
  HeartHandshake,
  Trophy,
  Lock,
  Globe2,
  RefreshCw,
  ChevronLeft,
} from 'lucide-react';

export const InstitutionalIdentity: React.FC = () => {
  const [activeObjective, setActiveObjective] = useState<number>(0);

  const values = [
    {
      title: 'التميز والإتقان',
      desc: 'الالتزام بالجودة والاحترافية في جميع البرامج والمبادرات.',
      icon: Award,
      accent: 'from-amber-500 to-orange-600',
    },
    {
      title: 'النزاهة والشفافية',
      desc: 'ترسيخ المصداقية والوضوح والعدالة في القرارات والإجراءات.',
      icon: ShieldCheck,
      accent: 'from-blue-600 to-indigo-700',
    },
    {
      title: 'تكافؤ الفرص',
      desc: 'إتاحة فرص التعلم والتطوير لجميع الطلاب دون تمييز.',
      icon: Scale,
      accent: 'from-emerald-500 to-teal-700',
    },
    {
      title: 'الابتكار والإبداع',
      desc: 'تشجيع التفكير الخلاق وتبني الأفكار والحلول التقنية الجديدة.',
      icon: Lightbulb,
      accent: 'from-purple-600 to-fuchsia-700',
    },
    {
      title: 'التعاون والعمل المؤسسي',
      desc: 'تعزيز روح الفريق والعمل التطوعي وتكامل الجهود.',
      icon: Users,
      accent: 'from-cyan-500 to-blue-700',
    },
    {
      title: 'المسؤولية والاستدامة',
      desc: 'الالتزام بالمسؤولية تجاه المجتمع، وبناء مبادرات ذات أثر مستمر.',
      icon: Globe2,
      accent: 'from-rose-500 to-red-700',
    },
  ];

  const objectives = [
    {
      num: '01',
      shortTitle: 'التأهيل المهني',
      fullTitle: 'ردم الفجوة بين التعليم الأكاديمي ومتطلبات سوق العمل',
      desc: 'تصميم وتنفيذ برامج تدريبية ومسارات تطبيقية متخصصة في البرمجة، والأمن السيبراني، والشبكات، وتطوير الويب، وغيرها من المجالات التقنية الحديثة؛ بهدف تعزيز المهارات العملية ورفع جاهزية الطلاب للمنافسة المهنية.',
      tags: ['البرمجة التطبيقية', 'الأمن السيبراني', 'هندسة الشبكات', 'تطوير الويب'],
      icon: Cpu,
    },
    {
      num: '02',
      shortTitle: 'التفوق الأكاديمي',
      fullTitle: 'تعزيز التفوق والتحصيل الأكاديمي',
      desc: 'تنظيم برامج تعليمية وسلاسل تقوية مجانية في المقررات العلمية والتخصصية، بإشراف نخبة من الطلاب المتفوقين وأصحاب الكفاءة، بما يسهم في تحسين التحصيل العلمي ونشر ثقافة التعلم التعاوني.',
      tags: ['سلاسل تقوية مجانية', 'تعلم تعاوني', 'إشراف المتفوقين'],
      icon: GraduationCap,
    },
    {
      num: '03',
      shortTitle: 'إرشاد المستجدين',
      fullTitle: 'رعاية وإرشاد الطلاب المستجدين',
      desc: 'توفير بيئة جامعية داعمة للطلاب الجدد من خلال لجان الاستقبال والإرشاد، وتسهيل اندماجهم في الحياة الجامعية، وتعريفهم بالخطط الدراسية واللوائح الأكاديمية والفرص العلمية والتدريبية المتاحة.',
      tags: ['لجان الاستقبال', 'الخطط الدراسية', 'الإرشاد الأكاديمي'],
      icon: HeartHandshake,
    },
    {
      num: '04',
      shortTitle: 'التميز والابتكار',
      fullTitle: 'ترسيخ ثقافة التميز والابتكار وتكريم المبدعين',
      desc: 'إقامة المبادرات والفعاليات السنوية للاحتفاء بالمتفوقين والمتميزين، وتكريم أصحاب الإنجازات العلمية والتقنية، وتشجيع المشاريع الابتكارية والمواهب الطلابية، وترسيخ ثقافة التنافس الإيجابي.',
      tags: ['تكريم الأوائل', 'المشاريع الابتكارية', 'المسابقات التقنية'],
      icon: Trophy,
    },
    {
      num: '05',
      shortTitle: 'الأمن السيبراني',
      fullTitle: 'نشر الوعي بالأمن السيبراني والثقافة الرقمية',
      desc: 'تنفيذ حملات وبرامج توعوية وندوات علمية تسهم في رفع مستوى الوعي بالأمن السيبراني، وتعزيز الممارسات الرقمية الآمنة، والتعريف بمخاطر الهجمات الإلكترونية والهندسة الاجتماعية وسبل الوقاية منها.',
      tags: ['الحماية الرقمية', 'الوقاية من الهندسة الاجتماعية', 'ندوات توعوية'],
      icon: Lock,
    },
    {
      num: '06',
      shortTitle: 'المشاركة المجتمعية',
      fullTitle: 'تنمية الشخصية الطلابية وتعزيز المشاركة المجتمعية',
      desc: 'تنظيم الأنشطة الرياضية والثقافية والاجتماعية والمبادرات التطوعية والإنسانية، بما يعزز روح الانتماء والعمل الجماعي، ويسهم في بناء شخصية طلابية متوازنة تجمع بين الكفاءة العلمية والمهارات القيادية والمسؤولية المجتمعية.',
      tags: ['المبادرات التطوعية', 'البطولات الرياضية', 'القيادة الطلابية'],
      icon: Sparkles,
    },
  ];

  const currentObj = objectives[activeObjective];
  const CurrentObjIcon = currentObj.icon;

  return (
    <section className="space-y-14 py-4">
      {/* 1. شريط النبض المتحرك للقيم والمحاور */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-950 border border-blue-500/20 py-3 shadow-lg">
        <div className="animate-marquee-rtl flex items-center gap-8 text-xs font-extrabold text-blue-200">
          {[...values, ...values].map((v, i) => (
            <div key={i} className="flex items-center gap-2.5 shrink-0">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span className="text-amber-300">{v.title}</span>
              <span className="text-slate-500">•</span>
              <span className="text-slate-300 font-medium">{v.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 2. ترويسة الهوية المؤسسية */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-950 text-amber-300 border border-blue-800 text-xs font-extrabold tracking-widest uppercase shadow">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          <span>OUR IDENTITY • هويتنا المؤسسية</span>
        </div>
        <h2 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">
          رؤية واضحة، رسالة هادفة، وقيم تصنع الفرق
        </h2>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          نؤمن بأن الاستثمار الحقيقي يبدأ من الإنسان، وأن بناء جيل تقني مؤهل ومبدع هو الركيزة الأساسية للتقدم العلمي والتكنولوجي. ومن هذا المنطلق، نعمل وفق رؤية مؤسسية تجعل الطالب محور اهتمامنا، والمعرفة أساس عملنا، والإنجاز معيار أثرنا.
        </p>
      </div>

      {/* 3. بطاقتا الرؤية والرسالة التفاعليتان */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white p-7 sm:p-8 shadow-xl border border-blue-500/25 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl">
          <div className="absolute -left-10 -top-10 w-40 h-40 rounded-full bg-blue-500/20 blur-2xl group-hover:bg-amber-400/20 transition-all duration-500" />
          <div className="relative flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 animate-float-slow">
                <Eye className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold text-amber-300 tracking-wider uppercase">OUR VISION</div>
                <h3 className="text-xl font-black">رؤيتنا</h3>
              </div>
            </div>
            <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full text-blue-200">
              إلى أين نتطلع؟
            </span>
          </div>
          <p className="relative text-sm sm:text-base text-slate-200 leading-relaxed font-medium">
            الريادة والتميز في العمل العلمي والطلابي على مستوى الجامعات اليمنية، والإسهام في إعداد جيل تقني مبدع، يمتلك المعرفة والمهارات والقدرة على الابتكار والمنافسة في ميادين العمل والبحث العلمي.
          </p>
        </div>

        <div className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-indigo-950 to-slate-950 text-white p-7 sm:p-8 shadow-xl border border-indigo-400/25 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl">
          <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-emerald-400/15 blur-2xl group-hover:bg-blue-400/25 transition-all duration-500" />
          <div className="relative flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-400/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 animate-float-slow">
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold text-emerald-300 tracking-wider uppercase">OUR MISSION</div>
                <h3 className="text-xl font-black">رسالتنا</h3>
              </div>
            </div>
            <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full text-emerald-200">
              لماذا نعمل؟
            </span>
          </div>
          <p className="relative text-sm sm:text-base text-slate-200 leading-relaxed font-medium">
            تمكين طلاب كلية تكنولوجيا المعلومات وعلوم الحاسوب أكاديمياً ومهنياً، من خلال تقديم برامج تأهيلية وتدريبية نوعية، وتعزيز البحث العلمي والابتكار، ورعاية المواهب، وتنمية المهارات القيادية، وتوفير بيئة طلابية محفزة على التعلم والإبداع والمشاركة الفاعلة في خدمة المجتمع.
          </p>
        </div>
      </div>

      {/* 4. قيمنا الجوهرية الست (بطاقات تفاعلية نابضة) */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold text-blue-600 uppercase tracking-wider">OUR CORE VALUES</span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900">قيمنا الجوهرية</h3>
          </div>
          <span className="text-xs text-slate-500 font-semibold">ركائز العمل المؤسسي داخل الجمعية</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {values.map((val, idx) => {
            const Icon = val.icon;
            return (
              <div
                key={idx}
                className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-xl hover:border-blue-300 transition-all duration-300 hover:-translate-y-1"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${val.accent} text-white flex items-center justify-center shrink-0 shadow-md group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-base text-slate-900 group-hover:text-blue-700 transition-colors">
                      {val.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {val.desc}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. أهدافنا الاستراتيجية الستة (مستكشف تفاعلي 01 - 06) */}
      <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-10 shadow-2xl border border-white/10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-extrabold uppercase tracking-wider mb-1">
              <Target className="w-4 h-4" />
              <span>STRATEGIC OBJECTIVES</span>
            </div>
            <h3 className="text-2xl sm:text-3xl font-black">أهدافنا الاستراتيجية</h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              ستة محاور استراتيجية تشكل الإطار العام لبرامج الجمعية ومبادراتها وخططها السنوية
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-blue-300 bg-white/5 px-3.5 py-2 rounded-xl border border-white/10">
            <span>اختر المحور لاستعراض التفاصيل</span>
            <ChevronLeft className="w-4 h-4 animate-pulse" />
          </div>
        </div>

        {/* أزرار المحاور 01 إلى 06 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {objectives.map((obj, idx) => {
            const isSelected = activeObjective === idx;
            return (
              <button
                key={obj.num}
                type="button"
                onClick={() => setActiveObjective(idx)}
                className={`text-right p-4 rounded-2xl border transition-all duration-300 ${
                  isSelected
                    ? 'bg-gradient-to-br from-blue-600 to-indigo-700 border-amber-400/70 shadow-lg shadow-blue-600/30 -translate-y-1'
                    : 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300'
                }`}
              >
                <div className={`text-lg font-black mb-1 ${isSelected ? 'text-amber-300' : 'text-blue-400'}`}>
                  {obj.num}
                </div>
                <div className="text-xs sm:text-sm font-extrabold leading-snug text-white">
                  {obj.shortTitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* بطاقة عرض المحور المختار بحركة ناعمة */}
        <div
          key={currentObj.num}
          className="animate-fade-slide rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
        >
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-lg bg-amber-400/20 text-amber-300 font-black text-sm border border-amber-400/30">
                المحور {currentObj.num}
              </span>
              <h4 className="text-lg sm:text-2xl font-black text-white">{currentObj.fullTitle}</h4>
            </div>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{currentObj.desc}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {currentObj.tags.map((tag, i) => (
                <span
                  key={i}
                  className="text-xs font-bold px-3 py-1 rounded-full bg-blue-500/15 text-blue-200 border border-blue-400/25"
                >
                  # {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xl animate-float-slow">
            <CurrentObjIcon className="w-9 h-9 sm:w-10 sm:h-10" />
          </div>
        </div>

        {/* 6. منهجية العمل المؤسسي + الشعار الختامي */}
        <div className="pt-4 border-t border-white/10 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5 text-amber-300 ml-2">
              <RefreshCw className="w-4 h-4 animate-spin" style={{ animationDuration: '10s' }} />
              <span>منهجيتنا في العمل:</span>
            </span>
            {['التخطيط', 'التنفيذ', 'التقييم', 'التطوير المستمر'].map((step, idx) => (
              <React.Fragment key={step}>
                <span className="px-3 py-1.5 rounded-xl bg-white/10 text-white border border-white/10">
                  {step}
                </span>
                {idx < 3 && <span className="text-amber-400">←</span>}
              </React.Fragment>
            ))}
          </div>

          <div className="text-center lg:text-left">
            <p className="text-sm sm:text-base font-black text-transparent bg-clip-text bg-gradient-to-l from-amber-300 via-white to-blue-300">
              «بالعلم نرتقي، وبالعمل نُنجز، وبالابتكار نصنع المستقبل.»
            </p>
            <p className="text-[11px] text-slate-400 font-bold mt-0.5">
              الجمعية العلمية – كلية تكنولوجيا المعلومات وعلوم الحاسوب – جامعة إقليم سبأ
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
