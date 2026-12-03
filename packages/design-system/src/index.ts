// משם לכאן — design system. Import "@fj/design-system/styles.css" once at the app root.
export * from "./tokens";
export * from "./motion";
export * from "./illustrations";
export { cx } from "./lib/cx";

export {
  Button,
  LinkButton,
  type ButtonProps,
  type LinkButtonProps,
  type ButtonVariant,
  type ButtonSize,
} from "./components/primitives/Button";
export { Link, type LinkProps } from "./components/primitives/Link";
export {
  Input,
  TextArea,
  type InputProps,
  type TextAreaProps,
} from "./components/primitives/Field";
export { Frame, Card, type FrameProps, type CardProps } from "./components/primitives/Frame";
export { Badge, AiPill, type BadgeProps, type AiPillProps } from "./components/primitives/Badge";
export {
  Tabs,
  LanguageSwitch,
  type TabsProps,
  type TabItem,
  type LanguageSwitchProps,
  type Locale,
} from "./components/primitives/Tabs";
export { Modal, Sheet } from "./components/primitives/Overlay";
export { Stepper, type StepperProps, type StepperStep } from "./components/primitives/Stepper";
export { Toast, type ToastProps } from "./components/primitives/Toast";
export {
  EmptyState,
  ErrorState,
  SuccessState,
  WaitingState,
  CrawlLine,
  type EmptyStateProps,
  type ErrorStateProps,
  type SuccessStateProps,
  type WaitingStateProps,
  type WaitingKind,
} from "./components/primitives/States";

export { MapCanvas, type MapCanvasProps } from "./components/map/MapCanvas";
export { Route, type RouteProps } from "./components/map/Route";
export { Pin, type PinProps } from "./components/map/Pin";
export { CityMark, citySlug, hasCityMark, type CityMarkProps } from "./components/map/CityMark";
export { PlaceCard, type PlaceCardProps } from "./components/map/PlaceCard";
export { Compass, Cartouche } from "./components/map/Ornaments";

export { PhotoFrame, type PhotoFrameProps } from "./components/photo/PhotoFrame";
export { UploadDropzone, type UploadDropzoneProps } from "./components/photo/UploadDropzone";

export { FilmTitleCard, type FilmTitleCardProps } from "./components/film/FilmTitleCard";
export {
  ChapterTransition,
  type Chapter,
  type ChapterTransitionProps,
} from "./components/film/ChapterTransition";

export { KeepsakeReveal, type KeepsakeRevealProps } from "./components/keepsake/KeepsakeReveal";
