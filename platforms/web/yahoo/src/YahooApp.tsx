import {useState} from "react";
import {SdkLocalFullGame} from "../../../../src/app/components/SdkLocalFullGame";
import {createStandaloneSdkPort} from "../../../../src/app/standalone/standaloneSdk";

export function YahooApp() {
  const [sdk] = useState(createStandaloneSdkPort);
  return <div className="sdk-full"><SdkLocalFullGame sdk={sdk} /></div>;
}
