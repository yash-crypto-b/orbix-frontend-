import { format, formatDistanceToNow, isAfter, isBefore } from 'date-fns';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatCurrency(value) {
  if (value == null || Number.isNaN(Number(value))) return '$0';
  return currencyFormatter.format(Number(value));
}

export function formatINR(value) {
  if (value == null || Number.isNaN(Number(value))) return '₹0';
  return inrFormatter.format(Number(value));
}

export function formatNumber(value) {
  if (value == null || Number.isNaN(Number(value))) return '0';
  return compactFormatter.format(Number(value));
}

export function formatDate(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return format(date, 'dd MMM, yyyy');
}

export function formatDateTime(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return format(date, 'dd MMM, yyyy h:mm a');
}

export function timeFromNow(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return formatDistanceToNow(date, { addSuffix: true });
}

export function daysUntil(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  const diff = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff;
}

export function isFuture(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && isAfter(date, new Date());
}

export function isPast(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && isBefore(date, new Date());
}
