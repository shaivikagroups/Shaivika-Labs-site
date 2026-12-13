export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const bad = (message) => {
  throw new HttpError(400, message);
};

export const forbidden = (message = 'You cannot do this action.') => {
  throw new HttpError(403, message);
};

export const notFound = (message = 'Not found.') => {
  throw new HttpError(404, message);
};

export const str = (value, field, { max = 5000, required = true } = {}) => {
  if (value === undefined || value === null || String(value).trim() === '') {
    if (required) bad(`${field} is required.`);
    return null;
  }
  const text = String(value).trim();
  if (text.length > max) bad(`${field} is too long (max ${max}).`);
  return text;
};

export const pick = (value, allowed, fallback) =>
  allowed.includes(value) ? value : fallback;

export const int = (value, fallback = null) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const bool = (value) => value === true || value === 'true' || value === 1;
