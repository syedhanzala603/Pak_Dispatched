import {useState} from 'react';
import {AlertCircle, ArrowRight, CheckCircle2} from 'lucide-react';
import {Button, Card, Input, Select, Textarea} from '../components/ui/index.js';
import {useLanguage} from '../context/LanguageContext.jsx';
import {getShipperCityOptions} from '../i18n/domainLabels.js';
import {BRAND} from '../styles/tokens.js';

export function ContactPage() {
  const {language, pick} = useLanguage();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const cityOptions = getShipperCityOptions(language);
  const regionalOffices =
    language === 'ur'
      ? [
          {
            city: 'کراچی آپریشنز ہب',
            address: 'سویٹ 402، ٹریڈ سینٹر، سائٹ انڈسٹریل ایریا، کراچی',
            phone: BRAND.supportPhone,
            hours: 'پیر تا ہفتہ · 08:00 – 22:00 PKT',
          },
          {
            city: 'لاہور کوریڈور ڈیسک',
            address: 'پلاٹ 19، سندر لاجسٹکس پارک، رائیونڈ روڈ، لاہور',
            phone: BRAND.supportPhone,
            hours: 'پیر تا ہفتہ · 08:00 – 22:00 PKT',
          },
          {
            city: 'اسلام آباد نارتھ ٹرمینل',
            address: 'ڈرائی پورٹ روڈ، سیکٹر I-10/3، اسلام آباد',
            phone: BRAND.supportPhone,
            hours: 'پیر تا ہفتہ · 09:00 – 20:00 PKT',
          },
        ]
      : [
          {
            city: 'Karachi Operations Hub',
            address: 'Suite 402, Trade Centre, SITE Industrial Area, Karachi',
            phone: BRAND.supportPhone,
            hours: 'Mon – Sat · 08:00 – 22:00 PKT',
          },
          {
            city: 'Lahore Corridor Desk',
            address: 'Plot 19, Sundar Logistics Park, Raiwind Road, Lahore',
            phone: BRAND.supportPhone,
            hours: 'Mon – Sat · 08:00 – 22:00 PKT',
          },
          {
            city: 'Islamabad North Terminal',
            address: 'Dry Port Road, Sector I-10/3, Islamabad',
            phone: BRAND.supportPhone,
            hours: 'Mon – Sat · 09:00 – 20:00 PKT',
          },
        ];

  function updateField(field, value) {
    setForm((prev) => ({...prev, [field]: value}));
    if (errors[field]) setErrors((prev) => ({...prev, [field]: ''}));
    if (submitted) setSubmitted(false);
    if (submitError) setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = pick('Enter your full name.', 'اپنا پورا نام درج کریں۔');
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = pick('Enter a valid business email.', 'درست کاروباری ای میل درج کریں۔');
    }
    if (!form.phone.trim()) nextErrors.phone = pick('Enter your phone number.', 'اپنا فون نمبر درج کریں۔');
    if (!form.city) nextErrors.city = pick('Select your nearest city hub.', 'قریبی شہر کا انتخاب کریں۔');
    if (!form.message.trim()) {
      nextErrors.message = pick(
        'Describe your freight or carrier inquiry.',
        'اپنے کارگو یا کیریئر استفسار کی تفصیل لکھیں۔'
      );
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          city: form.city,
          message: form.message.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data.error ||
            pick('Unable to submit inquiry right now.', 'اس وقت درخواست جمع نہیں ہو سکی۔')
        );
      }

      setErrors({});
      setSubmitted(true);
      setForm({name: '', email: '', phone: '', city: '', message: ''});
    } catch (err) {
      setSubmitError(
        err.message ||
          pick('Unable to submit inquiry right now.', 'اس وقت درخواست جمع نہیں ہو سکی۔')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="py-12 lg:py-16 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <p className="font-display text-xs font-semibold text-[#B47B14]">
            {pick('Regional Dispatch Desks', 'علاقائی ڈسپیچ دفاتر')}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B192C]">
            {pick('Contact Operations', 'آپریشنز سے رابطہ کریں')}
          </h1>
          <p className="mt-2.5 text-[15px] text-[#475569] leading-relaxed">
            {pick(
              'Submit an inquiry regarding commercial load corridors, independent carrier fleet onboarding, or terminal coverage across Pakistan.',
              'پاکستان بھر میں تجارتی کارگو روٹس، آزاد کیریئر فلیٹ آن بورڈنگ یا ٹرمینل سروسز کے بارے میں اپنا پیغام ارسال کریں۔'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Clean Corporate Contact Form */}
          <Card padding="lg" surface="white" className="lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[#0B192C]">
              {pick('Inquiry Form', 'رابطہ فارم')}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {pick(
                'Send your corridor or fleet onboarding inquiry directly to our regional dispatch team.',
                'اپنا کوریڈور یا فلیٹ رجسٹریشن استفسار براہِ راست ہماری علاقائی ڈسپیچ ٹیم کو بھیجیں۔'
              )}
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {Object.keys(errors).length > 0 ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-start gap-2 text-xs text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {pick(
                      'Please complete all required fields to submit your inquiry.',
                      'اپنی درخواست جمع کرانے کے لیے تمام لازمی خانے پُر کریں۔'
                    )}
                  </span>
                </div>
              ) : null}

              {submitError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-start gap-2 text-xs text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              ) : null}

              {submitted ? (
                <div
                  role="status"
                  className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] p-3.5 flex items-start gap-2.5 text-xs text-[#0F766E]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#0B192C]">
                      {pick('Inquiry Submitted', 'آپ کا پیغام موصول ہو گیا')}
                    </p>
                    <p className="mt-0.5 text-[#475569]">
                      {pick(
                        'Our operations desk will follow up shortly. Reference contact:',
                        'ہماری آپریشنز ٹیم جلد رابطہ کرے گی۔ حوالہ جاتی ای میل:'
                      )}{' '}
                      <span className="ltr-isolate font-mono">{BRAND.supportEmail}</span>
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="contact-name"
                  label={pick('Full Name', 'پورا نام')}
                  placeholder={pick('Your name', 'آپ کا نام')}
                  required
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  error={errors.name}
                />
                <Input
                  id="contact-email"
                  type="email"
                  label={pick('Business Email', 'کاروباری ای میل')}
                  placeholder="name@company.pk"
                  dir="ltr"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  error={errors.email}
                />
                <Input
                  id="contact-phone"
                  type="tel"
                  label={pick('Phone Number', 'فون نمبر')}
                  placeholder="0300-1234567"
                  dir="ltr"
                  required
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  error={errors.phone}
                />
                <Select
                  id="contact-city"
                  label={pick('Nearest City Hub', 'قریبی شہر')}
                  required
                  options={cityOptions}
                  placeholder={pick('Select city', 'شہر منتخب کریں')}
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  error={errors.city}
                />
              </div>

              <Textarea
                id="contact-message"
                label={pick('Message', 'پیغام')}
                rows={4}
                required
                placeholder={pick(
                  'Describe your shipment routes, monthly tonnage, or fleet capacity...',
                  'اپنے روٹس، ماہانہ کارگو وزن یا فلیٹ کی تفصیلات بیان کریں...'
                )}
                value={form.message}
                onChange={(e) => updateField('message', e.target.value)}
                error={errors.message}
              />

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="accent" size="md" rightIcon={ArrowRight} disabled={submitting}>
                  {submitting
                    ? pick('Submitting...', 'ارسال کیا جا رہا ہے...')
                    : pick('Submit Inquiry', 'پیغام ارسال کریں')}
                </Button>
              </div>
            </form>
          </Card>

          {/* Direct Dispatch Contact & Regional Office Directory */}
          <div className="lg:col-span-5 space-y-4">
            <div className="border border-[#223650] rounded-xl bg-[#0B192C] text-white p-5 shadow-[0_1px_2px_rgba(11,25,44,0.08)] space-y-3">
              <p className="font-display text-xs font-semibold text-[#E0A82E]">
                {pick('Central Dispatch Helpline', 'مرکزی ڈسپیچ ہیلپ لائن')}
              </p>
              <div className="space-y-1.5 text-xs">
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#CBD5E1]">{pick('Phone / WhatsApp:', 'فون / واٹس ایپ:')}</span>
                  <a
                    href={`tel:${BRAND.supportPhone}`}
                    className="font-mono font-bold text-white hover:text-[#E0A82E] transition-colors tabular-nums ltr-isolate"
                  >
                    {BRAND.supportPhone}
                  </a>
                </p>
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#CBD5E1]">{pick('Official Email:', 'آفیشل ای میل:')}</span>
                  <a
                    href={`mailto:${BRAND.supportEmail}`}
                    className="font-mono font-semibold text-white hover:text-[#E0A82E] transition-colors ltr-isolate"
                  >
                    {BRAND.supportEmail}
                  </a>
                </p>
              </div>
            </div>

            <div className="border border-[#D8E0E8] rounded-xl overflow-hidden bg-white divide-y divide-[#E2E8F0] shadow-[0_1px_2px_rgba(11,25,44,0.04)]">
              {regionalOffices.map((office) => (
                <div key={office.city} className="p-5 hover:bg-[#F8FAFC] transition-colors">
                  <h3 className="font-display text-sm font-bold text-[#0B192C]">
                    {office.city}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                    {office.address}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <a
                      href={`tel:${office.phone}`}
                      className="font-mono font-bold text-[#0B192C] hover:text-[#B47B14] transition-colors tabular-nums ltr-isolate"
                    >
                      {office.phone}
                    </a>
                    <span className="text-[#64748B]">{office.hours}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
