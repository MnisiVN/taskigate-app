import { differenceInHours } from "date-fns";

interface BidProfile {
  rating?: number | null;
  total_reviews?: number | null;
  kyc_status?: string | null;
}

interface BidForScoring {
  amount: number;
  created_at: string;
  profiles?: BidProfile | null;
}

export type BidBadge = "top-rated" | "experienced" | "best-price" | "fast-response" | "verified";

export interface BidScoreResult {
  score: number;
  badges: BidBadge[];
}

/**
 * Calculate bid score and badges based on multiple factors
 * @param bid - The bid to calculate score for
 * @param allBids - All bids for comparison (for best-price calculation)
 * @returns Score and array of earned badges
 */
export const calculateBidScore = (
  bid: BidForScoring,
  allBids: BidForScoring[]
): BidScoreResult => {
  let score = 0;
  const badges: BidBadge[] = [];

  // Rating score (max 40 points)
  const rating = bid.profiles?.rating || 0;
  score += (rating / 5) * 40;
  if (rating >= 4.8) badges.push("top-rated");

  // Reviews score (max 25 points)
  const reviews = bid.profiles?.total_reviews || 0;
  const maxReviews = Math.max(
    ...allBids.map((b) => b.profiles?.total_reviews || 0),
    1
  );
  score += (Math.min(reviews, maxReviews) / maxReviews) * 25;
  if (reviews >= 50) badges.push("experienced");

  // Price competitiveness (max 20 points)
  const prices = allBids.map((b) => b.amount);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;
  const priceScore = ((maxPrice - bid.amount) / priceRange) * 20;
  score += priceScore;
  if (bid.amount === minPrice && allBids.length > 1) badges.push("best-price");

  // Recency score (max 15 points)
  const hoursAgo = differenceInHours(new Date(), new Date(bid.created_at));
  const recencyScore = Math.max(0, 15 - hoursAgo * 0.5);
  score += recencyScore;
  if (hoursAgo < 1) badges.push("fast-response");

  // Verified bonus
  if (bid.profiles?.kyc_status === "verified") badges.push("verified");

  return { score, badges };
};

export interface BadgeInfo {
  label: string;
  iconName: "Star" | "Award" | "TrendingUp" | "Zap" | "CheckCircle";
  className: string;
}

/**
 * Get display info for a badge
 */
export const getBadgeInfo = (badge: BidBadge): BadgeInfo | null => {
  switch (badge) {
    case "top-rated":
      return {
        label: "Top Rated",
        iconName: "Star",
        className: "bg-warning/10 text-warning border-warning/20",
      };
    case "experienced":
      return {
        label: "Experienced",
        iconName: "Award",
        className: "bg-primary/10 text-primary border-primary/20",
      };
    case "best-price":
      return {
        label: "Best Price",
        iconName: "TrendingUp",
        className: "bg-success/10 text-success border-success/20",
      };
    case "fast-response":
      return {
        label: "Quick Reply",
        iconName: "Zap",
        className: "bg-violet-500/10 text-violet-600 border-violet-500/20",
      };
    case "verified":
      return {
        label: "Verified",
        iconName: "CheckCircle",
        className: "bg-primary/10 text-primary border-primary/20",
      };
    default:
      return null;
  }
};
