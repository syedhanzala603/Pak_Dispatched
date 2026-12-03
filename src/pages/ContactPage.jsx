import {useState} from 'react';
import {AlertCircle, ArrowRight, CheckCircle2} from 'lucide-react';
import {Button, Card, Input, Select, Textarea} from '../components/ui/index.js';
import {SHIPPER_CITIES} from '../data/shipperData.js';
import {BRAND} from '../styles/tokens.js';

const REGIONAL_OFFICES = [
  {
    city: 'Karachi Operations Hub',
    address: 'Suite 402, Trade Centre, SITE Industrial Area, Karachi',
    phone: '+92 (21) 111-725-377',
    hours: 'Mon – Sat · 08:00 – 22:00 PKT',
  },
  {
    city: 'Lahore Corridor Desk',
    address: 'Plot 19, Sundar Logistics Park, Raiwind Road, Lahore',
    phone: '+92 (42) 3529-4410',
    hours: 'Mon – Sat · 08:00 – 22:00 PKT',
  },
  {
    city: 'Islamabad North Terminal',
    address: 'Dry Port Road, Sector I-10/3, Islamabad',
    phone: '+92 (51) 443-8820',
    hours: 'Mon – Sat · 09:00 – 20:00 PKT',
  },
];

export function ContactPage() {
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

  function updateField(field, value) {
    setForm((prev) => ({...prev, [field]: value}));
    if (errors[field]) setErrors((prev) => ({...prev, [field]: ''}));
    if (submitted) setSubmitted(false);
    if (submitError) setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Enter your full name.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid business email.';
    }
    if (!form.phone.trim()) nextErrors.phone = 'Enter your phone number.';
    if (!form.city) nextErrors.city = 'Select your nearest city hub.';
    if (!form.message.trim()) nextErrors.message = 'Describe your freight or carrier inquiry.';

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
        throw new Error(data.error || 'Unable to submit inquiry right now.');
      }

      setErrors({});
      setSubmitted(true);
      setForm({name: '', email: '', phone: '', city: '', message: ''});
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="py-12 lg:py-16 bg-[#F4F6F8] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <p className="font-display text-xs font-semibold text-[#B47B14]">
            Regional Dispatch Desks
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B192C]">
            Contact Operations
          </h1>
          <p className="mt-2.5 text-[15px] text-[#475569] leading-relaxed">
            Submit an inquiry regarding commercial load corridors, independent carrier fleet
            onboarding, or terminal coverage across Pakistan.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Clean Corporate Contact Form */}
          <Card padding="lg" surface="white" className="lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-[#0B192C]">
              Inquiry Form
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Send your corridor or fleet onboarding inquiry directly to our regional dispatch team.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {Object.keys(errors).length > 0 ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-3 flex items-start gap-2 text-xs text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Please complete all required fields to submit your inquiry.</span>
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
                    <p className="font-semibold text-[#0B192C]">Inquiry Submitted</p>
                    <p className="mt-0.5 text-[#475569]">
                      Our operations desk will follow up shortly. Reference contact: {BRAND.supportEmail}
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="contact-name"
                  label="Full Name"
                  placeholder="Your name"
                  required
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  error={errors.name}
                />
                <Input
                  id="contact-email"
                  type="email"
                  label="Business Email"
                  placeholder="name@company.pk"
                  required
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  error={errors.email}
                />
                <Input
                  id="contact-phone"
                  type="tel"
                  label="Phone Number"
                  placeholder="0300-1234567"
                  required
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  error={errors.phone}
                />
                <Select
                  id="contact-city"
                  label="Nearest City Hub"
                  required
                  options={SHIPPER_CITIES}
                  placeholder="Select city"
                  value={form.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  error={errors.city}
                />
              </div>

              <Textarea
                id="contact-message"
                label="Message"
                rows={4}
                required
                placeholder="Describe your shipment routes, monthly tonnage, or fleet capacity..."
                value={form.message}
                onChange={(e) => updateField('message', e.target.value)}
                error={errors.message}
              />

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="accent" size="md" rightIcon={ArrowRight} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Inquiry'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Regional Office Directory */}
          <div className="lg:col-span-5 border border-[#D8E0E8] rounded-xl overflow-hidden bg-white divide-y divide-[#E2E8F0] shadow-[0_1px_2px_rgba(11,25,44,0.04)]">
            {REGIONAL_OFFICES.map((office) => (
              <div key={office.city} className="p-5 hover:bg-[#F8FAFC] transition-colors">
                <h3 className="font-display text-sm font-bold text-[#0B192C]">
                  {office.city}
                </h3>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                  {office.address}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0B192C] tabular-nums">
                    {office.phone}
                  </span>
                  <span className="text-[#64748B]">{office.hours}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
