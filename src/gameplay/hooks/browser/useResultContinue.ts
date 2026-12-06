import {useCallback, useLayoutEffect, useRef} from "react";
import {createResultContinue} from "../../session/completion/resultContinue";

/** Retired renders and account visits cannot advance after an asynchronous target break. */
export function useResultContinue(options: Parameters<typeof createResultContinue>[0], ownerKey: string) {
  const current = useRef(options);
  const controller = useRef<ReturnType<typeof createResultContinue> | null>(null);
  useLayoutEffect(() => {current.current = options;}, [options]);
  useLayoutEffect(() => {
    const visit = createResultContinue({
      read: () => current.current.read(),
      blocked: () => current.current.blocked(),
      recoveryPending: () => current.current.recoveryPending(),
      beforeContinue: () => current.current.beforeContinue(),
      advance: () => current.current.advance(),
    });
    controller.current = visit;
    return () => {visit.retire(); if (controller.current === visit) controller.current = null;};
  }, [ownerKey]);
  return useCallback(() => {void controller.current?.continue();}, []);
}
