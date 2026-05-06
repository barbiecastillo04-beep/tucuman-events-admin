"use client";

import { useState, useEffect } from 'react';
import { Notification } from '@/lib/db';

export default function Navbar() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      setNotifications(data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => n.is_read === 0).length;

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      });
      fetchNotifications();
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  return (
    <nav className="navbar">
      <div className="container flex-between" style={{ padding: '1rem 2rem' }}>
        <div className="brand">
          <span className="brand-icon">✨</span>
          <span className="brand-text">Tucumán Events Admin</span>
        </div>
        
        <div style={{ position: 'relative' }}>
          <button 
            className="btn" 
            style={{ background: 'transparent', padding: '0.5rem', position: 'relative' }}
            onClick={() => {
              setShowDropdown(!showDropdown);
              if (!showDropdown && unreadCount > 0) handleMarkAllRead();
            }}
          >
            <span style={{ fontSize: '1.5rem' }}>🔔</span>
            {unreadCount > 0 && (
              <span style={{ 
                position: 'absolute', top: '0', right: '0', 
                background: '#ef4444', color: 'white', 
                borderRadius: '9999px', fontSize: '0.7rem', 
                padding: '2px 6px', fontWeight: 'bold' 
              }}>
                {unreadCount}
              </span>
            )}
          </button>

          {showDropdown && (
            <div className="glass-card" style={{ 
              position: 'absolute', top: '100%', right: '0', 
              width: '320px', padding: '1rem', marginTop: '0.5rem',
              zIndex: 100, maxHeight: '400px', overflowY: 'auto'
            }}>
              <h3 style={{ marginBottom: '1rem', fontSize: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
                Notificaciones
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {notifications.length === 0 ? (
                  <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>No hay notificaciones</p>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} style={{ 
                      fontSize: '0.875rem', 
                      padding: '0.5rem', 
                      background: n.is_read ? 'transparent' : 'rgba(79, 70, 229, 0.2)',
                      borderRadius: '0.5rem'
                    }}>
                      <p>{n.message}</p>
                      <span style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        {new Date(n.timestamp).toLocaleString('es-AR')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
