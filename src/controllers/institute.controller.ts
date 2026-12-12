import { RequestHandler } from 'express';
import Institute from '../models/Institute';
import Course from '../models/Course';
import Review from '../models/Review';
import User from '../models/User';
import { ratingsFor, noRating } from '../utils/ratings';

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pick = (b: Record<string, unknown>) => {
  const out: Record<string, unknown> = {};
  (['name', 'ownershipType', 'district', 'phone', 'website', 'email', 'address', 'imageUrl'] as const).forEach((k) => {
    if (b[k] !== undefined) out[k] = b[k];
  });
  return out;
};

export const list: RequestHandler = async (req, res, next) => {
  try {
    const { district, ownershipType, q } = req.query as Record<string, string | undefined>;
    const filter: Record<string, unknown> = {};
    if (district) filter.district = new RegExp(`^${escapeRe(district)}$`, 'i');
    if (ownershipType) filter.ownershipType = ownershipType;
    if (q) filter.name = new RegExp(escapeRe(q), 'i');
    const docs = await Institute.find(filter).sort('name');
    const ratings = await ratingsFor(docs.map((d) => d._id));
    const items = docs.map((d) => ({ ...d.toObject(), ...(ratings.get(String(d._id)) ?? noRating) }));
    res.json({ items });
  } catch (err) {
    next(err);
  }
};

export const get: RequestHandler = async (req, res, next) => {
  try {
    const item = await Institute.findById(req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Institute not found' });
      return;
    }
    const [courses, ratings] = await Promise.all([
      Course.find({ institute: item._id }).sort('name'),
      ratingsFor([item._id]),
    ]);
    res.json({ item: { ...item.toObject(), ...(ratings.get(String(item._id)) ?? noRating) }, courses });
  } catch (err) {
    next(err);
  }
};

export const create: RequestHandler = async (req, res, next) => {
  try {
    const item = await Institute.create(pick(req.body));
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
};

export const update: RequestHandler = async (req, res, next) => {
  try {
    const item = await Institute.findByIdAndUpdate(req.params.id, pick(req.body), {
      new: true,
      runValidators: true,
    });
    if (!item) {
      res.status(404).json({ message: 'Institute not found' });
      return;
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

export const remove: RequestHandler = async (req, res, next) => {
  try {
    const item = await Institute.findByIdAndDelete(req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Institute not found' });
      return;
    }
    const courseIds = await Course.find({ institute: item._id }).distinct('_id');
    await User.updateMany({ savedCourses: { $in: courseIds } }, { $pull: { savedCourses: { $in: courseIds } } });
    await Course.deleteMany({ institute: item._id });
    await Review.deleteMany({ institute: item._id });
    res.json({ message: 'Institute and its courses deleted' });
  } catch (err) {
    next(err);
  }
};
