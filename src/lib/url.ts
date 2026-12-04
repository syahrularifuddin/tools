// Read-only access to the page URL. Writing location (navigation) goes through nav.ts.
/* eslint-disable no-restricted-globals -- reading the current URL is safe; this module never navigates */
export const currentHash = (): string => location.hash;
export const currentPath = (): string => location.pathname + location.search;
export const pageUrlWithHash = (fragment: string): string => `${location.origin}${location.pathname}#${fragment}`;
/** Replace the address bar URL without navigating or making a request. */
export const replaceUrl = (url: string): void => history.replaceState(null, '', url);
