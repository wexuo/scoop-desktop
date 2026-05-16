export namespace main {
	
	export class Bucket {
	    name: string;
	    source: string;
	
	    static createFrom(source: any = {}) {
	        return new Bucket(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.source = source["source"];
	    }
	}
	export class CommandResult {
	    output: string;
	    success: boolean;
	    error: string;
	
	    static createFrom(source: any = {}) {
	        return new CommandResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.output = source["output"];
	        this.success = source["success"];
	        this.error = source["error"];
	    }
	}
	export class Package {
	    name: string;
	    version: string;
	    source: string;
	    info: string;
	    updated: string;
	    installed: boolean;
	    description: string;
	    bucket: string;
	
	    static createFrom(source: any = {}) {
	        return new Package(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.version = source["version"];
	        this.source = source["source"];
	        this.info = source["info"];
	        this.updated = source["updated"];
	        this.installed = source["installed"];
	        this.description = source["description"];
	        this.bucket = source["bucket"];
	    }
	}
	export class ScoopConfig {
	    lastUpdate: string;
	    scoopRoot: string;
	    scoopGlobalRoot: string;
	    proxy: string;
	    autoUpdate: boolean;
	
	    static createFrom(source: any = {}) {
	        return new ScoopConfig(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.lastUpdate = source["lastUpdate"];
	        this.scoopRoot = source["scoopRoot"];
	        this.scoopGlobalRoot = source["scoopGlobalRoot"];
	        this.proxy = source["proxy"];
	        this.autoUpdate = source["autoUpdate"];
	    }
	}
	export class StartupState {
	    installed: boolean;
	    version: string;
	    stats: Record<string, number>;
	    buckets: Bucket[];
	
	    static createFrom(source: any = {}) {
	        return new StartupState(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.installed = source["installed"];
	        this.version = source["version"];
	        this.stats = source["stats"];
	        this.buckets = this.convertValues(source["buckets"], Bucket);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

