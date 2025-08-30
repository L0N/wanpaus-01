import mongoose, { Document, Schema } from 'mongoose';
import crypto from 'crypto';
import config from '../config';

// Interface for OneTimeToken document
export interface IOneTimeToken extends Document {
  customerId: mongoose.Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  isValid(): boolean;
}

// OneTimeToken schema
const OneTimeTokenSchema: Schema = new Schema({
  customerId: {
    type: Schema.Types.ObjectId,
    ref: 'Customer',
    required: [true, 'Customer ID is required']
  },
  tokenHash: {
    type: String,
    required: [true, 'Token hash is required']
  },
  expiresAt: {
    type: Date,
    required: [true, 'Expiration date is required'],
    default: () => new Date(Date.now() + config.oneTimeToken.expiresIn)
  }
});

// Create TTL index for auto-expiry
OneTimeTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Create compound index for faster queries
OneTimeTokenSchema.index({ customerId: 1, tokenHash: 1 });

// Method to check if token is valid
OneTimeTokenSchema.methods.isValid = function (): boolean {
  return new Date() < this.expiresAt;
};

// Static method to generate a token
OneTimeTokenSchema.statics.generateToken = function (): string {
  return crypto.randomBytes(32).toString('hex');
};

// Static method to hash a token
OneTimeTokenSchema.statics.hashToken = function (token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// Static method to create a new token for a customer
OneTimeTokenSchema.statics.createToken = async function (
  customerId: mongoose.Types.ObjectId
): Promise<string> {
  // Generate a random token
  const token = this.generateToken();
  
  // Hash the token for storage
  const tokenHash = this.hashToken(token);
  
  // Create a new token document
  await this.create({
    customerId,
    tokenHash,
    expiresAt: new Date(Date.now() + config.oneTimeToken.expiresIn)
  });
  
  // Return the unhashed token to be sent to the customer
  return token;
};

// Static method to verify a token
OneTimeTokenSchema.statics.verifyToken = async function (
  customerId: mongoose.Types.ObjectId,
  token: string
): Promise<boolean> {
  // Hash the token
  const tokenHash = this.hashToken(token);
  
  // Find the token document
  const tokenDoc = await this.findOne({
    customerId,
    tokenHash
  });
  
  // If token doesn't exist or is expired, return false
  if (!tokenDoc || !tokenDoc.isValid()) {
    return false;
  }
  
  // Delete the token to prevent reuse
  await tokenDoc.deleteOne();
  
  // Return true to indicate successful verification
  return true;
};

// Create and export the OneTimeToken model
const OneTimeToken = mongoose.model<IOneTimeToken & {
  generateToken(): string;
  hashToken(token: string): string;
  createToken(customerId: mongoose.Types.ObjectId): Promise<string>;
  verifyToken(customerId: mongoose.Types.ObjectId, token: string): Promise<boolean>;
}>('OneTimeToken', OneTimeTokenSchema);

export default OneTimeToken;

