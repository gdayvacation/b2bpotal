'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { normalizeAgentCompany, type AgentCompanyProfile } from '@/lib/agent-company'
import { addDaysISO, bookingCodeStem, formatThb, nextBookingCode, todayISO, uniqueAgentSlug } from '@/lib/format'
import { guestQrRepeatFetchOpen, msUntilGuestQrRepeatFetchCutoff } from '@/lib/guest-qr-sync'
import { autoAssignBoats } from '@/lib/boat-assign'
import {
  CHECK_IN_ATTENDANCE_STORAGE_KEY,
  getCheckInAttendance,
  loadCheckInAttendanceMap,
  saveCheckInAttendanceMap,
  withCheckInAttendance,
} from '@/lib/check-in-attendance'
import { PARTNER_SIGNED_IN_EVENT } from '@/lib/agent-access'
import { GUEST_SIGNED_IN_EVENT } from '@/lib/check-in-access'
import {
  CHECK_IN_RETRY_ERROR,
  CHECK_IN_SESSION_ERROR,
  checkInSaveFailure,
} from '@/lib/check-in-submit'
import {
  CHECK_IN_PAYMENT_STORAGE_KEY,
  getCheckInPayment,
  loadCheckInPaymentMap,
  saveCheckInPaymentMap,
  withCheckInPayment,
  type CheckInPaymentStatus,
  type DayCheckInPaymentMap,
} from '@/lib/check-in-payment'
import {
  CHECK_IN_TICKET_STORAGE_KEY,
  adoptLegacyPaymentsAsTickets,
  getCheckInTicket,
  loadCheckInTicketMap,
  saveCheckInTicketMap,
  withCheckInTicket,
  type CheckInTicketStatus,
  type DayCheckInTicketMap,
} from '@/lib/check-in-ticket'
import {
  CHECK_IN_SERVICE_STORAGE_KEY,
  getCheckInServices,
  loadCheckInServiceMap,
  saveCheckInServiceMap,
  withCheckInServices,
  type CheckInServiceKind,
  type CheckInServiceLine,
  type DayCheckInServiceMap,
} from '@/lib/check-in-services'
import {
  CHECK_IN_SEQUENCE_STORAGE_KEY,
  buildGuestSequenceMap,
  getCheckInSequenceStarts,
  loadCheckInSequenceMap,
  saveCheckInSequenceMap,
  withCheckInSequenceBookingStart,
  withCheckInSequenceProgramStart,
  PROGRAM_SEQUENCE_BOOKING_KEY,
  type DayCheckInSequenceMap,
  type GuestSequenceBlock,
} from '@/lib/check-in-sequence'
import {
  CHECK_IN_GUEST_EDIT_STORAGE_KEY,
  getCheckInGuestEditIds,
  isCheckInGuestEditOpen,
  loadCheckInGuestEditMap,
  saveCheckInGuestEditMap,
  withCheckInGuestEdit,
  type DayCheckInGuestEditMap,
} from '@/lib/check-in-guest-edit'
import {
  CHECK_IN_NOTE_STORAGE_KEY,
  getCheckInNote,
  loadCheckInNoteMap,
  saveCheckInNoteMap,
  withCheckInNote,
  type DayCheckInNoteMap,
} from '@/lib/check-in-notes'
import {
  CHECK_IN_GROUP_GUIDE_STORAGE_KEY,
  getCheckInGroupGuide,
  loadCheckInGroupGuideMap,
  parseGroupGuideNames,
  saveCheckInGroupGuideMap,
  withCheckInGroupGuide,
  type DayCheckInGroupGuideMap,
} from '@/lib/check-in-group-guide'
import {
  CHECK_IN_ENROLLMENT_STORAGE_KEY,
  enrolledSeatCount,
  getCheckInEnrollments,
  guideEnrollmentCount,
  loadCheckInEnrollmentMap,
  newEnrollmentId,
  saveCheckInEnrollmentMap,
  trimCheckInEnrollmentsToSeats,
  withoutCheckInEnrollment,
  withCheckInEnrollment,
  withUpdatedCheckInEnrollment,
  type CheckInEnrollment,
  type CheckInScope,
  type DayCheckInEnrollmentMap,
} from '@/lib/check-in-enrollment'
import {
  CHECK_IN_BOOKED_PAX_STORAGE_KEY,
  hydrateBookedPaxMap,
  loadBookedPaxMap,
  dropBookedPaxSnapshot,
  moveBookedPaxSnapshot,
  originalBookedPax,
  type BookedPaxMap,
  type BookedPaxSnapshot,
} from '@/lib/check-in-booked-pax'
import {
  CHECK_IN_ARRIVED_PAX_STORAGE_KEY,
  hydrateArrivedPaxMap,
  loadArrivedPaxMap,
  moveArrivedPaxSnapshot,
} from '@/lib/check-in-arrived-pax'
import {
  fetchCheckInArrivedPax,
  pushCheckInArrivedPax,
} from '@/lib/supabase/arrived-pax-db'
import { moveDayBookingEntry } from '@/lib/day-booking-map'
import {
  JOB_ORDER_ACTION_STORAGE_KEY,
  getJobOrderAction,
  loadJobOrderActionMap,
  moveJobOrderAction,
  persistJobOrderAction,
  saveJobOrderActionMap,
  withJobOrderAction,
  type DayJobOrderActionMap,
  type JobOrderAction,
} from '@/lib/job-order-action'
import {
  ARRANGEMENT_GROUP_STORAGE_KEY,
  fetchArrangementGroupMap,
  getArrangementGroup,
  loadArrangementGroupMap,
  mergeArrangementGroups,
  moveArrangementGroup,
  saveArrangementGroupMap,
  withArrangementGroup,
  writeArrangementGroupChanges,
  type ArrangementGroupChange,
  type ArrangementGroupKind,
  type DayArrangementGroupMap,
} from '@/lib/arrangement-groups'
import {
  OWN_ARRIVAL_STORAGE_KEY,
  PICKUP_NS_STORAGE_KEY,
  clampPax,
  dropPickupMarinaLedgers,
  getPaxFromMap,
  subtractPax,
  loadOwnArrivalMap,
  loadPickupNoShowMap,
  moveOwnArrival,
  movePickupNoShow,
  paxEqual,
  paxTotal,
  recordOwnArrival as recordOwnArrivalLocal,
  recordPickupNoShow as recordPickupNoShowLocal,
  replaceOwnArrival as replaceOwnArrivalLocal,
  replacePickupNoShow as replacePickupNoShowLocal,
  repairPickupMarinaLedgers as repairPickupMarinaLedgersLocal,
  saveOwnArrivalMap,
  savePickupNoShowMap,
} from '@/lib/pickup-marina-sync'
import {
  fetchCheckInBookedPax,
  pushCheckInBookedPax,
} from '@/lib/supabase/booked-pax-db'
import {
  dayOpsMapsHaveData,
  fetchDayOpsMaps,
  pushDayOpsMaps,
} from '@/lib/supabase/day-ops-db'
import { matchNationality } from '@/lib/nationalities'
import {
  adoptVanBookingsOntoSharedBoat,
  canFitBookingOnBoat,
} from '@/lib/boat-load'
import { autoAssignVans, bookingPaxOnVan, listFleetVanNumbers, nextSortOrderForVan, normalizeAssignments, reorderVanAssignments } from '@/lib/vehicle-assign'
import {
  bookingClosedMessage,
  cancelClosedMessage,
  dateChangeFeeAmount,
  DEFAULT_BOOKING_CUTOFFS,
  earliestBookableTravelDate,
  formatThbAmount,
  isBookingOpenForDate,
  isCancelOpenForDate,
  isLateAmendmentForDate,
  isLateFeeTimeForDate,
  normalizeBeforeDays,
  normalizeCutoffTime,
  normalizeDateChangeFee,
  type BookingCutoffSettings,
} from '@/lib/booking-cutoffs'
import {
  deleteAgent,
  deleteBookingClosures,
  deleteCheckInAttendanceRow,
  deleteCheckInEnrollment,
  deleteCheckInGroupGuideRow,
  deleteCheckInNoteRow,
  deleteCheckInPaymentRow,
  deleteCheckInTicketRow,
  deleteHotel,
  deleteZone,
  fetchBookingEvents,
  fetchBookingByCode,
  allocateBookingCodeOnServer,
  fetchBookingCodesByStem,
  isMissingBookingCodeAllocator,
  fetchBookingsChangedSince,
  fetchBookingsWithCursor,
  fetchBookingsInDateRange,
  fetchCheckInMaps,
  fetchCheckInSnapshotRpc,
  fetchAvailabilitySettings,
  fetchDaySeatState,
  fetchSeatUsage,
  bookingWriteError,
  isMissingSeatUsage,
  mergeSeatUsage,
  fetchGuestBoatForCode,
  fetchDayBoatPlans,
  fetchDayVehiclePlans,
  boardPlanWindow,
  livePlanWindow,
  operationalBookingsFromDate,
  partnerBookingsFromDate,
  insertBooking,
  moveCheckInBookingDate,
  insertBookingEvent,
  loadGuestPortalSnapshot,
  loadPartnerPortalSnapshot,
  loadPortalSnapshot,
  persistQuietly,
  pushCheckInMaps,
  recordCheckInEnrollmentsAtomic,
  replaceCheckInEnrollmentsForBooking,
  addGuestCheckInServiceRow,
  updateGuestCheckInServiceRow,
  removeGuestCheckInServiceRow,
  replaceCheckInServicesForBooking,
  saveDayBoatPlan,
  saveDayVehiclePlan,
  subscribeBookings,
  subscribeCheckInChanges,
  subscribeGuestAddonChanges,
  subscribeDayPlanChanges,
  subscribeGuestBoatChanges,
  subscribeSettingsChanges,
  type CheckInMapsSnapshot,
  updateBookingDate,
  updateBookingDetails,
  updateBookingPickup,
  updateBookingRebook,
  updateBookingStatus,
  updateBookingsAgentName,
  saveAgentCompany,
  upsertAgent,
  upsertAvailability,
  upsertAvailabilityRows,
  upsertBookingClosures,
  upsertBookingCutoffs,
  upsertCheckInAttendanceRow,
  upsertCheckInEnrollments,
  upsertCheckInNoteRow,
  upsertCheckInGroupGuideRow,
  upsertCheckInPaymentRow,
  upsertCheckInSequenceStart,
  upsertCheckInTicketRow,
  upsertCheckInGuestEdit,
  deleteCheckInSequenceStart,
  deleteCheckInGuestEdit,
  deleteDriver as deleteDriverRow,
  upsertDriver as upsertDriverRow,
  upsertHotel,
  upsertZone,
} from '@/lib/supabase/portal-db'
import { removeNationalParkFeeFromInvoices } from '@/lib/supabase/invoice-db'
import { getSupabaseBrowserClient, hasSupabaseConfig } from '@/lib/supabase/client'
import {
  clearDriverRemoval,
  DEFAULT_DRIVERS,
  driverNameKey,
  findDriver,
  loadLocalDrivers,
  loadRemovedDriverKeys,
  mergeDriverRoster,
  rememberDriverRemoval,
  saveLocalDrivers,
  type DriverRosterEntry,
} from '@/lib/driver-roster'
import type {
  Agent,
  AgentStatus,
  Availability,
  BoatGuide,
  BoatNumber,
  Booking,
  BookingActionOptions,
  BookingActor,
  BookingClosure,
  BookingEvent,
  BookingEventType,
  CheckInAttendance,
  DayBoatPlan,
  DayCheckInAttendanceMap,
  DayVehiclePlan,
  FleetVan,
  Hotel,
  PickupZone,
  PickupZoneName,
  Program,
  VanMeta,
  VanSplit,
} from '@/lib/types'
import { HOTEL_CATALOG } from '@/lib/hotel-catalog'
import { packOwnBoatLabel } from '@/lib/boat-theme'
import {
  DEFAULT_BOAT_CAPACITY,
  DEFAULT_BOAT_LABEL_START,
  replaceLegacyBoatCapacity,
  DEFAULT_JB_CAPACITY,
  DEFAULT_PP_CAPACITY,
  MAX_DAY_BOATS,
  NO_TRANSFER_TIME,
  PRIVATE_TRANSFER_ZONE,
  bookingClosureKey,
  chargeablePax,
  clampVanCapacity,
  dayBoatPlanKey,
  dayVehiclePlanKey,
  defaultBoatCapacities,
  defaultBoatGuides,
  defaultBoatNames,
  emptyBoatGuide,
  defaultBoatKinds,
  defaultBoatLabels,
  emptyDayBoatPlan,
  emptyDayVehiclePlan,
  hydrateDayBoatPlan,
  emptyPrivateTransferFields,
  formatPrivateTransferZone,
  privateTransferAreaName,
  emptyVanMeta,
  hiddenVanMeta,
  dummyVanMeta,
  DUMMY_VAN_LABEL,
  DUMMY_VAN_NUMBER,
  NO_TRANSFER_VAN_NUMBER,
  NO_TRANSFER_VAN_LABEL,
  bookingOnPartnerBoat,
  bookingPaxOnBoat,
  bookingTransferKind,
  canonicalVanOutsourceCompany,
  compactBoatAssignment,
  rescaleBoatAssignmentToPax,
  rescaleVanAssignmentToPax,
  isDummyVan,
  isNoTransferVan,
  isVirtualVan,
  moveBoatPax,
  noTransferVanMeta,
  normalizeBoatAssignment,
  primaryBoatNumber,
  vanTransferKind,
  isActiveBooking,
  isCorePickupZone,
  isNoTransfer,
  isPrivateTransfer,
  isPrivateTransferZone,
  isPartnerBoat,
  isSpecialTransfer,
  isSpecialTransferKind,
  packVanPlate,
  unpackVanPlate,
  boatNumbersForPlan,
  normalizeBoatCapacities,
  PARTNER_BOAT_CAPACITY,
  normalizeChargeAmount,
  privateTransferPriceFor,
  bookedPaxOf,
  totalPassengers,
  isPrivateTransferVehicle,
} from '@/lib/types'

function prebuyNoShowMoveFee(
  booking: Pick<Booking, 'adults' | 'children'>,
  perPerson: number,
) {
  return chargeablePax(booking) * Math.max(0, perPerson)
}

function mergeBookingsByCode(base: Booking[], incoming: Booking[]): Booking[] {
  const map = new Map<string, Booking>()
  for (const booking of base) map.set(booking.code, booking)
  for (const booking of incoming) map.set(booking.code, booking)
  return [...map.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || a.code.localeCompare(b.code),
  )
}

function bookingRangeCovered(
  loaded: { from: string; to: string }[],
  from: string,
  to: string,
) {
  return loaded.some((range) => range.from <= from && range.to >= to)
}

type PortalContextValue = {
  hydrated: boolean
  /** Guest QR waits for this before deciding check-in is still open. */
  checkInReady: boolean
  sessionRole: string
  /** Turn on only on guest check-in success — avoids polling for the whole QR flow. */
  setGuestBoatWatch: (watch: GuestBoatWatch | null) => void
  loadError: string | null
  agents: Agent[]
  bookings: Booking[]
  /**
   * Lazily load bookings for a date range outside the default 30-day ops window.
   * Safe to call repeatedly — skips ranges already loaded.
   */
  ensureBookingsForRange: (fromDate: string, toDate?: string) => Promise<void>
  /**
   * Load a single booking by code (any date) and merge it into `bookings`.
   * Guest QR pages use this so they never depend on the bulk snapshot timing.
   */
  ensureBookingByCode: (code: string) => Promise<Booking | null>
  zones: PickupZone[]
  hotels: Hotel[]
  availability: Availability[]
  dayBoatPlans: Record<string, DayBoatPlan>
  dayVehiclePlans: Record<string, DayVehiclePlan>
  fleetVans: FleetVan[]
  drivers: DriverRosterEntry[]
  upsertDriver: (entry: DriverRosterEntry) => void
  removeDriver: (name: string) => void
  bookingCutoffs: BookingCutoffSettings
  updateBookingCutoffs: (patch: Partial<BookingCutoffSettings>) => void
  bookingClosures: BookingClosure[]
  isProgramClosed: (date: string, program: Program) => boolean
  getBookingClosure: (date: string, program: Program) => BookingClosure | null
  closeBookingForDates: (dates: string[], programs: Program[], reason?: string) => void
  openBookingForDates: (dates: string[], programs: Program[]) => void
  isBookingOpen: (travelDate: string) => boolean
  /** Soonest travel date open for agent booking (Bangkok; usually tomorrow after midnight). */
  earliestBookableDate: () => string
  isCancelOpen: (travelDate: string) => boolean
  /** Extra charges apply after the late-fee time while modify is still open. */
  isLateAmendment: (travelDate: string) => boolean
  isLateFeeTime: (travelDate: string) => boolean
  addBooking: (
    booking: Omit<
      Booking,
      | 'code'
      | 'status'
      | 'pickupTime'
      | 'transferExtraCharge'
      | 'privateTransferVehicle'
      | 'privateTransferPrice'
      | 'privateDriverName'
      | 'privateDriverPhone'
      | 'lateChangeFee'
    > & {
      pickupTime?: string
      transferExtraCharge?: string
      /** Agent private-transfer request. Price is taken from the vehicle list. */
      privateTransferVehicle?: Booking['privateTransferVehicle']
    },
    options?: BookingActionOptions,
  ) => Promise<{ ok: true; booking: Booking } | { ok: false; error: string }>
  cancelBooking: (
    code: string,
    options?: BookingActionOptions,
  ) => { ok: true } | { ok: false; error: string }
  changeBookingDate: (
    code: string,
    newDate: string,
    options?: BookingActionOptions,
  ) => Promise<{ ok: true } | { ok: false; error: string }>
  rebookBooking: (
    code: string,
    newDate: string,
    options?: BookingActionOptions,
  ) => Promise<{ ok: true } | { ok: false; error: string }>
  updateBookingDetails: (
    code: string,
    patch: {
      leadGuest?: string
      adults?: number
      children?: number
      infants?: number
      tourLeaders?: number
      pickupZone?: Booking['pickupZone']
      pickupHotel?: string
      roomNumber?: string
      note?: string
      cashOnTour?: string
      agentRef?: string
      parkFee?: Booking['parkFee']
      canoe?: Booking['canoe']
      transferExtraCharge?: string
      pickupTime?: string
      privateTransferVehicle?: Booking['privateTransferVehicle']
      privateTransferPrice?: string
      privateDriverName?: string
      privateDriverPhone?: string
    },
    options?: BookingActionOptions,
  ) => Promise<{ ok: true; booking: Booking } | { ok: false; error: string }>
  setBookingPickupTime: (
    code: string,
    pickupTime: string,
    options?: BookingActionOptions,
  ) => { ok: true } | { ok: false; error: string }
  getBookingHistory: (code: string) => BookingEvent[]
  loadBookingHistory: (code: string) => Promise<BookingEvent[]>
  updateZoneTime: (name: PickupZoneName, time: string) => void
  addZone: (name: string, time: string) => string | null
  removeZone: (name: PickupZoneName) => void
  addHotel: (
    name: string,
    zoneName: PickupZoneName | null,
    extraChargeTransfer?: string,
  ) => string | null
  updateHotel: (
    id: string,
    name: string,
    zoneName: PickupZoneName | null,
    extraChargeTransfer?: string,
  ) => string | null
  removeHotel: (id: string) => void
  /** Upsert canonical partner hotel list (Patong/Kata/Karon / unassigned). */
  importHotelCatalog: () => { added: number; updated: number }
  setAgentStatus: (slug: string, status: AgentStatus) => void
  addAgent: (name: string) => string | null
  updateAgent: (slug: string, name: string) => string | null
  saveAgentCompanyProfile: (slug: string, profile: AgentCompanyProfile) => Promise<string | null>
  removeAgent: (slug: string) => Promise<string | null>
  setCapacity: (date: string, program: 'PP' | 'James Bond', capacity: number) => void
  setCapacityForDates: (
    dates: string[],
    capacities: { ppCapacity?: number; jamesBondCapacity?: number },
  ) => void
  nudgeCapacityForDates: (dates: string[], program: 'PP' | 'James Bond', delta: number) => void
  getZoneTime: (name: PickupZoneName) => string
  getCapacity: (date: string) => { ppCapacity: number; jamesBondCapacity: number }
  bookedPaxFor: (date: string, program: 'PP' | 'James Bond') => number
  getDayBoatPlan: (date: string, program: Program) => DayBoatPlan
  getCheckInAttendance: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => CheckInAttendance | null
  setCheckInAttendance: (
    date: string,
    program: Program,
    bookingCode: string,
    status: CheckInAttendance | null,
  ) => void
  getCheckInPayment: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => CheckInPaymentStatus | null
  setCheckInPayment: (
    date: string,
    program: Program,
    bookingCode: string,
    status: CheckInPaymentStatus | null,
  ) => void
  getCheckInTicket: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => CheckInTicketStatus | null
  setCheckInTicket: (
    date: string,
    program: Program,
    bookingCode: string,
    status: CheckInTicketStatus | null,
  ) => void
  getCheckInServices: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => CheckInServiceLine[]
  setCheckInServices: (
    date: string,
    program: Program,
    bookingCode: string,
    services: CheckInServiceLine[],
  ) => void
  addGuestCheckInService: (
    date: string,
    program: Program,
    bookingCode: string,
    kind: CheckInServiceKind,
    people: number,
    band?: 'adult' | 'child',
  ) => Promise<{ ok: true } | { ok: false; error: string }>
  updateGuestCheckInService: (
    date: string,
    program: Program,
    bookingCode: string,
    serviceId: string,
    people: number,
  ) => Promise<{ ok: true } | { ok: false; error: string }>
  removeGuestCheckInService: (
    date: string,
    program: Program,
    bookingCode: string,
    serviceId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>
  getGuestSequences: (date: string, program: Program) => Record<string, GuestSequenceBlock>
  getGuestSequence: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => GuestSequenceBlock | null
  setCheckInSequenceProgramStart: (date: string, program: Program, start: number | null) => void
  setCheckInSequenceBookingStart: (
    date: string,
    program: Program,
    bookingCode: string,
    start: number | null,
  ) => void
  getCheckInEnrollments: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => CheckInEnrollment[]
  updateCheckInEnrollment: (input: {
    date: string
    program: Program
    bookingCode: string
    enrollment: CheckInEnrollment
  }) => { ok: true } | { ok: false; error: string }
  getCheckInGuestEditIds: (date: string, program: Program, bookingCode: string) => string[]
  isCheckInGuestEditOpen: (
    date: string,
    program: Program,
    bookingCode: string,
    enrollmentId: string,
  ) => boolean
  setCheckInGuestEditOpen: (
    date: string,
    program: Program,
    bookingCode: string,
    enrollmentId: string,
    open: boolean,
  ) => void
  getCheckInNote: (date: string, program: Program, bookingCode: string) => string
  setCheckInNote: (date: string, program: Program, bookingCode: string, note: string) => void
  getCheckInGroupGuide: (date: string, program: Program, bookingCode: string) => string
  setCheckInGroupGuide: (
    date: string,
    program: Program,
    bookingCode: string,
    guideName: string,
  ) => void
  getPickupNoShow: (date: string, program: Program, bookingCode: string) => BookedPaxSnapshot
  recordPickupNoShow: (
    date: string,
    program: Program,
    bookingCode: string,
    ns: BookedPaxSnapshot,
  ) => BookedPaxSnapshot
  replacePickupNoShow: (
    date: string,
    program: Program,
    bookingCode: string,
    ns: BookedPaxSnapshot,
  ) => BookedPaxSnapshot
  getOwnArrival: (date: string, program: Program, bookingCode: string) => BookedPaxSnapshot
  recordOwnArrival: (
    date: string,
    program: Program,
    bookingCode: string,
    arrived: BookedPaxSnapshot,
  ) => BookedPaxSnapshot
  replaceOwnArrival: (
    date: string,
    program: Program,
    bookingCode: string,
    arrived: BookedPaxSnapshot,
  ) => BookedPaxSnapshot
  repairPickupMarinaLedgers: (
    date: string,
    program: Program,
    bookingCode: string,
    original: BookedPaxSnapshot,
    current: BookedPaxSnapshot,
  ) => { ns: BookedPaxSnapshot; taxi: BookedPaxSnapshot; derivedNs: BookedPaxSnapshot }
  getJobOrderAction: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => JobOrderAction | null
  setJobOrderAction: (
    date: string,
    program: Program,
    bookingCode: string,
    status: JobOrderAction | null,
  ) => void
  getArrangementGroup: (
    date: string,
    program: Program,
    bookingCode: string,
  ) => ArrangementGroupKind | null
  setArrangementGroups: (changes: ArrangementGroupChange[]) => void
  removeCheckInEnrollment: (
    date: string,
    program: Program,
    bookingCode: string,
    enrollmentId: string,
  ) => void
  /** Drop checked-in seats that no longer fit after pax was reduced. */
  trimCheckInEnrollments: (
    date: string,
    program: Program,
    bookingCode: string,
    maxSeats: number,
  ) => void
  recordGuestCheckIn: (input: {
    date: string
    program: Program
    bookingCode: string
    scope: CheckInScope
    firstName: string
    lastName: string
    nationality: string
    birthday: string
    passportNumber: string
  }) => Promise<{ ok: true; enrollment: CheckInEnrollment } | { ok: false; error: string }>
  recordGuestCheckIns: (input: {
    date: string
    program: Program
    bookingCode: string
    scope: CheckInScope
    guests: Array<{
      firstName: string
      lastName: string
      nationality: string
      birthday: string
      passportNumber: string
    }>
  }) => Promise<{ ok: true; count: number } | { ok: false; error: string }>
  assignBookingToBoat: (
    date: string,
    program: Program,
    bookingCode: string,
    boat: BoatNumber | null,
    options?: { persist?: boolean },
  ) => void
  setBoatCapacity: (
    date: string,
    program: Program,
    boat: BoatNumber,
    capacity: number,
    options?: { persist?: boolean },
  ) => void
  /** Rename a boat for this day (empty resets to "Boat N"). */
  setBoatName: (
    date: string,
    program: Program,
    boat: BoatNumber,
    name: string,
    options?: { persist?: boolean },
  ) => void
  /** Free number text for a partner / dummy boat. */
  setBoatLabel: (
    date: string,
    program: Program,
    boat: BoatNumber,
    label: string,
    options?: { persist?: boolean },
  ) => void
  /** Set guide / assistant contacts for a boat on this day. */
  setBoatGuide: (
    date: string,
    program: Program,
    boat: BoatNumber,
    guide: Partial<BoatGuide>,
    options?: { persist?: boolean },
  ) => void
  /** Append a boat for this day (default capacity 50, or a custom rental size/no/name/color). */
  addDayBoat: (
    date: string,
    program: Program,
    capacity?: number,
    options?: {
      persist?: boolean
      name?: string
      /** Required own-boat number shown on van assign chips. */
      boatNo?: string
      /** Own-boat color key packed with boatNo in labels (orange, green, …). */
      color?: string
    },
  ) => void
  /** Open an uncolored dummy boat for overflow sent to another company. */
  addPartnerBoat: (date: string, program: Program, options?: { persist?: boolean }) => void
  /** Remove a boat; guests on it become unassigned; higher boat numbers shift down. */
  removeDayBoat: (
    date: string,
    program: Program,
    boat: BoatNumber,
    options?: { persist?: boolean },
  ) => void
  /** Set every boat from today onward to the default capacity (keeps boat count). */
  resetDayBoatCapacities: (
    date: string,
    program: Program,
    options?: { persist?: boolean },
  ) => void
  /** Restore the default fleet: 3 boats × 50 pax (clears assignments beyond boat 3). */
  resetDayBoatFleet: (date: string, program: Program, options?: { persist?: boolean }) => void
  autoAssignDayBoats: (date: string, program: Program, options?: { persist?: boolean }) => void
  clearDayBoatAssignments: (
    date: string,
    program: Program,
    options?: { persist?: boolean },
  ) => void
  /**
   * Persist the current in-memory boat plan (assignments + fleet + guides) for a day.
   * Use after draft edits on the Arrange boats board.
   */
  commitDayBoatPlan: (
    date: string,
    program: Program,
  ) => Promise<{ ok: true; warning?: string } | { ok: false; error: string }>
  /** Assign every booking currently on this van to one boat (whole van group). */
  assignVanToBoat: (
    date: string,
    program: Program,
    van: number,
    boat: BoatNumber | null,
    options?: { persist?: boolean },
  ) => void
  assignVanToPartnerBoat: (date: string, program: Program, van: number) => void
  addPartnerVan: (date: string, program: Program, company: string, bookingCodes?: string[]) => number | null
  getDayVehiclePlan: (date: string, program: Program) => DayVehiclePlan
  assignBookingToVan: (
    date: string,
    program: Program,
    bookingCode: string,
    van: number | null,
  ) => void
  assignBookingsToVan: (
    date: string,
    program: Program,
    bookingCodes: string[],
    van: number | null,
  ) => void
  setBookingVanSplits: (
    date: string,
    program: Program,
    bookingCode: string,
    legs: VanSplit[],
  ) => void
  setBookingBoatSplits: (
    date: string,
    program: Program,
    bookingCode: string,
    legs: Array<{ boat: BoatNumber; pax: number }>,
  ) => void
  reorderVanBookings: (
    date: string,
    program: Program,
    van: number,
    orderedCodes: string[],
  ) => void
  setVanMeta: (
    date: string,
    program: Program,
    van: number,
    meta: Omit<Partial<VanMeta>, 'capacity' | 'specialKind'> & {
      capacity?: number | null
      specialKind?: VanMeta['specialKind'] | null
    },
  ) => void
  getFleetVan: (van: number) => FleetVan | null
  resolveVanMeta: (van: number, dayMeta?: VanMeta | null) => VanMeta & { fromFleet: boolean; incomplete: boolean }
  autoAssignDayVans: (date: string, program: Program) => void
  clearDayVanAssignments: (date: string, program: Program) => void
  removeDayVan: (date: string, program: Program, van: number) => void
}

const PortalContext = createContext<PortalContextValue | null>(null)
const StaffDataLiveContext = createContext(true)

/** Partner booking tabs poll this often while someone is using the page.
 *  Pro plan: restored from 10 min → 5 min. Partners use Realtime for live updates;
 *  this poll is a safety net for dropped WebSocket connections. */
const PARTNER_POLL_MS = 5 * 60_000
/** After this long with no tap or keypress, partner tabs stop every Supabase poll. */
const PARTNER_IDLE_MS = 15 * 60_000
/** After this long with no interaction, staff check-in sync pauses (revives on any touch). */
const STAFF_IDLE_MS = 20 * 60_000
/**
 * During Bangkok rush hour (07:30–11:00) staff tabs never go idle — the board must stay
 * live even if no one is touching the screen. Outside rush the normal idle-pause applies.
 */
const RUSH_HOUR_START_MIN = 7 * 60 + 30 // 07:30 Bangkok
const RUSH_HOUR_END_MIN = 11 * 60 // 11:00 Bangkok

/** True if the current Bangkok time (UTC+7) is within the morning check-in rush window. */
function isBangkokRushHour(): boolean {
  const nowUtcMin = new Date().getUTCHours() * 60 + new Date().getUTCMinutes()
  const bangkokMin = (nowUtcMin + 7 * 60) % (24 * 60)
  return bangkokMin >= RUSH_HOUR_START_MIN && bangkokMin < RUSH_HOUR_END_MIN
}
/**
 * Staff safety nets only. Live updates still come from Realtime.
 * These intervals exist so a dropped websocket still catches up.
 *
 * Pro plan: restored to faster intervals — large connection pool (200) and
 * Realtime quota (5 M msg/month, currently 6%) have ample headroom.
 *   bookings:  5 min  → 3 min  (incremental cursor poll)
 *   day plans: 5 min  → 3 min  (boat + van boards)
 *   settings:  15 min → 5 min  (availability/cutoffs)
 *   check-in:  adaptive (2 min rush / 15 min off-peak) — unchanged
 */
const STAFF_BOOKINGS_POLL_MS = 3 * 60_000
/** Agents cannot see other agencies' bookings, so refresh the shared seat total this often. */
const PARTNER_SEAT_POLL_MS = 30_000
/** Full booking reload. Incremental polls cover edits; this only catches deletes and drift. */
const STAFF_BOOKINGS_FULL_REFRESH_MS = 45 * 60_000
const STAFF_DAY_PLAN_POLL_MS = 3 * 60_000
const STAFF_SETTINGS_POLL_MS = 5 * 60_000
const STAFF_CHECK_IN_POLL_MS = 15 * 60_000
/** Delay before re-fetching after a Realtime event (booking / day-plan / settings). */
const REALTIME_REFRESH_MS = 500
/**
 * PERF sprint-1a: check-in Realtime debounce increased from 4 s → 30 s.
 * During morning rush 200 guests scan within ~2 hours, firing ~200 Realtime events.
 * A 30-second coalesce window means each staff tab runs at most ~1 sync per 30 s
 * instead of ~1 per 4 s, cutting Realtime-triggered sync queries by ~87 %.
 * Staff see check-ins appear within 30 s — acceptable for the admin board.
 */
// Oct 17: reduced to 3s so admin sees check-in within ~3-5s instead of 10-15s.
// Sprint 9b (1 RPC) + Pro Micro pool make this safe under 200-guest rush-hour load.
// Failure backoff: 6s → 12s → 24s → cap 120s. Jitter reduced to 2s (was 5s).
// Guest confirmations still use the separate low-latency 1.5s guest path.
const CHECK_IN_REALTIME_DEBOUNCE_MS = 3_000
/**
 * Guest success screen fallback only (realtime is the fast path).
 * Pro plan: restored from 180 s → 60 s. Supabase Pro pool (200 connections)
 * and Realtime quota easily handle 150-200 guests polling once/minute.
 * Realtime still pushes boat updates instantly; this poll only catches
 * dropped WebSocket connections.
 */
const GUEST_BOAT_POLL_MS = 60_000

export type GuestBoatWatch = {
  bookingCode: string
  tourDate: string
}

function mergeDatedRecords<T extends { date: string }>(
  current: Record<string, T>,
  incoming: Record<string, T>,
  from: string,
  to: string,
): Record<string, T> {
  const next: Record<string, T> = {}
  for (const [key, value] of Object.entries(current)) {
    if (value.date < from || value.date > to) next[key] = value
  }
  for (const [key, value] of Object.entries(incoming)) next[key] = value
  return next
}

function mergeDateKeyed<T>(
  current: Record<string, T>,
  incoming: Record<string, T>,
  from: string,
  to: string,
): Record<string, T> {
  const next: Record<string, T> = {}
  for (const [key, value] of Object.entries(current)) {
    const day = key.slice(0, 10)
    if (day < from || day > to) next[key] = value
  }
  for (const [key, value] of Object.entries(incoming)) next[key] = value
  return next
}

function mergeRowsInWindow<T extends { date: string }>(
  current: T[],
  incoming: T[],
  from: string,
  to: string,
): T[] {
  return [...current.filter((row) => row.date < from || row.date > to), ...incoming].sort((a, b) =>
    a.date.localeCompare(b.date),
  )
}

const PartnerDataLiveContext = createContext(true)

function checkInMapsHaveData(maps: CheckInMapsSnapshot) {
  return (
    Object.keys(maps.enrollments).length > 0 ||
    Object.keys(maps.attendance).length > 0 ||
    Object.keys(maps.payments).length > 0 ||
    Object.keys(maps.tickets).length > 0 ||
    Object.keys(maps.services).length > 0 ||
    Object.keys(maps.sequences).length > 0 ||
    Object.keys(maps.guestEdits).length > 0 ||
    Object.keys(maps.notes).length > 0 ||
    Object.keys(maps.groupGuides).length > 0
  )
}

function applyCheckInMapsToStorage(maps: CheckInMapsSnapshot) {
  saveCheckInEnrollmentMap(maps.enrollments)
  saveCheckInAttendanceMap(maps.attendance)
  saveCheckInPaymentMap(maps.payments)
  saveCheckInTicketMap(maps.tickets)
  saveCheckInServiceMap(maps.services)
  saveCheckInSequenceMap(maps.sequences)
  saveCheckInGuestEditMap(maps.guestEdits)
  saveCheckInNoteMap(maps.notes)
  saveCheckInGroupGuideMap(maps.groupGuides)
}

export function PortalProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false)
  /** Auth role from the session that hydrated this tab. Empty until that read finishes. */
  const [sessionRole, setSessionRole] = useState('')
  const [guestBoatWatch, setGuestBoatWatch] = useState<GuestBoatWatch | null>(null)
  const setGuestBoatWatchStable = useCallback((watch: GuestBoatWatch | null) => {
    setGuestBoatWatch(watch)
  }, [])
  /** True after this tab's guest check-in rows have been read once. Staff stay ready. */
  const [checkInReady, setCheckInReady] = useState(false)
  /** False only for a partner tab that has sat unused for PARTNER_IDLE_MS. */
  const [partnerLive, setPartnerLive] = useState(true)
  /** False when a staff tab has had no touch/key/pointer for STAFF_IDLE_MS. */
  const [staffLive, setStaffLive] = useState(true)
  /** Ref mirror of staffLive — lets schedulePartialSync read it without causing re-runs. */
  const staffLiveRef = useRef(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [agents, setAgents] = useState<Agent[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [zones, setZones] = useState<PickupZone[]>([])
  const [hotels, setHotels] = useState<Hotel[]>([])
  const [availability, setAvailability] = useState<Availability[]>([])
  /** Booked seats per day and program, counted across every agency. */
  const [seatUsage, setSeatUsage] = useState<Record<string, number>>({})
  const [dayBoatPlans, setDayBoatPlans] = useState<Record<string, DayBoatPlan>>({})
  const [dayVehiclePlans, setDayVehiclePlans] = useState<Record<string, DayVehiclePlan>>({})
  const [checkInAttendance, setCheckInAttendanceMap] =
    useState<DayCheckInAttendanceMap>({})
  const [checkInEnrollment, setCheckInEnrollmentMap] =
    useState<DayCheckInEnrollmentMap>({})
  const [checkInPayment, setCheckInPaymentMap] = useState<DayCheckInPaymentMap>({})
  const [checkInTicket, setCheckInTicketMap] = useState<DayCheckInTicketMap>({})
  const [checkInServices, setCheckInServiceMap] = useState<DayCheckInServiceMap>({})
  const [checkInSequence, setCheckInSequenceMap] = useState<DayCheckInSequenceMap>({})
  const [checkInGuestEdit, setCheckInGuestEditMap] = useState<DayCheckInGuestEditMap>({})
  const [checkInNotes, setCheckInNoteMap] = useState<DayCheckInNoteMap>({})
  const [checkInGroupGuides, setCheckInGroupGuideMap] = useState<DayCheckInGroupGuideMap>({})
  const [pickupNoShowMap, setPickupNoShowMap] = useState<BookedPaxMap>({})
  const [ownArrivalMap, setOwnArrivalMap] = useState<BookedPaxMap>({})
  const [jobOrderActionMap, setJobOrderActionMap] = useState<DayJobOrderActionMap>({})
  const [arrangementGroupMap, setArrangementGroupMap] = useState<DayArrangementGroupMap>({})
  const [fleetVans, setFleetVans] = useState<FleetVan[]>([])
  const [drivers, setDrivers] = useState<DriverRosterEntry[]>(() => {
    const saved = mergeDriverRoster(loadLocalDrivers())
    if (saved.length || loadRemovedDriverKeys().length) return saved
    return DEFAULT_DRIVERS.map((driver) => ({ ...driver }))
  })
  const [bookingCutoffs, setBookingCutoffs] = useState<BookingCutoffSettings>(DEFAULT_BOOKING_CUTOFFS)
  const [bookingClosures, setBookingClosures] = useState<BookingClosure[]>([])
  const [bookingEventsByCode, setBookingEventsByCode] = useState<Record<string, BookingEvent[]>>({})
  const portalLoadGenRef = useRef(0)
  const sessionRoleRef = useRef(sessionRole)
  sessionRoleRef.current = sessionRole
  const outsideWindowTimerRef = useRef<number | null>(null)
  const outsideWindowDatesRef = useRef<string[]>([])
  const outsideWindowCoveredRef = useRef<{ from: string; to: string }[]>([])
  const checkInCloudEnabledRef = useRef(false)
  const checkInWritePendingRef = useRef(0)
  /** Bumped on every local check-in write so in-flight polls cannot overwrite fresher state. */
  const checkInSyncEpochRef = useRef(0)
  const checkInSyncInFlightRef = useRef(false)
  const bookingWritePendingRef = useRef(0)
  /** Date ranges already loaded into `bookings` (ops window + lazy fetches). */
  const bookingsLoadedRangesRef = useRef<{ from: string; to: string }[]>([])
  const bookingsEnsureInflightRef = useRef(new Map<string, Promise<void>>())
  const bookingsRef = useRef(bookings)
  bookingsRef.current = bookings
  /** Highest sequence already handed out for a monthly stem (PP2606-). */
  const bookingCodeMaxRef = useRef(new Map<string, number>())
  const bookingCodeStemLoadedRef = useRef(new Set<string>())
  const bookingCodeAllocChainRef = useRef(Promise.resolve())
  const boatPlanWritePendingRef = useRef(0)
  const boatPlanSaveChainRef = useRef(Promise.resolve())
  const vehiclePlanWritePendingRef = useRef(0)
  const vehiclePlanSaveChainRef = useRef(Promise.resolve())
  const vehiclePlanLatestRef = useRef<Record<string, DayVehiclePlan>>({})
  const vehiclePlanSaveGenerationRef = useRef(0)
  /** Newest revision this device saved per board key — queued saves must not resend a stale one. */
  const boatPlanRevisionRef = useRef<Record<string, number>>({})
  const boatPlanSaveGenerationRef = useRef(0)
  /** Boat assignments queued this tick, before React commits them. */
  const boatAssignmentsPendingRef = useRef<Record<string, DayBoatPlan['assignments']>>({})
  useEffect(() => {
    boatAssignmentsPendingRef.current = {}
  }, [dayBoatPlans])
  const vehiclePlanRevisionRef = useRef<Record<string, number>>({})
  const settingsWritePendingRef = useRef(0)
  const dayOpsCloudEnabledRef = useRef(false)
  const dayOpsWritePendingRef = useRef(0)
  const arrangementWritePendingRef = useRef(0)
  /** Keys with unsaved boat-board drafts — refresh must not overwrite these. */
  const boatPlanDirtyKeysRef = useRef(new Set<string>())

  function persistBookingWrite(label: string, task: Promise<unknown>) {
    bookingWritePendingRef.current += 1
    persistQuietly(
      label,
      task.finally(() => {
        bookingWritePendingRef.current = Math.max(0, bookingWritePendingRef.current - 1)
      }),
    )
  }

  function enqueueBoatPlanSave<T>(task: () => Promise<T>): Promise<T> {
    boatPlanSaveGenerationRef.current += 1
    boatPlanWritePendingRef.current += 1
    const run = boatPlanSaveChainRef.current.then(task, task)
    boatPlanSaveChainRef.current = run.then(
      () => undefined,
      () => undefined,
    )
    return run.finally(() => {
      boatPlanWritePendingRef.current = Math.max(0, boatPlanWritePendingRef.current - 1)
    })
  }

  function persistBoatPlanWrite(plan: DayBoatPlan) {
    const key = dayBoatPlanKey(plan.date, plan.program)
    void enqueueBoatPlanSave(async () => {
      const revision = Math.max(plan.revision ?? 0, boatPlanRevisionRef.current[key] ?? 0)
      const saved = await saveDayBoatPlan({ ...plan, revision })
      boatPlanRevisionRef.current[key] = saved.revision
      setDayBoatPlans((current) => {
        const existing = current[key]
        if (!existing) return current
        if ((existing.revision ?? 0) === saved.revision) return current
        return { ...current, [key]: { ...existing, revision: saved.revision } }
      })
    }).catch(async (error) => {
      console.error('[supabase] saveDayBoatPlan', error)
      const message = error instanceof Error ? error.message : 'Failed to save boat plan'
      if (/boat.?guides|add-boat-guides/i.test(message)) {
        setLoadError(message)
        return
      }
      // FIX sprint-7: previously only "another device/conflict" errors resynced + alerted —
      // any other failure (timeout, pool exhaustion, dropped connection) fell through silently.
      // The optimistic UI kept showing the change as saved with no indication the write never
      // reached the database; staff only discovered it later when some unrelated refresh
      // quietly reverted the boat assignment back. Now every failure resyncs this day from the
      // server and tells the user plainly, so a failed save is never mistaken for a saved one.
      const conflict = /another device|conflict/i.test(message)
      delete boatPlanRevisionRef.current[key]
      try {
        const day = plan.date.slice(0, 10)
        const next = await fetchDayBoatPlans({ from: day, to: day })
        setDayBoatPlans((current) => mergeDatedRecords(current, next, day, day))
      } catch (refreshError) {
        console.error('[portal] boat plan save-failure refresh failed', refreshError)
      }
      if (typeof window !== 'undefined') {
        window.alert(
          conflict ? message : 'Could not save the boat change — please check and try again.',
        )
      }
    })
  }

  function persistVehiclePlanWrite(plan: DayVehiclePlan) {
    const key = dayVehiclePlanKey(plan.date, plan.program)
    vehiclePlanLatestRef.current[key] = plan
    vehiclePlanSaveGenerationRef.current += 1
    vehiclePlanWritePendingRef.current += 1
    const saveLatest = async () => {
      const latest = vehiclePlanLatestRef.current[key] ?? plan
      const revision = Math.max(latest.revision ?? 0, vehiclePlanRevisionRef.current[key] ?? 0)
      const saved = await saveDayVehiclePlan({ ...latest, revision })
      vehiclePlanRevisionRef.current[key] = saved.revision
      return saved
    }
    const run = vehiclePlanSaveChainRef.current.then(saveLatest, saveLatest)
    vehiclePlanSaveChainRef.current = run.then(
      (saved) => {
        setDayVehiclePlans((current) => {
          const existing = current[key]
          if (!existing) return current
          if ((existing.revision ?? 0) === saved.revision) return current
          return { ...current, [key]: { ...existing, revision: saved.revision } }
        })
      },
      async (error) => {
        console.error('[supabase] saveDayVehiclePlan', error)
        const message = error instanceof Error ? error.message : 'Failed to save van plan'
        // FIX sprint-7: same class of bug as persistBoatPlanWrite — previously only
        // "another device/conflict" errors resynced + alerted; a timeout/pool-exhaustion
        // failure fell through silently and the change quietly reverted on the next refresh
        // with no warning. Now every failure resyncs this day and tells the user plainly.
        const conflict = /another device|conflict/i.test(message)
        delete vehiclePlanRevisionRef.current[key]
        try {
          const day = plan.date.slice(0, 10)
          const next = await fetchDayVehiclePlans({ from: day, to: day })
          setDayVehiclePlans((current) => mergeDatedRecords(current, next, day, day))
        } catch (refreshError) {
          console.error('[portal] van plan save-failure refresh failed', refreshError)
        }
        if (typeof window !== 'undefined') {
          window.alert(
            conflict ? message : 'Could not save the van change — please check and try again.',
          )
        }
      },
    )
    void run.finally(() => {
      vehiclePlanWritePendingRef.current = Math.max(0, vehiclePlanWritePendingRef.current - 1)
    })
  }

  function persistSettingsWrite(label: string, task: Promise<unknown>) {
    settingsWritePendingRef.current += 1
    persistQuietly(
      label,
      task.finally(() => {
        settingsWritePendingRef.current = Math.max(0, settingsWritePendingRef.current - 1)
      }),
    )
  }

  function applyCheckInMaps(maps: CheckInMapsSnapshot) {
    setCheckInEnrollmentMap(maps.enrollments)
    setCheckInAttendanceMap(maps.attendance)
    setCheckInPaymentMap(maps.payments)
    setCheckInTicketMap(maps.tickets)
    setCheckInServiceMap(maps.services)
    setCheckInSequenceMap(maps.sequences)
    setCheckInGuestEditMap(maps.guestEdits)
    setCheckInNoteMap(
      Object.keys(maps.notes).length > 0 ? maps.notes : loadCheckInNoteMap(),
    )
    setCheckInGroupGuideMap(
      Object.keys(maps.groupGuides).length > 0
        ? maps.groupGuides
        : loadCheckInGroupGuideMap(),
    )
    applyCheckInMapsToStorage({
      ...maps,
      notes: Object.keys(maps.notes).length > 0 ? maps.notes : loadCheckInNoteMap(),
      groupGuides:
        Object.keys(maps.groupGuides).length > 0
          ? maps.groupGuides
          : loadCheckInGroupGuideMap(),
    })
  }

  /** Keep older history; replace day-keys on/after sinceDate from the cloud patch. */
  function mergeRecentDayMaps<T>(
    base: Record<string, T>,
    patch: Record<string, T>,
    sinceDate: string,
  ): Record<string, T> {
    const next: Record<string, T> = {}
    for (const [key, value] of Object.entries(base)) {
      const day = key.slice(0, 10)
      if (day < sinceDate) next[key] = value
    }
    for (const [key, value] of Object.entries(patch)) {
      next[key] = value
    }
    return next
  }

  /** Replace only days inside [from, to]. Days outside the window stay as they are. */
  function applyCheckInMapsWindow(patch: CheckInMapsSnapshot, from: string, to: string) {
    const next: CheckInMapsSnapshot = {
      enrollments: mergeDateKeyed(loadCheckInEnrollmentMap(), patch.enrollments, from, to),
      attendance: mergeDateKeyed(loadCheckInAttendanceMap(), patch.attendance, from, to),
      payments: mergeDateKeyed(loadCheckInPaymentMap(), patch.payments, from, to),
      tickets: mergeDateKeyed(loadCheckInTicketMap(), patch.tickets, from, to),
      services: mergeDateKeyed(loadCheckInServiceMap(), patch.services, from, to),
      sequences: mergeDateKeyed(loadCheckInSequenceMap(), patch.sequences, from, to),
      guestEdits: mergeDateKeyed(loadCheckInGuestEditMap(), patch.guestEdits, from, to),
      notes: mergeDateKeyed(loadCheckInNoteMap(), patch.notes, from, to),
      groupGuides: mergeDateKeyed(loadCheckInGroupGuideMap(), patch.groupGuides, from, to),
    }
    applyCheckInMaps(next)
  }

  function applyCheckInMapsPartial(patch: CheckInMapsSnapshot, sinceDate: string) {
    const next: CheckInMapsSnapshot = {
      enrollments: mergeRecentDayMaps(loadCheckInEnrollmentMap(), patch.enrollments, sinceDate),
      attendance: mergeRecentDayMaps(loadCheckInAttendanceMap(), patch.attendance, sinceDate),
      payments: mergeRecentDayMaps(loadCheckInPaymentMap(), patch.payments, sinceDate),
      tickets: mergeRecentDayMaps(loadCheckInTicketMap(), patch.tickets, sinceDate),
      services: mergeRecentDayMaps(loadCheckInServiceMap(), patch.services, sinceDate),
      sequences: mergeRecentDayMaps(loadCheckInSequenceMap(), patch.sequences, sinceDate),
      guestEdits: mergeRecentDayMaps(loadCheckInGuestEditMap(), patch.guestEdits, sinceDate),
      notes: mergeRecentDayMaps(loadCheckInNoteMap(), patch.notes, sinceDate),
      groupGuides: mergeRecentDayMaps(loadCheckInGroupGuideMap(), patch.groupGuides, sinceDate),
    }
    applyCheckInMaps(next)
  }

  /** Replace only one calendar day from cloud; keep every other day untouched. */
  function applyCheckInMapsForDay(patch: CheckInMapsSnapshot, onDate: string) {
    const day = onDate.slice(0, 10)
    function mergeDay<T>(base: Record<string, T>, part: Record<string, T>): Record<string, T> {
      const next: Record<string, T> = {}
      for (const [key, value] of Object.entries(base)) {
        if (key.slice(0, 10) !== day) next[key] = value
      }
      for (const [key, value] of Object.entries(part)) {
        if (key.slice(0, 10) === day) next[key] = value
      }
      return next
    }
    applyCheckInMaps({
      enrollments: mergeDay(loadCheckInEnrollmentMap(), patch.enrollments),
      attendance: mergeDay(loadCheckInAttendanceMap(), patch.attendance),
      payments: mergeDay(loadCheckInPaymentMap(), patch.payments),
      tickets: mergeDay(loadCheckInTicketMap(), patch.tickets),
      services: mergeDay(loadCheckInServiceMap(), patch.services),
      sequences: mergeDay(loadCheckInSequenceMap(), patch.sequences),
      guestEdits: mergeDay(loadCheckInGuestEditMap(), patch.guestEdits),
      notes: mergeDay(loadCheckInNoteMap(), patch.notes),
      groupGuides: mergeDay(loadCheckInGroupGuideMap(), patch.groupGuides),
    })
  }

  /**
   * Guest-safe merge: overlay only booking keys returned by RLS.
   * Never wipe other bookings / days (same browser may also be used by staff).
   */
  function applyCheckInMapsOverlay(patch: CheckInMapsSnapshot) {
    function overlayDayBookings<T>(
      base: Record<string, Record<string, T>>,
      part: Record<string, Record<string, T>>,
    ): Record<string, Record<string, T>> {
      const next: Record<string, Record<string, T>> = { ...base }
      for (const [dayKey, byCode] of Object.entries(part)) {
        next[dayKey] = { ...(next[dayKey] ?? {}), ...byCode }
      }
      return next
    }
    const next: CheckInMapsSnapshot = {
      enrollments: overlayDayBookings(loadCheckInEnrollmentMap(), patch.enrollments),
      attendance: overlayDayBookings(loadCheckInAttendanceMap(), patch.attendance),
      payments: overlayDayBookings(loadCheckInPaymentMap(), patch.payments),
      tickets: overlayDayBookings(loadCheckInTicketMap(), patch.tickets),
      services: overlayDayBookings(loadCheckInServiceMap(), patch.services),
      sequences: { ...loadCheckInSequenceMap(), ...patch.sequences },
      guestEdits: overlayDayBookings(loadCheckInGuestEditMap(), patch.guestEdits),
      notes: overlayDayBookings(loadCheckInNoteMap(), patch.notes),
      groupGuides: overlayDayBookings(loadCheckInGroupGuideMap(), patch.groupGuides),
    }
    applyCheckInMaps(next)
  }

  function persistCheckInWrite(label: string, task: Promise<unknown>) {
    // `task` is already an in-flight Promise by the time we get here — every call site builds
    // it as `persistCheckInWrite('label', someSupabaseCall(...))`, and JS evaluates that
    // argument (so the request already left) before this function body runs. The old
    // `if (!checkInCloudEnabledRef.current) return` guard could never stop that request; all it
    // did was skip the pending-write/sync-epoch bookkeeping that keeps a background sync from
    // racing a write still in flight, and let a failed write become a silent unhandled promise
    // rejection instead of the usual `persistQuietly` console.error. A stale cached flag (from
    // the last background sync poll failing once) should never cost us that tracking or
    // visibility for a staff action — so always do it, and self-heal the flag on success.
    checkInSyncEpochRef.current += 1
    checkInWritePendingRef.current += 1
    persistQuietly(
      label,
      task
        .then(() => {
          checkInCloudEnabledRef.current = true
        })
        .finally(() => {
          checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
        }),
    )
  }

  useEffect(() => {
    setCheckInAttendanceMap(loadCheckInAttendanceMap())
    setCheckInEnrollmentMap(loadCheckInEnrollmentMap())
    const split = adoptLegacyPaymentsAsTickets(
      loadCheckInPaymentMap(),
      loadCheckInTicketMap(),
    )
    if (split.migrated) {
      saveCheckInPaymentMap(split.payments)
      saveCheckInTicketMap(split.tickets)
    }
    setCheckInPaymentMap(split.payments)
    setCheckInTicketMap(split.tickets)
    setCheckInServiceMap(loadCheckInServiceMap())
    setCheckInSequenceMap(loadCheckInSequenceMap())
    setCheckInGuestEditMap(loadCheckInGuestEditMap())
    setCheckInNoteMap(loadCheckInNoteMap())
    setCheckInGroupGuideMap(loadCheckInGroupGuideMap())
    setPickupNoShowMap(loadPickupNoShowMap())
    setOwnArrivalMap(loadOwnArrivalMap())
    setJobOrderActionMap(loadJobOrderActionMap())
    setArrangementGroupMap(loadArrangementGroupMap())
  }, [])

  useEffect(() => {
    let cancelled = false
    async function loadPortal() {
      const gen = ++portalLoadGenRef.current
      try {
        // Guest QR: one booking + that tour date.
        // Partner link: own bookings + seats/pickup catalogs, no boat/van/driver plans.
        // Admin/helper: full ops snapshot.
        const { data: _sessionData } = await getSupabaseBrowserClient().auth.getSession()
        if (cancelled || gen !== portalLoadGenRef.current) return
        const _meta = _sessionData.session?.user.app_metadata ?? {}
        const _role = String(_meta.role ?? '')
        const _guestCode = String(_meta.booking_code ?? '').trim()
        const _guestDate = String(_meta.booking_date ?? '').trim().slice(0, 10)
        setSessionRole(_role)
        if (_role === 'guest') setCheckInReady(false)
        const snapshot =
          _role === 'guest' && _guestCode && _guestDate
            ? await loadGuestPortalSnapshot(_guestCode, _guestDate)
            : _role === 'partner'
              ? await loadPartnerPortalSnapshot()
              : await loadPortalSnapshot()
        if (cancelled || gen !== portalLoadGenRef.current) return
        setAgents(snapshot.agents)
        bookingsLoadedRangesRef.current = [
          {
            from: _role === 'partner' ? partnerBookingsFromDate() : operationalBookingsFromDate(),
            to: '9999-12-31',
          },
        ]
        setBookings(snapshot.bookings)
        setZones(snapshot.zones)
        setHotels(snapshot.hotels)
        setAvailability(snapshot.availability)
        const fromDate = todayISO()
        const nextBoatPlans = { ...snapshot.dayBoatPlans }
        const persistTouched: DayBoatPlan[] = []
        const writeBoatPlan = (plan: DayBoatPlan) => {
          nextBoatPlans[dayBoatPlanKey(plan.date, plan.program)] = plan
          const index = persistTouched.findIndex(
            (item) => item.date === plan.date && item.program === plan.program,
          )
          if (index >= 0) persistTouched[index] = plan
          else persistTouched.push(plan)
        }
        for (const plan of Object.values(nextBoatPlans)) {
          if (plan.date < fromDate) continue
          const capacities = replaceLegacyBoatCapacity(plan.capacities)
          const current = normalizeBoatCapacities(plan.capacities)
          if (capacities.some((cap, index) => cap !== current[index])) {
            writeBoatPlan({ ...plan, capacities })
          }
        }
        // FIX: previously re-ran adoptAllVansOntoSharedBoats on *every* page load, which
        // forces every booking on a van back onto that van's majority boat. That's the right
        // default the moment a van is first assigned (see followVanOntoBoat, triggered
        // explicitly when a van move happens), but replaying it on every refresh silently
        // undid deliberate boat splits staff make during check-in (e.g. moving one guest from
        // a full van's boat to a different boat for capacity/operational reasons) — the split
        // would revert to "everyone back on the van's boat" the next time anyone reloaded the
        // page, with no error or warning. Boat assignments are now left exactly as saved;
        // the "follow the van" convenience only applies when a van is actually moved.
        setDayBoatPlans(nextBoatPlans)
        for (const plan of persistTouched) persistBoatPlanWrite(plan)
        setDayVehiclePlans(snapshot.dayVehiclePlans)
        setFleetVans(snapshot.fleetVans)
        const remote = mergeDriverRoster(snapshot.drivers)
        const removed = loadRemovedDriverKeys().length > 0
        const roster = remote.length || removed ? remote : mergeDriverRoster(loadLocalDrivers())
        const next =
          roster.length || removed ? roster : DEFAULT_DRIVERS.map((driver) => ({ ...driver }))
        setDrivers(next)
        if (remote.length || removed) saveLocalDrivers(next)
        setBookingCutoffs(snapshot.bookingCutoffs)
        setBookingClosures(snapshot.bookingClosures)
        setLoadError(null)
      } catch (error) {
        if (cancelled || gen !== portalLoadGenRef.current) return
        const message = error instanceof Error ? error.message : 'Failed to load portal data'
        console.error('[portal] load failed', error)
        setLoadError(message)
      } finally {
        if (!cancelled && gen === portalLoadGenRef.current) setHydrated(true)
      }
    }
    void loadPortal()
    const onSessionChanged = () => {
      // Reset hydrated so the next screen waits for this session's portal load
      // instead of a list fetched before sign-in (empty agents become a false 404).
      setHydrated(false)
      void loadPortal()
    }
    window.addEventListener(GUEST_SIGNED_IN_EVENT, onSessionChanged)
    window.addEventListener(PARTNER_SIGNED_IN_EVENT, onSessionChanged)
    return () => {
      cancelled = true
      window.removeEventListener(GUEST_SIGNED_IN_EVENT, onSessionChanged)
      window.removeEventListener(PARTNER_SIGNED_IN_EVENT, onSessionChanged)
    }
  }, [])

  /** Partner tabs stop polling after 15 minutes with no tap or keypress. */
  useEffect(() => {
    if (sessionRole !== 'partner') return
    let lastActivity = Date.now()
    const mark = () => {
      lastActivity = Date.now()
      setPartnerLive((live) => (live ? live : true))
    }
    const events = ['pointerdown', 'keydown', 'touchstart'] as const
    for (const event of events) {
      window.addEventListener(event, mark, { capture: true, passive: true })
    }
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivity >= PARTNER_IDLE_MS) setPartnerLive(false)
    }, 30_000)
    return () => {
      for (const event of events) window.removeEventListener(event, mark, { capture: true })
      window.clearInterval(timer)
    }
  }, [sessionRole])

  /**
   * Code B: Staff check-in tabs pause syncing after STAFF_IDLE_MS of no interaction.
   * Any touch/key/pointer immediately marks the tab live again.
   */
  useEffect(() => {
    if (!sessionRole || sessionRole === 'partner' || sessionRole === 'guest') return
    let lastActivity = Date.now()
    const mark = () => {
      lastActivity = Date.now()
      if (!staffLiveRef.current) {
        staffLiveRef.current = true
        setStaffLive(true)
        // Signal the check-in effect to sync immediately — missed events during idle are stale.
        window.dispatchEvent(new CustomEvent('gday-staff-wake'))
      }
    }
    const events = ['pointerdown', 'keydown', 'touchstart'] as const
    for (const event of events) {
      window.addEventListener(event, mark, { capture: true, passive: true })
    }
    const timer = window.setInterval(() => {
      if (isBangkokRushHour()) {
        // During rush hour keep the tab live regardless of interaction — the board must
        // always show the latest check-ins even if no one is touching the screen.
        if (!staffLiveRef.current) {
          staffLiveRef.current = true
          setStaffLive(true)
          window.dispatchEvent(new CustomEvent('gday-staff-wake'))
        }
        return
      }
      if (Date.now() - lastActivity >= STAFF_IDLE_MS) {
        staffLiveRef.current = false
        setStaffLive(false)
      }
    }, 30_000)
    return () => {
      for (const event of events) window.removeEventListener(event, mark, { capture: true })
      window.clearInterval(timer)
    }
  }, [sessionRole])

  /** Keep bookings live across devices via Supabase poll + Realtime. */
  useEffect(() => {
    if (!hydrated) return
    if (sessionRole === 'partner' && !partnerLive) return

    let busy = false
    let cancelled = false
    let poll: number | undefined
    let realtimeTimer: number | undefined
    let unsubscribeRealtime: (() => void) | undefined
    /** Newest bookings.updated_at seen; polls only fetch rows changed after it. */
    let cursor: string | null = null
    let lastFullAt = 0

    async function refreshBookings() {
      if (cancelled || busy || bookingWritePendingRef.current > 0) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      busy = true
      try {
        const partner = sessionRole === 'partner'
        const opsFrom = partner ? partnerBookingsFromDate() : operationalBookingsFromDate()
        const now = Date.now()
        const cursorMs = cursor ? Date.parse(cursor) : Number.NaN

        // Partners replace their 7-day window every poll. Staff keep the cheap incremental poll.
        if (
          !partner &&
          cursor &&
          Number.isFinite(cursorMs) &&
          now - lastFullAt < STAFF_BOOKINGS_FULL_REFRESH_MS
        ) {
          // Cheap poll: only rows changed since the last one (60s overlap for late commits).
          const since = new Date(cursorMs - 60_000).toISOString()
          const changed = await fetchBookingsChangedSince(opsFrom, since)
          if (cancelled || bookingWritePendingRef.current > 0) return
          if (changed.bookings.length > 0) {
            setBookings((current) => mergeBookingsByCode(current, changed.bookings))
          }
          if (changed.latestUpdatedAt && changed.latestUpdatedAt > cursor) {
            cursor = changed.latestUpdatedAt
          }
          return
        }

        // Full refresh: first load and then every few minutes (also catches manual DB deletes).
        const full = await fetchBookingsWithCursor(opsFrom)
        if (cancelled || bookingWritePendingRef.current > 0) return
        const next = full.bookings
        // Partners only keep the 7-day window. Staff keep lazily loaded older history.
        if (partner) {
          setBookings(next)
        } else {
          setBookings((current) => {
            const older = current.filter((booking) => booking.date < opsFrom)
            return mergeBookingsByCode(older, next)
          })
        }
        if (!bookingRangeCovered(bookingsLoadedRangesRef.current, opsFrom, '9999-12-31')) {
          bookingsLoadedRangesRef.current.push({ from: opsFrom, to: '9999-12-31' })
        }
        cursor = full.latestUpdatedAt ?? cursor
        lastFullAt = now
      } catch (error) {
        console.error('[portal] bookings refresh failed', error)
      } finally {
        busy = false
      }
    }

    function onVisible() {
      if (document.visibilityState === 'visible') void refreshBookings()
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    void (async () => {
      let role = ''
      if (hasSupabaseConfig()) {
        try {
          const { data } = await getSupabaseBrowserClient().auth.getSession()
          role = String(data.session?.user.app_metadata?.role ?? '')
        } catch {
          role = ''
        }
      }
      if (cancelled) return

      // Guests only see one booking via RLS — no need for aggressive live polling.
      if (role === 'guest') {
        void refreshBookings()
        return
      }

      // Partners book from a link. Poll as a slow safety net + Realtime for instant updates.
      if (sessionRole === 'partner' || role === 'partner') {
        poll = window.setInterval(() => {
          void refreshBookings()
        }, PARTNER_POLL_MS)
        // Realtime: agent sees status changes (cancellations, admin edits) within 1.5 s
        // instead of waiting up to 10 min for the next poll. Safe on Micro pool.
        try {
          unsubscribeRealtime = subscribeBookings(() => {
            if (realtimeTimer != null) return
            realtimeTimer = window.setTimeout(() => {
              realtimeTimer = undefined
              void refreshBookings()
            }, REALTIME_REFRESH_MS)
          })
        } catch (error) {
          console.error('[portal] partner bookings realtime subscribe failed', error)
        }
        void refreshBookings()
        return
      }

      // Realtime pushes changes instantly; the interval is only a safety net (saves Supabase quota).
      poll = window.setInterval(() => {
        void refreshBookings()
      }, STAFF_BOOKINGS_POLL_MS)

      try {
        // Coalesce bursts of realtime events (many guests checking in) into one refetch.
        unsubscribeRealtime = subscribeBookings(() => {
          if (realtimeTimer != null) return
          realtimeTimer = window.setTimeout(() => {
            realtimeTimer = undefined
            void refreshBookings()
          }, 1500)
        })
      } catch (error) {
        console.error('[portal] bookings realtime subscribe failed', error)
      }

      void refreshBookings()
    })()

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      if (poll != null) window.clearInterval(poll)
      if (realtimeTimer != null) window.clearTimeout(realtimeTimer)
      unsubscribeRealtime?.()
    }
  }, [hydrated, partnerLive, sessionRole])

  /** Keep boat guides / assignments live across admins. */
  useEffect(() => {
    if (!hydrated) return
    if (sessionRole === 'partner' || sessionRole === 'guest') return

    let busy = false
    let cancelled = false

    async function refreshDayBoatPlans(partial = false) {
      if (cancelled || busy || boatPlanWritePendingRef.current > 0) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      busy = true
      const generation = boatPlanSaveGenerationRef.current
      // PERF sprint-6: realtime-triggered refreshes only pull yesterday/today/tomorrow.
      const window = partial ? livePlanWindow() : boardPlanWindow(sessionRole)
      try {
        const next = await fetchDayBoatPlans(window)
        if (cancelled || boatPlanWritePendingRef.current > 0) return
        if (boatPlanSaveGenerationRef.current !== generation) return
        setDayBoatPlans((current) => {
          const fromDate = todayISO()
          const incoming = { ...next }
          for (const [key, plan] of Object.entries(incoming)) {
            if (plan.date < fromDate) continue
            incoming[key] = { ...plan, capacities: replaceLegacyBoatCapacity(plan.capacities) }
          }
          const merged = mergeDatedRecords(current, incoming, window.from, window.to)
          for (const key of boatPlanDirtyKeysRef.current) {
            if (current[key]) merged[key] = current[key]!
          }
          return merged
        })
      } catch (error) {
        console.error('[portal] day boat plans refresh failed', error)
      } finally {
        busy = false
      }
    }

    function onVisible() {
      // PERF sprint-8: tab/app switches happen very often on staff tablets/phones — use the
      // same narrow 3-day window as realtime triggers instead of the full board window. The
      // regular 5-min poll (unchanged, full window) still runs and self-heals within minutes.
      if (document.visibilityState === 'visible') void refreshDayBoatPlans(true)
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    let boatPoll: number | undefined
    let boatRealtimeTimer: number | undefined
    let unsubscribeRealtime: (() => void) | undefined
    void refreshDayBoatPlans()
    try {
      unsubscribeRealtime = subscribeDayPlanChanges(() => {
        if (boatRealtimeTimer != null) return
        boatRealtimeTimer = window.setTimeout(() => {
          boatRealtimeTimer = undefined
          void refreshDayBoatPlans(true)
        }, REALTIME_REFRESH_MS)
      }, 'boat')
    } catch (error) {
      console.error('[portal] day boat plans realtime subscribe failed', error)
    }
    boatPoll = window.setInterval(() => {
      void refreshDayBoatPlans()
    }, STAFF_DAY_PLAN_POLL_MS)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      if (boatPoll != null) window.clearInterval(boatPoll)
      if (boatRealtimeTimer != null) window.clearTimeout(boatRealtimeTimer)
      unsubscribeRealtime?.()
    }
  }, [hydrated, sessionRole])

  /** Guest success screen only — live boat before 12:00 Bangkok on tour day. */
  useEffect(() => {
    if (!hydrated || sessionRole !== 'guest' || !guestBoatWatch) return
    if (!guestQrRepeatFetchOpen(guestBoatWatch.tourDate)) {
      setGuestBoatWatch(null)
      return
    }

    const bookingCode = guestBoatWatch.bookingCode.trim()
    const date = guestBoatWatch.tourDate.slice(0, 10)
    if (!bookingCode || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return

    let busy = false
    let cancelled = false
    let guestBoatAgain = false

    let boatPoll: number | undefined
    let boatRealtimeTimer: number | undefined
    let unsubscribeRealtime: (() => void) | undefined
    let noonTimer: number | undefined

    function stopSync() {
      cancelled = true
      if (boatPoll != null) window.clearInterval(boatPoll)
      if (boatRealtimeTimer != null) window.clearTimeout(boatRealtimeTimer)
      if (noonTimer != null) window.clearTimeout(noonTimer)
      unsubscribeRealtime?.()
      boatPoll = undefined
      boatRealtimeTimer = undefined
      noonTimer = undefined
      unsubscribeRealtime = undefined
    }

    function endGuestBoatLive() {
      stopSync()
      setGuestBoatWatch(null)
    }

    async function refreshGuestBoats() {
      if (cancelled) return
      if (!guestQrRepeatFetchOpen(date)) {
        endGuestBoatLive()
        return
      }
      if (busy) {
        guestBoatAgain = true
        return
      }
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      busy = true
      try {
        // Code C: fetch only this booking's assignments (not all guests on the day).
        const incoming = await fetchGuestBoatForCode(date, bookingCode)
        if (cancelled) return
        setDayBoatPlans((current) => {
          let changed = false
          const next = { ...current }
          for (const [key, plan] of Object.entries(incoming)) {
            changed = true
            next[key] = {
              ...plan,
              capacities: replaceLegacyBoatCapacity(plan.capacities),
            }
          }
          return changed ? next : current
        })
      } catch (error) {
        console.error('[portal] guest boat plan refresh failed', error)
      } finally {
        busy = false
        if (guestBoatAgain && !cancelled) {
          guestBoatAgain = false
          void refreshGuestBoats()
        }
      }
    }

    function onVisible() {
      if (document.visibilityState !== 'visible') return
      if (!guestQrRepeatFetchOpen(date)) {
        endGuestBoatLive()
        return
      }
      void refreshGuestBoats()
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    const untilNoon = msUntilGuestQrRepeatFetchCutoff(date)
    if (untilNoon > 0) {
      noonTimer = window.setTimeout(() => endGuestBoatLive(), untilNoon)
    }

    void refreshGuestBoats()
    try {
      unsubscribeRealtime = subscribeGuestBoatChanges(bookingCode, date, () => {
        if (cancelled || !guestQrRepeatFetchOpen(date)) {
          endGuestBoatLive()
          return
        }
        if (boatRealtimeTimer != null) return
        boatRealtimeTimer = window.setTimeout(() => {
          boatRealtimeTimer = undefined
          void refreshGuestBoats()
        }, REALTIME_REFRESH_MS)
      })
    } catch (error) {
      console.error('[portal] guest boat realtime subscribe failed', error)
    }
    boatPoll = window.setInterval(() => {
      if (!guestQrRepeatFetchOpen(date)) {
        endGuestBoatLive()
        return
      }
      void refreshGuestBoats()
    }, GUEST_BOAT_POLL_MS)

    return () => {
      stopSync()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [hydrated, sessionRole, guestBoatWatch, setGuestBoatWatchStable])

  /** Keep van assignments live across admins / marina tablets. */
  useEffect(() => {
    if (!hydrated) return
    if (sessionRole === 'partner' || sessionRole === 'guest') return

    let busy = false
    let cancelled = false

    async function refreshDayVehiclePlans(partial = false) {
      if (cancelled || busy || vehiclePlanWritePendingRef.current > 0) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      busy = true
      const generation = vehiclePlanSaveGenerationRef.current
      // PERF sprint-6: realtime-triggered refreshes only pull yesterday/today/tomorrow.
      const window = partial ? livePlanWindow() : boardPlanWindow(sessionRole)
      try {
        const next = await fetchDayVehiclePlans(window)
        if (cancelled || vehiclePlanWritePendingRef.current > 0) return
        if (vehiclePlanSaveGenerationRef.current !== generation) return
        setDayVehiclePlans((current) => mergeDatedRecords(current, next, window.from, window.to))
      } catch (error) {
        console.error('[portal] day vehicle plans refresh failed', error)
      } finally {
        busy = false
      }
    }

    function onVisible() {
      // PERF sprint-8: same reasoning as the boat plan effect — narrow window on tab/app
      // refocus, full window still covered by the regular poll.
      if (document.visibilityState === 'visible') void refreshDayVehiclePlans(true)
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    let vehiclePoll: number | undefined
    let vehicleRealtimeTimer: number | undefined
    let unsubscribeRealtime: (() => void) | undefined
    void refreshDayVehiclePlans()
    try {
      unsubscribeRealtime = subscribeDayPlanChanges(() => {
        if (vehicleRealtimeTimer != null) return
        vehicleRealtimeTimer = window.setTimeout(() => {
          vehicleRealtimeTimer = undefined
          void refreshDayVehiclePlans(true)
        }, REALTIME_REFRESH_MS)
      }, 'vehicle')
    } catch (error) {
      console.error('[portal] day vehicle plans realtime subscribe failed', error)
    }
    vehiclePoll = window.setInterval(() => {
      void refreshDayVehiclePlans()
    }, STAFF_DAY_PLAN_POLL_MS)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      if (vehiclePoll != null) window.clearInterval(vehiclePoll)
      if (vehicleRealtimeTimer != null) window.clearTimeout(vehicleRealtimeTimer)
      unsubscribeRealtime?.()
    }
  }, [hydrated, sessionRole])

  /** Keep seats, close dates, and cutoffs live across agent / admin tabs. */
  useEffect(() => {
    if (!hydrated) return
    if (sessionRole === 'partner' && !partnerLive) return

    let busy = false
    let cancelled = false

    async function refreshAvailabilitySettings() {
      if (cancelled || busy || settingsWritePendingRef.current > 0) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      busy = true
      const partner = sessionRole === 'partner'
      const window = partner ? null : boardPlanWindow(sessionRole)
      try {
        const next = await fetchAvailabilitySettings(
          partner ? partnerBookingsFromDate() : window?.from,
          partner ? undefined : window?.to,
        )
        if (cancelled || settingsWritePendingRef.current > 0) return
        if (window) {
          setAvailability((current) =>
            mergeRowsInWindow(current, next.availability, window.from, window.to),
          )
          setBookingClosures((current) =>
            mergeRowsInWindow(current, next.bookingClosures, window.from, window.to),
          )
        } else {
          setAvailability(next.availability)
          setBookingClosures(next.bookingClosures)
        }
        setBookingCutoffs(next.bookingCutoffs)
      } catch (error) {
        console.error('[portal] availability settings refresh failed', error)
      } finally {
        busy = false
      }
    }

    function onVisible() {
      if (document.visibilityState === 'visible') void refreshAvailabilitySettings()
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)

    let settingsPoll: number | undefined
    let settingsTimer: number | undefined
    let unsubscribeSettings: (() => void) | undefined
    void (async () => {
      let role = ''
      if (hasSupabaseConfig()) {
        try {
          const { data } = await getSupabaseBrowserClient().auth.getSession()
          role = String(data.session?.user.app_metadata?.role ?? '')
        } catch {
          role = ''
        }
      }
      if (cancelled) return
      if (sessionRole === 'partner' || role === 'partner') {
        void refreshAvailabilitySettings()
        settingsPoll = window.setInterval(() => {
          void refreshAvailabilitySettings()
        }, PARTNER_POLL_MS)
        return
      }
      void refreshAvailabilitySettings()
      if (role === 'guest') return
      try {
        // Pushed instantly via Realtime; the interval below is only a slow safety net.
        unsubscribeSettings = subscribeSettingsChanges(() => {
          if (settingsTimer != null) return
          settingsTimer = window.setTimeout(() => {
            settingsTimer = undefined
            void refreshAvailabilitySettings()
          }, 1000)
        })
      } catch (error) {
        console.error('[portal] settings realtime subscribe failed', error)
      }
      settingsPoll = window.setInterval(() => {
        void refreshAvailabilitySettings()
      }, STAFF_SETTINGS_POLL_MS)
    })()

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      if (settingsPoll != null) window.clearInterval(settingsPoll)
      if (settingsTimer != null) window.clearTimeout(settingsTimer)
      unsubscribeSettings?.()
    }
  }, [hydrated, partnerLive, sessionRole])

  /** Partners only see their own bookings, so the shared seat total comes from the database. */
  useEffect(() => {
    if (!hydrated || sessionRole !== 'partner' || !partnerLive) return

    let cancelled = false
    let timer: number | undefined

    async function refreshSeatUsage() {
      if (cancelled) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      const from = partnerBookingsFromDate()
      const to = addDaysISO(todayISO(), 500)
      try {
        const incoming = await fetchSeatUsage(from, to)
        if (cancelled) return
        setSeatUsage((current) => mergeSeatUsage(current, incoming, from, to))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (!isMissingSeatUsage(message)) {
          console.error('[portal] seat usage refresh failed', error)
        }
      }
    }

    function onVisible() {
      if (document.visibilityState === 'visible') void refreshSeatUsage()
    }

    document.addEventListener('visibilitychange', onVisible)
    void refreshSeatUsage()
    timer = window.setInterval(() => {
      void refreshSeatUsage()
    }, PARTNER_SEAT_POLL_MS)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      if (timer != null) window.clearInterval(timer)
    }
  }, [hydrated, partnerLive, sessionRole])

  const refreshArrangementGroups = useCallback(async (range?: { from: string; to: string }) => {
    if (arrangementWritePendingRef.current > 0) return
    try {
      const remote = await fetchArrangementGroupMap(range)
      if (!remote || arrangementWritePendingRef.current > 0) return
      setArrangementGroupMap(() => {
        const next = range
          ? mergeArrangementGroups(loadArrangementGroupMap(), remote, range.from, range.to)
          : remote
        saveArrangementGroupMap(next)
        return next
      })
    } catch (error) {
      console.error('[supabase] arrangement groups', error)
    }
  }, [])

  /** Keep marina check-in board in sync across devices (Supabase) and same-browser tabs. */
  useEffect(() => {
    if (!hydrated) return
    if (sessionRole === 'partner' || sessionRole === 'assistant') return

    let cancelled = false
    let migrateAttempted = false
    /** Consecutive failed cloud syncs — drives retry backoff so a struggling DB is not hammered. */
    let syncFailures = 0

    function reloadCheckInMapsFromStorage() {
      setCheckInAttendanceMap(loadCheckInAttendanceMap())
      setCheckInEnrollmentMap(loadCheckInEnrollmentMap())
      setCheckInPaymentMap(loadCheckInPaymentMap())
      setCheckInTicketMap(loadCheckInTicketMap())
      setCheckInServiceMap(loadCheckInServiceMap())
      setCheckInSequenceMap(loadCheckInSequenceMap())
      setCheckInGuestEditMap(loadCheckInGuestEditMap())
      setCheckInNoteMap(loadCheckInNoteMap())
      setCheckInGroupGuideMap(loadCheckInGroupGuideMap())
      setPickupNoShowMap(loadPickupNoShowMap())
      setOwnArrivalMap(loadOwnArrivalMap())
      setJobOrderActionMap(loadJobOrderActionMap())
      setArrangementGroupMap(loadArrangementGroupMap())
    }

    type SyncProfile = {
      role: string
      helperDate: string | null
      /** For guest sessions: the booking's tour date (YYYY-MM-DD). */
      bookingDate: string | null
      /** For guest sessions: the booking this phone is allowed to see. */
      bookingCode: string | null
    }

    async function readSyncProfile(): Promise<SyncProfile> {
      if (!hasSupabaseConfig()) {
        return { role: '', helperDate: null, bookingDate: null, bookingCode: null }
      }
      try {
        const { data } = await getSupabaseBrowserClient().auth.getSession()
        const meta = data.session?.user.app_metadata ?? {}
        return {
          role: String(meta.role ?? ''),
          helperDate: String(meta.helper_date ?? '').trim().slice(0, 10) || null,
          bookingDate: String(meta.booking_date ?? '').trim().slice(0, 10) || null,
          bookingCode: String(meta.booking_code ?? '').trim() || null,
        }
      } catch {
        return { role: '', helperDate: null, bookingDate: null, bookingCode: null }
      }
    }

    async function syncCheckInFromCloud(
      allowMigrate: boolean,
      options?: { partial?: boolean; profile?: SyncProfile },
    ) {
      if (cancelled || checkInWritePendingRef.current > 0 || checkInSyncInFlightRef.current) return
      checkInSyncInFlightRef.current = true
      const syncEpoch = checkInSyncEpochRef.current
      const partial = options?.partial === true
      const profile = options?.profile ?? (await readSyncProfile())
      const isGuest = profile.role === 'guest'
      const isHelper = profile.role === 'helper'
      // Staff live sync is a short window. An empty window is not an empty database, so do not
      // upload this browser's localStorage over older cloud rows.
      const staffWindow = !isGuest && !isHelper ? boardPlanWindow(profile.role) : null
      const canMigrate = allowMigrate && !isGuest && !staffWindow

      // PERF sprint-3: Realtime/poll partial syncs only refresh TODAY's check-in rows.
      // Check-ins can only happen on the current tour date; past days are immutable
      // during a session. Full window loads on mount; subsequent partials are today-only.
      // This cuts per-triggered-sync data by ~90% (1 day vs 10-day window × 8 tables).
      const partialOnDate = partial && staffWindow ? todayISO() : null

      try {
        // Guest: their tour date. Helper: their board date. Staff: the role window.
        const boardDate =
          isGuest && profile.bookingDate
            ? profile.bookingDate
            : isHelper && profile.helperDate
              ? profile.helperDate
              : undefined
        const checkInRangeOptions = boardDate
          ? { onDate: boardDate }
          : partialOnDate
            ? { onDate: partialOnDate }
            : staffWindow
              ? { sinceDate: staffWindow.from, untilDate: staffWindow.to }
              : partial
                ? { sinceDate: todayISO() }
                : undefined

        // PERF sprint-9b: try the 1-request consolidated snapshot (13 tables -> 1 RPC
        // call, see supabase/add-check-in-snapshot-rpc.sql) first. Returns null and falls
        // back to the original per-table fetches below if that migration hasn't been run
        // on this project yet — behavior is unchanged either way, only the request count.
        const rpcSnapshot = await fetchCheckInSnapshotRpc(checkInRangeOptions)

        const remote = rpcSnapshot
          ? rpcSnapshot.checkInMaps
          : await fetchCheckInMaps(checkInRangeOptions)
        if (cancelled) return
        if (remote === null) {
          syncFailures += 1
          checkInCloudEnabledRef.current = false
          return
        }
        checkInCloudEnabledRef.current = true

        let next = remote
        if (canMigrate && !migrateAttempted) {
          migrateAttempted = true
          const local: CheckInMapsSnapshot = {
            enrollments: loadCheckInEnrollmentMap(),
            attendance: loadCheckInAttendanceMap(),
            payments: loadCheckInPaymentMap(),
            tickets: loadCheckInTicketMap(),
            services: loadCheckInServiceMap(),
            sequences: loadCheckInSequenceMap(),
            guestEdits: loadCheckInGuestEditMap(),
            notes: loadCheckInNoteMap(),
            groupGuides: loadCheckInGroupGuideMap(),
          }
          // First cloud sync: upload this browser's local-only check-ins when remote is empty.
          if (!checkInMapsHaveData(remote) && checkInMapsHaveData(local)) {
            checkInSyncEpochRef.current += 1
            checkInWritePendingRef.current += 1
            try {
              await pushCheckInMaps(local)
              next = local
            } catch (error) {
              console.error('[supabase] migrate check-in maps', error)
              next = local
            } finally {
              checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
            }
          }
        }

        if (
          cancelled ||
          checkInWritePendingRef.current > 0 ||
          syncEpoch !== checkInSyncEpochRef.current
        ) {
          return
        }
        if (isGuest) applyCheckInMapsOverlay(next)
        else if (boardDate) applyCheckInMapsForDay(next, boardDate)
        else if (partialOnDate) applyCheckInMapsForDay(next, partialOnDate)  // sprint-3: today-only partial
        else if (staffWindow) applyCheckInMapsWindow(next, staffWindow.from, staffWindow.to)
        else if (partial) applyCheckInMapsPartial(next, todayISO())
        else applyCheckInMaps(next)

        // Guests only need enrollment/attendance for their booking — skip heavy side maps.
        if (isGuest) return

        // sprint-3: partial syncs only need today's side-table data
        const sideRange = boardDate
          ? { from: boardDate, to: boardDate }
          : partialOnDate
            ? { from: partialOnDate, to: partialOnDate }
            : staffWindow
              ? { from: staffWindow.from, to: staffWindow.to }
              : undefined
        const remotePax = rpcSnapshot ? rpcSnapshot.bookedPax : await fetchCheckInBookedPax(sideRange)
        if (
          cancelled ||
          checkInWritePendingRef.current > 0 ||
          syncEpoch !== checkInSyncEpochRef.current
        ) {
          return
        }
        if (remotePax) {
          const localPax = loadBookedPaxMap()
          if (canMigrate && Object.keys(remotePax).length === 0 && Object.keys(localPax).length > 0) {
            checkInSyncEpochRef.current += 1
            checkInWritePendingRef.current += 1
            try {
              await pushCheckInBookedPax(localPax)
            } catch (error) {
              console.error('[supabase] migrate check-in booked pax', error)
            } finally {
              checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
            }
          } else {
            hydrateBookedPaxMap(remotePax)
          }
        }

        const remoteArrived = rpcSnapshot
          ? rpcSnapshot.arrivedPax
          : await fetchCheckInArrivedPax(sideRange)
        if (
          cancelled ||
          checkInWritePendingRef.current > 0 ||
          syncEpoch !== checkInSyncEpochRef.current
        ) {
          return
        }
        if (remoteArrived) {
          const localArrived = loadArrivedPaxMap()
          if (
            canMigrate &&
            Object.keys(remoteArrived).length === 0 &&
            Object.keys(localArrived).length > 0
          ) {
            checkInSyncEpochRef.current += 1
            checkInWritePendingRef.current += 1
            try {
              await pushCheckInArrivedPax(localArrived)
            } catch (error) {
              console.error('[supabase] migrate check-in arrived pax', error)
            } finally {
              checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
            }
          } else if (sideRange) {
            hydrateArrivedPaxMap(
              mergeDateKeyed(loadArrivedPaxMap(), remoteArrived, sideRange.from, sideRange.to),
            )
          } else {
            hydrateArrivedPaxMap(remoteArrived)
          }
        }

        if (cancelled || dayOpsWritePendingRef.current > 0) return
        const remoteOps = rpcSnapshot
          ? {
              pickupNoShows: rpcSnapshot.pickupNoShows,
              ownArrivals: rpcSnapshot.ownArrivals,
              jobOrderActions: rpcSnapshot.jobOrderActions,
            }
          : await fetchDayOpsMaps(sideRange)
        if (cancelled || dayOpsWritePendingRef.current > 0) return
        if (remoteOps === null) {
          dayOpsCloudEnabledRef.current = false
        } else {
          dayOpsCloudEnabledRef.current = true
          const localOps = {
            pickupNoShows: loadPickupNoShowMap(),
            ownArrivals: loadOwnArrivalMap(),
            jobOrderActions: loadJobOrderActionMap(),
          }
          if (canMigrate && !dayOpsMapsHaveData(remoteOps) && dayOpsMapsHaveData(localOps)) {
            dayOpsWritePendingRef.current += 1
            try {
              await pushDayOpsMaps(localOps)
            } catch (error) {
              console.error('[supabase] migrate day ops maps', error)
            } finally {
              dayOpsWritePendingRef.current = Math.max(0, dayOpsWritePendingRef.current - 1)
            }
            setPickupNoShowMap(localOps.pickupNoShows)
            setOwnArrivalMap(localOps.ownArrivals)
            setJobOrderActionMap(localOps.jobOrderActions)
          } else if (sideRange) {
            const pickupNoShows = mergeDateKeyed(
              loadPickupNoShowMap(),
              remoteOps.pickupNoShows,
              sideRange.from,
              sideRange.to,
            )
            const ownArrivals = mergeDateKeyed(
              loadOwnArrivalMap(),
              remoteOps.ownArrivals,
              sideRange.from,
              sideRange.to,
            )
            const jobOrderActions = mergeDateKeyed(
              loadJobOrderActionMap(),
              remoteOps.jobOrderActions,
              sideRange.from,
              sideRange.to,
            )
            savePickupNoShowMap(pickupNoShows)
            saveOwnArrivalMap(ownArrivals)
            saveJobOrderActionMap(jobOrderActions)
            setPickupNoShowMap(pickupNoShows)
            setOwnArrivalMap(ownArrivals)
            setJobOrderActionMap(jobOrderActions)
          } else {
            savePickupNoShowMap(remoteOps.pickupNoShows)
            saveOwnArrivalMap(remoteOps.ownArrivals)
            saveJobOrderActionMap(remoteOps.jobOrderActions)
            setPickupNoShowMap(remoteOps.pickupNoShows)
            setOwnArrivalMap(remoteOps.ownArrivals)
            setJobOrderActionMap(remoteOps.jobOrderActions)
          }
        }
        if (!cancelled && arrangementWritePendingRef.current === 0) {
          await refreshArrangementGroups(sideRange)
        }
        syncFailures = 0
      } catch (error) {
        syncFailures += 1
        console.error('[portal] check-in sync failed', error)
      } finally {
        checkInSyncInFlightRef.current = false
        // A write or realtime event landed while this sync was in flight — refresh again.
        if (!cancelled && syncFailures === 0 && syncEpoch !== checkInSyncEpochRef.current) {
          void syncCheckInFromCloud(false, { partial: true, profile })
        }
      }
    }

    function onStorage(event: StorageEvent) {
      if (
        event.key === CHECK_IN_ENROLLMENT_STORAGE_KEY ||
        event.key === CHECK_IN_ATTENDANCE_STORAGE_KEY ||
        event.key === CHECK_IN_PAYMENT_STORAGE_KEY ||
        event.key === CHECK_IN_TICKET_STORAGE_KEY ||
        event.key === CHECK_IN_SERVICE_STORAGE_KEY ||
        event.key === CHECK_IN_SEQUENCE_STORAGE_KEY ||
        event.key === CHECK_IN_GUEST_EDIT_STORAGE_KEY ||
        event.key === CHECK_IN_NOTE_STORAGE_KEY ||
        event.key === CHECK_IN_GROUP_GUIDE_STORAGE_KEY ||
        event.key === CHECK_IN_BOOKED_PAX_STORAGE_KEY ||
        event.key === CHECK_IN_ARRIVED_PAX_STORAGE_KEY ||
        event.key === PICKUP_NS_STORAGE_KEY ||
        event.key === OWN_ARRIVAL_STORAGE_KEY ||
        event.key === JOB_ORDER_ACTION_STORAGE_KEY ||
        event.key === ARRANGEMENT_GROUP_STORAGE_KEY
      ) {
        reloadCheckInMapsFromStorage()
      }
    }

    let debounceTimer: number | null = null
    let cachedProfile: SyncProfile | null = null

    // Leading-edge + trailing-coalesce sync (Pro+Micro, Sprint 9b 1-RPC).
    //
    // Leading edge: when the board is quiet (no sync in-flight, no timer pending) the
    // very first Realtime event fires a sync immediately — zero artificial wait.
    // A single guest check-in therefore appears on the admin board within ~300-500 ms
    // (just the RPC round-trip). The previous trailing-only approach always added ≥1.5 s.
    //
    // Trailing coalesce: if a sync is already running when more events arrive, a 1 s
    // trailing timer collects the burst and fires one follow-up sync. The epoch check
    // inside syncCheckInFromCloud's finally block provides a second safety net.
    //
    // DB load (200 guests / 2 h = 1.7 check-ins/min, 4-8 admin tabs):
    //   • Each check-in → at most 2 RPC calls per tab (leading + possible trailing).
    //   • 8 tabs × 2 × 1.7/min ≈ 27 RPC/min at peak — well within Micro pool.
    //   • Zero check-ins outside rush → zero Realtime events → zero extra calls.
    //
    // Failure backoff: leading edge disabled while failures > 0; backoff 6s→12s→24s→2min.
    function schedulePartialSync() {
      // Code B: skip entirely when the staff tab has been idle for STAFF_IDLE_MS.
      if (!staffLiveRef.current) return

      // Failure backoff — no immediate retry; trailing only after DB errors.
      if (syncFailures > 0) {
        if (debounceTimer != null) return
        const backoff = Math.min(120_000, CHECK_IN_REALTIME_DEBOUNCE_MS * 2 ** Math.min(syncFailures, 2))
        const delay = backoff + Math.floor(Math.random() * 2_000)
        debounceTimer = window.setTimeout(() => {
          debounceTimer = null
          void syncCheckInFromCloud(false, { partial: true, profile: cachedProfile ?? undefined })
        }, delay)
        return
      }

      // Leading edge: board is quiet → sync immediately, no debounce wait.
      if (!checkInSyncInFlightRef.current && debounceTimer == null) {
        void syncCheckInFromCloud(false, { partial: true, profile: cachedProfile ?? undefined })
        return
      }

      // Trailing coalesce: a sync is already running or a timer is pending.
      // One short follow-up window catches any events that land during the current sync.
      // 200 ms jitter prevents all tabs from firing the trailing sync at the same instant.
      if (debounceTimer != null) return
      const delay = 1_000 + Math.floor(Math.random() * 200)
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null
        void syncCheckInFromCloud(false, { partial: true, profile: cachedProfile ?? undefined })
      }, delay)
    }

    function onVisible() {
      if (document.visibilityState === 'visible') {
        schedulePartialSync()
      }
    }

    // When the staff tab wakes from idle, sync immediately so stale data is replaced at once.
    function onStaffWake() {
      schedulePartialSync()
    }

    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('gday-staff-wake', onStaffWake)

    let unsubCheckIn: (() => void) | undefined
    let poll: number | undefined

    void (async () => {
      const profile = await readSyncProfile()
      if (cancelled) return
      cachedProfile = profile
      const isGuest = profile.role === 'guest'

      // Guest: one load, then the QR page may show "already checked in".
      // No poll / realtime storm under 100–200 phones.
      if (isGuest) {
        setCheckInReady(false)
        void syncCheckInFromCloud(false, { profile }).finally(() => {
          if (!cancelled) setCheckInReady(true)
        })
        // Only this booking's add-ons. A paid mark on the admin board comes back here.
        if (profile.bookingCode) {
          const unsub = subscribeGuestAddonChanges(profile.bookingCode, () => {
            if (cancelled) return
            checkInSyncEpochRef.current += 1
            if (checkInWritePendingRef.current > 0 || checkInSyncInFlightRef.current) return
            void syncCheckInFromCloud(false, { profile: cachedProfile ?? profile })
          })
          if (cancelled) unsub()
          else unsubCheckIn = unsub
        }
        return
      }
      if (!cancelled) setCheckInReady(true)

      void syncCheckInFromCloud(true, { profile })
      try {
        unsubCheckIn = subscribeCheckInChanges(
          () => {
            checkInSyncEpochRef.current += 1
            schedulePartialSync()
          },
          // Realtime reconnect: WebSocket was down, events were missed — re-sync immediately.
          () => {
            if (cancelled) return
            void syncCheckInFromCloud(false, { partial: true, profile: cachedProfile ?? undefined })
          },
        )
      } catch (error) {
        console.error('[portal] check-in realtime subscribe failed', error)
      }
      // Adaptive fallback poll: 2 min during rush hour (safety net if Realtime drops),
      // 15 min off-peak (quiet hours — Realtime handles all live updates).
      // Using recursive setTimeout so the interval adjusts at each tick.
      function scheduleCheckInPoll() {
        const delay = isBangkokRushHour() ? 2 * 60_000 : STAFF_CHECK_IN_POLL_MS
        poll = window.setTimeout(() => {
          schedulePartialSync()
          if (!cancelled) scheduleCheckInPoll()
        }, delay)
      }
      scheduleCheckInPoll()
    })()

    return () => {
      cancelled = true
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.removeEventListener('gday-staff-wake', onStaffWake)
      if (debounceTimer != null) window.clearTimeout(debounceTimer)
      if (poll != null) window.clearTimeout(poll) // adaptive poll uses setTimeout
      unsubCheckIn?.()
    }
  }, [hydrated, sessionRole, refreshArrangementGroups])

  const ensureBookingsForRange = useCallback(async (fromDate: string, toDate?: string) => {
    const from = fromDate.slice(0, 10)
    const to = (toDate ?? fromDate).slice(0, 10)
    if (!from || !to || from > to) return
    if (bookingRangeCovered(bookingsLoadedRangesRef.current, from, to)) return

    const key = `${from}:${to}`
    const inflight = bookingsEnsureInflightRef.current.get(key)
    if (inflight) {
      await inflight
      return
    }

    const task = (async () => {
      try {
        const rows = await fetchBookingsInDateRange(from, to)
        setBookings((current) => mergeBookingsByCode(current, rows))
        bookingsLoadedRangesRef.current.push({ from, to })
      } catch (error) {
        console.error('[portal] ensureBookingsForRange failed', error)
      } finally {
        bookingsEnsureInflightRef.current.delete(key)
      }
    })()
    bookingsEnsureInflightRef.current.set(key, task)
    await task
  }, [])

  const ensureBookingByCode = useCallback(async (code: string) => {
    const booking = await fetchBookingByCode(code)
    if (booking) setBookings((current) => mergeBookingsByCode(current, [booking]))
    return booking
  }, [])

  function requestOutsideBoardWindow(date: string) {
    const day = date.slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return
    const role = sessionRoleRef.current
    if (!role || role === 'guest' || role === 'partner' || role === 'helper') return
    const live = boardPlanWindow(role)
    if (day >= live.from && day <= live.to) return
    if (outsideWindowCoveredRef.current.some((range) => day >= range.from && day <= range.to)) return
    outsideWindowDatesRef.current.push(day)
    if (outsideWindowTimerRef.current != null) return
    outsideWindowTimerRef.current = window.setTimeout(() => {
      outsideWindowTimerRef.current = null
      const days = outsideWindowDatesRef.current.splice(0)
      if (days.length === 0) return
      const from = days.reduce((min, item) => (item < min ? item : min))
      const to = days.reduce((max, item) => (item > max ? item : max))
      outsideWindowCoveredRef.current.push({ from, to })
      void loadBoardWindow(from, to).catch((error) => {
        outsideWindowCoveredRef.current = outsideWindowCoveredRef.current.filter(
          (range) => range.from !== from || range.to !== to,
        )
        console.error('[portal] date-window load failed', error)
      })
    }, 40)
  }

  async function loadBoardWindow(from: string, to: string) {
    const range = { from, to }
    // PERF sprint-9b: try the 1-request consolidated check-in snapshot first; falls back
    // to the 13 separate table fetches below if that migration hasn't been run yet.
    const rpcSnapshot = await fetchCheckInSnapshotRpc({ sinceDate: from, untilDate: to })
    const [boats, vans, settings, checkIn, bookedPax, arrivedPax, dayOps] = await Promise.all([
      fetchDayBoatPlans(range),
      fetchDayVehiclePlans(range),
      fetchAvailabilitySettings(from, to),
      rpcSnapshot ? Promise.resolve(rpcSnapshot.checkInMaps) : fetchCheckInMaps({ sinceDate: from, untilDate: to }),
      rpcSnapshot ? Promise.resolve(rpcSnapshot.bookedPax) : fetchCheckInBookedPax(range),
      rpcSnapshot ? Promise.resolve(rpcSnapshot.arrivedPax) : fetchCheckInArrivedPax(range),
      rpcSnapshot
        ? Promise.resolve({
            pickupNoShows: rpcSnapshot.pickupNoShows,
            ownArrivals: rpcSnapshot.ownArrivals,
            jobOrderActions: rpcSnapshot.jobOrderActions,
          })
        : fetchDayOpsMaps(range),
    ])
    if (boatPlanWritePendingRef.current === 0) {
      setDayBoatPlans((current) => mergeDatedRecords(current, boats, from, to))
    }
    if (vehiclePlanWritePendingRef.current === 0) {
      setDayVehiclePlans((current) => mergeDatedRecords(current, vans, from, to))
    }
    if (settingsWritePendingRef.current === 0) {
      setAvailability((current) => mergeRowsInWindow(current, settings.availability, from, to))
      setBookingClosures((current) => mergeRowsInWindow(current, settings.bookingClosures, from, to))
    }
    if (checkIn && checkInWritePendingRef.current === 0) {
      applyCheckInMapsWindow(checkIn, from, to)
    }
    if (bookedPax) hydrateBookedPaxMap(bookedPax)
    if (arrivedPax) {
      hydrateArrivedPaxMap(mergeDateKeyed(loadArrivedPaxMap(), arrivedPax, from, to))
    }
    if (dayOps && dayOpsWritePendingRef.current === 0) {
      const pickupNoShows = mergeDateKeyed(loadPickupNoShowMap(), dayOps.pickupNoShows, from, to)
      const ownArrivals = mergeDateKeyed(loadOwnArrivalMap(), dayOps.ownArrivals, from, to)
      const jobOrderActions = mergeDateKeyed(loadJobOrderActionMap(), dayOps.jobOrderActions, from, to)
      savePickupNoShowMap(pickupNoShows)
      saveOwnArrivalMap(ownArrivals)
      saveJobOrderActionMap(jobOrderActions)
      setPickupNoShowMap(pickupNoShows)
      setOwnArrivalMap(ownArrivals)
      setJobOrderActionMap(jobOrderActions)
    }
    if (arrangementWritePendingRef.current === 0) {
      await refreshArrangementGroups({ from, to })
    }
  }

  function allocateBookingCode(program: 'PP' | 'James Bond', date: string): Promise<string> {
    const stem = bookingCodeStem(program, date)
    const task = bookingCodeAllocChainRef.current.then(async () => {
      try {
        const code = await allocateBookingCodeOnServer(program, date)
        const seq = Number(code.slice(stem.length))
        const known = bookingCodeMaxRef.current.get(stem) ?? 0
        if (Number.isFinite(seq) && seq > known) bookingCodeMaxRef.current.set(stem, seq)
        return code
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (!isMissingBookingCodeAllocator(message)) throw error
        console.warn('[booking-code] server allocator unavailable, using local sequence', error)
      }

      let remote: string[] = []
      if (!bookingCodeStemLoadedRef.current.has(stem)) {
        try {
          remote = await fetchBookingCodesByStem(stem)
          bookingCodeStemLoadedRef.current.add(stem)
        } catch (error) {
          console.warn('[booking-code] could not read existing codes for', stem, error)
        }
      }
      const known = bookingCodeMaxRef.current.get(stem) ?? 0
      const reserved = known > 0 ? [`${stem}${String(known).padStart(4, '0')}`] : []
      const code = nextBookingCode(program, date, [
        ...remote,
        ...bookingsRef.current.map((booking) => booking.code),
        ...reserved,
      ])
      const seq = Number(code.slice(stem.length))
      if (Number.isFinite(seq) && seq > known) bookingCodeMaxRef.current.set(stem, seq)
      return code
    })
    bookingCodeAllocChainRef.current = task.then(
      () => undefined,
      () => undefined,
    )
    return task
  }

  const value = useMemo<PortalContextValue>(() => {
    const getZoneTime = (name: PickupZoneName) =>
      zones.find((zone) => zone.name === name)?.time ?? 'Awaiting pickup time'

    const getCapacity = (date: string) => {
      requestOutsideBoardWindow(date)
      const row = availability.find((item) => item.date === date)
      return {
        ppCapacity: row?.ppCapacity ?? DEFAULT_PP_CAPACITY,
        jamesBondCapacity: row?.jamesBondCapacity ?? DEFAULT_JB_CAPACITY,
      }
    }

    const bookedPaxFor = (date: string, program: 'PP' | 'James Bond') => {
      const local = bookings
        .filter(
          (booking) =>
            isActiveBooking(booking) && booking.date === date && booking.program === program,
        )
        .reduce((sum, booking) => sum + totalPassengers(booking), 0)
      // Staff already hold every booking. Agents do not, so use the shared total.
      if (sessionRole !== 'partner') return local
      const remote = seatUsage[`${date}|${program}`]
      return typeof remote === 'number' ? remote : local
    }

    const rememberLiveSeats = (
      date: string,
      program: 'PP' | 'James Bond',
      booked: number,
      capacities: { ppCapacity: number; jamesBondCapacity: number } | null,
    ) => {
      const key = `${date}|${program}`
      setSeatUsage((current) => (current[key] === booked ? current : { ...current, [key]: booked }))
      if (!capacities) return
      setAvailability((current) => {
        const existing = current.find((item) => item.date === date)
        if (
          existing &&
          existing.ppCapacity === capacities.ppCapacity &&
          existing.jamesBondCapacity === capacities.jamesBondCapacity
        ) {
          return current
        }
        const nextRow = {
          date,
          ppCapacity: capacities.ppCapacity,
          jamesBondCapacity: capacities.jamesBondCapacity,
        }
        if (!existing) return [...current, nextRow].sort((a, b) => a.date.localeCompare(b.date))
        return current.map((item) => (item.date === date ? nextRow : item))
      })
    }

    const adjustSeatUsage = (date: string, program: 'PP' | 'James Bond', delta: number) => {
      if (!delta) return
      const key = `${date}|${program}`
      setSeatUsage((current) => {
        const base = current[key]
        if (typeof base !== 'number') return current
        const next = Math.max(0, base + delta)
        return next === base ? current : { ...current, [key]: next }
      })
    }

    async function seatsFor(date: string, program: 'PP' | 'James Bond') {
      const fallback = getCapacity(date)
      let capacity = program === 'PP' ? fallback.ppCapacity : fallback.jamesBondCapacity
      let booked = bookingsRef.current
        .filter(
          (booking) =>
            isActiveBooking(booking) && booking.date === date && booking.program === program,
        )
        .reduce((sum, booking) => sum + totalPassengers(booking), 0)
      const remote = seatUsage[`${date}|${program}`]
      if (sessionRole === 'partner' && typeof remote === 'number') booked = remote
      try {
        const live = await fetchDaySeatState(date, program)
        capacity = live.capacity
        booked = live.booked
        rememberLiveSeats(
          date,
          program,
          live.booked,
          live.ppCapacity != null && live.jamesBondCapacity != null
            ? { ppCapacity: live.ppCapacity, jamesBondCapacity: live.jamesBondCapacity }
            : null,
        )
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (!isMissingSeatUsage(message)) {
          console.warn('[portal] could not refresh seat count', error)
        }
      }
      return { capacity, booked, seatsLeft: Math.max(0, capacity - booked) }
    }

    const resolveActor = (actor?: BookingActor): BookingActor =>
      actor ?? { role: 'admin', name: 'Admin' }

    const logBookingEvent = (
      bookingCode: string,
      type: BookingEventType,
      summary: string,
      actor?: BookingActor,
    ) => {
      const who = resolveActor(actor)
      const event: BookingEvent = {
        id: crypto.randomUUID(),
        bookingCode,
        type,
        summary,
        actorRole: who.role,
        actorName: who.name,
        actorSlug: who.slug ?? '',
        createdAt: new Date().toISOString(),
      }
      setBookingEventsByCode((current) => ({
        ...current,
        [bookingCode]: [event, ...(current[bookingCode] ?? [])],
      }))
      persistQuietly(
        'insertBookingEvent',
        insertBookingEvent(event).then(() => undefined),
      )
    }

    const getBookingClosure = (date: string, program: Program) =>
      bookingClosures.find((item) => item.date === date && item.program === program) ?? null

    const isProgramClosed = (date: string, program: Program) =>
      getBookingClosure(date, program) !== null

    /** Agents may edit/cancel/move only while cancel cutoff is open and admin has not closed the day. */
    const agentModifyBlocked = (
      booking: { date: string; program: Program },
      options?: BookingActionOptions,
    ): string | null => {
      if (options?.bypassCutoff) return null
      if (!isCancelOpenForDate(bookingCutoffs, booking.date)) {
        return cancelClosedMessage(bookingCutoffs, booking.date)
      }
      const closure = getBookingClosure(booking.date, booking.program)
      if (closure) {
        return closure.reason
          ? `Booking closed by admin for ${booking.program} on this date — ${closure.reason}`
          : `Booking closed by admin for ${booking.program} on this date.`
      }
      return null
    }

    const activeDayBookings = (date: string, program: Program) =>
      bookings.filter(
        (booking) =>
          isActiveBooking(booking) && booking.date === date && booking.program === program,
      )

    const getDayBoatPlan = (date: string, program: Program) => {
      requestOutsideBoardWindow(date)
      const key = dayBoatPlanKey(date, program)
      const stored = dayBoatPlans[key]
      if (!stored) return emptyDayBoatPlan(date, program)
      const capacities =
        date >= todayISO()
          ? replaceLegacyBoatCapacity(stored.capacities)
          : normalizeBoatCapacities(stored.capacities)
      return hydrateDayBoatPlan({
        ...stored,
        capacities,
      })
    }

    const upsertPlan = (
      date: string,
      program: Program,
      updater: (plan: DayBoatPlan) => DayBoatPlan,
      options?: { persist?: boolean },
    ) => {
      const persist = options?.persist !== false
      setDayBoatPlans((current) => {
        const key = dayBoatPlanKey(date, program)
        const base = current[key] ?? emptyDayBoatPlan(date, program)
        const next = updater(base)
        if (next === base) return current
        if (persist) {
          boatPlanDirtyKeysRef.current.delete(key)
          persistBoatPlanWrite(next)
        } else {
          boatPlanDirtyKeysRef.current.add(key)
        }
        return { ...current, [key]: next }
      })
    }

    const getDayVehiclePlan = (date: string, program: Program) => {
      requestOutsideBoardWindow(date)
      const key = dayVehiclePlanKey(date, program)
      const stored = dayVehiclePlans[key]
      if (!stored) return emptyDayVehiclePlan(date, program)
      const dayBookings = activeDayBookings(date, program)
      return {
        ...emptyDayVehiclePlan(date, program),
        ...stored,
        vanCapacity: stored.vanCapacity || emptyDayVehiclePlan(date, program).vanCapacity,
        vanMeta: stored.vanMeta ?? {},
        assignments: normalizeAssignments(
          stored.assignments as unknown as Record<string, unknown>,
          dayBookings,
        ),
      }
    }

    const upsertVehiclePlan = (
      date: string,
      program: Program,
      updater: (plan: DayVehiclePlan) => DayVehiclePlan,
    ) => {
      setDayVehiclePlans((current) => {
        const key = dayVehiclePlanKey(date, program)
        const base = getDayVehiclePlan(date, program)
        const fromState = current[key]
        const resolved = fromState
          ? {
              ...emptyDayVehiclePlan(date, program),
              ...fromState,
              vanMeta: fromState.vanMeta ?? {},
              assignments: normalizeAssignments(
                fromState.assignments as unknown as Record<string, unknown>,
                activeDayBookings(date, program),
              ),
            }
          : base
        const next = updater(resolved)
        if (next === resolved) return current
        persistVehiclePlanWrite(next)
        return { ...current, [key]: next }
      })
    }

    const relocateBookingDayData = (
      oldDate: string,
      newDate: string,
      program: Program,
      bookingCode: string,
    ) => {
      if (oldDate === newDate) return

      // A no-show belongs to the day it was marked. Moving the booking to another date gives it a
      // clean slate there: no no-show attendance, pickup NS ledger, own-arrival ledger or NS action.
      const wasNoShow =
        getCheckInAttendance(checkInAttendance, oldDate, program, bookingCode) === 'no-show'
      const hadNoShow =
        wasNoShow ||
        paxTotal(getPaxFromMap(pickupNoShowMap, oldDate, program, bookingCode)) > 0 ||
        getJobOrderAction(jobOrderActionMap, oldDate, program, bookingCode) === 'no-show'

      setCheckInEnrollmentMap((current) => {
        const next = moveDayBookingEntry(current, oldDate, newDate, program, bookingCode)
        saveCheckInEnrollmentMap(next)
        return next
      })
      setCheckInAttendanceMap((current) => {
        const base =
          getCheckInAttendance(current, oldDate, program, bookingCode) === 'no-show'
            ? withCheckInAttendance(current, oldDate, program, bookingCode, null)
            : current
        const next = moveDayBookingEntry(base, oldDate, newDate, program, bookingCode)
        saveCheckInAttendanceMap(next)
        return next
      })
      setCheckInPaymentMap((current) => {
        const next = moveDayBookingEntry(current, oldDate, newDate, program, bookingCode)
        saveCheckInPaymentMap(next)
        return next
      })
      setCheckInTicketMap((current) => {
        const next = moveDayBookingEntry(current, oldDate, newDate, program, bookingCode)
        saveCheckInTicketMap(next)
        return next
      })
      setCheckInServiceMap((current) => {
        const next = moveDayBookingEntry(current, oldDate, newDate, program, bookingCode)
        saveCheckInServiceMap(next)
        return next
      })
      setCheckInGuestEditMap((current) => {
        const next = moveDayBookingEntry(current, oldDate, newDate, program, bookingCode)
        saveCheckInGuestEditMap(next)
        return next
      })
      setCheckInNoteMap((current) => {
        const next = moveDayBookingEntry(current, oldDate, newDate, program, bookingCode)
        saveCheckInNoteMap(next)
        return next
      })
      setCheckInGroupGuideMap((current) => {
        const next = moveDayBookingEntry(current, oldDate, newDate, program, bookingCode)
        saveCheckInGroupGuideMap(next)
        return next
      })
      setCheckInSequenceMap((current) => {
        const start = getCheckInSequenceStarts(current, oldDate, program).bookings[bookingCode]
        if (!start) return current
        const next = withCheckInSequenceBookingStart(
          withCheckInSequenceBookingStart(current, oldDate, program, bookingCode, null),
          newDate,
          program,
          bookingCode,
          start,
        )
        saveCheckInSequenceMap(next)
        return next
      })
      persistCheckInWrite(
        'moveCheckInBookingDate',
        (async () => {
          // Delete the no-show row first so the date move cannot carry it to the new day.
          if (wasNoShow) await deleteCheckInAttendanceRow(oldDate, program, bookingCode)
          await moveCheckInBookingDate(oldDate, newDate, program, bookingCode)
        })(),
      )
      moveArrivedPaxSnapshot(oldDate, newDate, program, bookingCode)
      if (hadNoShow) {
        dropBookedPaxSnapshot(oldDate, program, bookingCode)
        dropPickupMarinaLedgers(oldDate, program, bookingCode)
      } else {
        moveBookedPaxSnapshot(oldDate, newDate, program, bookingCode)
        movePickupNoShow(oldDate, newDate, program, bookingCode)
        moveOwnArrival(oldDate, newDate, program, bookingCode)
      }
      setPickupNoShowMap(loadPickupNoShowMap())
      setOwnArrivalMap(loadOwnArrivalMap())
      setJobOrderActionMap((current) => {
        if (getJobOrderAction(current, oldDate, program, bookingCode) === 'no-show') {
          const next = withJobOrderAction(current, oldDate, program, bookingCode, null)
          saveJobOrderActionMap(next)
          persistJobOrderAction(oldDate, program, bookingCode, null)
          return next
        }
        return moveJobOrderAction(current, oldDate, newDate, program, bookingCode)
      })
      setArrangementGroupMap((current) =>
        moveArrangementGroup(current, oldDate, newDate, program, bookingCode),
      )
    }

    const trimEnrollmentsNow = (
      date: string,
      program: Program,
      bookingCode: string,
      maxSeats: number,
    ) => {
      const next = trimCheckInEnrollmentsToSeats(
        checkInEnrollment,
        date,
        program,
        bookingCode,
        Math.max(0, maxSeats),
      )
      const trimmed = getCheckInEnrollments(next, date, program, bookingCode)
      if (trimmed.length === getCheckInEnrollments(checkInEnrollment, date, program, bookingCode).length) {
        const sameSeats =
          enrolledSeatCount(trimmed) ===
          enrolledSeatCount(getCheckInEnrollments(checkInEnrollment, date, program, bookingCode))
        if (sameSeats) return
      }
      setCheckInEnrollmentMap(next)
      saveCheckInEnrollmentMap(next)
      persistCheckInWrite(
        'replaceCheckInEnrollments',
        replaceCheckInEnrollmentsForBooking(date, program, bookingCode, trimmed),
      )
      setCheckInAttendanceMap((current) => {
        if (getCheckInAttendance(current, date, program, bookingCode) !== 'checked') {
          return current
        }
        if (enrolledSeatCount(trimmed) >= Math.max(0, maxSeats) && maxSeats > 0) return current
        const cleared = withCheckInAttendance(current, date, program, bookingCode, null)
        saveCheckInAttendanceMap(cleared)
        persistCheckInWrite(
          'deleteCheckInAttendance',
          deleteCheckInAttendanceRow(date, program, bookingCode),
        )
        return cleared
      })
    }

    const findPartnerBoatByCompany = (plan: DayBoatPlan, company: string) => {
      const target = company.trim().toLowerCase()
      if (!target) return null
      for (const boat of boatNumbersForPlan(plan)) {
        if (!isPartnerBoat(plan, boat)) continue
        const name = (plan.names[boat - 1] ?? '').trim().toLowerCase()
        const label = (plan.labels[boat - 1] ?? '').trim().toLowerCase()
        if (name === target || label === target) return boat
      }
      return null
    }

    const findPartnerBoatHoldingCodes = (plan: DayBoatPlan, codes: string[]) => {
      if (codes.length === 0) return null
      const wanted = new Set(codes)
      for (const boat of boatNumbersForPlan(plan)) {
        if (!isPartnerBoat(plan, boat)) continue
        const hasGuest = Object.entries(plan.assignments).some(
          ([code, assigned]) => assigned === boat && wanted.has(code),
        )
        if (hasGuest) return boat
      }
      return null
    }

    const findSolePartnerBoat = (plan: DayBoatPlan) => {
      const boats = boatNumbersForPlan(plan).filter((boat) => isPartnerBoat(plan, boat))
      return boats.length === 1 ? boats[0] : null
    }

    const findLinkedPartnerBoat = (
      plan: DayBoatPlan,
      company: string,
      previousCompany: string,
      codes: string[],
    ) =>
      findPartnerBoatByCompany(plan, company) ||
      (previousCompany && previousCompany.toLowerCase() !== company.toLowerCase()
        ? findPartnerBoatByCompany(plan, previousCompany)
        : null) ||
      findPartnerBoatHoldingCodes(plan, codes) ||
      findSolePartnerBoat(plan)

    const syncPartnerVanToBoat = (
      date: string,
      program: Program,
      van: number,
      vehicleAssignments: DayVehiclePlan['assignments'],
      previousCompany = '',
      metaOverride?: VanMeta,
    ) => {
      const vehicle = getDayVehiclePlan(date, program)
      const meta = metaOverride ?? vehicle.vanMeta[String(van)]
      if (vanTransferKind(van, meta) !== 'partner') return
      const company = (
        meta?.outsourceCompany?.trim() ||
        meta?.label?.trim() ||
        meta?.plate?.trim() ||
        'Partner'
      ).slice(0, 40)
      const codes = activeDayBookings(date, program)
        .filter((booking) => bookingPaxOnVan(booking, vehicleAssignments[booking.code], van) > 0)
        .map((booking) => booking.code)
      upsertPlan(date, program, (plan) => {
        let next = hydrateDayBoatPlan(plan)
        let boat = findLinkedPartnerBoat(next, company, previousCompany, codes)
        if (!boat) {
          if (next.capacities.length >= MAX_DAY_BOATS) return plan
          next = {
            ...next,
            capacities: [...next.capacities, PARTNER_BOAT_CAPACITY],
            names: [...next.names, company],
            labels: [...next.labels, ''],
            kinds: [...next.kinds, 'partner'],
            guides: [...next.guides, emptyBoatGuide()],
          }
          boat = next.capacities.length
        }
        if ((next.names[boat - 1] ?? '').trim() !== company) {
          const names = [...next.names]
          names[boat - 1] = company
          next = { ...next, names }
        }
        if (codes.length === 0) return next
        const assignments = { ...next.assignments }
        for (const code of codes) assignments[code] = boat
        return { ...next, assignments }
      })
    }

    /**
     * Guests moved off a partner van onto a regular van are unlocked from the partner boat.
     * Only THESE bookings are touched — every other booking's boat card stays as arranged.
     * Returns the resulting boat assignments (or null when nothing changed) so a follow-up
     * boat sync in the same tick builds on it instead of the stale rendered plan.
     */
    const releaseFromPartnerBoats = (
      date: string,
      program: Program,
      codes: string[],
      targetVan: number | null,
    ): DayBoatPlan['assignments'] | null => {
      if (targetVan === null || codes.length === 0) return null
      const targetMeta = getDayVehiclePlan(date, program).vanMeta[String(targetVan)]
      if (isDummyVan(targetVan) || vanTransferKind(targetVan, targetMeta) === 'partner') return null
      const strip = (assignments: DayBoatPlan['assignments'], plan: DayBoatPlan) => {
        let changed = false
        const next = { ...assignments }
        for (const code of codes) {
          const legs = normalizeBoatAssignment(next[code])
          if (!legs.some((leg) => isPartnerBoat(plan, leg.boat))) continue
          const compact = compactBoatAssignment(legs.filter((leg) => !isPartnerBoat(plan, leg.boat)))
          if (compact) next[code] = compact
          else delete next[code]
          changed = true
        }
        return changed ? next : null
      }
      const key = dayBoatPlanKey(date, program)
      const rendered = getDayBoatPlan(date, program)
      const base = boatAssignmentsPendingRef.current[key] ?? rendered.assignments
      const next = strip(base, rendered)
      if (!next) return null
      boatAssignmentsPendingRef.current[key] = next
      upsertPlan(date, program, (plan) => {
        const hydrated = hydrateDayBoatPlan(plan)
        const stripped = strip(hydrated.assignments, hydrated)
        return stripped ? { ...plan, assignments: stripped } : plan
      })
      return next
    }

    const followVanOntoBoat = (
      date: string,
      program: Program,
      van: number,
      vehicleAssignments: DayVehiclePlan['assignments'],
      boatAssignmentsOverride?: DayBoatPlan['assignments'] | null,
    ) => {
      const meta = getDayVehiclePlan(date, program).vanMeta[String(van)]
      if (isDummyVan(van) || vanTransferKind(van, meta) === 'partner') {
        syncPartnerVanToBoat(date, program, van, vehicleAssignments)
        return
      }
      const countable = activeDayBookings(date, program).filter(
        (booking) =>
          getCheckInAttendance(checkInAttendance, date, program, booking.code) !== 'no-show',
      )
      const nextAssignments = adoptVanBookingsOntoSharedBoat(
        countable,
        vehicleAssignments,
        boatAssignmentsOverride ?? getDayBoatPlan(date, program).assignments,
        van,
      )
      if (!nextAssignments) return
      upsertPlan(date, program, (plan) => ({ ...plan, assignments: nextAssignments }))
    }

    const syncDummyVans = (
      date: string,
      program: Program,
      boatAssignments: DayBoatPlan['assignments'],
    ) => {
      const boatPlan = { ...getDayBoatPlan(date, program), assignments: boatAssignments }
      const dayBookings = activeDayBookings(date, program)

      upsertVehiclePlan(date, program, (plan) => {
        const assignments = { ...plan.assignments }
        let changed = false

        for (const booking of dayBookings) {
          const onPartner = bookingOnPartnerBoat(boatPlan, booking.code)
          const needVan = !isNoTransfer(booking.pickupZone)
          const legs = assignments[booking.code]
          const onDummy = Boolean(legs?.some((leg) => isDummyVan(leg.van)))
          const hasRealVan = Boolean(legs?.some((leg) => !isVirtualVan(leg.van)))

          if (onPartner && needVan) {
            if (!hasRealVan && !onDummy) {
              assignments[booking.code] = [
                {
                  van: DUMMY_VAN_NUMBER,
                  pax: totalPassengers(booking),
                  sortOrder: nextSortOrderForVan(assignments, DUMMY_VAN_NUMBER),
                },
              ]
              changed = true
            }
          } else if (onDummy && !onPartner) {
            delete assignments[booking.code]
            changed = true
          }
        }

        const needDummy = Object.values(assignments).some((legs) =>
          legs.some((leg) => isDummyVan(leg.van)),
        )
        const dummyKey = String(DUMMY_VAN_NUMBER)
        const metaMissing = needDummy && plan.vanMeta[dummyKey]?.plate !== DUMMY_VAN_LABEL
        if (!changed && !metaMissing) return plan

        return {
          ...plan,
          assignments,
          vanMeta: needDummy
            ? {
                ...plan.vanMeta,
                [dummyKey]: {
                  ...dummyVanMeta(),
                  ...plan.vanMeta[dummyKey],
                  plate: DUMMY_VAN_LABEL,
                },
              }
            : plan.vanMeta,
        }
      })
    }

    const withVirtualVanMeta = (
      vanMeta: DayVehiclePlan['vanMeta'],
      van: number | null,
    ): DayVehiclePlan['vanMeta'] => {
      if (van === null) return vanMeta
      if (isDummyVan(van)) {
        return {
          ...vanMeta,
          [String(DUMMY_VAN_NUMBER)]: {
            ...dummyVanMeta(),
            ...vanMeta[String(DUMMY_VAN_NUMBER)],
            plate: DUMMY_VAN_LABEL,
          },
        }
      }
      if (isNoTransferVan(van)) {
        return {
          ...vanMeta,
          [String(NO_TRANSFER_VAN_NUMBER)]: {
            ...noTransferVanMeta(),
            ...vanMeta[String(NO_TRANSFER_VAN_NUMBER)],
            plate: NO_TRANSFER_VAN_LABEL,
          },
        }
      }
      return vanMeta
    }

    const persistPrivateTransferInvoice = (
      codes: string[],
      chargeAmount: number,
      mode: 'apply' | 'clear-ops',
    ) => {
      if (codes.length === 0) return
      const amount = normalizeChargeAmount(chargeAmount)
      setBookings((current) => {
        let changed = false
        const next = current.map((booking) => {
          if (!codes.includes(booking.code) || !isActiveBooking(booking)) return booking
          if (isPrivateTransferZone(booking.pickupZone) || isNoTransfer(booking.pickupZone)) {
            return booking
          }
          if (mode === 'clear-ops' || amount <= 0) {
            if (!booking.privateTransferVehicle && !booking.privateTransferPrice) return booking
            changed = true
            return { ...booking, ...emptyPrivateTransferFields() }
          }
          const vehicle = isPrivateTransferVehicle(booking.privateTransferVehicle)
            ? booking.privateTransferVehicle
            : 'Van'
          const price = formatThb(amount)
          if (
            booking.privateTransferVehicle === vehicle &&
            booking.privateTransferPrice === price
          ) {
            return booking
          }
          changed = true
          return { ...booking, privateTransferVehicle: vehicle, privateTransferPrice: price }
        })
        if (changed) {
          for (const booking of next) {
            if (!codes.includes(booking.code)) continue
            persistBookingWrite('updateBookingDetails', updateBookingDetails(booking))
          }
        }
        return changed ? next : current
      })
    }

    const getFleetVan = (van: number) =>
      fleetVans.find((item) => item.vanNumber === van) ?? null

    const resolveVanMeta = (_van: number, dayMeta?: VanMeta | null) => {
      const identity = unpackVanPlate(dayMeta?.plate ?? '')
      const plate = identity.plate || dayMeta?.plate?.trim() || ''
      const label = dayMeta?.label?.trim() || identity.label
      const driver = dayMeta?.driver?.trim() || ''
      const phone = dayMeta?.phone?.trim() || ''
      const specialKind = isSpecialTransferKind(dayMeta?.specialKind)
        ? dayMeta.specialKind
        : undefined
      return {
        plate,
        label,
        driver,
        phone,
        capacity: dayMeta?.capacity,
        outsourced: dayMeta?.outsourced === true,
        outsourceCompany: dayMeta?.outsourceCompany?.trim() || '',
        specialKind,
        transferIn: dayMeta?.transferIn === true,
        transferOut: dayMeta?.transferOut === true,
        chargeAmount: normalizeChargeAmount(dayMeta?.chargeAmount),
        fromFleet: false,
        incomplete: !driver.trim() || !plate.trim(),
      }
    }

    const recordGuestCheckInsInternal = async (input: {
      date: string
      program: Program
      bookingCode: string
      scope: CheckInScope
      guests: Array<{
        firstName: string
        lastName: string
        nationality: string
        birthday: string
        passportNumber: string
      }>
    }): Promise<{ ok: true; count: number } | { ok: false; error: string }> => {
      if (!input.guests.length) return { ok: false, error: 'Add at least one guest.' }
      const isGuide = input.scope === 'guide'
      if (isGuide && input.guests.length !== 1) {
        return { ok: false, error: 'Tour group guide check-in is for one person only.' }
      }

      const cleaned: CheckInEnrollment[] = []
      for (let index = 0; index < input.guests.length; index += 1) {
        const guest = input.guests[index]!
        const firstName = guest.firstName.trim()
        const lastName = guest.lastName.trim()
        const nationality = guest.nationality.trim()
        const birthday = guest.birthday.trim()
        const passportNumber = guest.passportNumber.trim()
        const label = input.guests.length > 1 ? `Guest ${index + 1}: ` : ''
        if (!firstName) return { ok: false, error: `${label}Enter first name.` }
        if (!lastName) return { ok: false, error: `${label}Enter last name.` }
        const nationalityMatched = matchNationality(nationality)
        if (!nationalityMatched) {
          return { ok: false, error: `${label}Select a nationality from the list.` }
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday)) {
          return { ok: false, error: `${label}Select birthday.` }
        }
        if (!passportNumber) return { ok: false, error: `${label}Enter passport number.` }
        cleaned.push({
          id: newEnrollmentId(),
          firstName,
          lastName,
          nationality: nationalityMatched,
          birthday,
          passportNumber,
          scope: input.scope,
          seats: 1,
          checkedInAt: new Date().toISOString(),
        })
      }

      const booking = bookings.find(
        (item) =>
          item.code === input.bookingCode &&
          isActiveBooking(item) &&
          item.date === input.date &&
          item.program === input.program,
      )
      if (!booking) {
        return { ok: false, error: 'Booking not found for this date and program.' }
      }

      if (
        getCheckInAttendance(checkInAttendance, input.date, input.program, input.bookingCode) ===
        'no-show'
      ) {
        return {
          ok: false,
          error:
            'Marked no-show at pickup. Ask admin to allow late check-in if guests arrived.',
        }
      }

      const existing = getCheckInEnrollments(
        checkInEnrollment,
        input.date,
        input.program,
        input.bookingCode,
      )
      if (isGuide) {
        const guideSlots = parseGroupGuideNames(
          getCheckInGroupGuide(checkInGroupGuides, input.date, input.program, input.bookingCode),
        ).length
        if (guideSlots === 0) {
          return { ok: false, error: 'No tour group guide was added for this booking.' }
        }
        if (guideEnrollmentCount(existing) >= guideSlots) {
          return {
            ok: false,
            error:
              guideSlots === 1
                ? 'Tour group guide is already checked in.'
                : 'All tour group guides are already checked in.',
          }
        }
      } else {
        const already = enrolledSeatCount(existing)
        const seatsTotal = totalPassengers(booking)
        if (already >= seatsTotal) {
          return { ok: false, error: 'This booking is already fully checked in.' }
        }
        const remaining = Math.max(0, seatsTotal - already)
        if (cleaned.length > remaining) {
          return {
            ok: false,
            error: `Only ${remaining} seat${remaining === 1 ? '' : 's'} left to check in.`,
          }
        }
      }

      let markChecked = false
      // Always attempt the real cloud write when Supabase is configured — never gate this on
      // checkInCloudEnabledRef, which is only a cache from the last *background* sync poll. If
      // that poll happened to fail (one dropped request on marina Wi-Fi, a cold start, etc.)
      // right before the guest submitted, trusting the stale flag silently sent the whole
      // check-in down the browser-local-only path below: the guest still saw a ticket number
      // and the "Done" screen, but nothing ever reached Supabase, so the admin board never
      // showed it and the record was never retried. Always trying the live write first — and
      // only falling back when it genuinely can't run — closes that gap.
      if (hasSupabaseConfig()) {
        checkInSyncEpochRef.current += 1
        checkInWritePendingRef.current += 1
        try {
          const remote = await recordCheckInEnrollmentsAtomic(
            input.date,
            input.program,
            input.bookingCode,
            cleaned,
          )
          if (!remote.ok) return remote
          markChecked = remote.fullyChecked
          // The write just round-tripped the database, so cloud is reachable right now even
          // if the last background sync thought otherwise.
          checkInCloudEnabledRef.current = true
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          const failure = checkInSaveFailure(message)
          if (failure !== 'missing') {
            return {
              ok: false,
              error: failure === 'session' ? CHECK_IN_SESSION_ERROR : CHECK_IN_RETRY_ERROR,
            }
          }
          try {
            await upsertCheckInEnrollments(
              input.date,
              input.program,
              input.bookingCode,
              cleaned,
            )
            if (!isGuide) {
              const already = enrolledSeatCount(existing)
              const seatsTotal = totalPassengers(booking)
              markChecked = already + cleaned.length >= seatsTotal
              if (markChecked) {
                await upsertCheckInAttendanceRow(
                  input.date,
                  input.program,
                  input.bookingCode,
                  'checked',
                )
              }
            }
          } catch (fallbackError) {
            const fallbackMessage =
              fallbackError instanceof Error ? fallbackError.message : String(fallbackError)
            const fallback = checkInSaveFailure(fallbackMessage)
            return {
              ok: false,
              error: fallback === 'session' ? CHECK_IN_SESSION_ERROR : CHECK_IN_RETRY_ERROR,
            }
          }
        } finally {
          checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
        }
      } else if (!isGuide) {
        // Supabase isn't configured at all in this environment (local/offline dev) — there is
        // no cloud to write to, so local-only state is the correct and only option.
        const already = enrolledSeatCount(existing)
        const seatsTotal = totalPassengers(booking)
        markChecked = already + cleaned.length >= seatsTotal
      }

      setCheckInEnrollmentMap((current) => {
        let next = current
        for (const enrollment of cleaned) {
          next = withCheckInEnrollment(
            next,
            input.date,
            input.program,
            input.bookingCode,
            enrollment,
          )
        }
        saveCheckInEnrollmentMap(next)
        return next
      })

      if (markChecked) {
        setCheckInAttendanceMap((current) => {
          const next = withCheckInAttendance(
            current,
            input.date,
            input.program,
            input.bookingCode,
            'checked',
          )
          saveCheckInAttendanceMap(next)
          return next
        })
      }

      return { ok: true, count: cleaned.length }
    }

    return {
      hydrated,
      checkInReady,
      sessionRole,
      setGuestBoatWatch: setGuestBoatWatchStable,
      loadError,
      agents,
      bookings,
      ensureBookingsForRange,
      ensureBookingByCode,
      zones,
      hotels,
      availability,
      dayBoatPlans,
      dayVehiclePlans,
      fleetVans,
      drivers,
      bookingCutoffs,
      bookingClosures,
      getZoneTime,
      getCapacity,
      bookedPaxFor,
      getDayBoatPlan,
      getCheckInAttendance: (date, program, bookingCode) => {
        requestOutsideBoardWindow(date)
        return getCheckInAttendance(checkInAttendance, date, program, bookingCode)
      },
      setCheckInAttendance: (date, program, bookingCode, status) => {
        // Undoing a whole no-show (guests came to the marina): the pickup NS ledger still holds
        // the whole booking, which kept a stale red "-N" on the van board. Re-derive it from
        // booked snapshot − live booking so only genuinely missing guests stay counted.
        if (
          status !== 'no-show' &&
          getCheckInAttendance(checkInAttendance, date, program, bookingCode) === 'no-show'
        ) {
          const booking = bookings.find((item) => item.code === bookingCode)
          const ledger = getPaxFromMap(pickupNoShowMap, date, program, bookingCode)
          if (booking && paxTotal(ledger) > 0) {
            const live = {
              adults: booking.adults,
              children: booking.children,
              infants: booking.infants,
              tourLeaders: booking.tourLeaders,
            }
            const snapshot = originalBookedPax(date, program, booking)
            const original = {
              adults: Math.max(snapshot.adults, live.adults),
              children: Math.max(snapshot.children, live.children),
              infants: Math.max(snapshot.infants, live.infants),
              tourLeaders: Math.max(snapshot.tourLeaders, live.tourLeaders),
            }
            const derived = clampPax(subtractPax(original, live), original)
            if (!paxEqual(ledger, derived)) {
              replacePickupNoShowLocal(date, program, bookingCode, derived)
              setPickupNoShowMap(loadPickupNoShowMap())
            }
          }
        }
        setCheckInAttendanceMap((current) => {
          const next = withCheckInAttendance(current, date, program, bookingCode, status)
          saveCheckInAttendanceMap(next)
          return next
        })
        if (status === null) {
          persistCheckInWrite(
            'deleteCheckInAttendance',
            deleteCheckInAttendanceRow(date, program, bookingCode),
          )
        } else {
          persistCheckInWrite(
            'upsertCheckInAttendance',
            upsertCheckInAttendanceRow(date, program, bookingCode, status),
          )
        }
        // Keep boat assignment on no-show so load counts stay complete.
        // Admin moves guests between boats/vans manually; board shows red NS.
      },
      getCheckInPayment: (date, program, bookingCode) =>
        getCheckInPayment(checkInPayment, date, program, bookingCode),
      setCheckInPayment: (date, program, bookingCode, status) => {
        setCheckInPaymentMap((current) => {
          const next = withCheckInPayment(current, date, program, bookingCode, status)
          saveCheckInPaymentMap(next)
          return next
        })
        if (status === null) {
          persistCheckInWrite(
            'deleteCheckInPayment',
            deleteCheckInPaymentRow(date, program, bookingCode),
          )
        } else {
          persistCheckInWrite(
            'upsertCheckInPayment',
            upsertCheckInPaymentRow(date, program, bookingCode, status),
          )
        }
      },
      getCheckInTicket: (date, program, bookingCode) =>
        getCheckInTicket(checkInTicket, date, program, bookingCode),
      setCheckInTicket: (date, program, bookingCode, status) => {
        setCheckInTicketMap((current) => {
          const next = withCheckInTicket(current, date, program, bookingCode, status)
          if (typeof window === 'undefined') saveCheckInTicketMap(next)
          else window.setTimeout(() => saveCheckInTicketMap(next), 0)
          return next
        })
        if (status === null) {
          persistCheckInWrite(
            'deleteCheckInTicket',
            deleteCheckInTicketRow(date, program, bookingCode),
          )
        } else {
          persistCheckInWrite(
            'upsertCheckInTicket',
            upsertCheckInTicketRow(date, program, bookingCode, status),
          )
        }
      },
      getCheckInServices: (date, program, bookingCode) =>
        getCheckInServices(checkInServices, date, program, bookingCode),
      setCheckInServices: (date, program, bookingCode, services) => {
        setCheckInServiceMap((current) => {
          const next = withCheckInServices(current, date, program, bookingCode, services)
          saveCheckInServiceMap(next)
          return next
        })
        persistCheckInWrite(
          'replaceCheckInServices',
          replaceCheckInServicesForBooking(date, program, bookingCode, services),
        )
      },
      addGuestCheckInService: async (date, program, bookingCode, kind, people, band = 'adult') => {
        checkInSyncEpochRef.current += 1
        checkInWritePendingRef.current += 1
        try {
          const result = await addGuestCheckInServiceRow(
            date,
            program,
            bookingCode,
            kind,
            people,
            band,
          )
          if (!result.ok) return result
          if (!result.line.id) {
            return { ok: false, error: 'Could not add this service. Please ask marina staff.' }
          }
          setCheckInServiceMap((current) => {
            const existing = getCheckInServices(current, date, program, bookingCode)
            const next = withCheckInServices(current, date, program, bookingCode, [
              ...existing,
              result.line,
            ])
            saveCheckInServiceMap(next)
            return next
          })
          return { ok: true }
        } finally {
          checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
        }
      },
      updateGuestCheckInService: async (date, program, bookingCode, serviceId, people) => {
        checkInSyncEpochRef.current += 1
        checkInWritePendingRef.current += 1
        try {
          const result = await updateGuestCheckInServiceRow(
            date,
            program,
            bookingCode,
            serviceId,
            people,
          )
          if (!result.ok) return result
          setCheckInServiceMap((current) => {
            const existing = getCheckInServices(current, date, program, bookingCode)
            const nextLines = existing.some((line) => line.id === result.line.id)
              ? existing.map((line) => (line.id === result.line.id ? result.line : line))
              : [...existing, result.line]
            const next = withCheckInServices(current, date, program, bookingCode, nextLines)
            saveCheckInServiceMap(next)
            return next
          })
          return { ok: true }
        } finally {
          checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
        }
      },
      removeGuestCheckInService: async (date, program, bookingCode, serviceId) => {
        checkInSyncEpochRef.current += 1
        checkInWritePendingRef.current += 1
        try {
          const result = await removeGuestCheckInServiceRow(
            date,
            program,
            bookingCode,
            serviceId,
          )
          if (!result.ok) return result
          setCheckInServiceMap((current) => {
            const existing = getCheckInServices(current, date, program, bookingCode)
            const next = withCheckInServices(
              current,
              date,
              program,
              bookingCode,
              existing.filter((line) => line.id !== serviceId),
            )
            saveCheckInServiceMap(next)
            return next
          })
          return { ok: true }
        } finally {
          checkInWritePendingRef.current = Math.max(0, checkInWritePendingRef.current - 1)
        }
      },
      getGuestSequences: (date, program) =>
        buildGuestSequenceMap({
          bookings: bookings.filter(
            (booking) =>
              isActiveBooking(booking) && booking.date === date && booking.program === program,
          ),
          vehiclePlan: getDayVehiclePlan(date, program),
          boatPlan: getDayBoatPlan(date, program),
          starts: getCheckInSequenceStarts(checkInSequence, date, program),
        }),
      getGuestSequence: (date, program, bookingCode) =>
        buildGuestSequenceMap({
          bookings: bookings.filter(
            (booking) =>
              isActiveBooking(booking) && booking.date === date && booking.program === program,
          ),
          vehiclePlan: getDayVehiclePlan(date, program),
          boatPlan: getDayBoatPlan(date, program),
          starts: getCheckInSequenceStarts(checkInSequence, date, program),
        })[bookingCode] ?? null,
      setCheckInSequenceProgramStart: (date, program, start) => {
        setCheckInSequenceMap((current) => {
          const next = withCheckInSequenceProgramStart(current, date, program, start)
          saveCheckInSequenceMap(next)
          return next
        })
        persistCheckInWrite(
          start == null ? 'deleteCheckInSequenceStart' : 'upsertCheckInSequenceStart',
          start == null
            ? deleteCheckInSequenceStart(date, program, PROGRAM_SEQUENCE_BOOKING_KEY)
            : upsertCheckInSequenceStart(date, program, PROGRAM_SEQUENCE_BOOKING_KEY, start),
        )
      },
      setCheckInSequenceBookingStart: (date, program, bookingCode, start) => {
        setCheckInSequenceMap((current) => {
          const next = withCheckInSequenceBookingStart(
            current,
            date,
            program,
            bookingCode,
            start,
          )
          saveCheckInSequenceMap(next)
          return next
        })
        persistCheckInWrite(
          start == null ? 'deleteCheckInSequenceStart' : 'upsertCheckInSequenceStart',
          start == null
            ? deleteCheckInSequenceStart(date, program, bookingCode)
            : upsertCheckInSequenceStart(date, program, bookingCode, start),
        )
      },
      getCheckInEnrollments: (date, program, bookingCode) => {
        requestOutsideBoardWindow(date)
        return getCheckInEnrollments(checkInEnrollment, date, program, bookingCode)
      },
      updateCheckInEnrollment: (input) => {
        const firstName = input.enrollment.firstName.trim()
        const lastName = input.enrollment.lastName.trim()
        const nationality = matchNationality(input.enrollment.nationality.trim())
        const birthday = input.enrollment.birthday.trim()
        const passportNumber = input.enrollment.passportNumber.trim()
        if (!firstName) return { ok: false, error: 'Enter first name.' }
        if (!lastName) return { ok: false, error: 'Enter last name.' }
        if (!nationality) return { ok: false, error: 'Select a nationality from the list.' }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return { ok: false, error: 'Select birthday.' }
        if (!passportNumber) return { ok: false, error: 'Enter passport number.' }

        const existing = getCheckInEnrollments(
          checkInEnrollment,
          input.date,
          input.program,
          input.bookingCode,
        )
        const current = existing.find((item) => item.id === input.enrollment.id)
        if (!current) return { ok: false, error: 'Guest check-in not found.' }

        const nextEnrollment: CheckInEnrollment = {
          ...current,
          firstName,
          lastName,
          nationality,
          birthday,
          passportNumber,
        }

        setCheckInEnrollmentMap((map) => {
          const next = withUpdatedCheckInEnrollment(
            map,
            input.date,
            input.program,
            input.bookingCode,
            nextEnrollment,
          )
          saveCheckInEnrollmentMap(next)
          return next
        })
        persistCheckInWrite(
          'upsertCheckInEnrollments',
          upsertCheckInEnrollments(input.date, input.program, input.bookingCode, [
            nextEnrollment,
          ]),
        )
        return { ok: true }
      },
      getCheckInGuestEditIds: (date, program, bookingCode) =>
        getCheckInGuestEditIds(checkInGuestEdit, date, program, bookingCode),
      isCheckInGuestEditOpen: (date, program, bookingCode, enrollmentId) =>
        isCheckInGuestEditOpen(checkInGuestEdit, date, program, bookingCode, enrollmentId),
      setCheckInGuestEditOpen: (date, program, bookingCode, enrollmentId, open) => {
        setCheckInGuestEditMap((current) => {
          const next = withCheckInGuestEdit(
            current,
            date,
            program,
            bookingCode,
            enrollmentId,
            open,
          )
          saveCheckInGuestEditMap(next)
          return next
        })
        persistCheckInWrite(
          open ? 'upsertCheckInGuestEdit' : 'deleteCheckInGuestEdit',
          open
            ? upsertCheckInGuestEdit(date, program, bookingCode, enrollmentId)
            : deleteCheckInGuestEdit(date, program, bookingCode, enrollmentId),
        )
      },
      getCheckInNote: (date, program, bookingCode) =>
        getCheckInNote(checkInNotes, date, program, bookingCode),
      setCheckInNote: (date, program, bookingCode, note) => {
        setCheckInNoteMap((current) => {
          const next = withCheckInNote(current, date, program, bookingCode, note)
          saveCheckInNoteMap(next)
          return next
        })
        const text = note.trim()
        persistCheckInWrite(
          text ? 'upsertCheckInNote' : 'deleteCheckInNote',
          text
            ? upsertCheckInNoteRow(date, program, bookingCode, text)
            : deleteCheckInNoteRow(date, program, bookingCode),
        )
      },
      getCheckInGroupGuide: (date, program, bookingCode) =>
        getCheckInGroupGuide(checkInGroupGuides, date, program, bookingCode),
      setCheckInGroupGuide: (date, program, bookingCode, guideName) => {
        setCheckInGroupGuideMap((current) => {
          const next = withCheckInGroupGuide(current, date, program, bookingCode, guideName)
          saveCheckInGroupGuideMap(next)
          return next
        })
        const text = guideName.trim()
        persistCheckInWrite(
          text ? 'upsertCheckInGroupGuide' : 'deleteCheckInGroupGuide',
          text
            ? upsertCheckInGroupGuideRow(date, program, bookingCode, text)
            : deleteCheckInGroupGuideRow(date, program, bookingCode),
        )
      },
      getPickupNoShow: (date, program, bookingCode) =>
        getPaxFromMap(pickupNoShowMap, date, program, bookingCode),
      recordPickupNoShow: (date, program, bookingCode, ns) => {
        if (paxTotal(ns) < 1) return getPaxFromMap(pickupNoShowMap, date, program, bookingCode)
        const snapshot = recordPickupNoShowLocal(date, program, bookingCode, ns)
        setPickupNoShowMap(loadPickupNoShowMap())
        return snapshot
      },
      replacePickupNoShow: (date, program, bookingCode, ns) => {
        const snapshot = replacePickupNoShowLocal(date, program, bookingCode, ns)
        setPickupNoShowMap(loadPickupNoShowMap())
        return snapshot
      },
      getOwnArrival: (date, program, bookingCode) =>
        getPaxFromMap(ownArrivalMap, date, program, bookingCode),
      recordOwnArrival: (date, program, bookingCode, arrived) => {
        if (paxTotal(arrived) < 1) return getPaxFromMap(ownArrivalMap, date, program, bookingCode)
        const snapshot = recordOwnArrivalLocal(date, program, bookingCode, arrived)
        setOwnArrivalMap(loadOwnArrivalMap())
        return snapshot
      },
      replaceOwnArrival: (date, program, bookingCode, arrived) => {
        const snapshot = replaceOwnArrivalLocal(date, program, bookingCode, arrived)
        setOwnArrivalMap(loadOwnArrivalMap())
        return snapshot
      },
      repairPickupMarinaLedgers: (date, program, bookingCode, original, current) => {
        const beforeNs = getPaxFromMap(pickupNoShowMap, date, program, bookingCode)
        const beforeTaxi = getPaxFromMap(ownArrivalMap, date, program, bookingCode)
        const repaired = repairPickupMarinaLedgersLocal(
          date,
          program,
          bookingCode,
          original,
          current,
        )
        if (paxTotal(repaired.ns) !== paxTotal(beforeNs) || !paxEqual(repaired.ns, beforeNs)) {
          setPickupNoShowMap(loadPickupNoShowMap())
        }
        if (
          paxTotal(repaired.taxi) !== paxTotal(beforeTaxi) ||
          !paxEqual(repaired.taxi, beforeTaxi)
        ) {
          setOwnArrivalMap(loadOwnArrivalMap())
        }
        return repaired
      },
      getJobOrderAction: (date, program, bookingCode) =>
        getJobOrderAction(jobOrderActionMap, date, program, bookingCode),
      setJobOrderAction: (date, program, bookingCode, status) => {
        setJobOrderActionMap((current) => {
          const next = withJobOrderAction(current, date, program, bookingCode, status)
          saveJobOrderActionMap(next)
          return next
        })
        persistJobOrderAction(date, program, bookingCode, status)
      },
      getArrangementGroup: (date, program, bookingCode) =>
        getArrangementGroup(arrangementGroupMap, date, program, bookingCode),
      setArrangementGroups: (changes) => {
        if (changes.length === 0) return
        arrangementWritePendingRef.current += 1
        setArrangementGroupMap((current) => {
          let next = current
          for (const change of changes) {
            next = withArrangementGroup(
              next,
              change.date,
              change.program,
              change.bookingCode,
              change.group,
            )
          }
          saveArrangementGroupMap(next)
          return next
        })
        void writeArrangementGroupChanges(changes)
          .catch((error) => {
            console.error('[supabase] save arrangement groups', error)
          })
          .finally(() => {
            arrangementWritePendingRef.current = Math.max(0, arrangementWritePendingRef.current - 1)
          })
      },
      removeCheckInEnrollment: (date, program, bookingCode, enrollmentId) => {
        setCheckInEnrollmentMap((current) => {
          const next = withoutCheckInEnrollment(
            current,
            date,
            program,
            bookingCode,
            enrollmentId,
          )
          saveCheckInEnrollmentMap(next)
          return next
        })
        persistCheckInWrite('deleteCheckInEnrollment', deleteCheckInEnrollment(enrollmentId))
        setCheckInAttendanceMap((current) => {
          if (getCheckInAttendance(current, date, program, bookingCode) !== 'checked') {
            return current
          }
          const booking = bookings.find((item) => item.code === bookingCode)
          const remaining = enrolledSeatCount(
            getCheckInEnrollments(checkInEnrollment, date, program, bookingCode).filter(
              (item) => item.id !== enrollmentId,
            ),
          )
          if (booking && remaining >= totalPassengers(booking)) return current
          const next = withCheckInAttendance(current, date, program, bookingCode, null)
          saveCheckInAttendanceMap(next)
          persistCheckInWrite(
            'deleteCheckInAttendance',
            deleteCheckInAttendanceRow(date, program, bookingCode),
          )
          return next
        })
      },
      trimCheckInEnrollments: (date, program, bookingCode, maxSeats) => {
        trimEnrollmentsNow(date, program, bookingCode, maxSeats)
      },
      recordGuestCheckIn: async (input) => {
        const batch = await recordGuestCheckInsInternal({
          date: input.date,
          program: input.program,
          bookingCode: input.bookingCode,
          scope: input.scope,
          guests: [
            {
              firstName: input.firstName,
              lastName: input.lastName,
              nationality: input.nationality,
              birthday: input.birthday,
              passportNumber: input.passportNumber,
            },
          ],
        })
        if (!batch.ok) return batch
        const enrollment = getCheckInEnrollments(
          // Read from storage — map state may not have flushed yet in this tick.
          loadCheckInEnrollmentMap(),
          input.date,
          input.program,
          input.bookingCode,
        ).at(-1)
        if (!enrollment) {
          return { ok: false, error: 'Check-in saved but could not reload guest details.' }
        }
        return { ok: true, enrollment }
      },
      recordGuestCheckIns: (input) => recordGuestCheckInsInternal(input),
      getDayVehiclePlan,
      getFleetVan,
      resolveVanMeta,
      upsertDriver: (entry) => {
        const cleaned: DriverRosterEntry = {
          name: entry.name.trim(),
          phone: entry.phone.trim(),
          plate: entry.plate.trim(),
        }
        if (!cleaned.name) return
        clearDriverRemoval(cleaned.name)
        setDrivers((current) => {
          const existing = findDriver(current, cleaned.name)
          const merged: DriverRosterEntry = {
            name: existing?.name || cleaned.name,
            phone: cleaned.phone || existing?.phone || '',
            plate: cleaned.plate || existing?.plate || '',
          }
          const key = driverNameKey(merged.name)
          const next = mergeDriverRoster([
            ...current.filter((driver) => driverNameKey(driver.name) !== key),
            merged,
          ])
          saveLocalDrivers(next)
          persistQuietly('upsertDriver', upsertDriverRow(merged))
          return next
        })
      },
      removeDriver: (name) => {
        const cleaned = name.trim()
        if (!cleaned) return
        rememberDriverRemoval(cleaned)
        setDrivers((current) => {
          const existing = findDriver(current, cleaned)
          const key = driverNameKey(existing?.name ?? cleaned)
          const next = current.filter((driver) => driverNameKey(driver.name) !== key)
          saveLocalDrivers(next)
          persistQuietly('deleteDriver', deleteDriverRow(existing?.name ?? cleaned))
          return next
        })
      },
      getBookingClosure,
      isProgramClosed,
      isBookingOpen: (travelDate) => isBookingOpenForDate(bookingCutoffs, travelDate),
      earliestBookableDate: () => earliestBookableTravelDate(bookingCutoffs),
      isCancelOpen: (travelDate) => isCancelOpenForDate(bookingCutoffs, travelDate),
      isLateAmendment: (travelDate) => isLateAmendmentForDate(bookingCutoffs, travelDate),
      isLateFeeTime: (travelDate) => isLateFeeTimeForDate(bookingCutoffs, travelDate),
      updateBookingCutoffs: (patch) => {
        setBookingCutoffs((current) => {
          const next: BookingCutoffSettings = {
            ...current,
            ...patch,
            timezone: DEFAULT_BOOKING_CUTOFFS.timezone,
            bookBeforeDays: normalizeBeforeDays(
              patch.bookBeforeDays ?? current.bookBeforeDays,
            ),
            cancelBeforeDays: normalizeBeforeDays(
              patch.cancelBeforeDays ?? current.cancelBeforeDays,
            ),
            bookUntilTime:
              normalizeCutoffTime(patch.bookUntilTime ?? current.bookUntilTime) ??
              current.bookUntilTime,
            cancelUntilTime:
              normalizeCutoffTime(patch.cancelUntilTime ?? current.cancelUntilTime) ??
              current.cancelUntilTime,
            lateFeeFromTime:
              normalizeCutoffTime(patch.lateFeeFromTime ?? current.lateFeeFromTime) ??
              current.lateFeeFromTime,
            dateChangeFeePerPerson: normalizeDateChangeFee(
              patch.dateChangeFeePerPerson ?? current.dateChangeFeePerPerson,
            ),
          }
          persistSettingsWrite('upsertBookingCutoffs', upsertBookingCutoffs(next))
          return next
        })
      },
      closeBookingForDates: (dates, programs, reason = '') => {
        if (dates.length === 0 || programs.length === 0) return
        const trimmedReason = reason.trim()
        setBookingClosures((current) => {
          const byKey = new Map(
            current.map((item) => [bookingClosureKey(item.date, item.program), item]),
          )
          const touched: BookingClosure[] = []
          for (const date of dates) {
            for (const program of programs) {
              const next: BookingClosure = { date, program, reason: trimmedReason }
              byKey.set(bookingClosureKey(date, program), next)
              touched.push(next)
            }
          }
          persistSettingsWrite('upsertBookingClosures', upsertBookingClosures(touched))
          return Array.from(byKey.values()).sort((a, b) =>
            a.date === b.date
              ? a.program.localeCompare(b.program)
              : a.date.localeCompare(b.date),
          )
        })
      },
      openBookingForDates: (dates, programs) => {
        if (dates.length === 0 || programs.length === 0) return
        const toRemove = dates.flatMap((date) =>
          programs.map((program) => ({ date, program })),
        )
        setBookingClosures((current) => {
          const removeKeys = new Set(
            toRemove.map((item) => bookingClosureKey(item.date, item.program)),
          )
          persistSettingsWrite('deleteBookingClosures', deleteBookingClosures(toRemove))
          return current.filter(
            (item) => !removeKeys.has(bookingClosureKey(item.date, item.program)),
          )
        })
      },
      addBooking: async (input, options) => {
        const agent = agents.find((item) => item.slug === input.agentSlug)
        if (agent?.status === 'Inactive' && !options?.bypassCutoff) {
          return { ok: false, error: 'This agent is inactive and cannot create bookings.' }
        }

        if (!options?.bypassCutoff && !isBookingOpenForDate(bookingCutoffs, input.date)) {
          return { ok: false, error: bookingClosedMessage(bookingCutoffs, input.date) }
        }

        const closure = getBookingClosure(input.date, input.program)
        if (closure && !options?.bypassCutoff) {
          return {
            ok: false,
            error: closure.reason
              ? `Booking closed for ${input.program} on this date — ${closure.reason}`
              : `Booking closed for ${input.program} on this date.`,
          }
        }

        const pax = totalPassengers(input)
        const room = await seatsFor(input.date, input.program)
        if (pax > room.seatsLeft) {
          return {
            ok: false,
            error:
              room.seatsLeft === 0
                ? `${input.program} is sold out on this date (${room.capacity} seats).`
                : `Only ${room.seatsLeft} seat${room.seatsLeft === 1 ? '' : 's'} left for ${input.program} on this date (capacity ${room.capacity}).`,
          }
        }

        // The database allocates the number from every booking in the month.
        // A partner cannot see other agents' codes, so a local max would collide.
        let code: string
        try {
          code = await allocateBookingCode(input.program, input.date)
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Could not assign a booking number.'
          return { ok: false, error: message }
        }
        const noTransfer = isNoTransfer(input.pickupZone)
        const privateZone = isPrivateTransferZone(input.pickupZone)
        const zone = zones.find((item) => item.name === input.pickupZone)
        const pending =
          privateZone || (!noTransfer && (zone?.pending ?? input.pickupZone === 'Other'))
        const pickupTime = noTransfer
          ? NO_TRANSFER_TIME
          : privateZone
            ? 'Awaiting pickup time'
            : (input.pickupTime ?? (pending ? 'Awaiting pickup time' : getZoneTime(input.pickupZone)))
        const matchedHotel = hotels.find(
          (hotel) =>
            hotel.name.toLowerCase() === (input.pickupHotel ?? '').trim().toLowerCase(),
        )
        const transferExtraCharge = privateZone
          ? ''
          : input.transferExtraCharge?.trim() ||
            matchedHotel?.extraChargeTransfer?.trim() ||
            ''
        const originDate = options?.movedFrom?.date
        const staffMove = Boolean(originDate) && options?.actor?.role !== 'agent'
        const policyFee = prebuyNoShowMoveFee(input, bookingCutoffs.dateChangeFeePerPerson)
        const trackedMove = options?.moveFee !== undefined
        const typedFee = Math.max(0, Math.floor(options?.moveFee ?? 0))
        const originLate = originDate
          ? isLateFeeTimeForDate(bookingCutoffs, originDate)
          : false
        const requestedVehicle =
          privateZone && isPrivateTransferVehicle(input.privateTransferVehicle)
            ? input.privateTransferVehicle
            : ''
        const booking: Booking = {
          ...input,
          agentRef: input.agentRef?.trim() ?? '',
          roomNumber: input.roomNumber?.trim() ?? '',
          note: input.note?.trim() ?? '',
          cashOnTour: input.cashOnTour?.trim() ?? '',
          transferExtraCharge,
          ...emptyPrivateTransferFields(),
          ...(requestedVehicle
            ? {
                privateTransferVehicle: requestedVehicle,
                privateTransferPrice: privateTransferPriceFor(requestedVehicle),
              }
            : {}),
          code,
          pickupTime,
          status: pending ? 'Pending Pickup Time' : 'Confirmed',
          // Marina move: the typed extra charge is explicit. A staff move with no typed
          // fee follows the cutoff — free before lateFeeFromTime, per-person fee after.
          lateChangeFee: staffMove
            ? trackedMove
              ? typedFee
              : originLate
                ? policyFee
                : 0
            : Math.max(0, Math.floor(options?.moveFee ?? 0)),
          lateDateChange: false,
          noShowDateMove:
            options?.noShowDateMove === true || (staffMove && (trackedMove || originLate)),
          movedFrom: options?.movedFrom ?? null,
        }
        setBookings((current) => [booking, ...current])
        const createdActor =
          options?.actor ?? {
            role: 'agent',
            name: booking.agentName,
            slug: booking.agentSlug,
          }
        const createdSummary = `Created for ${booking.date} · ${booking.program} · ${totalPassengers(booking)} pax`
        const triedCodes = new Set<string>([code])
        let failedCode = code
        const savePromise = (async () => {
          let current = booking
          for (let attempt = 0; attempt < 4; attempt++) {
            triedCodes.add(current.code)
            failedCode = current.code
            try {
              await insertBooking(current)
              return current
            } catch (error) {
              const message = error instanceof Error ? error.message : String(error)
              const duplicate = /duplicate key|unique constraint|bookings_pkey|23505/i.test(message)
              if (!duplicate || attempt === 3) throw error
              bookingCodeStemLoadedRef.current.delete(
                bookingCodeStem(current.program, current.date),
              )
              const nextCode = await allocateBookingCode(current.program, current.date)
              const previous = current.code
              current = { ...current, code: nextCode }
              setBookings((rows) => rows.map((row) => (row.code === previous ? current : row)))
            }
          }
          return current
        })()
        persistBookingWrite(
          'insertBooking',
          savePromise.then((saved) => {
            logBookingEvent(saved.code, 'created', createdSummary, createdActor)
          }),
        )
        try {
          const saved = await savePromise
          adjustSeatUsage(saved.date, saved.program, totalPassengers(saved))
          return { ok: true, booking: saved }
        } catch (error) {
          setBookings((rows) => rows.filter((row) => !triedCodes.has(row.code)))
          const raw = error instanceof Error ? error.message : 'Failed to save booking to Supabase'
          const seat = bookingWriteError(error, raw)
          const friendly = /sold out|seat left|seats left/i.test(seat)
          return {
            ok: false,
            error: friendly ? seat : `Booking ${failedCode} was not saved: ${raw}`,
          }
        }
      },
      cancelBooking: (code, options) => {
        const existing = bookings.find((booking) => booking.code === code)
        if (!existing || existing.status === 'Cancelled') {
          return { ok: false, error: 'Booking not found or already cancelled.' }
        }
        const blocked = agentModifyBlocked(existing, options)
        if (blocked) return { ok: false, error: blocked }

        const lateCancel =
          options?.lateCancel !== undefined
            ? options.lateCancel
            : isLateFeeTimeForDate(bookingCutoffs, existing.date)
        const cancelFee =
          options?.cancelFee !== undefined
            ? Math.max(0, Math.floor(options.cancelFee))
            : existing.cancelFee
        setBookings((current) =>
          current.map((booking) =>
            booking.code === code
              ? { ...booking, status: 'Cancelled', lateCancel, cancelFee }
              : booking,
          ),
        )
        adjustSeatUsage(existing.date, existing.program, -totalPassengers(existing))
        const cancelledSummary = lateCancel
          ? cancelFee !== undefined
            ? `Cancelled · charge ${cancelFee.toLocaleString('en-US')} THB · was ${existing.date}`
            : `Cancelled after ${bookingCutoffs.lateFeeFromTime} · full price charged (no refund) · was ${existing.date}`
          : `Cancelled · no cancel charge · was ${existing.date}`
        persistBookingWrite(
          'updateBookingStatus',
          updateBookingStatus(code, 'Cancelled', { lateCancel, cancelFee }).then(() => {
            logBookingEvent(code, 'cancelled', cancelledSummary, options?.actor)
          }),
        )
        void removeNationalParkFeeFromInvoices([code]).catch((error) => {
          console.warn('[invoice] national park fee was not removed after cancel', error)
        })

        upsertPlan(existing.date, existing.program, (plan) => {
          if (!(code in plan.assignments)) return plan
          const assignments = { ...plan.assignments }
          delete assignments[code]
          return { ...plan, assignments }
        })

        upsertVehiclePlan(existing.date, existing.program, (plan) => {
          if (!(code in plan.assignments)) return plan
          const assignments = { ...plan.assignments }
          delete assignments[code]
          return { ...plan, assignments }
        })

        return { ok: true }
      },
      changeBookingDate: async (code, newDate, options) => {
        const existing = bookings.find((booking) => booking.code === code)
        if (!existing || existing.status === 'Cancelled') {
          return { ok: false, error: 'Booking not found or already cancelled.' }
        }

        const trimmedDate = newDate.trim()
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
          return { ok: false, error: 'Choose a valid travel date.' }
        }
        if (trimmedDate === existing.date) {
          return { ok: false, error: 'Pick a different travel date.' }
        }

        // Same window as cancel: agents may only change while cancel is still open and day is not admin-closed.
        const blocked = agentModifyBlocked(existing, options)
        if (blocked) return { ok: false, error: blocked }

        if (!options?.bypassCutoff && !isBookingOpenForDate(bookingCutoffs, trimmedDate)) {
          return { ok: false, error: bookingClosedMessage(bookingCutoffs, trimmedDate) }
        }

        const closure = getBookingClosure(trimmedDate, existing.program)
        if (closure && !options?.bypassCutoff) {
          return {
            ok: false,
            error: closure.reason
              ? `Booking closed for ${existing.program} on the new date — ${closure.reason}`
              : `Booking closed for ${existing.program} on the new date.`,
          }
        }

        const pax = totalPassengers(existing)
        const room = await seatsFor(trimmedDate, existing.program)
        if (pax > room.seatsLeft) {
          return {
            ok: false,
            error:
              room.seatsLeft === 0
                ? `${existing.program} is sold out on ${trimmedDate} (${room.capacity} seats).`
                : `Only ${room.seatsLeft} seat${room.seatsLeft === 1 ? '' : 's'} left for ${existing.program} on ${trimmedDate}.`,
          }
        }

        const oldDate = existing.date
        const program = existing.program
        // Marina check-in passes moveFee. That amount is the caller's extra charge.
        // Every other date change — admin or agent — follows the saved cutoff.
        // bypassCutoff only lets admin act after the window closes; it does not waive the fee.
        const marinaMove = options?.moveFee !== undefined
        const typedFee = Math.max(0, Math.floor(options?.moveFee ?? 0))
        const inLateFeeWindow = isLateFeeTimeForDate(bookingCutoffs, oldDate)
        const chargeLateDateChange = marinaMove
          ? false
          : options?.lateDateChange !== undefined
            ? options.lateDateChange
            : options?.lateChangeFee !== undefined
              ? options.lateChangeFee > 0
              : inLateFeeWindow
        const nextLateDateChange = marinaMove
          ? false
          : existing.lateDateChange === true || chargeLateDateChange
        const nextNoShowDateMove = marinaMove ? true : existing.noShowDateMove === true
        const movedFrom = marinaMove ? { code, date: oldDate } : null
        const dateChangedSummary = marinaMove
          ? `Date changed ${oldDate} → ${trimmedDate} · head use stays on ${oldDate} · change-date fee ${typedFee.toLocaleString('en-US')} THB on ${trimmedDate}`
          : chargeLateDateChange
            ? `Date changed ${oldDate} → ${trimmedDate} · late change · full charge (Invoice) / head deduct (Prebuy)`
            : options?.lateDateChange === false && inLateFeeWindow
              ? `Date changed ${oldDate} → ${trimmedDate} · late change waived`
              : `Date changed ${oldDate} → ${trimmedDate}`
        try {
          await updateBookingDate(code, trimmedDate, {
            lateDateChange: nextLateDateChange,
            noShowDateMove: nextNoShowDateMove,
            ...(marinaMove && movedFrom
              ? { lateChangeFee: typedFee, movedFrom }
              : {}),
          })
        } catch (error) {
          return { ok: false, error: bookingWriteError(error, 'Could not change the travel date.') }
        }
        setBookings((current) =>
          current.map((booking) =>
            booking.code === code
              ? {
                  ...booking,
                  date: trimmedDate,
                  lateDateChange: nextLateDateChange,
                  noShowDateMove: nextNoShowDateMove,
                  ...(marinaMove
                    ? { lateChangeFee: typedFee, movedFrom }
                    : {}),
                }
              : booking,
          ),
        )
        adjustSeatUsage(oldDate, program, -pax)
        adjustSeatUsage(trimmedDate, program, pax)
        logBookingEvent(code, 'date_changed', dateChangedSummary, options?.actor)

        const boatAssignment = getDayBoatPlan(oldDate, program).assignments[code]
        const vanAssignment = getDayVehiclePlan(oldDate, program).assignments[code]
        upsertPlan(oldDate, program, (plan) => {
          if (!(code in plan.assignments)) return plan
          const assignments = { ...plan.assignments }
          delete assignments[code]
          return { ...plan, assignments }
        })
        upsertVehiclePlan(oldDate, program, (plan) => {
          if (!(code in plan.assignments)) return plan
          const assignments = { ...plan.assignments }
          delete assignments[code]
          return { ...plan, assignments }
        })
        if (boatAssignment !== undefined) {
          upsertPlan(trimmedDate, program, (plan) => ({
            ...plan,
            assignments: { ...plan.assignments, [code]: boatAssignment },
          }))
        }
        if (vanAssignment !== undefined) {
          upsertVehiclePlan(trimmedDate, program, (plan) => ({
            ...plan,
            assignments: { ...plan.assignments, [code]: vanAssignment },
          }))
        }

        relocateBookingDayData(oldDate, trimmedDate, program, code)

        return { ok: true }
      },
      rebookBooking: async (code, newDate, options) => {
        const existing = bookings.find((booking) => booking.code === code)
        if (!existing) {
          return { ok: false, error: 'Booking not found.' }
        }
        if (existing.status !== 'Cancelled') {
          return { ok: false, error: 'Only cancelled bookings can be rebooked.' }
        }
        const agent = agents.find((item) => item.slug === existing.agentSlug)
        if (agent?.status === 'Inactive' && !options?.bypassCutoff) {
          return { ok: false, error: 'This agent is inactive and cannot create bookings.' }
        }

        const trimmedDate = newDate.trim()
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
          return { ok: false, error: 'Choose a valid travel date.' }
        }

        if (!options?.bypassCutoff && !isBookingOpenForDate(bookingCutoffs, trimmedDate)) {
          return { ok: false, error: bookingClosedMessage(bookingCutoffs, trimmedDate) }
        }

        const closure = getBookingClosure(trimmedDate, existing.program)
        if (closure && !options?.bypassCutoff) {
          return {
            ok: false,
            error: closure.reason
              ? `Booking closed for ${existing.program} on this date — ${closure.reason}`
              : `Booking closed for ${existing.program} on this date.`,
          }
        }

        const pax = totalPassengers(existing)
        const room = await seatsFor(trimmedDate, existing.program)
        if (pax > room.seatsLeft) {
          return {
            ok: false,
            error:
              room.seatsLeft === 0
                ? `${existing.program} is sold out on this date (${room.capacity} seats).`
                : `Only ${room.seatsLeft} seat${room.seatsLeft === 1 ? '' : 's'} left for ${existing.program} on this date (capacity ${room.capacity}).`,
          }
        }

        const noTransfer = isNoTransfer(existing.pickupZone)
        const privateZone = isPrivateTransferZone(existing.pickupZone)
        const zone = zones.find((item) => item.name === existing.pickupZone)
        const awaiting =
          !existing.pickupTime ||
          existing.pickupTime.toLowerCase().includes('awaiting')
        const pending =
          !noTransfer &&
          awaiting &&
          (privateZone || (zone?.pending ?? existing.pickupZone === 'Other'))
        const nextStatus = pending ? ('Pending Pickup Time' as const) : ('Confirmed' as const)
        const rebookedSummary = `Rebooked to ${trimmedDate} · ${nextStatus}`
        try {
          await updateBookingRebook(code, trimmedDate, nextStatus)
        } catch (error) {
          return { ok: false, error: bookingWriteError(error, 'Could not rebook this booking.') }
        }
        setBookings((current) =>
          current.map((booking) =>
            booking.code === code
              ? { ...booking, date: trimmedDate, status: nextStatus }
              : booking,
          ),
        )
        adjustSeatUsage(trimmedDate, existing.program, pax)
        logBookingEvent(code, 'rebooked', rebookedSummary, options?.actor)
        relocateBookingDayData(existing.date, trimmedDate, existing.program, code)

        return { ok: true }
      },
      updateBookingDetails: async (code, patch, options) => {
        const existing = bookings.find((booking) => booking.code === code)
        if (!existing || existing.status === 'Cancelled') {
          return { ok: false, error: 'Booking not found or already cancelled.' }
        }
        const blocked = agentModifyBlocked(existing, options)
        if (blocked) return { ok: false, error: blocked }

        const nextPickupZone =
          patch.pickupZone !== undefined ? patch.pickupZone.trim() : existing.pickupZone
        if (!nextPickupZone) return { ok: false, error: 'Choose a pickup option.' }

        const next: Booking = {
          ...existing,
          leadGuest: patch.leadGuest !== undefined ? patch.leadGuest.trim() : existing.leadGuest,
          adults: patch.adults ?? existing.adults,
          children: patch.children ?? existing.children,
          infants: patch.infants ?? existing.infants,
          tourLeaders: patch.tourLeaders ?? existing.tourLeaders,
          pickupZone: nextPickupZone,
          pickupHotel:
            patch.pickupHotel !== undefined ? patch.pickupHotel.trim() : existing.pickupHotel,
          roomNumber:
            patch.roomNumber !== undefined ? patch.roomNumber.trim() : existing.roomNumber,
          note: patch.note !== undefined ? patch.note.trim() : existing.note,
          cashOnTour:
            patch.cashOnTour !== undefined ? patch.cashOnTour.trim() : existing.cashOnTour,
          agentRef: patch.agentRef !== undefined ? patch.agentRef.trim() : existing.agentRef,
          parkFee: patch.parkFee ?? existing.parkFee,
          canoe: patch.canoe !== undefined ? patch.canoe : existing.canoe,
          transferExtraCharge:
            patch.transferExtraCharge !== undefined
              ? patch.transferExtraCharge.trim()
              : existing.transferExtraCharge,
          privateTransferVehicle:
            patch.privateTransferVehicle !== undefined
              ? patch.privateTransferVehicle
              : existing.privateTransferVehicle,
          privateTransferPrice:
            patch.privateTransferPrice !== undefined
              ? patch.privateTransferPrice.trim()
              : existing.privateTransferPrice,
          privateDriverName:
            patch.privateDriverName !== undefined
              ? patch.privateDriverName.trim()
              : existing.privateDriverName,
          privateDriverPhone:
            patch.privateDriverPhone !== undefined
              ? patch.privateDriverPhone.trim()
              : existing.privateDriverPhone,
        }

        const noTransfer = isNoTransfer(next.pickupZone)
        const privateTransfer = isPrivateTransfer(next)

        if (noTransfer) {
          // Keep hotel/room when set — van board shows hotel name on No Transfer cards.
          next.pickupTime = NO_TRANSFER_TIME
          next.transferExtraCharge = ''
          Object.assign(next, emptyPrivateTransferFields())
          next.status = 'Confirmed'
        } else if (privateTransfer) {
          const area =
            privateTransferAreaName(next.pickupZone) ||
            privateTransferAreaName(existing.pickupZone)
          next.pickupZone = area ? formatPrivateTransferZone(area) : PRIVATE_TRANSFER_ZONE
          next.transferExtraCharge = ''
          const vehicle = isPrivateTransferVehicle(next.privateTransferVehicle)
            ? next.privateTransferVehicle
            : null
          if (!vehicle) {
            // Agent request: zone is set, admin confirms the pickup time later.
            Object.assign(next, emptyPrivateTransferFields())
            const pickupOverride =
              patch.pickupTime !== undefined ? patch.pickupTime.trim() : next.pickupTime.trim()
            if (!pickupOverride || pickupOverride.toLowerCase().includes('awaiting')) {
              next.pickupTime = 'Awaiting pickup time'
              next.status = 'Pending Pickup Time'
            } else {
              next.pickupTime = pickupOverride
              next.status = 'Confirmed'
            }
          } else {
            next.privateTransferVehicle = vehicle
            next.privateTransferPrice = privateTransferPriceFor(vehicle)
            const pickupOverride =
              patch.pickupTime !== undefined ? patch.pickupTime.trim() : next.pickupTime.trim()
            if (!pickupOverride || pickupOverride.toLowerCase().includes('awaiting')) {
              next.pickupTime = 'Awaiting pickup time'
              next.status = 'Pending Pickup Time'
            } else {
              next.pickupTime = pickupOverride
              next.status = 'Confirmed'
            }
          }
        } else {
          Object.assign(next, emptyPrivateTransferFields())
          if (!zones.some((zone) => zone.name === next.pickupZone)) {
            return { ok: false, error: 'Choose a valid pickup zone.' }
          }
          const zone = zones.find((item) => item.name === next.pickupZone)
          const awaiting =
            !next.pickupTime ||
            next.pickupTime.toLowerCase().includes('awaiting') ||
            isNoTransfer(existing.pickupZone) ||
            isPrivateTransfer(existing) ||
            next.pickupZone !== existing.pickupZone
          const pending = zone?.pending ?? next.pickupZone === 'Other'
          if (patch.pickupTime !== undefined && patch.pickupTime.trim()) {
            next.pickupTime = patch.pickupTime.trim()
          } else if (awaiting || next.pickupZone !== existing.pickupZone) {
            next.pickupTime = pending
              ? 'Awaiting pickup time'
              : getZoneTime(next.pickupZone)
          }
          next.status =
            next.pickupTime.toLowerCase().includes('awaiting') || pending
              ? 'Pending Pickup Time'
              : 'Confirmed'
          if (patch.transferExtraCharge === undefined) {
            const matchedHotel = next.pickupHotel
              ? hotels.find(
                  (hotel) => hotel.name.toLowerCase() === next.pickupHotel.toLowerCase(),
                )
              : undefined
            next.transferExtraCharge = matchedHotel?.extraChargeTransfer.trim() ?? ''
          }
        }

        if (!next.leadGuest) return { ok: false, error: 'Enter the guest name.' }
        const newPax = totalPassengers(next)
        if (newPax < 1) return { ok: false, error: 'At least 1 passenger is required.' }

        // Keep the booking as originally booked. Marina no-show / own arrival (`opsAdjust`) only
        // change the LIVE counts; a real amendment (admin/agent edit) moves the original too.
        const livePaxChanged =
          next.adults !== existing.adults ||
          next.children !== existing.children ||
          next.infants !== existing.infants ||
          next.tourLeaders !== existing.tourLeaders
        if (livePaxChanged) {
          const prior = bookedPaxOf(existing)
          // Raising a count first refills guests marked no-show (live below original); only the
          // part above the original grows it. Lowering a count is an amendment of the original.
          const amend = (before: number, live: number, after: number) =>
            after > live ? Math.max(before, after) : before + (after - live)
          const proposed = options?.opsAdjust
            ? prior
            : {
                adults: amend(prior.adults, existing.adults, next.adults),
                children: amend(prior.children, existing.children, next.children),
                infants: amend(prior.infants, existing.infants, next.infants),
                tourLeaders: amend(prior.tourLeaders, existing.tourLeaders, next.tourLeaders),
              }
          const original = {
            adults: Math.max(next.adults, proposed.adults),
            children: Math.max(next.children, proposed.children),
            infants: Math.max(next.infants, proposed.infants),
            tourLeaders: Math.max(next.tourLeaders, proposed.tourLeaders),
          }
          const sameAsLive =
            original.adults === next.adults &&
            original.children === next.children &&
            original.infants === next.infants &&
            original.tourLeaders === next.tourLeaders
          next.originalPax = sameAsLive ? null : original
        }

        // Guests moved to another date from marina check-in: remember them on this booking so it
        // keeps the original count ("7>3") and is billed only for who stays.
        const movedOutNow = options?.movedOut
        const writeMovedOut = Boolean(movedOutNow)
        if (movedOutNow) {
          const prev = existing.movedOutPax
          next.movedOutPax = {
            adults: (prev?.adults ?? 0) + movedOutNow.adults,
            children: (prev?.children ?? 0) + movedOutNow.children,
            infants: (prev?.infants ?? 0) + movedOutNow.infants,
            tourLeaders: (prev?.tourLeaders ?? 0) + movedOutNow.tourLeaders,
          }
        }

        const oldPax = totalPassengers(existing)
        const delta = newPax - oldPax
        if (delta > 0) {
          const room = await seatsFor(existing.date, existing.program)
          if (delta > room.seatsLeft) {
            return {
              ok: false,
              error:
                room.seatsLeft === 0
                  ? `No seats left to add guests on this date (capacity ${room.capacity}).`
                  : `Only ${room.seatsLeft} seat${room.seatsLeft === 1 ? '' : 's'} left — cannot add ${delta} more.`,
            }
          }
        }

        const changes: string[] = []
        if (next.leadGuest !== existing.leadGuest) changes.push('guest')
        if (
          next.adults !== existing.adults ||
          next.children !== existing.children ||
          next.infants !== existing.infants ||
          next.tourLeaders !== existing.tourLeaders
        ) {
          changes.push(
            newPax !== oldPax
              ? `pax ${oldPax}→${newPax}`
              : `pax mix ${existing.adults}AD/${existing.children}CH→${next.adults}AD/${next.children}CH`,
          )
        }
        if (movedOutNow) {
          const movedCount =
            movedOutNow.adults + movedOutNow.children + movedOutNow.infants + movedOutNow.tourLeaders
          changes.push(`${movedCount} guest${movedCount === 1 ? '' : 's'} moved to another date`)
        }
        if (next.pickupZone !== existing.pickupZone) {
          changes.push(
            isNoTransfer(next.pickupZone)
              ? 'no transfer'
              : isPrivateTransfer(next)
                ? 'private transfer'
                : isNoTransfer(existing.pickupZone) || isPrivateTransfer(existing)
                  ? 'add transfer'
                  : 'pickup zone',
          )
        }
        if (next.pickupHotel !== existing.pickupHotel) changes.push('hotel')
        if (next.roomNumber !== existing.roomNumber) changes.push('room')
        if (next.pickupTime !== existing.pickupTime) changes.push('pickup time')
        if (next.privateTransferVehicle !== existing.privateTransferVehicle) {
          changes.push('private vehicle')
        }
        if (next.privateDriverName !== existing.privateDriverName) changes.push('private driver')
        if (next.note !== existing.note) changes.push('note')
        if (next.cashOnTour !== existing.cashOnTour) changes.push('cash on tour')
        if (next.agentRef !== existing.agentRef) changes.push('voucher number')
        if (next.parkFee !== existing.parkFee) changes.push('park fee')
        if (next.canoe !== existing.canoe) changes.push('canoe')

        const lateFeeWindow = isLateFeeTimeForDate(bookingCutoffs, existing.date)
        const removedAdults = Math.max(0, existing.adults - next.adults)
        const removedChildren = Math.max(0, existing.children - next.children)
        const removedChargeable = removedAdults + removedChildren
        const extraFee =
          options?.lateChangeFee !== undefined
            ? Math.max(0, Math.floor(options.lateChangeFee))
            : lateFeeWindow && removedChargeable > 0
              ? removedChargeable * bookingCutoffs.dateChangeFeePerPerson
              : 0
        if (extraFee > 0) {
          next.lateChangeFee = (existing.lateChangeFee ?? 0) + extraFee
          // Keep reduce-fee distinct from Change date (sticky flag stays as-is, never undefined).
          next.lateDateChange = existing.lateDateChange === true
          changes.push(
            `extra charge ${formatThbAmount(extraFee)} (reduce ${removedAdults} AD + ${removedChildren} CH × ${formatThbAmount(bookingCutoffs.dateChangeFeePerPerson)})`,
          )
        } else if (options?.lateChangeFee === 0 && options.bypassCutoff) {
          changes.push('extra charge waived')
        }

        if (changes.length === 0) return { ok: false, error: 'No changes to save.' }

        try {
          await updateBookingDetails(next, { writeOriginalPax: livePaxChanged, writeMovedOut })
        } catch (error) {
          return { ok: false, error: bookingWriteError(error, 'Could not save this booking.') }
        }
        setBookings((current) =>
          current.map((booking) => (booking.code === code ? next : booking)),
        )
        adjustSeatUsage(existing.date, existing.program, delta)
        const detailsEditedSummary = `Updated ${changes.join(', ')}`
        logBookingEvent(code, 'details_edited', detailsEditedSummary, options?.actor)
        if (next.pickupZone !== existing.pickupZone || next.pickupHotel !== existing.pickupHotel) {
          upsertVehiclePlan(existing.date, existing.program, (plan) => {
            if (!(code in plan.assignments)) return plan
            const assignments = { ...plan.assignments }
            delete assignments[code]
            return { ...plan, assignments }
          })
        }
        if (newPax < oldPax) {
          trimEnrollmentsNow(existing.date, existing.program, code, newPax)
          upsertVehiclePlan(existing.date, existing.program, (plan) => {
            const legs = plan.assignments[code]
            if (!legs) return plan
            const nextLegs = rescaleVanAssignmentToPax(legs, newPax)
            const assignments = { ...plan.assignments }
            if (!nextLegs) delete assignments[code]
            else assignments[code] = nextLegs
            return { ...plan, assignments }
          })
          upsertPlan(existing.date, existing.program, (plan) => {
            const current = plan.assignments[code]
            if (current == null) return plan
            const nextAssign = rescaleBoatAssignmentToPax(current, newPax)
            const assignments = { ...plan.assignments }
            if (nextAssign == null) delete assignments[code]
            else assignments[code] = nextAssign
            return { ...plan, assignments }
          })
        }
        return { ok: true, booking: next }
      },
      setBookingPickupTime: (code, pickupTime, options) => {
        const existing = bookings.find((booking) => booking.code === code)
        if (!existing || existing.status === 'Cancelled') {
          return { ok: false, error: 'Booking not found or already cancelled.' }
        }
        if (isNoTransfer(existing.pickupZone)) {
          return { ok: false, error: 'No Transfer bookings do not need a pickup time.' }
        }
        const trimmed = pickupTime.trim()
        if (!trimmed) return { ok: false, error: 'Enter a pickup time.' }

        setBookings((current) =>
          current.map((booking) =>
            booking.code === code
              ? { ...booking, pickupTime: trimmed, status: 'Confirmed' }
              : booking,
          ),
        )
        persistBookingWrite(
          'updateBookingPickup',
          updateBookingPickup(code, trimmed, 'Confirmed').then(() => {
            logBookingEvent(code, 'pickup_set', `Pickup time set to ${trimmed}`, options?.actor)
          }),
        )
        return { ok: true }
      },
      getBookingHistory: (code) => bookingEventsByCode[code] ?? [],
      loadBookingHistory: async (code) => {
        try {
          const events = await fetchBookingEvents(code)
          setBookingEventsByCode((current) => ({ ...current, [code]: events }))
          return events
        } catch (error) {
          console.error('[portal] load booking history failed', error)
          return bookingEventsByCode[code] ?? []
        }
      },
      updateZoneTime: (name, time) => {
        const existingZone = zones.find((zone) => zone.name === name)
        const oldTime = existingZone?.time?.trim() ?? ''
        const nextTime = time.trim()
        setZones((current) => {
          const next = current.map((zone) =>
            zone.name === name && !zone.pending ? { ...zone, time: nextTime } : zone,
          )
          const updated = next.find((zone) => zone.name === name)
          if (updated) {
            const sortOrder = next.findIndex((zone) => zone.name === name) * 10 + 10
            persistQuietly('upsertZone', upsertZone(updated, sortOrder))
          }
          return next
        })
        if (!existingZone || existingZone.pending || !oldTime || oldTime === nextTime) return
        setBookings((current) =>
          current.map((booking) => {
            if (!isActiveBooking(booking) || booking.pickupZone !== name) return booking
            if (isNoTransfer(booking.pickupZone) || isPrivateTransfer(booking)) return booking
            if (booking.pickupTime.toLowerCase().includes('awaiting')) return booking
            if (booking.pickupTime.trim() !== oldTime) return booking
            persistBookingWrite(
              'updateBookingPickup',
              updateBookingPickup(booking.code, nextTime, booking.status),
            )
            return { ...booking, pickupTime: nextTime }
          }),
        )
      },
      addZone: (name, time) => {
        const trimmedName = name.trim().replace(/\s+/g, ' ')
        const trimmedTime = time.trim()
        if (!trimmedName) return 'Enter a zone name.'
        if (!trimmedTime) return 'Enter a pickup time.'
        if (isNoTransfer(trimmedName)) {
          return 'No Transfer is a built-in booking option, not a pickup zone.'
        }
        const exists = zones.some(
          (zone) => zone.name.toLowerCase() === trimmedName.toLowerCase(),
        )
        if (exists) return 'This zone already exists.'
        const nextZone: PickupZone = { name: trimmedName, time: trimmedTime, pending: false }
        setZones((current) => {
          const otherIndex = current.findIndex((zone) => zone.name === 'Other' || zone.pending)
          const next =
            otherIndex === -1
              ? [...current, nextZone]
              : [...current.slice(0, otherIndex), nextZone, ...current.slice(otherIndex)]
          const sortOrder = next.findIndex((zone) => zone.name === trimmedName) * 10 + 10
          persistQuietly('upsertZone', upsertZone(nextZone, sortOrder))
          return next
        })
        return null
      },
      removeZone: (name) => {
        if (isCorePickupZone(name)) return
        setZones((current) => current.filter((zone) => zone.name !== name))
        const fallback: PickupZoneName | null = zones.some(
          (zone) => zone.name === 'Other' && zone.name !== name,
        )
          ? 'Other'
          : null
        const moved = hotels.filter((hotel) => hotel.zoneName === name)
        setHotels((current) =>
          current.map((hotel) =>
            hotel.zoneName === name ? { ...hotel, zoneName: fallback } : hotel,
          ),
        )
        for (const hotel of moved) {
          persistQuietly('upsertHotel', upsertHotel({ ...hotel, zoneName: fallback }))
        }
        persistQuietly('deleteZone', deleteZone(name))
      },
      addHotel: (name, zoneName, extraChargeTransfer) => {
        const trimmedName = name.trim().replace(/\s+/g, ' ')
        if (!trimmedName) return 'Enter a hotel name.'
        const duplicate = hotels.some(
          (hotel) => hotel.name.toLowerCase() === trimmedName.toLowerCase(),
        )
        if (duplicate) return 'This hotel already exists.'
        if (zoneName && !zones.some((zone) => zone.name === zoneName)) {
          return 'Select a valid pickup zone.'
        }
        const assignedZone =
          zoneName || (zones.some((zone) => zone.name === 'Other') ? 'Other' : null)
        const note = (extraChargeTransfer ?? '').trim()
        const hotel: Hotel = {
          id: crypto.randomUUID(),
          name: trimmedName,
          zoneName: assignedZone,
          active: true,
          extraChargeTransfer: note,
        }
        setHotels((current) =>
          [...current, hotel].sort((a, b) => a.name.localeCompare(b.name)),
        )
        persistQuietly('upsertHotel', upsertHotel(hotel))
        return null
      },
      updateHotel: (id, name, zoneName, extraChargeTransfer) => {
        const trimmedName = name.trim().replace(/\s+/g, ' ')
        if (!trimmedName) return 'Enter a hotel name.'
        const duplicate = hotels.some(
          (hotel) =>
            hotel.id !== id && hotel.name.toLowerCase() === trimmedName.toLowerCase(),
        )
        if (duplicate) return 'This hotel already exists.'
        if (zoneName && !zones.some((zone) => zone.name === zoneName)) {
          return 'Select a valid pickup zone.'
        }
        const assignedZone =
          zoneName || (zones.some((zone) => zone.name === 'Other') ? 'Other' : null)
        const existing = hotels.find((hotel) => hotel.id === id)
        if (!existing) return 'Hotel not found.'
        const note = (extraChargeTransfer ?? existing.extraChargeTransfer).trim()
        const updated: Hotel = {
          ...existing,
          name: trimmedName,
          zoneName: assignedZone,
          extraChargeTransfer: note,
        }
        setHotels((current) =>
          current
            .map((hotel) => (hotel.id === id ? updated : hotel))
            .sort((a, b) => a.name.localeCompare(b.name)),
        )
        persistQuietly('upsertHotel', upsertHotel(updated))
        const nameChanged = existing.name !== trimmedName
        const extraChanged = existing.extraChargeTransfer.trim() !== note
        if (nameChanged || extraChanged) {
          setBookings((current) =>
            current.map((booking) => {
              if (!isActiveBooking(booking)) return booking
              const matches =
                booking.pickupHotel.toLowerCase() === existing.name.toLowerCase() ||
                booking.pickupHotel.toLowerCase() === trimmedName.toLowerCase()
              if (!matches) return booking
              const nextBooking: Booking = {
                ...booking,
                pickupHotel: nameChanged ? trimmedName : booking.pickupHotel,
                transferExtraCharge: extraChanged ? note : booking.transferExtraCharge,
              }
              persistBookingWrite('updateBookingDetails', updateBookingDetails(nextBooking))
              return nextBooking
            }),
          )
        }
        return null
      },
      removeHotel: (id) => {
        setHotels((current) => current.filter((hotel) => hotel.id !== id))
        persistQuietly('deleteHotel', deleteHotel(id))
      },
      importHotelCatalog: () => {
        let added = 0
        let updated = 0
        const byName = new Map(
          hotels.map((hotel) => [hotel.name.toLowerCase(), hotel] as const),
        )
        const next = [...hotels]
        for (const [index, entry] of HOTEL_CATALOG.entries()) {
          const key = entry.name.toLowerCase()
          const existing = byName.get(key)
          if (existing) {
            const catalogZone = entry.zoneName || existing.zoneName || 'Other'
            if (existing.zoneName !== catalogZone) {
              const hotel: Hotel = {
                ...existing,
                zoneName: catalogZone,
                active: true,
              }
              const at = next.findIndex((item) => item.id === existing.id)
              if (at >= 0) next[at] = hotel
              byName.set(key, hotel)
              persistQuietly('upsertHotel', upsertHotel(hotel, (index + 1) * 10))
              updated += 1
            }
            continue
          }
          const hotel: Hotel = {
            id: crypto.randomUUID(),
            name: entry.name,
            zoneName: entry.zoneName || 'Other',
            active: true,
            extraChargeTransfer: '',
          }
          next.push(hotel)
          byName.set(key, hotel)
          persistQuietly('upsertHotel', upsertHotel(hotel, (index + 1) * 10))
          added += 1
        }
        setHotels(next.sort((a, b) => a.name.localeCompare(b.name)))
        return { added, updated }
      },
      setAgentStatus: (slug, status) => {
        setAgents((current) => {
          const next = current.map((agent) => (agent.slug === slug ? { ...agent, status } : agent))
          const updated = next.find((agent) => agent.slug === slug)
          if (updated) persistQuietly('upsertAgent', upsertAgent(updated))
          return next
        })
      },
      addAgent: (name) => {
        const trimmedName = name.trim().replace(/\s+/g, ' ')
        if (!trimmedName) return 'Enter an agent name.'
        const duplicate = agents.some(
          (agent) => agent.name.toLowerCase() === trimmedName.toLowerCase(),
        )
        if (duplicate) return 'An agent with this name already exists.'
        const slug = uniqueAgentSlug(
          trimmedName,
          agents.map((agent) => agent.slug),
        )
        const agent: Agent = {
          slug,
          name: trimmedName,
          country: '',
          status: 'Active',
        }
        setAgents((current) => [...current, agent])
        persistQuietly('upsertAgent', upsertAgent(agent))
        return null
      },
      updateAgent: (slug, name) => {
        const trimmedName = name.trim().replace(/\s+/g, ' ')
        if (!trimmedName) return 'Enter an agent name.'
        const duplicate = agents.some(
          (agent) =>
            agent.slug !== slug && agent.name.toLowerCase() === trimmedName.toLowerCase(),
        )
        if (duplicate) return 'An agent with this name already exists.'
        const existing = agents.find((agent) => agent.slug === slug)
        if (!existing) return 'Agent not found.'
        const updated: Agent = {
          ...existing,
          name: trimmedName,
        }
        setAgents((current) =>
          current.map((agent) => (agent.slug === slug ? updated : agent)),
        )
        persistQuietly('upsertAgent', upsertAgent(updated))
        if (existing.name !== trimmedName) {
          setBookings((current) =>
            current.map((booking) =>
              booking.agentSlug === slug ? { ...booking, agentName: trimmedName } : booking,
            ),
          )
          persistQuietly('updateBookingsAgentName', updateBookingsAgentName(slug, trimmedName))
        }
        return null
      },
      saveAgentCompanyProfile: async (slug, profile) => {
        const existing = agents.find((agent) => agent.slug === slug)
        if (!existing) return 'Agent not found.'
        const normalized = normalizeAgentCompany(profile)
        if (!normalized.ok) return normalized.error
        try {
          await saveAgentCompany(slug, normalized.value)
        } catch (caught) {
          return caught instanceof Error ? caught.message : 'Could not save company details.'
        }
        const saved = normalized.value
        setAgents((current) =>
          current.map((agent) =>
            agent.slug === slug
              ? {
                  ...agent,
                  companyName: saved.companyName,
                  companyPhone: saved.companyPhone,
                  companyEmail: saved.companyEmail,
                  logoDataUrl: saved.logoDataUrl,
                }
              : agent,
          ),
        )
        return null
      },
      removeAgent: async (slug) => {
        let snapshot: Agent[] = []
        setAgents((current) => {
          snapshot = current
          return current.filter((agent) => agent.slug !== slug)
        })
        try {
          await deleteAgent(slug)
          return null
        } catch (caught) {
          setAgents(snapshot)
          return caught instanceof Error ? caught.message : 'Could not remove that agent.'
        }
      },
      setCapacity: (date, program, capacity) => {
        setAvailability((current) => {
          const existing = current.find((item) => item.date === date)
          const next: Availability = {
            date,
            ppCapacity: existing?.ppCapacity ?? DEFAULT_PP_CAPACITY,
            jamesBondCapacity: existing?.jamesBondCapacity ?? DEFAULT_JB_CAPACITY,
          }
          if (program === 'PP') next.ppCapacity = capacity
          else next.jamesBondCapacity = capacity
          persistSettingsWrite('upsertAvailability', upsertAvailability(next))
          if (existing) {
            return current.map((item) => (item.date === date ? next : item))
          }
          return [...current, next]
        })
      },
      setCapacityForDates: (dates, capacities) => {
        if (dates.length === 0) return
        if (capacities.ppCapacity === undefined && capacities.jamesBondCapacity === undefined) return
        setAvailability((current) => {
          const byDate = new Map(current.map((item) => [item.date, item]))
          const touched: Availability[] = []
          for (const date of dates) {
            const existing = byDate.get(date)
            const next: Availability = {
              date,
              ppCapacity: capacities.ppCapacity ?? existing?.ppCapacity ?? DEFAULT_PP_CAPACITY,
              jamesBondCapacity:
                capacities.jamesBondCapacity ?? existing?.jamesBondCapacity ?? DEFAULT_JB_CAPACITY,
            }
            byDate.set(date, next)
            touched.push(next)
          }
          persistSettingsWrite('upsertAvailabilityRows', upsertAvailabilityRows(touched))
          return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date))
        })
      },
      nudgeCapacityForDates: (dates, program, delta) => {
        if (dates.length === 0 || delta === 0) return
        setAvailability((current) => {
          const byDate = new Map(current.map((item) => [item.date, item]))
          const touched: Availability[] = []
          for (const date of dates) {
            const existing = byDate.get(date)
            const pp = existing?.ppCapacity ?? DEFAULT_PP_CAPACITY
            const jb = existing?.jamesBondCapacity ?? DEFAULT_JB_CAPACITY
            const next: Availability = {
              date,
              ppCapacity: program === 'PP' ? Math.max(0, pp + delta) : pp,
              jamesBondCapacity: program === 'James Bond' ? Math.max(0, jb + delta) : jb,
            }
            byDate.set(date, next)
            touched.push(next)
          }
          persistSettingsWrite('upsertAvailabilityRows', upsertAvailabilityRows(touched))
          return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date))
        })
      },
      assignBookingToBoat: (date, program, bookingCode, boat, options) => {
        const key = dayBoatPlanKey(date, program)
        const rendered = getDayBoatPlan(date, program)
        // Several moves in one tick must build on each other, not on the rendered plan.
        const currentBoat = {
          ...rendered,
          assignments: boatAssignmentsPendingRef.current[key] ?? rendered.assignments,
        }
        // No-show bookings stay assignable — admin moves them between boats.
        if (boat !== null) {
          const booking = bookings.find((item) => item.code === bookingCode)
          if (!booking) return
          const countable = activeDayBookings(date, program)
          if (!canFitBookingOnBoat(currentBoat, countable, boat, booking).ok) return
        }
        const nextBoatAssignments = { ...currentBoat.assignments }
        if (boat === null) delete nextBoatAssignments[bookingCode]
        else nextBoatAssignments[bookingCode] = boat
        boatAssignmentsPendingRef.current[key] = nextBoatAssignments
        upsertPlan(
          date,
          program,
          (plan) => ({ ...plan, assignments: nextBoatAssignments }),
          options,
        )
        syncDummyVans(date, program, nextBoatAssignments)
      },
      setBoatCapacity: (date, program, boat, capacity, options) => {
        upsertPlan(
          date,
          program,
          (plan) => {
            const next = hydrateDayBoatPlan(plan)
            const index = boat - 1
            if (index < 0 || index >= next.capacities.length) return plan
            if (next.kinds[index] === 'partner') return plan
            next.capacities[index] = Math.max(1, Math.floor(capacity) || 1)
            return next
          },
          options,
        )
      },
      setBoatName: (date, program, boat, name, options) => {
        upsertPlan(
          date,
          program,
          (plan) => {
            const next = hydrateDayBoatPlan(plan)
            const index = boat - 1
            if (index < 0 || index >= next.names.length) return plan
            next.names[index] = name.trim().slice(0, 40)
            return next
          },
          options,
        )
      },
      setBoatLabel: (date, program, boat, label, options) => {
        upsertPlan(
          date,
          program,
          (plan) => {
            const next = hydrateDayBoatPlan(plan)
            const index = boat - 1
            if (index < 0 || index >= next.labels.length) return plan
            next.labels[index] = label.trim().slice(0, 28)
            return next
          },
          options,
        )
      },
      setBoatGuide: (date, program, boat, guide, options) => {
        upsertPlan(
          date,
          program,
          (plan) => {
            const next = hydrateDayBoatPlan(plan)
            const index = boat - 1
            if (index < 0 || index >= next.guides.length) return plan
            const prev = next.guides[index] ?? emptyBoatGuide()
            next.guides[index] = {
              guideName:
                guide.guideName !== undefined
                  ? guide.guideName.trim().slice(0, 60)
                  : prev.guideName,
              guidePhone:
                guide.guidePhone !== undefined
                  ? guide.guidePhone.trim().slice(0, 30)
                  : prev.guidePhone,
              assistantName:
                guide.assistantName !== undefined
                  ? guide.assistantName.trim().slice(0, 60)
                  : prev.assistantName,
              assistantPhone:
                guide.assistantPhone !== undefined
                  ? guide.assistantPhone.trim().slice(0, 30)
                  : prev.assistantPhone,
            }
            return next
          },
          options,
        )
      },
      addDayBoat: (date, program, capacity, options) => {
        upsertPlan(
          date,
          program,
          (plan) => {
            const next = hydrateDayBoatPlan(plan)
            if (next.capacities.length >= MAX_DAY_BOATS) return plan
            const nextCap = Math.max(
              1,
              Math.floor(capacity ?? DEFAULT_BOAT_CAPACITY) || DEFAULT_BOAT_CAPACITY,
            )
            const nextIndex = next.capacities.length
            const color = String(options?.color ?? '')
              .trim()
              .toLowerCase()
            const boatNo =
              String(options?.boatNo ?? '').trim() ||
              String(DEFAULT_BOAT_LABEL_START + nextIndex)
            return {
              ...next,
              capacities: [...next.capacities, nextCap],
              names: [...next.names, String(options?.name ?? '').trim().slice(0, 40)],
              labels: [...next.labels, packOwnBoatLabel(boatNo, color).slice(0, 28)],
              kinds: [...next.kinds, 'own'],
              guides: [...next.guides, emptyBoatGuide()],
            }
          },
          options,
        )
      },
      addPartnerBoat: (date, program, options) => {
        upsertPlan(
          date,
          program,
          (plan) => {
            const next = hydrateDayBoatPlan(plan)
            if (next.capacities.length >= MAX_DAY_BOATS) return plan
            return {
              ...next,
              capacities: [...next.capacities, PARTNER_BOAT_CAPACITY],
              names: [...next.names, ''],
              labels: [...next.labels, ''],
              kinds: [...next.kinds, 'partner'],
              guides: [...next.guides, emptyBoatGuide()],
            }
          },
          options,
        )
      },
      removeDayBoat: (date, program, boat, options) => {
        const current = hydrateDayBoatPlan(getDayBoatPlan(date, program))
        if (current.capacities.length <= 1) return
        const index = boat - 1
        if (index < 0 || index >= current.capacities.length) return
        const assignments: DayBoatPlan['assignments'] = {}
        for (const [code, assigned] of Object.entries(current.assignments)) {
          const nextLegs = normalizeBoatAssignment(assigned)
            .filter((leg) => leg.boat !== boat)
            .map((leg) => ({
              boat: leg.boat > boat ? leg.boat - 1 : leg.boat,
              pax: leg.pax,
            }))
          const compact = compactBoatAssignment(nextLegs)
          if (compact) assignments[code] = compact
        }
        upsertPlan(
          date,
          program,
          (plan) => {
            const next = hydrateDayBoatPlan(plan)
            if (next.capacities.length <= 1) return plan
            return {
              ...next,
              capacities: next.capacities.filter((_, i) => i !== index),
              names: next.names.filter((_, i) => i !== index),
              labels: next.labels.filter((_, i) => i !== index),
              kinds: next.kinds.filter((_, i) => i !== index),
              guides: next.guides.filter((_, i) => i !== index),
              assignments,
            }
          },
          options,
        )
        syncDummyVans(date, program, assignments)
      },
      resetDayBoatCapacities: (date, program) => {
        const fromDate = todayISO()
        setDayBoatPlans((current) => {
          const dates = new Set<string>()
          for (const plan of Object.values(current)) {
            if (plan.program === program && plan.date >= fromDate) dates.add(plan.date)
          }
          dates.add(fromDate)
          if (date >= fromDate) dates.add(date)

          const next = { ...current }
          for (const planDate of dates) {
            const key = dayBoatPlanKey(planDate, program)
            const existing = next[key] ?? emptyDayBoatPlan(planDate, program)
            const capacities = normalizeBoatCapacities(existing.capacities).map(
              () => DEFAULT_BOAT_CAPACITY,
            )
            const aligned = hydrateDayBoatPlan({
              ...existing,
              date: planDate,
              program,
              capacities,
            })
            const updated: DayBoatPlan = {
              ...aligned,
              capacities: aligned.capacities.map((cap, index) =>
                aligned.kinds[index] === 'partner' ? PARTNER_BOAT_CAPACITY : DEFAULT_BOAT_CAPACITY,
              ),
            }
            next[key] = updated
            boatPlanDirtyKeysRef.current.delete(key)
            persistBoatPlanWrite(updated)
          }
          return next
        })
      },
      resetDayBoatFleet: (date, program, options) => {
        upsertPlan(
          date,
          program,
          (plan) => {
            const capacities = defaultBoatCapacities()
            const assignments: DayBoatPlan['assignments'] = {}
            for (const [code, assigned] of Object.entries(plan.assignments)) {
              const legs = normalizeBoatAssignment(assigned).filter(
                (leg) => leg.boat >= 1 && leg.boat <= capacities.length,
              )
              const compact = compactBoatAssignment(legs)
              if (compact) assignments[code] = compact
            }
            return {
              ...plan,
              capacities,
              names: defaultBoatNames(capacities.length),
              labels: defaultBoatLabels(capacities.length),
              kinds: defaultBoatKinds(capacities.length),
              guides: defaultBoatGuides(capacities.length),
              assignments,
            }
          },
          options,
        )
      },
      autoAssignDayBoats: (date, program, options) => {
        const dayBookings = activeDayBookings(date, program).filter(
          (booking) =>
            getCheckInAttendance(checkInAttendance, date, program, booking.code) !== 'no-show',
        )
        const vehiclePlan = getDayVehiclePlan(date, program)
        const currentPlan = getDayBoatPlan(date, program)
        const nextAssignments = autoAssignBoats(
          dayBookings,
          currentPlan.capacities,
          vehiclePlan.assignments,
          currentPlan,
        )
        for (const booking of activeDayBookings(date, program)) {
          if (getCheckInAttendance(checkInAttendance, date, program, booking.code) === 'no-show') {
            delete nextAssignments[booking.code]
          }
        }
        upsertPlan(
          date,
          program,
          (plan) => ({
            ...plan,
            capacities: normalizeBoatCapacities(plan.capacities),
            assignments: nextAssignments,
          }),
          options,
        )
        syncDummyVans(date, program, nextAssignments)
      },
      clearDayBoatAssignments: (date, program, options) => {
        upsertPlan(date, program, (plan) => ({ ...plan, assignments: {} }), options)
        syncDummyVans(date, program, {})
      },
      commitDayBoatPlan: async (date, program) => {
        const key = dayBoatPlanKey(date, program)
        const plan = getDayBoatPlan(date, program)
        try {
          const result = await enqueueBoatPlanSave(async () => {
            const saved = await saveDayBoatPlan(plan)
            setDayBoatPlans((current) => {
              const existing = current[key] ?? plan
              return { ...current, [key]: { ...existing, revision: saved.revision } }
            })
            return saved
          })
          boatPlanDirtyKeysRef.current.delete(key)
          void result
          return { ok: true as const }
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Failed to save boat plan'
          // Arrangement may have saved even when guides need a DB migration.
          if (/arrangement saved.*guides need/i.test(message) || /add-boat-guides/i.test(message)) {
            boatPlanDirtyKeysRef.current.delete(key)
            return { ok: true as const, warning: message }
          }
          return { ok: false as const, error: message }
        }
      },
      assignVanToBoat: (date, program, van, boat, options) => {
        const vehiclePlan = getDayVehiclePlan(date, program)
        const boatPlan = getDayBoatPlan(date, program)
        const dayBookings = activeDayBookings(date, program).filter(
          (booking) =>
            getCheckInAttendance(checkInAttendance, date, program, booking.code) !== 'no-show',
        )
        const codes = dayBookings
          .filter((booking) => {
            if (bookingPaxOnVan(booking, vehiclePlan.assignments[booking.code], van) > 0) return true
            return (
              isNoTransferVan(van) && bookingTransferKind(booking, vehiclePlan, boatPlan) === 'no_transfer'
            )
          })
          .map((booking) => booking.code)
        if (codes.length === 0) return
        if (isNoTransferVan(van)) {
          const assignments = { ...vehiclePlan.assignments }
          let vehicleChanged = false
          for (const code of codes) {
            const item = dayBookings.find((row) => row.code === code)
            if (!item) continue
            if (bookingPaxOnVan(item, assignments[code], van) > 0) continue
            assignments[code] = [
              { van, pax: totalPassengers(item), sortOrder: nextSortOrderForVan(assignments, van) },
            ]
            vehicleChanged = true
          }
          if (vehicleChanged) {
            upsertVehiclePlan(date, program, (plan) => ({
              ...plan,
              assignments,
              vanMeta: withVirtualVanMeta(plan.vanMeta, van),
            }))
          }
        }
        upsertPlan(
          date,
          program,
          (plan) => {
            const assignments = { ...plan.assignments }
            for (const code of codes) {
              const booking = dayBookings.find((row) => row.code === code)
              const vanPax = booking
                ? bookingPaxOnVan(booking, vehiclePlan.assignments[code], van)
                : 0
              const total = booking ? totalPassengers(booking) : 0
              const splitVan =
                Boolean(booking) &&
                (vehiclePlan.assignments[code]?.length ?? 0) > 1 &&
                vanPax > 0 &&
                vanPax < total
              if (boat === null) {
                if (splitVan) {
                  const next = moveBoatPax(assignments[code], null, vanPax, total)
                  if (next) assignments[code] = next
                  else delete assignments[code]
                } else {
                  delete assignments[code]
                }
                continue
              }
              if (splitVan) {
                const next = moveBoatPax(assignments[code], boat, vanPax, total)
                if (next) assignments[code] = next
                else assignments[code] = boat
              } else {
                assignments[code] = boat
              }
            }
            return { ...plan, assignments }
          },
          options,
        )
        syncDummyVans(date, program, getDayBoatPlan(date, program).assignments)
      },
      assignVanToPartnerBoat: (date, program, van) => {
        const vehiclePlan = getDayVehiclePlan(date, program)
        const meta = vehiclePlan.vanMeta[String(van)]
        if (vanTransferKind(van, meta) === 'partner' || isDummyVan(van)) {
          syncPartnerVanToBoat(date, program, van, vehiclePlan.assignments, '', meta)
          return
        }
        const codes = activeDayBookings(date, program)
          .filter((booking) => bookingPaxOnVan(booking, vehiclePlan.assignments[booking.code], van) > 0)
          .filter(
            (booking) =>
              getCheckInAttendance(checkInAttendance, date, program, booking.code) !== 'no-show',
          )
          .map((booking) => booking.code)
        let assignedBoat: BoatNumber | null = null
        upsertPlan(date, program, (plan) => {
          let next = hydrateDayBoatPlan(plan)
          let boat = boatNumbersForPlan(next).find((item) => isPartnerBoat(next, item))
          if (!boat) {
            if (next.capacities.length >= MAX_DAY_BOATS) return plan
            next = {
              ...next,
              capacities: [...next.capacities, PARTNER_BOAT_CAPACITY],
              names: [...next.names, ''],
              labels: [...next.labels, ''],
              kinds: [...next.kinds, 'partner'],
              guides: [...next.guides, emptyBoatGuide()],
            }
            boat = next.capacities.length
          }
          assignedBoat = boat
          if (codes.length === 0) return next
          const assignments = { ...next.assignments }
          for (const code of codes) assignments[code] = boat
          return { ...next, assignments }
        })
        if (assignedBoat && codes.length > 0) {
          const nextAssignments = { ...getDayBoatPlan(date, program).assignments }
          for (const code of codes) nextAssignments[code] = assignedBoat
          syncDummyVans(date, program, nextAssignments)
        }
      },
      addPartnerVan: (date, program, company, bookingCodes = []) => {
        const name = company.trim().slice(0, 40)
        if (!name) return null
        const current = getDayVehiclePlan(date, program)
        const assigned = listFleetVanNumbers(current.assignments)
        const saved = Object.keys(current.vanMeta ?? {})
          .map(Number)
          .filter((van) => Number.isFinite(van) && van >= 1 && !isVirtualVan(van))
        const listed = [...new Set([...assigned, ...saved])]
        const maxVan = listed.length > 0 ? Math.max(...listed) : 0
        const van = Math.max(maxVan, 3) + 1
        const nextMeta: VanMeta = {
          ...emptyVanMeta(),
          specialKind: 'partner',
          outsourceCompany: name,
          label: name,
          plate: packVanPlate(name, name),
        }
        const assignments = { ...current.assignments }
        for (const code of bookingCodes) {
          const booking = bookings.find((item) => item.code === code && isActiveBooking(item))
          if (!booking || booking.date !== date || booking.program !== program) continue
          assignments[code] = [
            {
              van,
              pax: totalPassengers(booking),
              sortOrder: nextSortOrderForVan(assignments, van),
            },
          ]
        }
        upsertVehiclePlan(date, program, (plan) => ({
          ...plan,
          assignments,
          vanMeta: {
            ...plan.vanMeta,
            [String(van)]: nextMeta,
          },
        }))
        syncPartnerVanToBoat(date, program, van, assignments, '', nextMeta)
        return van
      },
      assignBookingToVan: (date, program, bookingCode, van) => {
        const booking = bookings.find((item) => item.code === bookingCode && isActiveBooking(item))
        const pax = booking ? totalPassengers(booking) : 0
        const current = getDayVehiclePlan(date, program)
        const prevKind = booking
          ? bookingTransferKind(booking, current, getDayBoatPlan(date, program))
          : 'unassigned'
        const assignments = { ...current.assignments }
        if (van === null) delete assignments[bookingCode]
        else {
          assignments[bookingCode] = [
            { van, pax, sortOrder: nextSortOrderForVan(assignments, van) },
          ]
        }
        upsertVehiclePlan(date, program, (plan) => ({
          ...plan,
          assignments,
          vanMeta: withVirtualVanMeta(plan.vanMeta, van),
        }))
        const released = releaseFromPartnerBoats(date, program, [bookingCode], van)
        if (van !== null) followVanOntoBoat(date, program, van, assignments, released)
        const nextKind =
          van === null
            ? 'unassigned'
            : vanTransferKind(van, withVirtualVanMeta(current.vanMeta, van)[String(van)])
        if (nextKind === 'private') {
          persistPrivateTransferInvoice(
            [bookingCode],
            normalizeChargeAmount(current.vanMeta[String(van)]?.chargeAmount),
            'apply',
          )
        } else if (prevKind === 'private') {
          persistPrivateTransferInvoice([bookingCode], 0, 'clear-ops')
        }
      },
      assignBookingsToVan: (date, program, bookingCodes, van) => {
        if (bookingCodes.length === 0) return
        const current = getDayVehiclePlan(date, program)
        const boatPlan = getDayBoatPlan(date, program)
        const paxByCode = new Map<string, number>()
        const leavingPrivate: string[] = []
        for (const code of bookingCodes) {
          const item = bookings.find((row) => row.code === code && isActiveBooking(row))
          if (item) paxByCode.set(code, totalPassengers(item))
          if (item && bookingTransferKind(item, current, boatPlan) === 'private') {
            leavingPrivate.push(code)
          }
        }
        const assignments = { ...current.assignments }
        for (const code of bookingCodes) {
          if (van === null) {
            delete assignments[code]
            continue
          }
          const pax = paxByCode.get(code)
          if (pax === undefined) continue
          assignments[code] = [{ van, pax, sortOrder: nextSortOrderForVan(assignments, van) }]
        }
        upsertVehiclePlan(date, program, (plan) => ({
          ...plan,
          assignments,
          vanMeta: withVirtualVanMeta(plan.vanMeta, van),
        }))
        const released = releaseFromPartnerBoats(date, program, bookingCodes, van)
        if (van !== null) followVanOntoBoat(date, program, van, assignments, released)
        const nextKind =
          van === null
            ? 'unassigned'
            : vanTransferKind(van, withVirtualVanMeta(current.vanMeta, van)[String(van)])
        if (nextKind === 'private') {
          persistPrivateTransferInvoice(
            bookingCodes,
            normalizeChargeAmount(current.vanMeta[String(van)]?.chargeAmount),
            'apply',
          )
        } else if (leavingPrivate.length > 0) {
          persistPrivateTransferInvoice(leavingPrivate, 0, 'clear-ops')
        }
      },
      setBookingVanSplits: (date, program, bookingCode, legs) => {
        const current = getDayVehiclePlan(date, program)
        const cleaned = legs
          .map((leg) => ({
            van: Math.max(1, Math.floor(Number(leg.van) || 0)),
            pax: Math.max(0, Math.floor(Number(leg.pax) || 0)),
            sortOrder:
              typeof leg.sortOrder === 'number' && Number.isFinite(leg.sortOrder)
                ? leg.sortOrder
                : nextSortOrderForVan(
                    current.assignments,
                    Math.max(1, Math.floor(Number(leg.van) || 0)),
                  ),
          }))
          .filter((leg) => leg.van > 0 && leg.pax > 0)
        const assignments = { ...current.assignments }
        if (cleaned.length === 0) delete assignments[bookingCode]
        else assignments[bookingCode] = cleaned
        upsertVehiclePlan(date, program, (plan) => ({ ...plan, assignments }))
        // Split onto regular vans only → unlock THIS booking from the partner boat (others stay).
        const splitVans = [...new Set(cleaned.map((leg) => leg.van))]
        const anyPartnerLeg = splitVans.some(
          (van) =>
            isDummyVan(van) || vanTransferKind(van, current.vanMeta[String(van)]) === 'partner',
        )
        const released =
          splitVans.length > 0 && !anyPartnerLeg
            ? releaseFromPartnerBoats(date, program, [bookingCode], splitVans[0])
            : null
        for (const van of splitVans) {
          followVanOntoBoat(date, program, van, assignments, released)
        }
        const booking = bookings.find((item) => item.code === bookingCode)
        if (booking && cleaned.length > 0) {
          const boatPlan = {
            ...getDayBoatPlan(date, program),
            assignments: released ?? getDayBoatPlan(date, program).assignments,
          }
          const byBoat = new Map<number, number>()
          for (const leg of cleaned) {
            const vanBoat = primaryBoatNumber(
              boatPlan.assignments[
                activeDayBookings(date, program).find(
                  (item) =>
                    item.code !== bookingCode &&
                    bookingPaxOnVan(item, assignments[item.code], leg.van) > 0,
                )?.code ?? ''
              ],
            )
            const own = primaryBoatNumber(boatPlan.assignments[bookingCode])
            const boat = vanBoat ?? own
            if (!boat) continue
            byBoat.set(boat, (byBoat.get(boat) ?? 0) + leg.pax)
          }
          if (byBoat.size > 0) {
            const boatLegs = [...byBoat.entries()].map(([boat, pax]) => ({ boat, pax }))
            upsertPlan(date, program, (plan) => {
              const next = { ...plan.assignments }
              const compact = compactBoatAssignment(boatLegs)
              if (compact) next[bookingCode] = compact
              else delete next[bookingCode]
              return { ...plan, assignments: next }
            })
          }
        }
      },
      setBookingBoatSplits: (date, program, bookingCode, legs) => {
        const booking = bookings.find((item) => item.code === bookingCode)
        const total = booking ? totalPassengers(booking) : 0
        const cleaned = normalizeBoatAssignment(legs, total)
        const sum = cleaned.reduce((s, leg) => s + leg.pax, 0)
        if (booking && sum > total) return
        upsertPlan(date, program, (plan) => {
          const assignments = { ...plan.assignments }
          const compact = compactBoatAssignment(cleaned)
          if (!compact) delete assignments[bookingCode]
          else assignments[bookingCode] = compact
          return { ...plan, assignments }
        })
        const nextBoat = { ...getDayBoatPlan(date, program).assignments }
        const compact = compactBoatAssignment(cleaned)
        if (!compact) delete nextBoat[bookingCode]
        else nextBoat[bookingCode] = compact
        syncDummyVans(date, program, nextBoat)
      },
      reorderVanBookings: (date, program, van, orderedCodes) => {
        if (orderedCodes.length === 0) return
        upsertVehiclePlan(date, program, (plan) => ({
          ...plan,
          assignments: reorderVanAssignments(plan.assignments, van, orderedCodes),
        }))
      },
      setVanMeta: (date, program, van, meta) => {
        let prevMeta = emptyVanMeta()
        let nextMeta = emptyVanMeta()
        let assignedCodes: string[] = []
        let assignments: DayVehiclePlan['assignments'] = {}
        upsertVehiclePlan(date, program, (current) => {
          const prev = current.vanMeta[String(van)] ?? emptyVanMeta()
          prevMeta = prev
          const nextCapacity =
            meta.capacity === null
              ? undefined
              : meta.capacity !== undefined
                ? clampVanCapacity(meta.capacity)
                : prev.capacity
          const outsourced =
            meta.outsourced !== undefined ? meta.outsourced : prev.outsourced === true
          const specialKind =
            meta.specialKind !== undefined
              ? isSpecialTransferKind(meta.specialKind)
                ? meta.specialKind
                : undefined
              : isSpecialTransferKind(prev.specialKind)
                ? prev.specialKind
                : undefined
          const company = canonicalVanOutsourceCompany(
            outsourced || specialKind === 'partner'
              ? meta.outsourceCompany !== undefined
                ? meta.outsourceCompany
                : prev.outsourceCompany ?? ''
              : '',
          )
          const label =
            meta.label !== undefined
              ? meta.label.trim()
              : prev.label?.trim() ||
                (outsourced || specialKind === 'partner' ? company : '')
          const plateRaw = meta.plate !== undefined ? meta.plate.trim() : unpackVanPlate(prev.plate).plate
          const next: VanMeta = {
            plate: packVanPlate(label, plateRaw),
            label,
            driver: meta.driver !== undefined ? meta.driver.trim() : prev.driver.trim(),
            phone: meta.phone !== undefined ? meta.phone.trim() : prev.phone.trim(),
            outsourced,
            outsourceCompany: company,
            ...(nextCapacity !== undefined ? { capacity: nextCapacity } : {}),
            ...(specialKind ? { specialKind } : {}),
            transferIn:
              meta.transferIn !== undefined ? meta.transferIn === true : prev.transferIn === true,
            transferOut:
              meta.transferOut !== undefined ? meta.transferOut === true : prev.transferOut === true,
            chargeAmount:
              meta.chargeAmount !== undefined
                ? normalizeChargeAmount(meta.chargeAmount)
                : normalizeChargeAmount(prev.chargeAmount),
          }
          nextMeta = next
          assignments = current.assignments
          assignedCodes = Object.entries(current.assignments)
            .filter(([, legs]) => legs.some((leg) => leg.van === van))
            .map(([code]) => code)
          return {
            ...current,
            vanMeta: {
              ...current.vanMeta,
              [String(van)]: next,
            },
          }
        })
        if (vanTransferKind(van, nextMeta) === 'private') {
          persistPrivateTransferInvoice(assignedCodes, nextMeta.chargeAmount ?? 0, 'apply')
        }
        if (vanTransferKind(van, nextMeta) === 'partner') {
          const prevCompany =
            prevMeta.outsourceCompany?.trim() ||
            prevMeta.label?.trim() ||
            unpackVanPlate(prevMeta.plate).plate ||
            ''
          syncPartnerVanToBoat(date, program, van, assignments, prevCompany, nextMeta)
        }
      },
      autoAssignDayVans: (date, program) => {
        const boatPlan = getDayBoatPlan(date, program)
        const current = getDayVehiclePlan(date, program)
        const dayBookings = activeDayBookings(date, program).filter((booking) => {
          if (bookingOnPartnerBoat(boatPlan, booking.code)) return false
          const kind = bookingTransferKind(booking, current, boatPlan)
          return kind === 'unassigned' || kind === 'company'
        })
        const kept: Record<string, VanSplit[]> = {}
        for (const [code, legs] of Object.entries(current.assignments)) {
          if (
            legs.some((leg) => isVirtualVan(leg.van)) ||
            bookingOnPartnerBoat(boatPlan, code) ||
            vanTransferKind(legs[0]?.van ?? 0, current.vanMeta[String(legs[0]?.van)]) !== 'company'
          ) {
            kept[code] = legs
          }
        }
        upsertVehiclePlan(date, program, (plan) => ({
          ...plan,
          assignments: { ...autoAssignVans(dayBookings, plan.vanCapacity), ...kept },
        }))
      },
      clearDayVanAssignments: (date, program) => {
        const current = getDayVehiclePlan(date, program)
        const boatPlan = getDayBoatPlan(date, program)
        const returning = Object.keys(current.assignments)
        const leavingPrivate = returning.filter((code) => {
          const booking = bookings.find((row) => row.code === code && isActiveBooking(row))
          return Boolean(booking && bookingTransferKind(booking, current, boatPlan) === 'private')
        })
        upsertVehiclePlan(date, program, (plan) => ({
          ...plan,
          assignments: {},
          vanMeta: {},
        }))
        upsertPlan(date, program, (plan) => {
          const next = hydrateDayBoatPlan(plan)
          const keepIdx = next.capacities
            .map((_, index) => index)
            .filter((index) => next.kinds[index] !== 'partner')
          const assignments: DayBoatPlan['assignments'] = {}
          if (keepIdx.length === 0 || keepIdx.length === next.capacities.length) {
            for (const [code, assigned] of Object.entries(next.assignments)) {
              if (returning.includes(code)) continue
              assignments[code] = assigned
            }
            return { ...next, assignments }
          }
          const oldToNew = new Map<number, number>()
          keepIdx.forEach((oldIndex, newIndex) => oldToNew.set(oldIndex + 1, newIndex + 1))
          for (const [code, assigned] of Object.entries(next.assignments)) {
            if (returning.includes(code)) continue
            const mapped = compactBoatAssignment(
              normalizeBoatAssignment(assigned)
                .map((leg) => {
                  const boat = oldToNew.get(leg.boat)
                  return boat ? { boat, pax: leg.pax } : null
                })
                .filter((leg): leg is { boat: number; pax: number } => leg !== null),
            )
            if (mapped) assignments[code] = mapped
          }
          return {
            ...next,
            capacities: keepIdx.map((index) => next.capacities[index]),
            names: keepIdx.map((index) => next.names[index]),
            labels: keepIdx.map((index) => next.labels[index]),
            kinds: keepIdx.map((index) => next.kinds[index]),
            guides: keepIdx.map((index) => next.guides[index]),
            assignments,
          }
        })
        if (leavingPrivate.length > 0) {
          persistPrivateTransferInvoice(leavingPrivate, 0, 'clear-ops')
        }
      },
      removeDayVan: (date, program, van) => {
        if (!Number.isFinite(van) || van < 1 || isDummyVan(van)) return
        const current = getDayVehiclePlan(date, program)
        const boatPlan = getDayBoatPlan(date, program)
        const meta = current.vanMeta[String(van)]
        const partnerCompany =
          meta?.outsourceCompany?.trim() || meta?.label?.trim() || unpackVanPlate(meta?.plate).plate || ''
        const dropPartnerBoat = vanTransferKind(van, meta) === 'partner'
        const leavingPrivate: string[] = []
        const assignments: Record<string, VanSplit[]> = {}
        for (const [code, legs] of Object.entries(current.assignments)) {
          if (legs.some((leg) => leg.van === van)) {
            // Split guests keep their legs on OTHER vans — only drop the leg on the deleted van.
            // Guests with no remaining van go back to waiting. Their BOAT arrangement is kept:
            // deleting a van card only rearranges vans, never the boat cards.
            const remaining = legs.filter((leg) => leg.van !== van)
            if (remaining.length > 0) {
              assignments[code] = remaining
              continue
            }
            const booking = bookings.find((row) => row.code === code && isActiveBooking(row))
            if (booking && bookingTransferKind(booking, current, boatPlan) === 'private') {
              leavingPrivate.push(code)
            }
            continue
          }
          assignments[code] = legs
        }
        const vanMeta = { ...current.vanMeta }
        delete vanMeta[String(van)]
        if (!isVirtualVan(van) && van >= 1 && van <= 3) {
          vanMeta[String(van)] = hiddenVanMeta()
        }
        // Only drop the partner boat that was created for THIS van (matched by company name) and
        // only when nobody is on it. Never fall back to "the only partner boat" or the boat that
        // holds this van's guests — that wiped unrelated boat arrangements.
        const namedBoat = dropPartnerBoat ? findPartnerBoatByCompany(boatPlan, partnerCompany) : null
        const linkedBoat =
          namedBoat &&
          !Object.values(boatPlan.assignments).some((assigned) =>
            normalizeBoatAssignment(assigned).some((leg) => leg.boat === namedBoat),
          )
            ? namedBoat
            : null
        const otherPartnerStillUsesBoat = Boolean(
          linkedBoat &&
            Object.entries(vanMeta).some(([key, other]) => {
              if (vanTransferKind(Number(key), other) !== 'partner') return false
              const name = (
                other.outsourceCompany?.trim() ||
                other.label?.trim() ||
                unpackVanPlate(other.plate).plate ||
                ''
              ).toLowerCase()
              const boatName = (boatPlan.names[linkedBoat - 1] ?? '').trim().toLowerCase()
              const boatLabel = (boatPlan.labels[linkedBoat - 1] ?? '').trim().toLowerCase()
              return Boolean(name) && (name === boatName || name === boatLabel)
            }),
        )
        upsertVehiclePlan(date, program, (plan) => ({
          ...plan,
          assignments,
          vanMeta,
        }))
        if (linkedBoat && !otherPartnerStillUsesBoat) {
          upsertPlan(date, program, (plan) => {
            const next = hydrateDayBoatPlan(plan)
            const index = linkedBoat - 1
            if (index < 0 || index >= next.capacities.length || next.capacities.length <= 1) {
              return next
            }
            const kept: DayBoatPlan['assignments'] = {}
            for (const [code, assigned] of Object.entries(next.assignments)) {
              const mapped = compactBoatAssignment(
                normalizeBoatAssignment(assigned)
                  .filter((leg) => leg.boat !== linkedBoat)
                  .map((leg) => ({
                    boat: leg.boat > linkedBoat ? leg.boat - 1 : leg.boat,
                    pax: leg.pax,
                  })),
              )
              if (mapped) kept[code] = mapped
            }
            return {
              ...next,
              capacities: next.capacities.filter((_, i) => i !== index),
              names: next.names.filter((_, i) => i !== index),
              labels: next.labels.filter((_, i) => i !== index),
              kinds: next.kinds.filter((_, i) => i !== index),
              guides: next.guides.filter((_, i) => i !== index),
              assignments: kept,
            }
          })
        }
        if (leavingPrivate.length > 0) {
          persistPrivateTransferInvoice(leavingPrivate, 0, 'clear-ops')
        }
      },
    }
  }, [agents, bookings, ensureBookingsForRange, ensureBookingByCode, zones, hotels, availability, seatUsage, dayBoatPlans, dayVehiclePlans, checkInAttendance, checkInEnrollment, checkInPayment, checkInTicket, checkInServices, checkInSequence, checkInGuestEdit, checkInNotes, checkInGroupGuides, pickupNoShowMap, ownArrivalMap, jobOrderActionMap, arrangementGroupMap, fleetVans, drivers, bookingCutoffs, bookingClosures, bookingEventsByCode, hydrated, checkInReady, sessionRole, setGuestBoatWatchStable, loadError])

  const partnerDataLive = sessionRole !== 'partner' || partnerLive
  const staffDataLive =
    !sessionRole || sessionRole === 'partner' || sessionRole === 'guest' || staffLive

  return (
    <StaffDataLiveContext.Provider value={staffDataLive}>
      <PartnerDataLiveContext.Provider value={partnerDataLive}>
        <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
      </PartnerDataLiveContext.Provider>
    </StaffDataLiveContext.Provider>
  )
}

export function usePortal() {
  const context = useContext(PortalContext)
  if (!context) {
    throw new Error('usePortal must be used within PortalProvider')
  }
  return context
}

/** True while this tab should keep loading. Partner tabs go false after 15 idle minutes. */
export function usePartnerDataLive() {
  return useContext(PartnerDataLiveContext)
}

/** True while check-in sync is active. Staff tabs go false after 20 idle minutes. */
export function useStaffDataLive() {
  return useContext(StaffDataLiveContext)
}
