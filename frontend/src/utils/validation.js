// Client-side validation mirrors the backend rules for a better experience.
// The backend is still the source of truth and re-validates everything.
export const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const USERNAME_RULE = /^[A-Za-z0-9_]{3,30}$/;
const NAME_RULE = /^[\p{L}\p{M}' .-]+$/u;

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function validateSignup({ username, email, password, confirmPassword }) {
  const e = {};
  if (!username.trim()) e.username = 'Username is required';
  else if (!USERNAME_RULE.test(username.trim())) e.username = 'Use 3-30 letters, numbers or underscores';
  if (!email.trim()) e.email = 'Email is required';
  else if (!EMAIL_RULE.test(email.trim())) e.email = 'Enter a valid email address';
  if (!password) e.password = 'Password is required';
  else if (!PASSWORD_RULE.test(password)) e.password = 'Use 8-64 characters with at least one letter and one number';
  if (!confirmPassword) e.confirmPassword = 'Please confirm your password';
  else if (confirmPassword !== password) e.confirmPassword = 'Passwords do not match';
  return e;
}

export function validateLogin({ identifier, password }) {
  const e = {};
  const value = identifier.trim();
  if (!value) e.identifier = 'Username or email is required';
  else if (value.includes('@') && !EMAIL_RULE.test(value)) e.identifier = 'Enter a valid email address';
  if (!password) e.password = 'Password is required';
  return e;
}

export function validateEmployee(v) {
  const e = {};
  const text = (key, label) => {
    const val = (v[key] || '').trim();
    if (!val) e[key] = `${label} is required`;
    else if (val.length > 50) e[key] = `${label} must be at most 50 characters`;
    return val;
  };
  const first = text('first_name', 'First name');
  if (first && !e.first_name && !NAME_RULE.test(first)) e.first_name = 'First name contains invalid characters';
  const last = text('last_name', 'Last name');
  if (last && !e.last_name && !NAME_RULE.test(last)) e.last_name = 'Last name contains invalid characters';
  text('position', 'Position');
  text('department', 'Department');

  const email = (v.email || '').trim();
  if (!email) e.email = 'Email is required';
  else if (!EMAIL_RULE.test(email)) e.email = 'Enter a valid email address';

  const salary = Number(v.salary);
  if (v.salary === '' || v.salary === null || v.salary === undefined) e.salary = 'Salary is required';
  else if (!Number.isFinite(salary) || salary <= 0) e.salary = 'Salary must be a positive number';

  if (!v.date_of_joining) e.date_of_joining = 'Date of joining is required';
  else if (Number.isNaN(new Date(v.date_of_joining).getTime())) e.date_of_joining = 'Enter a valid date';

  return e;
}

// Returns an error message, or null when the file is acceptable.
export function validateImage(file) {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP image.';
  if (file.size > MAX_IMAGE_BYTES) return `This image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 2 MB.`;
  return null;
}
