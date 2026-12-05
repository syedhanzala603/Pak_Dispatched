import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Camera,
  Check,
  FileCheck2,
  Scale,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {Button, SectionHeading} from '../components/ui/index.js';
import {useLanguage} from '../context/LanguageContext.jsx';
import {
  getAboutPrinciples,
  getCarrierBenefits,
  getCompanyPolicies,
  getShipperBenefits,
  getSlaSchedule,
} from '../i18n/freightContent.js';

const CONVOY_IMAGE = '/src/assets/images/corp_highway_convoy_1795869264032.jpg';

const POLICY_TABS = [
  {id: 'all', categoryEn: null, categoryUr: null, labelEn: 'All Policies', labelUr: 'تمام پالیسیاں'},
  {
    id: 'fees',
    categoryEn: 'Fees & Escrow',
    categoryUr: 'فیس اور ایسکرو',
    labelEn: 'Fees & Escrow',
    labelUr: 'فیس اور ایسکرو',
  },
  {
    id: 'sla',
    categoryEn: 'Delay & SLA',
    categoryUr: 'تاخیر اور SLA',
    labelEn: 'Delay & SLA',
    labelUr: 'تاخیر اور SLA',
  },
  {
    id: 'kyc',
    categoryEn: 'KYC & Anti-Fraud',
    categoryUr: 'KYC اور اینٹی فراڈ',
    labelEn: 'KYC & Anti-Fraud',
    labelUr: 'KYC اور اینٹی فراڈ',
  },
  {
    id: 'disputes',
    categoryEn: 'Disputes',
    categoryUr: 'تنازعات',
    labelEn: 'Disputes',
    labelUr: 'تنازعات',
  },
];

export function AboutPage() {
  const navigate = useNavigate();
  const {language, pick} = useLanguage();
  const [imgFailed, setImgFailed] = useState(false);
  const [selectedTabId, setSelectedTabId] = useState('all');

  const aboutPrinciples = getAboutPrinciples(language);
  const shipperBenefits = getShipperBenefits(language);
  const carrierBenefits = getCarrierBenefits(language);
  const slaSchedule = getSlaSchedule(language);
  const companyPolicies = getCompanyPolicies(language);

  const activeTab = POLICY_TABS.find((tab) => tab.id === selectedTabId) || POLICY_TABS[0];
  const visiblePolicies =
    selectedTabId === 'all'
      ? companyPolicies
      : companyPolicies.filter((policy) =>
          language === 'ur'
            ? policy.category === activeTab.categoryUr
            : policy.category === activeTab.categoryEn
        );

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({behavior: 'smooth'});
    }
  }

  return (
    <div className="bg-white text-[#0F1E33]">
      {/* 1. Mission & Asset-Light Marketplace Hero */}
      <section className="bg-[#F4F6F8] border-b border-[#D8E0E8] py-12 lg:py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 space-y-6 animate-pd-enter">
              <div>
                <p className="font-display text-xs font-semibold text-[#B47B14]">
                  {pick('About Pak Dispatched', 'پاک ڈسپیچڈ کے بارے میں')}
                </p>
                <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight text-[#0B192C] leading-[1.15]">
                  {pick(
                    "Pakistan's Neutral Digital Freight Marketplace",
                    'پاکستان کا غیر جانبدار ڈیجیٹل فریٹ مارکیٹ پلیس'
                  )}
                </h1>
                <p className="mt-3.5 text-[15px] sm:text-base text-[#475569] leading-relaxed">
                  {pick(
                    'Pak Dispatched operates without owning trucks. We connect commercial shippers and verified independent carriers across Pakistan through open PKR bidding, protected escrow settlement, AI document screening, and fair SLA rules.',
                    'پاک ڈسپیچڈ خود ٹرک رکھے بغیر کام کرتا ہے۔ ہم پاکستان بھر کے تجارتی شپرز اور تصدیق شدہ آزاد کیریئرز کو شفاف PKR بولی، محفوظ ایسکرو ادائیگی، AI دستاویزاتی جانچ اور منصفانہ SLA قوانین کے ذریعے جوڑتے ہیں۔'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="accent"
                  size="lg"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/sign-up')}
                >
                  {pick('Create Verified Account', 'تصدیق شدہ اکاؤنٹ بنائیں')}
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => scrollToSection('policies')}
                >
                  {pick('Read Company Policies', 'کمپنی پالیسیاں پڑھیں')}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="group rounded-2xl overflow-hidden border border-[#D8E0E8] bg-white shadow-[0_8px_24px_-10px_rgba(11,25,44,0.12)] transition-all duration-300 hover:shadow-[0_14px_32px_-12px_rgba(11,25,44,0.18)]">
                {!imgFailed ? (
                  <div className="overflow-hidden">
                    <img
                      src={CONVOY_IMAGE}
                      alt={pick(
                        'Commercial freight trucks moving along a Pakistani national motorway corridor',
                        'پاکستان کی قومی موٹروے پر رواں تجارتی کارگو ٹرکوں کا قافلہ'
                      )}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-[280px] sm:h-[330px] object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                ) : (
                  <div className="w-full h-[280px] sm:h-[330px] bg-[#0B192C] flex flex-col items-center justify-center p-6 text-center text-white">
                    <Truck className="h-9 w-9 text-[#E0A82E] mb-2" aria-hidden="true" />
                    <p className="font-display text-sm font-bold">
                      {pick('Nationwide Intercity Freight Network', 'ملک گیر بین الاضلاعی فریٹ نیٹ ورک')}
                    </p>
                  </div>
                )}
                <div className="px-5 py-3.5 bg-white border-t border-[#D8E0E8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                  <span className="font-semibold text-[#0B192C]">
                    {pick('Zero Owned Trucks · Direct Marketplace', 'زیرو ذاتی ٹرک · براہِ راست مارکیٹ پلیس')}
                  </span>
                  <span>{pick('M-5 · M-2 · M-4 · N-55 Corridors', 'M-5 · M-2 · M-4 · N-55 شاہراہیں')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Operating Principles Strip */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#D8E0E8] rounded-2xl overflow-hidden bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)]">
            {aboutPrinciples.map((item) => (
              <div key={item.id} className="p-5 hover:bg-[#F8FAFC] transition-colors">
                <p className="font-mono text-xs font-bold text-[#B47B14] tabular-nums">
                  {item.metric}
                </p>
                <h2 className="mt-1.5 font-display text-base font-bold text-[#0B192C]">
                  {item.label}
                </h2>
                <p className="mt-1.5 text-xs text-[#475569] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Platform Benefits for Shippers & Carriers */}
      <section id="benefits" className="py-14 lg:py-18 bg-white border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-9">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <SectionHeading
              eyebrow={pick('Platform Benefits', 'پلیٹ فارم کے فوائد')}
              title={pick(
                'Commercial Advantages for Both Sides of Every Haul',
                'ہر شپمنٹ میں شپر اور کیریئر دونوں کے لیے تجارتی فوائد'
              )}
              description={pick(
                'Built to replace informal phone-chain brokerage with predictable PKR pricing, verified fleets, and timely payouts.',
                'فون کالز اور غیر رسمی بروکری نظام کی جگہ واضح PKR کرایوں، تصدیق شدہ فلیٹس اور بروقت ادائیگی کے لیے تیار کردہ۔'
              )}
            />
            <Button
              variant="secondary"
              size="md"
              onClick={() => scrollToSection('policies')}
            >
              {pick('Jump to Fee & SLA Rules', 'فیس اور SLA قواعد دیکھیں')}
            </Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Shipper Benefits Card */}
            <div className="rounded-2xl border border-[#D8E0E8] bg-[#F4F6F8] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center gap-3 pb-4 border-b border-[#D8E0E8]">
                  <span className="h-9 w-9 rounded-xl bg-[#0B192C] text-[#E0A82E] flex items-center justify-center shrink-0">
                    <Building2 className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-xs font-semibold text-[#B47B14]">
                      {pick('Commercial Loaders', 'تجارتی لوڈرز')}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#0B192C]">
                      {pick('Shipper & Factory Benefits', 'شپرز اور فیکٹریوں کے فوائد')}
                    </h3>
                  </div>
                </div>

                <div className="mt-4 divide-y divide-[#D8E0E8]">
                  {shipperBenefits.map((benefit, index) => (
                    <div key={benefit.title} className="py-3.5 flex items-start gap-3">
                      <span className="mt-0.5 font-mono text-xs font-bold text-[#B47B14] tabular-nums shrink-0 ltr-isolate">
                        0{index + 1}
                      </span>
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#0B192C]">
                          {benefit.title}
                        </h4>
                        <p className="mt-1 text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/sign-up?type=shipper')}
                >
                  {pick('Register as Shipper', 'بطور شپر رجسٹر کریں')}
                </Button>
              </div>
            </div>

            {/* Carrier Benefits Card */}
            <div className="rounded-2xl border border-[#D8E0E8] bg-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)]">
              <div>
                <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
                  <span className="h-9 w-9 rounded-xl bg-[#E0A82E] text-[#0B192C] flex items-center justify-center shrink-0">
                    <Truck className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-xs font-semibold text-[#B47B14]">
                      {pick('Transporters & Fleet Owners', 'ٹرانسپورٹرز اور فلیٹ مالکان')}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#0B192C]">
                      {pick('Carrier & Driver Benefits', 'کیریئرز اور ڈرائیورز کے فوائد')}
                    </h3>
                  </div>
                </div>

                <div className="mt-4 divide-y divide-[#E2E8F0]">
                  {carrierBenefits.map((benefit) => (
                    <div key={benefit.title} className="py-3.5 flex items-start gap-3">
                      <span className="mt-0.5 h-5 w-5 rounded-md bg-[#0B192C] text-[#E0A82E] flex items-center justify-center shrink-0">
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#0B192C]">
                          {benefit.title}
                        </h4>
                        <p className="mt-1 text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <Button
                  variant="accent"
                  size="md"
                  rightIcon={ArrowRight}
                  onClick={() => navigate('/become-carrier')}
                >
                  {pick('Join as Carrier', 'بطور کیریئر شامل ہوں')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Company Policies & Transparent Governance */}
      <section id="policies" className="py-14 lg:py-18 bg-[#F4F6F8] border-b border-[#D8E0E8]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <SectionHeading
              eyebrow={pick('Company Policies', 'کمپنی پالیسیاں')}
              title={pick(
                'Marketplace Fees, KYC Screening & Delay SLA Rules',
                'مارکیٹ پلیس فیس، KYC تصدیق اور تاخیر SLA قواعد'
              )}
              description={pick(
                'Every participant agrees to clear commercial, verification, and transit accountability policies before booking or bidding.',
                'ہر صارف بکنگ یا بولی لگانے سے پہلے واضح تجارتی، تصدیقی اور سفری جوابدہی کی پالیسیوں سے اتفاق کرتا ہے۔'
              )}
            />

            {/* Segmented Filter Control */}
            <div
              role="tablist"
              aria-label={pick('Filter company policies by category', 'پالیسیوں کو زمرے کے لحاظ سے فلٹر کریں')}
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white border border-[#D8E0E8]"
            >
              {POLICY_TABS.map((tab) => {
                const active = selectedTabId === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTabId(tab.id)}
                    className={[
                      'px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap',
                      active
                        ? 'bg-[#0B192C] text-white shadow-xs'
                        : 'text-[#475569] hover:text-[#0B192C] hover:bg-[#F4F6F8]',
                    ].join(' ')}
                  >
                    {pick(tab.labelEn, tab.labelUr)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Policy Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visiblePolicies.map((policy) => (
              <article
                key={policy.id}
                className="rounded-2xl bg-white border border-[#D8E0E8] p-6 flex flex-col justify-between gap-5 shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)] hover:border-[#0B192C]/35 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono font-bold text-[#B47B14] tabular-nums">
                      <span className="ltr-isolate">{policy.code}</span> · {policy.category}
                    </span>
                    <span className="font-mono font-semibold text-[#0B192C] tabular-nums">
                      {policy.headlineMetric}
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-display text-lg font-bold text-[#0B192C]">
                    {policy.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#475569] leading-relaxed">{policy.summary}</p>
                </div>

                <dl className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <dt className="text-[#64748B]">{pick('Applies To', 'لاگو ہوتا ہے')}</dt>
                    <dd className="mt-0.5 font-semibold text-[#0B192C]">{policy.appliesTo}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('Rule', 'قانون / نفاذ')}</dt>
                    <dd className="mt-0.5 font-semibold text-[#0B192C]">{policy.enforcement}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{pick('Verification', 'بنیاد / ثبوت')}</dt>
                    <dd className="mt-0.5 font-semibold text-[#0B192C]">{policy.basis}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>

          {/* Explicit Breakdown Proof & Delay Deduction Reference Table */}
          <div className="rounded-2xl border border-[#D8E0E8] bg-white overflow-hidden shadow-[0_2px_10px_-4px_rgba(11,25,44,0.06)]">
            <div className="px-6 py-4 bg-[#0B192C] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Scale className="h-4 w-4 text-[#E0A82E] shrink-0" aria-hidden="true" />
                <h3 className="font-display text-sm sm:text-base font-bold">
                  {pick(
                    'Delivery SLA & Breakdown Penalty Schedule',
                    'ڈیلیوری SLA اور بریک ڈاؤن جرمانہ شیڈول'
                  )}
                </h3>
              </div>
              <span className="font-mono text-xs text-[#E0A82E] tabular-nums">
                {pick(
                  '2h Grace Window · Max 10% Deduction Cap',
                  '2 گھنٹے رعایت · زیادہ سے زیادہ 10% کٹوتی کی حد'
                )}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="bg-[#F4F6F8] border-b border-[#D8E0E8] text-xs font-bold text-[#0B192C]">
                    <th className="py-3 px-5 whitespace-nowrap">
                      {pick('Shipment Condition', 'شپمنٹ کی صورتحال')}
                    </th>
                    <th className="py-3 px-5 whitespace-nowrap">
                      {pick('Required Proof', 'مطلوبہ ثبوت')}
                    </th>
                    <th className="py-3 px-5 whitespace-nowrap">
                      {pick('Escrow Adjustment', 'ایسکرو کٹوتی')}
                    </th>
                    <th className="py-3 px-5 whitespace-nowrap">
                      {pick('Settlement Outcome', 'ادائیگی کا نتیجہ')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-xs sm:text-[13px]">
                  {slaSchedule.map((row) => (
                    <tr key={row.condition} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-5 font-semibold text-[#0B192C]">{row.condition}</td>
                      <td className="py-3.5 px-5 text-[#475569]">{row.verification}</td>
                      <td className="py-3.5 px-5 font-mono font-bold text-[#B47B14] tabular-nums whitespace-nowrap">
                        {row.deduction}
                      </td>
                      <td className="py-3.5 px-5 text-[#475569]">{row.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3.5 bg-[#F4F6F8] border-t border-[#D8E0E8] flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 text-[#0B192C]" aria-hidden="true" />
                {pick(
                  'Live camera captures forbid gallery uploads so breakdown evidence cannot be reused.',
                  'لائیو کیمرہ فوٹو لازمی ہے اور گیلری اپ لوڈ کی اجازت نہیں تاکہ پرانی تصاویر دوبارہ استعمال نہ ہوں۔'
                )}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="h-3.5 w-3.5 text-[#0B192C]" aria-hidden="true" />
                {pick(
                  'AI forensic verification runs on all onboarding NTN, CNIC & HTV documents.',
                  'تمام NTN، شناختی کارڈ اور HTV لائسنس دستاویزات پر AI فارنزک جانچ کی جاتی ہے۔'
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Closing Action Band */}
      <section className="py-14 bg-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-[#0B192C] text-white p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_14px_34px_-12px_rgba(11,25,44,0.38)]">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E0A82E]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>
                  {pick('Verified Commercial Freight Across Pakistan', 'پاکستان بھر میں تصدیق شدہ تجارتی فریٹ')}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {pick(
                  'Ready to Ship Cargo or Quote Direct Loads?',
                  'کارگو بھیجنے یا براہِ راست لوڈز پر بولی لگانے کے لیے تیار ہیں؟'
                )}
              </h2>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {pick(
                  'Complete your Shipper or Carrier organization onboarding with FBR NTN details to access live bidding, protected escrow settlement, and milestone tracking.',
                  'لائیو بولی، محفوظ ایسکرو ادائیگی اور مرحلہ وار ٹریکنگ تک رسائی کے لیے FBR NTN تفصیلات کے ساتھ شپر یا کیریئر آن بورڈنگ مکمل کریں۔'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button
                variant="accent"
                size="lg"
                rightIcon={ArrowRight}
                onClick={() => navigate('/sign-up')}
              >
                {pick('Get Started', 'شروع کریں')}
              </Button>
              <Button
                variant="darkSecondary"
                size="lg"
                onClick={() => navigate('/contact')}
              >
                {pick('Contact Operations', 'آپریشنز سے رابطہ')}
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
