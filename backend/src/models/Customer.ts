import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import config from '../config';

// Interface for Customer document
export interface ICustomer extends Document {
  name: string;
  email: string;
  phone: string;
  loans: mongoose.Types.ObjectId[];
  auditTrail: {
    action: string;
    timestamp: Date;
    details: string;
  }[];
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

// Customer schema
const CustomerSchema: Schema = new Schema(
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
    phone: {
      type: String,
      required: [true, 'Please provide a phone number'],
      trim: true
    },
    loans: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Loan'
      }
    ],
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
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

// Create index on email field for faster queries
CustomerSchema.index({ email: 1 });

// Encrypt sensitive data before saving
CustomerSchema.pre('save', function (next) {
  // Only encrypt if the field is modified
  if (this.isModified('phone')) {
    try {
      // Create cipher using the encryption key
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(
        config.encryption.algorithm,
        Buffer.from(config.encryption.key),
        iv
      );
      
      // Encrypt the phone number
      let encrypted = cipher.update(this.phone, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Store the encrypted data with the IV
      this.phone = `${iv.toString('hex')}:${encrypted}`;
    } catch (error) {
      return next(error as Error);
    }
  }
  
  next();
});

// Method to compare passwords
CustomerSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw new Error('Error comparing passwords');
  }
};

// Add audit trail entry
CustomerSchema.methods.addAuditTrail = function (
  action: string,
  details: string
) {
  this.auditTrail.push({
    action,
    timestamp: new Date(),
    details
  });
};

// Create and export the Customer model
const Customer = mongoose.model<ICustomer>('Customer', CustomerSchema);
export default Customer;

