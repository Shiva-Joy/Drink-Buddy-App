/**
 * Input Validation Utilities
 * Provides validation functions for user inputs to prevent XSS and ensure data integrity
 */

// Email validation
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || typeof email !== 'string') {
    return { valid: false, error: 'Email is required' };
  }
  if (!emailRegex.test(email.trim())) {
    return { valid: false, error: 'Invalid email format' };
  }
  if (email.length > 254) {
    return { valid: false, error: 'Email is too long' };
  }
  return { valid: true, value: email.trim().toLowerCase() };
};

// Password validation
export const validatePassword = (password) => {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password is too long' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: 'Password must contain a lowercase letter' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must contain an uppercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must contain a number' };
  }
  return { valid: true, value: password };
};

// Name validation
export const validateName = (name, fieldName = 'Name') => {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: `${fieldName} is required` };
  }
  const trimmed = name.trim();
  if (trimmed.length < 2) {
    return { valid: false, error: `${fieldName} must be at least 2 characters` };
  }
  if (trimmed.length > 50) {
    return { valid: false, error: `${fieldName} is too long (max 50 characters)` };
  }
  // Allow letters, spaces, hyphens, apostrophes
  if (!/^[a-zA-Z\s'-]+$/.test(trimmed)) {
    return { valid: false, error: `${fieldName} contains invalid characters` };
  }
  return { valid: true, value: trimmed };
};

// Date of birth validation (must be 21+)
export const validateDateOfBirth = (dateString) => {
  if (!dateString) {
    return { valid: false, error: 'Date of birth is required' };
  }
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return { valid: false, error: 'Invalid date format' };
  }
  
  const today = new Date();
  const age = today.getFullYear() - date.getFullYear();
  const monthDiff = today.getMonth() - date.getMonth();
  const dayDiff = today.getDate() - date.getDate();
  
  const actualAge = monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? age - 1 : age;
  
  if (actualAge < 21) {
    return { valid: false, error: 'You must be at least 21 years old' };
  }
  if (actualAge > 120) {
    return { valid: false, error: 'Invalid date of birth' };
  }
  
  return { valid: true, value: dateString };
};

// Sanitize text input (prevent XSS)
export const sanitizeText = (text) => {
  if (!text || typeof text !== 'string') return '';
  
  return text
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers
    .trim();
};

// Sanitize HTML (for rich text)
export const sanitizeHTML = (html) => {
  if (!html || typeof html !== 'string') return '';
  
  // Remove all HTML tags except safe ones
  const allowedTags = ['b', 'i', 'u', 'strong', 'em', 'br', 'p'];
  const tagRegex = /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi;
  
  return html.replace(tagRegex, (match, tag) => {
    return allowedTags.includes(tag.toLowerCase()) ? match : '';
  });
};

// Validate registration data
export const validateRegistration = (data) => {
  const errors = {};
  
  const firstNameValidation = validateName(data.firstName, 'First name');
  if (!firstNameValidation.valid) {
    errors.firstName = firstNameValidation.error;
  }
  
  const lastNameValidation = validateName(data.lastName, 'Last name');
  if (!lastNameValidation.valid) {
    errors.lastName = lastNameValidation.error;
  }
  
  const emailValidation = validateEmail(data.email);
  if (!emailValidation.valid) {
    errors.email = emailValidation.error;
  }
  
  const passwordValidation = validatePassword(data.password);
  if (!passwordValidation.valid) {
    errors.password = passwordValidation.error;
  }
  
  const dobValidation = validateDateOfBirth(data.dateOfBirth);
  if (!dobValidation.valid) {
    errors.dateOfBirth = dobValidation.error;
  }
  
  const isValid = Object.keys(errors).length === 0;
  
  return {
    valid: isValid,
    errors,
    sanitizedData: isValid ? {
      firstName: firstNameValidation.value,
      lastName: lastNameValidation.value,
      email: emailValidation.value,
      password: passwordValidation.value,
      dateOfBirth: dobValidation.value,
    } : null,
  };
};

// Validate login data
export const validateLogin = (email, password) => {
  const errors = {};
  
  const emailValidation = validateEmail(email);
  if (!emailValidation.valid) {
    errors.email = emailValidation.error;
  }
  
  if (!password || password.length < 1) {
    errors.password = 'Password is required';
  }
  
  const isValid = Object.keys(errors).length === 0;
  
  return {
    valid: isValid,
    errors,
    sanitizedData: isValid ? {
      email: emailValidation.value,
      password,
    } : null,
  };
};

// Validate session data
export const validateSessionData = (data) => {
  const errors = {};
  
  if (!data.drinkCount || data.drinkCount < 0) {
    errors.drinkCount = 'Invalid drink count';
  }
  
  if (!data.alcoholType || typeof data.alcoholType !== 'string') {
    errors.alcoholType = 'Alcohol type is required';
  }
  
  if (!data.startTime) {
    errors.startTime = 'Start time is required';
  }
  
  const isValid = Object.keys(errors).length === 0;
  
  return {
    valid: isValid,
    errors,
    sanitizedData: isValid ? {
      ...data,
      alcoholType: sanitizeText(data.alcoholType),
      alcoholName: sanitizeText(data.alcoholName || ''),
      notes: sanitizeText(data.notes || ''),
    } : null,
  };
};

// Validate message content
export const validateMessage = (content, maxLength = 2000) => {
  if (!content || typeof content !== 'string') {
    return { valid: false, error: 'Message cannot be empty' };
  }
  
  const trimmed = content.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Message cannot be empty' };
  }
  
  if (trimmed.length > maxLength) {
    return { valid: false, error: `Message is too long (max ${maxLength} characters)` };
  }
  
  return { valid: true, value: sanitizeText(trimmed) };
};

// Validate URL
export const validateURL = (url) => {
  if (!url || typeof url !== 'string') {
    return { valid: false, error: 'URL is required' };
  }
  
  try {
    const urlObj = new URL(url);
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { valid: false, error: 'Only HTTP and HTTPS URLs are allowed' };
    }
    return { valid: true, value: url };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
};

export default {
  validateEmail,
  validatePassword,
  validateName,
  validateDateOfBirth,
  sanitizeText,
  sanitizeHTML,
  validateRegistration,
  validateLogin,
  validateSessionData,
  validateMessage,
  validateURL,
};
