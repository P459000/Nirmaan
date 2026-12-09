const dotenv = require("dotenv");

dotenv.config();

const mongoose = require("mongoose");
const { connectDatabase } = require("./src/config/database");
const Program = require("./src/models/Program");
const { Donor } = require("./src/models/Donor");
const { toNameKey } = require("./src/services/donorService");
const Beneficiary = require("./src/models/Beneficiary");
const { ProgramEnrollment } = require("./src/models/ProgramEnrollment");
const LifecycleEvent = require("./src/models/LifecycleEvent");
const UnifiedBeneficiary = require("./src/models/UnifiedBeneficiary");
const UnifiedEnrollment = require("./src/models/UnifiedEnrollment");
const UnifiedLifecycleEvent = require("./src/models/UnifiedLifecycleEvent");
const Recommendation = require("./src/models/Recommendation");
const Alert = require("./src/models/Alert");
const ProcessedWebhookEvent = require("./src/models/ProcessedWebhookEvent");
const WebhookDeliveryLog = require("./src/models/WebhookDeliveryLog");
const Counter = require("./src/models/Counter");
const Referral = require("./src/models/Referral");
const DuplicateReview = require("./src/models/DuplicateReview");
const IntegrationConfig = require("./src/models/IntegrationConfig");
const AuditLog = require("./src/models/AuditLog");
const IdempotencyRecord = require("./src/models/IdempotencyRecord");
const properties = require("./src/config/properties");

const now = new Date();
const dayMs = 24 * 60 * 60 * 1000;

const programs = [
  {
    code: properties.programs.codes.schoolAdoption,
    name: "School Adoption",
    description: "School-level support for retention, attendance, and foundational learning",
    active: true,
  },
  {
    code: properties.programs.codes.skillDevelopment,
    name: "Skill Development",
    description: "Job-ready skills training with assessments and certification",
    active: true,
  },
  {
    code: properties.programs.codes.impactHiring,
    name: "Impact Hiring",
    description: "Placement and early-career transition support for youth",
    active: true,
  },
];

const beneficiaries = [
  { beneficiaryId: "BEN-21001", firstName: "Aarav", lastName: "Patel", dateOfBirth: new Date("2006-03-11"), phone: "9876501001", email: "aarav.patel@nirmaan-demo.in", location: { state: "Gujarat", district: "Ahmedabad", city: "Ahmedabad" }, educationLevel: "Class 12", donorName: "HDFC Bank CSR", consentGiven: true },
  { beneficiaryId: "BEN-21002", firstName: "Ananya", lastName: "Rao", dateOfBirth: new Date("2005-08-22"), phone: "9876501002", email: "ananya.rao@nirmaan-demo.in", location: { state: "Karnataka", district: "Bengaluru Urban", city: "Bengaluru" }, educationLevel: "Diploma", donorName: "Infosys Foundation", consentGiven: true },
  { beneficiaryId: "BEN-21003", firstName: "Rohan", lastName: "Sharma", dateOfBirth: new Date("2004-12-03"), phone: "9876501003", email: "rohan.sharma@nirmaan-demo.in", location: { state: "Delhi", district: "New Delhi", city: "New Delhi" }, educationLevel: "Graduate", donorName: "Wipro Cares", consentGiven: true },
  { beneficiaryId: "BEN-21004", firstName: "Sneha", lastName: "Kulkarni", dateOfBirth: new Date("2007-01-17"), phone: "9876501004", email: "sneha.kulkarni@nirmaan-demo.in", location: { state: "Maharashtra", district: "Pune", city: "Pune" }, educationLevel: "Class 11", donorName: "Tata Trusts", consentGiven: true },
  { beneficiaryId: "BEN-21005", firstName: "Vikram", lastName: "Singh", dateOfBirth: new Date("2006-06-09"), phone: "9876501005", email: "vikram.singh@nirmaan-demo.in", location: { state: "Rajasthan", district: "Jaipur", city: "Jaipur" }, educationLevel: "Class 12", donorName: "Ashok Leyland Foundation", consentGiven: true },
  { beneficiaryId: "BEN-21006", firstName: "Meera", lastName: "Nair", dateOfBirth: new Date("2005-11-30"), phone: "9876501006", email: "meera.nair@nirmaan-demo.in", location: { state: "Kerala", district: "Ernakulam", city: "Kochi" }, educationLevel: "Diploma", donorName: "HDFC Bank CSR", consentGiven: true },
  { beneficiaryId: "BEN-21007", firstName: "Aditya", lastName: "Verma", dateOfBirth: new Date("2004-04-25"), phone: "9876501007", email: "aditya.verma@nirmaan-demo.in", location: { state: "Uttar Pradesh", district: "Lucknow", city: "Lucknow" }, educationLevel: "Graduate", donorName: "Infosys Foundation", consentGiven: true },
  { beneficiaryId: "BEN-21008", firstName: "Pooja", lastName: "Iyer", dateOfBirth: new Date("2008-02-13"), phone: "9876501008", email: "pooja.iyer@nirmaan-demo.in", location: { state: "Tamil Nadu", district: "Chennai", city: "Chennai" }, educationLevel: "Class 10", donorName: "Wipro Cares", consentGiven: true },
  { beneficiaryId: "BEN-21009", firstName: "Karan", lastName: "Yadav", dateOfBirth: new Date("2006-09-19"), phone: "9876501009", email: "karan.yadav@nirmaan-demo.in", location: { state: "Haryana", district: "Gurugram", city: "Gurugram" }, educationLevel: "Class 12", donorName: "Tata Trusts", consentGiven: true },
  { beneficiaryId: "BEN-21010", firstName: "Nisha", lastName: "Bose", dateOfBirth: new Date("2005-07-07"), phone: "9876501010", email: "nisha.bose@nirmaan-demo.in", location: { state: "West Bengal", district: "Kolkata", city: "Kolkata" }, educationLevel: "Diploma", donorName: "Ashok Leyland Foundation", consentGiven: true },
  { beneficiaryId: "BEN-21011", firstName: "Farhan", lastName: "Ali", dateOfBirth: new Date("2004-10-15"), phone: "9876501011", email: "farhan.ali@nirmaan-demo.in", location: { state: "Telangana", district: "Hyderabad", city: "Hyderabad" }, educationLevel: "Graduate", donorName: "HDFC Bank CSR", consentGiven: true },
  { beneficiaryId: "BEN-21012", firstName: "Kavya", lastName: "Reddy", dateOfBirth: new Date("2007-05-28"), phone: "9876501012", email: "kavya.reddy@nirmaan-demo.in", location: { state: "Andhra Pradesh", district: "Visakhapatnam", city: "Visakhapatnam" }, educationLevel: "Class 11", donorName: "Infosys Foundation", consentGiven: true },
  { beneficiaryId: "BEN-21013", firstName: "Rahul", lastName: "Das", dateOfBirth: new Date("2006-01-05"), phone: "9876501013", email: "rahul.das@nirmaan-demo.in", location: { state: "Odisha", district: "Khordha", city: "Bhubaneswar" }, educationLevel: "Class 12", donorName: "Wipro Cares", consentGiven: true },
  { beneficiaryId: "BEN-21014", firstName: "Priya", lastName: "Mishra", dateOfBirth: new Date("2005-03-23"), phone: "9876501014", email: "priya.mishra@nirmaan-demo.in", location: { state: "Madhya Pradesh", district: "Bhopal", city: "Bhopal" }, educationLevel: "Diploma", donorName: "Tata Trusts", consentGiven: true },
  { beneficiaryId: "BEN-21015", firstName: "Siddharth", lastName: "Gupta", dateOfBirth: new Date("2004-06-14"), phone: "9876501015", email: "siddharth.gupta@nirmaan-demo.in", location: { state: "Punjab", district: "Ludhiana", city: "Ludhiana" }, educationLevel: "Graduate", donorName: "Ashok Leyland Foundation", consentGiven: true },
  { beneficiaryId: "BEN-21016", firstName: "Neha", lastName: "Choudhary", dateOfBirth: new Date("2008-11-02"), phone: "9876501016", email: "neha.choudhary@nirmaan-demo.in", location: { state: "Bihar", district: "Patna", city: "Patna" }, educationLevel: "Class 10", donorName: "HDFC Bank CSR", consentGiven: true },
  { beneficiaryId: "BEN-21017", firstName: "Manish", lastName: "Jain", dateOfBirth: new Date("2006-12-21"), phone: "9876501017", email: "manish.jain@nirmaan-demo.in", location: { state: "Chhattisgarh", district: "Raipur", city: "Raipur" }, educationLevel: "Class 12", donorName: "Infosys Foundation", consentGiven: true },
  { beneficiaryId: "BEN-21018", firstName: "Aditi", lastName: "Sen", dateOfBirth: new Date("2005-04-18"), phone: "9876501018", email: "aditi.sen@nirmaan-demo.in", location: { state: "Assam", district: "Kamrup Metropolitan", city: "Guwahati" }, educationLevel: "Diploma", donorName: "Anita Desai", consentGiven: true },
  { beneficiaryId: "BEN-21019", firstName: "Ishaan", lastName: "Malhotra", dateOfBirth: new Date("2007-09-12"), phone: "9876501019", email: "ishaan.malhotra@nirmaan-demo.in", location: { state: "Maharashtra", district: "Nagpur", city: "Nagpur" }, educationLevel: "Class 12", donorName: "Anita Desai", consentGiven: true },
  { beneficiaryId: "BEN-21020", firstName: "Diya", lastName: "Narayanan", dateOfBirth: new Date("2004-02-27"), phone: "9876501020", email: "diya.narayanan@nirmaan-demo.in", location: { state: "Kerala", district: "Thiruvananthapuram", city: "Thiruvananthapuram" }, educationLevel: "Diploma", donorName: "Ashok Leyland Foundation", consentGiven: true },
];

const donors = [
  { donorId: "DNR-10001", name: "HDFC Bank CSR", nameKey: toNameKey("HDFC Bank CSR"), type: "ORGANISATION" },
  { donorId: "DNR-10002", name: "Infosys Foundation", nameKey: toNameKey("Infosys Foundation"), type: "ORGANISATION" },
  { donorId: "DNR-10003", name: "Wipro Cares", nameKey: toNameKey("Wipro Cares"), type: "ORGANISATION" },
  { donorId: "DNR-10004", name: "Tata Trusts", nameKey: toNameKey("Tata Trusts"), type: "ORGANISATION" },
  { donorId: "DNR-10005", name: "Ashok Leyland Foundation", nameKey: toNameKey("Ashok Leyland Foundation"), type: "ORGANISATION" },
  { donorId: "DNR-10006", name: "Anita Desai", nameKey: toNameKey("Anita Desai"), type: "INDIVIDUAL" },
];
const donorIdByName = new Map(donors.map((item) => [item.name, item.donorId]));

const demoFatherFirstNames = ["Ramesh", "Suresh", "Mahesh", "Rajesh", "Venkat", "Prakash", "Anil"];
const beneficiariesWithAadhaar = beneficiaries.map((item, index) => ({
  ...item,
  aadhaarNumber: `4123000${item.beneficiaryId.replace("BEN-", "")}`,
  donorId: donorIdByName.get(item.donorName) || "",
  fatherName: `${demoFatherFirstNames[index % demoFatherFirstNames.length]} ${item.lastName}`,
}));

const previousStatusMap = {
  REGISTERED: null,
  ELIGIBLE: "REGISTERED",
  ONBOARDED: "ELIGIBLE",
  ENROLLED: "ONBOARDED",
  IN_PROGRESS: "ENROLLED",
  COMPLETED: "IN_PROGRESS",
  ON_HOLD: "IN_PROGRESS",
  DROPPED_OUT: "IN_PROGRESS",
  NOT_ELIGIBLE: "ELIGIBLE",
};

const enrollmentRows = [
  { enrollmentId: "ENR-41001", beneficiaryId: "BEN-21001", programCode: properties.programs.codes.schoolAdoption, status: "COMPLETED", completionPercentage: 100, currentMilestone: "School programme completed", daysAgo: 180, coordinatorName: "Anjali Menon", notes: "Completed board support" },
  { enrollmentId: "ENR-41002", beneficiaryId: "BEN-21001", programCode: properties.programs.codes.skillDevelopment, status: "IN_PROGRESS", completionPercentage: 55, currentMilestone: "Module completed", daysAgo: 75, coordinatorName: "Anjali Menon", notes: "Continuing digital skills track" },
  { enrollmentId: "ENR-41003", beneficiaryId: "BEN-21002", programCode: properties.programs.codes.skillDevelopment, status: "COMPLETED", completionPercentage: 100, currentMilestone: "Certificate issued", daysAgo: 140, coordinatorName: "Ravi Prasad", notes: "Retail operations specialization" },
  { enrollmentId: "ENR-41004", beneficiaryId: "BEN-21002", programCode: properties.programs.codes.impactHiring, status: "ENROLLED", completionPercentage: 20, currentMilestone: "Profile created", daysAgo: 20, coordinatorName: "Ravi Prasad", notes: "Placement prep in progress" },
  { enrollmentId: "ENR-41005", beneficiaryId: "BEN-21003", programCode: properties.programs.codes.impactHiring, status: "COMPLETED", completionPercentage: 100, currentMilestone: "Employment confirmed", daysAgo: 220, coordinatorName: "Sunita Kapoor", notes: "Placed in customer support role" },
  { enrollmentId: "ENR-41006", beneficiaryId: "BEN-21004", programCode: properties.programs.codes.schoolAdoption, status: "IN_PROGRESS", completionPercentage: 48, currentMilestone: "Academic assessment completed", daysAgo: 60, coordinatorName: "Priyanka Shah", notes: "Regular attendance" },
  { enrollmentId: "ENR-41007", beneficiaryId: "BEN-21005", programCode: properties.programs.codes.schoolAdoption, status: "ON_HOLD", completionPercentage: 35, currentMilestone: "Attendance updated", daysAgo: 40, coordinatorName: "Priyanka Shah", notes: "Family migration, temporary hold" },
  { enrollmentId: "ENR-41008", beneficiaryId: "BEN-21006", programCode: properties.programs.codes.skillDevelopment, status: "IN_PROGRESS", completionPercentage: 72, currentMilestone: "Assessment passed", daysAgo: 55, coordinatorName: "Arun Nair", notes: "Ready for certification" },
  { enrollmentId: "ENR-41009", beneficiaryId: "BEN-21007", programCode: properties.programs.codes.skillDevelopment, status: "COMPLETED", completionPercentage: 100, currentMilestone: "Certificate issued", daysAgo: 160, coordinatorName: "Arun Nair", notes: "Strong performance" },
  { enrollmentId: "ENR-41010", beneficiaryId: "BEN-21007", programCode: properties.programs.codes.impactHiring, status: "IN_PROGRESS", completionPercentage: 65, currentMilestone: "Interview completed", daysAgo: 35, coordinatorName: "Sunita Kapoor", notes: "Awaiting offer" },
  { enrollmentId: "ENR-41011", beneficiaryId: "BEN-21008", programCode: properties.programs.codes.schoolAdoption, status: "REGISTERED", completionPercentage: 0, currentMilestone: "", daysAgo: 10, coordinatorName: "Kiran Thomas", notes: "Recently onboarded student" },
  { enrollmentId: "ENR-41012", beneficiaryId: "BEN-21009", programCode: properties.programs.codes.schoolAdoption, status: "ELIGIBLE", completionPercentage: 0, currentMilestone: "", daysAgo: 14, coordinatorName: "Kiran Thomas", notes: "Eligibility verified" },
  { enrollmentId: "ENR-41013", beneficiaryId: "BEN-21010", programCode: properties.programs.codes.skillDevelopment, status: "DROPPED_OUT", completionPercentage: 30, currentMilestone: "Module completed", daysAgo: 95, coordinatorName: "Ravi Prasad", notes: "Moved to another city" },
  { enrollmentId: "ENR-41014", beneficiaryId: "BEN-21011", programCode: properties.programs.codes.impactHiring, status: "IN_PROGRESS", completionPercentage: 58, currentMilestone: "Interview scheduled", daysAgo: 28, coordinatorName: "Sunita Kapoor", notes: "Interview scheduled with employer" },
  { enrollmentId: "ENR-41015", beneficiaryId: "BEN-21012", programCode: properties.programs.codes.schoolAdoption, status: "NOT_ELIGIBLE", completionPercentage: 0, currentMilestone: "", daysAgo: 42, coordinatorName: "Kiran Thomas", notes: "Age criteria mismatch" },
  { enrollmentId: "ENR-41016", beneficiaryId: "BEN-21013", programCode: properties.programs.codes.schoolAdoption, status: "COMPLETED", completionPercentage: 100, currentMilestone: "School programme completed", daysAgo: 200, coordinatorName: "Anjali Menon", notes: "Academic outcomes achieved" },
  { enrollmentId: "ENR-41017", beneficiaryId: "BEN-21013", programCode: properties.programs.codes.skillDevelopment, status: "ENROLLED", completionPercentage: 10, currentMilestone: "Training started", daysAgo: 18, coordinatorName: "Arun Nair", notes: "Bridge batch started" },
  { enrollmentId: "ENR-41018", beneficiaryId: "BEN-21014", programCode: properties.programs.codes.skillDevelopment, status: "IN_PROGRESS", completionPercentage: 40, currentMilestone: "Module completed", daysAgo: 62, coordinatorName: "Arun Nair", notes: "Requires attendance support" },
  { enrollmentId: "ENR-41019", beneficiaryId: "BEN-21015", programCode: properties.programs.codes.impactHiring, status: "ENROLLED", completionPercentage: 15, currentMilestone: "Profile created", daysAgo: 22, coordinatorName: "Sunita Kapoor", notes: "Resume building ongoing" },
  { enrollmentId: "ENR-41020", beneficiaryId: "BEN-21016", programCode: properties.programs.codes.schoolAdoption, status: "ONBOARDED", completionPercentage: 8, currentMilestone: "Onboarded", daysAgo: 16, coordinatorName: "Kiran Thomas", notes: "Mentor assigned" },
  { enrollmentId: "ENR-41021", beneficiaryId: "BEN-21017", programCode: properties.programs.codes.schoolAdoption, status: "IN_PROGRESS", completionPercentage: 45, currentMilestone: "Academic assessment completed", daysAgo: 58, coordinatorName: "Anjali Menon", notes: "Steady progress" },
  { enrollmentId: "ENR-41022", beneficiaryId: "BEN-21018", programCode: properties.programs.codes.skillDevelopment, status: "COMPLETED", completionPercentage: 100, currentMilestone: "Certificate issued", daysAgo: 170, coordinatorName: "Ravi Prasad", notes: "Placement-ready candidate" },
  { enrollmentId: "ENR-41023", beneficiaryId: "BEN-21018", programCode: properties.programs.codes.impactHiring, status: "IN_PROGRESS", completionPercentage: 35, currentMilestone: "Resume completed", daysAgo: 30, coordinatorName: "Sunita Kapoor", notes: "Interview practice underway" },
  { enrollmentId: "ENR-41024", beneficiaryId: "BEN-21004", programCode: properties.programs.codes.skillDevelopment, status: "REGISTERED", completionPercentage: 0, currentMilestone: "", daysAgo: 9, coordinatorName: "Arun Nair", notes: "Waiting for batch allocation" },
  { enrollmentId: "ENR-41025", beneficiaryId: "BEN-21019", programCode: properties.programs.codes.schoolAdoption, status: "COMPLETED", completionPercentage: 100, currentMilestone: "School programme completed", daysAgo: 48, coordinatorName: "Anjali Menon", notes: "Completed bridge schooling support and ready for skilling" },
  { enrollmentId: "ENR-41026", beneficiaryId: "BEN-21020", programCode: properties.programs.codes.skillDevelopment, status: "COMPLETED", completionPercentage: 100, currentMilestone: "Certificate issued", daysAgo: 33, coordinatorName: "Arun Nair", notes: "Completed skill track and placement-ready" },
];

const lifecycleRows = enrollmentRows.map((row, index) => ({
  eventId: `EVT-${81001 + index}`,
  eventType: properties.lifecycle.eventTypes.programmeStatusUpdated,
  beneficiaryId: row.beneficiaryId,
  enrollmentId: row.enrollmentId,
  programCode: row.programCode,
  previousStatus: previousStatusMap[row.status],
  newStatus: row.status,
  milestone: row.currentMilestone,
  completionPercentage: row.completionPercentage,
  notes: "Seeded lifecycle event",
  sourceSystem: properties.webhook.sourceSystem,
  occurredAt: new Date(now.getTime() - row.daysAgo * dayMs),
}));

const referrals = [
  {
    referralId: "REF-51001",
    beneficiaryId: "BEN-21001",
    sourceProgramCode: properties.programs.codes.schoolAdoption,
    targetProgramCode: properties.programs.codes.skillDevelopment,
    sourceSystem: "PROGRAMME_PORTAL",
    reason: "Completed schooling support and eligible for vocational pathway",
    notes: "Family requested technical training track",
    supportingInfo: { preferredSector: "IT support", locationPreference: "Ahmedabad" },
    status: "APPROVED",
    statusHistory: [
      { status: "SUBMITTED", note: "Submitted by field operator", actor: "operator", changedAt: new Date(now.getTime() - 40 * dayMs) },
      { status: "UNDER_REVIEW", note: "Sent for review", actor: "steward", changedAt: new Date(now.getTime() - 36 * dayMs) },
      { status: "APPROVED", note: "Approved for next batch", actor: "admin", changedAt: new Date(now.getTime() - 34 * dayMs) },
    ],
  },
  {
    referralId: "REF-51002",
    beneficiaryId: "BEN-21007",
    sourceProgramCode: properties.programs.codes.skillDevelopment,
    targetProgramCode: properties.programs.codes.impactHiring,
    sourceSystem: "PROGRAMME_PORTAL",
    reason: "Certified and ready for placement",
    notes: "Strong communication skills",
    supportingInfo: { certificationScore: 86 },
    status: "ENROLLED",
    statusHistory: [
      { status: "SUBMITTED", note: "Auto-generated after certification", actor: "system", changedAt: new Date(now.getTime() - 24 * dayMs) },
      { status: "UNDER_REVIEW", note: "Reviewed by placement team", actor: "steward", changedAt: new Date(now.getTime() - 22 * dayMs) },
      { status: "APPROVED", note: "Approved for hiring pipeline", actor: "admin", changedAt: new Date(now.getTime() - 20 * dayMs) },
      { status: "ENROLLED", note: "Candidate moved to hiring track", actor: "operator", changedAt: new Date(now.getTime() - 18 * dayMs) },
    ],
  },
  {
    referralId: "REF-51003",
    beneficiaryId: "BEN-21010",
    sourceProgramCode: properties.programs.codes.skillDevelopment,
    targetProgramCode: properties.programs.codes.impactHiring,
    sourceSystem: "PROGRAMME_PORTAL",
    reason: "Attempted transition to placement track",
    notes: "Candidate moved out of district",
    supportingInfo: { relocation: true },
    status: "REJECTED",
    statusHistory: [
      { status: "SUBMITTED", note: "Referral initiated", actor: "operator", changedAt: new Date(now.getTime() - 50 * dayMs) },
      { status: "UNDER_REVIEW", note: "Case under review", actor: "steward", changedAt: new Date(now.getTime() - 48 * dayMs) },
      { status: "REJECTED", note: "Location constraints", actor: "admin", changedAt: new Date(now.getTime() - 46 * dayMs) },
    ],
  },
  {
    referralId: "REF-51004",
    beneficiaryId: "BEN-21013",
    sourceProgramCode: properties.programs.codes.schoolAdoption,
    targetProgramCode: properties.programs.codes.skillDevelopment,
    sourceSystem: "PROGRAMME_PORTAL",
    reason: "Progressed to post-school skilling",
    notes: "Bridge curriculum completed",
    supportingInfo: { bridgeCourse: "Foundation IT" },
    status: "UNDER_REVIEW",
    statusHistory: [
      { status: "SUBMITTED", note: "Submitted by counsellor", actor: "operator", changedAt: new Date(now.getTime() - 12 * dayMs) },
      { status: "UNDER_REVIEW", note: "Awaiting panel decision", actor: "steward", changedAt: new Date(now.getTime() - 10 * dayMs) },
    ],
  },
  {
    referralId: "REF-51005",
    beneficiaryId: "BEN-21018",
    sourceProgramCode: properties.programs.codes.skillDevelopment,
    targetProgramCode: properties.programs.codes.impactHiring,
    sourceSystem: "PROGRAMME_PORTAL",
    reason: "Job-ready candidate from hospitality cohort",
    notes: "Preferred city Guwahati",
    supportingInfo: { preferredIndustry: "Hospitality" },
    status: "SUBMITTED",
    statusHistory: [
      { status: "SUBMITTED", note: "New referral raised", actor: "operator", changedAt: new Date(now.getTime() - 4 * dayMs) },
    ],
  },
  {
    referralId: "REF-51006",
    beneficiaryId: "BEN-21003",
    sourceProgramCode: properties.programs.codes.skillDevelopment,
    targetProgramCode: properties.programs.codes.impactHiring,
    sourceSystem: "PROGRAMME_PORTAL",
    reason: "Completed domain training and mock interviews",
    notes: "Placed and verified",
    supportingInfo: { employer: "MetroServe India" },
    status: "COMPLETED",
    statusHistory: [
      { status: "SUBMITTED", note: "Submitted", actor: "operator", changedAt: new Date(now.getTime() - 90 * dayMs) },
      { status: "UNDER_REVIEW", note: "Reviewed", actor: "steward", changedAt: new Date(now.getTime() - 88 * dayMs) },
      { status: "APPROVED", note: "Approved", actor: "admin", changedAt: new Date(now.getTime() - 86 * dayMs) },
      { status: "ENROLLED", note: "Entered placement support", actor: "operator", changedAt: new Date(now.getTime() - 84 * dayMs) },
      { status: "COMPLETED", note: "Placed and retained", actor: "admin", changedAt: new Date(now.getTime() - 70 * dayMs) },
    ],
  },
];

const duplicateReviews = [
  {
    reviewId: "DUP-61001",
    incomingPayload: { beneficiaryId: "BEN-IN-7001", fullName: "Aarav Patel", phone: "9876501001", email: "aarav.alt@nirmaan-demo.in", aadhaarNumber: "412300002101" },
    matchedBeneficiaryId: "BEN-21001",
    status: "MERGED",
    decisions: [
      { action: "POTENTIAL_DUPLICATE_DETECTED", actor: "SYSTEM", notes: "Phone matched existing beneficiary", createdAt: new Date(now.getTime() - 16 * dayMs) },
      { action: "MERGE", actor: "admin", notes: "Merged with original profile", createdAt: new Date(now.getTime() - 15 * dayMs) },
    ],
  },
  {
    reviewId: "DUP-61002",
    incomingPayload: { beneficiaryId: "BEN-IN-7002", fullName: "Neha Choudhary", phone: "9876501016", email: "neha.alt@nirmaan-demo.in", aadhaarNumber: "412300002116" },
    matchedBeneficiaryId: "BEN-21016",
    status: "PENDING_REVIEW",
    decisions: [
      { action: "POTENTIAL_DUPLICATE_DETECTED", actor: "SYSTEM", notes: "Phone and city matched", createdAt: new Date(now.getTime() - 2 * dayMs) },
    ],
  },
  {
    reviewId: "DUP-61003",
    incomingPayload: { beneficiaryId: "BEN-IN-7003", fullName: "Kavya Reddy", phone: "9876501012", email: "kavya.reddy+n2@nirmaan-demo.in", aadhaarNumber: "412300002112" },
    matchedBeneficiaryId: "BEN-21012",
    status: "CONFIRMED_NEW",
    decisions: [
      { action: "POTENTIAL_DUPLICATE_DETECTED", actor: "SYSTEM", notes: "Phone matched, manual review needed", createdAt: new Date(now.getTime() - 20 * dayMs) },
      { action: "CONFIRM_NEW", actor: "steward", notes: "Different guardian and school cluster", createdAt: new Date(now.getTime() - 19 * dayMs) },
    ],
  },
  {
    reviewId: "DUP-61004",
    incomingPayload: { beneficiaryId: "BEN-IN-7004", fullName: "Rohan Sharma", phone: "9876501003", email: "rohan.sharma@nirmaan-demo.in", aadhaarNumber: "412300002103" },
    matchedBeneficiaryId: "BEN-21003",
    status: "REJECTED",
    decisions: [
      { action: "POTENTIAL_DUPLICATE_DETECTED", actor: "SYSTEM", notes: "Exact contact match", createdAt: new Date(now.getTime() - 45 * dayMs) },
      { action: "REJECT", actor: "admin", notes: "Invalid incoming source payload", createdAt: new Date(now.getTime() - 44 * dayMs) },
    ],
  },
];

const integrationConfigs = [
  {
    integrationName: "Nirmaan School Portal",
    programmeCode: properties.programs.codes.schoolAdoption,
    apiCredentialKey: "SCHOOL_PORTAL_KEY",
    webhookUrl: "https://school-portal.demo.in/api/hooks/nirmaan",
    webhookSecret: "school-secret",
    subscribedEvents: ["referral.created", "referral.approved", "referral.rejected"],
    status: "ACTIVE",
    lastSuccessfulCommunicationAt: new Date(now.getTime() - 1 * dayMs),
  },
  {
    integrationName: "Skill Academy LMS",
    programmeCode: properties.programs.codes.skillDevelopment,
    apiCredentialKey: "SKILL_LMS_KEY",
    webhookUrl: "https://skill-lms.demo.in/webhooks/nirmaan",
    webhookSecret: "skill-secret",
    subscribedEvents: ["referral.approved", "referral.enrolled", "beneficiary.updated"],
    status: "ACTIVE",
    lastSuccessfulCommunicationAt: new Date(now.getTime() - 2 * dayMs),
  },
  {
    integrationName: "Impact Hiring CRM",
    programmeCode: properties.programs.codes.impactHiring,
    apiCredentialKey: "HIRING_CRM_KEY",
    webhookUrl: "https://hiring-crm.demo.in/callbacks/nirmaan",
    webhookSecret: "hiring-secret",
    subscribedEvents: ["referral.approved", "referral.completed"],
    status: "INACTIVE",
    lastSuccessfulCommunicationAt: new Date(now.getTime() - 14 * dayMs),
  },
  {
    integrationName: "State MIS Exchange",
    programmeCode: properties.programs.codes.schoolAdoption,
    apiCredentialKey: "STATE_MIS_KEY",
    webhookUrl: "https://state-mis.demo.in/nirmaan/events",
    webhookSecret: "state-secret",
    subscribedEvents: ["beneficiary.created", "programme.status.updated"],
    status: "ACTIVE",
    lastSuccessfulCommunicationAt: new Date(now.getTime() - 14 * dayMs),
  },
];

const recommendations = [
  {
    beneficiaryId: "BEN-21001",
    recommendedProgram: properties.programs.codes.skillDevelopment,
    reason: "School programme completed and eligible for next pathway",
    ruleMatched: "SCHOOL_TO_SKILL",
    status: "PENDING_REVIEW",
    reviewedAt: null,
    reviewNotes: "",
  },
  {
    beneficiaryId: "BEN-21018",
    recommendedProgram: properties.programs.codes.impactHiring,
    reason: "Skill Development completed with strong practical assessments",
    ruleMatched: "SKILL_TO_HIRING",
    status: "APPROVED",
    reviewedAt: new Date(now.getTime() - 6 * dayMs),
    reviewNotes: "Approved by data steward",
  },
  {
    beneficiaryId: "BEN-21011",
    recommendedProgram: properties.programs.codes.impactHiring,
    reason: "Interview readiness score above threshold",
    ruleMatched: "SKILL_TO_HIRING",
    status: "REJECTED",
    reviewedAt: new Date(now.getTime() - 18 * dayMs),
    reviewNotes: "Deferred due to attendance gap",
  },
  {
    beneficiaryId: "BEN-21003",
    recommendedProgram: properties.programs.codes.impactHiring,
    reason: "Candidate transitioned to hiring",
    ruleMatched: "SKILL_TO_HIRING",
    status: "ENROLLED",
    reviewedAt: new Date(now.getTime() - 80 * dayMs),
    reviewNotes: "Enrolled via referral REF-51006",
  },
];

const alerts = [
  {
    alertId: "ALT-31001",
    beneficiaryId: "BEN-21010",
    type: "NO_PROGRESS_UPDATE",
    severity: "MEDIUM",
    message: "No progress update for 34 days",
    programCode: properties.programs.codes.skillDevelopment,
    status: "OPEN",
    fingerprint: "BEN-21010|NO_PROGRESS_UPDATE|SKILL_DEVELOPMENT",
  },
  {
    alertId: "ALT-31002",
    beneficiaryId: "BEN-21005",
    type: "PROGRAMME_OVERDUE",
    severity: "HIGH",
    message: "Programme is overdue by 24 days",
    programCode: properties.programs.codes.schoolAdoption,
    status: "OPEN",
    fingerprint: "BEN-21005|PROGRAMME_OVERDUE|SCHOOL_ADOPTION",
  },
  {
    alertId: "ALT-31003",
    beneficiaryId: "BEN-21016",
    type: "POSSIBLE_DUPLICATE",
    severity: "HIGH",
    message: "Potential duplicate profile found in intake stream",
    programCode: "",
    status: "ACKNOWLEDGED",
    fingerprint: "BEN-21016|POSSIBLE_DUPLICATE|",
  },
  {
    alertId: "ALT-31004",
    beneficiaryId: "BEN-21001",
    type: "NEXT_PROGRAMME_ELIGIBLE",
    severity: "LOW",
    message: "Eligible for Skill Development referral",
    programCode: properties.programs.codes.skillDevelopment,
    status: "OPEN",
    fingerprint: "BEN-21001|NEXT_PROGRAMME_ELIGIBLE|SKILL_DEVELOPMENT",
  },
  {
    alertId: "ALT-31005",
    beneficiaryId: "BEN-21008",
    type: "MISSING_DATA",
    severity: "MEDIUM",
    message: "Guardian contact details missing",
    programCode: properties.programs.codes.schoolAdoption,
    status: "OPEN",
    fingerprint: "BEN-21008|MISSING_DATA|SCHOOL_ADOPTION",
  },
  {
    alertId: "ALT-31006",
    beneficiaryId: "",
    type: "WEBHOOK_FAILED",
    severity: "HIGH",
    message: "Webhook delivery failed for EVT-91002",
    programCode: "",
    status: "OPEN",
    fingerprint: "|WEBHOOK_FAILED|EVT-91002",
  },
  {
    alertId: "ALT-31007",
    beneficiaryId: "",
    type: "INTEGRATION_OUT_OF_SYNC",
    severity: "HIGH",
    message: "State MIS feed delayed beyond SLA",
    programCode: "",
    status: "ACKNOWLEDGED",
    fingerprint: "|INTEGRATION_OUT_OF_SYNC|STATE_MIS",
  },
];

const processedWebhookEvents = [
  {
    sourceSystem: properties.webhook.sourceSystem,
    eventId: "EVT-91001",
    eventType: properties.webhook.eventTypes.beneficiaryCreated,
    beneficiaryId: "BEN-21001",
    enrollmentId: "",
    programCode: "",
    payload: { eventId: "EVT-91001", beneficiaryId: "BEN-21001", sourceSystem: properties.webhook.sourceSystem },
    status: "PROCESSED",
    receivedAt: new Date(now.getTime() - 9 * dayMs),
    processedAt: new Date(now.getTime() - 9 * dayMs + 120000),
    retryCount: 0,
    errorMessage: "",
  },
  {
    sourceSystem: properties.webhook.sourceSystem,
    eventId: "EVT-91002",
    eventType: properties.webhook.eventTypes.programmeEnrollmentUpdated,
    beneficiaryId: "BEN-21005",
    enrollmentId: "ENR-41007",
    programCode: properties.programs.codes.schoolAdoption,
    payload: { eventId: "EVT-91002", enrollmentId: "ENR-41007", status: "ON_HOLD" },
    status: "FAILED",
    receivedAt: new Date(now.getTime() - 6 * dayMs),
    processedAt: null,
    retryCount: 2,
    errorMessage: "Downstream timeout at school portal",
  },
  {
    sourceSystem: properties.webhook.sourceSystem,
    eventId: "EVT-91003",
    eventType: properties.webhook.eventTypes.programmeStatusUpdated,
    beneficiaryId: "BEN-21008",
    enrollmentId: "ENR-41011",
    programCode: properties.programs.codes.schoolAdoption,
    payload: { eventId: "EVT-91003", enrollmentId: "ENR-41011", status: "REGISTERED" },
    status: "RETRY_PENDING",
    receivedAt: new Date(now.getTime() - 2 * dayMs),
    processedAt: null,
    retryCount: 1,
    errorMessage: "Scheduled for retry",
  },
  {
    sourceSystem: properties.webhook.sourceSystem,
    eventId: "EVT-91004",
    eventType: properties.webhook.eventTypes.programmeStatusUpdated,
    beneficiaryId: "BEN-21008",
    enrollmentId: "ENR-41011",
    programCode: properties.programs.codes.schoolAdoption,
    payload: { eventId: "EVT-91004", enrollmentId: "ENR-41011", status: "REGISTERED" },
    status: "DUPLICATE",
    receivedAt: new Date(now.getTime() - 1 * dayMs),
    processedAt: new Date(now.getTime() - 1 * dayMs),
    retryCount: 0,
    errorMessage: "",
  },
  {
    sourceSystem: properties.webhook.sourceSystem,
    eventId: "EVT-91005",
    eventType: properties.webhook.eventTypes.beneficiaryUpdated,
    beneficiaryId: "BEN-21014",
    enrollmentId: "",
    programCode: "",
    payload: { eventId: "EVT-91005", beneficiaryId: "BEN-21014" },
    status: "RECEIVED",
    receivedAt: new Date(now.getTime() - 3 * dayMs),
    processedAt: null,
    retryCount: 0,
    errorMessage: "",
  },
  {
    sourceSystem: properties.webhook.sourceSystem,
    eventId: "EVT-91006",
    eventType: properties.webhook.eventTypes.programmeEnrollmentCreated,
    beneficiaryId: "BEN-21017",
    enrollmentId: "ENR-41021",
    programCode: properties.programs.codes.schoolAdoption,
    payload: { eventId: "EVT-91006", enrollmentId: "ENR-41021" },
    status: "PROCESSING",
    receivedAt: new Date(now.getTime() - 12 * 60 * 1000),
    processedAt: null,
    retryCount: 0,
    errorMessage: "",
  },
];

const webhookDeliveryLogs = [
  {
    eventId: "EVT-91001",
    eventType: properties.webhook.eventTypes.beneficiaryCreated,
    sourceSystem: properties.webhook.sourceSystem,
    destination: properties.webhook.trackerWebhookUrl,
    payload: { eventId: "EVT-91001", beneficiaryId: "BEN-21001" },
    status: "SENT",
    responseStatusCode: 200,
    errorMessage: "",
    attemptedAt: new Date(now.getTime() - 9 * dayMs),
  },
  {
    eventId: "EVT-91002",
    eventType: properties.webhook.eventTypes.programmeEnrollmentUpdated,
    sourceSystem: properties.webhook.sourceSystem,
    destination: properties.webhook.trackerWebhookUrl,
    payload: { eventId: "EVT-91002", enrollmentId: "ENR-41007" },
    status: "FAILED",
    responseStatusCode: 500,
    errorMessage: "Gateway timeout at downstream endpoint",
    attemptedAt: new Date(now.getTime() - 6 * dayMs),
  },
  {
    eventId: "EVT-91003",
    eventType: properties.webhook.eventTypes.programmeStatusUpdated,
    sourceSystem: properties.webhook.sourceSystem,
    destination: properties.webhook.trackerWebhookUrl,
    payload: { eventId: "EVT-91003", enrollmentId: "ENR-41011" },
    status: "PENDING",
    responseStatusCode: null,
    errorMessage: "",
    attemptedAt: new Date(now.getTime() - 2 * dayMs),
  },
];

const auditLogs = [
  {
    action: "BENEFICIARY_CREATED",
    source: "PROGRAMME_PORTAL",
    entityType: "BENEFICIARY",
    entityId: "BEN-21001",
    previousValue: null,
    newValue: { beneficiaryId: "BEN-21001" },
    metadata: { state: "Gujarat", city: "Ahmedabad" },
  },
  {
    action: "PROGRAMME_ENROLLED",
    source: "PROGRAMME_PORTAL",
    entityType: "ENROLLMENT",
    entityId: "ENR-41002",
    previousValue: null,
    newValue: { status: "IN_PROGRESS" },
    metadata: { beneficiaryId: "BEN-21001", programCode: properties.programs.codes.skillDevelopment },
  },
  {
    action: "REFERRAL_CREATED",
    source: "OPERATOR",
    entityType: "REFERRAL",
    entityId: "REF-51001",
    previousValue: null,
    newValue: { status: "APPROVED" },
    metadata: { beneficiaryId: "BEN-21001" },
  },
  {
    action: "REFERRAL_STATUS_UPDATED",
    source: "ADMIN",
    entityType: "REFERRAL",
    entityId: "REF-51002",
    previousValue: { status: "APPROVED" },
    newValue: { status: "ENROLLED" },
    metadata: { beneficiaryId: "BEN-21007" },
  },
  {
    action: "DUPLICATE_DETECTED",
    source: "SYSTEM",
    entityType: "DUPLICATE_REVIEW",
    entityId: "DUP-61002",
    previousValue: null,
    newValue: { status: "PENDING_REVIEW" },
    metadata: { matchedBeneficiaryId: "BEN-21016" },
  },
  {
    action: "DUPLICATE_DECISION_RECORDED",
    source: "ADMIN",
    entityType: "DUPLICATE_REVIEW",
    entityId: "DUP-61001",
    previousValue: { status: "PENDING_REVIEW" },
    newValue: { status: "MERGED", action: "MERGE" },
    metadata: { sourceBeneficiaryId: "BEN-IN-7001", targetBeneficiaryId: "BEN-21001" },
  },
  {
    action: "INTEGRATION_CONFIG_CREATED",
    source: "ADMIN",
    entityType: "INTEGRATION_CONFIG",
    entityId: "SKILL_DEVELOPMENT",
    previousValue: null,
    newValue: { integrationName: "Skill Academy LMS", status: "ACTIVE" },
    metadata: { programmeCode: properties.programs.codes.skillDevelopment },
  },
  {
    action: "WEBHOOK_EVENT_RECEIVED",
    source: "PROGRAMME_PORTAL",
    entityType: "WEBHOOK_EVENT",
    entityId: "EVT-91001",
    previousValue: null,
    newValue: { status: "PROCESSED" },
    metadata: { eventType: properties.webhook.eventTypes.beneficiaryCreated },
  },
];

const idempotencyRecords = [
  {
    idempotencyKey: "beneficiary-create-21001",
    endpoint: "POST:/api/beneficiaries",
    requestHash: "seed-hash-beneficiary-21001",
    responseStatus: 201,
    responseBody: {
      success: true,
      message: "Beneficiary created successfully",
      data: { beneficiaryId: "BEN-21001" },
    },
  },
  {
    idempotencyKey: "referral-create-51001",
    endpoint: "POST:/api/tracker/referrals",
    requestHash: "seed-hash-referral-51001",
    responseStatus: 201,
    responseBody: {
      success: true,
      message: "Referral created successfully",
      data: { referralId: "REF-51001" },
    },
  },
];

const counters = [
  { key: "beneficiary", seq: 11020 },
  { key: "enrollment", seq: 31026 },
  { key: "lifecycle-event", seq: 71026 },
  { key: "alert", seq: 21007 },
  { key: "referral", seq: 41006 },
  { key: "duplicate-review", seq: 51004 },
  { key: "webhook-event", seq: 81006 },
  { key: "donor", seq: 6 },
];


const run = async () => {
  try {
    await connectDatabase();

    await Promise.all([
      Program.deleteMany({}),
      Donor.deleteMany({}),
      Beneficiary.deleteMany({}),
      ProgramEnrollment.deleteMany({}),
      LifecycleEvent.deleteMany({}),
      UnifiedBeneficiary.deleteMany({}),
      UnifiedEnrollment.deleteMany({}),
      UnifiedLifecycleEvent.deleteMany({}),
      Recommendation.deleteMany({}),
      Alert.deleteMany({}),
      ProcessedWebhookEvent.deleteMany({}),
      WebhookDeliveryLog.deleteMany({}),
      Counter.deleteMany({}),
      Referral.deleteMany({}),
      DuplicateReview.deleteMany({}),
      IntegrationConfig.deleteMany({}),
      AuditLog.deleteMany({}),
      IdempotencyRecord.deleteMany({}),
    ]);

    await Program.insertMany(programs);
    await Donor.insertMany(donors);
    await Beneficiary.insertMany(beneficiariesWithAadhaar);

    await UnifiedBeneficiary.insertMany(
      beneficiariesWithAadhaar.map((item) => ({
        beneficiaryId: item.beneficiaryId,
        fullName: `${item.firstName} ${item.lastName}`,
        dateOfBirth: item.dateOfBirth,
        phone: item.phone,
        email: item.email,
        aadhaarNumber: item.aadhaarNumber,
        location: item.location,
        educationLevel: item.educationLevel,
        donorId: donorIdByName.get(item.donorName) || "",
        fatherName: item.fatherName || "",
        donorName: item.donorName || "",
        sourceSystem: properties.webhook.sourceSystem,
        lastSyncedAt: new Date(now.getTime() - 30 * 60 * 1000),
      })),
    );

    await ProgramEnrollment.insertMany(
      enrollmentRows.map((item) => ({
        ...item,
        enrollmentDate: new Date(now.getTime() - item.daysAgo * dayMs),
      })),
    );

    await UnifiedEnrollment.insertMany(
      enrollmentRows.map((item) => ({
        enrollmentId: item.enrollmentId,
        beneficiaryId: item.beneficiaryId,
        programCode: item.programCode,
        status: item.status,
        completionPercentage: item.completionPercentage,
        currentMilestone: item.currentMilestone,
        sourceSystem: properties.webhook.sourceSystem,
        lastSyncedAt: new Date(now.getTime() - 20 * 60 * 1000),
      })),
    );

    await LifecycleEvent.insertMany(lifecycleRows);

    await UnifiedLifecycleEvent.insertMany(
      lifecycleRows.map((item) => ({
        eventId: item.eventId,
        beneficiaryId: item.beneficiaryId,
        enrollmentId: item.enrollmentId,
        programCode: item.programCode,
        eventType: item.eventType,
        status: item.newStatus,
        milestone: item.milestone,
        occurredAt: item.occurredAt,
        sourceSystem: item.sourceSystem,
      })),
    );

    await Recommendation.insertMany(recommendations);
    await Alert.insertMany(alerts);
    await Referral.insertMany(referrals);
    await DuplicateReview.insertMany(duplicateReviews);
    await IntegrationConfig.insertMany(integrationConfigs);
    await ProcessedWebhookEvent.insertMany(processedWebhookEvents);
    await WebhookDeliveryLog.insertMany(webhookDeliveryLogs);
    await AuditLog.insertMany(auditLogs);
    await IdempotencyRecord.insertMany(idempotencyRecords);
    await Counter.insertMany(counters);

    console.log("Indian demo seed completed successfully");
    console.log(`Programmes: ${programs.length}`);
    console.log(`Beneficiaries: ${beneficiaries.length}`);
    console.log(`Enrollments: ${enrollmentRows.length}`);
    console.log(`Lifecycle events: ${lifecycleRows.length}`);
    console.log(`Referrals: ${referrals.length}`);
    console.log(`Duplicate reviews: ${duplicateReviews.length}`);
    console.log(`Integration configs: ${integrationConfigs.length}`);
    console.log(`Recommendations: ${recommendations.length}`);
    console.log(`Alerts: ${alerts.length}`);
    console.log(`Processed webhook events: ${processedWebhookEvents.length}`);
    console.log(`Webhook delivery logs: ${webhookDeliveryLogs.length}`);
    console.log(`Audit logs: ${auditLogs.length}`);
    console.log(`Idempotency records: ${idempotencyRecords.length}`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Failed to seed Indian demo data", error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

run();
