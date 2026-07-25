import { redirect } from 'next/navigation';

/**
 * The root is only ever a signpost. `middleware.ts` will bounce this straight on
 * to `/dashboard` for a signed-in visitor, so redirecting to the login route is
 * the correct default for everyone else.
 */
export default function HomePage() {
  redirect('/auth/login');
}
