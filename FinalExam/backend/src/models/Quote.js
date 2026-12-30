const mongoose = require('mongoose');

const QUOTE_STATUSES = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'];

const quoteItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tên hạng mục là bắt buộc.'],
      trim: true,
      maxlength: 200,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Số lượng phải >= 1.'],
    },
    unitPrice: {
      type: Number,
      required: true,
      min: [0, 'Đơn giá không được âm.'],
    },
  },
  { _id: false }
);

const quoteSchema = new mongoose.Schema(
  {
    quoteCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: [true, 'Khách hàng tiềm năng là bắt buộc.'],
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Tiêu đề báo giá là bắt buộc.'],
      trim: true,
      minlength: 3,
      maxlength: 180,
    },
    items: {
      type: [quoteItemSchema],
      default: [],
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: [0, 'Chiết khấu từ 0% đến 50%.'],
      max: [50, 'Chiết khấu tối đa 50%.'],
    },
    subtotalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    validUntil: {
      type: Date,
      required: [true, 'Hạn hiệu lực báo giá là bắt buộc.'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    status: {
      type: String,
      enum: QUOTE_STATUSES,
      default: 'DRAFT',
    },
    reviewNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

quoteSchema.index({ ownerId: 1, status: 1 });
quoteSchema.index({ leadId: 1 });
quoteSchema.index({ status: 1, createdAt: -1 });
// Key business invariant: at most ONE APPROVED quote per lead (race-condition safe!)
quoteSchema.index(
  { leadId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'APPROVED' },
    name: 'unique_approved_quote_per_lead',
  }
);

module.exports = {
  Quote: mongoose.model('Quote', quoteSchema),
  QUOTE_STATUSES,
};
