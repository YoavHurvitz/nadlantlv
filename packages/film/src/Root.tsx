import { Composition } from "remotion";

import { KeepsakeFilm } from "./KeepsakeFilm";
import { filmDurationInFrames, sampleFilmProps } from "./plan";

export function RemotionRoot() {
  return (
    <Composition
      id="KeepsakeFilm"
      component={KeepsakeFilm}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={filmDurationInFrames(sampleFilmProps)}
      defaultProps={sampleFilmProps}
      calculateMetadata={({ props }) => ({
        durationInFrames: filmDurationInFrames(props),
      })}
    />
  );
}
