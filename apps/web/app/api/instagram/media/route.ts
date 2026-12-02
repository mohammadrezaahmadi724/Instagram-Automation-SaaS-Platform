import { jsonError, readCookie } from '../../../../src/auth/http';
import { currentProfile } from '../../../../src/auth/service';

const mockPosts = [
  { id: 'media-demo', caption: 'پست نمایشی ۱ — mock' },
  { id: 'media-demo-2', caption: 'پست نمایشی ۲ — mock' },
  { id: 'media-demo-3', caption: 'ریلز نمایشی — mock' },
] as const;

export async function GET(request: Request) {
  const token = readCookie(request.headers.get('cookie'), 'directora_session');
  if (!token) return jsonError('وارد نشده‌اید', 401);
  const profile = await currentProfile(token);
  if (!profile.ok || !profile.data.workspace) return jsonError('وارد نشده‌اید', 401);
  if (process.env.INSTAGRAM_API_MODE !== 'mock' && process.env.NODE_ENV === 'production') {
    return jsonError('فهرست پست فقط در محیط mock در دسترس است', 501);
  }
  return Response.json({ posts: mockPosts, source: 'mock' });
}