// WebSocket hook for real-time updates in BANKADA
import { useEffect, useRef, useState, useCallback } from 'react';
import { toast } from 'sonner';

export const useWebSocket = (userId, userRole, token) => {
  const ws = useRef(null);
  const [connected, setConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const reconnectTimeout = useRef(null);

  const connect = useCallback(() => {
    if (!userId || !userRole) return;

    const wsUrl = `ws://localhost:8001/ws/${userId}/${userRole}`;
    
    try {
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('WebSocket connected');
        setConnected(true);
        // Send ping every 30 seconds to keep connection alive
        const pingInterval = setInterval(() => {
          if (ws.current?.readyState === WebSocket.OPEN) {
            ws.current.send(JSON.stringify({ type: 'ping' }));
          }
        }, 30000);
        ws.current.pingInterval = pingInterval;
      };

      ws.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log('WebSocket message:', message);
          setLastMessage(message);

          // Handle different message types
          if (message.type === 'order_assigned' && userRole === 'rider') {
            toast.info('Nova entrega atribuída!');
          } else if (message.type === 'new_order' && userRole === 'rider') {
            toast.info('Nova entrega disponível!');
          } else if (message.type === 'status_change' && userRole === 'buyer') {
            toast.info('Atualização do pedido');
          } else if (message.type === 'part_request_response' && userRole === 'buyer') {
            toast.success('Nova resposta ao seu pedido!');
          }
        } catch (error) {
          console.error('WebSocket message parse error:', error);
        }
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      ws.current.onclose = () => {
        console.log('WebSocket disconnected');
        setConnected(false);
        if (ws.current?.pingInterval) {
          clearInterval(ws.current.pingInterval);
        }
        // Reconnect after 5 seconds
        reconnectTimeout.current = setTimeout(connect, 5000);
      };
    } catch (error) {
      console.error('WebSocket connection error:', error);
    }
  }, [userId, userRole]);

  const disconnect = useCallback(() => {
    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
    }
    if (ws.current) {
      if (ws.current.pingInterval) {
        clearInterval(ws.current.pingInterval);
      }
      ws.current.close();
      ws.current = null;
    }
    setConnected(false);
  }, []);

  const sendMessage = useCallback((message) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    }
  }, []);

  const updateLocation = useCallback((latitude, longitude) => {
    if (userRole === 'rider') {
      sendMessage({
        type: 'location_update',
        latitude,
        longitude
      });
    }
  }, [userRole, sendMessage]);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return {
    connected,
    lastMessage,
    sendMessage,
    updateLocation,
    disconnect
  };
};

export default useWebSocket;
