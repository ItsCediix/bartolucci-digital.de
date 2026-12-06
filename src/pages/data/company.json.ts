// Keeps the public URL /data/company.json, a static file before the data moved to site.ts;
// build-seo.mjs and the QA scripts read it from dist/.
import {company} from '../../config/site';

export const GET = () => new Response(JSON.stringify(company, null, 2));
