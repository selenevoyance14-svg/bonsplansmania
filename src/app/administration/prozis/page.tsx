import {prozisAliases} from '@/lib/prozis-aliases';
import Panel from './Panel';
export const metadata={title:'Prozis · Espace privé',robots:{index:false,follow:false}};
export default function Page(){return <Panel aliases={prozisAliases}/>;}
