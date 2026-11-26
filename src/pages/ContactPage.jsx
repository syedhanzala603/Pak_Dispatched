import {useState} from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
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

  function updateField(field, value) {
    setForm((prev) => ({...prev, [field]: value}));
    if (errors[field]) setErrors((prev) => ({...prev, [field]: ''}));
    if (submitted) setSubmitted(false);
  }

  function handleSubmit(event) {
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

    setErrors({});
    setSubmitted(true);
    setForm({name: '', email: '', phone: '', city: '', message: ''});
  }

  return (
    <section className="py-12 lg:py-20 bg-[#101722]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="font-mono text-xs font-semibold text-[#F4B942]">
            {BRAND.name.toUpperCase()} · REGIONAL SUPPORT
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F7FA]">
            Contact Dispatch Operations
          </h1>
          <p className="mt-3 text-base text-[#AAB6C5] leading-relaxed">
            Reach our regional coordinators in Karachi, Lahore, and Islamabad for shipper
            onboarding, fleet verification, or corridor rate inquiries.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Form */}
          <Card padding="lg" className="lg:col-span-7">
            <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
              Send an Inquiry
            </h2>
            <p className="mt-1 text-xs text-[#8A99AD]">
              Frontend demo form with validation and instant local confirmation
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              {Object.keys(errors).length > 0 ? (
                <div
                  role="alert"
                  className="rounded-lg bg-[#31181D] border border-[#6E2C36] p-3.5 flex items-start gap-2.5 text-sm text-[#FCA5A5]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Please complete all required fields to submit your inquiry.</span>
                </div>
              ) : null}

              {submitted ? (
                <div
                  role="status"
                  className="rounded-lg bg-[#0F2F2E] border border-[#1E5C58] p-4 flex items-start gap-2.5 text-sm text-[#5EEAD4]"
                >
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#F5F7FA]">Inquiry Logged (Demo)</p>
                    <p className="mt-0.5 text-xs text-[#AAB6C5]">
                      Our regional coordinator will follow up via {BRAND.supportEmail}.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Input
                  id="contact-name"
                  label="Full Name"
                  placeholder="Your name"
                  required
                  leftIcon={User}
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
                  leftIcon={Mail}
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
                  leftIcon={Phone}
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
                placeholder="Tell us about your shipment routes, monthly tonnage, or fleet capacity..."
                value={form.message}
                onChange={(e) => updateField('message', e.target.value)}
                error={errors.message}
              />

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="accent" size="lg" rightIcon={ArrowRight}>
                  Submit Inquiry
                </Button>
              </div>
            </form>
          </Card>

          {/* Regional Hubs */}
          <div className="lg:col-span-5 space-y-4">
            {REGIONAL_OFFICES.map((office) => (
              <Card key={office.city} padding="md">
                <div className="flex items-start gap-3">
                  <span className="h-9 w-9 rounded-lg bg-[#101722] border border-[#2D3B4D] text-[#F4B942] flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#F5F7FA]">
                      {office.city}
                    </h3>
                    <p className="mt-1 text-xs text-[#AAB6C5] leading-relaxed">
                      {office.address}
                    </p>
                    <p className="mt-2 font-mono text-xs font-semibold text-[#F4B942] tabular-nums">
                      {office.phone}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8A99AD]">{office.hours}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
