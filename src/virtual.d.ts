declare module "virtual:cities" {
  const cities: {
    id: string;
    /** The name in the city's own language. */
    name: string;
    /** The address of the city's page: "new-york". */
    slug: string;
    streets: string;
    list: string;
    lat: number;
    lon: number;
    /** West, south, east and north, in degrees. */
    bbox: [number, number, number, number];
  }[];
  export default cities;
}
