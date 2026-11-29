import AsyncStorage from "@react-native-async-storage/async-storage";
import {AndroidEntryInbox, parseAndroidInviteEntry, type AndroidInviteEntry} from "../entries/androidEntryInbox";
import {useEffect, useRef, useState, useSyncExternalStore} from "react";
import {Linking} from "react-native";
import {readPlayInstallReferrer} from "./playInstallReferrer";

/** Adapts native URLs and the optional Play receipt to the persistent shared inbox. */
export function useAndroidEntries({ignoreEntry, onDaily}: {
  /** An already displayed race must not replace another queued invitation. */
  ignoreEntry(entry: AndroidInviteEntry): boolean;
  /** Daily navigation has no invitation receipt or acceptance semantics. */
  onDaily(): void;
}) {
  /** One inbox serializes all storage changes throughout the root lifetime. */
  const [inbox] = useState(() => new AndroidEntryInbox(AsyncStorage));
  /** Optional native launch reads have one bounded window before default play. */
  const [ready, setReady] = useState(false);
  /** Current callbacks are read without restarting native initial-URL queries. */
  const callbacks = useRef({ignoreEntry, onDaily});
  callbacks.current = {ignoreEntry, onDaily};
  /** Pending preview survives ordinary launches until an exact-handle acknowledgement. */
  const pending = useSyncExternalStore(inbox.subscribe, inbox.getSnapshot, inbox.getSnapshot);
  useEffect(() => {
    /** Retired effects cannot dispatch late native reads. */
    let current = true;
    let initialOpen = true;
    const finishInitial = () => {
      if (!current || !initialOpen) return;
      initialOpen = false;
      clearTimeout(deadline);
      setReady(true);
    };
    const deadline = setTimeout(finishInitial, 6_000);
    /** Foreground navigation takes precedence over slower initial-URL and Play reads. */
    let foregroundRevision = 0;
    /** Validated native input never joins a match or binds a referral. */
    const receive = async (url: string | null | undefined, initialRevision?: number) => {
      if (!current || !url || (initialRevision !== undefined && (!initialOpen || foregroundRevision !== initialRevision))) return;
      if (url === "riddlequest://daily") {inbox.prioritizeDirectNavigation(); callbacks.current.onDaily(); return;}
      /** Validated opaque invitation data, never authority to join or grant rewards. */
      const entry = parseAndroidInviteEntry(url);
      if (!entry) return;
      if (callbacks.current.ignoreEntry(entry)) inbox.prioritizeDirectNavigation();
      else await inbox.receiveDirect(url);
    };
    const stored = inbox.load();
    const initialUrl = Linking.getInitialURL().then(url => receive(url, 0), () => undefined);
    /** Foreground URL subscription removed when the native adapter retires. */
    const listener = Linking.addEventListener("url", event => {foregroundRevision++; void receive(event.url);});
    const installed = readPlayInstallReferrer().then(async referrer => {
      if (current && initialOpen) await inbox.receiveInstallReferrer(referrer);
    }, () => undefined);
    void Promise.allSettled([stored, initialUrl, installed]).then(finishInitial);
    return () => {current = false; clearTimeout(deadline); listener.remove();};
  }, [inbox]);
  return {pending, ready, acknowledge: (id: string) => inbox.acknowledge(id)};
}
