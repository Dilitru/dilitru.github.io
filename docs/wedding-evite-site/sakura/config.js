/*
 * ============================================================
 *  CLIENT CONFIG — the only file you edit for a new couple.
 * ============================================================
 *  Swap the values below, replace the images in /images,
 *  and push. Nothing else needs to change.
 *
 *  Per-guest links (optional):
 *    index.html?guest=Santos%20Family&seats=4
 *  "guest" adds a personal greeting and "seats" overrides
 *  the default number of reserved seats for that link.
 * ============================================================
 */
window.INVITE_CONFIG = {
  // Look of the invite: "classic" (white and gold doors), "water" (blue and gold, dive
  // with bubbles) or "sakura" (night sky torii gate, cherry blossoms).
  // Try any without editing: add ?theme=water or ?theme=sakura to the link.
  theme: "sakura",

  // Browser tab title and link-preview text
  meta: {
    title: "Jolina & Marvin · June 12, 2027",
    description: "You're invited to celebrate the wedding of Jolina and Marvin."
  },

  // Screen 1 — the closed doors
  doors: {
    monogram: "J & M",
    prompt: "Press to open",
    divePrompt: "Tap to dive in", // used by the water theme
    gatePrompt: "Tap to enter"    // used by the sakura theme
  },

  // Screen 2 — the couple
  couple: {
    partner1: "Jolina",
    partner2: "Marvin",
    joiner: "and",
    year: "2027",
    hashtag: "#TogetherForeverAtLast",
    photo: "images/sakura/couple.svg",
    photoFramed: false, // true if the photo already has its own frame (transparent PNG/WebP): shown as-is
    photoAlt: "Jolina and Marvin"
  },

  // Screen 3 — the invitation
  invite: {
    eyebrow: "Together with their families",
    heading: "You're cordially invited to a wonderful night",
    message:
      "Join us as we celebrate love, laughter, and the beginning of our forever. " +
      "Your presence is the greatest gift we could ask for.",
    seats: 2, // default; ?seats=N in the link overrides it
    seatsLabel: "We have reserved {seats} {seatWord} in your honor.",
    seatsNote: "Kindly understand that we can only accommodate the guests named on your invitation.",
    dressCode: "Formal",
    dressCodeNote: "Gentlemen in suits or barong. Ladies in long gowns or cocktail dresses. We'd love to see you in shades of champagne, ivory, and gold.",
    palette: ["#FBEDEE", "#F2B5C4", "#C23B2E", "#B8924A"]
  },

  // Screen 4 — when and where (all dates in 2027)
  event: {
    dateDisplay: "Saturday, June 12, 2027",
    dayNumber: "12",
    monthName: "June",
    weekday: "Saturday",
    year: "2027",
    schedule: [
      {
        label: "Ceremony",
        time: "3:00 PM",
        venue: "Placeholder Chapel",
        address: "123 Placeholder Street, City, Province"
      },
      {
        label: "Reception",
        time: "6:00 PM",
        venue: "Placeholder Grand Ballroom",
        address: "456 Sample Avenue, City, Province"
      }
    ],
    mapImage: "images/sakura/map.svg",
    mapAlt: "Map to the venue",
    mapsUrl: "https://maps.google.com/?q=Placeholder+Grand+Ballroom",
    mapsButton: "Open in Google Maps"
  },

  // Screen 5 — RSVP
  rsvp: {
    heading: "Will you celebrate with us?",
    message: "Please let us know if you can make it so we can save your seat at the table.",
    deadline: "May 1, 2027",
    deadlineLabel: "Kindly respond on or before",
    formUrl: "https://forms.gle/REPLACE_WITH_YOUR_GOOGLE_FORM",
    buttonLabel: "RSVP now",
    closing: "With love,"
  },

  // Optional decorations shown after the intro (leave "" for none)
  decor: {
    corner: "images/sakura/branch.webp",     // top-left corner artwork (transparent PNG/WebP)
    cornerLayout: "top",                    // "top": mirrored to top-right. "diagonal": mirrored to bottom-right
    gate: "images/sakura/torii.webp",       // start-screen gate (transparent PNG/WebP)
    moon: "images/sakura/moon.webp",        // start-screen moon (transparent PNG/WebP)
    background: "", // page background texture, tiled behind every screen
    rings: ""           // image under "You're cordially invited" (transparent PNG/WebP)
  },

  // Slow drifting gold sparkles (bubbles in water, falling petals in sakura)
  sparkles: {
    enabled: true,
    count: 14 // keep it low; 10-18 looks best on phones
  },

  // Labels for the next buttons
  nextLabel: "Next"
};
