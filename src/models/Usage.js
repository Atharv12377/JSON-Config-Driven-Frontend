import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  resourceKey: { type: String, required: true, unique: true },
  flowId: { type: String, required: true },
  resourceField: { type: String, required: true },
  scopeKey: { type: String, required: true },
  resource: { type: String, required: true },
  used: { type: Number, required: true },
});

schema.index({ flowId: 1, resourceField: 1, scopeKey: 1 });

export const Usage = mongoose.models.Usage || mongoose.model('Usage', schema);
