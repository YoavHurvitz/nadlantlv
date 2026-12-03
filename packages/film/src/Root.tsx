import { Composition } from "remotion";

import { MapStory, sampleMapStoryProps } from "./MapStory";

/** FamilyStory is the composition. KeepsakeFilm is no longer registered. */
export function RemotionRoot() {
  return (
    <Composition
      id="FamilyStory"
      component={MapStory}
      fps={30}
      width={1920}
      height={1080}
      durationInFrames={Math.max(1, sampleMapStoryProps.timeline.total)}
      defaultProps={sampleMapStoryProps}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(1, props.timeline.total),
      })}
    />
  );
}
