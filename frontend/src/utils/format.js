const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 });

export const formatSalary = (value) => (Number.isFinite(Number(value)) ? currency.format(Number(value)) : '-');

// Dates are stored at midnight UTC, so format in UTC to avoid showing the previous day.
export const formatDate = (value) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
};

// For <input type="date">: "YYYY-MM-DD"
export const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const fullName = (e) => `${e?.first_name || ''} ${e?.last_name || ''}`.trim();
