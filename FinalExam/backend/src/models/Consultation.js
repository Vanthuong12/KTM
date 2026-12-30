const mongoose = require('mongoose');

const CONSULTATION_STATUSES = ['PLANNED', 'DONE', 'CANCELLED'];
const MEETING_TYPES = ['IN_PERSON', 'ONLINE', 'PHONE'];

const consultationSchema = new mongoose.Schema(
  {
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: [true, 'Khách hàng tiềm năng là bắt buộc.'],
    },
    salesId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Tiêu đề lịch tư vấn là bắt buộc.'],
      trim: true,
      minlength: 3,
      maxlength: 180,
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Thời gian hẹn là bắt buộc.'],
    },
    location: {
      type: String,
      trim: true,
      maxlength: 250,
      default: 'Văn phòng khách hàng',
    },
    meetingType: {
      type: String,
      enum: MEETING_TYPES,
      default: 'IN_PERSON',
    },
    agenda: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: '',
    },
    outcome: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: null,
    },
    status: {
      type: String,
      enum: CONSULTATION_STATUSES,
      default: 'PLANNED',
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

consultationSchema.index({ leadId: 1, scheduledAt: 1 });
consultationSchema.index({ salesId: 1, status: 1, scheduledAt: 1 });

module.exports = {
  Consultation: mongoose.model('Consultation', consultationSchema),
  CONSULTATION_STATUSES,
  MEETING_TYPES,
};
