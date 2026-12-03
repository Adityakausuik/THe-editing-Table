import { Schema, model } from '../db/modelSchema.js';

const brandCollaborationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, index: true },
    brandName: { type: String, required: true, trim: true },
    brandLogo: { type: String, default: "" },
    clientName: { type: String, default: "", trim: true },
    clientPhoto: { type: String, default: "", trim: true },
    country: { type: String, default: "", trim: true },
    countryCode: { type: String, default: "", trim: true, uppercase: true },
    city: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    cityLatitude: { type: Number, default: null },
    cityLongitude: { type: Number, default: null },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    shortDescription: { type: String, default: "", trim: true },
    fullDescription: { type: String, default: "" },
    testimonial: { type: String, default: "", trim: true },
    rating: { type: Number, default: null, min: 0, max: 5 },
    category: { type: String, default: "Production Partner", trim: true, index: true },
    services: [{ type: String, trim: true }],
    coverImage: { type: String, default: "" },
    gallery: [{ type: String }],
    videoUrl: { type: String, default: "" },
    collaborationDate: { type: String, default: "", trim: true },
    projectDate: { type: String, default: "2026" },
    isDemo: { type: Boolean, default: false, index: true },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const BrandCollaboration =
  model("BrandCollaboration", brandCollaborationSchema);
export { BrandCollaboration };
export default BrandCollaboration;
