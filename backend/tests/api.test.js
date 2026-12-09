process.env.NODE_ENV = "test";

const request = require("supertest");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

const app = require("../src/app");
const Program = require("../src/models/Program");
const Beneficiary = require("../src/models/Beneficiary");
const { ProgramEnrollment } = require("../src/models/ProgramEnrollment");
const ProcessedWebhookEvent = require("../src/models/ProcessedWebhookEvent");
const properties = require("../src/config/properties");

const webhookBeneficiaryFixture = {
  beneficiaryId: "BEN-55555",
  firstName: "Webhook",
  lastName: "Student",
  dateOfBirth: "2005-05-12",
  aadhaarNumber: "555555555555",
  phone: "9876501234",
  email: "webhook.student@nirmaan.org",
  location: {
    state: "Telangana",
    district: "Hyderabad",
    city: "Hyderabad",
  },
  educationLevel: "Class 12",
  consentGiven: true,
};

const webhookEnrollmentsFixture = [
  {
    enrollmentId: "ENR-55555",
    beneficiaryId: "BEN-55555",
    programCode: properties.programs.codes.schoolAdoption,
    status: "IN_PROGRESS",
    completionPercentage: 45,
    currentMilestone: "Academic assessment completed",
  },
];

const webhookHistoryFixture = [
  {
    eventId: "EVT-55555",
    eventType: properties.lifecycle.eventTypes.programmeStatusUpdated,
    beneficiaryId: "BEN-55555",
    enrollmentId: "ENR-55555",
    programCode: properties.programs.codes.schoolAdoption,
    newStatus: "IN_PROGRESS",
    milestone: "Academic assessment completed",
    occurredAt: new Date().toISOString(),
    sourceSystem: properties.webhook.sourceSystem,
  },
];

dotenv.config({ quiet: true });

jest.setTimeout(30000);

const buildResponse = (body, status = 200, ok = true) => ({
  ok,
  status,
  json: async () => body,
});

const testDbUri = process.env.MONGODB_TEST_URI || "mongodb://localhost:27017/nirmaan_test";

const loginAndGetToken = async (username = "admin") => {
  const response = await request(app)
    .post("/api/auth/login")
    .send({ username, password: "Nirmaan@123" });

  return response.body.data.accessToken;
};

const seedPrograms = async () => {
  await Program.insertMany([
    {
      code: properties.programs.codes.schoolAdoption,
      name: "School Adoption",
      description: "Education support programme",
      active: true,
    },
    {
      code: properties.programs.codes.skillDevelopment,
      name: "Skill Development",
      description: "Skills and employability development programme",
      active: true,
    },
    {
      code: properties.programs.codes.impactHiring,
      name: "Impact Hiring",
      description: "Employment transition and hiring support programme",
      active: true,
    },
  ]);
};

const createBeneficiaryPayload = (suffix = "01") => ({
  firstName: "Rahul",
  lastName: "Kumar",
  dateOfBirth: "2005-08-14",
  aadhaarNumber: `4312345600${suffix}`,
  phone: `98765432${suffix}`,
  email: `rahul${suffix}@example.com`,
  location: {
    state: "Telangana",
    district: "Hyderabad",
    city: "Hyderabad",
  },
  educationLevel: "Class 12",
  consentGiven: true,
});

describe("Backend API comprehensive tests", () => {
  beforeAll(async () => {
    try {
      await mongoose.connect(testDbUri, {
        serverSelectionTimeoutMS: 5000,
        directConnection: true,
        appName: "nirmaan-backend-tests",
        driverInfo: {
          name: "nirmaan-jest",
          version: "1.0.0",
        },
      });
    } catch (error) {
      throw new Error(
        `Unable to connect to MongoDB for tests at ${testDbUri}. Start MongoDB locally or set MONGODB_TEST_URI. Original error: ${error.message}`,
      );
    }
  });

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));

    await seedPrograms();

    global.fetch = jest.fn(async (url) => {
      const target = String(url);

      if (target.includes("/api/beneficiaries/BEN-55555/enrollments")) {
        return buildResponse({ success: true, data: webhookEnrollmentsFixture });
      }

      if (target.includes("/api/beneficiaries/BEN-55555")) {
        return buildResponse({ success: true, data: webhookBeneficiaryFixture });
      }

      if (target.includes("/api/enrollments/ENR-55555/history")) {
        return buildResponse({ success: true, data: webhookHistoryFixture });
      }

      if (target.endsWith("/api/beneficiaries")) {
        return buildResponse({ success: true, data: [] });
      }

      return buildResponse({ success: true, data: {} });
    });
  });

  afterAll(async () => {
    if (mongoose.connection?.db) {
      await mongoose.connection.db.dropDatabase();
    }
    await mongoose.disconnect();
  });

  it("GET /api/health returns UP", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.status).toBe("UP");
  });

  it("POST /api/auth/login returns token for valid demo user", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "Nirmaan@123" });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.accessToken).toBeTruthy();
    expect(response.body.data.user.role).toBe("ADMIN");
  });

  it("POST /api/auth/login rejects invalid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ username: "admin", password: "wrong-password" });

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Invalid credentials");
  });

  it("GET /api/programs is unauthorized without token", async () => {
    const response = await request(app).get("/api/programs");

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("GET /api/programs returns seeded programs for authenticated user", async () => {
    const token = await loginAndGetToken("operator");
    const response = await request(app)
      .get("/api/programs")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(3);
  });

  it("POST /api/beneficiaries creates beneficiary with generated BEN id", async () => {
    const token = await loginAndGetToken("operator");

    const response = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(createBeneficiaryPayload("11"));

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.beneficiaryId).toMatch(/^BEN-\d+$/);
  });

  it("POST /api/beneficiaries rejects future date of birth", async () => {
    const token = await loginAndGetToken("operator");
    const payload = createBeneficiaryPayload("12");
    payload.dateOfBirth = "2099-01-01";

    const response = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.errors).toContain("Date of birth cannot be in the future");
  });

  it("POST /api/beneficiaries rejects invalid aadhaar number", async () => {
    const token = await loginAndGetToken("operator");
    const payload = createBeneficiaryPayload("12");
    payload.aadhaarNumber = "123";

    const response = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.errors).toContain("Aadhaar number must be a 12-digit number");
  });

  it("POST /api/beneficiaries blocks a HIGH match on name, date of birth and mobile", async () => {
    const token = await loginAndGetToken("operator");
    const payload = createBeneficiaryPayload("13");

    await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    const duplicateResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...payload, email: "other@example.com", aadhaarNumber: "999999999913" });

    expect(duplicateResponse.statusCode).toBe(409);
    expect(duplicateResponse.body.success).toBe(false);
    expect(duplicateResponse.body.errors[0]).toMatch(/Possible duplicate of BEN-\d+: \d+% match \(HIGH\)/);
    const [match] = duplicateResponse.body.metadata.matches;
    expect(match.band).toBe("HIGH");
    const apaar = match.breakdown.find((item) => item.field === "apaarId");
    expect(apaar.result).toBe("NOT_COMPARED");
  });

  it("POST /api/beneficiaries ignores Aadhaar for duplicate checks", async () => {
    const token = await loginAndGetToken("operator");
    const payload = createBeneficiaryPayload("31");

    await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    const response = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...createBeneficiaryPayload("32"),
        firstName: "Sneha",
        lastName: "Reddy",
        dateOfBirth: "2003-01-20",
        aadhaarNumber: payload.aadhaarNumber,
      });

    expect(response.statusCode).toBe(201);
  });

  it("POST /api/beneficiaries allows a likely duplicate after a manual ID proof check", async () => {
    const token = await loginAndGetToken("operator");
    const payload = createBeneficiaryPayload("33");

    await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

    const twin = { ...payload, email: "twin33@example.com" };

    const blocked = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(twin);
    expect(blocked.statusCode).toBe(409);

    const incomplete = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...twin, idProof: { documentType: "BIRTH_CERTIFICATE", verified: false } });
    expect(incomplete.statusCode).toBe(409);

    const allowed = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...twin,
        idProof: {
          documentType: "BIRTH_CERTIFICATE",
          documentLast4: "AB-123456",
          verified: true,
        },
      });
    expect(allowed.statusCode).toBe(201);
    expect(allowed.body.data.identityVerification.documentLast4).toBe("3456");
    expect(allowed.body.data.identityVerification.reason).toBe("POSSIBLE_DUPLICATE_OVERRIDE");
  });

  it("POST /api/beneficiaries/match-check scores APAAR, father's name and name variants", async () => {
    const token = await loginAndGetToken("operator");
    const payload = {
      ...createBeneficiaryPayload("34"),
      firstName: "Mohd",
      lastName: "Imran",
      fatherName: "Abdul Rahim",
      apaarId: "123456789034",
    };

    const created = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);
    expect(created.statusCode).toBe(201);

    const variant = await request(app)
      .post("/api/beneficiaries/match-check")
      .set("Authorization", `Bearer ${token}`)
      .send({
        firstName: "Mohammed",
        lastName: "Imran",
        dateOfBirth: payload.dateOfBirth,
        fatherName: "Abdul Raheem",
      });
    expect(variant.statusCode).toBe(200);
    const best = variant.body.data.matches[0];
    expect(best.beneficiaryId).toBe(created.body.data.beneficiaryId);
    expect(best.band).toBe("HIGH");
    expect(variant.body.data.idProofTypes.length).toBeGreaterThan(5);

    const otherApaar = await request(app)
      .post("/api/beneficiaries/match-check")
      .set("Authorization", `Bearer ${token}`)
      .send({
        firstName: "Mohammed",
        lastName: "Imran",
        dateOfBirth: payload.dateOfBirth,
        fatherName: "Abdul Rahim",
        apaarId: "999999999999",
      });
    const capped = otherApaar.body.data.matches[0];
    expect(capped.score).toBeLessThanOrEqual(40);
    expect(capped.band).toBe("LOW");

    const sameApaar = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...createBeneficiaryPayload("35"), firstName: "Zara", apaarId: payload.apaarId });
    expect(sameApaar.statusCode).toBe(409);
    expect(sameApaar.body.errors[0]).toMatch(/APAAR ID already belongs to/);
  });

  it("POST /api/enrollments blocks duplicate active enrollment", async () => {
    const token = await loginAndGetToken("operator");

    const beneficiaryResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(createBeneficiaryPayload("14"));

    const beneficiaryId = beneficiaryResponse.body.data.beneficiaryId;

    const enrollmentPayload = {
      beneficiaryId,
      programCode: properties.programs.codes.schoolAdoption,
      status: "ENROLLED",
      enrollmentDate: "2026-11-01",
      coordinatorName: "Demo Coordinator",
      completionPercentage: 0,
      currentMilestone: "Onboarded",
      notes: "Test enrollment",
    };

    const firstResponse = await request(app)
      .post("/api/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send(enrollmentPayload);

    expect(firstResponse.statusCode).toBe(201);

    const duplicateResponse = await request(app)
      .post("/api/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send(enrollmentPayload);

    expect(duplicateResponse.statusCode).toBe(409);
    expect(duplicateResponse.body.errors).toContain(
      "An active enrolment for this beneficiary and programme already exists",
    );
  });

  it("PATCH /api/enrollments/:id/status rejects invalid transition without override", async () => {
    const token = await loginAndGetToken("operator");

    const beneficiaryResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(createBeneficiaryPayload("15"));

    const beneficiaryId = beneficiaryResponse.body.data.beneficiaryId;

    const createEnrollmentResponse = await request(app)
      .post("/api/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({
        beneficiaryId,
        programCode: properties.programs.codes.schoolAdoption,
        status: "ENROLLED",
        enrollmentDate: "2026-11-02",
        coordinatorName: "Demo Coordinator",
      });

    const enrollmentId = createEnrollmentResponse.body.data.enrollmentId;

    const invalidTransitionResponse = await request(app)
      .patch(`/api/enrollments/${enrollmentId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        status: "NOT_ELIGIBLE",
        milestone: "Onboarded",
        completionPercentage: 20,
      });

    expect(invalidTransitionResponse.statusCode).toBe(400);
    expect(invalidTransitionResponse.body.errors[0]).toContain(
      "Invalid status transition",
    );
  });

  it("PATCH /api/enrollments/:id/status allows override and sets completion to 100 for COMPLETED", async () => {
    const token = await loginAndGetToken("operator");

    const beneficiaryResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(createBeneficiaryPayload("16"));

    const beneficiaryId = beneficiaryResponse.body.data.beneficiaryId;

    const createEnrollmentResponse = await request(app)
      .post("/api/enrollments")
      .set("Authorization", `Bearer ${token}`)
      .send({
        beneficiaryId,
        programCode: properties.programs.codes.schoolAdoption,
        status: "ENROLLED",
        enrollmentDate: "2026-11-03",
        coordinatorName: "Demo Coordinator",
      });

    const enrollmentId = createEnrollmentResponse.body.data.enrollmentId;

    const response = await request(app)
      .patch(`/api/enrollments/${enrollmentId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        status: "COMPLETED",
        milestone: "School programme completed",
        completionPercentage: 35,
        authorizedOverride: true,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.completionPercentage).toBe(100);
    expect(response.body.data.status).toBe("COMPLETED");
  });

  it("POST /api/tracker/webhooks/programme-events rejects invalid secret", async () => {
    const response = await request(app)
      .post("/api/tracker/webhooks/programme-events")
      .set("X-Webhook-Secret", "wrong-secret")
      .send({
        eventId: "EVT-12345",
        eventType: properties.webhook.eventTypes.programmeStatusUpdated,
        sourceSystem: properties.webhook.sourceSystem,
        beneficiaryId: "BEN-55555",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("POST /api/tracker/webhooks/programme-events processes and de-duplicates events", async () => {
    const payload = {
      eventId: "evt-webhook-1001",
      eventType: properties.webhook.eventTypes.programmeStatusUpdated,
      sourceSystem: properties.webhook.sourceSystem,
      beneficiaryId: "BEN-55555",
      enrollmentId: "ENR-55555",
      programCode: properties.programs.codes.schoolAdoption,
      occurredAt: new Date().toISOString(),
    };

    const firstResponse = await request(app)
      .post("/api/tracker/webhooks/programme-events")
      .set("X-Webhook-Secret", properties.webhook.secret)
      .send(payload);

    expect(firstResponse.statusCode).toBe(200);
    expect(firstResponse.body.success).toBe(true);
    expect(firstResponse.body.data.status).toBe("PROCESSED");

    const secondResponse = await request(app)
      .post("/api/tracker/webhooks/programme-events")
      .set("X-Webhook-Secret", properties.webhook.secret)
      .send(payload);

    expect(secondResponse.statusCode).toBe(200);
    expect(secondResponse.body.success).toBe(true);
    expect(secondResponse.body.data.status).toBe("DUPLICATE");

    const rows = await ProcessedWebhookEvent.find({ eventId: "EVT-WEBHOOK-1001" }).lean();
    expect(rows).toHaveLength(1);
  });

  it("POST /api/tracker/integration-events/:eventId/retry retries failed event", async () => {
    const adminToken = await loginAndGetToken("admin");

    await ProcessedWebhookEvent.create({
      sourceSystem: properties.webhook.sourceSystem,
      eventId: "EVT-RETRY-1",
      eventType: properties.webhook.eventTypes.programmeStatusUpdated,
      beneficiaryId: "BEN-55555",
      enrollmentId: "ENR-55555",
      programCode: properties.programs.codes.schoolAdoption,
      payload: {
        eventId: "EVT-RETRY-1",
        eventType: properties.webhook.eventTypes.programmeStatusUpdated,
        sourceSystem: properties.webhook.sourceSystem,
        beneficiaryId: "BEN-55555",
        enrollmentId: "ENR-55555",
        programCode: properties.programs.codes.schoolAdoption,
      },
      status: "FAILED",
      retryCount: 0,
      errorMessage: "Simulated failure",
    });

    const response = await request(app)
      .post("/api/tracker/integration-events/EVT-RETRY-1/retry")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.processingStatus).toBe("PROCESSED");
    expect(response.body.data.retryCount).toBe(1);
  });

  it("POST /api/tracker/referrals supports idempotency and GET list returns created referral", async () => {
    const operatorToken = await loginAndGetToken("operator");

    const beneficiaryResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send(createBeneficiaryPayload("18"));

    const beneficiaryId = beneficiaryResponse.body.data.beneficiaryId;
    const idempotencyKey = "test-ref-idempotency-1";
    const payload = {
      beneficiaryId,
      sourceProgramCode: properties.programs.codes.schoolAdoption,
      targetProgramCode: properties.programs.codes.skillDevelopment,
      reason: "Needs advanced training",
      notes: "Initial referral from test case",
    };

    const createOne = await request(app)
      .post("/api/tracker/referrals")
      .set("Authorization", `Bearer ${operatorToken}`)
      .set("Idempotency-Key", idempotencyKey)
      .send(payload);

    expect(createOne.statusCode).toBe(201);
    expect(createOne.body.success).toBe(true);
    expect(createOne.body.data.referralId).toMatch(/^REF-\d+$/);

    const createTwo = await request(app)
      .post("/api/tracker/referrals")
      .set("Authorization", `Bearer ${operatorToken}`)
      .set("Idempotency-Key", idempotencyKey)
      .send(payload);

    expect(createTwo.statusCode).toBe(201);
    expect(createTwo.body.data.referralId).toBe(createOne.body.data.referralId);

    const listResponse = await request(app)
      .get("/api/tracker/referrals")
      .set("Authorization", `Bearer ${operatorToken}`)
      .query({ beneficiaryId });

    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.success).toBe(true);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].referralId).toBe(createOne.body.data.referralId);
  });

  it("POST /api/tracker/duplicates/detect and PATCH decision closes review", async () => {
    const operatorToken = await loginAndGetToken("operator");
    const adminToken = await loginAndGetToken("admin");

    const existingBeneficiaryPayload = createBeneficiaryPayload("19");
    const beneficiaryResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send(existingBeneficiaryPayload);

    expect(beneficiaryResponse.statusCode).toBe(201);

    const detectResponse = await request(app)
      .post("/api/tracker/duplicates/detect")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send({
        beneficiaryId: "BEN-INCOMING-1",
        fullName: "Incoming Student",
        aadhaarNumber: "777777777771",
        phone: existingBeneficiaryPayload.phone,
        email: "incoming@example.org",
      });

    expect(detectResponse.statusCode).toBe(201);
    expect(detectResponse.body.success).toBe(true);
    expect(detectResponse.body.data.reviewId).toMatch(/^DUP-\d+$/);
    expect(detectResponse.body.data.status).toBe("PENDING_REVIEW");

    const reviewId = detectResponse.body.data.reviewId;

    const decisionResponse = await request(app)
      .patch(`/api/tracker/duplicates/${reviewId}/decision`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        action: "CONFIRM_NEW",
        idProof: { documentType: "SCHOOL_ID", documentLast4: "7781", verified: true },
        notes: "Confirmed as a new profile",
      });

    expect(decisionResponse.statusCode).toBe(200);
    expect(decisionResponse.body.success).toBe(true);
    expect(decisionResponse.body.data.reviewId).toBe(reviewId);
    expect(decisionResponse.body.data.status).toBe("CONFIRMED_NEW");
  });

  it("POST /api/tracker/integrations/configs and PATCH updates status", async () => {
    const adminToken = await loginAndGetToken("admin");

    const createResponse = await request(app)
      .post("/api/tracker/integrations/configs")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        integrationName: "Programme Portal",
        programmeCode: properties.programs.codes.schoolAdoption,
        webhookUrl: "https://example.org/webhooks/programme",
        webhookSecret: "demo-secret",
        apiCredentialKey: "PORTAL_KEY",
        subscribedEvents: ["referral.approved", "referral.rejected"],
      });

    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.body.success).toBe(true);
    expect(createResponse.body.data.programmeCode).toBe(properties.programs.codes.schoolAdoption);

    const configId = createResponse.body.data.id;

    const patchResponse = await request(app)
      .patch(`/api/tracker/integrations/configs/${configId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "INACTIVE" });

    expect(patchResponse.statusCode).toBe(200);
    expect(patchResponse.body.success).toBe(true);
    expect(patchResponse.body.data.status).toBe("INACTIVE");

    const listResponse = await request(app)
      .get("/api/tracker/integrations/configs")
      .set("Authorization", `Bearer ${adminToken}`)
      .query({ programmeCode: properties.programs.codes.schoolAdoption });

    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.body.success).toBe(true);
    expect(listResponse.body.data).toHaveLength(1);
    expect(listResponse.body.data[0].status).toBe("INACTIVE");
  });

  it("GET /api/tracker/audit-logs returns referral audit entries", async () => {
    const operatorToken = await loginAndGetToken("operator");
    const stewardToken = await loginAndGetToken("operator");

    const beneficiaryResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send(createBeneficiaryPayload("20"));

    const createReferralResponse = await request(app)
      .post("/api/tracker/referrals")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send({
        beneficiaryId: beneficiaryResponse.body.data.beneficiaryId,
        sourceProgramCode: properties.programs.codes.schoolAdoption,
        targetProgramCode: properties.programs.codes.skillDevelopment,
        reason: "Audit test referral",
      });

    expect(createReferralResponse.statusCode).toBe(201);

    const auditResponse = await request(app)
      .get("/api/tracker/audit-logs")
      .set("Authorization", `Bearer ${stewardToken}`)
      .query({
        action: "REFERRAL_CREATED",
        entityType: "REFERRAL",
        entityId: createReferralResponse.body.data.referralId,
      });

    expect(auditResponse.statusCode).toBe(200);
    expect(auditResponse.body.success).toBe(true);
    expect(auditResponse.body.data.length).toBeGreaterThan(0);
    expect(auditResponse.body.data[0].action).toBe("REFERRAL_CREATED");
    expect(auditResponse.body.data[0].entityType).toBe("REFERRAL");
  });

  it("VIEWER cannot create referrals", async () => {
    const operatorToken = await loginAndGetToken("operator");
    const viewerToken = await loginAndGetToken("viewer");

    const beneficiaryResponse = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send(createBeneficiaryPayload("21"));

    const response = await request(app)
      .post("/api/tracker/referrals")
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({
        beneficiaryId: beneficiaryResponse.body.data.beneficiaryId,
        sourceProgramCode: properties.programs.codes.schoolAdoption,
        targetProgramCode: properties.programs.codes.skillDevelopment,
        reason: "Viewer should be forbidden",
      });

    expect(response.statusCode).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("VIEWER cannot run duplicate detection", async () => {
    const viewerToken = await loginAndGetToken("viewer");

    const response = await request(app)
      .post("/api/tracker/duplicates/detect")
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({
        beneficiaryId: "BEN-INCOMING-2",
        aadhaarNumber: "777777777772",
        phone: "9999999999",
      });

    expect(response.statusCode).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("PROGRAMME_OPERATOR can decide duplicate reviews", async () => {
    const operatorToken = await loginAndGetToken("operator");

    const beneficiaryPayload = createBeneficiaryPayload("22");
    await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send(beneficiaryPayload);

    const detectResponse = await request(app)
      .post("/api/tracker/duplicates/detect")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send({
        beneficiaryId: "BEN-INCOMING-3",
        fullName: `${beneficiaryPayload.firstName} ${beneficiaryPayload.lastName}`,
        dateOfBirth: beneficiaryPayload.dateOfBirth,
        phone: beneficiaryPayload.phone,
      });

    const reviewId = detectResponse.body.data.reviewId;

    const decisionResponse = await request(app)
      .patch(`/api/tracker/duplicates/${reviewId}/decision`)
      .set("Authorization", `Bearer ${operatorToken}`)
      .send({
        action: "CONFIRM_NEW",
        idProof: { documentType: "SCHOOL_ID", documentLast4: "7781", verified: true },
        notes: "Operator can decide",
      });

    expect(decisionResponse.statusCode).toBe(200);
    expect(decisionResponse.body.data.status).toBe("CONFIRMED_NEW");
  });

  it("PROGRAMME_OPERATOR can create integration configs", async () => {
    const operatorToken = await loginAndGetToken("operator");

    const response = await request(app)
      .post("/api/tracker/integrations/configs")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send({
        integrationName: "Operator Integration",
        programmeCode: properties.programs.codes.skillDevelopment,
        webhookUrl: "https://example.org/webhooks/skills",
        webhookSecret: "demo-secret",
      });

    expect(response.statusCode).toBe(201);
  });

  it("VIEWER cannot read audit logs", async () => {
    const viewerToken = await loginAndGetToken("viewer");

    const response = await request(app)
      .get("/api/tracker/audit-logs")
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(response.statusCode).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("VIEWER cannot run admin-only reconciliation", async () => {
    const token = await loginAndGetToken("viewer");

    const response = await request(app)
      .post("/api/tracker/reconciliation/run")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("VIEWER cannot create beneficiaries", async () => {
    const token = await loginAndGetToken("viewer");

    const response = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${token}`)
      .send(createBeneficiaryPayload("17"));

    expect(response.statusCode).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it("returns not found response for unknown route", async () => {
    const response = await request(app).get("/api/not-a-real-route");

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Route not found");
  });
  it("ADMIN creates a user with a role, and the new user can sign in", async () => {
    const adminToken = await loginAndGetToken("admin");

    const created = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        username: "field.officer",
        fullName: "Field Officer",
        email: "field@nirmaan.demo",
        role: "VIEWER",
        password: "Field@1234",
      });

    expect(created.statusCode).toBe(201);
    expect(created.body.data.userId).toMatch(/^USR-\d+$/);
    expect(created.body.data.role).toBe("VIEWER");
    expect(created.body.data.passwordHash).toBeUndefined();

    const duplicate = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ username: "Field.Officer", fullName: "X", role: "VIEWER", password: "Field@1234" });
    expect(duplicate.statusCode).toBe(409);

    const login = await request(app)
      .post("/api/auth/login")
      .send({ username: "field.officer", password: "Field@1234" });
    expect(login.statusCode).toBe(200);
    expect(login.body.data.user.role).toBe("VIEWER");
  });

  it("ADMIN changes a role and it applies to the existing token at once", async () => {
    const adminToken = await loginAndGetToken("admin");

    const created = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ username: "promote.me", fullName: "Promote Me", role: "VIEWER", password: "Promote@123" });

    const login = await request(app)
      .post("/api/auth/login")
      .send({ username: "promote.me", password: "Promote@123" });
    const userToken = login.body.data.accessToken;

    const beforeChange = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${userToken}`)
      .send(createBeneficiaryPayload("41"));
    expect(beforeChange.statusCode).toBe(403);

    const promoted = await request(app)
      .patch(`/api/users/${created.body.data.userId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "PROGRAMME_OPERATOR" });
    expect(promoted.statusCode).toBe(200);

    const afterChange = await request(app)
      .post("/api/beneficiaries")
      .set("Authorization", `Bearer ${userToken}`)
      .send(createBeneficiaryPayload("41"));
    expect(afterChange.statusCode).toBe(201);

    const deactivated = await request(app)
      .patch(`/api/users/${created.body.data.userId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ active: false });
    expect(deactivated.statusCode).toBe(200);

    const blocked = await request(app)
      .get("/api/beneficiaries")
      .set("Authorization", `Bearer ${userToken}`);
    expect(blocked.statusCode).toBe(401);
  });

  it("ADMIN cannot remove the last active admin", async () => {
    const adminToken = await loginAndGetToken("admin");
    const list = await request(app).get("/api/users").set("Authorization", `Bearer ${adminToken}`);
    const admin = list.body.data.users.find((item) => item.username === "admin");

    const response = await request(app)
      .patch(`/api/users/${admin.userId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "VIEWER" });

    expect(response.statusCode).toBe(400);
  });

  it("PROGRAMME_OPERATOR can list users but cannot create users or change roles", async () => {
    const operatorToken = await loginAndGetToken("operator");

    const list = await request(app).get("/api/users").set("Authorization", `Bearer ${operatorToken}`);
    expect(list.statusCode).toBe(200);
    expect(list.body.data.roles).toEqual(["ADMIN", "PROGRAMME_OPERATOR", "VIEWER"]);

    const create = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${operatorToken}`)
      .send({ username: "sneaky", fullName: "Sneaky", role: "ADMIN", password: "Sneaky@123" });
    expect(create.statusCode).toBe(403);

    const target = list.body.data.users.find((item) => item.username === "operator");
    const promote = await request(app)
      .patch(`/api/users/${target.userId}`)
      .set("Authorization", `Bearer ${operatorToken}`)
      .send({ role: "ADMIN" });
    expect(promote.statusCode).toBe(403);
  });

  it("VIEWER can read data but cannot see the admin section or users", async () => {
    const viewerToken = await loginAndGetToken("viewer");

    const beneficiaries = await request(app)
      .get("/api/beneficiaries")
      .set("Authorization", `Bearer ${viewerToken}`);
    expect(beneficiaries.statusCode).toBe(200);

    const donors = await request(app).get("/api/donors").set("Authorization", `Bearer ${viewerToken}`);
    expect(donors.statusCode).toBe(200);

    const users = await request(app).get("/api/users").set("Authorization", `Bearer ${viewerToken}`);
    expect(users.statusCode).toBe(403);

    const configs = await request(app)
      .get("/api/tracker/integrations/configs")
      .set("Authorization", `Bearer ${viewerToken}`);
    expect(configs.statusCode).toBe(403);
  });

});
