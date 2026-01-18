export type ValidationRule = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  custom?: (value: any) => string | null;
  email?: boolean;
  url?: boolean;
  number?: boolean;
  min?: number;
  max?: number;
};

export type ValidationRules = Record<string, ValidationRule>;

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export const validateField = (value: any, rules: ValidationRule): string | null => {
  if (rules.required && (value === null || value === undefined || value === "")) {
    return "Ce champ est requis";
  }

  if (value === null || value === undefined || value === "") {
    return null; // Pas d'erreur si le champ n'est pas requis et est vide
  }

  if (rules.minLength && String(value).length < rules.minLength) {
    return `Minimum ${rules.minLength} caractères requis`;
  }

  if (rules.maxLength && String(value).length > rules.maxLength) {
    return `Maximum ${rules.maxLength} caractères autorisés`;
  }

  if (rules.pattern && !rules.pattern.test(String(value))) {
    return "Format invalide";
  }

  if (rules.email) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(String(value))) {
      return "Email invalide";
    }
  }

  if (rules.url) {
    try {
      new URL(String(value));
    } catch {
      return "URL invalide";
    }
  }

  if (rules.number) {
    if (isNaN(Number(value))) {
      return "Doit être un nombre";
    }
  }

  if (rules.min !== undefined && Number(value) < rules.min) {
    return `La valeur minimum est ${rules.min}`;
  }

  if (rules.max !== undefined && Number(value) > rules.max) {
    return `La valeur maximum est ${rules.max}`;
  }

  if (rules.custom) {
    return rules.custom(value);
  }

  return null;
};

export const validateForm = (data: Record<string, any>, rules: ValidationRules): ValidationResult => {
  const errors: Record<string, string> = {};

  Object.keys(rules).forEach((field) => {
    const error = validateField(data[field], rules[field]);
    if (error) {
      errors[field] = error;
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

// Règles de validation communes
export const commonRules = {
  required: { required: true },
  email: { required: true, email: true },
  phone: {
    required: true,
    pattern: /^[\d\s\-\+\(\)]+$/,
    minLength: 10,
    maxLength: 20,
  },
  url: { url: true },
  positiveNumber: { number: true, min: 0 },
  nonNegativeNumber: { number: true, min: 0 },
};
