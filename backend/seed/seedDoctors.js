require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const sampleDoctors = [
  {
    name: 'Dr. Rahul Shah',
    specialization: 'Cardiologist',
    consultationFee: 800,
    isAvailable: true
  },
  {
    name: 'Dr. Priya Patel',
    specialization: 'Dermatologist',
    consultationFee: 500,
    isAvailable: true
  },
  {
    name: 'Dr. Amit Mehta',
    specialization: 'General Physician',
    consultationFee: 300,
    isAvailable: false
  }
];

/**
 * Seeds initial doctors and demo user accounts for testing and examination viva.
 * Run with: npm run seed
 */
const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Seed doctors only if collection is empty, or insert missing sample doctors by name
    for (const docData of sampleDoctors) {
      const existingDoctor = await Doctor.findOne({ name: docData.name });
      if (!existingDoctor) {
        await Doctor.create(docData);
        console.log(`Seeded doctor: ${docData.name}`);
      } else {
        console.log(`Doctor already exists: ${docData.name}`);
      }
    }

    // Create a demo doctor account directly in MongoDB (register endpoint always assigns patient)
    const doctorEmail = 'doctor@medislot.com';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Rahul Shah',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor'
      });
      console.log('Seeded doctor user account: doctor@medislot.com / Doctor@123');
    } else {
      console.log('Doctor user account already exists: doctor@medislot.com');
    }

    // Create a demo patient account for quick testing
    const patientEmail = 'patient@medislot.com';
    const existingPatientUser = await User.findOne({ email: patientEmail });
    if (!existingPatientUser) {
      const hashedPassword = await bcrypt.hash('Patient@123', 10);
      await User.create({
        name: 'Aarav Patel',
        email: patientEmail,
        password: hashedPassword,
        phone: '9123456789',
        role: 'patient'
      });
      console.log('Seeded patient user account: patient@medislot.com / Patient@123');
    } else {
      console.log('Patient user account already exists: patient@medislot.com');
    }

    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  }
};

seedDatabase();
