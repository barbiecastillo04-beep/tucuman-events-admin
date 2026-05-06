"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Event, Place } from '@/lib/db';

export default function EventsPage({ params }: { params: { id: string } }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({ title: '', date: '', price: '', description: '' });

  // Calcular la fecha y hora actual local para usarla como "min" en el input
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  const minDatetime = now.toISOString().slice(0, 16);

  const fetchPlaceAndEvents = async () => {
    setLoading(true);
    try {
      // Obtener todos los lugares y filtrar (solución rápida para el MVP)
      const placesRes = await fetch('/api/places');
      const placesData: Place[] = await placesRes.json();
      const currentPlace = placesData.find(p => p.id === params.id);
      setPlace(currentPlace || null);

      // Obtener eventos
      const eventsRes = await fetch(`/api/places/${params.id}/events`);
      const eventsData = await eventsRes.json();
      setEvents(eventsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlaceAndEvents();
  }, [params.id]);

  const handleEdit = (event: Event) => {
    setFormData({ 
      title: event.title, 
      date: event.date, 
      price: event.price, 
      description: event.description || '' 
    });
    setEditingId(event.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este evento?')) return;
    try {
      await fetch(`/api/events/${id}`, { method: 'DELETE' });
      fetchPlaceAndEvents();
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await fetch(`/api/events/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        await fetch(`/api/places/${params.id}/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      }
      setShowForm(false);
      setFormData({ title: '', date: '', price: '', description: '' });
      setEditingId(null);
      fetchPlaceAndEvents();
    } catch (error) {
      console.error('Error saving:', error);
    }
  };

  if (loading) return <div>Cargando eventos...</div>;

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <Link href="/" style={{ color: '#94a3b8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', padding: '0.5rem 1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.5rem' }}>
          &larr; Volver al Dashboard
        </Link>
        <div className="flex-between">
          <div>
            <h1>Eventos en {place?.name || 'Este Lugar'}</h1>
            <p style={{ color: '#94a3b8' }}>📍 {place?.location}</p>
          </div>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              setFormData({ title: '', date: '', price: '', description: '' });
              setEditingId(null);
              setShowForm(!showForm);
            }}
          >
            {showForm ? '✕ Cancelar' : '✨ Agregar Evento'}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="glass-card" style={{ marginBottom: '2rem' }}>
          <h2>{editingId ? 'Editar Evento' : 'Nuevo Evento'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Título del Evento</label>
              <input 
                required 
                value={formData.title} 
                onChange={e => setFormData({...formData, title: e.target.value})} 
                placeholder="Ej: Banda en Vivo / 2x1 Cerveza"
              />
            </div>
            <div className="form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label>Fecha y Hora</label>
                <input 
                  required 
                  type="datetime-local"
                  min={minDatetime}
                  value={formData.date} 
                  onChange={e => setFormData({...formData, date: e.target.value})} 
                />
              </div>
              <div>
                <label>Precio (Entrada/Promoción)</label>
                <input 
                  required 
                  value={formData.price} 
                  onChange={e => setFormData({...formData, price: e.target.value})} 
                  placeholder="Ej: Gratis, $5000, 2x1"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Descripción (Opcional)</label>
              <textarea 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})} 
                placeholder="Detalles del evento..."
                style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', minHeight: '100px' }}
              />
            </div>
            <button type="submit" className="btn btn-primary">Guardar Evento</button>
          </form>
        </div>
      )}

      <div className="grid">
        {events.map(event => (
          <div key={event.id} className="glass-card">
            <h2 style={{ marginBottom: '0.5rem', fontSize: '1.25rem' }}>{event.title}</h2>
            <div style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <span>🗓️ {new Date(event.date).toLocaleString('es-AR')}</span>
              <span>🎟️ {event.price}</span>
            </div>
            {event.description && (
              <p style={{ fontSize: '0.875rem', marginBottom: '1rem', opacity: 0.8 }}>
                {event.description}
              </p>
            )}
            
            <div className="actions flex-gap" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem' }}>
              <button className="btn btn-sm btn-primary" onClick={() => handleEdit(event)}>📝 Editar</button>
              <button className="btn btn-sm btn-danger" onClick={() => handleDelete(event.id)}>🗑️ Eliminar</button>
            </div>
          </div>
        ))}
        {events.length === 0 && <p style={{ color: '#94a3b8' }}>No hay eventos programados en este lugar.</p>}
      </div>
    </div>
  );
}
