const {
  createEnrollment,
  listEnrollments,
  getEnrollmentByEnrollmentId,
  getEnrollmentsByBeneficiaryId,
  updateEnrollmentByEnrollmentId,
  updateEnrollmentStatusByEnrollmentId,
  getEnrollmentStatusHistory,
} = require("../services/enrollmentService");

const createEnrollmentHandler = async (req, res, next) => {
  try {
    const enrollment = await createEnrollment(req.body);

    return res.status(201).json({
      success: true,
      message: "Enrollment created successfully",
      data: enrollment,
    });
  } catch (error) {
    return next(error);
  }
};

const listEnrollmentsHandler = async (req, res, next) => {
  try {
    const enrollments = await listEnrollments(req.query);

    return res.status(200).json({
      success: true,
      message: "Enrollments fetched successfully",
      data: enrollments,
    });
  } catch (error) {
    return next(error);
  }
};

const getEnrollmentHandler = async (req, res, next) => {
  try {
    const enrollment = await getEnrollmentByEnrollmentId(req.params.enrollmentId);

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Enrollment fetched successfully",
      data: enrollment,
    });
  } catch (error) {
    return next(error);
  }
};

const getBeneficiaryEnrollmentsHandler = async (req, res, next) => {
  try {
    const enrollments = await getEnrollmentsByBeneficiaryId(req.params.beneficiaryId);

    return res.status(200).json({
      success: true,
      message: "Beneficiary enrollments fetched successfully",
      data: enrollments,
    });
  } catch (error) {
    return next(error);
  }
};

const updateEnrollmentHandler = async (req, res, next) => {
  try {
    const enrollment = await updateEnrollmentByEnrollmentId(
      req.params.enrollmentId,
      req.body,
    );

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Enrollment updated successfully",
      data: enrollment,
    });
  } catch (error) {
    return next(error);
  }
};

const updateEnrollmentStatusHandler = async (req, res, next) => {
  try {
    const enrollment = await updateEnrollmentStatusByEnrollmentId(
      req.params.enrollmentId,
      req.body,
    );

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Enrollment status updated successfully",
      data: enrollment,
    });
  } catch (error) {
    return next(error);
  }
};

const getEnrollmentStatusHistoryHandler = async (req, res, next) => {
  try {
    const enrollment = await getEnrollmentByEnrollmentId(req.params.enrollmentId);

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found",
        errors: [],
      });
    }

    const history = await getEnrollmentStatusHistory(req.params.enrollmentId);

    return res.status(200).json({
      success: true,
      message: "Enrollment status history fetched successfully",
      data: history,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createEnrollmentHandler,
  listEnrollmentsHandler,
  getEnrollmentHandler,
  getBeneficiaryEnrollmentsHandler,
  updateEnrollmentHandler,
  updateEnrollmentStatusHandler,
  getEnrollmentStatusHistoryHandler,
};
