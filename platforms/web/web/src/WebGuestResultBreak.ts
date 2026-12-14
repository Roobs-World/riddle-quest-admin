import type {LocalSaveStore} from "../../../../src/app/services/localHostServices";

/** An in-memory completion cannot authorize an ad after a failed or pending save. */
export function createWebGuestResultBreak(destination: LocalSaveStore) {
  let revision = 0;
  let savedRevision: number | undefined;
  const store: LocalSaveStore = {
    load: () => destination.load(),
    async save(value) {
      const current = ++revision;
      savedRevision = undefined;
      await destination.save(value);
      if (current === revision) savedRevision = current;
    },
  };
  return {
    store,
    async beforeContinue(request: () => Promise<void>) {
      if (savedRevision !== undefined && savedRevision === revision) await request();
    },
  };
}
