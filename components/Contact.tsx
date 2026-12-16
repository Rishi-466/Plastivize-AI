import React, { useState, FormEvent } from 'react';
import Card from './common/Card';
import Button from './common/Button';
import ViewHeader from './common/ViewHeader';
import { useToast } from '../contexts/ToastContext';
import { useTranslation } from '../hooks/useTranslation';

interface ContactProps {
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
  const { addToast } = useToast();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      addToast({ type: 'error', title: 'Missing Fields', message: 'Please fill out all fields to send your message.' });
      return;
    }
    // No server: hand the message to the person's own email app.
    const subject = encodeURIComponent(`Message from ${name.trim()}`);
    const body = encodeURIComponent(`${message.trim()}\n\n${name.trim()}\n${email.trim()}`);
    window.location.href = `mailto:support@plastivize.app?subject=${subject}&body=${body}`;
    addToast({ type: 'success', title: 'Almost there!', message: 'Press send in your email app to send your message.' });
  };

  return (
    <div>
      <ViewHeader title={t('contactUs')} onBack={onBack} />
      <div className="max-w-4xl mx-auto md:grid md:grid-cols-2 md:gap-8 items-start">
        <div className="space-y-6">
            <Card>
              <h2 className="text-xl font-bold text-brand-text mb-2">Get in Touch</h2>
              <p className="text-brand-text-light mb-4">Have questions or feedback? We'd love to hear from you! This is a demo: the contact details on this page are placeholders, so messages are not read yet.</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <InputField 
                    label="Full Name" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                />
                 <InputField 
                    label="Email Address" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    placeholder="you@example.com"
                />
                 <TextareaField 
                    label="Your Message" 
                    value={message} 
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Let us know how we can help..."
                />
                <Button type="submit">
                    Send Message
                </Button>
              </form>
            </Card>
        </div>
        <div className="space-y-6 mt-6 md:mt-0">
            <Card>
                <h3 className="text-lg font-bold text-brand-text mb-3">Contact Information</h3>
                <div className="space-y-3 text-brand-text-light">
                    <p><strong>Email:</strong> support@plastivize.app</p>
                    <p><strong>Phone:</strong> +1 (555) 123-4567</p>
                    <p><strong>Address:</strong> 123 Green Way, Eco City, 98765</p>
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
                        <p className="text-brand-text-light">You earn 10 points for each scan.</p>
                    </div>
                </div>
            </Card>
        </div>
      </div>
    </div>
  );
};

export default Contact;