const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const requireRole = require('../middleware/requireRole')
const Nurse = require('../models/Nurse')

// GET /api/nurses/:nurseId - return nurse clinic info + appointments metadata
router.get('/:nurseId', auth, async (req, res) => {
  try {
    const { nurseId } = req.params
    const nurse = await Nurse.findOne({ id: nurseId }).lean().exec()
    if (!nurse) return res.status(404).json({ error: 'Nurse not found' })
    // send basic clinic info and appointments count
    const safe = {
      id: nurse.id,
      clinicName: nurse.clinicName,
      address: nurse.address,
      location: nurse.location,
      nurseName: nurse.nurseName,
      appointmentsCount: (nurse.appointments || []).length
    }
    res.json(safe)
  } catch (err) {
    console.error('Get nurse error', err)
    res.status(500).json({ error: 'Failed to fetch nurse' })
  }
})

// PATCH /api/nurses/:nurseId - update clinicName/address/location
router.patch('/:nurseId', auth, requireRole('nurse'), async (req, res) => {
  try {
    const { nurseId } = req.params
    // Verify ownership: nurseId must match authenticated user's profileId
    if (req.user.profileId !== nurseId) {
      return res.status(403).json({ error: 'Forbidden: You can only update your own profile' })
    }
    const { clinicName, address, location } = req.body
    const update = {}
    if (clinicName !== undefined) update.clinicName = clinicName
    if (address !== undefined) update.address = address
    if (location && Array.isArray(location.coordinates) && location.coordinates.length === 2) {
      update.location = { type: 'Point', coordinates: [parseFloat(location.coordinates[0]), parseFloat(location.coordinates[1])] }
    }
    const nurse = await Nurse.findOneAndUpdate({ id: nurseId }, { $set: update }, { new: true }).lean().exec()
    if (!nurse) return res.status(404).json({ error: 'Nurse not found' })
    res.json({ ok: true, nurse: { id: nurse.id, clinicName: nurse.clinicName, address: nurse.address, location: nurse.location } })
  } catch (err) {
    console.error('Update nurse error', err)
    res.status(500).json({ error: 'Failed to update nurse' })
  }
})

module.exports = router
