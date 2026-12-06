const Program = require("../models/Program");
const properties = require("../config/properties");

const PROGRAM_SLUGS = properties.programs.slugs;

const toProgramDto = (program) => ({
  id: program._id,
  code: program.code,
  slug: PROGRAM_SLUGS[program.code] || program.code.toLowerCase(),
  name: program.name,
  description: program.description,
  active: program.active,
  totalBeneficiaries: 0,
  createdAt: program.createdAt,
  updatedAt: program.updatedAt,
});

const getAllPrograms = async () => {
  const programs = await Program.find({}).sort({ createdAt: 1 });
  return programs.map(toProgramDto);
};

const getProgramById = async (programId) => {
  const program = await Program.findById(programId);

  if (!program) {
    return null;
  }

  return toProgramDto(program);
};

const seedPrograms = async () => {
  const seedData = [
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
  ];

  for (const program of seedData) {
    await Program.updateOne({ code: program.code }, { $set: program }, { upsert: true });
  }

  return seedData.length;
};

module.exports = {
  getAllPrograms,
  getProgramById,
  seedPrograms,
};
