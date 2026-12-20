import React, { useState, FormEvent } from 'react';
import Card from './common/Card';
import Button from './common/Button';
import ViewHeader from './common/ViewHeader';
import { ErrorText } from './common/ErrorText';
import { useTranslation } from '../hooks/useTranslation';

interface ContactProps {
  onBack: () => void;
}

const ISSUES = 'https://github.com/nikshith-nooka/Plastivize-AI/issues';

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

const TextareaField: React.FC<{label: string, value: string, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void, placeholder?: string}> = ({ label, value, onChange, placeholder }) => (
  <div>
      <label htmlFor={fieldId(label)} className="block text-sm font-medium text-brand-text-light mb-1">{label}</label>
      <textarea
          id={fieldId(label)}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          rows={5}
          className="w-full px-4 py-2 bg-brand-gray text-brand-text placeholder-gray-400 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-green"
      />
  </div>
);

const Contact: React.FC<ContactProps> = ({ onBack }) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  // No server and no mailbox: the message becomes a public GitHub issue that you check and submit yourself.
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setError('Write a short title and your message.');
      return;
    }
    if (title.length > 200 || message.length > 5000) {
      setError('Please keep the title under 200 characters and the message under 5,000.');
      return;
    }
    setError(null);
    const url = `${ISSUES}/new?title=${encodeURIComponent(title.trim())}&body=${encodeURIComponent(message.trim())}`;
    window.open(url, '_blank', 'noopener');
  };

  return (
    <div>
      <ViewHeader title={t('contactUs')} onBack={onBack} />
      <div className="max-w-4xl mx-auto md:grid md:grid-cols-2 md:gap-8 items-start">
        <div className="space-y-6">
            <Card>
              <h2 className="text-xl font-bold text-brand-text mb-2">Report a problem or suggest an idea</h2>
              <p className="text-brand-text-light mb-4">Plastivize has no mailbox. Your message opens as a new <strong>public</strong> issue on GitHub, where you can check it and press submit (a free GitHub account is needed). Don't include personal details.</p>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <InputField
                    label="Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="The scanner said PET for a yoghurt pot"
                />
                 <TextareaField
                    label="Your Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What happened, and what did you expect?"
                />
                {error && <ErrorText>{error}</ErrorText>}
                <Button type="submit">
                    Open on GitHub
                </Button>
              </form>
            </Card>
        </div>
        <div className="space-y-6 mt-6 md:mt-0">
            <Card>
                <h3 className="text-lg font-bold text-brand-text mb-3">Where messages go</h3>
                <div className="space-y-3 text-brand-text-light">
                    <p>Open issues are listed at <a className="font-semibold text-brand-green-dark underline underline-offset-4" href={ISSUES} target="_blank" rel="noopener noreferrer">github.com/nikshith-nooka/Plastivize-AI/issues</a>.</p>
                    <p>There is no phone line or postal address.</p>
                </div>
            </Card>
            <Card>
                <h3 className="text-lg font-bold text-brand-text mb-3">Frequently Asked Questions</h3>
                <div className="space-y-3 text-sm">
                    <div>
                        <p className="font-semibold text-brand-text">How accurate is the plastic scanner?</p>
                        <p className="text-brand-text-light">Treat it as a good first guess. It does best with clear photos of everyday packaging, can be wrong with unusual items, and asks you when it isn't sure. On 24 photos from outside its training set it got 12 right. The number inside the recycling triangle on the item is always the best guide.</p>
                    </div>
                     <div>
                        <p className="font-semibold text-brand-text">How are Eco-Points calculated?</p>
                        <p className="text-brand-text-light">10 points for each scan. They are for fun: kept only in this browser, worth nothing outside the app, and the app can't see whether you recycled the item.</p>
                    </div>
                </div>
            </Card>
        </div>
      </div>
    </div>
  );
};

export default Contact;