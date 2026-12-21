import { Renderer } from "@freelensapp/extensions";
import styles from "./load-errors.module.scss";

import type React from "react";

// The text of an error of `store.loadErrors`, with its causes, as the host's
// list layout shows it: each is an `Error` whose `cause` is what the request
// rejected with, such as the API server's refusal to list one namespace.
export function getLoadErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.cause === undefined ? error.message : `${error.message}: ${getLoadErrorMessage(error.cause)}`;
  }

  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }

  return String(error);
}

export interface LoadErrorsProps {
  /** The messages of the errors, from `getLoadErrorMessage`. */
  errors: readonly string[];
  /** What failed, shown next to the warning icon. */
  children: React.ReactNode;
}

/**
 * A warning that a load failed, with the errors in its tooltip, as the host's
 * list layout shows the `loadErrors` of its stores. Nothing without errors.
 */
export function LoadErrors({ errors, children }: LoadErrorsProps) {
  if (errors.length === 0) return null;

  // Several lists can fail with the same error, such as a cluster that does
  // not answer; each message is shown once, and is its own key.
  const messages = [...new Set(errors)];
  // Read when rendered, so that importing `getLoadErrorMessage` needs no
  // component of the host.
  const { Icon } = Renderer.Component;

  return (
    <div className={styles.loadErrors}>
      <Icon
        material="warning"
        small
        tooltip={{
          children: (
            <>
              {messages.map((message) => (
                <p key={message}>{message}</p>
              ))}
            </>
          ),
        }}
      />
      <span>{children}</span>
    </div>
  );
}
