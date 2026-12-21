import { Renderer } from "@freelensapp/extensions";

const {
  Component: { LinkToNamespace, WithTooltip },
} = Renderer;

export function namespaceCell(namespace: string | undefined) {
  if (!namespace) {
    return <WithTooltip>-</WithTooltip>;
  }

  return <LinkToNamespace namespace={namespace} />;
}
