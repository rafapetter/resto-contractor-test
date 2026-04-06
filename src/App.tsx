import React, { useState } from 'react';
import './App.css';

// Types
interface Patient {
  id: string;
  name: string;
  email: string;
  phone: string;
}

interface Doctor {
  id: string;
  name: string;
  specialty: string;
}

interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  duration: number; // minutes
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  notes?: string;
}

// Mock Data
const mockDoctors: Doctor[] = [
  { id: '1', name: 'Dr. Sarah Johnson', specialty: 'Cardiology' },
  { id: '2', name: 'Dr. Michael Chen', specialty: 'Dermatology' },
  { id: '3', name: 'Dr. Emily Rodriguez', specialty: 'Pediatrics' },
];

const mockPatients: Patient[] = [
  { id: '1', name: 'John Doe', email: 'john@email.com', phone: '555-0123' },
  { id: '2', name: 'Jane Smith', email: 'jane@email.com', phone: '555-0124' },
  { id: '3', name: 'Robert Wilson', email: 'robert@email.com', phone: '555-0125' },
];

function App() {
  const [appointments, setAppointments] = useState<Appointment[]>([
    {
      id: '1',
      patientId: '1',
      doctorId: '1',
      date: '2026-04-07',
      time: '09:00',
      duration: 30,
      status: 'scheduled',
      notes: 'Regular checkup'
    },
    {
      id: '2',
      patientId: '2',
      doctorId: '2',
      date: '2026-04-07',
      time: '10:30',
      duration: 45,
      status: 'confirmed',
      notes: 'Follow-up appointment'
    }
  ]);

  const [activeView, setActiveView] = useState<'calendar' | 'new-appointment' | 'appointments'>('calendar');
  const [selectedDate, setSelectedDate] = useState('2026-04-07');

  // Form state for new appointments
  const [newAppointment, setNewAppointment] = useState({
    patientId: '',
    doctorId: '',
    date: '',
    time: '',
    duration: 30,
    notes: ''
  });

  const getDoctorName = (doctorId: string) =>
    mockDoctors.find(d => d.id === doctorId)?.name || 'Unknown Doctor';

  const getPatientName = (patientId: string) =>
    mockPatients.find(p => p.id === patientId)?.name || 'Unknown Patient';

  const getAppointmentsForDate = (date: string) =>
    appointments.filter(app => app.date === date).sort((a, b) => a.time.localeCompare(b.time));

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppointment.patientId || !newAppointment.doctorId || !newAppointment.date || !newAppointment.time) {
      alert('Please fill in all required fields');
      return;
    }

    const appointment: Appointment = {
      id: Date.now().toString(),
      ...newAppointment,
      status: 'scheduled'
    };

    setAppointments(prev => [...prev, appointment]);
    setNewAppointment({
      patientId: '',
      doctorId: '',
      date: '',
      time: '',
      duration: 30,
      notes: ''
    });
    setActiveView('calendar');
  };

  const handleStatusChange = (appointmentId: string, newStatus: Appointment['status']) => {
    setAppointments(prev =>
      prev.map(app =>
        app.id === appointmentId ? { ...app, status: newStatus } : app
      )
    );
  };

  const handleDeleteAppointment = (appointmentId: string) => {
    if (confirm('Are you sure you want to delete this appointment?')) {
      setAppointments(prev => prev.filter(app => app.id !== appointmentId));
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>🏥 ClinicsX Scheduling System</h1>
        <nav className="nav">
          <button
            className={`nav-btn ${activeView === 'calendar' ? 'active' : ''}`}
            onClick={() => setActiveView('calendar')}
          >
            📅 Calendar
          </button>
          <button
            className={`nav-btn ${activeView === 'appointments' ? 'active' : ''}`}
            onClick={() => setActiveView('appointments')}
          >
            📋 All Appointments
          </button>
          <button
            className={`nav-btn ${activeView === 'new-appointment' ? 'active' : ''}`}
            onClick={() => setActiveView('new-appointment')}
          >
            ➕ New Appointment
          </button>
        </nav>
      </header>

      <main className="main">
        {activeView === 'calendar' && (
          <div className="calendar-view">
            <div className="calendar-header">
              <h2>📅 Schedule Calendar</h2>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="date-input"
              />
            </div>

            <div className="appointments-grid">
              <h3>Appointments for {new Date(selectedDate).toLocaleDateString()}</h3>
              {getAppointmentsForDate(selectedDate).length === 0 ? (
                <p className="no-appointments">No appointments scheduled for this date.</p>
              ) : (
                <div className="appointments-list">
                  {getAppointmentsForDate(selectedDate).map(appointment => (
                    <div key={appointment.id} className="appointment-card">
                      <div className="appointment-header">
                        <span className="appointment-time">🕐 {appointment.time}</span>
                        <span className={`appointment-status status-${appointment.status}`}>
                          {appointment.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="appointment-details">
                        <p><strong>👤 Patient:</strong> {getPatientName(appointment.patientId)}</p>
                        <p><strong>👨‍⚕️ Doctor:</strong> {getDoctorName(appointment.doctorId)}</p>
                        <p><strong>⏱️ Duration:</strong> {appointment.duration} minutes</p>
                        {appointment.notes && <p><strong>📝 Notes:</strong> {appointment.notes}</p>}
                      </div>
                      <div className="appointment-actions">
                        <select
                          value={appointment.status}
                          onChange={(e) => handleStatusChange(appointment.id, e.target.value as Appointment['status'])}
                          className="status-select"
                        >
                          <option value="scheduled">Scheduled</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <button
                          onClick={() => handleDeleteAppointment(appointment.id)}
                          className="delete-btn"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeView === 'new-appointment' && (
          <div className="new-appointment-view">
            <h2>➕ Schedule New Appointment</h2>
            <form onSubmit={handleCreateAppointment} className="appointment-form">
              <div className="form-group">
                <label htmlFor="patient">Patient *</label>
                <select
                  id="patient"
                  value={newAppointment.patientId}
                  onChange={(e) => setNewAppointment(prev => ({ ...prev, patientId: e.target.value }))}
                  required
                >
                  <option value="">Select a patient</option>
                  {mockPatients.map(patient => (
                    <option key={patient.id} value={patient.id}>
                      {patient.name} ({patient.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="doctor">Doctor *</label>
                <select
                  id="doctor"
                  value={newAppointment.doctorId}
                  onChange={(e) => setNewAppointment(prev => ({ ...prev, doctorId: e.target.value }))}
                  required
                >
                  <option value="">Select a doctor</option>
                  {mockDoctors.map(doctor => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.name} - {doctor.specialty}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="date">Date *</label>
                  <input
                    type="date"
                    id="date"
                    value={newAppointment.date}
                    onChange={(e) => setNewAppointment(prev => ({ ...prev, date: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="time">Time *</label>
                  <input
                    type="time"
                    id="time"
                    value={newAppointment.time}
                    onChange={(e) => setNewAppointment(prev => ({ ...prev, time: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="duration">Duration (minutes)</label>
                  <select
                    id="duration"
                    value={newAppointment.duration}
                    onChange={(e) => setNewAppointment(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1.5 hours</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="notes">Notes</label>
                <textarea
                  id="notes"
                  value={newAppointment.notes}
                  onChange={(e) => setNewAppointment(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes about the appointment..."
                  rows={3}
                />
              </div>

              <div className="form-actions">
                <button type="button" onClick={() => setActiveView('calendar')} className="cancel-btn">
                  Cancel
                </button>
                <button type="submit" className="submit-btn">
                  💾 Schedule Appointment
                </button>
              </div>
            </form>
          </div>
        )}

        {activeView === 'appointments' && (
          <div className="appointments-view">
            <h2>📋 All Appointments ({appointments.length})</h2>
            <div className="appointments-table">
              {appointments.length === 0 ? (
                <p className="no-appointments">No appointments found.</p>
              ) : (
                appointments
                  .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
                  .map(appointment => (
                    <div key={appointment.id} className="appointment-row">
                      <div className="appointment-info">
                        <div className="appointment-datetime">
                          📅 {new Date(appointment.date).toLocaleDateString()}
                          <span className="time">🕐 {appointment.time}</span>
                        </div>
                        <div className="appointment-people">
                          <span>👤 {getPatientName(appointment.patientId)}</span>
                          <span>👨‍⚕️ {getDoctorName(appointment.doctorId)}</span>
                        </div>
                        {appointment.notes && (
                          <div className="appointment-notes">📝 {appointment.notes}</div>
                        )}
                      </div>
                      <div className="appointment-controls">
                        <select
                          value={appointment.status}
                          onChange={(e) => handleStatusChange(appointment.id, e.target.value as Appointment['status'])}
                          className={`status-select status-${appointment.status}`}
                        >
                          <option value="scheduled">Scheduled</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <button
                          onClick={() => handleDeleteAppointment(appointment.id)}
                          className="delete-btn small"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;