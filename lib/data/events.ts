import { cacheLife } from "next/cache";
import { Event } from "@/database";
import { connectDb } from "@/lib/mongodb";

// Server-only data access. Reading the database directly here (instead of
// fetching this app's own `/api/events` routes) removes an HTTP round-trip per
// render. Each function is cached with `use cache`, so repeated requests reuse
// the result for the configured lifetime instead of re-querying MongoDB.

/** Fields required to render an event card in a list. */
export type EventListItem = {
  title: string;
  slug: string;
  image: string;
  location: string;
  date: string;
  time: string;
};

/**
 * Plain, serializable projection of an event. Mongoose documents hold BSON
 * types (ObjectId, etc.) that cannot cross a cache or RSC boundary, so we map
 * `.lean()` output to primitives before returning.
 */
export type EventDetail = {
  id: string;
  title: string;
  slug: string;
  description: string;
  overview: string;
  image: string;
  location: string;
  date: string;
  time: string;
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
};

/** All events, newest first. */
export const getEvents = async (): Promise<EventListItem[]> => {
  "use cache";
  cacheLife("hours");

  try {
    await connectDb();

    const events = await Event.find().sort({ createdAt: -1 }).lean();

    return events.map((event) => ({
      title: event.title,
      slug: event.slug,
      image: event.image,
      location: event.location,
      date: event.date,
      time: event.time,
    }));
  } catch (error) {
    // A build/CI environment may not have a reachable database. Returning an
    // empty list keeps prerendering (and the build) from failing.
    console.error("getEvents failed:", error);
    return [];
  }
};

/** Events sharing at least one tag with the given slug, excluding itself. */
export const getSimilarEventsBySlug = async (
  slug: string,
): Promise<EventListItem[]> => {
  "use cache";
  cacheLife("hours");

  try {
    await connectDb();

    const event = await Event.findOne({
      slug: slug.trim().toLowerCase(),
    }).lean();
    if (!event) return [];

    const similar = await Event.find({
      _id: { $ne: event._id },
      tags: { $in: event.tags },
    }).lean();

    return similar.map((item) => ({
      title: item.title,
      slug: item.slug,
      image: item.image,
      location: item.location,
      date: item.date,
      time: item.time,
    }));
  } catch (error) {
    // Unreachable database (e.g. during a DB-less build): render no similar
    // events instead of failing the page.
    console.error("getSimilarEventsBySlug failed:", error);
    return [];
  }
};

/** A single event by slug, or `null` when it does not exist. */
export const getEventBySlug = async (
  slug: string,
): Promise<EventDetail | null> => {
  "use cache";
  cacheLife("hours");

  try {
    await connectDb();

    const event = await Event.findOne({ slug: slug.trim().toLowerCase() }).lean();
    if (!event) return null;

    return {
      id: String(event._id),
      title: event.title,
      slug: event.slug,
      description: event.description,
      overview: event.overview,
      image: event.image,
      location: event.location,
      date: event.date,
      time: event.time,
      mode: event.mode,
      audience: event.audience,
      agenda: event.agenda,
      organizer: event.organizer,
      tags: event.tags,
    };
  } catch (error) {
    // Unreachable database (e.g. during a DB-less build): treat it as "not
    // found" so the page can render its 404 state instead of crashing.
    console.error("getEventBySlug failed:", error);
    return null;
  }
};
