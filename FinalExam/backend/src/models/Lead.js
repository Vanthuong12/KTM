const mongoose = require('mongoose');

const LEAD_SOURCES = ['WEBSITE', 'REFERRAL', 'SOCIAL', 'EVENT', 'COLD_CALL'];
const LEAD_STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'];

const leadSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Tên khách hàng là bắt buộc.'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    company: {
      type: String,
      required: [true, 'Tên công ty / tổ chức là bắt buộc.'],
      trim: true,
      maxlength: 150,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      required: [true, 'Số điện thoại liên hệ là bắt buộc.'],
      trim: true,
      maxlength: 25,
    },
    source: {
      type: String,
      enum: LEAD_SOURCES,
      default: 'WEBSITE',
    },
    stage: {
      type: String,
      enum: LEAD_STAGES,
      default: 'NEW',
    },
    estimatedValue: {
      type: Number,
      default: 0,
      min: [0, 'Giá trị cơ hội không được âm.'],
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    cardImageUrl: {
      type: String,
      trim: true,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

leadSchema.index({ stage: 1, assignedTo: 1 });
leadSchema.index({ source: 1 });
leadSchema.index({ createdBy: 1 });
leadSchema.index({ createdAt: -1 });
leadSchema.index({ fullName: 'text', company: 'text', email: 'text', phone: 'text' });

module.exports = {
  Lead: mongoose.model('Lead', leadSchema),
  LEAD_SOURCES,
  LEAD_STAGES,
};
