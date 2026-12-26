import { createContext } from "preact";
import { useContext } from "preact/hooks";
import { speech, type Speech } from "./speech.ts";

export { speech, type Speech } from "./speech.ts";

export const SpeechContext = createContext<Speech>(speech("en", ""));

/** The words and the number format of the page's language and city. */
export const useSpeech = () => useContext(SpeechContext);
