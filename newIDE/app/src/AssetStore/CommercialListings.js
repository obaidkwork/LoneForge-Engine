// @flow

// A disabled listing is an empty collection, not a pending or failed request.
export const listCommercialEntries = <Entry>(
  includeCommercialListings: boolean,
  listEntries: () => Promise<Array<Entry>>
): Promise<Array<Entry>> =>
  includeCommercialListings ? listEntries() : Promise.resolve([]);
