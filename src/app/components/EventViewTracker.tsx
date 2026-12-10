"use client";

import { useEffect } from "react";

// Counts a view once the page has loaded in a browser. The server render itself no
// longer counts, because crawlers render pages without cookies and each got a new
// visitor id. The backend keeps one view per browser and ignores bot user agents.
export default function EventViewTracker({ eventId }: { eventId: string }) {
  useEffect(() => {
    void fetch(`/api/proxy/events/${encodeURIComponent(eventId)}/view`, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      keepalive: true,
    }).catch(() => {});
  }, [eventId]);
  return null;
}
