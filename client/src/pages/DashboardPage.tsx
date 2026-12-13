import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowDownWideNarrow,
  CalendarDays,
  CircleDollarSign,
  Bookmark,
  MapPin,
  Search,
  Tag,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useBookmarks } from "../bookmarks/BookmarkContext";
import AppLoader from "../components/common/AppLoader";
import EventCard from "../components/events/EventCard";
import { RangeSlider } from "../components/base/slider/slider";
import { Select } from "../components/ui/Select";
import { ToggleGroup } from "../components/ui/ToggleGroup";
import { getApiErrorMessage } from "../services/apiClient";
import { listAllEvents, type EventRecord } from "../services/eventService";
import { formatAmount } from "../utils/formatters";
import "./userPages.css";

const EVENTS_PER_PAGE = 12;

interface DashboardFilters {
  search: string;
  city: string;
  category: string;
  dateFrom: string;
  dateTo: string;
}

type PriceRange = [number, number];
type EventScope = "all" | "bookmarked";
type EventSort = "newest" | "soonest" | "price-low" | "price-high" | "name";

const initialFilters: DashboardFilters = {
  search: "",
  city: "",
  category: "",
  dateFrom: "",
  dateTo: "",
};

function getLocalDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function DashboardPage() {
  const { user } = useAuth();
  const {
    bookmarks,
    bookmarkIds,
    loading: bookmarksLoading,
    error: bookmarksError,
    refresh: refreshBookmarks,
  } = useBookmarks();
  const location = useLocation();
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [filters, setFilters] = useState(initialFilters);
  const [priceRange, setPriceRange] = useState<PriceRange | null>(null);
  const [sortBy, setSortBy] = useState<EventSort>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [eventScope, setEventScope] = useState<EventScope>("all");

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      setLoading(true);
      setErrorMessage("");

      try {
        setEvents(await listAllEvents(controller.signal));
      } catch (error) {
        if (!controller.signal.aborted) {
          setEvents([]);
          const message = getApiErrorMessage(
            error,
            "Events could not be loaded. Please try again.",
          );
          setErrorMessage(message);
          toast.error(message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadEvents();
    return () => controller.abort();
  }, [retryCount]);

  const categories = useMemo(
    () => [...new Set(events.map((event) => event.category))].sort(),
    [events],
  );
  const cities = useMemo(
    () => [...new Set(events.map((event) => event.city))].sort(),
    [events],
  );
  const maximumPrice = useMemo(() => {
    const highestPrice = events.reduce(
      (highest, event) => Math.max(highest, Number(event.ticketPrice) || 0),
      0,
    );
    return Math.max(100, Math.ceil(highestPrice / 50) * 50);
  }, [events]);
  const displayedPriceRange = priceRange ?? [0, maximumPrice];
  const minimumFilterDate = getLocalDateInputValue(new Date());

  const visibleEvents = useMemo(() => {
    const search = filters.search.trim().toLocaleLowerCase();
    const location = filters.city.trim().toLocaleLowerCase();
    const from = filters.dateFrom
      ? new Date(`${filters.dateFrom}T00:00:00`)
      : undefined;
    const to = filters.dateTo
      ? new Date(`${filters.dateTo}T23:59:59.999`)
      : undefined;

    return events.filter((event) => {
      const eventDate = new Date(event.dateTime);
      const eventPrice = Number(event.ticketPrice);
      const searchMatches =
        !search ||
        [event.name, event.venue, event.city].some((value) =>
          value.toLocaleLowerCase().includes(search),
        );
      const locationMatches =
        !location ||
        [event.city, event.venue, event.state, event.country].some((value) =>
          value.toLocaleLowerCase().includes(location),
        );

      return (
        searchMatches &&
        locationMatches &&
        (eventScope === "all" || bookmarkIds.has(event.id)) &&
        (!filters.category || event.category === filters.category) &&
        (!from || eventDate >= from) &&
        (!to || eventDate <= to) &&
        (!priceRange || eventPrice >= priceRange[0]) &&
        (!priceRange || eventPrice <= priceRange[1])
      );
    });
  }, [bookmarkIds, eventScope, events, filters, priceRange]);

  const sortedEvents = useMemo(() => {
    const sorted = [...visibleEvents];
    const collator = new Intl.Collator(undefined, {
      sensitivity: "base",
      numeric: true,
    });

    sorted.sort((left, right) => {
      switch (sortBy) {
        case "soonest":
          return (
            new Date(left.dateTime).getTime() - new Date(right.dateTime).getTime()
          );
        case "price-low":
          return Number(left.ticketPrice) - Number(right.ticketPrice);
        case "price-high":
          return Number(right.ticketPrice) - Number(left.ticketPrice);
        case "name":
          return collator.compare(left.name, right.name);
        case "newest":
        default:
          return (
            new Date(right.createdAt).getTime() -
            new Date(left.createdAt).getTime()
          );
      }
    });

    return sorted;
  }, [sortBy, visibleEvents]);

  const pageCount = Math.max(
    1,
    Math.ceil(sortedEvents.length / EVENTS_PER_PAGE),
  );
  const pageStartIndex = (currentPage - 1) * EVENTS_PER_PAGE;
  const pageEvents = sortedEvents.slice(
    pageStartIndex,
    pageStartIndex + EVENTS_PER_PAGE,
  );
  const pageNumberStart = Math.max(1, Math.min(currentPage - 2, pageCount - 4));
  const pageNumbers = Array.from(
    { length: Math.min(pageCount, 5) },
    (_, index) => pageNumberStart + index,
  );

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, pageCount));
  }, [pageCount]);

  function updateFilter<Key extends keyof DashboardFilters>(
    key: Key,
    value: DashboardFilters[Key],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
    setCurrentPage(1);
  }

  function updatePriceRange(range: number[]) {
    const minimum = range[0] ?? 0;
    const maximum = range[1] ?? maximumPrice;
    setPriceRange(
      minimum === 0 && maximum >= maximumPrice ? null : [minimum, maximum],
    );
    setCurrentPage(1);
  }

  function chooseEventScope(scope: EventScope) {
    if (scope === "bookmarked" && !user) {
      navigate("/login", { state: { from: location } });
      return;
    }

    setEventScope(scope);
    setCurrentPage(1);
  }

  const waitingForBookmarks = eventScope === "bookmarked" && bookmarksLoading;
  const bookmarkFilterError = eventScope === "bookmarked" ? bookmarksError : "";

  const hasActiveFilters =
    Object.values(filters).some((value) => value !== "") ||
    priceRange !== null ||
    eventScope !== "all" ||
    sortBy !== "newest";

  return (
    <div className="user-page user-dashboard">
      <section className="dashboard-hero">
        <div className="page-container dashboard-hero__inner">
          <div className="dashboard-hero__content">
            <h1 className="text-display">
              Find your next unforgettable event.
            </h1>

            <p className="body-large">
              Explore what is happening and make a plan worth leaving home for.
            </p>
          </div>

          <div className="dashboard-hero__image">
            <img src="/images/benefits/dj.png" alt="DJ mixing music" />
          </div>
        </div>
      </section>

      <section className="page-container dashboard-discovery">
        <div className="user-section-heading">
          <div>
            <h2 className="section-heading">Browse events</h2>
          </div>
          {!loading && !errorMessage && !waitingForBookmarks && (
            <p className="body-small" aria-live="polite">
              {visibleEvents.length}{" "}
              {visibleEvents.length === 1 ? "event" : "events"}
            </p>
          )}
        </div>

        <ToggleGroup
          aria-label="Event listing filter"
          className="dashboard-event-scope mb-base"
          onValueChange={chooseEventScope}
          options={[
            {
              value: "all",
              label: "All events",
              icon: <CalendarDays aria-hidden="true" size={16} />,
              count: !loading && !errorMessage ? events.length : undefined,
              countLabel: `${events.length} events`,
            },
            {
              value: "bookmarked",
              label: "Saved",
              icon: <Bookmark aria-hidden="true" size={16} />,
              count:
                !bookmarksLoading && !bookmarksError
                  ? bookmarks.length
                  : undefined,
              countLabel: `${bookmarks.length} saved events`,
            },
          ]}
          value={eventScope}
        />

        <div className="dashboard-filters surface-card">
          <div className="dashboard-filter-toolbar">
            <label className="dashboard-search" htmlFor="event-search">
              <Search aria-hidden="true" size={22} strokeWidth={1.8} />
              <input
                autoComplete="off"
                id="event-search"
                onChange={(event) => updateFilter("search", event.target.value)}
                placeholder="Search by event, venue or city"
                type="search"
                value={filters.search}
              />
            </label>

            <Select
              label="Sort by"
              icon={<ArrowDownWideNarrow aria-hidden="true" size={16} />}
              onChange={(event) => {
                setSortBy(event.target.value as EventSort);
                setCurrentPage(1);
              }}
              options={[
                { value: "newest", label: "Recently added" },
                { value: "soonest", label: "Date: soonest" },
                { value: "price-low", label: "Price: low to high" },
                { value: "price-high", label: "Price: high to low" },
                { value: "name", label: "Name: A to Z" },
              ]}
              value={sortBy}
            />
          </div>

          <div className="dashboard-filter-options">
            <Select
              label="Location"
              icon={<MapPin aria-hidden="true" size={16} />}
              onChange={(event) => updateFilter("city", event.target.value)}
              options={cities.map((city) => ({ value: city, label: city }))}
              placeholder="All locations"
              value={filters.city}
            />

            <Select
              label="Category"
              icon={<Tag aria-hidden="true" size={16} />}
              onChange={(event) => updateFilter("category", event.target.value)}
              options={categories.map((category) => ({
                value: category,
                label: category,
              }))}
              placeholder="All categories"
              value={filters.category}
            />

            <fieldset className="dashboard-control dashboard-date-control">
              <legend className="dashboard-control__label">
                <CalendarDays aria-hidden="true" size={16} />
                Event date
              </legend>
              <div className="dashboard-date-control__fields">
                <label htmlFor="event-date-from">
                  <span>From</span>
                  <input
                    className="dashboard-control__field"
                    id="event-date-from"
                    max={filters.dateTo || undefined}
                    min={minimumFilterDate}
                    onChange={(event) =>
                      updateFilter("dateFrom", event.target.value)
                    }
                    type="date"
                    value={filters.dateFrom}
                  />
                </label>
                <label htmlFor="event-date-to">
                  <span>To</span>
                  <input
                    className="dashboard-control__field"
                    id="event-date-to"
                    min={filters.dateFrom || minimumFilterDate}
                    onChange={(event) => updateFilter("dateTo", event.target.value)}
                    type="date"
                    value={filters.dateTo}
                  />
                </label>
              </div>
            </fieldset>

            <fieldset className="dashboard-control dashboard-price-control">
              <legend className="dashboard-control__label">
                <CircleDollarSign aria-hidden="true" size={16} />
                Ticket price
                <span className="dashboard-price-control__range">
                  {formatAmount(displayedPriceRange[0])} – {formatAmount(displayedPriceRange[1])}
                </span>
              </legend>
              <RangeSlider
                aria-label="Price range"
                className="dashboard-price-slider"
                formatValue={(value) => formatAmount(value)}
                isDisabled={loading || events.length === 0}
                maxValue={maximumPrice}
                minValue={0}
                onChange={updatePriceRange}
                step={maximumPrice <= 100 ? 1 : maximumPrice <= 500 ? 5 : 10}
                showTooltip={false}
                value={displayedPriceRange}
              />
            </fieldset>

            <button
              className="dashboard-reset"
              disabled={!hasActiveFilters}
              onClick={() => {
                setFilters(initialFilters);
                setPriceRange(null);
                setEventScope("all");
                setSortBy("newest");
                setCurrentPage(1);
              }}
              type="button"
            >
              Clear all
            </button>
          </div>
        </div>

        {loading && (
          <div className="dashboard-loading" aria-busy="true">
            <AppLoader label="Loading events" size="section" />
            <div className="dashboard-skeleton-grid" aria-hidden="true">
              {Array.from({ length: 4 }, (_, index) => (
                <div className="dashboard-skeleton-card" key={index}>
                  <div className="skeleton dashboard-skeleton-poster" />
                  <div className="skeleton dashboard-skeleton-line" />
                  <div className="skeleton dashboard-skeleton-line dashboard-skeleton-line--short" />
                </div>
              ))}
            </div>
          </div>
        )}
        {!loading && waitingForBookmarks && (
          <p className="body-small" role="status">
            Loading bookmarked events…
          </p>
        )}

        {!loading && errorMessage && (
          <div className="user-status error-state">
            <h2 className="card-heading">Events unavailable</h2>
            <button
              className="secondary-button mt-base"
              onClick={() => setRetryCount((count) => count + 1)}
              type="button"
            >
              Try again
            </button>
          </div>
        )}

        {!loading &&
          !errorMessage &&
          !waitingForBookmarks &&
          !bookmarkFilterError &&
          visibleEvents.length === 0 && (
            <div className="user-status empty-state">
              <h2 className="card-heading">
                {eventScope === "bookmarked"
                  ? bookmarks.length
                    ? "No saved events match those filters"
                    : "No saved events yet"
                  : events.length
                    ? "No events match those filters"
                    : "No events on the calendar yet"}
              </h2>
              <p className="body-small mt-sm">
                {eventScope === "bookmarked"
                  ? bookmarks.length
                    ? "Try a different search or clear your filters."
                    : "Save events from the event cards to build your list."
                  : events.length
                    ? "Try another search or clear your filters."
                    : "Check back soon to find your next night out."}
              </p>
              {eventScope === "bookmarked" && bookmarks.length === 0 ? (
                <button
                  className="primary-button mt-base"
                  onClick={() => chooseEventScope("all")}
                  type="button"
                >
                  Explore all events
                </button>
              ) : events.length > 0 ? (
                <button
                  className="secondary-button mt-base"
                  onClick={() => {
                    setFilters(initialFilters);
                    setPriceRange(null);
                    setEventScope("all");
                    setSortBy("newest");
                    setCurrentPage(1);
                  }}
                  type="button"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          )}
        {!loading && !errorMessage && bookmarkFilterError && (
          <div className="user-status error-state">
            <h2 className="card-heading">Bookmarks unavailable</h2>
            <button
              className="secondary-button mt-base"
              onClick={() => void refreshBookmarks()}
              type="button"
            >
              Retry
            </button>
          </div>
        )}

        {!loading &&
          !errorMessage &&
          !waitingForBookmarks &&
          !bookmarkFilterError &&
          visibleEvents.length > 0 && (
            <div
              className="
      grid w-full
      grid-cols-2
      items-start
      gap-x-4 gap-y-7
      md:grid-cols-3
      lg:grid-cols-4
    "
            >
              {pageEvents.map((event) => (
                <EventCard event={event} key={event.id} />
              ))}
            </div>
          )}

        {!loading &&
          !errorMessage &&
          !waitingForBookmarks &&
          !bookmarkFilterError &&
          pageCount > 1 && (
            <nav
              aria-label="Event results pages"
              className="dashboard-pagination"
            >
              <button
                aria-label="Previous page"
                className="dashboard-pagination__button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                type="button"
              >
                Previous
              </button>
              {pageNumberStart > 1 && (
                <>
                  <button
                    aria-label="Page 1"
                    className="dashboard-pagination__button"
                    onClick={() => setCurrentPage(1)}
                    type="button"
                  >
                    1
                  </button>
                  {pageNumberStart > 2 && (
                    <span
                      aria-hidden="true"
                      className="dashboard-pagination__ellipsis"
                    >
                      …
                    </span>
                  )}
                </>
              )}
              {pageNumbers.map((page) => (
                <button
                  aria-current={page === currentPage ? "page" : undefined}
                  aria-label={`Page ${page}`}
                  className="dashboard-pagination__button"
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  type="button"
                >
                  {page}
                </button>
              ))}
              {pageNumbers[pageNumbers.length - 1] < pageCount && (
                <>
                  {pageNumbers[pageNumbers.length - 1] < pageCount - 1 && (
                    <span
                      aria-hidden="true"
                      className="dashboard-pagination__ellipsis"
                    >
                      …
                    </span>
                  )}
                  <button
                    aria-label={`Page ${pageCount}`}
                    className="dashboard-pagination__button"
                    onClick={() => setCurrentPage(pageCount)}
                    type="button"
                  >
                    {pageCount}
                  </button>
                </>
              )}
              <button
                aria-label="Next page"
                className="dashboard-pagination__button"
                disabled={currentPage === pageCount}
                onClick={() =>
                  setCurrentPage((page) => Math.min(pageCount, page + 1))
                }
                type="button"
              >
                Next
              </button>
              <span aria-live="polite" className="dashboard-pagination__status">
                Page {currentPage} of {pageCount}
              </span>
            </nav>
          )}
      </section>
    </div>
  );
}

export default DashboardPage;
