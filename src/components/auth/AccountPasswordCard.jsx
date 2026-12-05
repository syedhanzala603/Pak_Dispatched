import { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { Button, Card } from '../ui/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

export function AccountPasswordCard() {
  const { user, setAccountPassword } = useAuth();
  const { pick } = useLanguage();
  const hasPassword = Boolean(user?.hasPassword);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (hasPassword && !currentPassword) {
      setError(pick('Enter your current password.', 'اپنا موجودہ پاس ورڈ درج کریں۔'));
      return;
    }
    if (!newPassword || newPassword.length < 8 || newPassword.length > 128) {
      setError(
        pick(
          'New password must be between 8 and 128 characters.',
          'نیا پاس ورڈ 8 سے 128 حروف کے درمیان ہونا چاہیے۔'
        )
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        pick(
          'New password and confirmation do not match.',
          'نیا پاس ورڈ اور تصدیقی پاس ورڈ آپس میں مطابقت نہیں رکھتے۔'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      await setAccountPassword({
        currentPassword: hasPassword ? currentPassword : '',
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(
        hasPassword
          ? pick('Email login password updated successfully.', 'ای میل لاگ ان پاس ورڈ کامیابی سے اپ ڈیٹ ہو گیا۔')
          : pick(
              `Email & Password login is now enabled for ${user?.email}. You can sign in using either Google or Email & Password.`,
              `${user?.email} کے لیے ای میل اور پاس ورڈ لاگ ان فعال ہو گیا ہے۔ اب آپ گوگل یا ای میل و پاس ورڈ دونوں سے سائن ان کر سکتے ہیں۔`
            )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : pick('Unable to save password.', 'پاس ورڈ محفوظ نہیں ہو سکا۔')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card padding="lg" surface="white">
      <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-lg bg-[#0B192C] text-[#E0A82E] flex items-center justify-center shrink-0">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              {hasPassword
                ? pick('Change Email Sign-In Password', 'ای میل سائن ان پاس ورڈ تبدیل کریں')
                : pick('Enable Email & Password Sign-In', 'ای میل اور پاس ورڈ سائن ان فعال کریں')}
            </h2>
            <p className="text-xs text-[#64748B]">
              {hasPassword
                ? pick(
                    `Manage email login password for ${user?.email || 'your account'}.`,
                    `${user?.email || 'اپنے اکاؤنٹ'} کے لیے ای میل لاگ ان پاس ورڈ کا انتظام کریں۔`
                  )
                : pick(
                    `Your account (${user?.email || ''}) currently uses Google Sign-In. Set a password to also sign in with Email & Password.`,
                    `آپ کا اکاؤنٹ (${user?.email || ''}) فی الحال گوگل سائن ان استعمال کرتا ہے۔ ای میل اور پاس ورڈ سے سائن ان کے لیے پاس ورڈ سیٹ کریں۔`
                  )}
            </p>
          </div>
        </div>
        <span
          className={[
            'text-[11px] font-semibold px-2.5 py-1 rounded-md border self-start sm:self-auto',
            hasPassword
              ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
              : 'bg-[#FEF9EC] text-[#B45309] border-[#F3D78B]',
          ].join(' ')}
        >
          {hasPassword
            ? pick('Email Login Active', 'ای میل لاگ ان فعال')
            : pick('Google-Only Currently', 'فی الحال صرف گوگل')}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="rounded-lg bg-[#F0FDFA] border border-[#99F6E4] px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#0F766E]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="font-semibold text-[#0B192C]">{success}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {hasPassword ? (
            <div className="space-y-1.5">
              <label
                htmlFor="account-current-password"
                className="block text-xs font-semibold text-[#0F1E33]"
              >
                {pick('Current Password', 'موجودہ پاس ورڈ')}
              </label>
              <input
                id="account-current-password"
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={pick('Enter current password', 'موجودہ پاس ورڈ درج کریں')}
                autoComplete="current-password"
                className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F1E33] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="account-new-password"
              className="block text-xs font-semibold text-[#0F1E33]"
            >
              {hasPassword
                ? pick('New Password', 'نیا پاس ورڈ')
                : pick('Create Password', 'پاس ورڈ بنائیں')}
            </label>
            <input
              id="account-new-password"
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={pick('Min. 8 characters', 'کم از کم 8 حروف')}
              autoComplete="new-password"
              className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F1E33] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="account-confirm-password"
              className="block text-xs font-semibold text-[#0F1E33]"
            >
              {pick('Confirm Password', 'پاس ورڈ کی تصدیق کریں')}
            </label>
            <input
              id="account-confirm-password"
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={pick('Re-enter password', 'پاس ورڈ دوبارہ درج کریں')}
              autoComplete="new-password"
              className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F1E33] focus:outline-none focus:border-[#0B192C] focus:ring-2 focus:ring-[#0B192C]/10 transition-all duration-150"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0B192C] cursor-pointer"
          >
            {showPasswords ? (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {showPasswords
                ? pick('Hide passwords', 'پاس ورڈ چھپائیں')
                : pick('Show passwords', 'پاس ورڈ دکھائیں')}
            </span>
          </button>

          <Button type="submit" variant="primary" size="sm" disabled={submitting} leftIcon={Lock}>
            {submitting
              ? pick('Saving...', 'محفوظ ہو رہا ہے...')
              : hasPassword
              ? pick('Update Password', 'پاس ورڈ اپ ڈیٹ کریں')
              : pick('Set Email Login Password', 'ای میل لاگ ان پاس ورڈ سیٹ کریں')}
          </Button>
        </div>
      </form>
    </Card>
  );
}

