import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CircleDollarSign,
  MapPin,
  Search,
  Tag,
} from "lucide-react";
import AppLoader from "../components/common/AppLoader";
import EventCard from "../components/events/EventCard";
import { MetricCard } from "../components/ui/metric-card";
import { RangeSlider } from "../components/base/slider/slider";
import { getApiErrorMessage } from "../services/apiClient";
import {
  getAllMyBookings,
  type BookingRecord,
} from "../services/bookingService";
import { listAllEvents, type EventRecord } from "../services/eventService";
import { formatAmount, formatCount } from "../utils/formatters";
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
type OpenFilter = "location" | "date" | "price" | "category" | null;

interface BookingMetrics {
  ticketsBooked: number;
  upcomingBookings: number;
  pastBookings: number;
  cancelledBookings: number;
}

const initialFilters: DashboardFilters = {
  search: "",
  city: "",
  category: "",
  dateFrom: "",
  dateTo: "",
};

function summarizeBookings(
  bookings: BookingRecord[],
  now = Date.now(),
): BookingMetrics {
  return bookings.reduce<BookingMetrics>(
    (metrics, booking) => {
      if (booking.status === "CANCELLED") {
        metrics.cancelledBookings += 1;
      } else {
        metrics.ticketsBooked += booking.tickets;
        const eventTime = Date.parse(booking.event?.dateTime ?? "");
        if (Number.isFinite(eventTime)) {
          if (eventTime > now) {
            metrics.upcomingBookings += 1;
          } else {
            metrics.pastBookings += 1;
          }
        }
      }

      return metrics;
    },
    {
      ticketsBooked: 0,
      upcomingBookings: 0,
      pastBookings: 0,
      cancelledBookings: 0,
    },
  );
}

function getLocalDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateFilterLabel(dateFrom: string, dateTo: string) {
  if (!dateFrom && !dateTo) {
    return "DATE";
  }

  const formatter = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  });
  const formatDate = (value: string) =>
    formatter.format(new Date(`${value}T00:00:00`));

  if (dateFrom && dateTo) {
    return `${formatDate(dateFrom)} – ${formatDate(dateTo)}`;
  }
  return dateFrom
    ? `FROM ${formatDate(dateFrom)}`
    : `UNTIL ${formatDate(dateTo)}`;
}

function DashboardPage() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [filters, setFilters] = useState(initialFilters);
  const [priceRange, setPriceRange] = useState<PriceRange | null>(null);
  const [openFilter, setOpenFilter] = useState<OpenFilter>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [bookingMetrics, setBookingMetrics] = useState<BookingMetrics | null>(
    null,
  );
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [metricsError, setMetricsError] = useState("");
  const [metricsRetryCount, setMetricsRetryCount] = useState(0);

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

  useEffect(() => {
    const controller = new AbortController();
    setMetricsLoading(true);
    setMetricsError("");

    async function loadBookingMetrics() {
      try {
        const bookings = await getAllMyBookings(controller.signal);
        if (!controller.signal.aborted) {
          setBookingMetrics(summarizeBookings(bookings));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setBookingMetrics(null);
          setMetricsError(
            getApiErrorMessage(
              error,
              "Your booking activity could not be loaded. Please try again.",
            ),
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setMetricsLoading(false);
        }
      }
    }

    void loadBookingMetrics();
    return () => controller.abort();
  }, [metricsRetryCount]);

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
        (!filters.category || event.category === filters.category) &&
        (!from || eventDate >= from) &&
        (!to || eventDate <= to) &&
        (!priceRange || eventPrice >= priceRange[0]) &&
        (!priceRange || eventPrice <= priceRange[1])
      );
    });
  }, [events, filters, priceRange]);

  const pageCount = Math.max(
    1,
    Math.ceil(visibleEvents.length / EVENTS_PER_PAGE),
  );
  const pageStartIndex = (currentPage - 1) * EVENTS_PER_PAGE;
  const pageEvents = visibleEvents.slice(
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

  function toggleFilter(filter: Exclude<OpenFilter, null>) {
    setOpenFilter((current) => (current === filter ? null : filter));
  }

  const hasActiveFilters =
    Object.values(filters).some((value) => value !== "") || priceRange !== null;
  const locationLabel = filters.city.trim() || "LOCATION";
  const dateLabel = getDateFilterLabel(filters.dateFrom, filters.dateTo);
  const categoryLabel = filters.category || "CATEGORY";
  const priceLabel = priceRange
    ? `${formatAmount(displayedPriceRange[0])} – ${formatAmount(displayedPriceRange[1])}`
    : "PRICE";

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

      <section
        aria-busy={metricsLoading}
        aria-labelledby="dashboard-metrics-heading"
        className="page-container dashboard-metrics"
      >
        <div className="user-section-heading">
          <div>
            <h2 className="section-heading" id="dashboard-metrics-heading">
              Your activity
            </h2>
            <p className="body-small">
              A summary of your confirmed and cancelled bookings.
            </p>
          </div>
        </div>

        {metricsLoading ? (
          <div className="dashboard-metric-grid" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="dashboard-metric-skeleton surface-card" key={index}>
                <div className="skeleton dashboard-metric-skeleton__label" />
                <div className="skeleton dashboard-metric-skeleton__value" />
              </div>
            ))}
          </div>
        ) : (
          <div className="dashboard-metric-grid">
            <MetricCard
              className="dashboard-metric-card"
              sparklineData={[]}
              stylePreset="minimal"
              timeframe=""
              title="Tickets booked"
              value={
                bookingMetrics
                  ? formatCount(bookingMetrics.ticketsBooked)
                  : "—"
              }
            />
            <MetricCard
              className="dashboard-metric-card"
              sparklineData={[]}
              stylePreset="minimal"
              timeframe=""
              title="Upcoming bookings"
              value={
                bookingMetrics
                  ? formatCount(bookingMetrics.upcomingBookings)
                  : "—"
              }
            />
            <MetricCard
              className="dashboard-metric-card"
              sparklineData={[]}
              stylePreset="minimal"
              timeframe=""
              title="Past bookings"
              value={
                bookingMetrics ? formatCount(bookingMetrics.pastBookings) : "—"
              }
            />
            <MetricCard
              className="dashboard-metric-card"
              sparklineData={[]}
              stylePreset="minimal"
              timeframe=""
              title="Cancelled bookings"
              value={
                bookingMetrics
                  ? formatCount(bookingMetrics.cancelledBookings)
                  : "—"
              }
            />
          </div>
        )}

        {metricsError && (
          <div className="dashboard-metrics-error" role="alert">
            <p>{metricsError}</p>
            <button
              className="secondary-button"
              onClick={() => setMetricsRetryCount((count) => count + 1)}
              type="button"
            >
              Retry activity
            </button>
          </div>
        )}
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
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpenFilter(null);
            }
          }}
          onSubmit={(event) => event.preventDefault()}
        >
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

            <div className="dashboard-filter-options">
              <div className="dashboard-filter">
                <button
                  aria-label={`Location filter${filters.city ? `: ${filters.city}` : ""}`}
                  aria-controls="location-filter-panel"
                  aria-expanded={openFilter === "location"}
                  className="dashboard-filter__trigger"
                  id="location-filter-trigger"
                  onClick={() => toggleFilter("location")}
                  type="button"
                >
                  <MapPin aria-hidden="true" size={20} strokeWidth={1.8} />
                  <span>{locationLabel}</span>
                </button>
                <div
                  aria-labelledby="location-filter-trigger"
                  className="dashboard-filter__panel"
                  hidden={openFilter !== "location"}
                  id="location-filter-panel"
                >
                  <label htmlFor="event-city">Location</label>
                  <select
                    className="dashboard-filter__select"
                    id="event-city"
                    onChange={(event) => {
                      updateFilter("city", event.target.value);
                      setOpenFilter(null);
                    }}
                    value={filters.city}
                  >
                    <option value="">All locations</option>
                    {cities.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="dashboard-filter">
                <button
                  aria-label={`Date filter: ${dateLabel}`}
                  aria-controls="date-filter-panel"
                  aria-expanded={openFilter === "date"}
                  className="dashboard-filter__trigger"
                  id="date-filter-trigger"
                  onClick={() => toggleFilter("date")}
                  type="button"
                >
                  <CalendarDays
                    aria-hidden="true"
                    size={10}
                    strokeWidth={1.8}
                  />
                  <span>{dateLabel}</span>
                </button>
                <div
                  aria-labelledby="date-filter-trigger"
                  className="dashboard-filter__panel dashboard-filter__panel--date"
                  hidden={openFilter !== "date"}
                  id="date-filter-panel"
                >
                  <label>
                    <span>From</span>
                    <input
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
                  <label>
                    <span>To</span>
                    <input
                      id="event-date-to"
                      min={
                        filters.dateFrom > minimumFilterDate
                          ? filters.dateFrom
                          : minimumFilterDate
                      }
                      onChange={(event) =>
                        updateFilter("dateTo", event.target.value)
                      }
                      type="date"
                      value={filters.dateTo}
                    />
                  </label>
                </div>
              </div>

              <div className="dashboard-filter">
                <button
                  aria-label={`Price filter: ${priceLabel}`}
                  aria-controls="price-filter-panel"
                  aria-expanded={openFilter === "price"}
                  className="dashboard-filter__trigger"
                  id="price-filter-trigger"
                  onClick={() => toggleFilter("price")}
                  type="button"
                >
                  <CircleDollarSign
                    aria-hidden="true"
                    size={20}
                    strokeWidth={1.8}
                  />
                  <span>{priceLabel}</span>
                </button>
                <div
                  aria-labelledby="price-filter-trigger"
                  className="dashboard-filter__panel dashboard-filter__panel--price"
                  hidden={openFilter !== "price"}
                  id="price-filter-panel"
                >
                  <RangeSlider
                    aria-label="Price range"
                    className="dashboard-price-slider"
                    formatValue={(value) => formatAmount(value)}
                    isDisabled={loading || events.length === 0}
                    label="Price range"
                    maxValue={maximumPrice}
                    minValue={0}
                    onChange={updatePriceRange}
                    step={
                      maximumPrice <= 100 ? 1 : maximumPrice <= 500 ? 5 : 10
                    }
                    value={displayedPriceRange}
                  />
                  <div
                    className="dashboard-price-range__values"
                    aria-hidden="true"
                  >
                    <span>{formatAmount(displayedPriceRange[0])}</span>
                    <span>{formatAmount(displayedPriceRange[1])}</span>
                  </div>
                </div>
              </div>

              <div className="dashboard-filter">
                <button
                  aria-label={`Category filter${filters.category ? `: ${filters.category}` : ""}`}
                  aria-controls="category-filter-panel"
                  aria-expanded={openFilter === "category"}
                  className="dashboard-filter__trigger"
                  id="category-filter-trigger"
                  onClick={() => toggleFilter("category")}
                  type="button"
                >
                  <Tag aria-hidden="true" size={20} strokeWidth={1.8} />
                  <span>{categoryLabel}</span>
                </button>
                <div
                  aria-labelledby="category-filter-trigger"
                  className="dashboard-filter__panel"
                  hidden={openFilter !== "category"}
                  id="category-filter-panel"
                >
                  <label htmlFor="event-category">Category</label>
                  <select
                    className="dashboard-filter__select"
                    id="event-category"
                    onChange={(event) => {
                      updateFilter("category", event.target.value);
                      setOpenFilter(null);
                    }}
                    value={filters.category}
                  >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                className="secondary-button dashboard-reset"
                disabled={!hasActiveFilters}
                onClick={() => {
                  setFilters(initialFilters);
                  setPriceRange(null);
                  setOpenFilter(null);
                  setCurrentPage(1);
                }}
                type="button"
              >
                Clear filters
              </button>
            </div>
          </div>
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
                onClick={() => {
                  setFilters(initialFilters);
                  setPriceRange(null);
                  setCurrentPage(1);
                }}
                type="button"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
        {!loading && !errorMessage && visibleEvents.length > 0 && (
          <div className="dashboard-event-grid">
            {pageEvents.map((event, index) => (
              <EventCard
                event={event}
                index={pageStartIndex + index}
                key={event.id}
                variant="dashboard"
              />
            ))}
          </div>
        )}
        {!loading && !errorMessage && pageCount > 1 && (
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
