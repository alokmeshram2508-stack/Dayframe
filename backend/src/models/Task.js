import mongoose from 'mongoose';

export const PRIORITY_RANKS = Object.freeze({
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
});

export const TASK_STATUSES = Object.freeze(['todo', 'in_progress', 'completed']);
export const TASK_PRIORITIES = Object.freeze(['low', 'medium', 'high', 'urgent']);

const taskStepSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Step text is required'],
      trim: true,
      minlength: [1, 'Step text cannot be empty'],
      maxlength: [240, 'Step text cannot exceed 240 characters'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Task title cannot be empty'],
      maxlength: [160, 'Task title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'todo',
      index: true,
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: 'medium',
      index: true,
    },
    priorityRank: {
      type: Number,
      default: PRIORITY_RANKS.medium,
      min: 1,
      max: 4,
    },
    dueDate: {
      type: Date,
      default: null,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    steps: {
      type: [taskStepSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 30,
        message: 'A task cannot have more than 30 action steps',
      },
    },
    aiAssisted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.priorityRank;
        return ret;
      },
    },
  }
);

taskSchema.index({ user: 1, status: 1, dueDate: 1 });
taskSchema.index({ user: 1, priorityRank: -1, createdAt: -1 });
taskSchema.index({ user: 1, category: 1 });

taskSchema.pre('save', function syncDerivedFields(next) {
  this.priorityRank = PRIORITY_RANKS[this.priority] || PRIORITY_RANKS.medium;
  if (this.isModified('status')) {
    this.completedAt = this.status === 'completed' ? this.completedAt || new Date() : null;
  }
  next();
});

export const Task = mongoose.model('Task', taskSchema);
