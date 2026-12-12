import { useState, type FormEvent } from 'react'
import type { EventRecord } from '../../services/eventService'
import type { AdminEventInput } from '../../services/adminEventService'
import Button from '../../components/ui/Button'
import TextInput from '../../components/ui/TextInput'

const MAX_EVENT_SEATS = 2_147_483_647

interface AdminEventFormProps {
  event?: EventRecord
  submitLabel: string
  submitting: boolean
  errorMessage: string
  onSubmit: (input: AdminEventInput) => Promise<void>
}

function toLocalDateTime(value?: string) {
  if (!value) {
    return ''
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return localDate.toISOString().slice(0, 16)
}

function AdminEventForm({
  event,
  submitLabel,
  submitting,
  errorMessage,
  onSubmit,
}: AdminEventFormProps) {
  const [validationMessage, setValidationMessage] = useState('')

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setValidationMessage('')

    const formData = new FormData(formEvent.currentTarget)
    const eventCode = String(formData.get('eventCode') ?? '').trim()
    const name = String(formData.get('name') ?? '').trim()
    const venue = String(formData.get('venue') ?? '').trim()
    const category = String(formData.get('category') ?? '').trim()
    const dateTimeValue = String(formData.get('dateTime') ?? '')
    const city = String(formData.get('city') ?? '').trim()
    const state = String(formData.get('state') ?? '').trim()
    const country = String(formData.get('country') ?? '').trim()
    const ticketPriceValue = String(formData.get('ticketPrice') ?? '').trim()
    const totalSeatsValue = String(formData.get('totalSeats') ?? '').trim()
    const ticketPrice = Number(ticketPriceValue)
    const totalSeats = Number(totalSeatsValue)
    const dateTime = new Date(dateTimeValue)

    if (
      !eventCode ||
      !name ||
      !venue ||
      !category ||
      !city ||
      !state ||
      !country ||
      !dateTimeValue
    ) {
      setValidationMessage('Complete all required event details.')
      return
    }

    if (
      !/^\d+(\.\d{1,2})?$/.test(ticketPriceValue) ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice <= 0 ||
      ticketPrice > 99999999.99
    ) {
      setValidationMessage(
        'Enter a ticket price greater than zero with up to two decimal places.',
      )
      return
    }

    if (
      !Number.isSafeInteger(totalSeats) ||
      totalSeats < 1 ||
      totalSeats > MAX_EVENT_SEATS
    ) {
      setValidationMessage(
        'Total seats must be a positive whole number within the supported capacity.',
      )
      return
    }

    if (Number.isNaN(dateTime.getTime())) {
      setValidationMessage('Enter a valid event date and time.')
      return
    }

    await onSubmit({
      eventCode,
      name,
      venue,
      category,
      dateTime: dateTime.toISOString(),
      city,
      state,
      country,
      ticketPrice,
      totalSeats,
    })
  }

  return (
    <form className="admin-event-form" onSubmit={handleSubmit}>
      <fieldset className="admin-event-form__fields" disabled={submitting}>
        <legend className="sr-only">Event details</legend>
        <TextInput
          autoComplete="off"
          defaultValue={event?.eventCode ?? ''}
          label="Event code"
          name="eventCode"
          required
        />
        <TextInput
          defaultValue={event?.name ?? ''}
          label="Event name"
          name="name"
          required
        />
        <TextInput
          defaultValue={event?.venue ?? ''}
          label="Venue"
          name="venue"
          required
        />
        <TextInput
          defaultValue={event?.category ?? ''}
          label="Category"
          name="category"
          required
        />
        <TextInput
          defaultValue={toLocalDateTime(event?.dateTime)}
          label="Date and time"
          name="dateTime"
          required
          type="datetime-local"
        />
        <TextInput
          defaultValue={event?.city ?? ''}
          label="City"
          name="city"
          required
        />
        <TextInput
          defaultValue={event?.state ?? ''}
          label="State or province"
          name="state"
          required
        />
        <TextInput
          defaultValue={event?.country ?? ''}
          label="Country"
          name="country"
          required
        />
        <TextInput
          defaultValue={event?.ticketPrice ?? ''}
          label="Ticket price"
          min="0.01"
          name="ticketPrice"
          required
          step="0.01"
          type="number"
        />
        <TextInput
          defaultValue={event?.totalSeats ?? ''}
          label="Total seats"
          min="1"
          max={String(MAX_EVENT_SEATS)}
          name="totalSeats"
          required
          step="1"
          type="number"
        />
      </fieldset>

      {(validationMessage || errorMessage) && (
        <p className="field-message field-message--error" role="alert">
          {validationMessage || errorMessage}
        </p>
      )}

      <Button
        loading={submitting}
        loadingLabel={submitLabel}
        type="submit"
      >
        {submitLabel}
      </Button>
    </form>
  )
}

export default AdminEventForm
