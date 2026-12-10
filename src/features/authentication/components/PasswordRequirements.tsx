import React from 'react';
import { Check, X } from 'lucide-react';

interface PasswordRequirementsProps {
  password: string;
}

interface Requirement {
  label: string;
  test: (pass: string) => boolean;
}

const requirements: Requirement[] = [
  { label: 'At least 8 characters long', test: (p) => p.length >= 8 },
  { label: 'At least one uppercase letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { label: 'At least one lowercase letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { label: 'At least one number (0-9)', test: (p) => /\d/.test(p) },
  { label: 'At least one special character (!@#$%^&*)', test: (p) => /[^A-Za-z\d]/.test(p) },
];

export const PasswordRequirements: React.FC<PasswordRequirementsProps> = ({ password }) => {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs space-y-1.5 mt-2">
      <p className="font-semibold text-gray-700 mb-1">Password Requirements:</p>
      {requirements.map((req, idx) => {
        const isMet = req.test(password);
        return (
          <div
            key={idx}
            className={`flex items-center space-x-2 transition-colors ${
              isMet ? 'text-green-600 font-medium' : 'text-gray-500'
            }`}
          >
            {isMet ? (
              <Check className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
            ) : (
              <X className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            )}
            <span>{req.label}</span>
          </div>
        );
      })}
    </div>
  );
};

export function isPasswordStrong(password: string): boolean {
  return requirements.every((r) => r.test(password));
}

