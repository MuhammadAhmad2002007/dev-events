"use server";

import { Event } from "@/database";
import { connectDb } from "../mongodb";

const getSimilarEventsBySlug = async (slug: string) => {
  try {
    await connectDb();

    const event = await Event.findOne({ slug });
    // `.lean()` returns plain objects instead of Mongoose documents.
    // Server Action return values must be serializable to pass the RSC
    // boundary; Mongoose documents (ObjectId, $__, toJSON) are not.
    return await Event.find({
      _id: { $ne: event._id },
      tags: { $in: event.tags },
    }).lean();
  } catch {
    return [];
  }
};

export default getSimilarEventsBySlug;
