import {
  Schema,
  model,
  models,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";

/**
 * Turns a title into a URL-friendly slug, e.g.
 * "React Conf 2027" -> "react-conf-2027".
 */
function slugify(value: string): string {
  return value
    .normalize("NFKD") // decompose accented characters...
    .replace(/[\u0300-\u036f]/g, "") // ...then strip the accented marks
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "") // drop anything that is not alphanumeric, space or hyphen
    .replace(/[\s_-]+/g, "-") // collapse spaces/underscores into a single hyphen
    .replace(/^-+|-+$/g, ""); // trim leading/trailing hyphens
}

/**
 * Normalizes a date string to ISO `YYYY-MM-DD`. Already-ISO input keeps its
 * calendar date; other parseable formats are converted in UTC.
 */
function toIsoDate(value: string): string {
  const trimmed = value.trim();

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date: "${value}"`);
  }

  return parsed.toISOString().slice(0, 10);
}

/**
 * Normalizes a time to a consistent 24-hour `HH:mm`, preserving an optional
 * timezone label, e.g. "9:00 AM PDT" -> "09:00 PDT".
 */
function toConsistentTime(value: string): string {
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?\s*([a-z]{2,5})?$/i.exec(
    value.trim(),
  );
  if (!match) {
    throw new Error(`Invalid time: "${value}"`);
  }

  let hours = Number(match[1]);
  const minutes = match[2];
  const meridiem = match[3]?.toLowerCase();
  const zone = match[4] ? ` ${match[4].toUpperCase()}` : "";

  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;

  if (hours > 23 || Number(minutes) > 59) {
    throw new Error(`Invalid time: "${value}"`);
  }

  return `${hours.toString().padStart(2, "0")}:${minutes}${zone}`;
}

const eventSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    // `unique: true` creates a unique index, so slugs are globally unique.
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true },
    overview: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    mode: { type: String, required: true, trim: true },
    audience: { type: String, required: true, trim: true },
    agenda: { type: [String], required: true },
    organizer: { type: String, required: true, trim: true },
    tags: { type: [String], required: true },
  },
  { timestamps: true }, // auto-manage createdAt / updatedAt
);

// Runs before the document is validated, so generated values are validated too.
eventSchema.pre("save", async function () {
  // Regenerate the slug only when the title is new or has changed.
  if (this.isNew || this.isModified("title")) {
    this.slug = slugify(this.title);
  }

  // Normalize date/time so stored values are always consistent.
  this.date = toIsoDate(this.date);
  this.time = toConsistentTime(this.time);
  this.mode = this.mode.trim().toLowerCase();

  // Guard the required text fields with a clear, field-specific message.
  const requiredText: Record<string, string> = {
    title: this.title,
    description: this.description,
    overview: this.overview,
    image: this.image,
    venue: this.venue,
    location: this.location,
    date: this.date,
    time: this.time,
    mode: this.mode,
    audience: this.audience,
    organizer: this.organizer,
  };

  for (const [field, value] of Object.entries(requiredText)) {
    if (!value || value.trim().length === 0) {
      throw new Error(`Field "${field}" is required and must not be empty`);
    }
  }

  if (this.agenda.length === 0) {
    throw new Error('Field "agenda" must contain at least one item');
  }
  if (this.tags.length === 0) {
    throw new Error('Field "tags" must contain at least one item');
  }
});

type EventData = InferSchemaType<typeof eventSchema>;

/** Hydrated Event document, with typed fields and Mongoose document methods. */
export type EventDocument = HydratedDocument<EventData>;

// Reuse the compiled model across hot reloads to avoid OverwriteModelError.
export const Event: Model<EventData> =
  models.Event ?? model<EventData>("Event", eventSchema);
