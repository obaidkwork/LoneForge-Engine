// @flow
import { getTabsToDisplay } from './HomePageMenu';
import { limitsForStudentUser } from '../../../fixtures/GDevelopServicesTestData';

describe('LoneForge Home navigation', () => {
  test.each([null, limitsForStudentUser])(
    'keeps local projects and the community catalog without hosted tabs',
    limits => {
      expect(getTabsToDisplay({ limits }).map(tab => tab.tab)).toEqual([
        'create',
        'shop',
      ]);
    }
  );
});
