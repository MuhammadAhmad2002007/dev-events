import {
  Schema,
  model,
  models,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";
import { Event } from "./event.model";

// Pragmatic email check: a local part, an "@", and a domain containing a dot.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bookingSchema = new Schema(
  {
    // Foreign key back to the Event collection.
    eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, "Please provide a valid email address"],
    },
  },
  { timestamps: true }, // auto-manage createdAt / updatedAt
);

// Index the foreign key: bookings are almost always queried by event.
bookingSchema.index({ eventId: 1 });

// Referential integrity: reject bookings that point at a missing event.
bookingSchema.pre("save", async function () {
  const eventExists = await Event.exists({ _id: this.eventId });
  if (!eventExists) {
    throw new Error(`Referenced event ${this.eventId.toString()} does not exist`);
  }
});

type BookingData = InferSchemaType<typeof bookingSchema>;

/** Hydrated Booking document, with typed fields and Mongoose document methods. */
export type BookingDocument = HydratedDocument<BookingData>;

// Reuse the compiled model across hot reloads to avoid OverwriteModelError.
export const Booking: Model<BookingData> =
  models.Booking ?? model<BookingData>("Booking", bookingSchema);
