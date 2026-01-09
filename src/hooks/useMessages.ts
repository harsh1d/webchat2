'use client';

import { useState, useEffect } from 'react';
import { ref, onValue, off, query, orderByChild } from 'firebase/database';
import { realtimeDb } from '@/lib/firebase';
import { Message } from '@/types';

export function useMessages(conversationId: string | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    const messagesRef = ref(realtimeDb, `messages/${conversationId}`);
    const messagesQuery = query(messagesRef, orderByChild('timestamp'));

    const unsubscribe = onValue(messagesQuery, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const messagesList = Object.values(data) as Message[];
        messagesList.sort((a, b) => a.timestamp - b.timestamp);
        setMessages(messagesList);
      } else {
        setMessages([]);
      }
      setLoading(false);
    });

    return () => {
      off(messagesRef);
    };
  }, [conversationId]);

  return { messages, loading };
}
