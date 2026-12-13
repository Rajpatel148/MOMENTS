import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import toast from 'react-hot-toast'
import {
  ArrowDownWideNarrow,
  CalendarDays,
  CircleDollarSign,
  MapPin,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import AppLoader from '../../components/common/AppLoader'
import { RangeSlider } from '../../components/base/slider/slider'
import Button from '../../components/ui/Button'
import { MetricCard } from '../../components/ui/metric-card'
import { Select } from '../../components/ui/Select'
import TextInput from '../../components/ui/TextInput'
import {
  addEventSeats,
  deleteAdminEvent,
} from '../../services/adminEventService'
import { getApiErrorMessage } from '../../services/apiClient'
import {
  listAllEvents,
  searchEvents,
  type EventRecord,
} from '../../services/eventService'
import {
  formatAmount,
  formatCount,
  formatDateTime,
} from '../../utils/formatters'
import { useAdminApiError } from './useAdminApiError'
import './adminPages.css'

const EVENTS_PER_PAGE = 20
const MAX_EVENT_SEATS = 2_147_483_647
const initialFilters = {
  search: '',
  city: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  status: '',
}

type EventStatus = 'Past' | 'Sold out' | 'Upcoming'
type DialogType = 'delete' | 'seats'
type EventSort = 'newest' | 'soonest' | 'price-low' | 'price-high' | 'name'
type EventFilters = typeof initialFilters
type PriceRange = [number, number]

function getEventStatus(event: EventRecord, now = Date.now()): EventStatus {
  if (new Date(event.dateTime).getTime() <= now) {
    return 'Past'
  }

  if (event.availableSeats === 0) {
    return 'Sold out'
  }

  return 'Upcoming'
}

function statusClass(status: EventStatus) {
  if (status === 'Past') {
    return 'badge admin-status--past'
  }

  return `badge badge--${status === 'Sold out' ? 'sold-out' : 'upcoming'}`
}

function readNotice(state: unknown) {
  if (typeof state !== 'object' || state === null) {
    return null
  }

  const notice = (state as Record<string, unknown>).adminNotice
  return typeof notice === 'string' ? notice : null
}

function EventActions({
  event,
  onDelete,
  onAddSeats,
}: {
  event: EventRecord
  onDelete: (event: EventRecord) => void
  onAddSeats: (event: EventRecord) => void
}) {
  return (
    <div className="admin-event-actions">
      <Link
        aria-label={`View and edit ${event.name}`}
        className="admin-action admin-action--edit"
        to={`/admin/events/${encodeURIComponent(event.id)}/edit`}
      >
        <Pencil aria-hidden="true" size={15} />
        <span>Edit</span>
      </Link>
      <Button
        className="admin-action admin-action--seats"
        onClick={() => onAddSeats(event)}
        variant="secondary"
      >
        <Plus aria-hidden="true" size={16} />
        <span>Add seats</span>
      </Button>
      <Button
        aria-label={`Delete ${event.name}`}
        className="admin-action admin-action--delete"
        onClick={() => onDelete(event)}
        variant="danger"
      >
        <Trash2 aria-hidden="true" size={15} />
        <span>Delete</span>
      </Button>
    </div>
  )
}

function AdminDialog({
  title,
  onCancel,
  children,
}: {
  title: string
  onCancel: () => void
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = `admin-dialog-${title.toLowerCase().replace(/\s+/g, '-')}`

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) {
      return
    }

    dialog.showModal()
    return () => {
      if (dialog.open) {
        dialog.close()
      }
    }
  }, [])

  return (
    <dialog
      aria-labelledby={titleId}
      className="admin-dialog"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      ref={dialogRef}
    >
      <div className="admin-dialog__content">
        <h2 className="section-heading" id={titleId}>
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  )
}

function AdminDashboardPage() {
  const location = useLocation()
  const notice = readNotice(location.state)
  const handleAdminApiError = useAdminApiError()
  const [events, setEvents] = useState<EventRecord[]>([])
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<EventFilters>(initialFilters)
  const [priceRange, setPriceRange] = useState<PriceRange | null>(null)
  const [sortBy, setSortBy] = useState<EventSort>('newest')
  const [retryCount, setRetryCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [upcomingEventsCount, setUpcomingEventsCount] = useState<number | null>(
    null,
  )
  const [upcomingEventsLoading, setUpcomingEventsLoading] = useState(true)
  const [upcomingEventsError, setUpcomingEventsError] = useState('')
  const [dialogType, setDialogType] = useState<DialogType | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null)
  const [seatCount, setSeatCount] = useState('')
  const [actionError, setActionError] = useState('')
  const [pendingAction, setPendingAction] = useState<DialogType | null>(null)
  const mutationInProgress = useRef(false)

  useEffect(() => {
    if (notice) {
      toast.success(notice, { id: `admin-notice-${location.key}` })
    }
  }, [location.key, notice])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError('')

    async function loadEvents() {
      try {
        const result = await listAllEvents(controller.signal)
        if (!controller.signal.aborted) {
          setEvents(result)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setEvents([])
          if (!handleAdminApiError(error)) {
            const message = getApiErrorMessage(
              error,
              'Events could not be loaded. Please try again.',
            )
            setLoadError(message)
            toast.error(message)
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadEvents()
    return () => controller.abort()
  }, [handleAdminApiError, retryCount])

  useEffect(() => {
    const controller = new AbortController()
    setUpcomingEventsLoading(true)
    setUpcomingEventsError('')

    async function loadUpcomingEvents() {
      try {
        const result = await searchEvents(
          {
            dateFrom: new Date().toISOString(),
            page: 1,
            limit: 1,
          },
          controller.signal,
        )
        if (!controller.signal.aborted) {
          setUpcomingEventsCount(result.pagination.total)
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setUpcomingEventsCount(null)
          if (!handleAdminApiError(error)) {
            const message = getApiErrorMessage(
              error,
              'Upcoming events could not be counted. Please try again.',
            )
            setUpcomingEventsError(message)
            toast.error(message)
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setUpcomingEventsLoading(false)
        }
      }
    }

    void loadUpcomingEvents()
    return () => controller.abort()
  }, [handleAdminApiError, retryCount])

  function openDialog(type: DialogType, event: EventRecord) {
    setSelectedEvent(event)
    setDialogType(type)
    setActionError('')
    setSeatCount('')
  }

  function closeDialog() {
    if (mutationInProgress.current) {
      return
    }

    setDialogType(null)
    setSelectedEvent(null)
    setActionError('')
    setSeatCount('')
  }

  async function handleDelete() {
    if (!selectedEvent || mutationInProgress.current) {
      return
    }

    mutationInProgress.current = true
    setPendingAction('delete')
    setActionError('')

    try {
      await deleteAdminEvent(selectedEvent.id)
      toast.success(`${selectedEvent.name} was deleted.`)
      setDialogType(null)
      setSelectedEvent(null)
      setRetryCount((count) => count + 1)
    } catch (error) {
      if (!handleAdminApiError(error)) {
        setActionError(
          getApiErrorMessage(
            error,
            'The event could not be deleted. Existing bookings may prevent deletion.',
          ),
        )
      }
    } finally {
      mutationInProgress.current = false
      setPendingAction(null)
    }
  }

  async function handleAddSeats(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()

    if (!selectedEvent || mutationInProgress.current) {
      return
    }

    const formData = new FormData(formEvent.currentTarget)
    const seatsValue = String(formData.get('seats') ?? '').trim()
    const seats = Number(seatsValue)
    const maximumAddableSeats = MAX_EVENT_SEATS - selectedEvent.totalSeats
    if (!Number.isSafeInteger(seats) || seats < 1) {
      setActionError('Enter a positive whole number of seats.')
      return
    }

    if (seats > maximumAddableSeats) {
      setActionError(
        `No more than ${maximumAddableSeats} seats can be added to this event.`,
      )
      return
    }

    mutationInProgress.current = true
    setPendingAction('seats')
    setActionError('')

    try {
      await addEventSeats(selectedEvent.id, seats)
      toast.success(`${seats} seats were added to ${selectedEvent.name}.`)
      setDialogType(null)
      setSelectedEvent(null)
      setSeatCount('')
      setRetryCount((count) => count + 1)
    } catch (error) {
      if (!handleAdminApiError(error)) {
        toast.error(
          getApiErrorMessage(error, 'Seats could not be added. Please try again.'),
        )
      }
    } finally {
      mutationInProgress.current = false
      setPendingAction(null)
    }
  }

  const cities = useMemo(
    () => [...new Set(events.map((event) => event.city))].sort(),
    [events],
  )
  const categories = useMemo(
    () => [...new Set(events.map((event) => event.category))].sort(),
    [events],
  )
  const maximumPrice = useMemo(() => {
    const highestPrice = events.reduce(
      (highest, event) => Math.max(highest, Number(event.ticketPrice) || 0),
      0,
    )
    return Math.max(100, Math.ceil(highestPrice / 50) * 50)
  }, [events])
  const displayedPriceRange = priceRange ?? [0, maximumPrice]
  const filteredEvents = useMemo(() => {
    const search = filters.search.trim().toLocaleLowerCase()
    const location = filters.city.trim().toLocaleLowerCase()
    const from = filters.dateFrom
      ? new Date(`${filters.dateFrom}T00:00:00`).getTime()
      : undefined
    const to = filters.dateTo
      ? new Date(`${filters.dateTo}T23:59:59.999`).getTime()
      : undefined

    return events.filter((event) => {
      const eventDate = new Date(event.dateTime).getTime()
      const eventPrice = Number(event.ticketPrice)
      const searchMatches =
        !search ||
        [
          event.name,
          event.eventCode,
          event.venue,
          event.city,
          event.state,
          event.country,
          event.category,
        ].some((value) => value.toLocaleLowerCase().includes(search))
      const locationMatches =
        !location ||
        [event.city, event.venue, event.state, event.country].some((value) =>
          value.toLocaleLowerCase().includes(location),
        )
      const status = getEventStatus(event)

      return (
        searchMatches &&
        locationMatches &&
        (!filters.category || event.category === filters.category) &&
        (!filters.status || status === filters.status) &&
        (from === undefined || eventDate >= from) &&
        (to === undefined || eventDate <= to) &&
        (!priceRange || eventPrice >= priceRange[0]) &&
        (!priceRange || eventPrice <= priceRange[1])
      )
    })
  }, [events, filters, priceRange])
  const sortedEvents = useMemo(() => {
    const sorted = [...filteredEvents]
    const collator = new Intl.Collator(undefined, {
      sensitivity: 'base',
      numeric: true,
    })

    sorted.sort((left, right) => {
      switch (sortBy) {
        case 'soonest':
          return new Date(left.dateTime).getTime() - new Date(right.dateTime).getTime()
        case 'price-low':
          return Number(left.ticketPrice) - Number(right.ticketPrice)
        case 'price-high':
          return Number(right.ticketPrice) - Number(left.ticketPrice)
        case 'name':
          return collator.compare(left.name, right.name)
        case 'newest':
        default:
          return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
      }
    })
    return sorted
  }, [filteredEvents, sortBy])
  const totalPages = Math.max(1, Math.ceil(sortedEvents.length / EVENTS_PER_PAGE))
  const pageEvents = sortedEvents.slice((page - 1) * EVENTS_PER_PAGE, page * EVENTS_PER_PAGE)
  const hasActiveFilters =
    Object.values(filters).some(Boolean) || priceRange !== null || sortBy !== 'newest'

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, totalPages))
  }, [totalPages])

  function updateFilter<Key extends keyof EventFilters>(key: Key, value: EventFilters[Key]) {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }

  function updatePriceRange(range: number[]) {
    const minimum = range[0] ?? 0
    const maximum = range[1] ?? maximumPrice
    setPriceRange(minimum === 0 && maximum >= maximumPrice ? null : [minimum, maximum])
    setPage(1)
  }

  return (
    <section className="page-container section-spacing admin-page">
            <div
        aria-busy={loading || upcomingEventsLoading}
        className="admin-metric-grid"
      >
        {loading ? (
          Array.from({ length: 2 }, (_, index) => (
            <div
              aria-hidden="true"
              className="admin-metric-skeleton surface-card"
              key={index}
            >
              <div className="skeleton admin-metric-skeleton__label" />
              <div className="skeleton admin-metric-skeleton__value" />
            </div>
          ))
        ) : (
          <MetricCard
            className="admin-metric-card"
            sparklineData={[]}
            stylePreset="minimal"
            timeframe=""
            title="Events in catalogue"
            value={loadError ? '—' : formatCount(events.length)}
          />
        )}
        {!loading && (
          <MetricCard
            className="admin-metric-card"
            sparklineData={[]}
            stylePreset="minimal"
            timeframe=""
            title="Upcoming events"
            value={
              upcomingEventsLoading || upcomingEventsError
                ? '—'
                : upcomingEventsCount === null
                  ? '—'
                  : formatCount(upcomingEventsCount)
            }
          />
        )}
      </div>

      <section className="admin-inventory" aria-labelledby="inventory-heading">
        <header className="admin-inventory__heading">
          <div>
            <h2 className="section-heading" id="inventory-heading">Event inventory</h2>
           
          </div>
          {!loading && !loadError && (
            <span className="admin-inventory__count" aria-live="polite">
              {filteredEvents.length} of {events.length} events
            </span>
          )}
        </header>

        <div className="admin-event-filters">
          <label className="admin-event-search" htmlFor="admin-event-search">
            <Search aria-hidden="true" size={19} />
            <input
              autoComplete="off"
              id="admin-event-search"
              onChange={(event) => updateFilter('search', event.target.value)}
              placeholder="Search event, code, venue, city or category"
              type="search"
              value={filters.search}
            />
          </label>

          <Select
            label="Sort by"
            icon={<ArrowDownWideNarrow aria-hidden="true" size={16} />}
            onChange={(event) => {
              setSortBy(event.target.value as EventSort)
              setPage(1)
            }}
            options={[
              { value: 'newest', label: 'Recently added' },
              { value: 'soonest', label: 'Event date: soonest' },
              { value: 'price-low', label: 'Price: low to high' },
              { value: 'price-high', label: 'Price: high to low' },
              { value: 'name', label: 'Name: A to Z' },
            ]}
            value={sortBy}
          />

          <div className="admin-event-filters__grid">
            <Select
              label="Location"
              icon={<MapPin aria-hidden="true" size={16} />}
              onChange={(event) => updateFilter('city', event.target.value)}
              options={cities.map((city) => ({ value: city, label: city }))}
              placeholder="All locations"
              value={filters.city}
            />
            <Select
              label="Category"
              icon={<Tag aria-hidden="true" size={16} />}
              onChange={(event) => updateFilter('category', event.target.value)}
              options={categories.map((category) => ({ value: category, label: category }))}
              placeholder="All categories"
              value={filters.category}
            />
            <Select
              label="Status"
              onChange={(event) => updateFilter('status', event.target.value)}
              options={[
                { value: 'Upcoming', label: 'Upcoming' },
                { value: 'Past', label: 'Past' },
                { value: 'Sold out', label: 'Sold out' },
              ]}
              placeholder="All statuses"
              value={filters.status}
            />

            <fieldset className="dashboard-control admin-date-control">
              <legend className="dashboard-control__label">
                <CalendarDays aria-hidden="true" size={16} />
                Event date
              </legend>
              <div className="admin-date-control__fields">
                <label htmlFor="admin-date-from">
                  <span>From</span>
                  <input
                    className="dashboard-control__field"
                    id="admin-date-from"
                    max={filters.dateTo || undefined}
                    onChange={(event) => updateFilter('dateFrom', event.target.value)}
                    type="date"
                    value={filters.dateFrom}
                  />
                </label>
                <label htmlFor="admin-date-to">
                  <span>To</span>
                  <input
                    className="dashboard-control__field"
                    id="admin-date-to"
                    min={filters.dateFrom || undefined}
                    onChange={(event) => updateFilter('dateTo', event.target.value)}
                    type="date"
                    value={filters.dateTo}
                  />
                </label>
              </div>
            </fieldset>

            <fieldset className="dashboard-control admin-price-control">
              <legend className="dashboard-control__label">
                <CircleDollarSign aria-hidden="true" size={16} />
                Ticket price
                <span className="admin-price-control__range">
                  {formatAmount(displayedPriceRange[0])} – {formatAmount(displayedPriceRange[1])}
                </span>
              </legend>
              <RangeSlider
                aria-label="Ticket price range"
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

            <Button
              className="admin-filter-reset"
              disabled={!hasActiveFilters}
              onClick={() => {
                setFilters(initialFilters)
                setPriceRange(null)
                setSortBy('newest')
                setPage(1)
              }}
              variant="secondary"
            >
              Clear filters
            </Button>
          </div>
        </div>
      </section>

      {upcomingEventsError && (
        <div className="admin-feedback admin-feedback--error">
          <Button
            onClick={() => setRetryCount((count) => count + 1)}
            variant="secondary"
          >
            Retry metrics
          </Button>
        </div>
      )}

      {loading && (
        <div className="admin-load-state" aria-busy="true">
          <AppLoader label="Loading events" size="section" />
          <div className="admin-event-skeleton-grid" aria-hidden="true">
            {Array.from({ length: 4 }, (_, index) => (
              <article
                className="admin-event-skeleton surface-card"
                key={index}
              >
                <div className="skeleton admin-event-skeleton__title" />
                <div className="skeleton admin-event-skeleton__line" />
                <div className="skeleton admin-event-skeleton__line admin-event-skeleton__line--short" />
              </article>
            ))}
          </div>
        </div>
      )}

      {!loading && loadError && (
        <div className="admin-feedback admin-feedback--error">
          <Button
            onClick={() => setRetryCount((count) => count + 1)}
            variant="secondary"
          >
            Try again
          </Button>
        </div>
      )}

      {!loading && !loadError && filteredEvents.length === 0 && (
        <div className="admin-empty-state surface-card">
          <h2 className="section-heading">
            {events.length ? 'No events match these filters' : 'No events yet'}
          </h2>
          <p className="body-small">
            {events.length
              ? 'Try a different search, adjust your filters, or clear them to see the full catalogue.'
              : 'Create the first event to start building the catalogue.'}
          </p>
          {events.length ? (
            <Button
              onClick={() => {
                setFilters(initialFilters)
                setPriceRange(null)
                setSortBy('newest')
                setPage(1)
              }}
              variant="secondary"
            >
              Clear filters
            </Button>
          ) : (
            <Link className="primary-button" to="/admin/events/new">
              Add event
            </Link>
          )}
        </div>
      )}

      {!loading && !loadError && filteredEvents.length > 0 && (
        <>
          <div className="admin-event-table-wrap">
            <table className="admin-event-table">
              <caption className="sr-only">Event inventory</caption>
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Event code</th>
                  <th scope="col">Date</th>
                  <th scope="col">Ticket price</th>
                  <th scope="col">Seats</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pageEvents.map((event) => {
                  const status = getEventStatus(event)
                  return (
                    <tr key={event.id}>
                      <td>
                        <strong>{event.name}</strong>
                        <span className="admin-table__secondary">
                          {event.venue}, {event.city}
                        </span>
                      </td>
                      <td className="admin-event-code">{event.eventCode}</td>
                      <td>
                        <time dateTime={event.dateTime}>
                          {formatDateTime(event.dateTime)}
                        </time>
                      </td>
                      <td>{formatAmount(event.ticketPrice)}</td>
                      <td>
                        {event.availableSeats} / {event.totalSeats}
                        <span className="admin-table__secondary">
                          available / total
                        </span>
                      </td>
                      <td>
                        <span className={statusClass(status)}>{status}</span>
                      </td>
                      <td>
                        <EventActions
                          event={event}
                          onAddSeats={(selected) =>
                            openDialog('seats', selected)
                          }
                          onDelete={(selected) =>
                            openDialog('delete', selected)
                          }
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="admin-event-cards">
            {pageEvents.map((event) => {
              const status = getEventStatus(event)
              return (
                <article className="admin-event-card surface-card" key={event.id}>
                  <header className="admin-event-card__heading">
                    <div>
                      <p className="admin-event-code">{event.eventCode}</p>
                      <h2 className="card-heading">{event.name}</h2>
                      <p className="body-small">
                        {event.venue}, {event.city}
                      </p>
                    </div>
                    <span className={statusClass(status)}>{status}</span>
                  </header>
                  <dl className="admin-event-card__facts">
                    <div>
                      <dt>Date</dt>
                      <dd>
                        <time dateTime={event.dateTime}>
                          {formatDateTime(event.dateTime)}
                        </time>
                      </dd>
                    </div>
                    <div>
                      <dt>Ticket price</dt>
                      <dd>{formatAmount(event.ticketPrice)}</dd>
                    </div>
                    <div>
                      <dt>Total seats</dt>
                      <dd>{event.totalSeats}</dd>
                    </div>
                    <div>
                      <dt>Available seats</dt>
                      <dd>{event.availableSeats}</dd>
                    </div>
                  </dl>
                  <EventActions
                    event={event}
                    onAddSeats={(selected) => openDialog('seats', selected)}
                    onDelete={(selected) => openDialog('delete', selected)}
                  />
                </article>
              )
            })}
          </div>
        </>
      )}

      {!loading && !loadError && totalPages > 1 && (
        <nav className="admin-pagination" aria-label="Event pages">
          <Button
            disabled={page <= 1}
            onClick={() => setPage((currentPage) => currentPage - 1)}
            variant="secondary"
          >
            Previous
          </Button>
          <span className="body-small" aria-live="polite">
            Page {page} of {totalPages}
          </span>
          <Button
            disabled={page >= totalPages}
            onClick={() => setPage((currentPage) => currentPage + 1)}
            variant="secondary"
          >
            Next
          </Button>
        </nav>
      )}

      {dialogType && selectedEvent && (
        <AdminDialog
          onCancel={closeDialog}
          title={dialogType === 'delete' ? 'Delete event' : 'Add seats'}
        >
          <div className="admin-dialog__event">
            <strong>{selectedEvent.name}</strong>
            <span className="body-small">
              {selectedEvent.eventCode} · {selectedEvent.venue},{' '}
              {selectedEvent.city}
            </span>
          </div>

          {dialogType === 'delete' ? (
            <>
              <p className="body-small">
                Delete this event from the catalogue? Events with existing
                bookings cannot be deleted.
              </p>
              {actionError && (
                <p className="field-message field-message--error" role="alert">
                  {actionError}
                </p>
              )}
              <div className="admin-dialog__actions">
                <Button
                  disabled={pendingAction !== null}
                  onClick={closeDialog}
                  variant="secondary"
                >
                  Keep event
                </Button>
                <Button
                  loading={pendingAction === 'delete'}
                  loadingLabel="Deleting event"
                  onClick={() => void handleDelete()}
                  variant="danger"
                >
                  Delete event
                </Button>
              </div>
            </>
          ) : (
            <form className="admin-seats-form" onSubmit={handleAddSeats}>
              <p className="body-small">
                Add seats to the event capacity. This increases both total and
                currently available seats.
              </p>
              <TextInput
                autoFocus
                disabled={MAX_EVENT_SEATS - selectedEvent.totalSeats < 1}
                helperText={
                  MAX_EVENT_SEATS - selectedEvent.totalSeats > 0
                    ? `Up to ${MAX_EVENT_SEATS - selectedEvent.totalSeats} seats can be added.`
                    : 'This event has reached the maximum supported capacity.'
                }
                label="Seats to add"
                min="1"
                max={String(
                  Math.max(0, MAX_EVENT_SEATS - selectedEvent.totalSeats),
                )}
                name="seats"
                onChange={(event) => {
                  setSeatCount(event.target.value)
                  setActionError('')
                }}
                required
                step="1"
                type="number"
                value={seatCount}
              />
              {actionError && (
                <p className="field-message field-message--error" role="alert">
                  {actionError}
                </p>
              )}
              <div className="admin-dialog__actions">
                <Button
                  disabled={
                    pendingAction !== null ||
                    MAX_EVENT_SEATS - selectedEvent.totalSeats < 1
                  }
                  onClick={closeDialog}
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button
                  loading={pendingAction === 'seats'}
                  loadingLabel="Adding seats"
                  type="submit"
                >
                  Add seats
                </Button>
              </div>
            </form>
          )}
        </AdminDialog>
      )}
    </section>
  )
}

export default AdminDashboardPage
