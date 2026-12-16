import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      minlength: [1, 'Category name cannot be empty'],
      maxlength: [40, 'Category name cannot exceed 40 characters'],
    },
    nameNormalized: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    color: {
      type: String,
      default: '#4f46e5',
      match: [/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex code'],
    },
    icon: {
      type: String,
      default: 'folder',
      trim: true,
      maxlength: 30,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.nameNormalized;
        return ret;
      },
    },
  }
);

categorySchema.index({ user: 1, nameNormalized: 1 }, { unique: true });

categorySchema.pre('validate', function syncNormalizedName(next) {
  if (typeof this.name === 'string') {
    this.nameNormalized = this.name.trim().toLowerCase();
  }
  next();
});

export const Category = mongoose.model('Category', categorySchema);
