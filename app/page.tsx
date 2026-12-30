import { Suspense } from "react";
import EventCard from "@/components/EventCard";
import ExploreBtn from "@/components/ExploreBtn";
import { getEvents } from "@/lib/data/events";
import { cacheLife } from "next/cache";

// Events stream in behind the <Suspense> boundary while the static shell is
// prerendered. `getEvents` is cached, so it reads MongoDB directly instead of
// making an HTTP round-trip to this app's own API route on every request.
const FeaturedEvents = async () => {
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

const Page = async() => {
  'use cache';
  cacheLife('hours');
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
        <Suspense>
          <FeaturedEvents />
        </Suspense>
      </div>
    </section>
  );
};

export default Page;
