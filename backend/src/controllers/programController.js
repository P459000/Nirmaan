const mongoose = require("mongoose");
const {
  getAllPrograms,
  getProgramById,
} = require("../services/programService");

const listPrograms = async (req, res, next) => {
  try {
    const programs = await getAllPrograms();

    res.status(200).json({
      success: true,
      message: "Programmes fetched successfully",
      data: programs,
    });
  } catch (error) {
    next(error);
  }
};

const getProgram = async (req, res, next) => {
  try {
    const { programId } = req.params;

    if (!mongoose.isValidObjectId(programId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid programId",
        errors: [],
      });
    }

    const program = await getProgramById(programId);

    if (!program) {
      return res.status(404).json({
        success: false,
        message: "Programme not found",
        errors: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Programme fetched successfully",
      data: program,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listPrograms,
  getProgram,
};
