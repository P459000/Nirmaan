const Counter = require("../models/Counter");
const LifecycleEvent = require("../models/LifecycleEvent");
const properties = require("../config/properties");

const toLifecycleEventDto = (event) => ({
  id: event._id,
  eventId: event.eventId,
  eventType: event.eventType,
  beneficiaryId: event.beneficiaryId,
  enrollmentId: event.enrollmentId,
  programCode: event.programCode,
  previousStatus: event.previousStatus,
  newStatus: event.newStatus,
  milestone: event.milestone,
  completionPercentage: event.completionPercentage,
  notes: event.notes,
  sourceSystem: event.sourceSystem,
  occurredAt: event.occurredAt,
  createdAt: event.createdAt,
  updatedAt: event.updatedAt,
});

const generateEventId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "lifecycle-event" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const serial = 10000 + counter.seq;
  return `EVT-${serial}`;
};

const createLifecycleEvent = async ({
  eventType,
  beneficiaryId,
  enrollmentId,
  programCode,
  previousStatus,
  newStatus,
  milestone,
  completionPercentage,
  notes,
  sourceSystem,
}) => {
  const eventId = await generateEventId();

  const event = await LifecycleEvent.create({
    eventId,
    eventType,
    beneficiaryId,
    enrollmentId,
    programCode,
    previousStatus: previousStatus || null,
    newStatus,
    milestone: milestone || "",
    completionPercentage:
      completionPercentage !== undefined ? Number(completionPercentage) : 0,
    notes: notes || "",
    sourceSystem: sourceSystem || properties.webhook.sourceSystem,
    occurredAt: new Date(),
  });

  return toLifecycleEventDto(event);
};

const getLifecycleEventsByEnrollmentId = async (enrollmentId) => {
  const events = await LifecycleEvent.find({
    enrollmentId: enrollmentId.toUpperCase(),
  }).sort({ occurredAt: 1, createdAt: 1 });

  return events.map(toLifecycleEventDto);
};

module.exports = {
  createLifecycleEvent,
  getLifecycleEventsByEnrollmentId,
};
