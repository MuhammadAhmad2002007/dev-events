// Seeds the `events` collection with a few sample documents so the deployed
// site has cards on the home page.
//
// Usage:
//   node scripts/seed.mjs
//
// It reads MONGODB_URI from the environment, falling back to .env.local / .env.
// Point it at your MongoDB Atlas cluster to populate the database the deployed
// app uses:
//   PowerShell:  $env:MONGODB_URI="mongodb+srv://..."; node scripts/seed.mjs
//
// Re-running is safe: only the sample events below (matched by slug) are
// replaced, so any of your own events are left untouched.

import { getServers, setServers } from "node:dns";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

/** Minimal .env parser so the script works without any extra tooling. */
function loadEnvFile(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (!match) continue;
    const key = match[1];
    if (process.env[key] !== undefined) continue;
    let value = (match[2] ?? "").trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

// .env.local takes precedence over .env, matching Next.js.
loadEnvFile(path.join(projectRoot, ".env.local"));
loadEnvFile(path.join(projectRoot, ".env"));

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error(
    "MONGODB_URI is not set. Add it to .env (or pass it in the environment).",
  );
  process.exit(1);
}
if (/127\.0\.0\.1|localhost/.test(uri)) {
  console.warn(
    "Warning: MONGODB_URI points at localhost, so this seeds your LOCAL database.",
  );
  console.warn(
    "To populate the deployed database, set MONGODB_URI to your Atlas URI.\n",
  );
}

const events = [
  {
    title: "Google I/O 2027",
    slug: "google-io-2027",
    description:
      "Google I/O returns to the Shoreline Amphitheatre for two days of keynotes, deep-dive sessions, and hands-on labs covering the latest in AI, Android, and the web platform.",
    overview:
      "The flagship Google developer conference. Expect announcements across Gemini, Android, Chrome, and Google Cloud, plus codelabs and direct access to the teams building the tools you use every day.",
    image: "/images/event1.png",
    venue: "Shoreline Amphitheatre",
    location: "Shoreline Amphitheatre, Mountain View, CA",
    date: "May 12–13, 2027",
    time: "9:00 AM PDT",
    mode: "hybrid",
    audience: "Developers, Product Teams & Tech Enthusiasts",
    agenda: [
      "Opening keynote: the state of Google platforms",
      "Deep dive into on-device AI with Gemini",
      "Android and the future of the web",
      "Hands-on codelabs and networking",
    ],
    organizer: "Google",
    tags: ["AI", "Android", "Web", "Cloud"],
  },
  {
    title: "KubeCon + CloudNativeCon Europe",
    slug: "kubecon-europe-2027",
    description:
      "The largest gathering of the cloud native community in Europe, bringing together Kubernetes maintainers, platform engineers, and end users for four days of talks, workshops, and hallway-track conversations.",
    overview:
      "Hosted by the CNCF, KubeCon + CloudNativeCon Europe covers Kubernetes, observability, service mesh, security, and platform engineering, with tracks for everyone from beginners to maintainers.",
    image: "/images/event2.png",
    venue: "RAI Amsterdam",
    location: "RAI Amsterdam, Netherlands",
    date: "March 23–26, 2027",
    time: "8:30 AM CET",
    mode: "offline",
    audience: "Cloud Native Engineers & Platform Teams",
    agenda: [
      "Keynotes from the CNCF and end users",
      "Kubernetes maintainer and SIG sessions",
      "Observability, security, and service mesh tracks",
      "Project pavilion and community networking",
    ],
    organizer: "Cloud Native Computing Foundation (CNCF)",
    tags: ["Kubernetes", "Cloud Native", "DevOps", "Observability"],
  },
  {
    title: "DEF CON 35",
    slug: "def-con-35",
    description:
      "One of the world's largest and longest-running hacker conventions, DEF CON brings together security researchers, ethical hackers, and privacy advocates for talks, villages, and competitions.",
    overview:
      "DEF CON 35 features multiple tracks and themed villages covering red teaming, hardware hacking, lockpicking, and exploits, plus the famous CTF finals and social events around Las Vegas.",
    image: "/images/event3.png",
    venue: "Las Vegas Convention Center",
    location: "Las Vegas Convention Center, Las Vegas, NV",
    date: "August 6–9, 2027",
    time: "10:00 AM PDT",
    mode: "offline",
    audience: "Security Researchers & Ethical Hackers",
    agenda: [
      "Main track talks on offensive and defensive security",
      "Hands-on villages: hardware, radio, and lockpicking",
      "Capture the Flag finals",
      "Community meetups and social events",
    ],
    organizer: "DEF CON Communications",
    tags: ["Security", "Hacking", "Privacy", "Reverse Engineering"],
  },
  {
    title: "React Conf 2027",
    slug: "react-conf-2027",
    description:
      "The official React conference, where the team and the community share what's next for React, the compiler, and the surrounding ecosystem.",
    overview:
      "React Conf 2027 brings together core team members and contributors for talks on React, React Native, server components, and modern front-end architecture, with plenty of time to connect with other developers.",
    image: "/images/event4.png",
    venue: "Henderson Convention Center",
    location: "Henderson, Nevada",
    date: "October 7–8, 2027",
    time: "9:00 AM PDT",
    mode: "hybrid",
    audience: "Frontend Engineers & React Developers",
    agenda: [
      "Keynote: the future of React",
      "React Compiler and performance deep dives",
      "Server components and data fetching patterns",
      "React Native and cross-platform updates",
    ],
    organizer: "Meta & the React Team",
    tags: ["React", "JavaScript", "Frontend", "Web"],
  },
  {
    title: "GitHub Universe",
    slug: "github-universe-2027",
    description:
      "GitHub's annual developer event, covering the future of software development, open source, and AI-assisted coding with Copilot.",
    overview:
      "GitHub Universe 2027 features product announcements, workshops, and sessions on DevOps, security, open source maintainership, and building with GitHub Copilot and Actions.",
    image: "/images/event5.png",
    venue: "Moscone Center",
    location: "Moscone Center, San Francisco, CA",
    date: "October 28–29, 2027",
    time: "8:00 AM PDT",
    mode: "hybrid",
    audience: "Developers, DevOps & Open Source Maintainers",
    agenda: [
      "Opening keynote and product announcements",
      "AI-assisted development with GitHub Copilot",
      "Actions, CI/CD, and platform engineering",
      "Open source maintainership and security",
    ],
    organizer: "GitHub",
    tags: ["GitHub", "Open Source", "CI/CD", "Copilot"],
  },
  {
    title: "AWS re:Invent",
    slug: "aws-reinvent-2027",
    description:
      "Amazon Web Services' flagship cloud conference, spanning five days of keynotes, breakout sessions, workshops, and certifications across the AWS platform.",
    overview:
      "AWS re:Invent 2027 delivers hundreds of sessions on compute, serverless, data, AI/ML, and architecture best practices, along with hands-on labs and the chance to meet AWS engineers.",
    image: "/images/event6.png",
    venue: "The Venetian",
    location: "The Venetian, Las Vegas, NV",
    date: "November 30 – December 4, 2027",
    time: "8:00 AM PST",
    mode: "hybrid",
    audience: "Cloud Architects & Solutions Engineers",
    agenda: [
      "Keynote: new AWS services and features",
      "Serverless, containers, and compute deep dives",
      "Data, analytics, and generative AI sessions",
      "Hands-on labs and certification prep",
    ],
    organizer: "Amazon Web Services (AWS)",
    tags: ["AWS", "Cloud", "Serverless", "Data"],
  },
];

// Distinct timestamps keep the newest-first ordering stable on the home page.
const now = Date.now();
const documents = events.map((event, index) => ({
  ...event,
  createdAt: new Date(now - index * 1000),
  updatedAt: new Date(now - index * 1000),
}));

// A dead loopback DNS server (left by a VPN/proxy) breaks the SRV lookup behind
// `mongodb+srv://`. See the same note in lib/mongodb.ts.
function ensureResolvableDns() {
  const hasUsableServer = getServers().some(
    (server) => server !== "127.0.0.1" && server !== "::1",
  );
  if (!hasUsableServer) {
    setServers(["223.5.5.5", "8.8.8.8"]);
  }
}

ensureResolvableDns();

try {
  await mongoose.connect(uri);
} catch (error) {
  console.error("Could not connect to MongoDB:", error.message);
  process.exit(1);
}

try {
  const collection = mongoose.connection.db.collection("events");
  const { deletedCount } = await collection.deleteMany({
    slug: { $in: documents.map((doc) => doc.slug) },
  });
  const { insertedCount } = await collection.insertMany(documents);

  if (deletedCount) {
    console.log(`Replaced ${deletedCount} existing sample event(s).`);
  }
  console.log(
    `Inserted ${insertedCount} event(s) into database "${mongoose.connection.name}".`,
  );
} finally {
  await mongoose.disconnect();
}
