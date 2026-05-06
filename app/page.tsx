"use client";

import { useEffect, useState } from 'react';
import { Place, AuditLog } from '@/lib/db';
import Link from 'next/link';

export default function Dashboard() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({ name: '', location: '', category: '' });

  const fetchPlacesAndLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/places');
      const data = await res.json();
      setPlaces(data);

      const logsRes = await fetch('/api/logs');
      const logsData = await logsRes.json();
      setLogs(logsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlacesAndLogs();
  }, []);

  const handleEdit = (place: Place) => {
    setFormData({ name: place.name, location: place.location, category: place.category });
    setEditingId(place.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este registro?')) return;
    try {
      await fetch(`/api/places/${id}`, { method: 'DELETE' });
      fetchPlacesAndLogs();
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  const handleToggleActive = async (place: Place) => {
    try {
      await fetch(`/api/places/${place.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...place, is_active: place.is_active ? 0 : 1 }),
      });
      fetchPlacesAndLogs();
    } catch (error) {
      console.error('Error toggling state:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const res = await fetch(`/api/places/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.error || 'Error al guardar');
        }
      } else {
        const res = await fetch('/api/places', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.error || 'Error al guardar');
        }
      }
      setShowForm(false);
      setFormData({ name: '', location: '', category: '' });
      setEditingId(null);
      fetchPlacesAndLogs();
    } catch (error: any) {
      console.error('Error saving:', error);
      alert(error.message); // Muestra la razón del duplicado dada por la IA
    }
  };

  return (
    <div>
      <div className="flex-between">
        <h1>Dashboard</h1>
        <button 
          className="btn btn-primary" 
          onClick={() => {
            setFormData({ name: '', location: '', category: '' });
            setEditingId(null);
            setShowForm(!showForm);
          }}
        >
          {showForm ? '✕ Cancelar' : '✨ Agregar Nuevo'}
        </button>
      </div>

      {showForm && (
        <div className="glass-card" style={{ marginBottom: '2rem' }}>
          <h2>{editingId ? 'Editar Lugar' : 'Nuevo Lugar'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Nombre</label>
              <input 
                required 
                value={formData.name} 
                onChange={e => setFormData({...formData, name: e.target.value})} 
                placeholder="Ej: Bar Irlanda"
              />
            </div>
            <div className="form-group">
              <label>Ubicación</label>
              <input 
                required 
                value={formData.location} 
                onChange={e => setFormData({...formData, location: e.target.value})} 
                placeholder="Ej: Catamarca 380, San Miguel de Tucumán"
              />
            </div>
            <div className="form-group">
              <label>Categoría</label>
              <input 
                required 
                value={formData.category} 
                onChange={e => setFormData({...formData, category: e.target.value})} 
                placeholder="Ej: Bar, Boliche, Restaurante"
              />
            </div>
            <button type="submit" className="btn btn-primary">Guardar</button>
          </form>
        </div>
      )}

      {loading ? (
        <p>Cargando datos...</p>
      ) : (
        <div className="grid">
          {places.map(place => (
            <div key={place.id} className="glass-card" style={{ opacity: place.is_active ? 1 : 0.6 }}>
              <div className="flex-between" style={{ marginBottom: '1rem' }}>
                <span className="badge badge-category">{place.category}</span>
                <span className="badge badge-source">{place.source}</span>
                {!place.is_active && <span className="badge badge-inactive">Inactivo</span>}
              </div>
              <h2 style={{ marginBottom: '0.5rem', fontSize: '1.25rem' }}>{place.name}</h2>
              <p style={{ color: '#94a3b8', fontSize: '0.875rem', marginBottom: '1rem' }}>📍 {place.location}</p>
              
              <div className="actions flex-between" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div className="flex-gap" style={{ flexWrap: 'wrap' }}>
                  <Link href={`/places/${place.id}/events`} className="btn btn-sm" style={{ background: '#3b82f6', color: 'white' }}>📅 Eventos</Link>
                  <button className="btn btn-sm btn-primary" onClick={() => handleEdit(place)}>📝 Editar</button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(place.id)}>🗑️ Eliminar</button>
                </div>
                <button 
                  className="btn btn-sm" 
                  style={{ background: 'transparent', color: '#cbd5e1', border: '1px solid #cbd5e1' }}
                  onClick={() => handleToggleActive(place)}
                >
                  {place.is_active ? '🚫 Desactivar' : '✅ Activar'}
                </button>
              </div>
            </div>
          ))}
          {places.length === 0 && <p>No hay lugares registrados. Ejecuta el script de sincronización.</p>}
        </div>
      )}

      {/* Historial de Cambios */}
      <div style={{ marginTop: '4rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>
          Última Actividad
        </h2>
        <div className="glass-card" style={{ padding: '1rem', maxHeight: '400px', overflowY: 'auto' }}>
          {logs.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>No hay actividad reciente.</p>
          ) : (
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '0.5rem' }}>Fecha y Hora</th>
                  <th style={{ padding: '0.5rem' }}>Acción</th>
                  <th style={{ padding: '0.5rem' }}>Entidad</th>
                  <th style={{ padding: '0.5rem' }}>Detalles</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>
                      {new Date(log.timestamp).toLocaleString('es-AR')}
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>
                      <span className={`badge ${
                        log.action === 'CREATE' ? 'badge-success' : 
                        log.action === 'DELETE' ? 'badge-inactive' : 'badge-source'
                      }`} style={{ background: log.action === 'CREATE' ? 'rgba(16, 185, 129, 0.1)' : undefined, color: log.action === 'CREATE' ? '#34d399' : undefined }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem 0.5rem' }}>{log.entity}</td>
                    <td style={{ padding: '0.75rem 0.5rem', color: '#cbd5e1', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {log.details ? log.details : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
