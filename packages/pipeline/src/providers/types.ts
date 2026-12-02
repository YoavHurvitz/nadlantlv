export interface MediaRequest {
  imageUrl: string;
}

export interface MediaResult {
  url: string;
}

export interface MediaProvider {
  readonly name: "stub" | "fal" | "replicate";
  restore(input: MediaRequest): Promise<MediaResult>;
  colorize(input: MediaRequest): Promise<MediaResult>;
  animate(input: MediaRequest): Promise<MediaResult>;
}
