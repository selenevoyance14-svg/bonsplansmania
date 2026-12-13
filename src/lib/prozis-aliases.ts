import generated from '../../functions/data/affiliate-mapping.json';
import manual from '../../functions/data/manual-affiliate-mapping.json';
import {aliasesFor} from './prozis-revenue';
export const prozisAliases=aliasesFor({...generated,...manual});
