export interface FiltersProps {
  stepFree: boolean;
  free: boolean;
  baby: boolean;
  slow: boolean;
  onStepFree(on: boolean): void;
  onFree(on: boolean): void;
  onBaby(on: boolean): void;
  onSlow(on: boolean): void;
}
