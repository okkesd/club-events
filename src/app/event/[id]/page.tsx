import React, { cache } from 'react';
import { pageMetadata, eventStructuredData, jsonLd } from '@/app/lib/seo';
import {getUI} from '@/i18n/server';
import { Metadata } from 'next';
import { fetchEventById, resolveImageUrl } from '@/app/lib/api';
import { cookies, headers } from 'next/headers';
import { notFound } from 'next/navigation';
import EventDetailClient from './EventDetailClient';
import EventViewTracker from '@/app/components/EventViewTracker';

type EventPageProps = {
  params: Promise<{ id: string }>;
};

// generateMetadata and the page both need the event. Without this they made two
// uncached round trips to the backend per view (the fetch is no-store, and the
// visitor header made the two requests differ, so Next never deduped them).
// cache() shares one fetch per id + visitor within a single render.
const getEvent = cache(async (id: string) => {
  // Visitor UUID: cookie (returning visitor) or header (first visit, set by middleware)
  const cookieStore = await cookies();
  const headersList = await headers();
  const visitorId = cookieStore.get('visitor_id')?.value || headersList.get('x-visitor-id') || '';
  return fetchEventById(id, visitorId);
});

export async function generateMetadata({ params }: EventPageProps): Promise<Metadata> {
  const {t} = await getUI();
  const { id } = await params;
  const event = await getEvent(id);

  if (!event) {
    return { title: t("Event Not Found"), robots: { index: false, follow: false } };
  }

  const title = event.title;
  const description = event.description?.slice(0, 160) || t("Check out this event!");
  const imageUrl = event.coverImage ? resolveImageUrl(event.coverImage) : undefined;

  return pageMetadata(title, description, `/event/${encodeURIComponent(id)}`, imageUrl);
}

export default async function EventDetailPage({ params }: EventPageProps) {
  const { id } = await params;
  const event = await getEvent(id);

  if (!event) notFound();

  const image = event.coverImage ? resolveImageUrl(event.coverImage) : undefined;
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(eventStructuredData(event, image)) }} />
    <EventDetailClient event={event} />
    <EventViewTracker eventId={event.id} />
  </>;
}
