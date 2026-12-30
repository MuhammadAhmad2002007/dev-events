import { Suspense } from "react";
import { connection } from "next/server";
import EventCard from "@/components/EventCard";
import ExploreBtn from "@/components/ExploreBtn";
import { getEvents } from "@/lib/data/events";

// Events are read per request (after `connection()`), so the deployed site
// always reflects the live database instead of a value baked in at build time.
// The static shell (heading + button) still renders instantly, while the list
// streams in behind the <Suspense> boundary.
const FeaturedEvents = async () => {
  await connection();

  const events = await getEvents();

  return (
    <ul className="events list-none">
      {events.length > 0 &&
        events.map((event) => (
          <li key={event.slug}>
            <EventCard {...event} />
          </li>
        ))}
    </ul>
  );
};

const Page = () => {
  return (
    <section>
      <h1 className="text-center">
        The Hub For Every Dev <br /> Event You Can&apos;t Miss
      </h1>
      <p className="text-center mt-5">
        Hackathons, Meetups, and Conferences, All in One Place
      </p>

      <ExploreBtn />

      <div className="mt-20 space-y-7">
        <h3>Featured Events</h3>
        <Suspense fallback={<div>Loading...</div>}>
          <FeaturedEvents />
        </Suspense>
      </div>
    </section>
  );
};

export default Page;
