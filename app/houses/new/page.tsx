import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { HouseForm } from './house-form';

export const instant = false;

export default async function NewHousePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login');

  return <HouseForm />;
}