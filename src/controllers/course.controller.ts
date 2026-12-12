import { RequestHandler } from 'express';
import Course from '../models/Course';
import Institute from '../models/Institute';
import User from '../models/User';

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type Q = Record<string, string | undefined>;

const SORTS: Record<string, string> = {
  name: 'name',
  feeAsc: 'feeLkr name',
  feeDesc: '-feeLkr name',
  duration: 'durationMonths name',
  level: 'nvqLevel name',
};

// GET /api/courses?q=&sector=&nvqLevel=&district=&ownershipType=&maxFee=&institute=&sort=&page=&limit=
export const list: RequestHandler = async (req, res, next) => {
  try {
    const { q, sector, nvqLevel, district, ownershipType, maxFee, institute, sort } = req.query as Q;
    const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit as string, 10) || 20, 1), 100);

    const filter: Record<string, unknown> = {};
    if (q) filter.name = new RegExp(escapeRe(q), 'i');
    if (sector) filter.sector = new RegExp(`^${escapeRe(sector)}$`, 'i');
    if (nvqLevel) filter.nvqLevel = Number(nvqLevel);
    if (maxFee) filter.feeLkr = { $lte: Number(maxFee) };
    if (institute) filter.institute = institute;

    // district / ownershipType live on the institute, so resolve them first.
    if (district || ownershipType) {
      const instFilter: Record<string, unknown> = {};
      if (district) instFilter.district = new RegExp(`^${escapeRe(district)}$`, 'i');
      if (ownershipType) instFilter.ownershipType = ownershipType;
      const ids = await Institute.find(instFilter).distinct('_id');
      if (institute) {
        filter.institute = ids.some((id) => String(id) === institute) ? institute : { $in: [] };
      } else {
        filter.institute = { $in: ids };
      }
    }

    const [items, total] = await Promise.all([
      Course.find(filter)
        .populate('institute', 'name ownershipType district phone website email address imageUrl')
        .sort(SORTS[sort ?? ''] ?? 'name')
        .skip((page - 1) * limit)
        .limit(limit),
      Course.countDocuments(filter),
    ]);

    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
};

export const filters: RequestHandler = async (_req, res, next) => {
  try {
    const [sectors, districts] = await Promise.all([Course.distinct('sector'), Institute.distinct('district')]);
    res.json({ sectors: sectors.sort(), districts: districts.sort(), nvqLevels: [1, 2, 3, 4, 5, 6, 7] });
  } catch (err) {
    next(err);
  }
};

export const get: RequestHandler = async (req, res, next) => {
  try {
    const item = await Course.findById(req.params.id).populate('institute');
    if (!item) {
      res.status(404).json({ message: 'Course not found' });
      return;
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

const pick = (b: Record<string, unknown>) => {
  const out: Record<string, unknown> = {};
  (['institute', 'name', 'sector', 'nvqLevel', 'durationMonths', 'feeLkr', 'imageUrl'] as const).forEach((k) => {
    if (b[k] !== undefined) out[k] = b[k];
  });
  return out;
};

export const create: RequestHandler = async (req, res, next) => {
  try {
    const data = pick(req.body);
    if (!(await Institute.exists({ _id: data.institute }))) {
      res.status(400).json({ message: 'Institute does not exist' });
      return;
    }
    const item = await Course.create(data);
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
};

export const update: RequestHandler = async (req, res, next) => {
  try {
    const data = pick(req.body);
    if (data.institute && !(await Institute.exists({ _id: data.institute }))) {
      res.status(400).json({ message: 'Institute does not exist' });
      return;
    }
    const item = await Course.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
    if (!item) {
      res.status(404).json({ message: 'Course not found' });
      return;
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
};

export const remove: RequestHandler = async (req, res, next) => {
  try {
    const item = await Course.findByIdAndDelete(req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Course not found' });
      return;
    }
    await User.updateMany({ savedCourses: item._id }, { $pull: { savedCourses: item._id } });
    res.json({ message: 'Course deleted' });
  } catch (err) {
    next(err);
  }
};