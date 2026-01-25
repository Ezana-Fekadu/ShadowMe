const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')

// GET /api/chat/rooms
// Return list of room IDs the authenticated user can join
router.get('/rooms', auth, async (req, res) => {
  try {
    const User = require('../models/User')
    const Student = require('../models/Student')
    const Doctor = require('../models/Doctor')
    const Nurse = require('../models/Nurse')

    const user = await User.findOne({ id: req.user.id }).lean().exec()
    if (!user) return res.status(404).json({ error: 'User not found' })

    const rooms = []
    if (user.role === 'student' && user.profileId) {
      const student = await Student.findOne({ id: user.profileId }).lean().exec()
      if (student && Array.isArray(student.appointments)) {
        for (const a of student.appointments) {
          if (a.doctorId) {
            const doctorDoc = await Doctor.findOne({ id: a.doctorId }).lean().exec()
            const doctorName = doctorDoc ? (doctorDoc.doctorName || doctorDoc.clinicName) : a.doctorId
            // attempt to resolve student user fullName
            const studentUser = await User.findOne({ profileId: student.id }).lean().exec()
            const studentName = studentUser ? (studentUser.fullName || studentUser.email) : student.id
            rooms.push({ id: `appt:doctor:${a.doctorId}:${student.id}`, providerType: 'doctor', providerId: a.doctorId, studentId: student.id, providerName: doctorName, studentName })
          }
          if (a.nurseId) {
            const nurseDoc = await Nurse.findOne({ id: a.nurseId }).lean().exec()
            const nurseName = nurseDoc ? (nurseDoc.nurseName || nurseDoc.clinicName) : a.nurseId
            // attempt to resolve student user fullName
            const studentUser = await User.findOne({ profileId: student.id }).lean().exec()
            const studentName = studentUser ? (studentUser.fullName || studentUser.email) : student.id
            rooms.push({ id: `appt:nurse:${a.nurseId}:${student.id}`, providerType: 'nurse', providerId: a.nurseId, studentId: student.id, providerName: nurseName, studentName })
          }
        }
      }
    }
    if (user.role === 'doctor' && user.profileId) {
      const doctor = await Doctor.findOne({ id: user.profileId }).lean().exec()
      if (doctor && Array.isArray(doctor.appointments)) {
        for (const a of doctor.appointments) {
          if (a.bookedByStudentId) {
            const studentUser = await User.findOne({ profileId: a.bookedByStudentId }).lean().exec()
            const studentName = studentUser ? (studentUser.fullName || studentUser.email) : a.bookedByStudentId
            const doctorName = doctor ? (doctor.doctorName || doctor.clinicName) : doctor.id
            rooms.push({ id: `appt:doctor:${doctor.id}:${a.bookedByStudentId}`, providerType: 'doctor', providerId: doctor.id, studentId: a.bookedByStudentId, providerName: doctorName, studentName })
          }
        }
      }
    }
    if (user.role === 'nurse' && user.profileId) {
      const nurse = await Nurse.findOne({ id: user.profileId }).lean().exec()
      if (nurse && Array.isArray(nurse.appointments)) {
        for (const a of nurse.appointments) {
          if (a.bookedByStudentId) {
            const studentUser = await User.findOne({ profileId: a.bookedByStudentId }).lean().exec()
            const studentName = studentUser ? (studentUser.fullName || studentUser.email) : a.bookedByStudentId
            const nurseName = nurse ? (nurse.nurseName || nurse.clinicName) : nurse.id
            rooms.push({ id: `appt:nurse:${nurse.id}:${a.bookedByStudentId}`, providerType: 'nurse', providerId: nurse.id, studentId: a.bookedByStudentId, providerName: nurseName, studentName })
          }
        }
      }
    }

    // deduplicate rooms by id (a user may have multiple appointments with the same doctor)
    const { dedupeRooms } = require('../lib/dedupeRooms')
    const uniqueRooms = dedupeRooms(rooms)
    res.json({ rooms: uniqueRooms })
  } catch (err) {
    console.error('Chat rooms error', err)
    res.status(500).json({ error: 'Failed to fetch chat rooms' })
  }
})

// GET /api/chat/rooms/:roomId - return room metadata (provider/student names)
router.get('/rooms/:roomId', auth, async (req, res) => {
  try {
    const { roomId } = req.params
    if (!roomId) return res.status(400).json({ error: 'roomId required' })
    // roomId format: appt:providerType:providerId:studentId (e.g., appt:doctor:doctorId:studentId or appt:nurse:nurseId:studentId)
    // Also support legacy format: appt:doctorId:studentId
    const parts = roomId.split(':')
    let providerType, providerId, studentId
    
    if (parts.length === 4 && parts[0] === 'appt') {
      // New format: appt:providerType:providerId:studentId
      providerType = parts[1]
      providerId = parts[2]
      studentId = parts[3]
    } else if (parts.length === 3 && parts[0] === 'appt') {
      // Legacy format: appt:doctorId:studentId (assume doctor for backwards compatibility)
      providerType = 'doctor'
      providerId = parts[1]
      studentId = parts[2]
    } else {
      return res.status(400).json({ error: 'invalid roomId format' })
    }
    
    if (!['doctor', 'nurse'].includes(providerType)) return res.status(400).json({ error: 'invalid providerType' })
    
    const Doctor = require('../models/Doctor')
    const Nurse = require('../models/Nurse')
    const User = require('../models/User')
    
    let providerName
    if (providerType === 'doctor') {
      const doctorDoc = await Doctor.findOne({ id: providerId }).lean().exec()
      providerName = doctorDoc ? (doctorDoc.doctorName || doctorDoc.clinicName) : providerId
    } else {
      const nurseDoc = await Nurse.findOne({ id: providerId }).lean().exec()
      providerName = nurseDoc ? (nurseDoc.nurseName || nurseDoc.clinicName) : providerId
    }
    
    const studentUser = await User.findOne({ profileId: studentId }).lean().exec()
    const studentName = studentUser ? (studentUser.fullName || studentUser.email) : studentId
    
    res.json({ 
      room: { 
        id: roomId, 
        providerType,
        providerId, 
        studentId, 
        providerName, 
        studentName 
      } 
    })
  } catch (err) {
    console.error('Chat room meta error', err)
    res.status(500).json({ error: 'Failed to fetch room metadata' })
  }
})

const Message = require('../models/Message')

// GET /api/chat/rooms/:roomId/messages
router.get('/rooms/:roomId/messages', auth, async (req, res) => {
  try {
    const { roomId } = req.params
    const msgs = await Message.find({ roomId }).sort({ ts: 1 }).limit(200).lean().exec()
    res.json({ messages: msgs })
  } catch (err) {
    console.error('Chat history error', err)
    res.status(500).json({ error: 'Failed to fetch messages' })
  }
})

// POST /api/chat/messages
// Persist a chat message (expects authenticated user)
router.post('/messages', auth, async (req, res) => {
  try {
    const { roomId, text, ts } = req.body || {}
    if (!roomId || !text) return res.status(400).json({ error: 'roomId and text required' })
    const msg = new Message({ roomId, text: String(text), ts: ts ? new Date(ts) : new Date(), senderId: req.user.id, senderName: req.user.fullName || req.user.email, senderRole: req.user.role })
    await msg.save()
    res.json({ ok: true, message: msg })
  } catch (err) {
    console.error('Persist message error', err)
    res.status(500).json({ error: 'Failed to persist message' })
  }
})

module.exports = router
