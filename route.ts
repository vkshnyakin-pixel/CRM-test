export const dynamic = 'force-dynamic';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { authCookieName } from '@/lib/auth';

export async function GET() {
  cookies().delete(authCookieName());
  redirect('/login');
}
