// The waitlist's address. The block, the link to it and its part of the privacy policy appear together, and only when
// the build knows where to send an email; on a local server they always show.
export const WAITLIST_URL: string = import.meta.env.PUBLIC_WAITLIST_URL ?? (import.meta.env.DEV ? 'https://api.juvantia.org/v1/waitlist' : '');
export const WAITLIST_OPEN = WAITLIST_URL !== '';
