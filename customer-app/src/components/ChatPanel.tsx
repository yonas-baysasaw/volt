import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { X, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { useSocket } from '@/lib/socket';
import { useAuth } from '@/lib/auth';

interface Message {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  createdAt: string;
}

export function ChatPanel({ requestId, onClose }: { requestId: string; onClose: () => void }) {
  const { user } = useAuth();
  const socketRef = useSocket();
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      const chatRes = await api.get(`/chats/request/${requestId}`);
      setChatId(chatRes.data.id);
      const msgRes = await api.get(`/chats/${chatRes.data.id}/messages`);
      setMessages(msgRes.data.messages);
    }
    load().catch(() => {});
  }, [requestId]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !chatId) return;
    socket.emit('chat:join', chatId);
    const onMessage = (msg: Message) => {
      if (msg.chatId === chatId) setMessages((m) => [...m, msg]);
    };
    socket.on('chat:message', onMessage);
    return () => {
      socket.off('chat:message', onMessage);
    };
  }, [socketRef, chatId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function send() {
    if (!draft.trim() || !chatId || !socketRef.current) return;
    socketRef.current.emit('chat:message', { chatId, content: draft.trim() });
    setDraft('');
  }

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
      className="fixed inset-x-0 bottom-0 z-50 max-w-md mx-auto h-[75vh] glass-card rounded-t-3xl rounded-b-none flex flex-col"
    >
      <div className="flex items-center justify-between p-4 border-b border-porcelain-line dark:border-circuit-line">
        <p className="font-display font-semibold">Chat with mechanic</p>
        <button onClick={onClose} className="w-8 h-8 rounded-xl bg-circuit/5 dark:bg-porcelain/10 flex items-center justify-center">
          <X size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-none">
        {messages.map((m) => {
          const mine = m.senderId === user?.id;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                  mine ? 'bg-volt-gradient text-white rounded-br-md' : 'bg-circuit/5 dark:bg-porcelain/10 rounded-bl-md'
                }`}
              >
                {m.content}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-porcelain-line dark:border-circuit-line flex gap-2">
        <input
          className="input-field flex-1"
          placeholder="Type a message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
        />
        <button onClick={send} className="w-11 h-11 rounded-2xl bg-volt-gradient flex items-center justify-center flex-shrink-0">
          <Send size={16} className="text-white" />
        </button>
      </div>
    </motion.div>
  );
}
