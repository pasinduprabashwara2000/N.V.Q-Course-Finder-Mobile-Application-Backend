import { Schema, model, Types } from 'mongoose';

export interface IReview {
  institute: Types.ObjectId;
  user: Types.ObjectId;
  rating: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    institute: { type: Schema.Types.ObjectId, ref: 'Institute', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    comment: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

// One review per user per institute (posting again updates it).
reviewSchema.index({ institute: 1, user: 1 }, { unique: true });

export default model<IReview>('Review', reviewSchema);
