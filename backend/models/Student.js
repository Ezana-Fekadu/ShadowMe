const mongoose = require('mongoose')

const studentSchema = new mongoose.Schema({
  id: { type: String, default: () => require('crypto').randomUUID(), unique: true, index: true },
  address: { type: String, default: '' },
  location: {
    type: { type: String, enum: ['Point'], default: undefined },
    coordinates: { type: [Number], default: undefined } // [lng, lat]
  },
  // array of booked appointments (embedded minimal info)
  // Note: Either doctorId or nurseId must be present (validated in application code)
  appointments: [{
    appointmentId: { type: String, default: undefined }, // Link to appointment slot
    doctorId: { type: String, required: false }, // Optional - either doctorId or nurseId must be present
    nurseId: { type: String, required: false }, // Optional - either doctorId or nurseId must be present
    start: { type: Date, required: true },
    end: { type: Date },
    location: {
      type: { type: String, enum: ['Point'], default: undefined },
      coordinates: { type: [Number], default: undefined }
    },
    address: { type: String, default: undefined }
  }],
  // optional link to a preferred doctor
  preferredDoctorId: { type: String, default: null }
}, {
  collection: 'students',
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
})

studentSchema.index({ location: '2dsphere' })

module.exports = mongoose.model('Student', studentSchema)
