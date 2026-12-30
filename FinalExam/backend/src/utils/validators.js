const mongoose = require('mongoose');
const { badRequest } = require('./errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s().]{8,20}$/;

function assertObjectId(id, label = 'ID') {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw badRequest(`${label} không đúng định dạng ObjectId.`);
  }
}

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail(email) {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

function isValidPhone(phone) {
  return typeof phone === 'string' && PHONE_REGEX.test(phone.trim());
}

function parsePositiveNumber(value, label, { min = 0, max = 1e13 } = {}) {
  const num = Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num) || num < min || num > max) {
    throw badRequest(`${label} phải là số hợp lệ từ ${min} đến ${max}.`);
  }
  return num;
}

function sanitizeString(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function escapeRegex(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDate(value, label = 'Ngày giờ') {
  if (!value) {
    throw badRequest(`${label} là bắt buộc.`);
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    throw badRequest(`${label} không đúng định dạng ISO 8601.`);
  }
  return d;
}

module.exports = {
  assertObjectId,
  normalizeEmail,
  isValidEmail,
  isValidPhone,
  parsePositiveNumber,
  sanitizeString,
  escapeRegex,
  parseDate,
};
