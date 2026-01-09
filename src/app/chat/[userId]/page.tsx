'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useMessages } from '@/hooks/useMessages';
import toast from 'react-hot-toast';

export default function ChatPage({ params }: { params: { userId: string } }) {
  const router = useRouter();
  const { user } = useAuth();
  const [otherUser, setOtherUser] = useState<any>(null);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const conversationId = user && params.userId
    ? [user.id, params.userId].sort().join('_')
    : null;

  const { messages, loading } = useMessages(conversationId);

  useEffect(() => {
    // Fetch other user details
    const fetchOtherUser = async () => {
      try {
        const response = await fetch('/api/users');
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            const foundUser = data.users.find((u: any) => u.id === params.userId);
            setOtherUser(foundUser);
          }
        }
      } catch (error) {
        console.error('Failed to fetch user:', error);
      }
    };

    fetchOtherUser();
  }, [params.userId]);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Mark messages as read
    if (conversationId && messages.length > 0) {
      fetch(`/api/messages/${conversationId}/mark-read`, {
        method: 'POST',
      }).catch(console.error);
    }
  }, [conversationId, messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!messageText.trim() || sending) return;

    setSending(true);
    const tempMessage = messageText;
    setMessageText('');

    try {
      const response = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId: params.userId,
          content: tempMessage,
          type: 'text',
        }),
      });

      const data = await response.json();
      
      if (!data.success) {
        toast.error(data.message);
        setMessageText(tempMessage);
      }
    } catch (error) {
      toast.error('Failed to send message');
      setMessageText(tempMessage);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-4">
          <button
            onClick={() => router.push('/chats')}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          {otherUser ? (
            <div className="flex items-center gap-3 flex-1">
              <div className="relative">
                <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                  <span className="text-gray-700 font-semibold">
                    {otherUser.displayName.charAt(0).toUpperCase()}
                  </span>
                </div>
                {otherUser.isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
                )}
              </div>
              <div>
                <h1 className="font-semibold text-gray-900">{otherUser.displayName}</h1>
                <p className="text-xs text-gray-500">
                  {otherUser.isOnline ? 'Online' : 'Offline'}
                </p>
              </div>
            </div>
          ) : (
            <div className="animate-pulse flex items-center gap-3">
              <div className="w-10 h-10 bg-gray-300 rounded-full" />
              <div className="h-4 bg-gray-300 rounded w-24" />
            </div>
          )}
        </div>
      </header>

      {/* Messages */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 overflow-y-auto">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <div className="space-y-4 pb-4">
            {messages.map((message) => {
              const isSent = message.senderId === user?.id;
              
              return (
                <div
                  key={message.id}
                  className={`flex ${isSent ? 'justify-end' : 'justify-start'} animate-fade-in`}
                >
                  <div className={isSent ? 'chat-bubble-sent' : 'chat-bubble-received'}>
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    <div className={`flex items-center gap-1 mt-1 text-xs ${isSent ? 'text-primary-100' : 'text-gray-500'}`}>
                      <span>{formatTime(message.timestamp)}</span>
                      {isSent && (
                        <svg
                          className={`w-4 h-4 ${message.read ? 'text-blue-300' : 'text-primary-200'}`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                        </svg>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </main>

      {/* Message Input */}
      <footer className="bg-white border-t sticky bottom-0">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto p-4 flex gap-2">
          <input
            type="text"
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 px-4 py-3 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-primary-500"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!messageText.trim() || sending}
            className="bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white p-3 rounded-full transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </footer>
    </div>
  );
}
