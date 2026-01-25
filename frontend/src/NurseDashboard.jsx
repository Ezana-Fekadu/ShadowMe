import React from 'react'
import NavBar from './NavBar'
import NurseOpenings from './NurseOpenings'
import NurseBookings from './NurseBookings'

export default function NurseDashboard() {
  function handleLogout() {
    localStorage.removeItem('sm_token')
    localStorage.removeItem('sm_user')
    // no-op: main app will redirect
    window.location.href = '/'
  }

  return (
    <div style={{ padding: 24 }}>
      <NavBar onLogout={handleLogout} />
      <h2>Nurse Dashboard</h2>
      <p>Manage your clinic openings and view bookings.</p>
      <NurseOpenings />
      <hr />
      <NurseBookings />
    </div>
  )
}
