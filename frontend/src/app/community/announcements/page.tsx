import { feed } from '../feed';
import List, { Notice } from './List';

export const dynamic = 'force-dynamic';

export default async function Notices() {
  const notices = await feed<Notice>('announcements', { cache: 'no-store' });
  return <List initial={notices} />;
}
