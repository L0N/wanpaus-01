import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcrypt';

// Interface for Admin document
export interface IAdmin extends Document {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'superadmin';
  auditTrail: {
    action: string;
    timestamp: Date;
    details: string;
    before?: string;
    after?: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

// Admin schema
const AdminSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^([\w-\.]+@([\w-]+\.)+[\w-]{2,4})?$/,
        'Please provide a valid email'
      ]
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false // Don't include password in query results by default
    },
    role: {
      type: String,
      enum: ['admin', 'superadmin'],
      default: 'admin'
    },
    auditTrail: [
      {
        action: {
          type: String,
          required: true
        },
        timestamp: {
          type: Date,
          default: Date.now
        },
        details: {
          type: String,
          required: true
        },
        before: String,
        after: String
      }
    ]
  },
  {
    timestamps: true
  }
);

// Create index on email field for faster queries
AdminSchema.index({ email: 1 });

// Hash password before saving
AdminSchema.pre('save', async function (next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();

  try {
    // Generate a salt
    const salt = await bcrypt.genSalt(10);
    // Hash the password along with the new salt
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Method to compare passwords
AdminSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Error comparing passwords');
  }
};

// Add audit trail entry
AdminSchema.methods.addAuditTrail = function (
  action: string,
  details: string,
  before?: string,
  after?: string
) {
  this.auditTrail.push({
    action,
    timestamp: new Date(),
    details,
    before,
    after
  });
};

// Create and export the Admin model
const Admin = mongoose.model<IAdmin>('Admin', AdminSchema);
export default Admin;

