"use client";

import { useEffect, useState } from "react";

export type BookingDataState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error" };

/**
 * Loads live availability when the owning step mounts. Steps are keyed by their
 * inputs, so a new selection mounts a fresh step and reloads its data.
 */
export function useBookingData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<BookingDataState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (active) setState({ status: "ready", data });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      });
    return () => {
      active = false;
    };
    // `load` is recreated on each render; `attempt` is the only retry trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return { state, retry: () => {
    setState({ status: "loading" });
    setAttempt((count) => count + 1);
  } };
}
