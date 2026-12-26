/** OpenStreetMap writes two names of one street as "A;B". The page uses the first. */
export const streetName = (raw: string): string => raw.split(";")[0]!.trim();
