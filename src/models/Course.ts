import { Schema, model, Types } from 'mongoose';

export interface ICourse {
  institute: Types.ObjectId;
  name: string;
  sector: string;
  nvqLevel: number;
  durationMonths: number;
  feeLkr: number;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    institute: { type: Schema.Types.ObjectId, ref: 'Institute', required: true, index: true },
    name: { type: String, required: true, trim: true },
    sector: { type: String, required: true, trim: true, index: true },
    nvqLevel: { type: Number, required: true, min: 1, max: 7, index: true },
    durationMonths: { type: Number, required: true, min: 1 },
    feeLkr: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, trim: true },
  },
  { timestamps: true }
);

courseSchema.index({ name: 'text', sector: 'text' });

export default model<ICourse>('Course', courseSchema);
