import type { HTTPRouteLink } from "./http-route-links";

export interface HTTPRouteHostnameProps {
  link: HTTPRouteLink;
}

// As the host renders the rules of an Ingress: the link opens in the browser
// and does not open the details of the row it is in.
export function HTTPRouteHostname({ link }: HTTPRouteHostnameProps) {
  if (!link.url) {
    return link.text;
  }

  return (
    <a href={link.url} rel="noreferrer" target="_blank" onClick={(event) => event.stopPropagation()}>
      {link.text}
    </a>
  );
}
