import { RequestHandler } from 'express';
import Institute from '../models/Institute';
import Review from '../models/Review';
import { ratingsFor, noRating } from '../utils/ratings';

// GET /api/institutes/:id/reviews
export const list: RequestHandler = async (req, res, next) => {
  try {
    const institute = await Institute.findById(req.params.id);
    if (!institute) {
      res.status(404).json({ message: 'Institute not found' });
      return;
    }
    const [items, ratings] = await Promise.all([
      Review.find({ institute: institute._id }).populate('user', 'name').sort('-createdAt').limit(50),
      ratingsFor([institute._id]),
    ]);
    res.json({ items, summary: ratings.get(String(institute._id)) ?? noRating });
  } catch (err) {
    next(err);
  }
};

// POST /api/institutes/:id/reviews   { rating: 1-5, comment? }  (creates or updates the caller's review)
export const upsert: RequestHandler = async (req, res, next) => {
  try {
    const { rating, comment } = req.body as { rating?: unknown; comment?: unknown };
    const value = Number(rating);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
      return;
    }
    if (!(await Institute.exists({ _id: req.params.id }))) {
      res.status(404).json({ message: 'Institute not found' });
      return;
    }
    const item = await Review.findOneAndUpdate(
      { institute: req.params.id, user: req.user!._id },
      { rating: value, comment: typeof comment === 'string' ? comment : '' },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate('user', 'name');
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/institutes/:id/reviews/me
export const removeMine: RequestHandler = async (req, res, next) => {
  try {
    await Review.deleteOne({ institute: req.params.id, user: req.user!._id });
    res.json({ message: 'Review deleted' });
  } catch (err) {
    next(err);
  }
};
