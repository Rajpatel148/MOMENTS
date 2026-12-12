import { useEffect, useMemo, useState } from "react";
import AppLoader from "../components/common/AppLoader";
import EventCard from "../components/events/EventCard";
import { getApiErrorMessage } from "../services/apiClient";
import { listAllEvents, type EventRecord } from "../services/eventService";
import "./userPages.css";

interface DashboardFilters {
  search: string;
  city: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

const initialFilters: DashboardFilters = {
  search: "",
  city: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
};

function DashboardPage() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [filters, setFilters] = useState(initialFilters);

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
          setErrorMessage(
            getApiErrorMessage(
              error,
              "Events could not be loaded. Please try again.",
            ),
          );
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

  const cities = useMemo(
    () => [...new Set(events.map((event) => event.city))].sort(),
    [events],
  );
  const categories = useMemo(
    () => [...new Set(events.map((event) => event.category))].sort(),
    [events],
  );

  const visibleEvents = useMemo(() => {
    const search = filters.search.trim().toLocaleLowerCase();
    const minimumPrice =
      filters.minPrice === "" ? undefined : Number(filters.minPrice);
    const maximumPrice =
      filters.maxPrice === "" ? undefined : Number(filters.maxPrice);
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

      return (
        searchMatches &&
        (!filters.city || event.city === filters.city) &&
        (!filters.category || event.category === filters.category) &&
        (!from || eventDate >= from) &&
        (!to || eventDate <= to) &&
        (minimumPrice === undefined || eventPrice >= minimumPrice) &&
        (maximumPrice === undefined || eventPrice <= maximumPrice)
      );
    });
  }, [events, filters]);

  function updateFilter<Key extends keyof DashboardFilters>(
    key: Key,
    value: DashboardFilters[Key],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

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
          {!loading && !errorMessage && (
            <p className="body-small" aria-live="polite">
              {visibleEvents.length}{" "}
              {visibleEvents.length === 1 ? "event" : "events"}
            </p>
          )}
        </div>

        <form
          className="dashboard-filters surface-card"
          onSubmit={(event) => event.preventDefault()}
        >
          <label
            className="field-group dashboard-search"
            htmlFor="event-search"
          >
            <span className="label">Search</span>
            <input
              autoComplete="off"
              className="input-field"
              id="event-search"
              onChange={(event) => updateFilter("search", event.target.value)}
              placeholder="Search by event, venue or city"
              type="search"
              value={filters.search}
            />
          </label>

          <label className="field-group" htmlFor="event-city">
            <span className="label">Location</span>
            <select
              className="input-field"
              id="event-city"
              onChange={(event) => updateFilter("city", event.target.value)}
              value={filters.city}
            >
              <option value="">All locations</option>
              {cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </label>

          <label className="field-group" htmlFor="event-category">
            <span className="label">Category</span>
            <select
              className="input-field"
              id="event-category"
              onChange={(event) => updateFilter("category", event.target.value)}
              value={filters.category}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="field-group" htmlFor="event-date-from">
            <span className="label">From</span>
            <input
              className="input-field"
              id="event-date-from"
              onChange={(event) => updateFilter("dateFrom", event.target.value)}
              type="date"
              value={filters.dateFrom}
            />
          </label>

          <label className="field-group" htmlFor="event-date-to">
            <span className="label">To</span>
            <input
              className="input-field"
              id="event-date-to"
              onChange={(event) => updateFilter("dateTo", event.target.value)}
              type="date"
              value={filters.dateTo}
            />
          </label>

          <label className="field-group" htmlFor="event-min-price">
            <span className="label">Min price</span>
            <input
              className="input-field"
              id="event-min-price"
              min="0"
              onChange={(event) => updateFilter("minPrice", event.target.value)}
              step="0.01"
              type="number"
              value={filters.minPrice}
            />
          </label>

          <label className="field-group" htmlFor="event-max-price">
            <span className="label">Max price</span>
            <input
              className="input-field"
              id="event-max-price"
              min="0"
              onChange={(event) => updateFilter("maxPrice", event.target.value)}
              step="0.01"
              type="number"
              value={filters.maxPrice}
            />
          </label>

          <button
            className="secondary-button dashboard-reset"
            disabled={!Object.values(filters).some((value) => value !== "")}
            onClick={() => setFilters(initialFilters)}
            type="button"
          >
            Clear filters
          </button>
        </form>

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

        {!loading && errorMessage && (
          <div className="user-status error-state" role="alert">
            <p>{errorMessage}</p>
            <button
              className="secondary-button mt-base"
              onClick={() => setRetryCount((count) => count + 1)}
              type="button"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !errorMessage && visibleEvents.length === 0 && (
          <div className="user-status empty-state">
            <h2 className="card-heading">
              {events.length
                ? "No events match those filters"
                : "No events on the calendar yet"}
            </h2>
            <p className="body-small mt-sm">
              {events.length
                ? "Try another search or clear your filters."
                : "Check back soon to find your next night out."}
            </p>
            {events.length > 0 && (
              <button
                className="secondary-button mt-base"
                onClick={() => setFilters(initialFilters)}
                type="button"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {!loading && !errorMessage && visibleEvents.length > 0 && (
          <div className="event-grid dashboard-event-grid">
            {visibleEvents.map((event, index) => (
              <EventCard event={event} index={index} key={event.id} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
