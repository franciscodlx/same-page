import { writeDataset } from './dataset';

/** For the browser tests: two invented matches where the team played red side. */
const dir = process.argv[2];
if (!dir) throw new Error('Say where to write the dataset.');
writeDataset(dir, [{ foxesSide: 'red' }, { foxesSide: 'red' }]);
