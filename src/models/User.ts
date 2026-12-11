import { Schema, model, Model, HydratedDocument, Types } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser {
  name: string;
  email: string;
  hashedPassword?: string;
  googleId?: string;
  savedCourses: Types.ObjectId[];
  role: 'Admin' | 'User';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'User';
  isActive: boolean;
  savedCourses: Types.ObjectId[];
  createdAt: Date;
}

interface IUserMethods {
  comparePassword(plain: string): Promise<boolean>;
  toSafeJSON(): SafeUser;
}

interface UserModel extends Model<IUser, object, IUserMethods> {
  hashPassword(plain: string): Promise<string>;
}

export type UserDoc = HydratedDocument<IUser, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Not required: accounts created through Google sign-in have no password.
    hashedPassword: { type: String, select: false },
    // Extra field (not in the minimal ER diagram) so Google accounts can be linked.
    googleId: { type: String, unique: true, sparse: true, select: false },
    savedCourses: [{ type: Schema.Types.ObjectId, ref: 'Course' }],
    role: { type: String, enum: ['Admin', 'User'], default: 'User' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.static('hashPassword', (plain: string) => bcrypt.hash(plain, 12));

userSchema.method('comparePassword', function comparePassword(plain: string) {
  if (!this.hashedPassword) return Promise.resolve(false);
  return bcrypt.compare(plain, this.hashedPassword);
});

userSchema.method('toSafeJSON', function toSafeJSON(): SafeUser {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    isActive: this.isActive,
    savedCourses: this.savedCourses,
    createdAt: this.createdAt,
  };
});

export default model<IUser, UserModel>('User', userSchema);
