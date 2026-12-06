import {
  ENROLLMENT_STATUSES,
  PROGRAM_CODE_LIST,
  formatProgramLabel,
} from "./constants";

describe("frontend constants", () => {
  it("has the three core programme codes", () => {
    expect(PROGRAM_CODE_LIST).toHaveLength(3);
    expect(PROGRAM_CODE_LIST).toContain("SCHOOL_ADOPTION");
    expect(PROGRAM_CODE_LIST).toContain("SKILL_DEVELOPMENT");
    expect(PROGRAM_CODE_LIST).toContain("IMPACT_HIRING");
  });

  it("formats programme labels in title case", () => {
    expect(formatProgramLabel("SCHOOL_ADOPTION")).toBe("School Adoption");
    expect(formatProgramLabel("IMPACT_HIRING")).toBe("Impact Hiring");
  });

  it("contains expected lifecycle statuses", () => {
    expect(ENROLLMENT_STATUSES).toContain("IN_PROGRESS");
    expect(ENROLLMENT_STATUSES).toContain("COMPLETED");
  });
});
