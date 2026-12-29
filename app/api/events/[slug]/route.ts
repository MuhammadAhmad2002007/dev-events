import { NextResponse } from "next/server";

import { Event, type IEvent } from "@/database";
import { connectDb } from "@/lib/mongodb";

// A valid slug: lowercase alphanumeric segments joined by single hyphens.
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface RouteContext {
  // In Next.js 16 the route params are async and must be awaited.
  params: Promise<{ slug: string }>;
}

/**
 * GET /api/events/[slug]
 * Fetches a single event by its unique slug.
 */
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { slug } = await params;

    // Validate the slug before touching the database.
    if (typeof slug !== "string" || slug.trim().length === 0) {
      return NextResponse.json(
        { message: "A non-empty slug parameter is required" },
        { status: 400 },
      );
    }

    const normalizedSlug = slug.trim().toLowerCase();

    if (!SLUG_PATTERN.test(normalizedSlug)) {
      return NextResponse.json(
        { message: `Invalid slug format: "${slug}"` },
        { status: 400 },
      );
    }

    // Open (or reuse) the cached database connection.
    await connectDb();

    const event: IEvent | null = await Event.findOne({ slug: normalizedSlug });

    if (!event) {
      return NextResponse.json(
        { message: `Event "${normalizedSlug}" was not found` },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { message: "Event fetched successfully", event },
      { status: 200 },
    );
  } catch (error) {
    // Unexpected failures, e.g. the database is unreachable.
    console.error("Failed to fetch event by slug:", error);

    return NextResponse.json(
      {
        message: "Failed to fetch event",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
