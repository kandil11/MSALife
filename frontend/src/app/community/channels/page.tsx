import { feed, Channel } from '../feed';
import List from './List';

export const revalidate = 60;

export default async function Channels() {
  const channels = await feed<Channel>('channels', { next: { revalidate: 60 } });
  return <List initial={channels} />;
}
