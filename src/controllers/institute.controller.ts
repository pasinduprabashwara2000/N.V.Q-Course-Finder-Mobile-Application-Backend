import { RequestHandler } from 'express';
import Institute from '../models/Institute';
import Course from '../models/Course';

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const pick = (b: Record<string, unknown>) => {
  const out: Record<string, unknown> = {};
  (['name', 'ownershipType', 'district', 'phone', 'website'] as const).forEach((k) => {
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
    const items = await Institute.find(filter).sort('name');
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
    const courses = await Course.find({ institute: item._id }).sort('name');
    res.json({ item, courses });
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
    await Course.deleteMany({ institute: item._id });
    res.json({ message: 'Institute and its courses deleted' });
  } catch (err) {
    next(err);
  }
};
