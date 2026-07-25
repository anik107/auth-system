import type { Metadata } from 'next';
import { ProfileView } from '@/components/dashboard/profile-view';

export const metadata: Metadata = {
  title: 'Profile',
  description: 'Your account details, roles and active sessions.',
};

export default function ProfilePage() {
  return <ProfileView />;
}
