const Counter = require("../models/Counter");
const WebhookDeliveryLog = require("../models/WebhookDeliveryLog");
const properties = require("../config/properties");

const generateWebhookEventId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { key: "webhook-event" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  );

  const serial = 10000 + counter.seq;
  return `EVT-${serial}`;
};

const safeJson = async (response) => {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
};

const sendProgrammeWebhookEvent = async ({
  eventType,
  beneficiaryId,
  enrollmentId,
  programCode,
  eventId,
}) => {
  const trackerWebhookUrl = properties.webhook.trackerWebhookUrl;
  const webhookSecret = properties.webhook.secret;

  const outgoingEventId = eventId || (await generateWebhookEventId());

  const payload = {
    eventId: outgoingEventId,
    eventType,
    sourceSystem: properties.webhook.sourceSystem,
    beneficiaryId,
    enrollmentId: enrollmentId || "",
    programCode: programCode || "",
    occurredAt: new Date().toISOString(),
  };

  const deliveryLog = await WebhookDeliveryLog.create({
    eventId: payload.eventId,
    eventType: payload.eventType,
    sourceSystem: payload.sourceSystem,
    destination: trackerWebhookUrl,
    payload,
    status: "PENDING",
    attemptedAt: new Date(),
  });

  try {
    const response = await fetch(trackerWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Secret": webhookSecret,
      },
      body: JSON.stringify(payload),
    });

    const responseBody = await safeJson(response);

    if (!response.ok) {
      await WebhookDeliveryLog.findByIdAndUpdate(deliveryLog._id, {
        $set: {
          status: "FAILED",
          responseStatusCode: response.status,
          errorMessage:
            responseBody?.message ||
            `Webhook delivery failed with status ${response.status}`,
          attemptedAt: new Date(),
        },
      });
      return;
    }

    await WebhookDeliveryLog.findByIdAndUpdate(deliveryLog._id, {
      $set: {
        status: "SENT",
        responseStatusCode: response.status,
        errorMessage: "",
        attemptedAt: new Date(),
      },
    });
  } catch (error) {
    await WebhookDeliveryLog.findByIdAndUpdate(deliveryLog._id, {
      $set: {
        status: "FAILED",
        responseStatusCode: null,
        errorMessage: error.message,
        attemptedAt: new Date(),
      },
    });
  }
};

const sendIntegrationWebhookEvent = async ({
  eventType,
  destination,
  webhookSecret,
  sourceSystem = "GLOBAL_TRACKER",
  payload,
  eventId,
}) => {
  if (!destination) {
    return;
  }

  const outgoingEventId = eventId || (await generateWebhookEventId());

  const eventPayload = {
    eventId: outgoingEventId,
    eventType,
    sourceSystem,
    occurredAt: new Date().toISOString(),
    ...(payload || {}),
  };

  const deliveryLog = await WebhookDeliveryLog.create({
    eventId: eventPayload.eventId,
    eventType: eventPayload.eventType,
    sourceSystem: eventPayload.sourceSystem,
    destination,
    payload: eventPayload,
    status: "PENDING",
    attemptedAt: new Date(),
  });

  try {
    const response = await fetch(destination, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(webhookSecret ? { "X-Webhook-Secret": webhookSecret } : {}),
      },
      body: JSON.stringify(eventPayload),
    });

    const responseBody = await safeJson(response);

    if (!response.ok) {
      await WebhookDeliveryLog.findByIdAndUpdate(deliveryLog._id, {
        $set: {
          status: "FAILED",
          responseStatusCode: response.status,
          errorMessage:
            responseBody?.message ||
            `Webhook delivery failed with status ${response.status}`,
          attemptedAt: new Date(),
        },
      });
      return;
    }

    await WebhookDeliveryLog.findByIdAndUpdate(deliveryLog._id, {
      $set: {
        status: "SENT",
        responseStatusCode: response.status,
        errorMessage: "",
        attemptedAt: new Date(),
      },
    });
  } catch (error) {
    await WebhookDeliveryLog.findByIdAndUpdate(deliveryLog._id, {
      $set: {
        status: "FAILED",
        responseStatusCode: null,
        errorMessage: error.message,
        attemptedAt: new Date(),
      },
    });
  }
};

module.exports = {
  sendProgrammeWebhookEvent,
  sendIntegrationWebhookEvent,
};
