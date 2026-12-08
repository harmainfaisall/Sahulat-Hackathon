export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPakistaniPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+92|92|0)?3\d{9}$/.test(cleaned);
}

export function isValidCNIC(cnic: string): boolean {
  return /^\d{5}-\d{7}-\d{1}$/.test(cnic.trim());
}

export function validatePasswordStrength(password: string): {
  valid: boolean;
  score: number;
  message: string;
} {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8) {
    return { valid: false, score, message: 'Use at least 8 characters.' };
  }
  if (score < 3) {
    return {
      valid: false,
      score,
      message: 'Include uppercase, lowercase, and at least one number.',
    };
  }
  return { valid: true, score, message: 'Strong password' };
}
