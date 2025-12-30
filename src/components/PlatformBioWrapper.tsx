import { Suspense, lazy } from "react";
import PlatformBioLoader from "./PlatformBioLoader";

const PlatformBio = lazy(() => import("@/pages/PlatformBio"));

const PlatformBioWrapper = () => {
  return (
    <Suspense fallback={<PlatformBioLoader />}>
      <PlatformBio />
    </Suspense>
  );
};

export default PlatformBioWrapper;
