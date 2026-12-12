import { Schema, model, HydratedDocument } from 'mongoose';

export interface IInstitute {
  name: string;
  ownershipType: 'Govt' | 'Private';
  district: string;
  phone?: string;
  website?: string;
  email?: string;
  address?: string;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type InstituteDoc = HydratedDocument<IInstitute>;

const instituteSchema = new Schema<IInstitute>(
  {
    name: { type: String, required: true, trim: true },
    ownershipType: { type: String, enum: ['Govt', 'Private'], required: true },
    district: { type: String, required: true, trim: true, index: true },
    phone: { type: String, trim: true },
    website: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    address: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
  },
  { timestamps: true }
);

export default model<IInstitute>('Institute', instituteSchema);
