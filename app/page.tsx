import { Suspense } from "react";
import EventCard from "@/components/EventCard";
import ExploreBtn from "@/components/ExploreBtn";
import { IEvent } from "@/database";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

// Data-dependent part lives in its own component so it can stream in
// behind a <Suspense> boundary while the static shell is prerendered.
const FeaturedEvents = async () => {
  const res = await fetch(`${BASE_URL}/api/events`);
  const { events } = await res.json();

  return (
    <ul className="events list-none">
      {events &&
        events.length > 0 &&
        events.map((event: IEvent) => (
          <li key={event.title}>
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
        <Suspense>
          <FeaturedEvents />
        </Suspense>
      </div>
    </section>
  );
};

export default Page;
