type Source={href:string;title:string;description:string};
export function lookupPublicSources(input:string,sources:Source[]):{s:Source;score:number}[];
export function fixturePageViews(input:unknown):{label:string;value:number;since:string}|null;
