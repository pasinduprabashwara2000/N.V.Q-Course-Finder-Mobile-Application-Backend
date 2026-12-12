import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from './config/db';
import Institute, { IInstitute } from './models/Institute';
import Course from './models/Course';
import Review from './models/Review';
import User from './models/User';

type InstituteSeed = Omit<IInstitute, 'createdAt' | 'updatedAt'>;

// Paste one image URL (https://...jpg) per sector. Leave '' to use the app's built-in icon banner.
const sectorImages: Record<string, string> = {
  Construction: '',
  Manufacturing: '',
  Automotive: '',
  ICT: '',
  Hospitality: '',
};

// Optional building photos. Leave '' to show the initials badge.
const instituteImages: string[] = ['', '', '', ''];

const institutes: InstituteSeed[] = [
  { name: 'Vocational Training Authority - Colombo', ownershipType: 'Govt', district: 'Colombo', phone: '0112000001', website: 'https://www.vtasl.gov.lk', email: 'info@vtasl.gov.lk', address: 'Colombo, Sri Lanka', imageUrl: instituteImages[0] || undefined },
  { name: 'National Apprentice & Industrial Training Authority - Kandy', ownershipType: 'Govt', district: 'Kandy', phone: '0812000002', website: 'https://www.naita.gov.lk', email: 'info@naita.gov.lk', address: 'Kandy, Sri Lanka', imageUrl: instituteImages[1] || undefined },
  { name: 'Tech Skills Academy', ownershipType: 'Private', district: 'Kalutara', phone: '0342000003', website: 'https://example.com/techskills', email: 'hello@example.com', address: 'Kalutara, Sri Lanka', imageUrl: instituteImages[2] || undefined },
  { name: 'Southern Hospitality Institute', ownershipType: 'Private', district: 'Galle', phone: '0912000004', website: 'https://example.com/hospitality', email: 'admissions@example.com', address: 'Galle, Sri Lanka', imageUrl: instituteImages[3] || undefined },
];

// [instituteIndex, name, sector, nvqLevel, durationMonths, feeLkr]
const courseTemplates: Array<[number, string, string, number, number, number]> = [
  [0, 'Electrician', 'Construction', 4, 12, 45000],
  [0, 'Plumber', 'Construction', 3, 6, 30000],
  [0, 'Welder', 'Manufacturing', 3, 9, 38000],
  [1, 'Automobile Mechanic', 'Automotive', 4, 12, 40000],
  [1, 'Carpenter', 'Construction', 3, 8, 28000],
  [2, 'Computer Hardware Technician', 'ICT', 4, 10, 85000],
  [2, 'Software Developer', 'ICT', 5, 18, 180000],
  [2, 'Graphic Designer', 'ICT', 4, 8, 95000],
  [3, 'Chef (Commis)', 'Hospitality', 3, 9, 120000],
  [3, 'Front Office Assistant', 'Hospitality', 3, 6, 90000],
];

async function main() {
  await connectDB();
  await Promise.all([Institute.deleteMany(), Course.deleteMany(), Review.deleteMany()]);
  const insts = await Institute.insertMany(institutes);
  await Course.insertMany(
    courseTemplates.map(([i, name, sector, nvqLevel, durationMonths, feeLkr]) => ({
      institute: insts[i]._id,
      name,
      sector,
      nvqLevel,
      durationMonths,
      feeLkr,
      imageUrl: sectorImages[sector] || undefined,
    }))
  );

  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@nvqfinder.lk').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({ name: 'Admin', email, role: 'Admin', hashedPassword: await User.hashPassword(password) });
    console.log(`Admin created: ${email}`);
  }

  // One sample review so the rating UI has something to show.
  await Review.create({ institute: insts[0]._id, user: admin._id, rating: 4, comment: 'Well-equipped workshops and helpful instructors.' });

  console.log(`Seeded ${insts.length} institutes and ${courseTemplates.length} courses`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
