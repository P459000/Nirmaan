const {
  listDonors,
  createDonor,
  getDonorWithBeneficiaries,
} = require("../services/donorService");

const listDonorsHandler = async (req, res, next) => {
  try {
    const donors = await listDonors();
    return res.status(200).json({
      success: true,
      message: "Donors fetched successfully",
      data: donors,
    });
  } catch (error) {
    return next(error);
  }
};

const createDonorHandler = async (req, res, next) => {
  try {
    const donor = await createDonor(req.body || {});
    return res.status(201).json({
      success: true,
      message: "Donor created successfully",
      data: donor,
    });
  } catch (error) {
    return next(error);
  }
};

const getDonorHandler = async (req, res, next) => {
  try {
    const donor = await getDonorWithBeneficiaries(req.params.donorId);
    if (!donor) {
      return res.status(404).json({
        success: false,
        message: "Donor not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Donor fetched successfully",
      data: donor,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listDonorsHandler,
  createDonorHandler,
  getDonorHandler,
};
