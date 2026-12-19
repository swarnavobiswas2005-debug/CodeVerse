import mongoose, { Schema, type Document } from 'mongoose';

export interface ITranslationDoc extends Document {
  userId: string;
  title: string;
  sourceLanguage: string;
  targetLanguage: string;
  sourceCode: string;
  translatedCode: string;
  mode: 'logic' | 'native' | 'optimized';
  provider: string;
  isDemo: boolean;
  verificationStatus: 'verified' | 'unverified' | 'different' | 'failed';
  explanation: string;
  tags: string[];
  sourceOutput?: string;
  targetOutput?: string;
  saved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TranslationSchema = new Schema<ITranslationDoc>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    sourceLanguage: { type: String, required: true },
    targetLanguage: { type: String, required: true },
    sourceCode: { type: String, required: true },
    translatedCode: { type: String, required: true },
    mode: { type: String, enum: ['logic', 'native', 'optimized'], default: 'native' },
    provider: { type: String, default: 'unknown' },
    isDemo: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['verified', 'unverified', 'different', 'failed'],
      default: 'unverified',
    },
    explanation: { type: String, default: '' },
    tags: { type: [String], default: [] },
    sourceOutput: { type: String },
    targetOutput: { type: String },
    saved: { type: Boolean, default: true },
  },
  { timestamps: true }
);

TranslationSchema.index({ userId: 1, createdAt: -1 });

export const TranslationModel =
  mongoose.models.Translation || mongoose.model<ITranslationDoc>('Translation', TranslationSchema);
