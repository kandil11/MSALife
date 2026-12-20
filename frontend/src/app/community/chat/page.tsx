'use client';

import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import State from '../State';
import { Send } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { API_GATEWAY_URL } from '@/lib/api';
import { Channel, feed } from '../feed';

type Message = { _id: string; senderName: string; content: string; createdAt: string };

export default function Chat() {
  const { ready, token } = useAuth();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [id, setId] = useState('');
  const [reload, setReload] = useState(0);
  const [phase, setPhase] = useState<'loading' | 'failed' | 'empty' | 'ready'>('loading');

  useEffect(() => {
    if (!token) return;
    let active = true;
    setPhase('loading');
    feed<Channel>('channels', { cache: 'no-store' }).then(items => {
      if (!active) return;
      if (!items?.length) return setPhase(items ? 'empty' : 'failed');
      const requested = new URLSearchParams(location.search).get('channel');
      setPhase('ready');
      setChannels(items);
      setId(items.find(c => c._id === requested)?._id || items[0]._id);
    });
    return () => { active = false; };
  }, [token, reload]);

  if (!ready) return <State loading title="Checking your sign-in..." />;
  if (!token) return <State signIn title="Join the conversation" detail="Sign in with your MSA Life account to read messages and chat with classmates." />;
  if (phase === 'loading') return <State loading title="Finding channels..." />;
  if (phase === 'failed') return <State title="We couldn't load channels" detail="Check your connection and try again." retry={() => setReload(n => n + 1)} />;
  if (phase === 'empty') return <State title="No public channels yet" detail="Check back when your faculty opens a group." />;
  return <div className="space-y-4 rounded-xl border border-border bg-card p-3 sm:p-5">
    <label className="flex items-center gap-3 font-bold">Channel
      <select className="min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background p-2" value={id}
        onChange={event => {
          setId(event.target.value);
          window.history.replaceState(null, '', '?channel=' + event.target.value);
        }}>
        {channels.map(c => <option key={c._id} value={c._id}># {c.name}</option>)}
      </select>
    </label>
    <Room key={id} channelId={id} token={token} />
  </div>;
}

function Room({ channelId, token }: { channelId: string; token: string }) {
  const socket = useRef<Socket | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<'loading' | 'expired' | 'failed' | 'ready'>('loading');
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [warning, setWarning] = useState('');

  useEffect(() => {
    let active = true;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    setStatus('loading');

    const loadHistory = async (initial = false) => {
      try {
        const res = await fetch(`${API_GATEWAY_URL}/api/messages?channelId=${encodeURIComponent(channelId)}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!active) return;
        if (res.status === 401) {
          setStatus('expired');
          return;
        }
        if (!res.ok) {
          if (initial) setStatus('failed');
          return;
        }
        const json = await res.json();
        const history: Message[] = Array.isArray(json?.data) ? json.data : [];
        setMessages(
          history
            .slice()
            .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
            .slice(-100),
        );
        if (initial) setStatus('ready');
      } catch {
        if (active && initial) setStatus('failed');
      }
    };

    const startRestFallback = () => {
      if (pollTimer || !active) return;
      pollTimer = setInterval(() => {
        if (active && !socket.current?.connected) {
          loadHistory(false);
        }
      }, 3000);
    };

    // Always load initial history via API Gateway so chat works immediately online & locally
    loadHistory(true);

    // Attempt WebSocket upgrade when a WebSocket endpoint is available (e.g., localhost or Render/Railway)
    const wsUrl =
      process.env.NEXT_PUBLIC_MESSAGES_URL ||
      (typeof window !== 'undefined' && window.location.hostname === 'localhost'
        ? 'http://localhost:3702'
        : '');

    if (!wsUrl) {
      startRestFallback();
      return () => {
        active = false;
        if (pollTimer) clearInterval(pollTimer);
      };
    }

    const client = io(wsUrl, {
      auth: { token },
      transports: ['websocket'],
      timeout: 5000,
      reconnectionAttempts: 2,
    });
    socket.current = client;

    function receive(message: Message) {
      setMessages(old =>
        [...old.filter(m => m._id !== message._id), message]
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .slice(-100),
      );
    }

    client.on('newMessage', receive);
    client.on('messageUpdated', receive);
    client.on('messageDeleted', ({ _id }) => {
      setMessages(old => old.filter(m => m._id !== _id));
    });
    client.on('connect', () => {
      client.timeout(5000).emitWithAck('joinChannel', { channelId }).catch(() => {});
    });
    client.on('connect_error', error => {
      if (error.message === 'Sign in again') {
        setStatus('expired');
      } else {
        startRestFallback();
      }
    });
    client.on('disconnect', () => {
      startRestFallback();
    });

    return () => {
      active = false;
      if (pollTimer) clearInterval(pollTimer);
      client.removeAllListeners();
      client.disconnect();
      socket.current = null;
    };
  }, [channelId, token, retry]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);

  if (status === 'expired') return <State signIn title="Your session has ended" detail="Sign in again to continue chatting." />;
  if (status === 'failed') return <State title="We couldn't open this chat" detail="Try reconnecting or choose another channel." retry={() => setRetry(n => n + 1)} />;
  if (status === 'loading') return <State loading title="Opening the conversation..." />;

  return <>
    <div ref={log} role="log" aria-label="Conversation" className="h-[45vh] space-y-4 overflow-y-auto rounded-xl bg-background p-4">
      {!messages.length && <p className="py-10 text-center text-muted-foreground">No messages yet. Say hello to your classmates!</p>}
      {messages.map(m => <article key={m._id} className="break-words">
        <strong className="text-secondary">{m.senderName}</strong>
        <time className="ml-3 text-xs text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</time>
        <p className="whitespace-pre-wrap">{m.content}</p>
      </article>)}
    </div>
    <p role="status" className="text-sm text-muted-foreground">{sending ? 'Sending...' : warning}</p>
    <form className="flex gap-2" onSubmit={async event => {
      event.preventDefault();
      if (!draft.trim() || sending) return;
      const content = draft.trim();
      setSending(true);
      setWarning('');
      try {
        if (socket.current?.connected) {
          const reply = await socket.current.timeout(8000).emitWithAck('sendMessage', { channelId, content });
          if (!reply?.ok) throw new Error();
        } else {
          const res = await fetch(`${API_GATEWAY_URL}/api/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ channelId, content }),
          });
          if (res.status === 401) {
            setStatus('expired');
            return;
          }
          const json = await res.json();
          if (!res.ok) throw new Error(json?.message || 'Send failed');
          if (json?.data?._id) {
            const created: Message = json.data;
            setMessages(old =>
              [...old.filter(m => m._id !== created._id), created]
                .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
                .slice(-100),
            );
          }
        }
        setDraft('');
      } catch {
        setWarning('Could not send your message. Please try again.');
      } finally {
        setSending(false);
      }
    }}>
      <input aria-label="Your message" className="min-w-0 flex-1 rounded-lg border border-border bg-background p-3"
        placeholder="Write a message..." maxLength={2000} disabled={sending} value={draft} onChange={e => setDraft(e.target.value)} />
      <button aria-label="Send message" disabled={!draft.trim() || sending}
        className="rounded-lg bg-primary dark:bg-secondary dark:text-background px-4 text-on-primary disabled:opacity-50"><Send size={20}/></button>
    </form>
  </>;
}
