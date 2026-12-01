export function isTopLevelBookingNavigation(headers: Pick<Headers, 'get'>): boolean;
export function loadInitialBookingData<A,B>(bootstrap:()=>Promise<A>, availability:()=>Promise<B>):Promise<[A,B]>;
