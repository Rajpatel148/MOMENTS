import { useEffect, useState, type FormEvent } from 'react'
import { ImagePlus, Trash2, Upload } from 'lucide-react'
import { getEventPhotoUrl, type EventRecord } from '../../services/eventService'
import type { AdminEventInput } from '../../services/adminEventService'
import Button from '../../components/ui/Button'
import TextInput from '../../components/ui/TextInput'

const MAX_EVENT_SEATS = 2_147_483_647

interface AdminEventFormProps {
  event?: EventRecord
  submitLabel: string
  submitting: boolean
  onSubmit: (
    input: AdminEventInput,
    photo: File | null,
    removePhoto: boolean,
  ) => Promise<void>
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
  onSubmit,
}: AdminEventFormProps) {
  const [validationMessage, setValidationMessage] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [photoPreview, setPhotoPreview] = useState('')
  const existingPhotoUrl = event ? getEventPhotoUrl(event) : undefined

  useEffect(() => {
    if (!photo) {
      setPhotoPreview(removePhoto ? '' : existingPhotoUrl ?? '')
      return
    }

    const previewUrl = URL.createObjectURL(photo)
    setPhotoPreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [existingPhotoUrl, photo, removePhoto])

  function handlePhotoChange(file?: File) {
    setPhotoError('')
    if (!file) {
      return
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhoto(null)
      setRemovePhoto(false)
      setPhotoError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      setPhoto(null)
      setRemovePhoto(false)
      setPhotoError('Image must be 4 MB or smaller.')
      return
    }

    setPhoto(file)
    setRemovePhoto(false)
    setValidationMessage('')
  }

  async function handleSubmit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    setValidationMessage('')

    if (photoError) {
      return
    }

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
    }, photo, removePhoto)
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

      <section className="admin-photo-field" aria-labelledby="event-photo-heading">
        <div className="admin-photo-field__heading">
          <div>
            <h2 id="event-photo-heading">Event photo</h2>
            <p>Upload a photo for the event cards and details page.</p>
          </div>
          <span className="admin-photo-field__optional">Optional</span>
        </div>

        <div className="admin-photo-field__body">
          {photoPreview ? (
            <img
              alt={photo ? `Preview of ${photo.name}` : `Current photo for ${event?.name ?? 'event'}`}
              className="admin-photo-field__preview"
              src={photoPreview}
            />
          ) : (
            <div className="admin-photo-field__placeholder" aria-hidden="true">
              <ImagePlus size={30} />
              <span>No photo selected</span>
            </div>
          )}

          <div className="admin-photo-field__actions">
            <label className="admin-photo-field__choose">
              <Upload aria-hidden="true" size={16} />
              <span>{photoPreview ? 'Choose another photo' : 'Choose photo'}</span>
              <input
                accept="image/jpeg,image/png,image/webp"
                disabled={submitting}
                onChange={(inputEvent) => handlePhotoChange(inputEvent.currentTarget.files?.[0])}
                type="file"
              />
            </label>
            {(photo || existingPhotoUrl) && (
              <button
                className="admin-photo-field__remove"
                disabled={submitting}
                onClick={() => {
                  setPhotoError('')
                  if (photo) {
                    setPhoto(null)
                    setRemovePhoto(false)
                  } else if (removePhoto) {
                    setRemovePhoto(false)
                  } else {
                    setRemovePhoto(true)
                  }
                }}
                type="button"
              >
                <Trash2 aria-hidden="true" size={15} />
                <span>
                  {photo
                    ? 'Discard selection'
                    : removePhoto
                      ? 'Keep current photo'
                      : 'Remove current photo'}
                </span>
              </button>
            )}
            <p className="admin-photo-field__help">JPEG, PNG, or WebP · up to 4 MB</p>
          </div>
        </div>

        {photoError && (
          <p className="field-message field-message--error" role="alert">
            {photoError}
          </p>
        )}
      </section>

      {validationMessage && (
        <p className="field-message field-message--error" role="alert">
          {validationMessage}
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
