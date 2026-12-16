import React, { useState, FormEvent } from 'react';
import Card from './common/Card';
import Button from './common/Button';
import ViewHeader from './common/ViewHeader';
import { useUserData } from '../contexts/UserDataContext';
import { useToast } from '../contexts/ToastContext';
import { useTranslation } from '../hooks/useTranslation';
import { countScanFeedback, exportScanFeedback } from '../services/feedback';

interface ProfileProps {
  onBack: () => void;
}

const fieldId = (label: string) => `field-${label.toLowerCase().replace(/[^a-z]+/g, '-')}`;

// Kept outside the page component so the field keeps focus while typing.
const InputField: React.FC<{label: string, value: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, type?: string, placeholder?: string}> = ({ label, value, onChange, type = 'text', placeholder }) => (
  <div>
      <label htmlFor={fieldId(label)} className="block text-sm font-medium text-brand-text-light mb-1">{label}</label>
      <input
          id={fieldId(label)}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full px-4 py-2 bg-brand-gray text-brand-text placeholder-gray-400 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-green"
      />
  </div>
);

const Profile: React.FC<ProfileProps> = ({ onBack }) => {
  const { userData, updateUsername } = useUserData();
  const { addToast } = useToast();
  const { t } = useTranslation();

  const [newUsername, setNewUsername] = useState(userData.username || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Scan answers saved on this device (services/feedback.ts); downloaded as a file the person can share to improve the scanner.
  const [feedbackCount, setFeedbackCount] = useState<number | null>(null);
  React.useEffect(() => { countScanFeedback().then(setFeedbackCount).catch(() => setFeedbackCount(0)); }, []);
  const downloadFeedback = async () => {
    const blob = new Blob([await exportScanFeedback()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'plastivize-scan-feedback.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleUsernameSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || newUsername.trim() === userData.username) {
      return;
    }
    setIsSavingUsername(true);
    // Simulate API call
    setTimeout(() => {
      updateUsername(newUsername);
      addToast({ type: 'success', title: 'Username Updated', message: `Your username has been changed to ${newUsername}.` });
      setIsSavingUsername(false);
    }, 500);
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
        addToast({ type: 'error', title: 'Missing Fields', message: 'Please fill out all password fields.' });
        return;
    }
    if (newPassword !== confirmPassword) {
        addToast({ type: 'error', title: 'Passwords Do Not Match', message: 'Your new password and confirmation do not match.' });
        return;
    }
    if (newPassword.length < 6) {
        addToast({ type: 'error', title: 'Password Too Short', message: 'Password should be at least 6 characters.' });
        return;
    }

    setIsChangingPassword(true);
    // Simulate API call
    setTimeout(() => {
      addToast({ type: 'info', title: 'Demo Sign-in', message: 'This app keeps no password, so there was nothing to change.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsChangingPassword(false);
    }, 1000);
  };

  return (
    <div>
      <ViewHeader title={t('profile')} onBack={onBack} />
      <div className="max-w-3xl mx-auto space-y-8">
        <Card>
          <h2 className="text-xl font-bold text-brand-text mb-4">Account Information</h2>
          <form onSubmit={handleUsernameSubmit} className="space-y-4">
            <InputField 
              label="Username" 
              value={newUsername} 
              onChange={(e) => setNewUsername(e.target.value)}
            />
            <div className="flex justify-end">
                <Button type="submit" isLoading={isSavingUsername} className="w-auto px-6">
                    {t('saveChanges')}
                </Button>
            </div>
          </form>
        </Card>

        <Card>
          <h2 className="text-xl font-bold text-brand-text mb-4">Change Password</h2>
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <InputField 
                label="Current Password" 
                value={currentPassword} 
                onChange={(e) => setCurrentPassword(e.target.value)}
                type="password"
                placeholder="••••••••"
            />
            <InputField 
                label="New Password" 
                value={newPassword} 
                onChange={(e) => setNewPassword(e.target.value)}
                type="password"
                placeholder="••••••••"
            />
            <InputField 
                label="Confirm New Password" 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)}
                type="password"
                placeholder="••••••••"
            />
              <div className="flex justify-end">
                <Button type="submit" isLoading={isChangingPassword} className="w-auto px-6">
                    Change Password
                </Button>
            </div>
          </form>
        </Card>

        <Card>
          <h2 className="text-xl font-bold text-brand-text mb-2">Scanner Feedback</h2>
          <p className="text-sm text-brand-text-light mb-4">
            When you tell the scanner what an item really is, your answer is saved on this device only (never the photo).
            {feedbackCount !== null && ` You have ${feedbackCount} saved ${feedbackCount === 1 ? 'answer' : 'answers'}.`}
          </p>
          <Button onClick={downloadFeedback} disabled={!feedbackCount} className="w-auto px-6">
            Download my scan feedback
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default Profile;