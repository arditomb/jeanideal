// Same form as expense/[id].tsx - reuse via redirect/import not needed since router maps "new" to this file
// Use Expo Router catch-all not needed; we route to /expense/new which matches [id].tsx with id="new"
// This file delegates to the shared form
export { default } from "./[id]";
