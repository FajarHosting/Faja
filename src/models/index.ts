import { Schema, models, model } from "mongoose";
const opts = { timestamps: true };
const UserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, unique: true, index: true },
  username: { type: String, required: true, lowercase: true, unique: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["ADMIN", "WORKER"], required: true, default: "WORKER" },
  active: { type: Boolean, default: true }, withdrawalVersion: { type: Number, default: 0 }
}, opts);
const ProductVariantSchema = new Schema({ name: { type: String, required: true, trim: true }, duration: { type: String, default: "" }, price: { type: Number, required: true, min: 1 }, active: { type: Boolean, default: true } }, { _id: true });
const ProductSchema = new Schema({
  variants: { type: [ProductVariantSchema], default: [] },
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, index: true },
  category: { type: String, required: true },
  description: { type: String, default: "" },
  price: { type: Number, required: true, min: 0 },
  imageUrl: { type: String, default: "" },
  active: { type: Boolean, default: true },
  featured: { type: Boolean, default: false },
  sortOrder: { type: Number, default: 0 }
}, opts);
const InventorySchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  variantId: { type: String, default: "default", index: true },
  encryptedCredential: { type: String, required: true, select: false },
  iv: { type: String, required: true, select: false },
  authTag: { type: String, required: true, select: false },
  status: { type: String, enum: ["AVAILABLE","RESERVED","SOLD","DISABLED"], default: "AVAILABLE", index: true },
  order: { type: Schema.Types.ObjectId, ref: "Order", default: null },
  soldAt: Date
}, opts);
const OrderSchema = new Schema({
  orderNo: { type: String, required: true, unique: true, index: true },
  accessTokenHash: { type: String, required: true, select: false },
  customer: { name: { type: String, required: true }, email: { type: String, required: true }, whatsapp: String },
  deviceInfo: { type: String, maxlength: 500, default: "" },
  items: [{ product: { type: Schema.Types.ObjectId, ref: "Product" }, variantId: String, variantName: String, name: String, unitPrice: Number, quantity: Number, lineTotal: Number }],
  subtotal: { type: Number, required: true }, discount: { type: Number, default: 0 }, total: { type: Number, required: true },
  paymentMethod: { type: String, enum: ["QRIS","BANK_TRANSFER"], required: true },
  paymentStatus: { type: String, enum: ["WAITING_PAYMENT","PROOF_SUBMITTED","UNDER_REVIEW","PAID","REJECTED","EXPIRED","REFUNDED"], default: "WAITING_PAYMENT", index: true },
  orderStatus: { type: String, enum: ["PENDING","WAITING_PAYMENT","AWAITING_PAYMENT","PROCESSING","COMPLETED","CANCELLED","REFUNDED"], default: "AWAITING_PAYMENT", index: true },
  referralCode: String, worker: { type: Schema.Types.ObjectId, ref: "User" },
  expiresAt: { type: Date, required: true },
  notes: String
}, opts);
const PaymentSchema = new Schema({
  order: { type: Schema.Types.ObjectId, ref: "Order", required: true, unique: true, index: true },
  method: { type: String, enum: ["QRIS","BANK_TRANSFER"], required: true },
  status: { type: String, enum: ["WAITING_PAYMENT","PROOF_SUBMITTED","UNDER_REVIEW","PAID","REJECTED","EXPIRED","REFUNDED"], default: "WAITING_PAYMENT", index: true },
  proof: { data: { type: Buffer, select: false }, mimeType: String, originalName: String, uploadedAt: Date },
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" }, reviewedAt: Date, reviewNote: String,
  amount: { type: Number, required: true }
}, opts);
const PaymentMethodSchema = new Schema({
  code: { type: String, enum: ["QRIS","BANK_TRANSFER"], unique: true, required: true },
  enabled: { type: Boolean, default: true }, label: String, instructions: String, bankName: String, accountName: String, accountNumber: String,
  isDefault: { type: Boolean, default: false }, expirationMinutes: { type: Number, default: 60 }
}, opts);
const AuditSchema = new Schema({ actor: Schema.Types.ObjectId, actorRole: String, action: { type: String, required: true }, targetType: String, targetId: String, metadata: Schema.Types.Mixed, ip: String }, opts);
const CustomerSchema = new Schema({ email: { type: String, lowercase: true, index: true }, name: String, whatsapp: String, orderCount: { type: Number, default: 0 } }, opts);
const ReferralSchema = new Schema({ code: { type: String, unique: true }, worker: { type: Schema.Types.ObjectId, ref: "User" }, active: { type: Boolean, default: true } }, opts);
const CommissionSchema = new Schema({ order: { type: Schema.Types.ObjectId, unique: true }, worker: { type: Schema.Types.ObjectId, ref: "User", index: true }, amount: { type: Number, required: true, min: 0 }, status: { type: String, enum: ["AVAILABLE", "EARNED", "VOID"], default: "AVAILABLE", index: true } }, opts);
const WithdrawalSchema = new Schema({
  worker: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  amount: { type: Number, required: true, min: 10000 },
  method: { type: String, enum: ["BANK_TRANSFER", "DANA", "OVO", "GOPAY", "SHOPEEPAY"], required: true },
  accountName: { type: String, required: true }, accountNumber: { type: String, required: true },
  status: { type: String, enum: ["PENDING", "PROCESSING", "PAID", "REJECTED"], default: "PENDING", index: true },
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" }, reviewedAt: Date, reviewNote: String
}, opts);
const StoreSettingsSchema = new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }, opts);
export const User = models.User || model("User", UserSchema);
export const Product = models.Product || model("Product", ProductSchema);
export const AccountInventory = models.AccountInventory || model("AccountInventory", InventorySchema);
export const Order = models.Order || model("Order", OrderSchema);
export const Payment = models.Payment || model("Payment", PaymentSchema);
export const PaymentMethod = models.PaymentMethod || model("PaymentMethod", PaymentMethodSchema);
export const AuditLog = models.AuditLog || model("AuditLog", AuditSchema);
export const Customer = models.Customer || model("Customer", CustomerSchema);
export const Referral = models.Referral || model("Referral", ReferralSchema);
export const CommissionLedger = models.CommissionLedger || model("CommissionLedger", CommissionSchema);
export const Withdrawal = models.Withdrawal || model("Withdrawal", WithdrawalSchema);
export const StoreSettings = models.StoreSettings || model("StoreSettings", StoreSettingsSchema);
