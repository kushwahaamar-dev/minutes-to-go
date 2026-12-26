export interface LoadProps {
  status: "loading" | "failed";
  /** The city being loaded, named in the page's language. */
  city: string;
  onRetry(): void;
}
