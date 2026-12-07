import axios from 'axios';

// Converts any request error into a short, user-friendly message.
// Raw error objects and stack traces are never shown to the user.
export function getErrorMessage(error, context = {}) {
  if (axios.isCancel(error)) return null;

  if (!error?.response) {
    if (error?.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
    return 'Cannot reach the server. Check your connection or try again in a moment.';
  }

  const { status, data, headers } = error.response;
  const serverMessage = typeof data?.message === 'string' ? data.message : null;

  switch (status) {
    case 400:
      return serverMessage || 'Some of the information is invalid. Please check the form.';
    case 401:
      return context.login
        ? 'Incorrect username/email or password.'
        : 'Your session has ended. Please log in again.';
    case 403:
      return 'You do not have access to this employee.';
    case 404:
      return context.notFound || 'The requested record was not found.';
    case 409:
      return serverMessage || 'That record already exists.';
    case 413:
      return 'The file is too large.';
    case 429: {
      const seconds = parseInt(headers?.['retry-after'] || data?.retry_after_seconds, 10);
      const wait = Number.isFinite(seconds)
        ? seconds >= 60 ? `${Math.ceil(seconds / 60)} minute(s)` : `${seconds} second(s)`
        : 'a few minutes';
      return `Too many attempts. Please wait ${wait} and try again.`;
    }
    default:
      return status >= 500
        ? 'The server ran into a problem. Please try again later.'
        : serverMessage || 'Something went wrong. Please try again.';
  }
}

// Maps the backend's [{ field, message }] list onto { fieldName: message } for forms.
export function getFieldErrors(error) {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, e) => {
    if (e.field && !acc[e.field]) acc[e.field] = e.message;
    return acc;
  }, {});
}
