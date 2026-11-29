import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  flowId: { type: String, required: true },
  reference: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, required: true, default: Date.now },
  resourceField: String,
  resource: String,
  scope: { type: Map, of: String },
  units: Number,
  resourceKey: String,
}, { minimize: false });

schema.index({ createdAt: -1 });

export const Booking = mongoose.models.Booking || mongoose.model('Booking', schema);
