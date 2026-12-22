import { Renderer } from "@freelensapp/extensions";

const {
  Component: { DrawerItem, DrawerTitle },
} = Renderer;

export interface SupportedFeaturesProps {
  /** unset: the status has no list of them */
  names?: string[];
}

// The features that the controller of a GatewayClass or an XMesh reports.
export function SupportedFeatures({ names }: SupportedFeaturesProps) {
  return (
    names && (
      <div>
        <DrawerTitle>Supported Features</DrawerTitle>
        {names.map((name, index) => (
          <DrawerItem key={`feature-${index}`} name={`Feature ${index + 1}`}>
            {name}
          </DrawerItem>
        ))}
      </div>
    )
  );
}
