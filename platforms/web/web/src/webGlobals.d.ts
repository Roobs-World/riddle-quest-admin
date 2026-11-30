import type {WebAdsRuntimeConfiguration} from "../tooling/webAdsBuild";
import type {WebOnlineConfiguration} from "../tooling/webOnlineBuild";
declare global {
  const __WEB_ONLINE_CONFIG__: WebOnlineConfiguration;
  const __WEB_H5_APPROVED__: boolean;
  const __WEB_H5_CONFIG__: WebAdsRuntimeConfiguration;
}
