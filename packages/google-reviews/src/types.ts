export type Review = {
  author: string;
  rating: number;
  text: string;
  relativeTime: string;
  profilePhotoUrl?: string;
  authorUrl?: string;
};

export type ReviewsSummary = {
  rating: number;
  total: number;
  reviews: Review[];
  /** Link back to the Google listing — attribution is required. */
  attributionUrl: string;
};

export type ReviewsProvider = {
  id: "places" | "business-profile";
  fetchSummary(placeId: string): Promise<ReviewsSummary | null>;
};
