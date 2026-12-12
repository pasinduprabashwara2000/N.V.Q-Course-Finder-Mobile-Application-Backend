import { Types } from 'mongoose';
import Review from '../models/Review';

export interface RatingSummary {
  ratingAvg: number;
  ratingCount: number;
}

/** Average rating + review count per institute id (string). Institutes with no reviews are absent. */
export async function ratingsFor(ids?: Types.ObjectId[]): Promise<Map<string, RatingSummary>> {
  const rows = await Review.aggregate<{ _id: Types.ObjectId; avg: number; count: number }>([
    ...(ids ? [{ $match: { institute: { $in: ids } } }] : []),
    { $group: { _id: '$institute', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  return new Map(
    rows.map((r) => [String(r._id), { ratingAvg: Math.round(r.avg * 10) / 10, ratingCount: r.count }])
  );
}

export const noRating: RatingSummary = { ratingAvg: 0, ratingCount: 0 };
