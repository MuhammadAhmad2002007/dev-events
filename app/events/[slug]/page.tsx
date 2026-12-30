import { Suspense } from "react";
import { notFound } from "next/navigation";
import Image from "next/image";
import BookEvent from "@/components/BookEvent";
import EventCard from "@/components/EventCard";
import { getEventBySlug, getSimilarEventsBySlug } from "@/lib/data/events";

const EventDetailItem = ({
  icon,
  alt,
  label,
}: {
  icon: string;
  alt: string;
  label: string;
}) => (
  <div className="flex-row-gap-2 items-center">
    <Image src={icon} alt={alt} width={17} height={17} />
    <p>{label}</p>
  </div>
);

const EventAgenda = ({ agendaItems }: { agendaItems: string[] }) => (
  <div className="agenda">
    <h2>Agenda</h2>
    <ul>
      {agendaItems.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  </div>
);

const EventTags = ({ tags }: { tags: string[] }) => (
  <div className="flex flex-row gap-1.5 flex-wrap">
    {tags.map((tag) => (
      <div className="pill" key={tag}>
        {tag}
      </div>
    ))}
  </div>
);

// The `params` read (runtime data) and the fetch both happen inside this
// component so they can stream in behind the <Suspense> boundary below.
const EventDetails = async ({
  params,
}: {
  params: Promise<{ slug: string }>;
}) => {
  const { slug } = await params;

  const event = await getEventBySlug(slug);
  if (!event) return notFound();

  const {
    id,
    description,
    image,
    overview,
    date,
    time,
    location,
    mode,
    agenda,
    audience,
    tags,
    organizer,
  } = event;

  // `agenda`/`tags` are `string[]`. Some older documents stored a single
  // JSON-encoded string instead, so normalize both shapes before rendering.
  const agendaItems: string[] =
    agenda.length === 1 && agenda[0].trimStart().startsWith("[")
      ? JSON.parse(agenda[0])
      : agenda;
  const tagsList: string[] =
    tags.length === 1 && tags[0].trimStart().startsWith("[")
      ? JSON.parse(tags[0])
      : tags;

  const bookings = 10;

  const similarEvents = await getSimilarEventsBySlug(slug);

  return (
    <section id="event">
      <div className="header">
        <h1>Event Description</h1>
        <p>{description}</p>
      </div>
      <div className="details">
        {/* Left Side - Event Content */}
        <div className="content">
          <Image
            src={image}
            alt="Event Banner"
            width={800}
            height={800}
            className="banner"
          />
          <section className="flex-col-gap-2">
            <h2>Overview</h2>
            <p>{overview}</p>
          </section>
          <section className="flex-col-gap-2">
            <h2>Event Details</h2>
            <EventDetailItem
              icon="/icons/calendar.svg"
              alt="calendar"
              label={date}
            />
            <EventDetailItem icon="/icons/clock.svg" alt="clock" label={time} />
            <EventDetailItem icon="/icons/pin.svg" alt="pin" label={location} />
            <EventDetailItem icon="/icons/mode.svg" alt="mode" label={mode} />
            <EventDetailItem
              icon="/icons/audience.svg"
              alt="audience"
              label={audience}
            />
          </section>

          <EventAgenda agendaItems={agendaItems} />

          <section className="flex-col-gap-2">
            <h2>About The Organizer</h2>
            <p>{organizer}</p>
          </section>

          <EventTags tags={tagsList} />
        </div>
        {/* Right Side - Booking Form */}
        <aside className="booking">
          <div className="signup-card">
            <h2>Book Your spot</h2>
            {bookings > 0 ? (
              <p className="text-sm">
                Join {bookings} People Who Have Already Booked Their Spot!
              </p>
            ) : (
              <p className="text-sm">Be the First To Book Your Spot!</p>
            )}
            <BookEvent eventId={id} slug={slug} />
          </div>
        </aside>
      </div>
      <div className="flex w-full flex-col gap-4 pt-20">
        <h2>Similar Events</h2>
        <div className="events">
          {similarEvents.length > 0 &&
            similarEvents.map((similarEvent) => (
              <EventCard
                key={similarEvent.slug}
                title={similarEvent.title}
                image={similarEvent.image}
                slug={similarEvent.slug}
                location={similarEvent.location}
                date={similarEvent.date}
                time={similarEvent.time}
              />
            ))}
        </div>
      </div>
    </section>
  );
};

/**
 * Placeholder shown while the event details stream in. It reuses the `#event`
 * layout classes so the page keeps its shape (banner, details, booking card)
 * instead of jumping when the real content arrives.
 */
const EventDetailsSkeleton = () => (
  <section
    id="event"
    role="status"
    aria-live="polite"
    className="animate-pulse"
  >
    <span className="sr-only">Loading event…</span>
    <div className="header">
      <div className="h-8 w-64 rounded bg-dark-200" />
      <div className="h-4 w-full rounded bg-dark-200" />
      <div className="h-4 w-4/5 rounded bg-dark-200" />
    </div>
    <div className="details">
      <div className="content">
        <div className="banner h-[457px] bg-dark-200" />
        <section className="flex-col-gap-2">
          <div className="h-7 w-40 rounded bg-dark-200" />
          <div className="h-4 w-full rounded bg-dark-200" />
          <div className="h-4 w-11/12 rounded bg-dark-200" />
          <div className="h-4 w-2/3 rounded bg-dark-200" />
        </section>
        <section className="flex-col-gap-2">
          <div className="h-7 w-44 rounded bg-dark-200" />
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex-row-gap-2 items-center">
              <div className="h-4 w-4 rounded bg-dark-200" />
              <div className="h-4 w-48 rounded bg-dark-200" />
            </div>
          ))}
        </section>
      </div>
      <aside className="booking">
        <div className="signup-card">
          <div className="h-7 w-40 rounded bg-dark-200" />
          <div className="h-4 w-full rounded bg-dark-200" />
          <div className="h-11 w-full rounded-[6px] bg-dark-200" />
        </div>
      </aside>
    </div>
  </section>
);

const EventDetailsPage = ({
  params,
}: {
  params: Promise<{ slug: string }>;
}) => {
  return (
    <Suspense fallback={<EventDetailsSkeleton />}>
      <EventDetails params={params} />
    </Suspense>
  );
};

export default EventDetailsPage;
