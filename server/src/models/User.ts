import mongoose, { Schema, type Document } from 'mongoose';

export interface IUserDoc extends Document {
  name: string;
  email: string;
  passwordHash: string;
  themePreference: 'dark' | 'light';
  defaultSourceLang: string;
  defaultTargetLang: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUserDoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    themePreference: { type: String, enum: ['dark', 'light'], default: 'dark' },
    defaultSourceLang: { type: String, default: 'auto' },
    defaultTargetLang: { type: String, default: 'python' },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model<IUserDoc>('User', UserSchema);
