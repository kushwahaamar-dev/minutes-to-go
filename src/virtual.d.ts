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
  }[];
  export default cities;
}
