const {
  createBeneficiary,
  listBeneficiaries,
  getBeneficiaryByBeneficiaryId,
  updateBeneficiaryByBeneficiaryId,
} = require("../services/beneficiaryService");
const { getTrackerJourneyByBeneficiaryId } = require("../services/trackerService");
const {
  createDuplicateReview,
  findPotentialMatches,
  ID_PROOF_TYPES,
} = require("../services/duplicateReviewService");
const { getStoredResponse, storeResponse } = require("../services/idempotencyService");

const IDEMPOTENCY_ENDPOINT = "POST:/api/beneficiaries";

const createBeneficiaryHandler = async (req, res, next) => {
  try {
    const idempotencyKey = req.header("Idempotency-Key") || "";

    const stored = await getStoredResponse({
      idempotencyKey,
      endpoint: IDEMPOTENCY_ENDPOINT,
      payload: req.body,
    });

    if (stored) {
      return res.status(stored.status).json(stored.body);
    }

    const beneficiary = await createBeneficiary(req.body, req.user?.username || "SYSTEM");

    const responseBody = {
      success: true,
      message: "Beneficiary created successfully",
      data: beneficiary,
    };

    await storeResponse({
      idempotencyKey,
      endpoint: IDEMPOTENCY_ENDPOINT,
      payload: req.body,
      status: 201,
      body: responseBody,
    });

    return res.status(201).json(responseBody);
  } catch (error) {
    if (error.statusCode === 409) {
      try {
        await createDuplicateReview(req.body, req.user?.username || "SYSTEM");
      } catch (reviewError) {
        // Duplicate review creation is best-effort.
      }
    }

    return next(error);
  }
};

const listBeneficiariesHandler = async (req, res, next) => {
  try {
    const beneficiaries = await listBeneficiaries(req.query);

    return res.status(200).json({
      success: true,
      message: "Beneficiaries fetched successfully",
      data: beneficiaries,
    });
  } catch (error) {
    return next(error);
  }
};

const getBeneficiaryHandler = async (req, res, next) => {
  try {
    const beneficiary = await getBeneficiaryByBeneficiaryId(req.params.beneficiaryId);

    if (!beneficiary) {
      return res.status(404).json({
        success: false,
        message: "Beneficiary not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Beneficiary fetched successfully",
      data: beneficiary,
    });
  } catch (error) {
    return next(error);
  }
};

const updateBeneficiaryHandler = async (req, res, next) => {
  try {
    const beneficiary = await updateBeneficiaryByBeneficiaryId(
      req.params.beneficiaryId,
      req.body,
    );

    if (!beneficiary) {
      return res.status(404).json({
        success: false,
        message: "Beneficiary not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Beneficiary updated successfully",
      data: beneficiary,
    });
  } catch (error) {
    return next(error);
  }
};

// Scores possible duplicates before the form is submitted. Saves nothing.
const matchCheckHandler = async (req, res, next) => {
  try {
    const matches = await findPotentialMatches(req.body || {}, {
      excludeBeneficiaryId: req.body?.excludeBeneficiaryId,
    });

    return res.status(200).json({
      success: true,
      message: matches.length ? "Possible matches found" : "No possible matches",
      data: {
        matches,
        idProofTypes: Object.entries(ID_PROOF_TYPES).map(([value, label]) => ({ value, label })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const searchBeneficiariesHandler = async (req, res, next) => {
  try {
    const beneficiaries = await listBeneficiaries(req.body || {});

    return res.status(200).json({
      success: true,
      message: "Beneficiaries fetched successfully",
      data: beneficiaries,
    });
  } catch (error) {
    return next(error);
  }
};

const getBeneficiaryJourneyHandler = async (req, res, next) => {
  try {
    const journey = await getTrackerJourneyByBeneficiaryId(req.params.beneficiaryId);

    return res.status(200).json({
      success: true,
      message:
        journey.beneficiary || journey.enrollments.length || journey.events.length
          ? "Beneficiary journey fetched successfully"
          : "Beneficiary journey is empty",
      data: journey,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  matchCheckHandler,
  createBeneficiaryHandler,
  listBeneficiariesHandler,
  getBeneficiaryHandler,
  updateBeneficiaryHandler,
  searchBeneficiariesHandler,
  getBeneficiaryJourneyHandler,
};
