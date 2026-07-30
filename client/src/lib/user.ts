/**
 * user.ts — the current user's display name, remembered per browser.
 *
 * There is no login. Each person picks their name once; it lives in
 * localStorage and rides along on every API call so the server can record who
 * saved what. Two people on two machines therefore work independently without
 * any account setup.
 *
 * Backed by a tiny store rather than plain localStorage reads so that changing
 * the name re-renders every component using it, including in other tabs.
 */
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "vipr-user-name";
const MAX_NAME_LENGTH = 60; // must match the server's cap in server/identity.ts

function readStored(): string {
  try {
    return normalize(localStorage.getItem(STORAGE_KEY) ?? "");
  } catch {
    return ""; // private mode / storage disabled — run as an anonymous user
  }
}

function normalize(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
}

let current = readStored();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getUserName(): string {
  return current;
}

export function setUserName(name: string): void {
  const next = normalize(name);
  if (next === current) return;
  current = next;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, next);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Name still applies for this tab even if it can't be persisted.
  }
  emit();
}

// Keep a second tab in the same browser in sync — the storage event fires only
// in the tabs that didn't make the change.
if (typeof window !== "undefined") {
  window.addEventListener("storage", e => {
    if (e.key !== STORAGE_KEY) return;
    const next = normalize(e.newValue ?? "");
    if (next === current) return;
    current = next;
    emit();
  });
}

/** The current user's name, or "" when they haven't identified themselves yet. */
export function useUserName(): string {
  return useSyncExternalStore(subscribe, getUserName, getUserName);
}
