import {
  validateEmail,
  validatePassword,
  validateName,
  validateDateOfBirth,
  sanitizeText,
  validateRegistration,
} from '../../src/utils/validation';

describe('Validation Utilities', () => {
  describe('validateEmail', () => {
    it('should validate correct email', () => {
      const result = validateEmail('test@example.com');
      expect(result.valid).toBe(true);
      expect(result.value).toBe('test@example.com');
    });

    it('should reject invalid email format', () => {
      const result = validateEmail('invalid-email');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid email');
    });

    it('should reject empty email', () => {
      const result = validateEmail('');
      expect(result.valid).toBe(false);
    });

    it('should trim and lowercase email', () => {
      const result = validateEmail('  TEST@EXAMPLE.COM  ');
      expect(result.valid).toBe(true);
      expect(result.value).toBe('test@example.com');
    });
  });

  describe('validatePassword', () => {
    it('should validate strong password', () => {
      const result = validatePassword('Password123');
      expect(result.valid).toBe(true);
    });

    it('should reject short password', () => {
      const result = validatePassword('Pass1');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('at least 8 characters');
    });

    it('should reject password without uppercase', () => {
      const result = validatePassword('password123');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('uppercase');
    });

    it('should reject password without lowercase', () => {
      const result = validatePassword('PASSWORD123');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('lowercase');
    });

    it('should reject password without number', () => {
      const result = validatePassword('PasswordABC');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('number');
    });
  });

  describe('validateName', () => {
    it('should validate correct name', () => {
      const result = validateName('John Doe');
      expect(result.valid).toBe(true);
      expect(result.value).toBe('John Doe');
    });

    it('should reject short name', () => {
      const result = validateName('J');
      expect(result.valid).toBe(false);
    });

    it('should reject name with numbers', () => {
      const result = validateName('John123');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('invalid characters');
    });

    it('should accept hyphens and apostrophes', () => {
      const result = validateName("Mary-Jane O'Connor");
      expect(result.valid).toBe(true);
    });
  });

  describe('validateDateOfBirth', () => {
    it('should validate age 21+', () => {
      const date = new Date();
      date.setFullYear(date.getFullYear() - 25);
      const result = validateDateOfBirth(date.toISOString());
      expect(result.valid).toBe(true);
    });

    it('should reject age under 21', () => {
      const date = new Date();
      date.setFullYear(date.getFullYear() - 18);
      const result = validateDateOfBirth(date.toISOString());
      expect(result.valid).toBe(false);
      expect(result.error).toContain('21 years old');
    });

    it('should reject invalid date', () => {
      const result = validateDateOfBirth('invalid-date');
      expect(result.valid).toBe(false);
    });
  });

  describe('sanitizeText', () => {
    it('should remove HTML tags', () => {
      const result = sanitizeText('<script>alert("xss")</script>Hello');
      expect(result).toBe('scriptalert("xss")/scriptHello');
    });

    it('should remove javascript: protocol', () => {
      const result = sanitizeText('javascript:alert("xss")');
      expect(result).toBe('alert("xss")');
    });

    it('should remove event handlers', () => {
      const result = sanitizeText('onclick=alert("xss")');
      expect(result).toBe('alert("xss")');
    });

    it('should trim whitespace', () => {
      const result = sanitizeText('  Hello World  ');
      expect(result).toBe('Hello World');
    });
  });

  describe('validateRegistration', () => {
    it('should validate complete registration data', () => {
      const date = new Date();
      date.setFullYear(date.getFullYear() - 25);
      
      const data = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        password: 'Password123',
        dateOfBirth: date.toISOString(),
      };

      const result = validateRegistration(data);
      expect(result.valid).toBe(true);
      expect(result.sanitizedData).toBeDefined();
    });

    it('should return all validation errors', () => {
      const data = {
        firstName: 'J',
        lastName: '',
        email: 'invalid',
        password: 'weak',
        dateOfBirth: 'invalid',
      };

      const result = validateRegistration(data);
      expect(result.valid).toBe(false);
      expect(Object.keys(result.errors).length).toBeGreaterThan(0);
    });
  });
});
