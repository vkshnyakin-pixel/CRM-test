import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const COOKIE_NAME = 'cleancrm_auth';

export function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || 'admin123';
}

export function isLoggedIn() {
  return cookies().get(COOKIE_NAME)?.value === getAdminPassword();
}

export function requireAuth() {
  if (!isLoggedIn()) redirect('/login');
}

export function authCookieName() {
  return COOKIE_NAME;
}
