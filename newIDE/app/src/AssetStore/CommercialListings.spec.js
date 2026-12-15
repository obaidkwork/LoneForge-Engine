// @flow

import { listCommercialEntries } from './CommercialListings';

describe('commercial catalog listings', () => {
  it('does not contact the commercial shop when listings are disabled', async () => {
    const listEntries = jest.fn(() => {
      throw new Error('The commercial service must not be contacted');
    });
    await expect(listCommercialEntries(false, listEntries)).resolves.toEqual([]);
    expect(listEntries).not.toHaveBeenCalled();
  });

  it('preserves enabled results and failures for upstream consumers', async () => {
    const listEntries = jest
      .fn()
      .mockResolvedValueOnce([{ id: 'commercial-listing' }])
      .mockRejectedValueOnce(new Error('Shop unavailable'));
    await expect(listCommercialEntries(true, listEntries)).resolves.toEqual([
      { id: 'commercial-listing' },
    ]);
    await expect(listCommercialEntries(true, listEntries)).rejects.toThrow(
      'Shop unavailable'
    );
    expect(listEntries).toHaveBeenCalledTimes(2);
  });
});
