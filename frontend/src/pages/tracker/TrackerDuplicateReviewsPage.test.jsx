import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import TrackerDuplicateReviewsPage from "./TrackerDuplicateReviewsPage";
import {
  decideTrackerDuplicateReview,
  detectTrackerDuplicate,
  getTrackerDuplicateReviews,
} from "../../services/trackerService";

vi.mock("../../services/trackerService", () => ({
  getTrackerDuplicateReviews: vi.fn(),
  detectTrackerDuplicate: vi.fn(),
  decideTrackerDuplicateReview: vi.fn(),
}));

describe("TrackerDuplicateReviewsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and displays duplicate reviews", async () => {
    getTrackerDuplicateReviews.mockResolvedValueOnce([
      {
        reviewId: "DUP-10001",
        matchedBeneficiaryId: "BEN-10010",
        incomingPayload: { beneficiaryId: "BEN-20010" },
        status: "PENDING_REVIEW",
        createdAt: "2026-11-29T00:00:00.000Z",
      },
    ]);

    render(<TrackerDuplicateReviewsPage />);

    expect(await screen.findByText("DUP-10001")).toBeInTheDocument();
    const row = screen.getByText("DUP-10001").closest("tr");
    expect(row).toHaveTextContent("BEN-10010");
    expect(row).toHaveTextContent("PENDING_REVIEW");
  });

  it("submits duplicate detection and refreshes list", async () => {
    getTrackerDuplicateReviews.mockResolvedValue([]);
    detectTrackerDuplicate.mockResolvedValueOnce({ reviewId: "DUP-10002" });

    render(<TrackerDuplicateReviewsPage />);

    fireEvent.change(screen.getByPlaceholderText("Incoming phone"), {
      target: { value: "9876543210" },
    });
    fireEvent.change(screen.getByPlaceholderText("Incoming email"), {
      target: { value: "student@example.org" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Detect duplicate" }));

    await waitFor(() => {
      expect(detectTrackerDuplicate).toHaveBeenCalledWith(
        expect.objectContaining({
          phone: "9876543210",
          email: "student@example.org",
        }),
      );
    });
  });

  it("saves merge decision for selected review", async () => {
    getTrackerDuplicateReviews.mockResolvedValue([
      {
        reviewId: "DUP-10003",
        matchedBeneficiaryId: "BEN-50001",
        incomingPayload: { beneficiaryId: "BEN-60001" },
        status: "PENDING_REVIEW",
        createdAt: "2026-11-29T00:00:00.000Z",
      },
    ]);
    decideTrackerDuplicateReview.mockResolvedValueOnce({
      reviewId: "DUP-10003",
      status: "MERGED",
    });

    render(<TrackerDuplicateReviewsPage />);

    await screen.findByText("DUP-10003");
    fireEvent.click(screen.getByRole("button", { name: "Select" }));

    const actionSelect = screen.getByDisplayValue("CONFIRM_NEW");
    fireEvent.change(actionSelect, { target: { value: "MERGE" } });

    fireEvent.change(
      screen.getByPlaceholderText("Source beneficiary ID (required for MERGE)"),
      { target: { value: "BEN-60001" } },
    );
    fireEvent.change(
      screen.getByPlaceholderText("Target beneficiary ID (required for MERGE)"),
      { target: { value: "BEN-50001" } },
    );

    fireEvent.click(screen.getByRole("button", { name: "Save decision" }));

    await waitFor(() => {
      expect(decideTrackerDuplicateReview).toHaveBeenCalledWith("DUP-10003", {
        action: "MERGE",
        notes: "",
        sourceBeneficiaryId: "BEN-60001",
        targetBeneficiaryId: "BEN-50001",
      });
    });
  });
});
