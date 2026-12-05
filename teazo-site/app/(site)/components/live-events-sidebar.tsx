"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import type {
  AdminEvent,
  EventCategory,
  EventItem,
} from "@/app/types/admin-event";
import EventModal from "@/app/components/event-modal";
import { formatEventDuration } from "@/app/lib/event-date";

type LiveEventsSidebarProps = {
  events: AdminEvent[];
  categories?: EventCategory[];
  items?: EventItem[];
};

const VIEWED_EVENTS_STORAGE_KEY = "teazo:viewed-live-events";
const VIEWED_EVENTS_CHANGE_EVENT = "teazo:viewed-live-events-change";
const EMPTY_VIEWED_EVENTS = "[]";

// Read persisted event IDs without allowing unavailable browser
// storage to interfere with the Events sidebar.
function getViewedEventsSnapshot(): string {
  try {
    return (
      window.localStorage.getItem(VIEWED_EVENTS_STORAGE_KEY) ??
      EMPTY_VIEWED_EVENTS
    );
  } catch {
    return EMPTY_VIEWED_EVENTS;
  }
}

// Keep server rendering and initial hydration consistent.
// A null server snapshot indicates that browser storage
// has not been checked yet. Do not display notifications
// until the client has synchronized its viewed event IDs.
function getServerViewedEventsSnapshot(): string | null {
  return null;
}

// Listen for viewed-event changes in both the current tab
// and other tabs belonging to the same website.
function subscribeToViewedEvents(onChange: () => void) {
  function handleStorage(event: StorageEvent) {
    if (
      event.key === VIEWED_EVENTS_STORAGE_KEY ||
      event.key === null
    ) {
      onChange();
    }
  }

  window.addEventListener("storage", handleStorage);
  window.addEventListener(
    VIEWED_EVENTS_CHANGE_EVENT,
    onChange,
  );

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(
      VIEWED_EVENTS_CHANGE_EVENT,
      onChange,
    );
  };
}

// Ignore malformed or unexpected browser storage values.
function parseViewedEventIds(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (id): id is string =>
        typeof id === "string" && id.length > 0,
    );
  } catch {
    return [];
  }
}

// Merge newly viewed events with previously viewed events.
// A custom event notifies subscribers in the current tab.
function persistViewedEventIds(eventIds: string[]) {
  try {
    const existingIds = parseViewedEventIds(
      getViewedEventsSnapshot(),
    );

    const updatedIds = Array.from(
      new Set([...existingIds, ...eventIds]),
    );

    window.localStorage.setItem(
      VIEWED_EVENTS_STORAGE_KEY,
      JSON.stringify(updatedIds),
    );

    window.dispatchEvent(
      new Event(VIEWED_EVENTS_CHANGE_EVENT),
    );
  } catch {
    // The sidebar remains functional when browser storage
    // is unavailable or writing to storage is restricted.
  }
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export default function LiveEventsSidebar({
  events,
  categories = [],
  items = [],
}: LiveEventsSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Keep thumbnail loading separate from persisted
  // notification state.
  const [hasBeenOpenedByUser, setHasBeenOpenedByUser] =
    useState(false);

  const [selectedEvent, setSelectedEvent] =
    useState<AdminEvent | null>(null);

  // Preserve viewed state within the current component
  // even when browser storage is unavailable.
  const [locallyViewedEventIds, setLocallyViewedEventIds] =
    useState<string[]>([]);

  const sidebarRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // Synchronize notification state with browser storage
  // without introducing server/client hydration mismatches.
  const viewedEventsSnapshot = useSyncExternalStore(
    subscribeToViewedEvents,
    getViewedEventsSnapshot,
    getServerViewedEventsSnapshot,
  );

  const viewedEventIds = new Set([
    ...parseViewedEventIds(
      viewedEventsSnapshot ?? EMPTY_VIEWED_EVENTS,
    ),
    ...locallyViewedEventIds,
  ]);

  // Suppress the notification until browser storage has
  // synchronized, preventing a false badge during hydration.
  const hasLoadedViewedEvents = viewedEventsSnapshot !== null;

  // Count only currently live events that have not been viewed.
  const unviewedEventCount = hasLoadedViewedEvents
    ? events.filter(
        (event) => !viewedEventIds.has(event.id),
      ).length
    : 0;

  useEffect(() => {
    if (isOpen) {
      sidebarRef.current
        ?.querySelector<HTMLButtonElement>("button")
        ?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || selectedEvent) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;

      if (
        !(target instanceof Node) ||
        sidebarRef.current?.contains(target) ||
        toggleRef.current?.contains(target)
      ) {
        return;
      }

      if (
        sidebarRef.current?.contains(document.activeElement)
      ) {
        toggleRef.current?.focus({ preventScroll: true });
      }

      setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      event.preventDefault();
      setIsOpen(false);
      toggleRef.current?.focus({ preventScroll: true });
    }

    document.addEventListener(
      "pointerdown",
      handlePointerDown,
    );
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown,
      );
      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [isOpen, selectedEvent]);

  if (events.length === 0) return null;

  function toggleEvents() {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    const currentEventIds = events.map(
      (event) => event.id,
    );

    // Opening the sidebar marks the currently displayed
    // live events as viewed.
    setLocallyViewedEventIds((previousIds) =>
      Array.from(
        new Set([...previousIds, ...currentEventIds]),
      ),
    );

    persistViewedEventIds(currentEventIds);

    setHasBeenOpenedByUser(true);
    setIsOpen(true);
  }

  return (
    <>
      <aside
        ref={sidebarRef}
        id="live-events-sidebar"
        aria-label="Live events"
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`fixed bottom-24 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] origin-bottom-right transition-all duration-300 sm:right-6 sm:max-w-[calc(100vw-3rem)] ${
          isOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-3 scale-95 opacity-0"
        }`}
      >
        <div className="max-h-[min(40rem,calc(100dvh-12rem))] overflow-y-auto overscroll-contain rounded-2xl border border-[#eadbd6] bg-[#fffafa] shadow-[0_18px_50px_rgba(62,35,30,0.2)]">
          <div className="flex items-center justify-between bg-[#3c2924] px-5 py-3 text-white">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em]">
                Happening now
              </p>

              <h2 className="mt-1 text-xl font-bold">
                Live events
              </h2>
            </div>

            <span
              className="rounded-full bg-white/25 px-2.5 py-1 text-sm font-bold"
              aria-label={`${events.length} live events`}
            >
              {events.length}
            </span>
          </div>

          <div className="space-y-4 p-4">
            {events.map((event) => {
              // Omit scheduling information when neither
              // date is configured.
              const duration = formatEventDuration(
                event.startAt,
                event.endAt,
              );

              // Avoid empty date text and extra punctuation
              // in accessible labels.
              const accessibleLabel = [
                event.name,
                duration,
                "View event details",
              ]
                .filter(Boolean)
                .join(". ");

              return (
                <button
                  key={event.id}
                  type="button"
                  disabled={!isOpen}
                  onClick={() => setSelectedEvent(event)}
                  aria-label={accessibleLabel}
                  className="cursor-pointer group block w-full overflow-hidden rounded-xl border border-[#eee1dc] bg-white text-left shadow-sm transition enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:shadow-md disabled:cursor-default"
                >
                  <div className="relative aspect-[2/1] w-full overflow-hidden bg-[#f4e9e4]">
                    {/* Wait for the first open before loading
                        event thumbnails, even if the events
                        were viewed on another page. */}
                    {hasBeenOpenedByUser && (
                      <Image
                        src={event.imageUrl}
                        alt=""
                        fill
                        sizes="(max-width: 640px) calc(100vw - 4rem), 320px"
                        className="object-cover transition duration-300 group-enabled:group-hover:scale-105"
                        unoptimized={
                          event.imageUrl.startsWith("blob:") ||
                          event.imageUrl.startsWith("data:")
                        }
                      />
                    )}
                  </div>

                  <div className="px-4 py-3">
                    <h3 className="font-bold text-[#3c2924]">
                      {event.name}
                    </h3>

                    {duration && (
                      <p className="mt-1 text-xs font-medium text-[#8E5629]">
                        {duration}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {selectedEvent && (
        <EventModal
          event={selectedEvent}
          categories={categories}
          items={items}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      <button
        ref={toggleRef}
        type="button"
        onClick={toggleEvents}
        aria-expanded={isOpen}
        aria-controls="live-events-sidebar"
        aria-label={
          isOpen
            ? "Close live events"
            : `Show live events${
                unviewedEventCount > 0
                  ? `, ${unviewedEventCount} live events`
                  : ""
              }`
        }
        className="cursor-pointer fixed bottom-5 right-4 z-50 flex h-14 items-center gap-2 rounded-full bg-[#3c2924] px-4 text-sm font-bold uppercase tracking-[0.08em] text-white shadow-[0_8px_25px_rgba(62,35,30,0.28)] transition hover:bg-[#D9AE81] focus:outline-none focus:ring-4 focus:ring-[#D9AE81]/40 sm:right-6"
      >
        {isOpen ? (
          <CloseIcon />
        ) : (
          <Image
            src="/admin_icons/admin_svg/teazo_event_icon.svg"
            alt=""
            aria-hidden="true"
            width={24}
            height={24}
            className="h-6 w-6 object-contain"
          />
        )}

        <span className="hidden sm:inline">
          {isOpen ? "Close" : "Events"}
        </span>

        {!isOpen && unviewedEventCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-2 -top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#935357] px-1 text-xs font-bold leading-none tracking-normal text-white shadow-md"
          >
            {unviewedEventCount}
          </span>
        )}
      </button>
    </>
  );
}
