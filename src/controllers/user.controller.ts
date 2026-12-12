import { RequestHandler } from 'express';
import User from '../models/User';
import Course from '../models/Course';

export const getSaved: RequestHandler = async (req, res, next) => {
  try {
    const user = await User.findById(req.user!._id).populate({
      path: 'savedCourses',
      populate: { path: 'institute', select: 'name ownershipType district imageUrl' },
    });
    res.json({ items: (user?.savedCourses ?? []).filter(Boolean) });
  } catch (err) {
    next(err);
  }
};

export const saveCourse: RequestHandler = async (req, res, next) => {
  try {
    if (!(await Course.exists({ _id: req.params.courseId }))) {
      res.status(404).json({ message: 'Course not found' });
      return;
    }
    await User.updateOne({ _id: req.user!._id }, { $addToSet: { savedCourses: req.params.courseId } });
    res.json({ message: 'Saved' });
  } catch (err) {
    next(err);
  }
};

export const unsaveCourse: RequestHandler = async (req, res, next) => {
  try {
    await User.updateOne({ _id: req.user!._id }, { $pull: { savedCourses: req.params.courseId } });
    res.json({ message: 'Removed' });
  } catch (err) {
    next(err);
  }
};

export const updateMe: RequestHandler = async (req, res, next) => {
  try {
    const { name, password, currentPassword } = req.body as {
      name?: string;
      password?: string;
      currentPassword?: string;
    };
    // hashedPassword is select:false, so load it explicitly.
    const user = await User.findById(req.user!._id).select('+hashedPassword');
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    if (name !== undefined) {
      if (!name.trim()) {
        res.status(400).json({ message: 'Name cannot be empty' });
        return;
      }
      user.name = name.trim();
    }
    if (password) {
      if (password.length < 8) {
        res.status(400).json({ message: 'Password must be at least 8 characters' });
        return;
      }
      // Accounts that already have a password must prove they know it (Google-only accounts have none).
      if (user.hashedPassword && !(await user.comparePassword(currentPassword || ''))) {
        res.status(400).json({ message: 'Current password is incorrect' });
        return;
      }
      user.hashedPassword = await User.hashPassword(password);
    }
    await user.save();
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
};

// ---- Admin ----
export const listUsers: RequestHandler = async (_req, res, next) => {
  try {
    const items = await User.find().sort('-createdAt');
    res.json({ items: items.map((u) => u.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
};

export const setActive: RequestHandler = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    user.isActive = Boolean((req.body as { isActive?: unknown }).isActive);
    await user.save();
    res.json({ user: user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
};
